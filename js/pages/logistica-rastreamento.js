// Logística › Rastreamento (LOG008) — SQL 211, 04/12/2026. Etapa 1.
// Pedido do Renan: "Eu queria colocar gps em toda a frota, vou verificar qual será escolhido para criarmos uma espécie de API
// para acompanhar em tempo real. Se quiser criar o ambiente, pode."
// O ambiente fica pronto antes de o rastreador ser escolhido: o mapa da frota, o cadastro do rastreador de cada veículo,
// o endereço e a chave que o fornecedor usa para enviar as posições e os parâmetros. Só consulta: nada vai ao financeiro, ao fiscal ou ao estoque.
import { sb, state, q } from '../lib/data.js';
import { $, $$, esc, toast, fail, modal, today, dateBR } from '../lib/ui.js';
import { SUPABASE_URL } from '../config.js';
import * as RT from '../lib/rastreamento.js';
import * as FMT from '../lib/rastreamento-formato.js';

export const title = 'Rastreamento';
const ui = { aba: 'mapa', estado: 'todos', busca: '', sel: null, dia: '', traj: null };
let D = null, relogio = null, mapa = null, camada = null, L = null;
const rpc = (f, a) => q(sb.rpc(f, a));
const ABAS = [['mapa', 'Mapa'], ['rastreadores', 'Rastreadores'], ['integracao', 'Integração'], ['parametros', 'Parâmetros']];
const selo = (par) => `<span class="rt-s ${par[1] || ''}">${esc(par[0])}</span>`;
const hora = (s) => (s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
const horaCurta = (seg) => new Date(seg * 1000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

async function carregar() {
  const e = state.empresa.id;
  const [cfg, frota, disp] = await Promise.all([rpc('rast_configurar', { p_empresa: e }), rpc('rast_frota', { p_empresa: e }), rpc('rast_dispositivos_lista', { p_empresa: e })]);
  D = { cfg: { ...RT.CFG0, ...cfg }, agora: frota.agora, veiculos: frota.veiculos || [], dispositivos: disp.dispositivos || [], cadastro: disp.veiculos || [] };
}

export async function render(root) {
  const par = new URLSearchParams(location.hash.split('?')[1] || '');
  if (par.get('aba') && ABAS.some(a => a[0] === par.get('aba'))) ui.aba = par.get('aba');
  root.innerHTML = '<div class="loading">Carregando…</div>';
  try { await carregar(); } catch (e) { console.error(e); root.innerHTML = `<div class="card"><div class="empty">${/rast_/.test(e.message || '') && !/Sem acesso/.test(e.message || '') ? 'Esta tela precisa do SQL 211.' : 'Não foi possível abrir o rastreamento. ' + esc(e.message || '')}</div></div>`; return; }
  mapa = null;
  pintar(root);
  clearInterval(relogio);   // a tela se atualiza sozinha, no intervalo dos parâmetros
  relogio = setInterval(async () => {
    if (!root.isConnected) return clearInterval(relogio);
    if (ui.aba !== 'mapa' || document.querySelector('.modal-back') || document.hidden) return;
    try { const f = await rpc('rast_frota', { p_empresa: state.empresa.id }); D.agora = f.agora; D.veiculos = f.veiculos || []; atualizarMapa(root); } catch {}
  }, Math.max(10, D.cfg.atualizar_seg) * 1000);
}
const recarregar = async (root) => { await carregar(); mapa = null; pintar(root); };

function pintar(root) {
  const g = D.cfg, r = RT.resumo(D.veiculos), abas = ABAS.filter(([k]) => g.admin || k === 'mapa' || k === 'rastreadores');
  if (!abas.some(a => a[0] === ui.aba)) ui.aba = 'mapa';
  const k = (rot, val, sub, est, cl = '') => `<div class="kpi clickable" data-est="${est}"><div class="k-label">${rot}</div><div class="k-value ${cl}">${val}</div><div class="k-sub">${sub}</div></div>`;
  root.innerHTML = `<style>
    .rt-s{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;background:var(--primary-soft);white-space:nowrap}.rt-s.pos{background:var(--pos-soft);color:var(--pos)}.rt-s.warn{background:var(--warn-soft);color:var(--warn)}.rt-s.neg{background:var(--neg-soft);color:var(--neg)}.rt-s.info{background:var(--primary-soft);color:var(--primary)}
    .rt-tela{display:grid;grid-template-columns:minmax(260px,340px) 1fr;gap:12px;align-items:start}@media(max-width:900px){.rt-tela{grid-template-columns:1fr}}
    .rt-lista{max-height:560px;overflow:auto;padding:0}.rt-v{display:block;padding:10px 12px;border-bottom:1px solid var(--line);cursor:pointer}.rt-v:hover,.rt-v.on{background:var(--primary-soft)}
    .rt-v b{font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:.5px}.rt-v .l1{display:flex;justify-content:space-between;gap:8px;align-items:center}
    #rt-mapa{height:560px;border-radius:10px;overflow:hidden;background-color:#eef1f4;background-image:linear-gradient(#dfe4ea 1px,transparent 1px),linear-gradient(90deg,#dfe4ea 1px,transparent 1px);background-size:40px 40px;z-index:0}
    .rt-pino{width:26px;height:26px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;color:#fff;font:700 10px/1 Inter,sans-serif}
    .rt-pino.sel{outline:3px solid #111;outline-offset:1px}.rt-rot{background:#fff;border:1px solid #c8ccd1;border-radius:6px;padding:1px 6px;font:600 11px/1.4 Inter,sans-serif;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,.2)}
    .rt-g{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.rt-g label{display:flex;flex-direction:column;gap:4px;font-size:13px}.rt-g .c2{grid-column:span 2}.rt-g .c3{grid-column:span 3}.rt-g .c6{grid-column:span 6}
    @media(max-width:700px){.rt-g label{grid-column:span 6!important}}
    .rt-cod{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px 10px;white-space:pre-wrap;word-break:break-all;user-select:all}
    .rt-h3{margin:0 0 8px;font-size:15px}.rt-traj{display:flex;gap:16px;flex-wrap:wrap;font-size:13px;margin-top:8px}.rt-traj b{font-size:15px}
  </style>
  <div class="mm-topo"><div><h2 style="margin:0">Rastreamento da frota</h2><div class="muted small">Onde está cada veículo agora e o caminho do dia. Só consulta: nada é gerado no financeiro, no fiscal ou no estoque.</div></div>
    <div><span class="rt-s ${g.ativo ? 'pos' : 'warn'}">${g.ativo ? 'Recepção ligada' : 'Recepção desligada'}</span>${g.ultima_recepcao ? ` <span class="muted small">última posição recebida ${RT.ha(g.ultima_recepcao, D.agora)}</span>` : ''}</div></div>
  <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">${k('Veículos', r.total, `${r.rastreados} com rastreador`, 'todos')}
    ${k('Em movimento', r.movendo, r.excesso ? `${r.excesso} acima de ${g.velocidade_max} km/h` : 'rodando agora', 'movendo', r.excesso ? 'warn' : 'pos')}
    ${k('Parados', r.parado + r.desligado, `${r.desligado} com a ignição desligada`, 'parado')}
    ${k('Fora da empresa', r.fora, g.base_lat === null ? 'informe o local da empresa' : `além de ${g.base_raio_m} m`, 'fora')}
    ${k('Sem sinal', r.sem_sinal, `sem posição há mais de ${g.sem_sinal_min} min`, 'sem_sinal', r.sem_sinal ? 'neg' : '')}
    ${k('Sem rastreador', r.sem_rastreador + r.sem_posicao, `${r.sem_posicao} aguardando a 1ª posição`, 'sem_rastreador', '')}</div>
  <div class="card toolbar" style="margin-top:12px"><div class="chips" id="rt-abas">${abas.map(([a, t]) => `<span class="chip ${ui.aba === a ? 'on' : ''}" data-a="${a}">${t}</span>`).join('')}</div></div>
  <div id="rt-corpo" style="margin-top:12px"></div>`;
  $('#rt-abas', root).onclick = (ev) => { const a = ev.target.closest('[data-a]')?.dataset.a; if (a && a !== ui.aba) { ui.aba = a; mapa = null; pintar(root); } };
  $$('.kpi[data-est]', root).forEach(x => x.onclick = () => { ui.estado = x.dataset.est; ui.aba = 'mapa'; mapa = null; pintar(root); });
  ({ mapa: tabMapa, rastreadores: tabRastreadores, integracao: tabIntegracao, parametros: tabParametros })[ui.aba]($('#rt-corpo', root), root);
}

// ---------- Mapa ----------
async function leaflet() {
  if (L) return L;
  if (!window.L) {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('../../vendor/leaflet-1.9.4.css', import.meta.url).href; document.head.appendChild(css);
    await new Promise((ok, err) => { const s = document.createElement('script'); s.src = new URL('../../vendor/leaflet-1.9.4.js', import.meta.url).href; s.onload = ok; s.onerror = () => err(new Error('Não foi possível carregar o mapa.')); document.head.appendChild(s); });
  }
  return (L = window.L);
}
const FILTROS = [['todos', 'Todos'], ['movendo', 'Em movimento'], ['parado', 'Parados'], ['desligado', 'Desligados'], ['fora', 'Fora da empresa'], ['excesso', 'Acima do limite'], ['sem_sinal', 'Sem sinal'], ['sem_rastreador', 'Sem rastreador']];
const visiveis = () => RT.filtrar(D.veiculos, { estado: ui.estado === 'sem_rastreador' ? 'todos' : ui.estado, busca: ui.busca }).filter(v => ui.estado !== 'sem_rastreador' || v.estado === 'sem_rastreador' || v.estado === 'sem_posicao');

function tabMapa(c, root) {
  if (!ui.dia) ui.dia = today();
  c.innerHTML = `<div class="card toolbar"><input type="search" id="rt-busca" placeholder="Buscar por código, placa ou motorista" value="${esc(ui.busca)}" style="min-width:240px">
      <select id="rt-est">${FILTROS.map(([v, t]) => `<option value="${v}" ${ui.estado === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <span class="muted small" id="rt-quando"></span><span style="flex:1"></span><button class="btn" id="rt-atualizar">Atualizar</button><button class="btn" id="rt-todos">Ver todos no mapa</button></div>
    <div class="rt-tela" style="margin-top:12px"><div class="card rt-lista" id="rt-lista"></div>
      <div><div class="card" style="padding:6px"><div id="rt-mapa"></div></div><div class="card" id="rt-ficha" style="margin-top:12px"></div></div></div>`;
  $('#rt-busca', c).oninput = (ev) => { ui.busca = ev.target.value; atualizarMapa(root); };
  $('#rt-est', c).onchange = (ev) => { ui.estado = ev.target.value; atualizarMapa(root); };
  $('#rt-atualizar', c).onclick = async () => { try { const f = await rpc('rast_frota', { p_empresa: state.empresa.id }); D.agora = f.agora; D.veiculos = f.veiculos || []; atualizarMapa(root); toast('Posições atualizadas.'); } catch (e) { fail(e); } };
  $('#rt-todos', c).onclick = () => { ui.sel = null; ui.traj = null; atualizarMapa(root, true); };
  leaflet().then(() => {
    const el = $('#rt-mapa', root); if (!el || mapa) return;
    const g = D.cfg, centro = g.base_lat !== null ? [g.base_lat, g.base_lng] : [-8.283, -35.976];
    mapa = L.map(el, { zoomControl: true, attributionControl: true }).setView(centro, 12);
    // mapa de ruas do OpenStreetMap; sem internet para o mapa, as posições aparecem sobre a grade
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(mapa);
    camada = L.layerGroup().addTo(mapa);
    atualizarMapa(root, true);
  }).catch(() => { const el = $('#rt-mapa', root); if (el) el.innerHTML = '<div class="empty">Não foi possível carregar o mapa. A lista ao lado continua valendo.</div>'; atualizarMapa(root); });
  atualizarMapa(root);
}

function atualizarMapa(root, enquadrar = false) {
  const lista = $('#rt-lista', root); if (!lista) return;
  const vs = visiveis(), g = D.cfg;
  $('#rt-quando', root).textContent = `${vs.length} veículo(s) · atualizado às ${new Date(D.agora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} · a cada ${g.atualizar_seg} s`;
  lista.innerHTML = vs.map(v => `<a class="rt-v ${ui.sel === v.veiculo_id ? 'on' : ''}" data-v="${v.veiculo_id}"><div class="l1"><span><b>${esc(v.placa || v.codigo)}</b> <span class="muted small">${esc(v.codigo)}</span></span>${selo(RT.estado(v))}</div>
      <div class="small muted">${esc(RT.detalhe(v, D.agora))}</div>${v.motorista ? `<div class="small">${esc(v.motorista)}</div>` : ''}</a>`).join('') || '<div class="empty">Nenhum veículo neste filtro.</div>';
  $$('.rt-v', lista).forEach(a => a.onclick = () => { ui.sel = a.dataset.v; ui.traj = null; atualizarMapa(root, true); });
  ficha(root);
  if (!mapa || !L) return;
  camada.clearLayers();
  if (g.base_lat !== null) { L.circle([g.base_lat, g.base_lng], { radius: g.base_raio_m, color: '#1a73e8', weight: 1, fillOpacity: .08 }).addTo(camada);
    L.marker([g.base_lat, g.base_lng], { icon: L.divIcon({ className: '', html: '<div class="rt-rot">Empresa</div>', iconSize: [0, 0], iconAnchor: [28, -6] }), interactive: false }).addTo(camada); }
  const pts = [];
  for (const v of vs.filter(RT.temPosicao)) {
    const cor = RT.estado(v)[2], sel = ui.sel === v.veiculo_id;
    L.marker([v.lat, v.lng], { zIndexOffset: sel ? 1000 : 0, icon: L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 13],
      html: `<div class="rt-pino ${sel ? 'sel' : ''}" style="background:${v.excesso ? '#e37400' : cor}" title="${esc(v.placa || v.codigo)}">${v.estado === 'movendo' ? '▲' : '●'}</div>` }) })
      .on('click', () => { ui.sel = v.veiculo_id; ui.traj = null; atualizarMapa(root, true); }).addTo(camada);
    L.marker([v.lat, v.lng], { interactive: false, icon: L.divIcon({ className: '', html: `<div class="rt-rot">${esc(v.placa || v.codigo)}</div>`, iconSize: [0, 0], iconAnchor: [-16, 10] }) }).addTo(camada);
    pts.push([v.lat, v.lng]);
  }
  if (ui.traj && ui.traj.linha.length > 1) {
    L.polyline(ui.traj.linha, { color: '#1a73e8', weight: 4, opacity: .8 }).addTo(camada);
    for (const p of ui.traj.paradas) L.circleMarker([p.lat, p.lng], { radius: 6, color: '#b06000', fillColor: '#fbbc04', fillOpacity: 1, weight: 2 }).bindTooltip(`Parada de ${RT.duracao(p.seg)} · ${horaCurta(p.de)} a ${horaCurta(p.ate)}`).addTo(camada);
  }
  if (enquadrar) {
    const s = D.veiculos.find(v => v.veiculo_id === ui.sel);
    if (ui.traj && ui.traj.linha.length > 1) mapa.fitBounds(RT.enquadre(ui.traj.linha), { padding: [30, 30], maxZoom: 16 });
    else if (s && RT.temPosicao(s)) mapa.setView([s.lat, s.lng], Math.max(mapa.getZoom(), 15));
    else { const b = RT.enquadre(g.base_lat !== null ? [...pts, [g.base_lat, g.base_lng]] : pts); if (b) mapa.fitBounds(b, { padding: [40, 40], maxZoom: 15 }); }
  }
  setTimeout(() => mapa && mapa.invalidateSize(), 50);
}

function ficha(root) {
  const c = $('#rt-ficha', root); if (!c) return;
  const v = D.veiculos.find(x => x.veiculo_id === ui.sel);
  if (!v) { c.innerHTML = '<div class="muted small">Escolha um veículo na lista ou no mapa para ver a posição, a velocidade e o caminho do dia.</div>'; return; }
  const t = ui.traj, linha = (r, x) => `<div><div class="muted small">${r}</div><b>${x}</b></div>`;
  c.innerHTML = `<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><h3 class="rt-h3" style="margin:0">${esc(v.placa || v.codigo)} <span class="muted small">${esc([v.codigo, v.tipo, v.motorista].filter(Boolean).join(' · '))}</span></h3>${selo(RT.estado(v))}</div>
    <div class="rt-traj">${linha('Situação', esc(RT.detalhe(v, D.agora)))}${linha('Última posição', hora(v.posicao_em))}${linha('Velocidade', v.velocidade !== null && v.velocidade !== undefined ? Math.round(v.velocidade) + ' km/h' : '—')}
      ${linha('Ignição', v.ignicao === true ? 'ligada' : v.ignicao === false ? 'desligada' : '—')}${linha('Hodômetro', v.odometro_km !== null && v.odometro_km !== undefined ? Number(v.odometro_km).toLocaleString('pt-BR') + ' km' : '—')}
      ${linha('Coordenada', RT.temPosicao(v) ? `${v.lat}, ${v.lng}` : '—')}</div>
    ${v.dispositivo_id ? `<div style="display:flex;gap:8px;align-items:end;flex-wrap:wrap;margin-top:12px"><label class="small">Caminho do dia<br><input type="date" id="rt-dia" value="${ui.dia}" max="${today()}"></label><button class="btn primary" id="rt-ver">Mostrar o caminho</button>
      ${RT.temPosicao(v) ? `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps?q=${v.lat},${v.lng}">Abrir no Google Maps</a>` : ''}</div>` : '<div class="muted small" style="margin-top:8px">Veículo sem rastreador ativo. O cadastro fica na aba Rastreadores.</div>'}
    ${t ? (t.pontos ? `<div class="rt-traj">${linha('Percorrido', t.km.toLocaleString('pt-BR') + ' km')}${linha('Das', `${horaCurta(t.inicio)} às ${horaCurta(t.fim)}`)}${linha('Em movimento', RT.duracao(t.segMovendo))}${linha('Paradas', `${t.paradas.length} (${RT.duracao(t.segParado)})`)}${linha('Velocidade máxima', Math.round(t.velMax) + ' km/h')}${linha('Posições', t.pontos)}</div>
      ${t.paradas.length ? `<div class="table-wrap" style="margin-top:8px"><table><thead><tr><th>Parada</th><th>Das</th><th>Às</th><th>Duração</th><th></th></tr></thead><tbody>${t.paradas.map((p, i) => `<tr><td>${i + 1}</td><td>${horaCurta(p.de)}</td><td>${horaCurta(p.ate)}</td><td>${RT.duracao(p.seg)}</td><td><a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${p.lat},${p.lng}">ver o local</a></td></tr>`).join('')}</tbody></table></div>` : ''}`
      : `<div class="muted small" style="margin-top:8px">Nenhuma posição recebida em ${dateBR(ui.dia)}.</div>`) : ''}`;
  const b = $('#rt-ver', c); if (!b) return;
  $('#rt-dia', c).onchange = (ev) => { ui.dia = ev.target.value || today(); };
  b.onclick = async () => {
    try { b.disabled = true;
      const p = await rpc('rast_trajeto', { p_veiculo: v.veiculo_id, p_de: ui.dia + 'T00:00:00-03:00', p_ate: ui.dia + 'T23:59:59-03:00' });
      ui.traj = RT.trajeto(p || [], D.cfg.parado_min); atualizarMapa(root, true);
    } catch (e) { fail(e); b.disabled = false; }
  };
}

// ---------- Rastreadores ----------
function tabRastreadores(c, root) {
  const g = D.cfg, sem = D.cadastro.filter(v => !D.dispositivos.some(d => d.veiculo_id === v.id && d.ativo));
  c.innerHTML = `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><h3 class="rt-h3" style="margin:0">Rastreador de cada veículo</h3>
      ${g.admin ? '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="rt-novo">+ Rastreador</button><button class="btn" id="rt-limpar">Apagar posições de teste</button></div>' : ''}</div>
    <div class="muted small" style="margin:6px 0 10px">O identificador é o código que o aparelho envia (em geral o IMEI). Um rastreador ativo por veículo; ao trocar de aparelho, desative o anterior para manter o histórico.</div>
    <div class="table-wrap"><table><thead><tr><th>Veículo</th><th>Placa</th><th>Identificador</th><th>Apelido</th><th>Instalado em</th><th>Última posição</th><th class="num">Posições</th><th>Situação</th><th></th></tr></thead><tbody>
    ${D.dispositivos.map(d => `<tr><td>${esc(d.codigo)}</td><td>${esc(d.placa || '—')}</td><td><code>${esc(d.identificador)}</code></td><td>${esc(d.apelido || '—')}</td><td>${d.instalado_em ? dateBR(d.instalado_em) : '—'}</td><td>${hora(d.posicao_em)}</td><td class="num">${Number(d.posicoes).toLocaleString('pt-BR')}</td>
      <td>${selo(d.ativo ? ['Ativo', 'pos'] : ['Desativado', ''])}</td><td>${g.admin ? `<button class="btn small" data-ed="${d.id}">Editar</button> ${d.ativo ? `<button class="btn small" data-teste="${d.id}">Posição de teste</button>` : ''}` : ''}</td></tr>`).join('') || '<tr><td colspan="9" class="empty">Nenhum rastreador cadastrado.</td></tr>'}</tbody></table></div>
    ${sem.length ? `<div class="muted small" style="margin-top:10px">Sem rastreador ativo: ${sem.map(v => esc(v.placa || v.codigo)).join(', ')}.</div>` : ''}</div>`;
  const liga = (id, fn) => { const b = $(id, c); if (b) b.onclick = fn; };
  liga('#rt-novo', () => editarDispositivo(root, null));
  liga('#rt-limpar', async () => { if (!confirm('Apagar todas as posições lançadas pelo botão de teste? As posições reais não são alteradas.')) return;
    try { const n = await rpc('rast_limpar_testes', { p_empresa: state.empresa.id }); toast(`${n} posição(ões) de teste apagada(s).`); await recarregar(root); } catch (e) { fail(e); } });
  $$('[data-ed]', c).forEach(b => b.onclick = () => editarDispositivo(root, D.dispositivos.find(d => d.id === b.dataset.ed)));
  $$('[data-teste]', c).forEach(b => b.onclick = () => posicaoTeste(root, D.dispositivos.find(d => d.id === b.dataset.teste)));
}

function editarDispositivo(root, d) {
  const livres = D.cadastro.filter(v => v.id === d?.veiculo_id || !D.dispositivos.some(x => x.veiculo_id === v.id && x.ativo));
  modal({ title: d ? 'Editar rastreador' : 'Novo rastreador', narrow: true,
    body: `<form id="rt-f" class="rt-g"><label class="c6">Veículo<select name="veiculo_id" required><option value="">Escolha</option>${(d && !d.ativo ? D.cadastro : livres).map(v => `<option value="${v.id}" ${d?.veiculo_id === v.id ? 'selected' : ''}>${esc(v.codigo)}${v.placa ? ' · ' + esc(v.placa) : ''}</option>`).join('')}</select></label>
      <label class="c6">Identificador do aparelho (IMEI ou código)<input name="identificador" required maxlength="64" value="${esc(d?.identificador || '')}" placeholder="860000000000001"></label>
      <label class="c3">Apelido<input name="apelido" maxlength="60" value="${esc(d?.apelido || '')}"></label><label class="c3">Instalado em<input type="date" name="instalado_em" value="${d?.instalado_em || ''}"></label>
      <label class="c6">Observação<input name="observacao" maxlength="300" value="${esc(d?.observacao || '')}"></label>
      <label class="c6" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="ativo" ${!d || d.ativo ? 'checked' : ''}> Ativo (recebe posições)</label></form>`,
    foot: `${d ? '<button class="btn danger" id="rt-x" style="margin-right:auto">Excluir</button>' : ''}<button class="btn" data-close>Cancelar</button><button class="btn primary" id="rt-ok">Salvar</button>`,
    onMount: (m, fechar) => {
      $('#rt-ok', m).onclick = async () => {
        const f = Object.fromEntries(new FormData($('#rt-f', m)));
        if (!f.veiculo_id) return toast('Escolha o veículo.', true);
        if (!RT.identificadorValido(f.identificador)) return toast('Identificador inválido: de 3 a 64 letras, números, ponto, traço, dois-pontos ou sublinhado.', true);
        try { await rpc('rast_dispositivo_salvar', { p_empresa: state.empresa.id, p: { ...f, id: d?.id || null, identificador: f.identificador.trim(), ativo: !!f.ativo } }); fechar(); toast('Rastreador salvo.'); await recarregar(root); } catch (e) { fail(e); }
      };
      const x = $('#rt-x', m); if (x) x.onclick = async () => {
        if (!confirm(`Excluir o rastreador ${d.identificador} e as ${d.posicoes} posição(ões) dele? Não há como desfazer. Para trocar de aparelho, prefira desativar.`)) return;
        try { await rpc('rast_dispositivo_excluir', { p_id: d.id }); fechar(); toast('Rastreador excluído.'); await recarregar(root); } catch (e) { fail(e); }
      };
    } });
}

function posicaoTeste(root, d) {
  const g = D.cfg;
  modal({ title: `Posição de teste · ${d.codigo}`, narrow: true,
    body: `<div class="muted small" style="margin-bottom:8px">Lança uma posição como se o rastreador tivesse enviado, para conferir o mapa e os alertas. Fica marcada como teste e pode ser apagada depois.</div>
      <form id="rt-f" class="rt-g"><label class="c3">Latitude<input name="lat" required value="${g.base_lat ?? '-8.283000'}"></label><label class="c3">Longitude<input name="lng" required value="${g.base_lng ?? '-35.976000'}"></label>
      <label class="c3">Velocidade (km/h)<input type="number" name="velocidade" min="0" max="400" value="0"></label><label class="c3">Ignição<select name="ignicao"><option value="true">Ligada</option><option value="false">Desligada</option></select></label></form>`,
    foot: '<button class="btn" data-close>Cancelar</button><button class="btn primary" id="rt-ok">Lançar</button>',
    onMount: (m, fechar) => { $('#rt-ok', m).onclick = async () => {
      const f = Object.fromEntries(new FormData($('#rt-f', m))), lat = RT.coordenada(f.lat, 90), lng = RT.coordenada(f.lng, 180);
      if (lat === null || lng === null) return toast('Confira a latitude e a longitude.', true);
      try { const r = await rpc('rast_simular', { p_dispositivo: d.id, p: { lat, lng, velocidade: Number(f.velocidade) || 0, ignicao: f.ignicao === 'true' } });
        fechar(); toast(r.gravadas ? 'Posição de teste lançada.' : 'A posição não foi aceita.', !r.gravadas); ui.sel = d.veiculo_id; ui.aba = 'mapa'; await recarregar(root); } catch (e) { fail(e); }
    }; } });
}

// ---------- Integração (administrador) ----------
function tabIntegracao(c, root) {
  const g = D.cfg, url = RT.endereco(SUPABASE_URL, state.empresa.id);
  c.innerHTML = `<div class="card"><h3 class="rt-h3">O que entregar ao fornecedor do rastreador</h3>
      <div class="muted small" style="margin-bottom:10px">Qualquer rastreador que envie as posições para um endereço na internet (webhook ou encaminhamento de dados) funciona. O fornecedor precisa de duas coisas: o endereço e a chave.</div>
      <div class="rt-g"><label class="c6">1. Endereço de recepção<div class="rt-cod" id="rt-url">${esc(url)}</div></label>
      <label class="c6">2. Chave de recepção<div>${g.tem_chave ? `Gerada em ${hora(g.chave_gerada_em)} por ${esc(g.chave_gerada_por || '—')} · termina em <code>…${esc(g.chave_final || '')}</code>` : '<span class="rt-s warn">Ainda não gerada</span>'}</div>
        <div class="muted small">A chave aparece uma única vez, na hora em que é gerada. A plataforma guarda só o resumo dela. Gerar uma nova invalida a anterior.</div></label></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="rt-copiar">Copiar o endereço</button><button class="btn primary" id="rt-chave">${g.tem_chave ? 'Gerar nova chave' : 'Gerar a chave'}</button></div>
      <div class="muted small" style="margin-top:10px">A chave vai no cabeçalho <code>x-chave</code>, em <code>Authorization: Bearer</code> ou, se o fornecedor só aceitar endereço, no final dele: <code>&amp;k=CHAVE</code>. Velocidade em nós: acrescente <code>&amp;nos=1</code>.</div></div>
    <div class="card" style="margin-top:12px"><h3 class="rt-h3">Formato das posições</h3>
      <div class="muted small" style="margin-bottom:8px">Obrigatórios: o identificador do aparelho, a latitude e a longitude. Os nomes dos campos podem vir em português ou inglês; até 500 posições por chamada.</div>
      <div class="rt-cod">${esc(JSON.stringify(FMT.EXEMPLO, null, 1))}</div>
      <div class="muted small" style="margin:10px 0 4px">Comando de teste para o técnico do fornecedor:</div><div class="rt-cod">${esc(RT.comandoTeste(url, D.dispositivos.find(d => d.ativo)?.identificador))}</div></div>
    <div class="card" style="margin-top:12px"><h3 class="rt-h3">Conferir o que o fornecedor envia</h3>
      <div class="muted small" style="margin-bottom:8px">Cole aqui um exemplo do que o fornecedor manda. A plataforma mostra como vai ler, sem gravar nada.</div>
      <textarea id="rt-amostra" rows="6" style="width:100%;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px" placeholder='{"imei":"860000000000001","latitude":-8.283,"longitude":-35.976,"speed":40}'></textarea>
      <div style="margin-top:8px"><button class="btn" id="rt-ler">Conferir</button></div><div id="rt-lido" style="margin-top:8px"></div></div>
    <div class="card" style="margin-top:12px"><h3 class="rt-h3">Recepção</h3><div class="rt-traj">
      <div><div class="muted small">Situação</div><b>${g.ativo ? 'Ligada' : 'Desligada'}</b></div><div><div class="muted small">Fornecedor</div><b>${esc(g.fornecedor || '—')}</b></div>
      <div><div class="muted small">Última posição recebida</div><b>${hora(g.ultima_recepcao)}</b></div><div><div class="muted small">Posições gravadas</div><b>${Number(g.recebidas || 0).toLocaleString('pt-BR')}</b></div>
      <div><div class="muted small">Recusadas</div><b>${Number(g.recusadas || 0).toLocaleString('pt-BR')}</b></div></div>
      <div class="muted small" style="margin-top:8px">Recusadas: coordenada inválida, hora muito antiga ou no futuro, ou aparelho que não está cadastrado na aba Rastreadores.</div></div>`;
  $('#rt-copiar', c).onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Endereço copiado.'); } catch { toast('Selecione o endereço e copie.', true); } };
  $('#rt-chave', c).onclick = async () => {
    if (g.tem_chave && !confirm('Gerar uma nova chave? A chave atual deixa de valer na hora e o fornecedor precisa receber a nova.')) return;
    try { const k = await rpc('rast_chave_gerar', { p_empresa: state.empresa.id });
      modal({ title: 'Chave de recepção', narrow: true, fixo: true, body: `<div class="muted small" style="margin-bottom:8px">Copie agora e entregue ao fornecedor por um canal seguro. Ela não será mostrada de novo.</div><div class="rt-cod" id="rt-k">${esc(k)}</div>`,
        foot: '<button class="btn" id="rt-kc">Copiar</button><button class="btn primary" data-close>Já guardei</button>',
        onMount: (m) => { $('#rt-kc', m).onclick = async () => { try { await navigator.clipboard.writeText(k); toast('Chave copiada.'); } catch { toast('Selecione a chave e copie.', true); } }; } });
      await carregar(); pintar(root);
    } catch (e) { fail(e); }
  };
  $('#rt-ler', c).onclick = () => {
    const t = $('#rt-amostra', c).value.trim(), o = $('#rt-lido', c); let lido = [];
    try { lido = FMT.normalizar(t.startsWith('{') || t.startsWith('[') ? JSON.parse(t) : Object.fromEntries(new URLSearchParams(t.replace(/^[^?]*\?/, '')))); } catch { o.innerHTML = '<span class="rt-s neg">Não é um JSON válido.</span>'; return; }
    if (!lido.length) { o.innerHTML = '<span class="rt-s neg">Nenhuma posição reconhecida: faltou o identificador do aparelho, a latitude ou a longitude.</span>'; return; }
    o.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Aparelho</th><th>Cadastrado</th><th>Latitude</th><th>Longitude</th><th>Velocidade</th><th>Ignição</th><th>Hodômetro</th><th>Hora</th></tr></thead><tbody>${lido.slice(0, 20).map(p => `<tr><td><code>${esc(p.dispositivo)}</code></td>
      <td>${D.dispositivos.some(d => d.ativo && d.identificador === p.dispositivo) ? selo(['Sim', 'pos']) : selo(['Não', 'warn'])}</td><td>${p.lat}</td><td>${p.lng}</td><td>${p.velocidade ?? '—'}${p.velocidade !== null ? ' km/h' : ''}</td><td>${p.ignicao === null ? '—' : p.ignicao ? 'ligada' : 'desligada'}</td><td>${p.odometro_km ?? '—'}</td><td>${p.em ? hora(p.em) : 'hora da chegada'}</td></tr>`).join('')}</tbody></table></div>`;
  };
}

// ---------- Parâmetros (administrador) ----------
function tabParametros(c, root) {
  const g = D.cfg, n = (nome, rot, min, max, un) => `<label class="c2">${rot}<input type="number" name="${nome}" min="${min}" max="${max}" value="${g[nome]}" required><span class="muted small">${un}</span></label>`;
  c.innerHTML = `<div class="card"><form id="rt-p" class="rt-g">
      <label class="c3" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="ativo" ${g.ativo ? 'checked' : ''}> Recepção ligada (aceita as posições do fornecedor)</label>
      <label class="c3">Fornecedor do rastreador<input name="fornecedor" maxlength="80" value="${esc(g.fornecedor || '')}" placeholder="a definir"></label>
      <div class="c6" style="grid-column:span 6"><div class="small" style="margin-bottom:4px">Quem consulta o rastreamento</div><div style="display:flex;gap:12px;flex-wrap:wrap">${RT.PAPEIS.map(([p, t]) => `<label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" name="papel" value="${p}" ${g.consulta_papeis.includes(p) ? 'checked' : ''} ${p === 'admin' ? 'disabled' : ''}> ${t}</label>`).join('')}</div></div>
      ${n('parado_min', 'Parado depois de', 1, 240, 'minutos sem andar')}${n('sem_sinal_min', 'Sem sinal depois de', 2, 1440, 'minutos sem posição')}${n('velocidade_max', 'Limite de velocidade', 20, 200, 'km/h (acima disso a tela destaca)')}
      ${n('atualizar_seg', 'Atualizar a tela a cada', 10, 600, 'segundos')}${n('guardar_dias', 'Guardar o histórico por', 7, 730, 'dias (depois é apagado sozinho)')}${n('base_raio_m', 'Raio da empresa', 50, 5000, 'metros (dentro disso = na empresa)')}
      <label class="c3">Latitude da empresa<input name="base_lat" value="${g.base_lat ?? ''}" placeholder="-8.283000"></label><label class="c3">Longitude da empresa<input name="base_lng" value="${g.base_lng ?? ''}" placeholder="-35.976000"></label>
      <div class="c6 muted small" style="grid-column:span 6">Para achar a coordenada: no Google Maps, clique com o botão direito sobre a empresa e copie os dois números.</div></form>
    <div style="margin-top:12px"><button class="btn primary" id="rt-salvar">Salvar parâmetros</button></div></div>`;
  $('#rt-salvar', c).onclick = async () => {
    const fd = new FormData($('#rt-p', c)), f = Object.fromEntries(fd), int = (k) => parseInt(f[k], 10);
    const p = { ativo: !!f.ativo, fornecedor: f.fornecedor || '', consulta_papeis: ['admin', ...fd.getAll('papel')], parado_min: int('parado_min'), sem_sinal_min: int('sem_sinal_min'), velocidade_max: int('velocidade_max'),
      atualizar_seg: int('atualizar_seg'), guardar_dias: int('guardar_dias'), base_raio_m: int('base_raio_m'), base_lat: RT.coordenada(f.base_lat, 90), base_lng: RT.coordenada(f.base_lng, 180) };
    if ((f.base_lat.trim() && p.base_lat === null) || (f.base_lng.trim() && p.base_lng === null)) return toast('Confira a latitude e a longitude da empresa.', true);
    const erro = RT.validarParametros(p); if (erro) return toast(erro, true);
    if (p.ativo && !g.tem_chave) return toast('Gere a chave de recepção na aba Integração antes de ligar.', true);
    try { await rpc('rast_config_salvar', { p_empresa: state.empresa.id, p: { ...p, base_lat: p.base_lat === null ? '' : String(p.base_lat), base_lng: p.base_lng === null ? '' : String(p.base_lng) } });
      toast('Parâmetros salvos.'); document.dispatchEvent(new Event('rast-config')); await render(root); } catch (e) { fail(e); }
  };
}
