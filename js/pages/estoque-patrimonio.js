// Compras › Estoque › Patrimônio físico e descarte (EST013) — SQL 205, 02/12/2026.
// Pedido do Renan: no inventário do almoxarifado, "registrar com uma etiqueta os equipamentos, máquinas e afins,
// principalmente equipamento quebrado ou sucateado até acharmos alguma forma de descartes".
// Mesma plaqueta e mesmo cadastro do Ativo Imobilizado, mas só o lado físico (sem valor): quem opera o almoxarifado
// etiqueta o que encontra, marca o estado e propõe o destino; administrador ou diretor aprova; o financeiro baixa.
import { sb, state, q } from '../lib/data.js';
import { $, $$, esc, toast, fail, modal, today, dateBR, debounce } from '../lib/ui.js';
import { abrirRelatorio } from '../lib/relatorio.js';
import { qrSvg } from '../lib/crachas.js';
import { etqConfig } from '../lib/etiquetas-ui.js';
import { qrConteudo } from '../lib/imobilizado.js';
import * as F from '../lib/patrimonio-fisico.js';

export const title = 'Patrimônio físico e descarte';
const BUCKET = 'patrimonio', FOTO = 'image/png,image/jpeg,image/webp';
const FILTROS = [['fila', 'Fila de descarte'], ['definir', 'Sem destino definido'], ['aprovar', 'Aguardando aprovação'], ['baixar', 'Liberados para a baixa'], ['consertar', 'Aguardando conserto'],
  ['ativos', 'Todos os bens em uso'], ['sem_estado', 'Sem estado informado'], ['baixados', 'Baixados'], ['todos', 'Todos']];
const ui = { filtro: 'fila', busca: '' };
let D = null;
const rpc = (f, a) => q(sb.rpc(f, a));
const selo = (t, c = '') => `<span class="pf-s ${c}">${esc(t)}</span>`;

async function carregar() {
  const r = await rpc('af_fisico_lista', { p_empresa: state.empresa.id });
  D = { bens: r.bens || [], cfg: { ...F.CFG0, ...(r.parametros || {}) }, opera: !!r.opera, aprova: !!r.aprova, baixa: !!r.baixa, edita: !!r.edita };
}

export async function render(root) {
  const par = new URLSearchParams(location.hash.split('?')[1] || '');
  if (par.get('pat')) { ui.busca = par.get('pat'); ui.filtro = 'todos'; }
  if (par.get('f') && FILTROS.some(x => x[0] === par.get('f'))) ui.filtro = par.get('f');
  root.innerHTML = '<div class="loading">Carregando…</div>';
  try { await carregar(); } catch (e) { console.error(e); root.innerHTML = `<div class="card"><div class="empty">Não foi possível abrir o patrimônio físico. ${esc(e.message || '')}</div></div>`; return; }
  pintar(root);
}

function pintar(root) {
  const hoje = today(), r = F.resumo(D.bens, D.cfg, hoje);
  const k = (rot, val, sub, f, cl = '') => `<div class="kpi clickable" data-f="${f}"><div class="k-label">${rot}</div><div class="k-value ${cl}">${val}</div><div class="k-sub">${sub}</div></div>`;
  root.innerHTML = `<style>
    .pf-s{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;background:var(--primary-soft);white-space:nowrap}.pf-s.pos{background:var(--pos-soft);color:var(--pos)}.pf-s.warn{background:var(--warn-soft);color:var(--warn)}.pf-s.neg{background:var(--neg-soft);color:var(--neg)}
    .pf-p{font-family:ui-monospace,monospace;font-weight:700}.pf-g{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.pf-g label{display:flex;flex-direction:column;gap:4px;font-size:13px}
    .pf-g .c2{grid-column:span 2}.pf-g .c3{grid-column:span 3}.pf-g .c4{grid-column:span 4}.pf-g .c6{grid-column:span 6}.pf-g [hidden]{display:none!important}@media(max-width:700px){.pf-g label{grid-column:span 6!important}}
    .pf-fotos{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}.pf-fotos img{width:100%;border-radius:8px;border:1px solid var(--border)}.pf-b{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
  </style>
  <div class="mm-topo"><div><h2 style="margin:0">Patrimônio físico e descarte</h2><div class="muted small">Etiquete equipamentos e máquinas, marque o estado e acompanhe o que está quebrado ou sucateado até o destino final. A mesma plaqueta vale no Ativo Imobilizado.</div></div>
    ${D.opera ? '<button class="btn primary" id="pf-novo">+ Etiquetar bem</button>' : ''}</div>
  <div class="kpis">${k('Bens etiquetados', r.ativos, `${r.controle} só de controle físico`, 'ativos')}${k('Fila de descarte', r.fila, `${r.quebrados} quebrado(s) · ${r.sucata} sucata`, 'fila', r.fila ? 'warn' : '')}
    ${k('Sem destino definido', r.definir, 'falta decidir o que fazer', 'definir', r.definir ? 'warn' : '')}${k('Aguardando aprovação', r.aprovar, D.cfg.aprovar_destino ? 'administrador ou diretor' : 'aprovação desligada', 'aprovar', r.aprovar ? 'warn' : '')}
    ${k('Liberados para a baixa', r.baixar, 'destino aprovado', 'baixar', r.baixar ? 'pos' : '')}${k(`Parados há mais de ${D.cfg.dias_alerta_descarte} dias`, r.parados, 'na fila de descarte', 'fila', r.parados ? 'neg' : '')}</div>
  <div class="card toolbar" style="margin-top:12px"><input id="pf-busca" placeholder="Ler a plaqueta ou buscar por descrição, série, local…" value="${esc(ui.busca)}" style="min-width:220px;flex:1">
    <select id="pf-fil">${FILTROS.map(([v, t]) => `<option value="${v}" ${ui.filtro === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <span class="spacer"></span><button class="btn small" id="pf-etq">Etiquetas</button><button class="btn small" id="pf-rel">Gerar relatório</button></div>
  <div class="card" style="margin-top:12px"><div id="pf-lista"></div></div>
  <p class="muted small" style="margin-top:8px">Aqui não aparecem valores. Custo, depreciação e nota fiscal ficam em Contabilidade › Ativo Imobilizado. O bem de controle físico (achado sem nota e sem valor) não entra na depreciação nem na contabilidade. Editar e excluir: ${esc(F.quemEdita(D.cfg))} (parâmetro do imobilizado).</p>`;
  const lista = () => {
    let L = F.filtrar(D.bens, { filtro: ui.filtro, busca: ui.busca, cfg: D.cfg }); if (['fila', 'definir', 'aprovar', 'baixar', 'consertar'].includes(ui.filtro)) L = F.ordenarFila(L, hoje);
    $('#pf-lista', root).innerHTML = `<div class="table-wrap"><table><thead><tr><th>Plaqueta / Bem<div class="small">Marca, modelo, série</div></th><th>Local<div class="small">Responsável</div></th><th>Estado</th><th>Fora de uso<div class="small">dias</div></th><th>Destino<div class="small">Observação</div></th><th>Andamento</th><th></th></tr></thead><tbody>
      ${L.slice(0, 400).map(b => { const p = F.passo(b, D.cfg), d = F.diasFora(b, hoje), e = F.ESTADOS[b.estado];
        return `<tr data-id="${b.id}"><td style="white-space:normal;min-width:220px"><span class="pf-p">${esc(b.plaqueta)}</span> ${esc(b.descricao)}${b.controle_fisico ? ' ' + selo('controle físico') : ''}${+b.fotos ? ` <a href="#" data-b="fotos" title="Ver as fotos">📷${b.fotos}</a>` : ''}
            <div class="small muted">${esc([b.marca, b.modelo, b.serie && 'série ' + b.serie].filter(Boolean).join(' · '))}</div></td>
          <td style="white-space:normal">${esc(b.local || '—')}<div class="small muted">${esc(b.responsavel || '')}</div></td>
          <td>${b.situacao === 'baixado' ? selo('Baixado') : e ? selo(e[0], e[1]) : '<span class="muted">não informado</span>'}</td>
          <td>${b.fora_uso_desde && p ? `${dateBR(b.fora_uso_desde)}<div class="small ${d > D.cfg.dias_alerta_descarte ? 'neg' : 'muted'}">${d} dia(s)</div>` : '—'}</td>
          <td style="white-space:normal;max-width:240px">${p ? esc(F.DESTINOS[b.destino] || 'A definir') : b.situacao === 'baixado' ? `Baixado em ${dateBR(b.baixa_data)}` : '—'}${p && b.destino_obs ? `<div class="small muted">${esc(b.destino_obs)}</div>` : ''}</td>
          <td style="white-space:normal">${p ? selo(F.PASSOS[p][0], F.PASSOS[p][1]) : ''}${b.destino_aprovado_em && p ? `<div class="small muted">aprovado por ${esc(b.destino_aprovado_por || '')} em ${dateBR(b.destino_aprovado_em)}</div>` : ''}</td>
          <td><div class="pf-b">${botoes(b, p).map(([a, t, cl]) => `<button class="btn small ${cl || ''}" data-b="${a}">${t}</button>`).join('')}</div></td></tr>`; }).join('')
        || `<tr><td colspan="7" class="empty">${ui.filtro === 'fila' && !ui.busca ? 'Nenhum bem quebrado ou sucateado aguardando destino.' : 'Nenhum bem com este filtro.'}</td></tr>`}
      </tbody></table></div>${L.length ? `<p class="muted small" style="margin:8px 0 0">${L.length} bem(ns)${L.length > 400 ? ' (mostrando 400; use a busca)' : ''}</p>` : ''}`;
    $$('[data-b]', root).forEach(x => x.onclick = (ev) => { ev.preventDefault(); const b = D.bens.find(y => y.id === x.closest('tr').dataset.id), a = x.dataset.b;
      ({ editar: () => editar(b, root), excluir: () => excluir(b, root), estado: () => estado(b, root), etq: () => etiquetas([b]), fotos: () => fotos(b, root), aprovar: () => aprovar(b, root), baixar: () => baixar(b, root) })[a](); });
    return L;
  };
  lista();
  $$('.kpi[data-f]', root).forEach(x => x.onclick = () => { ui.filtro = x.dataset.f; ui.busca = ''; pintar(root); });
  $('#pf-busca', root).oninput = debounce((e) => { ui.busca = e.target.value; lista(); }, 200);
  $('#pf-fil', root).onchange = (e) => { ui.filtro = e.target.value; lista(); };
  $('#pf-etq', root).onclick = () => etiquetas(F.filtrar(D.bens, { filtro: ui.filtro, busca: ui.busca, cfg: D.cfg }).filter(b => b.situacao !== 'baixado'));
  $('#pf-rel', root).onclick = () => abrirRelatorio({ rel: 'Relatório da fila de descarte', nome: 'Fila de descarte de bens', titulo: 'FILA DE DESCARTE DE BENS', paisagem: true,
    corpo: F.relatorioFila(D.bens, D.cfg, hoje, { esc, dateBR }), parametros: [['Posição em', dateBR(hoje)], ['Aprovação do destino', D.cfg.aprovar_destino ? 'exigida (administrador ou diretor)' : 'não exigida'], ['Alerta de bem parado', `${D.cfg.dias_alerta_descarte} dias`]],
    rodape: 'Base: Compras › Estoque › Patrimônio físico e descarte (EST013). O relatório não traz valores; custo e depreciação estão em Contabilidade › Ativo Imobilizado. A baixa de bem do imobilizado tem efeito contábil e fiscal: confirme com a contabilidade antes de vender, doar ou descartar.' });
  const nv = $('#pf-novo', root); if (nv) nv.onclick = () => novo(root);
}

function botoes(b, p) {
  if (b.situacao === 'baixado') return D.edita && F.podeExcluir(b) ? [['excluir', 'Excluir']] : [];
  const B = [];
  if (p === 'aprovar' && D.aprova) B.push(['aprovar', 'Aprovar destino', 'primary']);
  if (p === 'baixar' && D.baixa) B.push(['baixar', 'Baixar', 'primary']);
  if (D.opera) B.push(['estado', p ? 'Estado e destino' : 'Estado']);
  B.push(['etq', 'Etiqueta']);
  if (D.opera && !+b.fotos) B.push(['fotos', 'Foto']);
  if (D.edita) { B.push(['editar', 'Editar']); if (F.podeExcluir(b)) B.push(['excluir', 'Excluir']); }   // só os perfis do parâmetro (padrão: administrador)
  return B;
}

const campoEstado = (v = 'bom') => `<select name="estado">${Object.entries(F.ESTADOS).map(([k, [t]]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
async function enviarFotos(bemId, arquivos) {
  let n = 0;
  for (const f of arquivos) {
    if (f.size > 15 * 1048576) throw new Error(`"${f.name}" passa de 15 MB.`);
    const cam = `${state.empresa.id}/${bemId}/${Date.now()}-${f.name.normalize('NFD').replace(/[^\w.-]+/g, '_')}`;
    const { error } = await sb.storage.from(BUCKET).upload(cam, f, { upsert: false }); if (error) throw error;
    await q(sb.from('af_anexos').insert({ empresa_id: state.empresa.id, bem_id: bemId, caminho: cam, nome: f.name, tipo: 'foto' })); n++;
  }
  return n;
}

/** cadastro rápido do achado: sai com a plaqueta e já pode imprimir a etiqueta */
function novo(root) {
  const L = F.locais(D.bens);
  modal({ title: 'Etiquetar bem', body: `<p class="muted small" style="margin-top:0">Para equipamento, máquina, ferramenta ou móvel encontrado sem cadastro. Entra só no controle físico (sem valor). Se o bem tem nota fiscal e deve ser depreciado, o cadastro é em Contabilidade › Ativo Imobilizado.</p>
    <div class="pf-g"><label class="c6">O que é<input name="descricao" maxlength="200" placeholder="Ex.: Motor elétrico trifásico 5 cv"></label>
      <label class="c2">Marca<input name="marca" maxlength="80"></label><label class="c2">Modelo<input name="modelo" maxlength="80"></label><label class="c2">Série<input name="serie" maxlength="80"></label>
      <label class="c3">Onde está<input name="local" maxlength="120" list="pf-locais" placeholder="Ex.: Almoxarifado, estante 3"><datalist id="pf-locais">${L.map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>
      <label class="c3">Responsável<input name="responsavel" maxlength="120"></label>
      <label class="c2">Estado${campoEstado('bom')}</label>
      <label class="c4">Foto (opcional)<input type="file" name="foto" accept="${FOTO}" capture="environment" multiple></label>
      <label class="c6">Observação<textarea name="observacao" rows="2" maxlength="500" placeholder="O que falta, o que está quebrado, de onde veio"></textarea></label></div>
    <p class="muted small pf-av" style="margin:8px 0 0" hidden>Quebrado ou sucata entra na <b>fila de descarte</b>, com o destino "a definir", e a etiqueta sai com a faixa de aviso.</p>`,
    foot: '<button class="btn" data-close>Voltar</button><span class="spacer"></span><button class="btn" data-ok="1">Salvar e etiquetar outro</button><button class="btn primary" data-ok="2">Salvar e imprimir a etiqueta</button>',
    onMount: (el, close) => { const g = (n) => $(`[name=${n}]`, el), av = () => { $('.pf-av', el).hidden = !['quebrado', 'sucata'].includes(g('estado').value); }; g('estado').onchange = av; av(); g('descricao').focus();
      $$('[data-ok]', el).forEach(b => b.onclick = async () => {
        try { if (g('descricao').value.trim().length < 3) throw new Error('Descreva o bem.');
          $$('[data-ok]', el).forEach(x => x.disabled = true);
          const r = await rpc('af_achado_cadastrar', { p_empresa: state.empresa.id, p: Object.fromEntries(['descricao', 'marca', 'modelo', 'serie', 'local', 'responsavel', 'estado', 'observacao'].map(n => [n, g(n).value])) });
          const fs = [...g('foto').files]; if (fs.length) await enviarFotos(r.id, fs).catch(e => toast(`Bem salvo, mas a foto não foi enviada: ${e.message}`, true));
          toast(`Bem ${r.plaqueta} cadastrado.`); await carregar();
          if (b.dataset.ok === '2') { close(); pintar(root); etiquetas(D.bens.filter(x => x.id === r.id)); }
          else { pintar(root); ['descricao', 'marca', 'modelo', 'serie', 'observacao'].forEach(n => { g(n).value = ''; }); g('foto').value = ''; $$('[data-ok]', el).forEach(x => x.disabled = false); g('descricao').focus(); }
        } catch (e) { $$('[data-ok]', el).forEach(x => x.disabled = false); fail(e); } }); } });
}

/** corrige os dados físicos do bem. Só os perfis do parâmetro (padrão: administrador). */
function editar(b, root) {
  const L = F.locais(D.bens), v = (n) => esc(b[n] || '');
  modal({ title: `Editar ${b.plaqueta}`, body: `${b.controle_fisico ? '' : '<p class="muted small" style="margin-top:0">Bem do imobilizado: aqui mudam só os dados físicos. Valor, classe e datas ficam em Contabilidade › Ativo Imobilizado.</p>'}
    <div class="pf-g"><label class="c6">O que é<input name="descricao" maxlength="200" value="${v('descricao')}"></label>
      <label class="c2">Marca<input name="marca" maxlength="80" value="${v('marca')}"></label><label class="c2">Modelo<input name="modelo" maxlength="80" value="${v('modelo')}"></label><label class="c2">Série<input name="serie" maxlength="80" value="${v('serie')}"></label>
      <label class="c3">Onde está<input name="local" maxlength="120" list="pf-locais-e" value="${v('local')}"><datalist id="pf-locais-e">${L.map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>
      <label class="c3">Responsável<input name="responsavel" maxlength="120" value="${v('responsavel')}"></label>
      <label class="c6">Observação<textarea name="observacao" rows="2" maxlength="500">${v('observacao')}</textarea></label></div>
    <p class="muted small" style="margin:8px 0 0">O estado e o destino mudam pelo botão Estado. Depois de editar, imprima a etiqueta de novo.</p>`,
    foot: '<button class="btn" data-close>Voltar</button><button class="btn primary" data-ok>Salvar</button>',
    onMount: (el, close) => { $('[data-ok]', el).onclick = async () => { const g = (n) => $(`[name=${n}]`, el).value;
      try { if (g('descricao').trim().length < 3) throw new Error('Descreva o bem.');
        await rpc('af_fisico_editar', { p_bem: b.id, p: Object.fromEntries(['descricao', 'marca', 'modelo', 'serie', 'local', 'responsavel', 'observacao'].map(n => [n, g(n)])) });
        close(); toast(`Bem ${b.plaqueta} atualizado.`); await carregar(); pintar(root); } catch (e) { fail(e); } }; } });
}

/** exclui o bem de controle físico (cadastro errado, duplicado ou de teste), com o motivo. Não tem volta. */
function excluir(b, root) {
  modal({ title: `Excluir ${b.plaqueta}`, narrow: true, body: `<p style="margin-top:0"><b>${esc(b.descricao)}</b>${b.local ? ` · ${esc(b.local)}` : ''}</p>
    <p class="small warn">A exclusão apaga o bem, as fotos e o histórico, e <b>não tem volta</b>. Use para cadastro errado, duplicado ou de teste. Se o bem existiu e saiu da empresa, o certo é a <b>baixa</b>, que mantém o registro.</p>
    <label style="display:flex;flex-direction:column;gap:4px;font-size:13px">Motivo da exclusão<textarea name="motivo" rows="2" maxlength="300" placeholder="Ex.: cadastro em duplicidade com o PAT-000012"></textarea></label>
    <p class="muted small" style="margin:8px 0 0">Retire a etiqueta do equipamento: a plaqueta ${esc(b.plaqueta)} deixa de existir. O motivo fica na trilha de auditoria.</p>`,
    foot: '<button class="btn" data-close>Voltar</button><button class="btn danger" data-ok>Excluir</button>',
    onMount: (el, close) => { $('[data-ok]', el).onclick = async () => { const m = $('[name=motivo]', el).value.trim();
      try { if (m.length < 5) throw new Error('Informe o motivo da exclusão.');
        const cam = await rpc('af_fisico_excluir', { p_bem: b.id, p_motivo: m });
        if (cam?.length) await sb.storage.from(BUCKET).remove(cam).catch(() => null);   // os arquivos das fotos; se o perfil não puder apagar, ficam órfãos e invisíveis
        close(); toast(`Bem ${b.plaqueta} excluído.`); await carregar(); pintar(root); } catch (e) { fail(e); } }; } });
}

/** estado do bem e, se quebrado ou sucata, o destino proposto */
function estado(b, root) {
  modal({ title: `${b.plaqueta} — estado e destino`, body: `<p style="margin-top:0"><b>${esc(b.descricao)}</b>${b.local ? ` · ${esc(b.local)}` : ''}</p>
    <div class="pf-g"><label class="c3">Estado${campoEstado(b.estado || 'bom')}</label>
      <label class="c3 pf-d">Destino<select name="destino">${Object.entries(F.DESTINOS).map(([k, t]) => `<option value="${k}" ${k === (b.destino || 'a_definir') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="c6 pf-d">Observação<textarea name="obs" rows="2" maxlength="500" placeholder="O que quebrou, orçamento do conserto, quem pode comprar a sucata">${esc(b.destino_obs || '')}</textarea></label></div>
    <p class="muted small pf-tx" style="margin:8px 0 0"></p>`,
    foot: '<button class="btn" data-close>Voltar</button><button class="btn primary" data-ok>Salvar</button>',
    onMount: (el, close) => { const g = (n) => $(`[name=${n}]`, el);
      const mud = () => { const fora = ['quebrado', 'sucata'].includes(g('estado').value), d = g('destino').value; $$('.pf-d', el).forEach(x => x.hidden = !fora);
        $('.pf-tx', el).textContent = !fora ? (F.naFila(b) ? 'O bem sai da fila de descarte. A situação (em uso, ocioso) é ajustada no Ativo Imobilizado.' : '')
          : ['vender', 'doar', 'descartar'].includes(d) ? (D.cfg.aprovar_destino ? `O destino vai para a aprovação de administrador ou diretor${b.destino_aprovado_em && d === b.destino ? ' (já aprovado)' : ''}. Só depois o bem pode ser baixado.` : 'Depois de salvar, o bem já pode ser baixado pelo financeiro.')
            : d === 'consertar' ? 'O bem fica na fila aguardando o conserto. Quando voltar a funcionar, mude o estado.' : 'O bem fica na fila até alguém definir o destino.'; };
      g('estado').onchange = mud; g('destino').onchange = mud; mud();
      $('[data-ok]', el).onclick = async () => { try { await rpc('af_bem_estado', { p_bem: b.id, p: { estado: g('estado').value, destino: g('destino').value, obs: g('obs').value } }); close(); toast('Estado salvo.'); await carregar(); pintar(root); } catch (e) { fail(e); } }; } });
}

function aprovar(b, root) {
  modal({ title: `Aprovar o destino — ${b.plaqueta}`, narrow: true, body: `<p style="margin-top:0"><b>${esc(b.descricao)}</b></p>
    <p>Estado: <b>${esc(F.ESTADOS[b.estado]?.[0] || '')}</b> · Destino proposto: <b>${esc(F.DESTINOS[b.destino])}</b>${b.destino_obs ? `<br><span class="muted small">${esc(b.destino_obs)}</span>` : ''}</p>
    <label style="display:flex;flex-direction:column;gap:4px;font-size:13px">Observação (obrigatória para devolver)<textarea name="obs" rows="2" maxlength="500"></textarea></label>
    <p class="muted small" style="margin:8px 0 0">A aprovação libera a baixa do bem. Se ele está no imobilizado da contabilidade, a baixa tem efeito contábil e fiscal: confirme antes com a contabilidade.</p>`,
    foot: '<button class="btn" data-close>Voltar</button><span class="spacer"></span><button class="btn" data-ok="0">Devolver</button><button class="btn primary" data-ok="1">Aprovar</button>',
    onMount: (el, close) => $$('[data-ok]', el).forEach(x => x.onclick = async () => { const ok = x.dataset.ok === '1';
      try { await rpc('af_destino_aprovar', { p_bem: b.id, p_aprovar: ok, p_obs: $('[name=obs]', el).value }); close(); toast(ok ? 'Destino aprovado.' : 'Destino devolvido.'); await carregar(); pintar(root); } catch (e) { fail(e); } }) });
}

function baixar(b, root) {
  const tipo = F.DESTINO_BAIXA[b.destino] || 'sucata';
  modal({ title: `Baixar ${b.plaqueta}`, narrow: true, body: `<p style="margin-top:0"><b>${esc(b.descricao)}</b><br><span class="muted small">Destino aprovado: ${esc(F.DESTINOS[b.destino])}${b.destino_aprovado_por ? ` por ${esc(b.destino_aprovado_por)}` : ''}</span></p>
    <div class="pf-g"><label class="c3">Data da saída<input type="date" name="data" value="${today()}" max="${today()}"></label>
      <label class="c3">Valor recebido (R$)<input name="valor" inputmode="decimal" placeholder="0,00" ${tipo === 'venda' ? '' : 'disabled'}></label>
      <label class="c6">Como saiu (comprador, quem recebeu a doação, onde foi descartado)<textarea name="motivo" rows="2" maxlength="500"></textarea></label></div>
    ${b.controle_fisico ? '<p class="muted small" style="margin:8px 0 0">Bem de controle físico: a baixa não gera lançamento contábil.</p>' : '<p class="small warn" style="margin:8px 0 0">Este bem está no imobilizado: a baixa entra no cálculo do mês em Contabilidade › Ativo Imobilizado. A venda pede nota fiscal.</p>'}`,
    foot: '<button class="btn" data-close>Voltar</button><button class="btn primary" data-ok>Baixar</button>',
    onMount: (el, close) => { $('[data-ok]', el).onclick = async () => { const g = (n) => $(`[name=${n}]`, el).value;
      try { if (g('motivo').trim().length < 5) throw new Error('Descreva como o bem saiu.');
        await rpc('af_baixar', { p_bem: b.id, p_data: g('data'), p_tipo: tipo, p_valor: tipo === 'venda' ? +(g('valor').trim().replace(/\./g, '').replace(',', '.')) || 0 : null, p_motivo: g('motivo').trim() });
        close(); toast(`Bem ${b.plaqueta} baixado.`); await carregar(); pintar(root); } catch (e) { fail(e); } }; } });
}

async function fotos(b, root) {
  let L = []; try { L = await q(sb.from('af_anexos').select('*').eq('bem_id', b.id).eq('tipo', 'foto').order('criado_em')); } catch (e) { return fail(e); }
  const urls = await Promise.all(L.map(a => sb.storage.from(BUCKET).createSignedUrl(a.caminho, 600).then(r => r.data?.signedUrl || '').catch(() => '')));
  modal({ title: `${b.plaqueta} — fotos`, wide: true, body: `<p style="margin-top:0"><b>${esc(b.descricao)}</b></p>
    ${L.length ? `<div class="pf-fotos">${L.map((a, i) => urls[i] ? `<a href="${esc(urls[i])}" target="_blank" rel="noopener"><img src="${esc(urls[i])}" alt="${esc(a.nome)}"></a>` : `<div class="muted small">${esc(a.nome)}</div>`).join('')}</div>` : '<p class="muted">Nenhuma foto ainda.</p>'}
    ${D.opera && b.situacao !== 'baixado' ? `<div style="display:flex;gap:8px;align-items:flex-end;margin-top:12px"><label style="display:flex;flex-direction:column;gap:4px;font-size:13px;flex:1">Nova foto<input type="file" name="foto" accept="${FOTO}" capture="environment" multiple></label><button class="btn primary" data-ok>Enviar</button></div>` : ''}`,
    foot: '<button class="btn" data-close>Fechar</button>',
    onMount: (el, close) => { const ok = $('[data-ok]', el); if (ok) ok.onclick = async () => { const fs = [...$('[name=foto]', el).files]; if (!fs.length) return toast('Escolha a foto.', true);
      try { ok.disabled = true; const n = await enviarFotos(b.id, fs); close(); toast(`${n} foto(s) enviada(s).`); await carregar(); pintar(root); } catch (e) { ok.disabled = false; fail(e); } }; } });
}

async function etiquetas(lista) {
  if (!lista.length) return toast('Nenhum bem para etiquetar.', true);
  if (lista.length > 300) return toast('Muitas etiquetas de uma vez (máximo 300). Use o filtro e imprima em partes.', true);
  const base = `${location.origin}${location.pathname}`, w = window.open('', '_blank'); if (!w) return toast('Libere as janelas pop-up para imprimir.', true);
  const cfg = await etqConfig();   // mesmo tamanho das etiquetas de mercadoria (Estoque › Parâmetros › Etiquetas)
  const svg = new Map(); for (const b of lista) { try { svg.set(b.id, await qrSvg(qrConteudo(b.plaqueta, base))); } catch { svg.set(b.id, ''); } }
  w.document.write(F.etiquetasHTML(lista, { esc, dateBR, empresa: state.empresa.nome || '', qr: (b) => svg.get(b.id) || '', faixa: D.cfg.etiqueta_faixa, cfg }));
  w.document.close();
}
