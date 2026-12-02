// Relatórios das abas da Análise de Problemas (02/12/2026): a lista de problemas, o plano de ação e o Pareto, no padrão
// de relatórios da plataforma. Pedido do Renan: "na aba Análise de Problemas tenha a funcionalidade de gerar relatório".
// O relatório de UM problema (com as quatro ferramentas) continua na ficha (js/pages/problemas.js › imprimir).
// Funções puras: devolvem o HTML do corpo; quem chama abre com abrirRelatorio.
import * as P from './problemas.js';

const tab = (cab, linhas, vazio = 'Sem registros.') => `<table><thead><tr>${cab.map(([t, n]) => `<th${n ? ' class="n"' : ''}>${t}</th>`).join('')}</tr></thead><tbody>${linhas.length ? linhas.join('') : `<tr><td colspan="${cab.length}">${vazio}</td></tr>`}</tbody></table>`;
const nv = (v) => (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const aberto = (p) => !['encerrado', 'cancelado'].includes(p.situacao);
const contar = (L, chave, ordem) => { const m = new Map(); for (const x of L) m.set(chave(x), (m.get(chave(x)) || 0) + 1);
  return [...m.entries()].sort((a, b) => (ordem ? ordem.indexOf(a[0]) - ordem.indexOf(b[0]) : b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))); };

/** Lista de problemas (a que está na tela, já filtrada). acoesDe(id) devolve as ações do problema. */
export function relatorioProblemas(L, acoesDe, hoje, o) {
  const { esc, dateBR } = o; let n = 0; const h = (t) => `<h2>${++n}. ${t}</h2>`, out = [];
  const todas = L.flatMap(p => acoesDe(p.id)), R = P.resumo(L, todas, hoje), pr = P.progresso(todas, hoje);
  out.push(h('Resumo'), tab([['Indicador', 0], ['Quantidade', 1]], [
    ['Problemas no relatório', L.length], ['Em aberto', R.abertos], ['De gravidade alta ou crítica (em aberto)', R.criticos], ['Em aberto com o prazo vencido', R.problemasAtrasados],
    ['Em aberto sem plano de ação', R.semPlano], ['Aguardando a verificação da eficácia', R.verificar], ['Encerrados', L.filter(p => p.situacao === 'encerrado').length],
    ['Ações em aberto', R.acoesAbertas], ['Ações atrasadas', R.acoesAtrasadas]].map(([a, b]) => `<tr><td>${a}</td><td class="n">${b}</td></tr>`)),
    `<p>${R.diasMedios != null ? `Tempo médio para resolver: ${R.diasMedios} dia(s). ` : ''}Custo previsto das ações: R$ ${nv(pr.previsto)}${pr.real ? `; custo real: R$ ${nv(pr.real)}` : ''}.${P.compensacao(todas).n ? ` Compensação de valores: R$ ${nv(P.compensacao(todas).total)}, falta compensar R$ ${nv(P.compensacao(todas).saldo)}.` : ''}</p>`);
  out.push(h('Problemas'), tab([['Nº', 0], ['Problema', 0], ['Área', 0], ['Gravidade', 0], ['Responsável', 0], ['Aberto em', 0], ['Prazo', 0], ['Causa raiz', 0], ['Ações', 1], ['Situação', 0]],
    L.map(p => { const A = acoesDe(p.id), q = P.progresso(A, hoje), atr = aberto(p) && p.prazo && String(p.prazo).slice(0, 10) < hoje;
      return `<tr><td>${esc(String(p.numero))}</td><td>${esc(p.titulo)}</td><td>${esc(p.area || '')}</td><td>${esc((P.GRAV[p.gravidade] || P.GRAV.media)[0])}</td><td>${esc(p.responsavel_nome || '—')}</td>
        <td>${dateBR(p.aberto_em)}</td><td>${dateBR(p.prazo) || '—'}${atr ? ' (vencido)' : ''}</td><td>${esc(p.causa_raiz || '—')}</td>
        <td class="n">${q.total ? `${q.feitas} de ${q.total}${q.atrasadas ? ` (${q.atrasadas} atras.)` : ''}` : '—'}</td><td>${esc((P.SIT[p.situacao] || [p.situacao])[0])}</td></tr>`; }), 'Nenhum problema neste filtro.'));
  if (L.length) out.push(h('Por área e por gravidade'),
    tab([['Área', 0], ['Problemas', 1], ['Em aberto', 1]], contar(L, p => p.area || 'Sem área').map(([a, q]) => `<tr><td>${esc(a)}</td><td class="n">${q}</td><td class="n">${L.filter(p => (p.area || 'Sem área') === a && aberto(p)).length}</td></tr>`)),
    tab([['Gravidade', 0], ['Problemas', 1], ['Em aberto', 1]], contar(L, p => p.gravidade || 'media', ['critica', 'alta', 'media', 'baixa']).map(([g, q]) => `<tr><td>${esc((P.GRAV[g] || [g])[0])}</td><td class="n">${q}</td><td class="n">${L.filter(p => (p.gravidade || 'media') === g && aberto(p)).length}</td></tr>`)));
  return out.join('');
}

/** Plano de ação (as ações que estão na tela, já filtradas). probDe(id) devolve o problema da ação. */
export function relatorioAcoes(L, probDe, hoje, o) {
  const { esc, dateBR } = o; let n = 0; const h = (t) => `<h2>${++n}. ${t}</h2>`, out = [], pr = P.progresso(L, hoje);
  out.push(h('Resumo'), `<p>${L.length} ação(ões): ${pr.feitas} concluída(s), ${L.filter(P.acaoAberta).length} em aberto, ${pr.atrasadas} atrasada(s). Custo previsto: R$ ${nv(pr.previsto)}${pr.real ? `; custo real: R$ ${nv(pr.real)}` : ''}.</p>`);
  out.push(h('Plano de ação 5W2H'), tab([['Problema', 0], ['Nº', 0], ['Tipo', 0], ['O quê (What)', 0], ['Por quê (Why)', 0], ['Onde (Where)', 0], ['Quando (When)', 0], ['Quem (Who)', 0], ['Como (How)', 0], ['Quanto (How much)', 1], ['Situação', 0]],
    L.map(a => { const p = probDe(a.problema_id), d = P.diasDeAtraso(a, hoje);
      return `<tr><td>${p ? `${esc(String(p.numero))} · ${esc(p.titulo)}` : '—'}</td><td>${esc(String(a.numero ?? ''))}</td><td>${esc((P.TIPO_ACAO[a.tipo] || P.TIPO_ACAO.corretiva)[0])}</td><td>${esc(a.o_que || '')}</td><td>${esc(a.por_que || '—')}</td><td>${esc(a.onde || '—')}</td>
        <td>${a.inicio ? dateBR(a.inicio) + ' a ' : ''}${dateBR(a.prazo)}</td><td>${esc(a.responsavel_nome || '—')}</td><td>${esc(a.como || '—')}</td><td class="n">${nv(a.custo_previsto)}</td>
        <td>${esc((P.SIT_ACAO[a.situacao] || [a.situacao])[0])}${a.concluida_em ? ' em ' + dateBR(a.concluida_em) : d ? ` (${d} dia(s) de atraso)` : ''}</td></tr>`; }), 'Nenhuma ação neste filtro.'));
  const AND = (o.andamentos || []), ids = new Set(L.map(a => a.id)), RA = AND.filter(x => ids.has(x.acao_id)).sort((x, y) => String(x.data).localeCompare(String(y.data)) || String(x.criado_em || '').localeCompare(String(y.criado_em || '')));
  if (RA.length) out.push(h('Diário de andamento das ações'), tab([['Data', 0], ['Problema', 0], ['Ação', 0], ['O que foi feito', 0], ['Registrado por', 0]],
    RA.map(x => { const a = L.find(k => k.id === x.acao_id), p = probDe(a.problema_id);
      return `<tr><td>${dateBR(x.data)}</td><td>${p ? esc(String(p.numero)) : '—'}</td><td>${esc(String(a.numero ?? ''))} · ${esc(a.o_que || '')}</td><td>${esc(x.texto)}</td><td>${esc(x.autor || '—')}</td></tr>`; })));
  const C = L.filter(a => P.saldoCompensar(a)), cs = P.compensacao(L);
  if (C.length) out.push(h('Compensação de valores'), `<p>A compensar: R$ ${nv(cs.total)}; já compensado: R$ ${nv(cs.feito)}; falta compensar: R$ ${nv(cs.saldo)}.</p>`,
    tab([['Problema', 0], ['Ação', 0], ['O quê', 0], ['A compensar (R$)', 1], ['Compensado (R$)', 1], ['Falta (R$)', 1], ['Documento que compensa', 0], ['Situação', 0]],
      C.map(a => { const p = probDe(a.problema_id), s = P.saldoCompensar(a);
        return `<tr><td>${p ? `${esc(String(p.numero))} · ${esc(p.titulo)}` : '—'}</td><td>${esc(String(a.numero ?? ''))}</td><td>${esc(a.o_que || '')}</td><td class="n">${nv(s.total)}</td><td class="n">${nv(s.feito)}</td><td class="n">${nv(s.saldo)}</td><td>${esc(a.doc_compensacao || '—')}</td><td>${esc((P.SIT_ACAO[a.situacao] || [a.situacao])[0])}</td></tr>`; })));
  if (L.length) out.push(h('Por responsável'), tab([['Responsável', 0], ['Ações', 1], ['Em aberto', 1], ['Atrasadas', 1], ['Custo previsto (R$)', 1]],
    contar(L, a => a.responsavel_nome || '—').map(([r, q]) => { const X = L.filter(a => (a.responsavel_nome || '—') === r);
      return `<tr><td>${esc(r)}</td><td class="n">${q}</td><td class="n">${X.filter(P.acaoAberta).length}</td><td class="n">${X.filter(a => P.acaoAtrasada(a, hoje)).length}</td><td class="n">${nv(X.reduce((s, a) => s + (+a.custo_previsto || 0), 0))}</td></tr>`; })));
  return out.join('');
}

/** Pareto montado na aba (res = { itens, unidade, titulo, de, ate, fonte }). Gráfico em preto e branco para impressão. */
export function relatorioPareto(res, corte, o) {
  const { esc, dateBR } = o, G = P.pareto(res.itens, corte), dec = (v) => (res.unidade === 'R$' ? 2 : (v % 1 ? 1 : 0));
  const COR = { texto: '#111', grade: '#ccc', barra: '#777', vital: '#111', linha: '#b3261e' }, temQtd = G.linhas.some(x => x.qtd);
  return `<h2>1. O que foi medido</h2><p>${esc(res.titulo || '')}${res.unidade ? ` (${esc(res.unidade)})` : ''}${res.de ? `, de ${dateBR(res.de)} a ${dateBR(res.ate)}` : ''}. ${res.fonte === 'manual' ? 'Lista digitada.' : 'Dado da plataforma.'}</p>
    <h2>2. Gráfico de Pareto</h2>${P.paretoSVG(G, { unidade: res.unidade, cores: COR })}<p>${esc(P.paretoFrase(G, res.unidade))}</p>
    <h2>3. Itens</h2>${tab([['#', 0], ['Item', 0], [`Valor${res.unidade ? ` (${esc(res.unidade)})` : ''}`, 1], ['Participação', 1], ['Acumulado', 1], ...(temQtd ? [['Ocorrências', 1]] : []), ['Prioridade', 0]],
      G.linhas.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.nome)}</td><td class="n">${esc(P.numBR(x.valor, dec(x.valor)))}</td><td class="n">${P.numBR(x.pct, 1)}%</td><td class="n">${P.numBR(x.acumulado, 1)}%</td>${temQtd ? `<td class="n">${x.qtd || ''}</td>` : ''}<td>${x.vital ? 'sim' : ''}</td></tr>`))}
    <p>Prioridade: os itens que somam ${P.numBR(corte, 0)}% do total, o corte definido nos Parâmetros.</p>`;
}
