// Comercial › Pós-venda (COM012) — SQL 207, 03/12/2026. Etapa 1: devolução de venda e visão única do cliente.
// Pedido do Renan: montar o pós-venda juntando o que já existe (reclamação pelo Portal, entrega, contatos da carteira,
// atendimento pelo WhatsApp) e construindo o que falta. Aqui: o pedido de devolução ligado à nota, com análise e alçada,
// recebimento da mercadoria e a solução dada ao cliente; e tudo do cliente em uma tela só.
// A plataforma registra e acompanha: não emite nota, não lança no financeiro nem no estoque.
import { sb, state, q } from '../lib/data.js';
import { $, $$, esc, toast, fail, modal, today, dateBR, money, pct, debounce } from '../lib/ui.js';
import { abrirRelatorio } from '../lib/relatorio.js';
import { baseComercial, addDias } from '../lib/comercial.js';
import * as PV from '../lib/pos-venda.js';

export const title = 'Pós-venda';
const ui = { aba: 'devolucoes', sit: 'abertas', busca: '', cliente: '', de: '', ate: '' };
let D = null;
const rpc = (f, a) => q(sb.rpc(f, a));
const selo = (t, c = '') => `<span class="pv-s ${c}">${esc(t)}</span>`;
const hora = (s) => (s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const num = (t) => String(t ?? '').trim().replace(/\./g, '').replace(',', '.');
const nq = (v) => (+v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 4 });
const SITS = [['abertas', 'Em aberto'], ['analisar', 'Aguardando análise'], ['receber', 'Aguardando a mercadoria'], ['concluir', 'Aguardando a solução'], ['concluida', 'Concluídas'], ['recusada', 'Recusadas'], ['cancelada', 'Canceladas'], ['todas', 'Todas']];
const ABAS = [['devolucoes', 'Devoluções'], ['cliente', 'Visão do cliente'], ['indicadores', 'Indicadores'], ['parametros', 'Parâmetros']];

async function carregar() {
  const e = state.empresa.id;
  const [dev, itens, cfg, base] = await Promise.all([q(sb.from('pv_devolucoes').select('*').eq('empresa_id', e).order('numero', { ascending: false })),
    q(sb.from('pv_devolucao_itens').select('*').eq('empresa_id', e)), q(sb.from('pv_config').select('*').eq('empresa_id', e)).catch(() => []),
    baseComercial().catch(() => ({ clientes: [], notas: [] }))]);   // quem só recebe a mercadoria (compras, produção) não lê a carteira: a lista segue pelo nome gravado na devolução
  D = { dev, itens, cfg: { ...PV.CFG0, ...(cfg[0] || {}) }, clientes: base.clientes || [], notas: base.notas || [], P: null };
  D.P = (d) => PV.pode(state.papel, D.cfg, d);
}
const itensDe = (id) => D.itens.filter(i => i.devolucao_id === id);

export async function render(root) {
  const par = new URLSearchParams(location.hash.split('?')[1] || '');
  if (par.get('aba') && ABAS.some(a => a[0] === par.get('aba'))) ui.aba = par.get('aba');
  if (par.get('cliente')) { ui.cliente = par.get('cliente'); ui.aba = 'cliente'; }
  root.innerHTML = '<div class="loading">Carregando…</div>';
  try { await carregar(); } catch (e) { console.error(e); root.innerHTML = `<div class="card"><div class="empty">${/pv_devolucoes/.test(e.message || '') ? 'Esta tela precisa do SQL 207.' : 'Não foi possível abrir o pós-venda. ' + esc(e.message || '')}</div></div>`; return; }
  pintar(root);
  const id = par.get('id'); if (id && D.dev.some(d => d.id === id)) ficha(D.dev.find(d => d.id === id), root);
}

function pintar(root) {
  const hoje = today(), r = PV.resumo(D.dev, hoje), P = D.P(), abas = ABAS.filter(([k]) => (k === 'parametros' ? P.config : k === 'devolucoes' || D.clientes.length || P.abrir));
  if (!abas.some(a => a[0] === ui.aba)) ui.aba = 'devolucoes';
  const k = (rot, val, sub, f, cl = '') => `<div class="kpi clickable" data-f="${f}"><div class="k-label">${rot}</div><div class="k-value ${cl}">${val}</div><div class="k-sub">${sub}</div></div>`;
  root.innerHTML = `<style>
    .pv-s{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;background:var(--primary-soft);white-space:nowrap}.pv-s.pos{background:var(--pos-soft);color:var(--pos)}.pv-s.warn{background:var(--warn-soft);color:var(--warn)}.pv-s.neg{background:var(--neg-soft);color:var(--neg)}.pv-s.info{background:var(--primary-soft);color:var(--primary)}
    .pv-g{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.pv-g label{display:flex;flex-direction:column;gap:4px;font-size:13px}.pv-g .c2{grid-column:span 2}.pv-g .c3{grid-column:span 3}.pv-g .c4{grid-column:span 4}.pv-g .c6{grid-column:span 6}.pv-g [hidden]{display:none!important}
    @media(max-width:700px){.pv-g label{grid-column:span 6!important}}
    .pv-tl{border-left:2px solid var(--border);margin-left:6px;padding-left:14px}.pv-ev{position:relative;padding:0 0 12px}.pv-ev:before{content:"";position:absolute;left:-20px;top:5px;width:10px;height:10px;border-radius:50%;background:var(--muted)}
    .pv-ev.e-pos:before{background:var(--pos)}.pv-ev.e-warn:before{background:var(--warn)}.pv-ev.e-neg:before{background:var(--neg)}.pv-ev small{color:var(--muted)}
    .pv-passos{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.pv-passos span{padding:3px 10px;border-radius:999px;font-size:12px;background:var(--primary-soft);color:var(--muted)}.pv-passos span.ok{background:var(--pos-soft);color:var(--pos)}.pv-passos span.at{background:var(--warn-soft);color:var(--warn);font-weight:600}
  </style>
  <div class="mm-topo"><div><h2 style="margin:0">Pós-venda</h2><div class="muted small">Devoluções de venda, do pedido do cliente à solução, e tudo o que aconteceu com cada cliente depois da venda. A plataforma registra e acompanha; não emite nota nem lança no financeiro.</div></div>
    ${P.abrir ? '<button class="btn primary" id="pv-nova">+ Nova devolução</button>' : ''}</div>
  <div class="kpis">${k('Aguardando análise', r.analisar, 'quem autoriza decide', 'analisar', r.analisar ? 'warn' : '')}${k('Aguardando a mercadoria', r.receber, 'autorizadas, material a caminho', 'receber')}
    ${k('Aguardando a solução', r.concluir, 'crédito, reposição ou reembolso', 'concluir', r.concluir ? 'warn' : '')}${k('Com prazo vencido', r.atrasadas, 'análise ou retorno', 'abertas', r.atrasadas ? 'neg' : '')}
    ${k('Valor em aberto', 'R$ ' + money(r.valorAberto), `${r.abertas} devolução(ões)`, 'abertas')}</div>
  <div class="card toolbar" style="margin-top:12px"><div class="chips" id="pv-abas">${abas.map(([a, t]) => `<span class="chip ${ui.aba === a ? 'on' : ''}" data-a="${a}">${t}</span>`).join('')}</div></div>
  <div id="pv-corpo" style="margin-top:12px"></div>`;
  $('#pv-abas', root).onclick = (ev) => { const a = ev.target.closest('[data-a]')?.dataset.a; if (a && a !== ui.aba) { ui.aba = a; pintar(root); } };
  $$('.kpi[data-f]', root).forEach(x => x.onclick = () => { ui.aba = 'devolucoes'; ui.sit = x.dataset.f; ui.busca = ''; pintar(root); });
  const nv = $('#pv-nova', root); if (nv) nv.onclick = () => nova(root);
  ({ devolucoes: tabDevolucoes, cliente: tabCliente, indicadores: tabIndicadores, parametros: tabParametros })[ui.aba]($('#pv-corpo', root), root);
}
const recarregar = async (root) => { await carregar(); pintar(root); };

// ---------- lista ----------
function tabDevolucoes(c, root) {
  const hoje = today();
  c.innerHTML = `<div class="card toolbar"><input id="pv-busca" placeholder="Buscar por número, cliente, nota ou motivo…" value="${esc(ui.busca)}" style="min-width:220px;flex:1">
      <select id="pv-sit">${SITS.map(([v, t]) => `<option value="${v}" ${ui.sit === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <span class="spacer"></span><button class="btn small" id="pv-rel">Gerar relatório</button></div>
    <div class="card" style="margin-top:12px"><div id="pv-lista"></div></div>`;
  const filtro = () => PV.filtrar(D.dev, { sit: ui.sit, busca: ui.busca });
  const lista = () => { const L = filtro();
    $('#pv-lista', c).innerHTML = `<div class="table-wrap"><table><thead><tr><th>Nº</th><th>Aberta em</th><th>Cliente</th><th>Nota</th><th>Motivo</th><th class="num">Valor</th><th>Situação</th><th>Próximo passo<div class="small">prazo</div></th><th></th></tr></thead><tbody>
      ${L.slice(0, 300).map(d => { const p = PV.passo(d), pz = PV.prazo(d, hoje), s = PV.SIT[d.situacao];
        return `<tr data-id="${d.id}" style="cursor:pointer"><td><b>${d.numero}</b></td><td>${dateBR(d.aberta_em)}</td><td style="white-space:normal;min-width:180px">${esc(d.cliente_nome || '—')}</td><td>${d.nota_numero || '—'}</td>
          <td style="white-space:normal">${esc(d.motivo_nome)}${d.total ? ' ' + selo('total') : ''}</td><td class="num">${money(d.valor)}</td><td>${selo(s[0], s[1])}</td>
          <td style="white-space:normal">${p ? `${PV.PASSOS[p][0]}<div class="small ${pz.atraso ? 'neg' : 'muted'}">${pz.data ? dateBR(pz.data) + (pz.atraso ? ` · ${pz.atraso} dia(s) de atraso` : '') : PV.PASSOS[p][1]}</div>` : esc(d.situacao === 'concluida' ? PV.SOLUCOES[d.solucao] : '')}</td>
          <td><button class="btn small">Abrir</button></td></tr>`; }).join('') || `<tr><td colspan="9" class="empty">${D.dev.length ? 'Nenhuma devolução com este filtro.' : 'Nenhuma devolução registrada.'}</td></tr>`}
      </tbody></table></div>${L.length ? `<p class="muted small" style="margin:8px 0 0">${L.length} devolução(ões)</p>` : ''}`;
    $$('#pv-lista tr[data-id]', c).forEach(tr => tr.onclick = () => ficha(D.dev.find(d => d.id === tr.dataset.id), root)); };
  lista();
  $('#pv-busca', c).oninput = debounce((e) => { ui.busca = e.target.value; lista(); }, 200);
  $('#pv-sit', c).onchange = (e) => { ui.sit = e.target.value; lista(); };
  $('#pv-rel', c).onclick = () => abrirRelatorio({ rel: 'Relatório de devoluções de venda', nome: 'Devoluções de venda', titulo: 'DEVOLUÇÕES DE VENDA', paisagem: true, corpo: PV.relatorioDevolucoes(filtro(), hoje, { esc, dateBR }),
    parametros: [['Situação', SITS.find(s => s[0] === ui.sit)[1]], ['Busca', ui.busca || 'todas'], ['Posição em', dateBR(hoje)]],
    rodape: 'Base: Comercial › Pós-venda (COM012). O registro da devolução não substitui a nota fiscal de devolução nem o lançamento do crédito, que seguem os procedimentos fiscal e financeiro da empresa.' });
}

// ---------- nova devolução ----------
function nova(root, fav = '') {
  if (!D.clientes.length) return toast('Nenhum cliente na sua carteira.', true);
  let NI = null;   // itens da nota escolhida
  modal({ title: 'Nova devolução de venda', wide: true, body: `<div class="pv-g">
      <label class="c3">Cliente<select name="fav"><option value="">Escolha…</option>${[...D.clientes].sort((a, b) => (a.nome_fantasia || a.nome).localeCompare(b.nome_fantasia || b.nome, 'pt-BR')).map(x => `<option value="${x.id}" ${x.id === fav ? 'selected' : ''}>${esc(x.nome_fantasia || x.nome)}</option>`).join('')}</select></label>
      <label class="c3">Nota de venda<select name="nota" disabled><option value="">Escolha o cliente</option></select></label>
      <label class="c3">Motivo<select name="motivo"><option value="">Escolha…</option>${D.cfg.motivos.map(m => `<option value="${m.codigo}">${esc(m.nome)}</option>`).join('')}</select></label>
      <label class="c3">Quem pediu no cliente<input name="solicitante" maxlength="120" placeholder="Nome do contato"></label>
      <label class="c6">O que aconteceu<textarea name="descricao" rows="2" maxlength="2000" placeholder="Ex.: bobinas com furos em toda a extensão, percebido na máquina do cliente"></textarea></label>
      <label class="c3">Solução pedida<select name="solucao">${Object.entries(PV.SOLUCOES).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
      <label class="c3" style="flex-direction:row;align-items:center;gap:8px;align-self:end"><input type="checkbox" name="retorna" checked style="width:auto"> A mercadoria vai voltar para a empresa</label></div>
    <div id="pv-itens" style="margin-top:12px"><p class="muted small">Escolha o cliente e a nota para listar os itens.</p></div>`,
    foot: '<button class="btn" data-close>Voltar</button><span class="spacer"></span><b id="pv-tot" style="margin-right:12px"></b><button class="btn primary" data-ok>Abrir devolução</button>',
    onMount: (el, close) => { const g = (n) => $(`[name=${n}]`, el), caixa = $('#pv-itens', el);
      const total = () => { const v = NI ? PV.valorItens(NI.itens.map(i => ({ quantidade: +num($(`[data-q="${i.id}"]`, el)?.value) || 0, valor_unit: i.valor_unit }))) : 0; $('#pv-tot', el).textContent = v ? `Total: R$ ${money(v)}` : ''; };
      const notasDoCliente = () => { const f = g('fav').value, L = D.notas.filter(n => n.favorecido_id === f).sort((a, b) => b.emissao.localeCompare(a.emissao)).slice(0, 120);
        g('nota').disabled = !f; g('nota').innerHTML = !f ? '<option value="">Escolha o cliente</option>' : `<option value="">${L.length ? 'Escolha a nota…' : 'Nenhuma nota nos últimos 24 meses'}</option>` + L.map(n => `<option value="${n.nota_id}">${n.numero} · ${dateBR(n.emissao)} · R$ ${money(n.valor)}</option>`).join('');
        NI = null; caixa.innerHTML = '<p class="muted small">Escolha a nota para listar os itens.</p>'; total(); };
      g('fav').onchange = notasDoCliente; if (fav) notasDoCliente();
      g('nota').onchange = async () => { NI = null; total(); if (!g('nota').value) { caixa.innerHTML = '<p class="muted small">Escolha a nota para listar os itens.</p>'; return; }
        caixa.innerHTML = '<p class="muted small">Carregando os itens…</p>';
        try { NI = await rpc('pv_nota_itens', { p_nota: g('nota').value }); } catch (e) { caixa.innerHTML = ''; return fail(e); }
        caixa.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Código</th><th>Produto</th><th>Un.</th><th class="num">Na nota</th><th class="num">Já em devolução</th><th class="num">Pode devolver</th><th class="num">Valor unit.</th><th class="num">Devolver</th></tr></thead><tbody>
          ${NI.itens.map(i => { const s = PV.saldoItem(i); return `<tr><td>${esc(i.codigo || '')}</td><td style="white-space:normal">${esc(i.descricao)}</td><td>${esc(i.unidade || '')}</td><td class="num">${nq(i.quantidade)}</td><td class="num">${+i.devolvido ? nq(i.devolvido) : '—'}</td><td class="num">${nq(s)}</td><td class="num">${money(i.valor_unit)}</td>
            <td class="num"><input data-q="${i.id}" inputmode="decimal" style="width:90px;text-align:right" placeholder="0" ${s ? '' : 'disabled'}></td></tr>`; }).join('')}</tbody></table></div>
          <p style="margin:8px 0 0"><button class="btn small" id="pv-tudo">Devolver tudo o que resta da nota</button></p>`;
        $$('[data-q]', el).forEach(x => x.oninput = total);
        $('#pv-tudo', el).onclick = () => { for (const i of NI.itens) { const x = $(`[data-q="${i.id}"]`, el), s = PV.saldoItem(i); if (s) x.value = String(s).replace('.', ','); } total(); }; };
      $('[data-ok]', el).onclick = async () => { const b = $('[data-ok]', el);
        try { if (!g('fav').value) throw new Error('Escolha o cliente.'); if (!NI) throw new Error('Escolha a nota de venda.'); if (!g('motivo').value) throw new Error('Escolha o motivo.');
          const itens = NI.itens.map(i => ({ nfe_item_id: i.id, quantidade: +num($(`[data-q="${i.id}"]`, el)?.value) || 0 })).filter(i => i.quantidade > 0);
          if (!itens.length) throw new Error('Informe a quantidade devolvida em ao menos um item.');
          b.disabled = true;
          const id = await rpc('pv_devolucao_abrir', { p_empresa: state.empresa.id, p: { favorecido_id: g('fav').value, nota_id: g('nota').value, motivo: g('motivo').value, descricao: g('descricao').value, solicitante: g('solicitante').value, solucao: g('solucao').value, retorna_mercadoria: g('retorna').checked, itens } });
          close(); toast('Devolução aberta.'); await recarregar(root); const d = D.dev.find(x => x.id === id); if (d) ficha(d, root);
        } catch (e) { b.disabled = false; fail(e); } }; } });
}

// ---------- ficha ----------
async function ficha(d, root) {
  let EV = []; try { EV = await q(sb.from('pv_eventos').select('*').eq('devolucao_id', d.id).order('criado_em', { ascending: false })); } catch { EV = []; }
  const I = itensDe(d.id), P = D.P(d), p = PV.passo(d), pz = PV.prazo(d, today()), s = PV.SIT[d.situacao], ordem = ['analisar', ...(d.retorna_mercadoria ? ['receber'] : []), 'concluir'], iAt = p ? ordem.indexOf(p) : ordem.length;
  const acoes = [];
  if (p === 'analisar' && P.autorizar) acoes.push(['autorizar', 'Autorizar', 'primary'], ['recusar', 'Recusar', 'danger']);
  if (p === 'receber' && P.receber) acoes.push(['receber', 'Receber a mercadoria', 'primary']);
  if (p === 'concluir' && P.concluir) acoes.push(['concluir', 'Concluir com a solução', 'primary']);
  if (['solicitada', 'autorizada'].includes(d.situacao) && (d.aberta_por === state.user?.id || P.autorizar)) acoes.push(['cancelar', 'Cancelar', '']);
  modal({ title: `Devolução nº ${d.numero}`, wide: true, body: `
    ${['recusada', 'cancelada'].includes(d.situacao) ? `<p>${selo(s[0], s[1])} ${esc(d.situacao === 'recusada' ? d.analise_obs || '' : d.cancelada_motivo || '')}</p>`
      : `<div class="pv-passos">${ordem.map((x, i) => `<span class="${i < iAt ? 'ok' : i === iAt ? 'at' : ''}">${i < iAt ? '✓ ' : ''}${PV.PASSOS[x][0]}</span>`).join('')}<span class="${p ? '' : 'ok'}">${p ? '' : '✓ '}Concluída</span></div>`}
    <div class="pv-g"><div class="c3"><div class="muted small">Cliente</div><b>${esc(d.cliente_nome || '—')}</b>${D.clientes.length ? ` · <a href="#" data-vc>ver tudo do cliente</a>` : ''}</div>
      <div class="c3"><div class="muted small">Nota de venda</div>${d.nota_numero ? `${d.nota_numero}, de ${dateBR(d.nota_emissao)}` : '—'} ${d.total ? selo('devolução total') : selo('parcial')}</div>
      <div class="c3"><div class="muted small">Motivo</div>${esc(d.motivo_nome)}${d.solicitante ? ` · pedido por ${esc(d.solicitante)}` : ''}</div>
      <div class="c3"><div class="muted small">Solução</div>${esc(PV.SOLUCOES[d.solucao])}${d.retorna_mercadoria ? '' : ' · sem retorno de mercadoria'}${d.conclusao_doc ? `<div class="small">${esc(d.conclusao_doc)}</div>` : ''}</div>
      ${d.descricao ? `<div class="c6"><div class="muted small">O que aconteceu</div>${esc(d.descricao)}</div>` : ''}
      ${pz.data ? `<div class="c6 small ${pz.atraso ? 'neg' : 'muted'}">Prazo para ${p === 'analisar' ? 'a análise' : 'a mercadoria voltar'}: ${dateBR(pz.data)}${pz.atraso ? ` — ${pz.atraso} dia(s) de atraso` : ''}</div>` : ''}
      ${d.nf_devolucao || d.recebida_em ? `<div class="c6 small">Mercadoria recebida em ${dateBR(d.recebida_em)} por ${esc(d.recebida_por || '—')}${d.nf_devolucao ? ` · NF de devolução ${esc(d.nf_devolucao)}` : ''}${d.recebimento_obs ? ` · ${esc(d.recebimento_obs)}` : ''}</div>` : ''}</div>
    <div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Código</th><th>Produto</th><th>Un.</th><th class="num">Pedida</th><th class="num">Recebida</th><th class="num">Valor unit.</th><th class="num">Valor</th></tr></thead><tbody>
      ${I.map(i => `<tr><td>${esc(i.codigo || '')}</td><td style="white-space:normal">${esc(i.descricao)}</td><td>${esc(i.unidade || '')}</td><td class="num">${nq(i.quantidade)}</td><td class="num ${i.quantidade_recebida != null && +i.quantidade_recebida !== +i.quantidade ? 'warn' : ''}">${i.quantidade_recebida == null ? '—' : nq(i.quantidade_recebida)}</td><td class="num">${money(i.valor_unit)}</td><td class="num">${money(i.valor)}</td></tr>`).join('')}
      <tr><td colspan="6"><b>Total</b></td><td class="num"><b>${money(d.valor)}</b></td></tr></tbody></table></div>
    <h4 style="margin:14px 0 6px">Histórico</h4>
    ${P.abrir || P.receber ? '<div style="display:flex;gap:8px;margin-bottom:8px"><input name="com" maxlength="500" placeholder="Registrar um comentário (contato com o cliente, combinação…)" style="flex:1"><button class="btn small" data-com>Comentar</button></div>' : ''}
    <div style="max-height:200px;overflow:auto">${EV.map(e => `<div class="small" style="padding:3px 0;border-bottom:1px solid var(--border)"><span class="muted">${hora(e.criado_em)} · ${esc(e.autor || '—')}</span> ${e.tipo === 'comentario' ? '💬 ' : ''}${esc(e.texto)}</div>`).join('') || '<p class="muted small">Sem registros.</p>'}</div>`,
    foot: `<button class="btn" data-close>Fechar</button><button class="btn" data-rel>Gerar relatório</button><span class="spacer"></span>${acoes.map(([a, t, cl]) => `<button class="btn ${cl}" data-ac="${a}">${t}</button>`).join('')}`,
    onMount: (el, close) => { const refaz = async () => { close(); await recarregar(root); const n = D.dev.find(x => x.id === d.id); if (n) ficha(n, root); };
      const vc = $('[data-vc]', el); if (vc) vc.onclick = (ev) => { ev.preventDefault(); close(); ui.cliente = d.favorecido_id; ui.aba = 'cliente'; pintar(root); };
      $('[data-rel]', el).onclick = () => abrirRelatorio({ rel: `Devolução de venda nº ${d.numero}`, nome: `Devolução ${d.numero}`, titulo: `DEVOLUÇÃO DE VENDA Nº ${d.numero}`, corpo: PV.relatorioFicha(d, I, [...EV].reverse(), { esc, dateBR, hora }),
        parametros: [['Cliente', d.cliente_nome || '—'], ['Situação', s[0]], ['Valor', 'R$ ' + money(d.valor)]], rodape: 'Base: Comercial › Pós-venda (COM012). Este registro não substitui a nota fiscal de devolução nem o lançamento do crédito.' });
      const com = $('[data-com]', el); if (com) com.onclick = async () => { const t = $('[name=com]', el).value.trim(); if (t.length < 2) return toast('Escreva o comentário.', true); try { await rpc('pv_devolucao_comentar', { p_id: d.id, p_texto: t }); await refaz(); } catch (e) { fail(e); } };
      $$('[data-ac]', el).forEach(b => b.onclick = () => ({ autorizar: () => analisar(d, true, refaz), recusar: () => analisar(d, false, refaz), receber: () => receber(d, I, refaz), concluir: () => concluir(d, refaz), cancelar: () => cancelar(d, refaz) })[b.dataset.ac]()); } });
}

function analisar(d, ok, refaz) {
  modal({ title: `${ok ? 'Autorizar' : 'Recusar'} a devolução nº ${d.numero}`, narrow: true, body: `<p style="margin-top:0"><b>${esc(d.cliente_nome || '')}</b> · ${esc(d.motivo_nome)} · R$ ${money(d.valor)}</p>
    ${ok ? `<div class="pv-g"><label class="c6">Solução<select name="solucao">${Object.entries(PV.SOLUCOES).map(([k, t]) => `<option value="${k}" ${k === d.solucao ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="c6" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="retorna" ${d.retorna_mercadoria ? 'checked' : ''} style="width:auto"> A mercadoria vai voltar para a empresa</label></div>` : ''}
    <label style="display:flex;flex-direction:column;gap:4px;font-size:13px;margin-top:8px">${ok ? 'Observação (opcional)' : 'Motivo da recusa'}<textarea name="obs" rows="2" maxlength="1000"></textarea></label>
    ${ok ? `<p class="muted small" style="margin:8px 0 0">Com retorno de mercadoria, o cliente tem ${D.cfg.prazo_retorno_dias} dia(s) para devolver. A nota fiscal de devolução é emitida pelo cliente (ou por nota de entrada, conforme a orientação da contabilidade).</p>` : ''}`,
    foot: `<button class="btn" data-close>Voltar</button><button class="btn ${ok ? 'primary' : 'danger'}" data-ok>${ok ? 'Autorizar' : 'Recusar'}</button>`,
    onMount: (el, close) => { $('[data-ok]', el).onclick = async () => { const g = (n) => $(`[name=${n}]`, el);
      try { if (!ok && g('obs').value.trim().length < 5) throw new Error('Informe o motivo da recusa.');
        await rpc('pv_devolucao_analisar', { p_id: d.id, p_autorizar: ok, p: { obs: g('obs').value, ...(ok ? { solucao: g('solucao').value, retorna_mercadoria: g('retorna').checked } : {}) } });
        close(); toast(ok ? 'Devolução autorizada.' : 'Devolução recusada.'); await refaz(); } catch (e) { fail(e); } }; } });
}

function receber(d, I, refaz) {
  modal({ title: `Receber a mercadoria — devolução nº ${d.numero}`, wide: true, body: `<p style="margin-top:0"><b>${esc(d.cliente_nome || '')}</b>${d.nota_numero ? ` · nota ${d.nota_numero}` : ''}</p>
    <div class="pv-g"><label class="c2">Data do recebimento<input type="date" name="data" value="${today()}" max="${today()}"></label><label class="c4">NF de devolução (número ou chave)<input name="nf" maxlength="60" placeholder="Ex.: 5521"></label></div>
    <div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Produto</th><th>Un.</th><th class="num">Pedida</th><th class="num">Recebida</th></tr></thead><tbody>
      ${I.map(i => `<tr><td style="white-space:normal">${esc(i.codigo ? i.codigo + ' · ' : '')}${esc(i.descricao)}</td><td>${esc(i.unidade || '')}</td><td class="num">${nq(i.quantidade)}</td><td class="num"><input data-r="${i.id}" inputmode="decimal" style="width:100px;text-align:right" value="${String(+i.quantidade).replace('.', ',')}"></td></tr>`).join('')}</tbody></table></div>
    <label style="display:flex;flex-direction:column;gap:4px;font-size:13px;margin-top:8px">Observação da conferência<textarea name="obs" rows="2" maxlength="1000" placeholder="Estado do material, diferença de quantidade, onde foi guardado"></textarea></label>
    <p class="muted small" style="margin:8px 0 0">Este registro não dá entrada no estoque. A entrada do material devolvido é feita pela nota de devolução, em Estoque.</p>`,
    foot: '<button class="btn" data-close>Voltar</button><button class="btn primary" data-ok>Registrar o recebimento</button>',
    onMount: (el, close) => { $('[data-ok]', el).onclick = async () => {
      try { await rpc('pv_devolucao_receber', { p_id: d.id, p: { data: $('[name=data]', el).value, nf_devolucao: $('[name=nf]', el).value, obs: $('[name=obs]', el).value, itens: I.map(i => ({ id: i.id, quantidade_recebida: +num($(`[data-r="${i.id}"]`, el).value) || 0 })) } });
        close(); toast('Recebimento registrado.'); await refaz(); } catch (e) { fail(e); } }; } });
}

function concluir(d, refaz) {
  modal({ title: `Concluir a devolução nº ${d.numero}`, narrow: true, body: `<p style="margin-top:0"><b>${esc(d.cliente_nome || '')}</b> · R$ ${money(d.valor)}</p>
    <div class="pv-g"><label class="c6">Solução dada ao cliente<select name="solucao">${Object.entries(PV.SOLUCOES).filter(([k]) => k !== 'a_definir').map(([k, t]) => `<option value="${k}" ${k === d.solucao ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="c6">Documento que comprova<input name="doc" maxlength="200" placeholder="Ex.: crédito de R$ 280,00 no título 4410; NF de reposição 9812"></label>
      <label class="c6">Observação<textarea name="obs" rows="2" maxlength="1000"></textarea></label></div>
    <p class="muted small" style="margin:8px 0 0">A plataforma só registra a solução. O crédito, o reembolso ou a nota de reposição são lançados nas telas próprias (Financeiro e Notas).</p>`,
    foot: '<button class="btn" data-close>Voltar</button><button class="btn primary" data-ok>Concluir</button>',
    onMount: (el, close) => { $('[data-ok]', el).onclick = async () => { const g = (n) => $(`[name=${n}]`, el).value;
      try { if (g('doc').trim().length < 3) throw new Error('Informe o documento que comprova a solução.');
        await rpc('pv_devolucao_concluir', { p_id: d.id, p: { solucao: g('solucao'), documento: g('doc'), obs: g('obs') } }); close(); toast('Devolução concluída.'); await refaz(); } catch (e) { fail(e); } }; } });
}

function cancelar(d, refaz) {
  modal({ title: `Cancelar a devolução nº ${d.numero}`, narrow: true, body: `<label style="display:flex;flex-direction:column;gap:4px;font-size:13px">Motivo do cancelamento<textarea name="m" rows="2" maxlength="500" placeholder="Ex.: aberta em duplicidade; o cliente desistiu"></textarea></label>
    <p class="muted small" style="margin:8px 0 0">O saldo da nota volta a ficar disponível para outra devolução.</p>`,
    foot: '<button class="btn" data-close>Voltar</button><button class="btn danger" data-ok>Cancelar a devolução</button>',
    onMount: (el, close) => { $('[data-ok]', el).onclick = async () => { const m = $('[name=m]', el).value.trim();
      try { if (m.length < 5) throw new Error('Informe o motivo.'); await rpc('pv_devolucao_cancelar', { p_id: d.id, p_motivo: m }); close(); toast('Devolução cancelada.'); await refaz(); } catch (e) { fail(e); } }; } });
}

// ---------- visão única do cliente ----------
async function tabCliente(c, root) {
  const L = [...D.clientes].sort((a, b) => (a.nome_fantasia || a.nome).localeCompare(b.nome_fantasia || b.nome, 'pt-BR'));
  c.innerHTML = `<div class="card toolbar"><select id="pv-cli" style="min-width:260px;flex:1;max-width:520px"><option value="">Escolha o cliente…</option>${L.map(x => `<option value="${x.id}" ${x.id === ui.cliente ? 'selected' : ''}>${esc(x.nome_fantasia || x.nome)}</option>`).join('')}</select>
    <span class="spacer"></span><span id="pv-cli-b"></span></div><div id="pv-cli-c" style="margin-top:12px">${L.length ? '<div class="card"><div class="empty">Escolha um cliente para ver as notas, as entregas, as reclamações, as devoluções, os contatos e os atendimentos em uma tela só.</div></div>' : '<div class="card"><div class="empty">Nenhum cliente na sua carteira.</div></div>'}</div>`;
  $('#pv-cli', c).onchange = (e) => { ui.cliente = e.target.value; tabCliente(c, root); };
  if (!ui.cliente) return;
  const cx = $('#pv-cli-c', c); cx.innerHTML = '<div class="loading">Carregando…</div>';
  let V; try { V = await rpc('pv_cliente_visao', { p_empresa: state.empresa.id, p_fav: ui.cliente }); } catch (e) { cx.innerHTML = ''; return fail(e); }
  const r = PV.resumoCliente(V), T = PV.linhaDoTempo(V), cl = V.cliente;
  const k = (rot, val, sub, cls = '') => `<div class="kpi"><div class="k-label">${rot}</div><div class="k-value ${cls}">${val}</div><div class="k-sub">${sub}</div></div>`;
  const ROT = { nota: 'Nota', entrega: 'Entrega', ocorrencia: 'Ocorrência', reclamacao: 'Reclamação', devolucao: 'Devolução', contato: 'Contato', atendimento: 'WhatsApp' };
  $('#pv-cli-b', c).innerHTML = `${D.P().abrir ? '<button class="btn small primary" id="pv-cli-n">+ Devolução deste cliente</button> ' : ''}<button class="btn small" id="pv-cli-r">Gerar relatório</button>`;
  cx.innerHTML = `<div class="card"><h3 style="margin:0">${esc(cl.nome_fantasia || cl.nome)}</h3><div class="muted small">${esc([cl.nome_fantasia ? cl.nome : '', cl.documento, [cl.municipio, cl.uf].filter(Boolean).join('/'), cl.telefone, cl.email].filter(Boolean).join(' · '))}</div></div>
    <div class="kpis" style="margin-top:12px">${k('Compras em 12 meses', 'R$ ' + money(r.faturamento), `${r.notas} nota(s)${r.ultimaNota ? ' · última em ' + dateBR(r.ultimaNota) : ''}`)}
      ${k('Devoluções', r.devolucoes, `R$ ${money(r.valorDevolvido)} · ${r.indice == null ? '—' : pct(r.indice)} do faturamento${r.devAbertas ? ` · ${r.devAbertas} em aberto` : ''}`, r.devAbertas ? 'warn' : '')}
      ${k('Reclamações', r.reclamacoes, r.reclAbertas ? `${r.reclAbertas} em aberto` : 'nenhuma em aberto', r.reclAbertas ? 'neg' : '')}${k('Ocorrências de entrega', r.ocorrencias, r.ocorrAbertas ? `${r.ocorrAbertas} sem solução` : 'todas resolvidas', r.ocorrAbertas ? 'warn' : '')}
      ${k('Próximo contato', r.proximoContato ? dateBR(r.proximoContato) : '—', `${(V.contatos || []).length} contato(s) · ${r.atendimentos} pelo WhatsApp`, r.proximoContato && r.proximoContato < today() ? 'neg' : '')}</div>
    <div class="card" style="margin-top:12px"><h3 style="margin-top:0">Linha do tempo (12 meses)</h3>
      ${T.length ? `<div class="pv-tl">${T.slice(0, 150).map(e => `<div class="pv-ev ${e.cls ? 'e-' + e.cls : ''}"><b>${dateBR(e.data)}</b> ${selo(ROT[e.tipo])} ${e.tipo === 'devolucao' ? `<a href="#" data-dv="${e.ref.id}">${esc(e.titulo)}</a>` : esc(e.titulo)}${e.tipo === 'nota' ? ` · R$ ${money(e.ref.valor)}` : ''}${e.detalhe ? `<div class="small"><small>${esc(e.detalhe)}</small></div>` : ''}</div>`).join('')}</div>` : '<p class="muted">Nada registrado para este cliente nos últimos 12 meses.</p>'}
      <p class="muted small" style="margin-bottom:0">Reúne: notas de venda, entregas e ocorrências (App do Motorista), reclamações (Qualidade e Portal do Cliente), devoluções, contatos (Carteira e Agenda) e atendimentos (WhatsApp).</p></div>`;
  $$('[data-dv]', cx).forEach(a => a.onclick = (ev) => { ev.preventDefault(); const d = D.dev.find(x => x.id === a.dataset.dv); if (d) ficha(d, root); });
  const bn = $('#pv-cli-n', c); if (bn) bn.onclick = () => nova(root, ui.cliente);
  $('#pv-cli-r', c).onclick = () => abrirRelatorio({ rel: 'Relatório do pós-venda do cliente', nome: `Pós-venda ${cl.nome_fantasia || cl.nome}`, titulo: 'PÓS-VENDA DO CLIENTE', corpo: PV.relatorioCliente(V, { esc, dateBR }),
    parametros: [['Cliente', cl.nome_fantasia || cl.nome], ['Documento', cl.documento || '—'], ['Período', 'últimos 12 meses']], rodape: 'Base: Comercial › Pós-venda (COM012).' });
}

// ---------- indicadores ----------
function tabIndicadores(c) {
  const hoje = today(); if (!ui.de) ui.de = addDias(hoje, -365); if (!ui.ate) ui.ate = hoje;
  const fat = D.notas.filter(n => n.emissao >= ui.de && n.emissao <= ui.ate).reduce((t, n) => t + +n.valor, 0), I = PV.indicadores(D.dev, D.itens, fat, { de: ui.de, ate: ui.ate, motivos: D.cfg.motivos });
  const k = (rot, val, sub, cls = '') => `<div class="kpi"><div class="k-label">${rot}</div><div class="k-value ${cls}">${val}</div><div class="k-sub">${sub}</div></div>`;
  const g = (L, t) => `<div class="table-wrap"><table><thead><tr><th>${t}</th><th class="num">Devoluções</th><th class="num">Valor</th><th class="num">% do valor</th></tr></thead><tbody>${L.map(x => `<tr><td style="white-space:normal">${esc(x.nome)}</td><td class="num">${x.qtd}</td><td class="num">${money(x.valor)}</td><td class="num">${pct(x.pct)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Sem devoluções no período.</td></tr>'}</tbody></table></div>`;
  c.innerHTML = `<div class="card toolbar"><label class="small">De <input type="date" id="pv-de" value="${ui.de}"></label><label class="small">Até <input type="date" id="pv-ate" value="${ui.ate}"></label><span class="spacer"></span><button class="btn small" id="pv-irel">Gerar relatório</button></div>
    <div class="kpis" style="margin-top:12px">${k('Devoluções no período', I.qtd, `R$ ${money(I.valor)}`)}${k('Índice de devolução', I.indice == null ? '—' : pct(I.indice, 2), D.notas.length ? `sobre R$ ${money(I.faturamento)} faturados` : 'faturamento indisponível para o seu perfil')}
      ${k('Por qualidade', 'R$ ' + money(I.qualidade), 'motivos marcados como qualidade', I.qualidade ? 'warn' : '')}${k('Até a análise', I.diasAnalise == null ? '—' : String(I.diasAnalise).replace('.', ',') + ' d', `meta: ${D.cfg.prazo_analise_dias} dia(s)`, I.diasAnalise != null && I.diasAnalise > D.cfg.prazo_analise_dias ? 'neg' : '')}
      ${k('Até a conclusão', I.diasConclusao == null ? '—' : String(I.diasConclusao).replace('.', ',') + ' d', `${I.recusadas} pedido(s) recusado(s)`)}</div>
    <div class="card" style="margin-top:12px"><h3 style="margin-top:0">Por motivo</h3>${g(I.porMotivo, 'Motivo')}</div>
    <div class="card" style="margin-top:12px"><h3 style="margin-top:0">Por cliente</h3>${g(I.porCliente.slice(0, 15), 'Cliente')}</div>
    <div class="card" style="margin-top:12px"><h3 style="margin-top:0">Por produto</h3><div class="table-wrap"><table><thead><tr><th>Código</th><th>Produto</th><th>Un.</th><th class="num">Quantidade</th><th class="num">Valor</th></tr></thead><tbody>
      ${I.porProduto.slice(0, 20).map(x => `<tr><td>${esc(x.codigo)}</td><td style="white-space:normal">${esc(x.nome)}</td><td>${esc(x.unidade)}</td><td class="num">${nq(x.quantidade)}</td><td class="num">${money(x.valor)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Sem devoluções no período.</td></tr>'}</tbody></table></div>
      <p class="muted small" style="margin-bottom:0">Entram as devoluções abertas no período que não foram recusadas nem canceladas.</p></div>`;
  $('#pv-de', c).onchange = (e) => { ui.de = e.target.value; tabIndicadores(c); }; $('#pv-ate', c).onchange = (e) => { ui.ate = e.target.value; tabIndicadores(c); };
  $('#pv-irel', c).onclick = () => abrirRelatorio({ rel: 'Relatório dos indicadores de devolução', nome: 'Indicadores de devolução', titulo: 'INDICADORES DE DEVOLUÇÃO DE VENDA', corpo: PV.relatorioIndicadores(I, { esc }),
    parametros: [['Período', `${dateBR(ui.de)} a ${dateBR(ui.ate)}`]], rodape: 'Base: Comercial › Pós-venda (COM012). Índice de devolução = valor das devoluções abertas no período ÷ faturamento das notas de venda autorizadas do mesmo período.' });
}

// ---------- parâmetros ----------
function tabParametros(c, root) {
  const g = D.cfg, adm = state.papel === 'admin';
  c.innerHTML = `<div class="card"><h3 style="margin-top:0">Parâmetros do pós-venda</h3><form id="pv-pf" class="pv-g">
      <label class="c6">Motivos de devolução — um por linha, no formato <b>código | nome | qualidade</b>. A palavra "qualidade" no fim marca o motivo que conta como problema de qualidade nos indicadores.<textarea name="mot" rows="9" spellcheck="false">${esc(PV.motivosTexto(g.motivos))}</textarea></label>
      <label class="c2">Prazo para analisar o pedido (dias)<input name="pa" type="number" min="1" max="90" value="${g.prazo_analise_dias}"></label>
      <label class="c2">Prazo para a mercadoria voltar (dias)<input name="pr" type="number" min="1" max="365" value="${g.prazo_retorno_dias}"></label>
      <label class="c2">Valor de alçada (R$)<input name="al" inputmode="decimal" value="${g.valor_alcada != null ? money(g.valor_alcada) : ''}" placeholder="sem limite" title="Acima deste valor, só administrador ou diretor autoriza"></label>
      <div class="c6"><div class="small" style="font-weight:600;margin-bottom:4px">Quem autoriza ou recusa a devolução</div><div style="display:flex;gap:16px;flex-wrap:wrap" id="pv-pap">${Object.entries(PV.PAPEIS_AUTORIZA).map(([k, t]) => `<label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" value="${k}" ${k === 'admin' || g.autoriza_papeis.includes(k) ? 'checked' : ''} ${k === 'admin' ? 'disabled' : ''} style="width:auto"> ${t}</label>`).join('')}</div>
        <div class="muted small">O administrador sempre autoriza. Acima do valor de alçada, só administrador ou diretor.</div></div>
      <label class="c6" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="ed" ${g.exigir_descricao ? 'checked' : ''} style="width:auto"> Exigir a descrição do que aconteceu ao abrir a devolução</label>
      <div class="c6"><button class="btn primary" type="submit">Salvar</button></div></form>
    <p class="muted small" style="margin-bottom:0">Só administrador ou diretor altera estes parâmetros${adm ? '' : ' (o seu perfil é ' + esc(state.papel) + ')'}. Quem recebe a mercadoria: administrador, financeiro, diretor, compras e produção. Quem conclui com a solução: administrador e financeiro.</p></div>`;
  $('#pv-pf', c).onsubmit = async (ev) => { ev.preventDefault(); const f = ev.target;
    try { const motivos = PV.motivosDoTexto(f.mot.value);
      await rpc('pv_config_salvar', { p_empresa: state.empresa.id, p: { motivos, prazo_analise_dias: +f.pa.value || 3, prazo_retorno_dias: +f.pr.value || 15, valor_alcada: num(f.al.value), autoriza_papeis: [...$$('#pv-pap input:checked', c)].map(x => x.value), exigir_descricao: f.ed.checked } });
      toast('Parâmetros salvos.'); await recarregar(root); } catch (e) { fail(e); } };
}
