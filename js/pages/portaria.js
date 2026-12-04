// Logística › Portaria (LOG007) — SQL 210, 04/12/2026. Etapa 1.
// Pedido do Renan: "Precisaremos de uma ferramenta para a portaria. Registro de carros que entram e saem, documentos recebidos..."
// Veículos e pessoas (entrada e saída; veículo da empresa: saída e retorno com quilometragem), documentos e encomendas
// (protocolo e baixa na retirada) e saída de material (por nota fiscal ou por autorização do escritório).
// Uso em computador na guarita, por quem tem o perfil "portaria". A portaria registra: nada vai ao financeiro, ao estoque ou ao fiscal.
import { sb, state, q } from '../lib/data.js';
import { $, $$, esc, toast, fail, modal, today, dateBR, debounce } from '../lib/ui.js';
import { abrirRelatorio } from '../lib/relatorio.js';
import * as PT from '../lib/portaria.js';

export const title = 'Portaria';
const menos = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
const ui = { aba: 'agora', de: '', ate: '', busca: '', sitA: 'todos', tipoA: 'todos', sitP: 'todos', sitS: 'todos' };
let D = null, relogio = null;
const rpc = (f, a) => q(sb.rpc(f, a));
const selo = (par) => `<span class="pt-s ${par[1] || ''}">${esc(par[0])}</span>`;
const hora = (s) => (s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
const ABAS = [['agora', 'Agora'], ['acessos', 'Veículos e pessoas'], ['protocolos', 'Documentos e encomendas'], ['saidas', 'Saída de material'], ['parametros', 'Parâmetros']];
const fimDoDia = (d) => d + 'T23:59:59.999-03:00', iniDoDia = (d) => d + 'T00:00:00-03:00';

async function carregar() {
  const e = state.empresa.id;
  if (!ui.de) { ui.ate = today(); ui.de = menos(ui.ate, 7); }
  const cfg = await rpc('port_configurar', { p_empresa: e });
  const per = (t, col) => q(sb.from(t).select('*').eq('empresa_id', e).gte(col, iniDoDia(ui.de)).lte(col, fimDoDia(ui.ate)).order('numero', { ascending: false }).limit(2000));
  const [aP, aA, pP, pA, sP, sA, dest] = await Promise.all([per('port_acessos', 'criado_em'), q(sb.from('port_acessos').select('*').eq('empresa_id', e).in('situacao', ['dentro', 'fora'])),
    per('port_protocolos', 'recebido_em'), q(sb.from('port_protocolos').select('*').eq('empresa_id', e).eq('situacao', 'aguardando')),
    per('port_saidas', 'criado_em'), q(sb.from('port_saidas').select('*').eq('empresa_id', e).in('situacao', ['autorizada', 'saiu'])),
    rpc('port_destinatarios', { p_empresa: e }).catch(() => [])]);
  const junta = (a, b) => { const m = new Map(); [...a, ...b].forEach(x => m.set(x.id, x)); return [...m.values()].sort((x, y) => y.numero - x.numero); };
  D = { cfg: { ...PT.CFG0, ...cfg }, acessos: junta(aP, aA), protocolos: junta(pP, pA), saidas: junta(sP, sA.filter(s => s.situacao === 'autorizada' || s.retorna)), dest: dest || [] };
}

export async function render(root) {
  const par = new URLSearchParams(location.hash.split('?')[1] || '');
  if (par.get('aba') && ABAS.some(a => a[0] === par.get('aba'))) ui.aba = par.get('aba');
  root.innerHTML = '<div class="loading">Carregando…</div>';
  try { await carregar(); } catch (e) { console.error(e); root.innerHTML = `<div class="card"><div class="empty">${/port_configurar|port_acessos/.test(e.message || '') && !/Sem acesso/.test(e.message || '') ? 'Esta tela precisa do SQL 210.' : 'Não foi possível abrir a portaria. ' + esc(e.message || '')}</div></div>`; return; }
  pintar(root);
  clearInterval(relogio);   // o tempo de permanência anda sozinho enquanto a tela está aberta
  relogio = setInterval(() => { if (!root.isConnected) return clearInterval(relogio); if (ui.aba === 'agora' && !document.querySelector('.modal-back')) pintar(root); }, 60000);
}
const recarregar = async (root) => { await carregar(); pintar(root); };

function pintar(root) {
  const g = D.cfg, r = PT.resumo(D, g), abas = ABAS.filter(([k]) => k !== 'parametros' || g.admin);
  if (!abas.some(a => a[0] === ui.aba)) ui.aba = 'agora';
  const k = (rot, val, sub, aba, cl = '') => `<div class="kpi clickable" data-ir="${aba}"><div class="k-label">${rot}</div><div class="k-value ${cl}">${val}</div><div class="k-sub">${sub}</div></div>`;
  root.innerHTML = `<style>
    .pt-s{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;background:var(--primary-soft);white-space:nowrap}.pt-s.pos{background:var(--pos-soft);color:var(--pos)}.pt-s.warn{background:var(--warn-soft);color:var(--warn)}.pt-s.neg{background:var(--neg-soft);color:var(--neg)}.pt-s.info{background:var(--primary-soft);color:var(--primary)}
    .pt-g{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.pt-g label{display:flex;flex-direction:column;gap:4px;font-size:13px}.pt-g .c2{grid-column:span 2}.pt-g .c3{grid-column:span 3}.pt-g .c4{grid-column:span 4}.pt-g .c6{grid-column:span 6}.pt-g [hidden]{display:none!important}
    @media(max-width:700px){.pt-g label{grid-column:span 6!important}}
    .pt-acoes{display:flex;gap:8px;flex-wrap:wrap}.pt-placa{font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:700;letter-spacing:.5px}
    .pt-dica{font-size:12px;color:var(--muted);min-height:16px}.pt-h3{margin:0 0 8px;font-size:15px}
  </style>
  <div class="mm-topo"><div><h2 style="margin:0">Portaria</h2><div class="muted small">Quem entrou e saiu, o que chegou para cada setor e o que saiu pelo portão. A portaria registra; nada vai ao financeiro, ao estoque ou ao fiscal.</div></div>
    <div class="pt-acoes">${g.opera ? '<button class="btn primary" id="pt-nv">+ Veículo</button><button class="btn primary" id="pt-np">+ Pessoa</button><button class="btn" id="pt-nd">+ Documento ou encomenda</button><button class="btn" id="pt-ns">+ Saída de material</button>' : ''}
      ${g.autoriza ? '<button class="btn" id="pt-na">Autorizar saída de material</button>' : ''}</div></div>
  <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${k('Veículos dentro', r.veiculosDentro, r.permanenciaLonga ? `${r.permanenciaLonga} há mais de ${g.horas_alerta_permanencia} h` : 'no pátio agora', 'agora', r.permanenciaLonga ? 'warn' : '')}
    ${k('Pessoas dentro', r.pessoasDentro, 'visitantes, prestadores e acompanhantes', 'agora')}
    ${k('Veículos da empresa fora', r.propriosFora, 'saíram e não retornaram', 'agora')}
    ${k('Documentos a retirar', r.protocolosAguardando, r.protocolosParados ? `${r.protocolosParados} há ${g.dias_alerta_protocolo} dia(s) ou mais` : 'aguardando o destinatário', 'protocolos', r.protocolosParados ? 'warn' : '')}
    ${k('Saídas autorizadas', r.saidasAutorizadas, 'material liberado, ainda não saiu', 'saidas', r.saidasAutorizadas ? 'warn' : '')}
    ${k('Material a retornar', r.retornosPendentes, r.retornosAtrasados ? `${r.retornosAtrasados} com a previsão vencida` : 'saiu e deve voltar', 'saidas', r.retornosAtrasados ? 'neg' : '')}</div>
  <div class="card toolbar" style="margin-top:12px"><div class="chips" id="pt-abas">${abas.map(([a, t]) => `<span class="chip ${ui.aba === a ? 'on' : ''}" data-a="${a}">${t}</span>`).join('')}</div></div>
  <div id="pt-corpo" style="margin-top:12px"></div>`;
  $('#pt-abas', root).onclick = (ev) => { const a = ev.target.closest('[data-a]')?.dataset.a; if (a && a !== ui.aba) { ui.aba = a; ui.busca = ''; pintar(root); } };
  $$('.kpi[data-ir]', root).forEach(x => x.onclick = () => { ui.aba = x.dataset.ir; ui.busca = ''; if (ui.aba === 'protocolos') ui.sitP = 'aguardando'; pintar(root); });
  const liga = (id, fn) => { const b = $(id, root); if (b) b.onclick = fn; };
  liga('#pt-nv', () => novoAcesso(root, 'veiculo')); liga('#pt-np', () => novoAcesso(root, 'pessoa')); liga('#pt-nd', () => novoProtocolo(root));
  liga('#pt-ns', () => novaSaida(root, null)); liga('#pt-na', () => autorizarSaida(root));
  ({ agora: tabAgora, acessos: tabAcessos, protocolos: tabProtocolos, saidas: tabSaidas, parametros: tabParametros })[ui.aba]($('#pt-corpo', root), root);
}

// ---------- células e ações comuns ----------
const quem = (a) => `<b>${esc(a.pessoa_nome)}</b>${a.acompanhantes ? ` <span class="muted">+${a.acompanhantes}</span>` : ''}<div class="small muted">${esc([a.empresa_origem, a.pessoa_documento].filter(Boolean).join(' · '))}</div>`;
const onde = (x) => esc([x.destino_setor, x.destino_nome].filter(Boolean).join(' · ') || '—');
const placaCel = (a) => (a.tipo === 'veiculo' ? `<span class="pt-placa">${esc(PT.placaFmt(a.placa))}</span>${a.veiculo ? `<div class="small muted">${esc(a.veiculo)}</div>` : ''}` : '<span class="muted">a pé</span>');
function ligarLinhas(c, root) {
  $$('[data-fechar]', c).forEach(b => b.onclick = (ev) => { ev.stopPropagation(); fecharAcesso(D.acessos.find(a => a.id === b.dataset.fechar), root); });
  $$('[data-baixar]', c).forEach(b => b.onclick = (ev) => { ev.stopPropagation(); baixarProtocolo(D.protocolos.find(p => p.id === b.dataset.baixar), root); });
  $$('[data-liberar]', c).forEach(b => b.onclick = (ev) => { ev.stopPropagation(); novaSaida(root, D.saidas.find(s => s.id === b.dataset.liberar)); });
  $$('[data-retorno]', c).forEach(b => b.onclick = (ev) => { ev.stopPropagation(); retornoSaida(D.saidas.find(s => s.id === b.dataset.retorno), root); });
  $$('tr[data-ver]', c).forEach(tr => tr.onclick = () => { const [t, id] = tr.dataset.ver.split(':'); ficha(t, id, root); });
}

// ---------- Agora: o que está em aberto ----------
function tabAgora(c, root) {
  const g = D.cfg, hoje = today();
  const dentro = D.acessos.filter(a => a.situacao === 'dentro').sort((a, b) => (a.entrada_em || '').localeCompare(b.entrada_em || ''));
  const fora = D.acessos.filter(a => a.situacao === 'fora'), prot = D.protocolos.filter(p => p.situacao === 'aguardando').sort((a, b) => a.numero - b.numero);
  const aut = D.saidas.filter(s => s.situacao === 'autorizada'), ret = D.saidas.filter(PT.aguardaRetorno);
  const vazio = (n, t) => `<tr><td colspan="${n}" class="empty">${t}</td></tr>`;
  c.innerHTML = `<div class="card"><h3 class="pt-h3">Dentro agora</h3><div class="table-wrap"><table><thead><tr><th>Nº</th><th>Placa</th><th>Categoria</th><th>Motorista ou visitante</th><th>Destino</th><th>Entrada</th><th>Há</th><th></th></tr></thead><tbody>
      ${dentro.map(a => { const longa = PT.permanenciaLonga(a, g); return `<tr data-ver="acesso:${a.id}" class="clickable"><td>${a.numero}</td><td>${placaCel(a)}</td><td>${esc(PT.CATEGORIAS[a.categoria])}</td><td style="white-space:normal">${quem(a)}</td><td style="white-space:normal">${onde(a)}</td>
        <td>${hora(a.entrada_em)}</td><td class="${longa ? 'neg' : ''}">${PT.duracao(PT.minutos(a))}</td><td>${g.opera ? `<button class="btn small primary" data-fechar="${a.id}">Registrar saída</button>` : ''}</td></tr>`; }).join('') || vazio(8, 'Ninguém de fora dentro da empresa neste momento.')}</tbody></table></div></div>
    ${fora.length ? `<div class="card" style="margin-top:12px"><h3 class="pt-h3">Veículos da empresa fora</h3><div class="table-wrap"><table><thead><tr><th>Nº</th><th>Placa</th><th>Motorista</th><th>Motivo</th><th>Saída</th><th>Km na saída</th><th>Há</th><th></th></tr></thead><tbody>
      ${fora.map(a => `<tr data-ver="acesso:${a.id}" class="clickable"><td>${a.numero}</td><td>${placaCel(a)}</td><td>${esc(a.pessoa_nome)}</td><td style="white-space:normal">${esc(a.motivo || '')}</td><td>${hora(a.saida_em)}</td><td>${a.km_saida ?? '—'}</td><td>${PT.duracao(PT.minutos(a))}</td>
        <td>${g.opera ? `<button class="btn small primary" data-fechar="${a.id}">Registrar retorno</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
    <div class="card" style="margin-top:12px"><h3 class="pt-h3">Documentos e encomendas aguardando retirada</h3><div class="table-wrap"><table><thead><tr><th>Nº</th><th>Tipo</th><th>Remetente</th><th>Para</th><th>Recebido</th><th>Parado há</th><th></th></tr></thead><tbody>
      ${prot.map(p => { const d = PT.diasParado(p); return `<tr data-ver="protocolo:${p.id}" class="clickable"><td>${p.numero}</td><td>${esc(p.tipo)}${p.volumes > 1 ? ` <span class="muted">(${p.volumes} vol.)</span>` : ''}</td><td style="white-space:normal">${esc(p.remetente)}${p.referencia ? `<div class="small muted">${esc(p.referencia)}</div>` : ''}</td><td style="white-space:normal">${onde(p)}</td>
        <td>${hora(p.recebido_em)}</td><td class="${PT.protocoloParado(p, g) ? 'neg' : ''}">${d ? d + ' dia(s)' : 'hoje'}</td><td>${g.opera ? `<button class="btn small primary" data-baixar="${p.id}">Entregar</button>` : ''}</td></tr>`; }).join('') || vazio(7, 'Nada aguardando retirada.')}</tbody></table></div></div>
    ${aut.length || ret.length ? `<div class="card" style="margin-top:12px"><h3 class="pt-h3">Saída de material: a liberar e a retornar</h3><div class="table-wrap"><table><thead><tr><th>Nº</th><th>Material</th><th>Destino</th><th>Autorizado por</th><th>Situação</th><th></th></tr></thead><tbody>
      ${[...aut, ...ret].map(s => `<tr data-ver="saida:${s.id}" class="clickable"><td>${s.numero}</td><td style="white-space:normal">${esc(s.descricao)}${s.quantidade ? `<div class="small muted">${esc(s.quantidade)}</div>` : ''}</td><td style="white-space:normal">${esc(s.destino || '—')}</td><td>${esc(s.autorizada_por_nome || (s.origem === 'nota' ? 'NF ' + s.nota_numero : '—'))}</td>
        <td>${s.situacao === 'autorizada' ? selo(PT.SIT_SAIDA.autorizada) : `<span class="${PT.retornoAtrasado(s, hoje) ? 'neg' : ''}">a retornar${s.previsao_retorno ? ' até ' + dateBR(s.previsao_retorno) : ''}</span>`}</td>
        <td>${g.opera ? (s.situacao === 'autorizada' ? `<button class="btn small primary" data-liberar="${s.id}">Liberar saída</button>` : `<button class="btn small primary" data-retorno="${s.id}">Registrar retorno</button>`) : ''}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`;
  ligarLinhas(c, root);
}

// ---------- barra de período e busca das listas ----------
function barra(c, root, { sits, chave, extra = '', rel }) {
  const el = document.createElement('div'); el.className = 'card toolbar';
  el.innerHTML = `<input id="pt-busca" placeholder="Buscar por número, placa, nome, empresa, setor…" value="${esc(ui.busca)}" style="min-width:220px;flex:1">
    <select id="pt-sit">${sits.map(([v, t]) => `<option value="${v}" ${ui[chave] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>${extra}
    <label class="small">De <input type="date" id="pt-de" value="${ui.de}"></label><label class="small">até <input type="date" id="pt-ate" value="${ui.ate}"></label>
    <span class="spacer"></span><button class="btn small" id="pt-rel">Gerar relatório</button>`;
  c.appendChild(el);
  $('#pt-busca', el).oninput = debounce((e) => { ui.busca = e.target.value; rel.lista(); }, 200);
  $('#pt-sit', el).onchange = (e) => { ui[chave] = e.target.value; rel.lista(); };
  const periodo = async () => { const de = $('#pt-de', el).value, ate = $('#pt-ate', el).value; if (!de || !ate || de > ate) return toast('Confira o período.', true); ui.de = de; ui.ate = ate; try { await recarregar(root); } catch (e) { fail(e); } };
  $('#pt-de', el).onchange = periodo; $('#pt-ate', el).onchange = periodo;
  $('#pt-rel', el).onclick = rel.gerar;
  return el;
}
const parametrosRel = (sit) => [['Período', `${dateBR(ui.de)} a ${dateBR(ui.ate)}`], ['Situação', sit], ['Busca', ui.busca || 'todas']];
const RODAPE = 'Base: Logística › Portaria (LOG007). Registro feito na portaria, com o nome de quem lançou. Em aberto fora do período também aparecem.';

function tabAcessos(c, root) {
  c.innerHTML = '';
  const SITS = [['todos', 'Todas as situações'], ['abertos', 'Em aberto'], ['encerrado', 'Encerrados'], ['cancelado', 'Cancelados']];
  const filtro = () => PT.filtrarAcessos(D.acessos, { sit: ui.sitA, tipo: ui.tipoA, busca: ui.busca });
  const corpo = document.createElement('div'); corpo.className = 'card'; corpo.style.marginTop = '12px';
  const lista = () => { const L = filtro();
    corpo.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Nº</th><th>Placa</th><th>Categoria</th><th>Motorista ou visitante</th><th>Destino</th><th>Abertura</th><th>Fechamento</th><th>Tempo</th><th>Situação</th><th></th></tr></thead><tbody>
      ${L.map(a => `<tr data-ver="acesso:${a.id}" class="clickable"><td>${a.numero}</td><td>${placaCel(a)}</td><td>${esc(PT.CATEGORIAS[a.categoria])}</td><td style="white-space:normal">${quem(a)}</td><td style="white-space:normal">${onde(a)}</td>
        <td>${hora(PT.abertura(a))}</td><td>${hora(PT.fechamento(a))}</td><td>${PT.duracao(PT.minutos(a))}</td><td>${selo(PT.SIT_ACESSO[a.situacao])}</td>
        <td>${D.cfg.opera && ['dentro', 'fora'].includes(a.situacao) ? `<button class="btn small primary" data-fechar="${a.id}">${a.situacao === 'fora' ? 'Retorno' : 'Saída'}</button>` : ''}</td></tr>`).join('')
        || `<tr><td colspan="10" class="empty">${D.acessos.length ? 'Nenhum registro com este filtro.' : 'Nenhum registro no período.'}</td></tr>`}</tbody></table></div>${L.length ? `<p class="muted small" style="margin:8px 0 0">${L.length} registro(s)</p>` : ''}`;
    ligarLinhas(corpo, root); };
  barra(c, root, { sits: SITS, chave: 'sitA', extra: `<select id="pt-tipo"><option value="todos">Veículos e pessoas</option><option value="veiculo" ${ui.tipoA === 'veiculo' ? 'selected' : ''}>Só veículos</option><option value="pessoa" ${ui.tipoA === 'pessoa' ? 'selected' : ''}>Só pessoas a pé</option>${PT.CAT_VEICULO.map(k => `<option value="${k}" ${ui.tipoA === k ? 'selected' : ''}>${PT.CATEGORIAS[k]}</option>`).join('')}</select>`,
    rel: { lista, gerar: () => abrirRelatorio({ rel: 'Livro da portaria', nome: 'Livro da portaria', titulo: 'LIVRO DA PORTARIA', subtitulo: 'Veículos e pessoas', paisagem: true, corpo: PT.livroHTML([...filtro()].reverse(), { esc }),
      parametros: parametrosRel(SITS.find(s => s[0] === ui.sitA)[1]), rodape: RODAPE }) } });
  $('#pt-tipo', c).onchange = (e) => { ui.tipoA = e.target.value; lista(); };
  c.appendChild(corpo); lista();
}

function tabProtocolos(c, root) {
  c.innerHTML = '';
  const SITS = [['todos', 'Todas as situações'], ['aguardando', 'Aguardando retirada'], ['entregue', 'Entregues'], ['devolvido', 'Devolvidos'], ['cancelado', 'Cancelados']];
  const filtro = () => PT.filtrarProtocolos(D.protocolos, { sit: ui.sitP, busca: ui.busca });
  const corpo = document.createElement('div'); corpo.className = 'card'; corpo.style.marginTop = '12px';
  const lista = () => { const L = filtro();
    corpo.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Nº</th><th>Recebido</th><th>Tipo</th><th>Remetente</th><th>Para</th><th>Situação</th><th>Retirado por</th><th></th></tr></thead><tbody>
      ${L.map(p => `<tr data-ver="protocolo:${p.id}" class="clickable"><td>${p.numero}</td><td>${hora(p.recebido_em)}</td><td>${esc(p.tipo)}${p.volumes > 1 ? ` <span class="muted">(${p.volumes} vol.)</span>` : ''}</td>
        <td style="white-space:normal">${esc(p.remetente)}<div class="small muted">${esc([p.entregador, p.referencia].filter(Boolean).join(' · '))}</div></td><td style="white-space:normal">${onde(p)}</td><td>${selo(PT.SIT_PROTOCOLO[p.situacao])}</td>
        <td>${esc(p.baixa_para || '')}${p.baixa_em ? `<div class="small muted">${hora(p.baixa_em)}</div>` : ''}</td><td>${D.cfg.opera && p.situacao === 'aguardando' ? `<button class="btn small primary" data-baixar="${p.id}">Entregar</button>` : ''}</td></tr>`).join('')
        || `<tr><td colspan="8" class="empty">${D.protocolos.length ? 'Nenhum protocolo com este filtro.' : 'Nenhum documento ou encomenda no período.'}</td></tr>`}</tbody></table></div>${L.length ? `<p class="muted small" style="margin:8px 0 0">${L.length} protocolo(s)</p>` : ''}`;
    ligarLinhas(corpo, root); };
  barra(c, root, { sits: SITS, chave: 'sitP', rel: { lista, gerar: () => abrirRelatorio({ rel: 'Protocolo de documentos e encomendas', nome: 'Protocolo da portaria', titulo: 'PROTOCOLO DA PORTARIA', subtitulo: 'Documentos e encomendas recebidos', paisagem: true,
    corpo: PT.protocolosHTML([...filtro()].reverse(), { esc }), parametros: parametrosRel(SITS.find(s => s[0] === ui.sitP)[1]), rodape: RODAPE }) } });
  c.appendChild(corpo); lista();
}

function tabSaidas(c, root) {
  c.innerHTML = '';
  const SITS = [['todos', 'Todas as situações'], ['autorizada', 'Autorizadas, a sair'], ['saiu', 'Saíram'], ['retorno', 'Aguardando retorno'], ['retornou', 'Retornaram'], ['cancelada', 'Canceladas']], hoje = today();
  const filtro = () => PT.filtrarSaidas(D.saidas, { sit: ui.sitS, busca: ui.busca });
  const corpo = document.createElement('div'); corpo.className = 'card'; corpo.style.marginTop = '12px';
  const lista = () => { const L = filtro();
    corpo.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Nº</th><th>Documento</th><th>Material</th><th>Destino</th><th>Portador</th><th>Saída</th><th>Retorno</th><th>Situação</th><th></th></tr></thead><tbody>
      ${L.map(s => `<tr data-ver="saida:${s.id}" class="clickable"><td>${s.numero}</td><td>${s.origem === 'nota' ? `NF ${esc(s.nota_numero)}${s.nota_id ? '' : '<div class="small warn">não localizada na plataforma</div>'}` : `Autorização<div class="small muted">${esc(s.autorizada_por_nome || '')}</div>`}</td>
        <td style="white-space:normal">${esc(s.descricao)}${s.quantidade ? `<div class="small muted">${esc(s.quantidade)}</div>` : ''}</td><td style="white-space:normal">${esc(s.destino || '—')}</td>
        <td>${esc(s.portador_nome || '—')}${s.placa ? `<div class="small pt-placa">${esc(PT.placaFmt(s.placa))}</div>` : ''}</td><td>${hora(s.saiu_em)}</td>
        <td>${!s.retorna ? '<span class="muted">não retorna</span>' : s.situacao === 'retornou' ? hora(s.retornou_em) : `<span class="${PT.retornoAtrasado(s, hoje) ? 'neg' : ''}">${s.previsao_retorno ? 'até ' + dateBR(s.previsao_retorno) : 'sem data'}</span>`}</td><td>${selo(PT.SIT_SAIDA[s.situacao])}</td>
        <td>${D.cfg.opera ? (s.situacao === 'autorizada' ? `<button class="btn small primary" data-liberar="${s.id}">Liberar</button>` : PT.aguardaRetorno(s) ? `<button class="btn small primary" data-retorno="${s.id}">Retorno</button>` : '') : ''}</td></tr>`).join('')
        || `<tr><td colspan="9" class="empty">${D.saidas.length ? 'Nenhuma saída com este filtro.' : 'Nenhuma saída de material no período.'}</td></tr>`}</tbody></table></div>${L.length ? `<p class="muted small" style="margin:8px 0 0">${L.length} registro(s)</p>` : ''}`;
    ligarLinhas(corpo, root); };
  barra(c, root, { sits: SITS, chave: 'sitS', rel: { lista, gerar: () => abrirRelatorio({ rel: 'Saída de material', nome: 'Saída de material', titulo: 'SAÍDA DE MATERIAL', subtitulo: 'Controle da portaria', paisagem: true,
    corpo: PT.saidasHTML([...filtro()].reverse(), { esc, dateBR }), parametros: parametrosRel(SITS.find(s => s[0] === ui.sitS)[1]), rodape: RODAPE }) } });
  c.appendChild(corpo); lista();
}

// ---------- formulários ----------
const campoQuando = (rot) => `<label class="c2">${rot}<input type="datetime-local" name="quando" title="Deixe em branco para usar a hora de agora"><span class="pt-dica">em branco = agora (até ${D.cfg.retroativo_horas} h para trás)</span></label>`;
const quandoISO = (v) => (v ? new Date(v).toISOString() : null);
const campoDestino = (obrig) => `<label class="c2">Setor${obrig ? ' *' : ''}<select name="destino_setor"><option value="">—</option>${D.cfg.setores.map(s => `<option>${esc(s)}</option>`).join('')}</select></label>
  <label class="c2">Pessoa da empresa (recebe aviso)<select name="destino_user"><option value="">—</option>${D.dest.map(d => `<option value="${d.user_id}">${esc(d.nome)}</option>`).join('')}</select></label>
  <label class="c2">Ou o nome de quem procura<input name="destino_nome" maxlength="120" placeholder="quem não usa a plataforma"></label>`;
const val = (f, n) => (f[n]?.value ?? '').trim();

function novoAcesso(root, tipo) {
  const g = D.cfg, veic = tipo === 'veiculo', cats = veic ? PT.CAT_VEICULO : PT.CAT_PESSOA;
  const m = modal({ title: veic ? 'Veículo na portaria' : 'Pessoa na portaria', wide: true, body: `<form id="pt-f" class="pt-g">
      ${veic ? `<label class="c2">Placa *<input name="placa" maxlength="9" autocomplete="off" style="text-transform:uppercase" class="pt-placa" autofocus><span class="pt-dica" id="pt-sug"></span></label>` : ''}
      <label class="c2">Categoria *<select name="categoria">${cats.map(k => `<option value="${k}" ${k === (veic ? 'descarga' : 'visitante') ? 'selected' : ''}>${PT.CATEGORIAS[k]}</option>`).join('')}</select></label>
      ${veic ? '<label class="c2">Veículo (modelo, cor)<input name="veiculo" maxlength="80"></label>' : `<label class="c2">Documento${g.exigir_documento ? ' *' : ''}<input name="pessoa_documento" maxlength="30" autocomplete="off" ${veic ? '' : 'autofocus'}><span class="pt-dica" id="pt-sug"></span></label>`}
      <label class="c3">${veic ? 'Motorista *' : 'Nome *'}<input name="pessoa_nome" maxlength="120" required></label>
      ${veic ? `<label class="c3" data-so="terceiro">Documento do motorista${g.exigir_documento ? ' *' : ''}<input name="pessoa_documento" maxlength="30" autocomplete="off"></label>` : ''}
      <label class="${veic ? 'c4' : 'c3'}" data-so="terceiro">Empresa (transportadora, fornecedor, cliente)<input name="empresa_origem" maxlength="120"></label>
      <label class="c2" data-so="terceiro">Acompanhantes<input name="acompanhantes" type="number" min="0" max="60" value="0"></label>
      <span data-so="terceiro" class="c6" style="display:contents">${campoDestino(g.exigir_destino)}</span>
      <label class="c2" data-so="terceiro">Nota, pedido ou ordem de serviço<input name="documento_ref" maxlength="60"></label>
      <label class="c2" data-so="terceiro">Crachá de visitante<input name="cracha" maxlength="20"></label>
      <label class="c2" data-so="proprio" hidden>Quilometragem na saída<input name="km" inputmode="decimal"></label>
      <label class="c4">Motivo ou observação<input name="motivo" maxlength="300"></label>
      ${campoQuando(veic ? 'Hora da entrada (ou da saída, no veículo da empresa)' : 'Hora da entrada')}
    </form>`, foot: '<button class="btn" data-close>Cancelar</button><button class="btn primary" id="pt-ok">Registrar entrada</button>' });
  const f = $('#pt-f', m.el), ok = $('#pt-ok', m.el), sug = $('#pt-sug', m.el);
  const ajusta = () => { const p = f.categoria.value === 'proprio'; $$('[data-so="terceiro"]', f).forEach(x => x.hidden = p); $$('[data-so="proprio"]', f).forEach(x => x.hidden = !p); ok.textContent = p ? 'Registrar saída do veículo' : 'Registrar entrada'; };
  f.categoria.onchange = ajusta; ajusta();
  // a placa (ou o documento) já passou por aqui: preenche o que estiver em branco
  const sugerir = async () => { const pl = veic ? PT.placa(f.placa.value) : '', doc = veic ? '' : val(f, 'pessoa_documento');
    if (veic ? !PT.placaValida(pl) : doc.length < 3) { sug.textContent = ''; return; }
    try { const s = await rpc('port_sugerir', { p_empresa: state.empresa.id, p_placa: pl || null, p_documento: doc || null });
      if (!s) { sug.textContent = 'primeira vez na portaria'; return; }
      if (['dentro', 'fora'].includes(s.situacao)) { sug.innerHTML = `<span class="neg">já tem o registro nº ${s.numero} em aberto</span>`; return; }
      const poe = (n, v) => { if (f[n] && !val(f, n) && v) f[n].value = v; };
      poe('pessoa_nome', s.pessoa_nome); poe('pessoa_documento', s.pessoa_documento); poe('empresa_origem', s.empresa_origem); poe('veiculo', s.veiculo);
      if (cats.includes(s.categoria)) { f.categoria.value = s.categoria; ajusta(); }
      sug.textContent = `${s.vezes}ª passagem; última em ${hora(s.quando)}`; } catch { sug.textContent = ''; } };
  (veic ? f.placa : f.pessoa_documento).onblur = sugerir;
  if (veic) f.placa.oninput = () => { f.placa.value = f.placa.value.toUpperCase(); };
  ok.onclick = async () => { const p = { tipo, categoria: f.categoria.value, placa: veic ? PT.placa(f.placa.value) : null, veiculo: veic ? val(f, 'veiculo') : null, pessoa_nome: val(f, 'pessoa_nome'), pessoa_documento: val(f, 'pessoa_documento'),
      empresa_origem: val(f, 'empresa_origem'), acompanhantes: +f.acompanhantes.value || 0, destino_setor: val(f, 'destino_setor'), destino_user: f.destino_user.value || null, destino_nome: val(f, 'destino_nome'),
      documento_ref: val(f, 'documento_ref'), cracha: val(f, 'cracha'), km: val(f, 'km').replace(/\./g, '').replace(',', '.'), motivo: val(f, 'motivo'), quando: quandoISO(f.quando.value) };
    const erro = PT.validarAcesso(p, g); if (erro) return toast(erro, true);
    ok.disabled = true;
    try { await rpc('port_acesso_abrir', { p_empresa: state.empresa.id, p }); m.close(); toast(p.categoria === 'proprio' ? 'Saída do veículo registrada.' : 'Entrada registrada.'); await recarregar(root); } catch (e) { fail(e); ok.disabled = false; } };
}

function fecharAcesso(a, root) {
  if (!a) return; const prop = PT.ehProprio(a);
  const m = modal({ title: prop ? `Retorno do veículo — nº ${a.numero}` : `Saída — nº ${a.numero}`, narrow: true, body: `<p style="margin-top:0">${a.tipo === 'veiculo' ? `<span class="pt-placa">${esc(PT.placaFmt(a.placa))}</span> · ` : ''}<b>${esc(a.pessoa_nome)}</b>${a.empresa_origem ? ' · ' + esc(a.empresa_origem) : ''}<br>
      <span class="muted small">${prop ? 'Saiu' : 'Entrou'} em ${hora(PT.abertura(a))} · há ${PT.duracao(PT.minutos(a))}${prop && a.km_saida != null ? ` · km ${a.km_saida}` : ''}</span></p>
    <form id="pt-f" class="pt-g">${prop ? '<label class="c3">Quilometragem no retorno<input name="km" inputmode="decimal" autofocus></label>' : ''}
      <label class="${prop ? 'c3' : 'c6'}">Hora (em branco = agora)<input type="datetime-local" name="quando"></label>
      <label class="c6">Observação<input name="obs" maxlength="500" ${prop ? '' : 'autofocus'}></label></form>`,
    foot: `<button class="btn" data-close>Cancelar</button><button class="btn primary" id="pt-ok">${prop ? 'Registrar retorno' : 'Registrar saída'}</button>` });
  const f = $('#pt-f', m.el), ok = $('#pt-ok', m.el);
  ok.onclick = async () => { ok.disabled = true;
    try { await rpc('port_acesso_fechar', { p_id: a.id, p: { obs: val(f, 'obs'), quando: quandoISO(f.quando.value), km: prop ? val(f, 'km').replace(/\./g, '').replace(',', '.') : null } });
      m.close(); toast(prop ? 'Retorno registrado.' : 'Saída registrada.'); await recarregar(root); } catch (e) { fail(e); ok.disabled = false; } };
}

function novoProtocolo(root) {
  const g = D.cfg;
  const m = modal({ title: 'Documento ou encomenda recebida', wide: true, body: `<form id="pt-f" class="pt-g">
      <label class="c2">Tipo *<select name="tipo">${g.tipos_documento.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>
      <label class="c4">De quem veio (remetente) *<input name="remetente" maxlength="120" required autofocus></label>
      <label class="c2">Quem entregou<input name="entregador" maxlength="120" placeholder="Correios, transportadora, motoboy"></label>
      <label class="c2">Referência<input name="referencia" maxlength="80" placeholder="nº da nota, AR, rastreio"></label>
      <label class="c2">Volumes<input name="volumes" type="number" min="1" max="999" value="1"></label>
      ${campoDestino(true)}
      <label class="c4">Descrição<input name="descricao" maxlength="500"></label>
      ${campoQuando('Hora do recebimento')}
      <div class="c6 muted small">Informe o setor, a pessoa da empresa ou o nome de quem vai receber. A pessoa da empresa recebe o aviso na plataforma${g.avisar_destinatario ? '' : ' (o aviso está desligado nos parâmetros)'}.</div>
    </form>`, foot: '<button class="btn" data-close>Cancelar</button><button class="btn primary" id="pt-ok">Registrar recebimento</button>' });
  const f = $('#pt-f', m.el), ok = $('#pt-ok', m.el);
  ok.onclick = async () => { const p = { tipo: f.tipo.value, remetente: val(f, 'remetente'), entregador: val(f, 'entregador'), referencia: val(f, 'referencia'), volumes: +f.volumes.value || 1, destino_setor: val(f, 'destino_setor'),
      destino_user: f.destino_user.value || null, destino_nome: val(f, 'destino_nome'), descricao: val(f, 'descricao'), quando: quandoISO(f.quando.value) };
    const erro = PT.validarProtocolo(p, g); if (erro) return toast(erro, true);
    ok.disabled = true;
    try { await rpc('port_protocolo_receber', { p_empresa: state.empresa.id, p }); m.close(); toast('Recebimento registrado.'); await recarregar(root); } catch (e) { fail(e); ok.disabled = false; } };
}

function baixarProtocolo(p, root) {
  if (!p) return;
  const m = modal({ title: `Entrega do protocolo nº ${p.numero}`, narrow: true, body: `<p style="margin-top:0"><b>${esc(p.tipo)}</b> de ${esc(p.remetente)}<br><span class="muted small">Para ${onde(p)} · recebido em ${hora(p.recebido_em)}</span></p>
    <form id="pt-f" class="pt-g"><label class="c6">Quem está retirando *<input name="para" maxlength="120" value="${esc(p.destino_nome || '')}" autofocus></label>
      <label class="c6">Observação<input name="obs" maxlength="500"></label>
      <label class="c6" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="dev" style="width:auto"> Não foi entregue: devolvido ao remetente (informe o motivo na observação)</label></form>`,
    foot: '<button class="btn" data-close>Cancelar</button><button class="btn primary" id="pt-ok">Registrar entrega</button>' });
  const f = $('#pt-f', m.el), ok = $('#pt-ok', m.el);
  f.dev.onchange = () => { ok.textContent = f.dev.checked ? 'Registrar devolução' : 'Registrar entrega'; };
  ok.onclick = async () => { if (!f.dev.checked && !val(f, 'para')) return toast('Informe quem está retirando.', true); if (f.dev.checked && !val(f, 'obs')) return toast('Informe o motivo da devolução.', true);
    ok.disabled = true;
    try { await rpc('port_protocolo_baixar', { p_id: p.id, p_para: f.dev.checked ? null : val(f, 'para'), p_devolvido: f.dev.checked, p_obs: val(f, 'obs') || null });
      m.close(); toast(f.dev.checked ? 'Devolução registrada.' : 'Entrega registrada.'); await recarregar(root); } catch (e) { fail(e); ok.disabled = false; } };
}

const camposRetorno = (s = {}) => `<label class="c3" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="retorna" style="width:auto" ${s.retorna ? 'checked' : ''}> O material volta (conserto, empréstimo, demonstração)</label>
  <label class="c3">Previsão de retorno<input type="date" name="previsao_retorno" value="${s.previsao_retorno || ''}"></label>`;

// o escritório autoriza antes; a portaria só confere na hora de sair
function autorizarSaida(root) {
  const m = modal({ title: 'Autorizar saída de material', wide: true, body: `<form id="pt-f" class="pt-g">
      <label class="c4">Material *<input name="descricao" maxlength="500" required autofocus></label><label class="c2">Quantidade<input name="quantidade" maxlength="60" placeholder="2 caixas, 1 peça"></label>
      <label class="c3">Motivo *<input name="motivo" maxlength="300" placeholder="conserto, empréstimo, amostra, descarte"></label><label class="c3">Destino<input name="destino" maxlength="160" placeholder="para onde ou para quem vai"></label>
      <label class="c6">Quem vai levar (se já souber)<input name="portador_nome" maxlength="120"></label>${camposRetorno()}
      <div class="c6 muted small">A portaria é avisada e libera a saída quando o material passar pelo portão. Esta autorização não substitui a nota fiscal quando ela for exigida.</div>
    </form>`, foot: '<button class="btn" data-close>Cancelar</button><button class="btn primary" id="pt-ok">Autorizar</button>' });
  const f = $('#pt-f', m.el), ok = $('#pt-ok', m.el);
  ok.onclick = async () => { if (val(f, 'descricao').length < 2) return toast('Descreva o material.', true); if (!val(f, 'motivo')) return toast('Informe o motivo da saída.', true);
    ok.disabled = true;
    try { await rpc('port_saida_autorizar', { p_empresa: state.empresa.id, p: { descricao: val(f, 'descricao'), quantidade: val(f, 'quantidade'), motivo: val(f, 'motivo'), destino: val(f, 'destino'), portador_nome: val(f, 'portador_nome'),
        retorna: f.retorna.checked, previsao_retorno: f.retorna.checked ? f.previsao_retorno.value || null : null } });
      m.close(); toast('Saída autorizada. A portaria foi avisada.'); ui.aba = 'saidas'; await recarregar(root); } catch (e) { fail(e); ok.disabled = false; } };
}

// a portaria libera: uma autorização já registrada (s) ou uma saída com nota fiscal
function novaSaida(root, s) {
  const g = D.cfg, aut = !!s;
  const m = modal({ title: aut ? `Liberar a saída nº ${s.numero}` : 'Saída de material', wide: true, body: `${aut ? `<p style="margin-top:0"><b>${esc(s.descricao)}</b>${s.quantidade ? ' · ' + esc(s.quantidade) : ''}<br>
      <span class="muted small">Autorizado por ${esc(s.autorizada_por_nome || '—')} · ${esc(s.motivo || '')}${s.destino ? ' · para ' + esc(s.destino) : ''}${s.retorna ? ' · retorna' + (s.previsao_retorno ? ' até ' + dateBR(s.previsao_retorno) : '') : ''}</span></p>` : ''}
    <form id="pt-f" class="pt-g">${aut ? '' : `<label class="c2">Nota fiscal${g.saida_exige_autorizacao ? ' *' : ''}<input name="nota_numero" maxlength="20" inputmode="numeric" autofocus></label>
      <label class="c4">Material *<input name="descricao" maxlength="500" required></label><label class="c2">Quantidade<input name="quantidade" maxlength="60"></label>
      <label class="c4">Destino<input name="destino" maxlength="160"></label>
      ${g.saida_exige_autorizacao ? '' : '<label class="c3">Sem nota: quem autorizou<input name="autorizado_por" maxlength="120"></label><label class="c3">Motivo<input name="motivo" maxlength="300"></label>'}`}
      <label class="c3">Quem está levando *<input name="portador_nome" maxlength="120" value="${esc(s?.portador_nome || '')}" ${aut ? 'autofocus' : ''}></label><label class="c3">Documento de quem leva<input name="portador_documento" maxlength="30"></label>
      <label class="c2">Placa<input name="placa" maxlength="9" class="pt-placa" style="text-transform:uppercase"></label>${campoQuando('Hora da saída')}
      ${aut ? '' : camposRetorno()}
      ${aut || !g.saida_exige_autorizacao ? '' : '<div class="c6 muted small">Sem nota fiscal, o material só sai com a autorização registrada pelo escritório (parâmetro da portaria). As autorizações pendentes ficam na aba Agora.</div>'}
    </form>`, foot: '<button class="btn" data-close>Cancelar</button><button class="btn primary" id="pt-ok">Liberar saída</button>' });
  const f = $('#pt-f', m.el), ok = $('#pt-ok', m.el);
  ok.onclick = async () => { const p = aut ? { id: s.id } : { nota_numero: val(f, 'nota_numero'), descricao: val(f, 'descricao'), quantidade: val(f, 'quantidade'), destino: val(f, 'destino'), autorizado_por: val(f, 'autorizado_por'), motivo: val(f, 'motivo'),
        retorna: f.retorna.checked, previsao_retorno: f.retorna.checked ? f.previsao_retorno.value || null : null };
    Object.assign(p, { portador_nome: val(f, 'portador_nome'), portador_documento: val(f, 'portador_documento'), placa: PT.placa(f.placa.value) || null, quando: quandoISO(f.quando.value) });
    const erro = PT.validarSaida(p, g, { autorizacao: aut }); if (erro) return toast(erro, true);
    ok.disabled = true;
    try { await rpc('port_saida_liberar', { p_empresa: state.empresa.id, p }); m.close(); toast('Saída registrada.'); await recarregar(root); } catch (e) { fail(e); ok.disabled = false; } };
}

function retornoSaida(s, root) {
  if (!s) return;
  const m = modal({ title: `Retorno do material — saída nº ${s.numero}`, narrow: true, body: `<p style="margin-top:0"><b>${esc(s.descricao)}</b>${s.quantidade ? ' · ' + esc(s.quantidade) : ''}<br><span class="muted small">Saiu em ${hora(s.saiu_em)} com ${esc(s.portador_nome || '—')}${s.previsao_retorno ? ' · previsto até ' + dateBR(s.previsao_retorno) : ''}</span></p>
    <form id="pt-f" class="pt-g"><label class="c6">Observação (estado do material, o que voltou)<input name="obs" maxlength="500" autofocus></label></form>`,
    foot: '<button class="btn" data-close>Cancelar</button><button class="btn primary" id="pt-ok">Registrar retorno</button>' });
  const ok = $('#pt-ok', m.el);
  ok.onclick = async () => { ok.disabled = true;
    try { await rpc('port_saida_retorno', { p_id: s.id, p_obs: val($('#pt-f', m.el), 'obs') || null }); m.close(); toast('Retorno registrado.'); await recarregar(root); } catch (e) { fail(e); ok.disabled = false; } };
}

// ---------- ficha (consulta e cancelamento) ----------
function ficha(tipo, id, root) {
  const g = D.cfg, x = ({ acesso: D.acessos, protocolo: D.protocolos, saida: D.saidas })[tipo].find(r => r.id === id); if (!x) return;
  const li = (rot, v) => (v == null || v === '' ? '' : `<tr><td class="muted" style="width:36%">${rot}</td><td style="white-space:normal">${v}</td></tr>`);
  let titulo, corpo, sit;
  if (tipo === 'acesso') { const prop = PT.ehProprio(x); titulo = `Registro nº ${x.numero}`; sit = PT.SIT_ACESSO[x.situacao];
    corpo = li('Categoria', esc(PT.CATEGORIAS[x.categoria])) + li('Placa', x.placa ? `<span class="pt-placa">${esc(PT.placaFmt(x.placa))}</span>${x.veiculo ? ' · ' + esc(x.veiculo) : ''}` : '') + li(x.tipo === 'veiculo' ? 'Motorista' : 'Nome', esc(x.pessoa_nome))
      + li('Documento', esc(x.pessoa_documento)) + li('Empresa', esc(x.empresa_origem)) + li('Acompanhantes', x.acompanhantes || '') + li('Destino', onde(x) === '—' ? '' : onde(x)) + li('Nota, pedido ou OS', esc(x.documento_ref)) + li('Crachá', esc(x.cracha))
      + li('Motivo', esc(x.motivo)) + li(prop ? 'Saída' : 'Entrada', `${hora(PT.abertura(x))} · por ${esc(x.aberto_por_nome || '—')}`) + li(prop ? 'Retorno' : 'Saída', x.situacao === 'encerrado' ? `${hora(PT.fechamento(x))} · por ${esc(x.fechado_por_nome || '—')}` : '')
      + li('Tempo', PT.duracao(PT.minutos(x))) + (prop ? li('Quilometragem', [x.km_saida != null ? 'saída ' + x.km_saida : '', x.km_retorno != null ? 'retorno ' + x.km_retorno : '', x.km_saida != null && x.km_retorno != null ? `rodou ${(x.km_retorno - x.km_saida).toLocaleString('pt-BR')} km` : ''].filter(Boolean).join(' · ')) : '') + li('Observação no fechamento', esc(x.fechamento_obs)); }
  else if (tipo === 'protocolo') { titulo = `Protocolo nº ${x.numero}`; sit = PT.SIT_PROTOCOLO[x.situacao];
    corpo = li('Tipo', esc(x.tipo)) + li('Remetente', esc(x.remetente)) + li('Quem entregou', esc(x.entregador)) + li('Referência', esc(x.referencia)) + li('Volumes', x.volumes) + li('Descrição', esc(x.descricao)) + li('Para', onde(x))
      + li('Recebido', `${hora(x.recebido_em)} · por ${esc(x.recebido_por_nome || '—')}`) + li(x.situacao === 'devolvido' ? 'Devolvido' : 'Entregue', x.baixa_em ? `${hora(x.baixa_em)}${x.baixa_para ? ' · a ' + esc(x.baixa_para) : ''} · por ${esc(x.baixa_por_nome || '—')}` : '') + li('Observação', esc(x.baixa_obs)); }
  else { titulo = `Saída de material nº ${x.numero}`; sit = PT.SIT_SAIDA[x.situacao];
    corpo = li('Documento', x.origem === 'nota' ? `Nota fiscal ${esc(x.nota_numero)}${x.nota_id ? ' · localizada na plataforma' : ' · <span class="warn">não localizada na plataforma</span>'}` : 'Autorização de saída') + li('Material', esc(x.descricao)) + li('Quantidade', esc(x.quantidade))
      + li('Destino', esc(x.destino)) + li('Motivo', esc(x.motivo)) + li('Autorizado por', x.autorizada_por_nome ? `${esc(x.autorizada_por_nome)}${x.autorizada_em ? ' · ' + hora(x.autorizada_em) : ''}` : '') + li('Portador', [x.portador_nome, x.portador_documento].filter(Boolean).map(esc).join(' · '))
      + li('Placa', x.placa ? `<span class="pt-placa">${esc(PT.placaFmt(x.placa))}</span>` : '') + li('Saída', x.saiu_em ? `${hora(x.saiu_em)} · liberada por ${esc(x.liberada_por_nome || '—')}` : '')
      + li('Retorno', !x.retorna ? 'não retorna' : x.situacao === 'retornou' ? `${hora(x.retornou_em)} · por ${esc(x.retorno_por_nome || '—')}${x.retorno_obs ? ' · ' + esc(x.retorno_obs) : ''}` : `previsto ${dateBR(x.previsao_retorno) || 'sem data'}`); }
  const cancelado = ['cancelado', 'cancelada'].includes(x.situacao), podeCancelar = !cancelado && (g.cancela || (tipo === 'saida' && x.situacao === 'autorizada' && g.autoriza));
  const m = modal({ title: titulo, body: `<p style="margin-top:0">${selo(sit)}</p><div class="table-wrap"><table><tbody>${corpo}${cancelado ? li('Cancelamento', `${esc(x.cancelado_motivo || '')} · por ${esc(x.cancelado_por_nome || '—')}`) : ''}</tbody></table></div>`,
    foot: `${podeCancelar ? '<button class="btn danger" id="pt-canc">Cancelar registro</button>' : ''}<span class="spacer"></span><button class="btn" data-close>Fechar</button>` });
  const bc = $('#pt-canc', m.el);
  if (bc) bc.onclick = () => { const mc = modal({ title: 'Cancelar registro', narrow: true, body: `<p style="margin-top:0">O registro continua na lista, marcado como cancelado, com o motivo e o seu nome.</p><label>Motivo *<input id="pt-mot" maxlength="300" autofocus></label>`,
      foot: '<button class="btn" data-close>Voltar</button><button class="btn danger" id="pt-cok">Cancelar registro</button>' });
    $('#pt-cok', mc.el).onclick = async () => { const mot = $('#pt-mot', mc.el).value.trim(); if (mot.length < 5) return toast('Informe o motivo (pelo menos 5 letras).', true);
      try { await rpc('port_cancelar', { p_tipo: tipo, p_id: x.id, p_motivo: mot }); mc.close(); m.close(); toast('Registro cancelado.'); await recarregar(root); } catch (e) { fail(e); } }; };
}

// ---------- parâmetros ----------
function tabParametros(c, root) {
  const g = D.cfg;
  const grupo = (chave, rot, dica) => `<div class="c3"><div class="small" style="font-weight:600;margin-bottom:4px">${rot}</div><div style="display:flex;gap:12px;flex-wrap:wrap" data-pap="${chave}">${PT.PAPEIS_DE[chave].map(k => `<label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" value="${k}" ${k === 'admin' || (g[chave] || []).includes(k) ? 'checked' : ''} ${k === 'admin' ? 'disabled' : ''} style="width:auto"> ${PT.PAPEIS[k]}</label>`).join('')}</div><div class="muted small">${dica}</div></div>`;
  const chk = (n, rot) => `<label class="c3" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="${n}" ${g[n] ? 'checked' : ''} style="width:auto"> ${rot}</label>`;
  c.innerHTML = `<div class="card"><h3 style="margin-top:0">Parâmetros da portaria</h3><form id="pt-pf" class="pt-g">
      ${grupo('opera_papeis', 'Quem opera a portaria', 'Registra entradas, saídas, recebimentos e libera material.')}${grupo('consulta_papeis', 'Quem consulta', 'Enxerga a portaria e gera os relatórios, sem lançar.')}
      ${grupo('autoriza_papeis', 'Quem autoriza saída de material', 'Registra a autorização que a portaria confere no portão.')}${grupo('cancela_papeis', 'Quem cancela um registro', 'Lançamento errado: sempre com motivo; o registro não some.')}
      <label class="c3">Setores — um por linha<textarea name="setores" rows="8" spellcheck="false">${esc(PT.listaTexto(g.setores))}</textarea></label>
      <label class="c3">Tipos de documento e encomenda — um por linha<textarea name="tipos" rows="8" spellcheck="false">${esc(PT.listaTexto(g.tipos_documento))}</textarea></label>
      ${chk('exigir_documento', 'Exigir o documento de quem entra (visitante, prestador, motorista)')}${chk('exigir_destino', 'Exigir o setor ou a pessoa procurada')}
      ${chk('saida_exige_autorizacao', 'Material sem nota fiscal só sai com autorização registrada')}${chk('avisar_destinatario', 'Avisar a pessoa da empresa quando chega algo para ela')}
      <label class="c2">Lançar até quantas horas para trás<input name="retroativo_horas" type="number" min="0" max="72" value="${g.retroativo_horas}"></label>
      <label class="c2">Alerta de permanência (horas)<input name="horas_alerta_permanencia" type="number" min="1" max="240" value="${g.horas_alerta_permanencia}"></label>
      <label class="c2">Alerta de documento parado (dias)<input name="dias_alerta_protocolo" type="number" min="1" max="60" value="${g.dias_alerta_protocolo}"></label>
      <div class="c6"><button class="btn primary" type="submit">Salvar</button></div></form>
    <p class="muted small" style="margin-bottom:0">Só o administrador altera estes parâmetros, e ele nunca fica de fora das listas. O porteiro entra com o perfil <b>Portaria</b> (Configurações › Usuários) e só enxerga esta tela, os avisos e o Meu Portal.</p></div>`;
  $('#pt-pf', c).onsubmit = async (ev) => { ev.preventDefault(); const f = ev.target;
    try { const p = { setores: PT.listaDoTexto(f.setores.value, 40), tipos_documento: PT.listaDoTexto(f.tipos.value, 30), exigir_documento: f.exigir_documento.checked, exigir_destino: f.exigir_destino.checked,
        saida_exige_autorizacao: f.saida_exige_autorizacao.checked, avisar_destinatario: f.avisar_destinatario.checked, retroativo_horas: +f.retroativo_horas.value || 0,
        horas_alerta_permanencia: +f.horas_alerta_permanencia.value || 12, dias_alerta_protocolo: +f.dias_alerta_protocolo.value || 3 };
      $$('[data-pap]', c).forEach(d => { p[d.dataset.pap] = [...$$('input:checked', d)].map(x => x.value); });
      await rpc('port_config_salvar', { p_empresa: state.empresa.id, p }); toast('Parâmetros salvos.'); await recarregar(root); } catch (e) { fail(e); } };
}
