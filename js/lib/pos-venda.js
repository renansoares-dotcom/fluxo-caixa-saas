// Pós-venda, etapa 1 (SQL 207, 03/12/2026) — regras puras, sem acesso ao banco (tests/pos-venda.test.js).
// Pedido do Renan: montar o pós-venda juntando o que existe (reclamação, entrega, contato, atendimento) e construindo o
// que falta, começando pela DEVOLUÇÃO DE VENDA e pela VISÃO ÚNICA DO CLIENTE.
// A plataforma registra e acompanha a devolução; não emite nota nem lança no financeiro ou no estoque.

export const SIT = { solicitada: ['Aguardando análise', 'warn'], autorizada: ['Autorizada', 'info'], recusada: ['Recusada', 'neg'], recebida: ['Mercadoria recebida', 'info'], concluida: ['Concluída', 'pos'], cancelada: ['Cancelada', ''] };
export const SOLUCOES = { a_definir: 'A definir', credito: 'Crédito para o cliente', reposicao: 'Reposição do material', reembolso: 'Reembolso', abatimento: 'Abatimento no título' };
export const MOTIVOS0 = [{ codigo: 'qualidade', nome: 'Defeito ou qualidade do produto', qualidade: true }, { codigo: 'especificacao', nome: 'Fora da especificação pedida', qualidade: true },
  { codigo: 'avaria', nome: 'Avaria no transporte', qualidade: false }, { codigo: 'quantidade', nome: 'Quantidade errada', qualidade: false }, { codigo: 'pedido', nome: 'Erro de pedido ou de faturamento', qualidade: false },
  { codigo: 'atraso', nome: 'Atraso na entrega', qualidade: false }, { codigo: 'comercial', nome: 'Acordo comercial', qualidade: false }, { codigo: 'outro', nome: 'Outro', qualidade: false }];
export const CFG0 = { motivos: MOTIVOS0, prazo_analise_dias: 3, prazo_retorno_dias: 15, autoriza_papeis: ['admin', 'diretor', 'financeiro'], valor_alcada: null, exigir_descricao: true };
export const PAPEIS_AUTORIZA = { admin: 'Administrador', diretor: 'Diretor', financeiro: 'Financeiro', vendas: 'Vendas' };

const n = (v) => +v || 0, r2 = (v) => Math.round(v * 100) / 100;
const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const diasEntre = (a, b) => Math.round((Date.parse(String(b).slice(0, 10)) - Date.parse(String(a).slice(0, 10))) / 86400000);

/** passo em que a devolução está parada e com quem: analisar → receber → concluir (null se terminou) */
export function passo(d) {
  if (d.situacao === 'solicitada') return 'analisar';
  if (d.situacao === 'autorizada') return d.retorna_mercadoria ? 'receber' : 'concluir';
  if (d.situacao === 'recebida') return 'concluir';
  return null;
}
export const PASSOS = { analisar: ['Analisar', 'quem autoriza'], receber: ['Receber a mercadoria', 'almoxarifado'], concluir: ['Dar a solução', 'financeiro'] };
/** prazo que vale agora (análise ou retorno) e os dias de atraso (0 = em dia; null = sem prazo) */
export function prazo(d, hoje) {
  const p = passo(d), dt = p === 'analisar' ? d.prazo_analise : p === 'receber' ? d.prazo_retorno : null;
  if (!dt) return { data: null, atraso: null };
  return { data: String(dt).slice(0, 10), atraso: Math.max(0, diasEntre(dt, hoje)) };
}
/** quem pode o quê, pelo perfil e pelos parâmetros (o banco confere de novo) */
export function pode(papel, cfg = CFG0, d = null) {
  const alcada = cfg?.valor_alcada != null && d && n(d.valor) > n(cfg.valor_alcada);
  return { abrir: ['admin', 'financeiro', 'diretor', 'vendas'].includes(papel),
    autorizar: alcada ? ['admin', 'diretor'].includes(papel) : (cfg?.autoriza_papeis || CFG0.autoriza_papeis).includes(papel) || papel === 'admin',
    receber: ['admin', 'financeiro', 'diretor', 'compras', 'producao'].includes(papel), concluir: ['admin', 'financeiro'].includes(papel), config: ['admin', 'diretor'].includes(papel) };
}
/** números do painel */
export function resumo(L = [], hoje) {
  const r = { abertas: 0, analisar: 0, receber: 0, concluir: 0, atrasadas: 0, valorAberto: 0 };
  for (const d of L) { const p = passo(d); if (!p) continue; r.abertas++; r[p]++; r.valorAberto += n(d.valor); if (prazo(d, hoje).atraso > 0) r.atrasadas++; }
  r.valorAberto = r2(r.valorAberto); return r;
}
/** filtro da lista */
export function filtrar(L = [], { sit = 'abertas', busca = '', de = '', ate = '' } = {}) {
  const t = semAcento(busca);
  return L.filter(d => (sit === 'todas' ? true : sit === 'abertas' ? !!passo(d) : ['analisar', 'receber', 'concluir'].includes(sit) ? passo(d) === sit : d.situacao === sit)
    && (!de || String(d.aberta_em).slice(0, 10) >= de) && (!ate || String(d.aberta_em).slice(0, 10) <= ate)
    && (!t || semAcento(`${d.numero} ${d.cliente_nome || ''} ${d.nota_numero || ''} ${d.motivo_nome || ''} ${d.nf_devolucao || ''} ${d.descricao || ''}`).includes(t)));
}
/** quanto ainda cabe devolver de cada item da nota (pv_nota_itens devolve "devolvido") */
export const saldoItem = (i) => Math.max(0, Math.round((n(i.quantidade) - n(i.devolvido)) * 10000) / 10000);
/** valor do pedido que está sendo montado: [{ quantidade, valor_unit }] */
export const valorItens = (itens = []) => r2(itens.reduce((t, i) => t + r2(n(i.quantidade) * n(i.valor_unit)), 0));

/** indicadores do período. Só entram as devoluções que valeram (não recusadas nem canceladas).
 *  faturamento = soma das notas de venda do mesmo período; itens = pv_devolucao_itens; motivos = os dos parâmetros (marca os de qualidade). */
export function indicadores(L = [], itens = [], faturamento = 0, { de = '', ate = '', motivos = MOTIVOS0 } = {}) {
  const QUAL = new Set((motivos || []).filter(m => m.qualidade).map(m => m.codigo));
  const P = L.filter(d => !['recusada', 'cancelada'].includes(d.situacao) && (!de || String(d.aberta_em).slice(0, 10) >= de) && (!ate || String(d.aberta_em).slice(0, 10) <= ate));
  const ids = new Set(P.map(d => d.id)), valor = r2(P.reduce((t, d) => t + n(d.valor), 0));
  const grupo = (chave, nome) => { const m = new Map();
    for (const d of P) { const k = chave(d), g = m.get(k) || { chave: k, nome: nome(d), qtd: 0, valor: 0 }; g.qtd++; g.valor = r2(g.valor + n(d.valor)); m.set(k, g); }
    return [...m.values()].map(g => ({ ...g, pct: valor ? g.valor / valor : 0 })).sort((a, b) => b.valor - a.valor || b.qtd - a.qtd); };
  const prod = new Map();
  for (const i of itens) { if (!ids.has(i.devolucao_id)) continue; const k = i.codigo || i.descricao, g = prod.get(k) || { chave: k, nome: i.descricao, codigo: i.codigo || '', unidade: i.unidade || '', quantidade: 0, valor: 0, qtd: 0 };
    g.quantidade = Math.round((g.quantidade + n(i.quantidade)) * 10000) / 10000; g.valor = r2(g.valor + n(i.valor)); g.qtd++; prod.set(k, g); }
  const an = L.filter(d => d.analisada_em && (!de || String(d.aberta_em).slice(0, 10) >= de) && (!ate || String(d.aberta_em).slice(0, 10) <= ate)).map(d => Math.max(0, diasEntre(d.aberta_em, d.analisada_em)));
  const co = P.filter(d => d.concluida_em).map(d => Math.max(0, diasEntre(d.aberta_em, d.concluida_em)));
  const media = (a) => (a.length ? Math.round(a.reduce((t, x) => t + x, 0) / a.length * 10) / 10 : null);
  const recus = L.filter(d => d.situacao === 'recusada' && (!de || String(d.aberta_em).slice(0, 10) >= de) && (!ate || String(d.aberta_em).slice(0, 10) <= ate)).length;
  return { qtd: P.length, valor, faturamento: r2(n(faturamento)), indice: n(faturamento) > 0 ? valor / n(faturamento) : null, recusadas: recus,
    diasAnalise: media(an), diasConclusao: media(co), qualidade: r2(P.filter(d => QUAL.has(d.motivo)).reduce((t, d) => t + n(d.valor), 0)),
    porMotivo: grupo(d => d.motivo, d => d.motivo_nome || d.motivo), porCliente: grupo(d => d.favorecido_id, d => d.cliente_nome || '—'),
    porProduto: [...prod.values()].sort((a, b) => b.valor - a.valor) };
}

const TIPO_CONTATO = { ligacao: 'ligação', visita: 'visita', email: 'e-mail', whatsapp: 'WhatsApp', reuniao: 'reunião', anotacao: 'anotação' };
/** linha do tempo do cliente: junta notas, entregas, ocorrências, reclamações, devoluções, contatos e atendimentos (pv_cliente_visao) */
export function linhaDoTempo(v = {}) {
  const E = [], em = (data, tipo, titulo, detalhe = '', cls = '', ref = null) => { if (data) E.push({ data: String(data), tipo, titulo, detalhe, cls, ref }); };
  for (const x of v.notas || []) { em(x.emissao, 'nota', `Nota ${x.numero}`, '', '', x);
    if (x.entrega?.entregue_em) em(x.entrega.entregue_em, 'entrega', `Entrega da nota ${x.numero}`, x.entrega.recebedor ? `Recebido por ${x.entrega.recebedor}` : '', 'pos');
    else if (x.entrega && x.entrega.situacao !== 'pendente') em(x.emissao, 'entrega', `Nota ${x.numero}: ${x.entrega.situacao === 'nao_entregue' ? 'não entregue' : x.entrega.situacao}`, '', 'warn'); }
  for (const x of v.ocorrencias || []) em(x.criado_em, 'ocorrencia', `Ocorrência na entrega${x.nota ? ` da nota ${x.nota}` : ''}`, x.descricao || x.tipo, x.resolvida_em ? '' : 'warn');
  for (const x of v.reclamacoes || []) em(x.aberta_em, 'reclamacao', `Reclamação (não conformidade nº ${x.numero})`, x.descricao, x.situacao === 'encerrada' ? '' : 'neg', x);
  for (const x of v.devolucoes || []) em(x.aberta_em, 'devolucao', `Devolução nº ${x.numero}`, `${x.motivo_nome}${x.nota_numero ? ` · nota ${x.nota_numero}` : ''}`, ['concluida', 'cancelada', 'recusada'].includes(x.situacao) ? '' : 'warn', x);
  for (const x of v.contatos || []) em(x.data, 'contato', `Contato (${TIPO_CONTATO[x.tipo] || x.tipo})`, x.resumo, '');
  for (const x of v.atendimentos || []) em(x.ultima_em || x.criado_em, 'atendimento', 'Atendimento pelo WhatsApp', x.resumo || x.motivo_transferencia || '', '');
  return E.sort((a, b) => b.data.localeCompare(a.data));
}
/** resumo do cliente para os cartões da visão única */
export function resumoCliente(v = {}) {
  const notas = v.notas || [], dev = (v.devolucoes || []).filter(d => !['recusada', 'cancelada'].includes(d.situacao)), fat = r2(notas.reduce((t, x) => t + n(x.valor), 0)), vd = r2(dev.reduce((t, x) => t + n(x.valor), 0));
  const prox = (v.contatos || []).filter(c => c.proximo_contato && !c.concluido).map(c => String(c.proximo_contato).slice(0, 10)).sort()[0] || null;
  return { notas: notas.length, faturamento: fat, ultimaNota: notas[0]?.emissao || null, devolucoes: dev.length, valorDevolvido: vd, indice: fat > 0 ? vd / fat : null,
    devAbertas: (v.devolucoes || []).filter(d => passo(d)).length, reclamacoes: (v.reclamacoes || []).length, reclAbertas: (v.reclamacoes || []).filter(x => !['encerrada', 'cancelada'].includes(x.situacao)).length,
    ocorrencias: (v.ocorrencias || []).length, ocorrAbertas: (v.ocorrencias || []).filter(o => !o.resolvida_em).length, atendimentos: (v.atendimentos || []).length, proximoContato: prox };
}

/** motivos ⇄ texto dos parâmetros: um por linha, "codigo | nome | qualidade" (a terceira coluna é opcional) */
export const motivosTexto = (m = []) => m.map(x => `${x.codigo} | ${x.nome}${x.qualidade ? ' | qualidade' : ''}`).join('\n');
export function motivosDoTexto(t = '') {
  const out = [];
  for (const lin of String(t).split('\n')) { if (!lin.trim()) continue; const [c, nome, q] = lin.split('|').map(x => x.trim());
    const codigo = semAcento(c).replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
    if (codigo.length < 2 || !nome || nome.length < 2) throw new Error(`Linha inválida: "${lin.trim()}". Use o formato código | nome | qualidade.`);
    if (out.some(x => x.codigo === codigo)) throw new Error(`O código "${codigo}" aparece duas vezes.`);
    out.push({ codigo: codigo.slice(0, 30), nome: nome.slice(0, 80), qualidade: /^(qualidade|sim|s|x)$/i.test(q || '') }); }
  if (!out.length) throw new Error('Informe ao menos um motivo.');
  return out;
}

// ---------- relatórios (corpo, para abrirRelatorio) ----------
const tab = (cab, linhas, vazio = 'Sem registros.') => `<table><thead><tr>${cab.map(([t, num]) => `<th${num ? ' class="n"' : ''}>${t}</th>`).join('')}</tr></thead><tbody>${linhas.length ? linhas.join('') : `<tr><td colspan="${cab.length}">${vazio}</td></tr>`}</tbody></table>`;
const nv = (v, d = 2) => (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (v) => (v == null ? '—' : (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%');

/** relatório da lista de devoluções */
export function relatorioDevolucoes(L, hoje, o) {
  const { esc, dateBR } = o, r = resumo(L, hoje); let k = 0; const h = (t) => `<h2>${++k}. ${t}</h2>`;
  return [h('Resumo'), `<p>Devoluções na lista: <b>${L.length}</b>; valor total: R$ ${nv(L.reduce((t, d) => t + n(d.valor), 0))}. Em aberto: ${r.abertas} (R$ ${nv(r.valorAberto)}): ${r.analisar} aguardando análise, ${r.receber} aguardando a mercadoria e ${r.concluir} aguardando a solução. Com prazo vencido: <b>${r.atrasadas}</b>.</p>`,
    h('Devoluções'), tab([['Nº', 0], ['Aberta em', 0], ['Cliente', 0], ['Nota', 0], ['Motivo', 0], ['Valor (R$)', 1], ['Situação', 0], ['Prazo', 0], ['Solução', 0]],
      L.map(d => { const p = prazo(d, hoje);
        return `<tr><td>${d.numero}</td><td>${dateBR(d.aberta_em)}</td><td>${esc(d.cliente_nome || '—')}</td><td>${d.nota_numero || '—'}</td><td>${esc(d.motivo_nome || '')}</td><td class="n">${nv(d.valor)}</td><td>${esc(SIT[d.situacao]?.[0] || d.situacao)}</td><td>${p.data ? dateBR(p.data) + (p.atraso ? ` (${p.atraso} d de atraso)` : '') : '—'}</td><td>${esc(SOLUCOES[d.solucao] || '')}${d.conclusao_doc ? `: ${esc(d.conclusao_doc)}` : ''}</td></tr>`; }))].join('\n');
}
/** ficha de uma devolução */
export function relatorioFicha(d, itens, eventos, o) {
  const { esc, dateBR, hora = dateBR } = o; let k = 0; const h = (t) => `<h2>${++k}. ${t}</h2>`, out = [];
  out.push(h('Identificação'), tab([['Campo', 0], ['Informação', 0]], [['Cliente', esc(d.cliente_nome || '—')], ['Nota de venda', d.nota_numero ? `${d.nota_numero}, de ${dateBR(d.nota_emissao)}` : 'sem nota vinculada'], ['Motivo', esc(d.motivo_nome)],
    ['Quem pediu no cliente', esc(d.solicitante || '—')], ['Aberta por', `${esc(d.aberta_por_nome || '—')}, em ${dateBR(d.aberta_em)}`], ['Tipo', d.total ? 'Devolução total da nota' : 'Devolução parcial'],
    ['Retorno de mercadoria', d.retorna_mercadoria ? 'Sim' : 'Não (sem retorno físico)'], ['Situação', esc(SIT[d.situacao]?.[0] || d.situacao)]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`)));
  if (d.descricao) out.push(`<p><b>O que aconteceu:</b> ${esc(d.descricao)}</p>`);
  out.push(h('Itens'), tab([['Código', 0], ['Descrição', 0], ['Un.', 0], ['Pedida', 1], ['Recebida', 1], ['Valor unit. (R$)', 1], ['Valor (R$)', 1]],
    itens.map(i => `<tr><td>${esc(i.codigo || '')}</td><td>${esc(i.descricao)}</td><td>${esc(i.unidade || '')}</td><td class="n">${nv(i.quantidade, 2)}</td><td class="n">${i.quantidade_recebida == null ? '—' : nv(i.quantidade_recebida, 2)}</td><td class="n">${nv(i.valor_unit, 4)}</td><td class="n">${nv(i.valor)}</td></tr>`)
      .concat(`<tr><td colspan="6"><b>Total</b></td><td class="n"><b>${nv(d.valor)}</b></td></tr>`)));
  out.push(h('Andamento'), tab([['Etapa', 0], ['Quem', 0], ['Quando', 0], ['Observação', 0]], [
    ['Análise', d.analisada_por, d.analisada_em, d.situacao === 'recusada' ? `Recusada: ${d.analise_obs || ''}` : d.analise_obs],
    ['Recebimento da mercadoria', d.recebida_por, d.recebida_em, [d.nf_devolucao && `NF de devolução ${d.nf_devolucao}`, d.recebimento_obs].filter(Boolean).join(' · ')],
    ['Solução', d.concluida_por, d.concluida_em, [d.concluida_em && SOLUCOES[d.solucao], d.conclusao_doc, d.conclusao_obs].filter(Boolean).join(' · ')]]
    .map(([a, q, dt, ob]) => `<tr><td>${a}</td><td>${esc(q || '—')}</td><td>${dt ? dateBR(dt) : '—'}</td><td>${esc(ob || '—')}</td></tr>`)));
  if (d.situacao === 'cancelada') out.push(`<p><b>Cancelada:</b> ${esc(d.cancelada_motivo || '')}</p>`);
  if (eventos?.length) out.push(h('Histórico'), tab([['Quando', 0], ['Quem', 0], ['Registro', 0]], eventos.map(e => `<tr><td>${hora(e.criado_em)}</td><td>${esc(e.autor || '—')}</td><td>${esc(e.texto)}</td></tr>`)));
  return out.join('\n');
}
/** relatório dos indicadores */
export function relatorioIndicadores(I, o) {
  const { esc } = o; let k = 0; const h = (t) => `<h2>${++k}. ${t}</h2>`, out = [];
  out.push(h('Resumo'), `<p>Devoluções no período: <b>${I.qtd}</b>, no valor de R$ ${nv(I.valor)}. Faturamento do período: R$ ${nv(I.faturamento)}. Índice de devolução: <b>${pc(I.indice)}</b>. Por motivo de qualidade: R$ ${nv(I.qualidade)}. Pedidos recusados: ${I.recusadas}. Tempo médio até a análise: ${I.diasAnalise == null ? '—' : nv(I.diasAnalise, 1) + ' dia(s)'}; até a conclusão: ${I.diasConclusao == null ? '—' : nv(I.diasConclusao, 1) + ' dia(s)'}.</p>`);
  const g = (L, t) => tab([[t, 0], ['Devoluções', 1], ['Valor (R$)', 1], ['% do valor', 1]], L.map(x => `<tr><td>${esc(x.nome)}</td><td class="n">${x.qtd}</td><td class="n">${nv(x.valor)}</td><td class="n">${pc(x.pct)}</td></tr>`));
  out.push(h('Por motivo'), g(I.porMotivo, 'Motivo'), h('Por cliente'), g(I.porCliente.slice(0, 20), 'Cliente'),
    h('Por produto'), tab([['Código', 0], ['Produto', 0], ['Un.', 0], ['Quantidade', 1], ['Valor (R$)', 1]], I.porProduto.slice(0, 30).map(x => `<tr><td>${esc(x.codigo)}</td><td>${esc(x.nome)}</td><td>${esc(x.unidade)}</td><td class="n">${nv(x.quantidade, 2)}</td><td class="n">${nv(x.valor)}</td></tr>`)));
  return out.join('\n');
}
/** relatório da visão do cliente */
export function relatorioCliente(v, o) {
  const { esc, dateBR } = o, r = resumoCliente(v), T = linhaDoTempo(v); let k = 0; const h = (t) => `<h2>${++k}. ${t}</h2>`;
  const NOME = { nota: 'Nota', entrega: 'Entrega', ocorrencia: 'Ocorrência', reclamacao: 'Reclamação', devolucao: 'Devolução', contato: 'Contato', atendimento: 'Atendimento' };
  return [h('Resumo dos últimos 12 meses'), `<p>Notas: <b>${r.notas}</b>, no valor de R$ ${nv(r.faturamento)}${r.ultimaNota ? ` (última em ${dateBR(r.ultimaNota)})` : ''}. Devoluções: ${r.devolucoes}, R$ ${nv(r.valorDevolvido)} (${pc(r.indice)} do faturamento), ${r.devAbertas} em aberto. Reclamações: ${r.reclamacoes} (${r.reclAbertas} em aberto). Ocorrências de entrega: ${r.ocorrencias} (${r.ocorrAbertas} sem solução). Atendimentos pelo WhatsApp: ${r.atendimentos}.${r.proximoContato ? ` Próximo contato agendado: ${dateBR(r.proximoContato)}.` : ''}</p>`,
    h('Linha do tempo'), tab([['Data', 0], ['Tipo', 0], ['Evento', 0], ['Detalhe', 0]], T.map(e => `<tr><td>${dateBR(e.data)}</td><td>${NOME[e.tipo]}</td><td>${esc(e.titulo)}</td><td>${esc(e.detalhe || '')}</td></tr>`))].join('\n');
}
