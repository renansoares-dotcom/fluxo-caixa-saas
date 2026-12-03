// Pós-venda, etapa 1 (SQL 207): passos, prazos, permissões, saldo da nota, indicadores, linha do tempo e relatórios
import test from 'node:test';
import assert from 'node:assert/strict';
import * as PV from '../js/lib/pos-venda.js';

const HOJE = '2026-12-03';
const D = [
  { id: 'a', numero: 1, favorecido_id: 'c1', cliente_nome: 'Mercado Um', nota_numero: 100, motivo: 'qualidade', motivo_nome: 'Defeito', situacao: 'solicitada', retorna_mercadoria: true, valor: 300, aberta_em: '2026-11-28T12:00:00Z', prazo_analise: '2026-12-01' },
  { id: 'b', numero: 2, favorecido_id: 'c1', cliente_nome: 'Mercado Um', nota_numero: 101, motivo: 'avaria', motivo_nome: 'Avaria', situacao: 'autorizada', retorna_mercadoria: true, valor: 500, aberta_em: '2026-11-20T12:00:00Z', analisada_em: '2026-11-22T12:00:00Z', prazo_analise: '2026-11-23', prazo_retorno: '2026-12-10' },
  { id: 'c', numero: 3, favorecido_id: 'c2', cliente_nome: 'Atacado Dois', nota_numero: 102, motivo: 'pedido', motivo_nome: 'Erro de pedido', situacao: 'autorizada', retorna_mercadoria: false, valor: 200, aberta_em: '2026-11-10T12:00:00Z', analisada_em: '2026-11-10T18:00:00Z' },
  { id: 'd', numero: 4, favorecido_id: 'c2', cliente_nome: 'Atacado Dois', nota_numero: 103, motivo: 'qualidade', motivo_nome: 'Defeito', situacao: 'concluida', retorna_mercadoria: true, valor: 1000, solucao: 'credito', conclusao_doc: 'Crédito 9', aberta_em: '2026-10-01T12:00:00Z', analisada_em: '2026-10-03T12:00:00Z', concluida_em: '2026-10-11T12:00:00Z' },
  { id: 'e', numero: 5, favorecido_id: 'c3', cliente_nome: 'Loja Três', nota_numero: 104, motivo: 'atraso', motivo_nome: 'Atraso', situacao: 'recusada', retorna_mercadoria: true, valor: 900, aberta_em: '2026-11-05T12:00:00Z', analisada_em: '2026-11-06T12:00:00Z' },
  { id: 'f', numero: 6, favorecido_id: 'c3', cliente_nome: 'Loja Três', nota_numero: 105, motivo: 'avaria', motivo_nome: 'Avaria', situacao: 'cancelada', retorna_mercadoria: true, valor: 50, aberta_em: '2026-11-07T12:00:00Z' },
  { id: 'g', numero: 7, favorecido_id: 'c3', cliente_nome: 'Loja Três', nota_numero: 106, motivo: 'avaria', motivo_nome: 'Avaria', situacao: 'recebida', retorna_mercadoria: true, valor: 400, aberta_em: '2026-11-15T12:00:00Z', analisada_em: '2026-11-16T12:00:00Z', prazo_retorno: '2026-11-25' }];

test('passo da devolução: analisar → receber (se a mercadoria volta) → concluir', () => {
  assert.deepEqual(D.map(PV.passo), ['analisar', 'receber', 'concluir', null, null, null, 'concluir']);
});

test('prazo que vale agora e os dias de atraso', () => {
  assert.deepEqual(PV.prazo(D[0], HOJE), { data: '2026-12-01', atraso: 2 }); assert.deepEqual(PV.prazo(D[1], HOJE), { data: '2026-12-10', atraso: 0 }, 'autorizada: vale o prazo de retorno');
  assert.deepEqual(PV.prazo(D[2], HOJE), { data: null, atraso: null }); assert.deepEqual(PV.prazo(D[6], HOJE), { data: null, atraso: null }, 'recebida: o prazo de retorno já foi cumprido');
  assert.deepEqual(PV.prazo(D[3], HOJE), { data: null, atraso: null });
});

test('quem pode o quê: parâmetros de autorização e valor de alçada', () => {
  assert.deepEqual(PV.pode('vendas'), { abrir: true, autorizar: false, receber: false, concluir: false, config: false });
  assert.deepEqual(PV.pode('financeiro'), { abrir: true, autorizar: true, receber: true, concluir: true, config: false });
  assert.deepEqual(PV.pode('compras'), { abrir: false, autorizar: false, receber: true, concluir: false, config: false });
  assert.deepEqual(PV.pode('leitura'), { abrir: false, autorizar: false, receber: false, concluir: false, config: false });
  assert.equal(PV.pode('diretor').config, true); assert.equal(PV.pode('admin', { autoriza_papeis: ['diretor'] }).autorizar, true, 'o administrador sempre autoriza');
  const cfg = { ...PV.CFG0, valor_alcada: 400 };
  assert.equal(PV.pode('financeiro', cfg, { valor: 400 }).autorizar, true, 'no limite ainda pode'); assert.equal(PV.pode('financeiro', cfg, { valor: 400.01 }).autorizar, false);
  assert.equal(PV.pode('diretor', cfg, { valor: 9999 }).autorizar, true); assert.equal(PV.pode('vendas', { ...cfg, autoriza_papeis: ['admin', 'vendas'] }, { valor: 100 }).autorizar, true);
});

test('resumo do painel e filtro da lista', () => {
  assert.deepEqual(PV.resumo(D, HOJE), { abertas: 4, analisar: 1, receber: 1, concluir: 2, atrasadas: 1, valorAberto: 1400 });
  const ids = (o) => PV.filtrar(D, o).map(d => d.id).join('');
  assert.equal(ids({}), 'abcg'); assert.equal(ids({ sit: 'concluir' }), 'cg'); assert.equal(ids({ sit: 'recusada' }), 'e'); assert.equal(ids({ sit: 'todas' }), 'abcdefg');
  assert.equal(ids({ sit: 'todas', busca: 'atacado' }), 'cd'); assert.equal(ids({ sit: 'todas', busca: '105' }), 'f'); assert.equal(ids({ sit: 'todas', de: '2026-11-10', ate: '2026-11-20' }), 'bcg');
});

test('saldo do item da nota e valor do pedido em montagem', () => {
  assert.equal(PV.saldoItem({ quantidade: 100, devolvido: 30 }), 70); assert.equal(PV.saldoItem({ quantidade: 5, devolvido: 5 }), 0); assert.equal(PV.saldoItem({ quantidade: 5, devolvido: 7 }), 0);
  assert.equal(PV.saldoItem({ quantidade: 0.3, devolvido: 0.1 }), 0.2);
  assert.equal(PV.valorItens([{ quantidade: 30, valor_unit: 10 }, { quantidade: 2.5, valor_unit: 3.333 }, { quantidade: 0, valor_unit: 99 }]), 308.33); assert.equal(PV.valorItens([]), 0);
});

test('indicadores: só o que valeu, índice sobre o faturamento, motivos, clientes, produtos e tempos', () => {
  const IT = [{ devolucao_id: 'a', codigo: 'BOB', descricao: 'Bobina', unidade: 'KG', quantidade: 30, valor: 300 }, { devolucao_id: 'd', codigo: 'BOB', descricao: 'Bobina', unidade: 'KG', quantidade: 100, valor: 1000 },
    { devolucao_id: 'b', codigo: 'SAC', descricao: 'Saco', unidade: 'MIL', quantidade: 5, valor: 500 }, { devolucao_id: 'e', codigo: 'SAC', descricao: 'Saco', unidade: 'MIL', quantidade: 9, valor: 900 }];
  const I = PV.indicadores(D, IT, 48000, { motivos: PV.MOTIVOS0 });
  assert.equal(I.qtd, 5); assert.equal(I.valor, 2400); assert.equal(I.indice, 0.05); assert.equal(I.recusadas, 1); assert.equal(I.qualidade, 1300);
  assert.deepEqual(I.porMotivo.map(m => [m.chave, m.qtd, m.valor]), [['qualidade', 2, 1300], ['avaria', 2, 900], ['pedido', 1, 200]]);
  assert.equal(Math.round(I.porMotivo.reduce((t, m) => t + m.pct, 0) * 1000), 1000);
  assert.deepEqual(I.porCliente.map(c => [c.nome, c.valor]), [['Atacado Dois', 1200], ['Mercado Um', 800], ['Loja Três', 400]]);
  assert.deepEqual(I.porProduto.map(p => [p.codigo, p.quantidade, p.valor]), [['BOB', 130, 1300], ['SAC', 5, 500]], 'item de devolução recusada não entra');
  assert.equal(I.diasAnalise, 1.2, 'média de 2, 0, 2, 1 e 1 dia (inclui a recusada, que foi analisada)'); assert.equal(I.diasConclusao, 10);
  const P = PV.indicadores(D, IT, 0, { de: '2026-11-01', ate: '2026-11-30' });
  assert.equal(P.qtd, 4); assert.equal(P.indice, null, 'sem faturamento não há índice'); assert.equal(P.valor, 1400);
  assert.equal(PV.indicadores([], [], 1000).qtd, 0);
});

test('visão do cliente: linha do tempo em ordem e os números dos cartões', () => {
  const V = { notas: [{ numero: 10, emissao: '2026-11-20', valor: 1000, entrega: { situacao: 'entregue', entregue_em: '2026-11-22T10:00:00Z', recebedor: 'José' } }, { numero: 9, emissao: '2026-10-01', valor: 3000, entrega: null }],
    ocorrencias: [{ tipo: 'ausente', descricao: 'Fechado', criado_em: '2026-11-21T09:00:00Z', resolvida_em: null, nota: 10 }],
    reclamacoes: [{ numero: 14, descricao: 'Furos', situacao: 'em_analise', aberta_em: '2026-11-25T09:00:00Z' }],
    devolucoes: [{ id: 'x', numero: 3, motivo_nome: 'Defeito', situacao: 'solicitada', retorna_mercadoria: true, valor: 400, aberta_em: '2026-11-26T09:00:00Z', nota_numero: 10 }, { id: 'y', numero: 2, motivo_nome: 'Avaria', situacao: 'recusada', valor: 900, aberta_em: '2026-10-05T09:00:00Z' }],
    contatos: [{ tipo: 'ligacao', data: '2026-11-27T09:00:00Z', resumo: 'Retorno', proximo_contato: '2026-12-05', concluido: false }, { tipo: 'visita', data: '2026-09-01T09:00:00Z', resumo: 'Rotina', proximo_contato: '2026-09-10', concluido: true }],
    atendimentos: [{ resumo: 'Boleto', criado_em: '2026-11-01T09:00:00Z', ultima_em: '2026-11-01T09:10:00Z' }] };
  const T = PV.linhaDoTempo(V);
  assert.deepEqual(T.map(e => e.tipo), ['contato', 'devolucao', 'reclamacao', 'entrega', 'ocorrencia', 'nota', 'atendimento', 'devolucao', 'nota', 'contato']);
  assert.equal(T[1].titulo, 'Devolução nº 3'); assert.equal(T[1].cls, 'warn'); assert.equal(T[7].cls, '', 'devolução recusada não fica em destaque'); assert.equal(T[3].detalhe, 'Recebido por José');
  assert.deepEqual(PV.resumoCliente(V), { notas: 2, faturamento: 4000, ultimaNota: '2026-11-20', devolucoes: 1, valorDevolvido: 400, indice: 0.1, devAbertas: 1, reclamacoes: 1, reclAbertas: 1, ocorrencias: 1, ocorrAbertas: 1, atendimentos: 1, proximoContato: '2026-12-05' });
  assert.deepEqual(PV.linhaDoTempo({}), []); assert.equal(PV.resumoCliente({}).indice, null);
});

test('motivos dos parâmetros: texto ⇄ lista, com o código normalizado', () => {
  const t = PV.motivosTexto(PV.MOTIVOS0.slice(0, 3));
  assert.equal(t, 'qualidade | Defeito ou qualidade do produto | qualidade\nespecificacao | Fora da especificação pedida | qualidade\navaria | Avaria no transporte');
  assert.deepEqual(PV.motivosDoTexto(t + '\n\n'), PV.MOTIVOS0.slice(0, 3));
  assert.deepEqual(PV.motivosDoTexto(' Prazo Vencido |  Validade vencida | sim '), [{ codigo: 'prazo_vencido', nome: 'Validade vencida', qualidade: true }]);
  assert.throws(() => PV.motivosDoTexto('a | Nome'), /Linha inválida/); assert.throws(() => PV.motivosDoTexto('aa | Um\naa | Dois'), /duas vezes/); assert.throws(() => PV.motivosDoTexto('  \n'), /ao menos um motivo/);
});

test('relatórios: lista, ficha, indicadores e cliente no padrão de seções numeradas', () => {
  const o = { esc: (s) => String(s ?? ''), dateBR: (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '') }, sec = (h) => [...h.matchAll(/<h2>(\d+)\. ([^<]+)<\/h2>/g)].map(m => m[1] + ' ' + m[2]);
  const L = PV.relatorioDevolucoes(D, HOJE, o);
  assert.deepEqual(sec(L), ['1 Resumo', '2 Devoluções']); assert.match(L, /Em aberto: 4 \(R\$ 1\.400,00\): 1 aguardando análise, 1 aguardando a mercadoria e 2 aguardando a solução\. Com prazo vencido: <b>1<\/b>/);
  assert.match(L, /<td>01\/12\/2026 \(2 d de atraso\)<\/td>/); assert.match(L, /Crédito para o cliente: Crédito 9/);
  const F = PV.relatorioFicha({ ...D[3], nota_emissao: '2026-09-20', aberta_por_nome: 'Renata', analisada_por: 'Juliana', concluida_por: 'Marcos', descricao: 'Bobina com furos' },
    [{ codigo: 'BOB', descricao: 'Bobina', unidade: 'KG', quantidade: 100, quantidade_recebida: 98, valor_unit: 10, valor: 1000 }], [{ criado_em: '2026-10-01T12:00:00Z', autor: 'Renata', texto: 'Aberta' }], o);
  assert.deepEqual(sec(F), ['1 Identificação', '2 Itens', '3 Andamento', '4 Histórico']); assert.match(F, /<td class="n">100,00<\/td><td class="n">98,00<\/td>/); assert.match(F, /Crédito para o cliente · Crédito 9/);
  const I = PV.relatorioIndicadores(PV.indicadores(D, [], 48000), o);
  assert.deepEqual(sec(I), ['1 Resumo', '2 Por motivo', '3 Por cliente', '4 Por produto']); assert.match(I, /Índice de devolução: <b>5,0%<\/b>/);
  const C = PV.relatorioCliente({ notas: [{ numero: 10, emissao: '2026-11-20', valor: 1000 }], devolucoes: [] }, o);
  assert.deepEqual(sec(C), ['1 Resumo dos últimos 12 meses', '2 Linha do tempo']); assert.match(C, /Notas: <b>1<\/b>, no valor de R\$ 1\.000,00 \(última em 20\/11\/2026\)/);
});
