// Análise de Problemas (SQL 172): regras puras do Pareto, do Ishikawa, dos 5 porquês e do plano 5W2H
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/lib/problemas.js';

test('Pareto: ordena, soma repetidos, calcula o acumulado e marca os poucos vitais até o corte', () => {
  const G = P.pareto([{ nome: 'Bolha', valor: 20 }, { nome: 'Rasgo', valor: 50 }, { nome: 'Mancha', valor: 5 }, { nome: 'Rasgo', valor: 10 }, { nome: 'Furo', valor: 15 }, { nome: '', valor: 9 }, { nome: 'Zero', valor: 0 }]);
  assert.deepEqual(G.linhas.map(x => x.nome), ['Rasgo', 'Bolha', 'Furo', 'Mancha']); assert.equal(G.total, 100);
  assert.deepEqual(G.linhas.map(x => x.acumulado), [60, 80, 95, 100]);
  assert.deepEqual(G.linhas.map(x => x.vital), [true, true, false, false]); assert.equal(G.vitais, 2);          // 60% + 20% = 80%: os dois entram
  assert.deepEqual(P.pareto([{ nome: 'A', valor: 79 }, { nome: 'B', valor: 11 }, { nome: 'C', valor: 10 }]).linhas.map(x => x.vital), [true, true, false]);   // o que cruza o corte entra
  assert.equal(P.pareto([{ nome: 'A', valor: 90 }, { nome: 'B', valor: 10 }], 80).vitais, 1);
  assert.equal(P.pareto([]).linhas.length, 0);
});
test('Pareto: muitos itens viram "Outros", que nunca é prioridade', () => {
  const G = P.pareto(Array.from({ length: 20 }, (_, i) => ({ nome: 'M' + i, valor: 20 - i })), 80, 8);
  assert.equal(G.linhas.length, 8); assert.equal(G.linhas[7].nome, 'Outros (13)'); assert.equal(G.linhas[7].vital, false);
  assert.equal(Math.round(G.linhas.reduce((s, x) => s + x.valor, 0)), 210);
});
test('Pareto: frase e desenho', () => {
  const G = P.pareto([{ nome: 'Rasgo', valor: 60 }, { nome: 'Bolha', valor: 20 }, { nome: 'Furo', valor: 15 }, { nome: 'Mancha', valor: 5 }]);
  assert.equal(P.paretoFrase(G, 'kg'), '2 de 4 itens respondem por 80% do total de 100 kg. Comece por eles: Rasgo, Bolha.');
  assert.equal(P.paretoFrase(P.pareto([]), 'kg'), 'Sem dados para o Pareto.');
  const svg = P.paretoSVG(G, { unidade: 'kg' });
  assert.match(svg, /^<svg /); assert.equal((svg.match(/<rect /g) || []).length, 4); assert.match(svg, /<polyline /); assert.match(svg, />corte 80%</); assert.match(svg, /Rasgo/);
  assert.equal(P.paretoSVG(P.pareto([])), '');
  assert.equal(P.valorTxt(1234.5, 'R$'), 'R$ 1.234,50'); assert.equal(P.valorTxt(12, 'h'), '12 h');
});
test('Ishikawa: limpa, mantém a ordem das categorias e lista as causas prováveis', () => {
  const ish = P.limparIshikawa([{ categoria: 'Máquina', causas: [{ texto: ' Rolo gasto ', provavel: true }, { texto: '  ' }] }, { categoria: 'Antiga', causas: [{ texto: 'Sem padrão' }] }], ['Método', 'Máquina']);
  assert.deepEqual(ish.map(g => g.categoria), ['Método', 'Máquina', 'Antiga']);
  assert.deepEqual(ish[1].causas, [{ texto: 'Rolo gasto', provavel: true }]); assert.deepEqual(ish[0].causas, []);
  assert.equal(P.causasDoIshikawa(ish).length, 2); assert.deepEqual(P.causasProvaveis(ish).map(c => `${c.categoria}: ${c.texto}`), ['Máquina: Rolo gasto']);
});
test('Ishikawa: desenho com a cabeça, uma espinha por categoria e as causas (texto protegido)', () => {
  const ish = [{ categoria: 'Método', causas: [{ texto: 'Sem roteiro <b>', provavel: true }] }, { categoria: 'Máquina', causas: [{ texto: 'Caminhão quebrado' }, { texto: 'Pneu' }] }, { categoria: 'Medida', causas: [] }];
  const svg = P.ishikawaSVG('Atraso na entrega dos pedidos de outubro', ish);
  assert.match(svg, /^<svg /); assert.match(svg, /PROBLEMA/); assert.match(svg, /Método/); assert.match(svg, /Caminhão quebrado/); assert.match(svg, /Sem roteiro &lt;b&gt;/); assert.doesNotMatch(svg, /<b>/);
  assert.equal((svg.match(/font-size="11.5"/g) || []).length, 3);                // três categorias
  assert.equal(P.ishikawaSVG('x', []), '');
  assert.deepEqual(P.quebrar('Atraso na entrega dos pedidos de outubro', 16), ['Atraso na', 'entrega dos', 'pedidos de', 'outubro']);
});
test('5 Porquês: limpa as cadeias, acha a conclusão e as causas prováveis ainda sem análise', () => {
  const pq = P.limparPorques([{ partida: ' Caminhão quebrado ', respostas: ['Faltou manutenção', '', ' Peça em falta '], causa: '' }, { partida: '', respostas: [], causa: '' }]);
  assert.deepEqual(pq, [{ partida: 'Caminhão quebrado', respostas: ['Faltou manutenção', 'Peça em falta'], causa: '' }]);
  assert.equal(P.conclusaoDaCadeia(pq[0]), 'Peça em falta'); assert.equal(P.conclusaoDaCadeia({ respostas: ['a'], causa: 'Orçamento' }), 'Orçamento'); assert.equal(P.conclusaoDaCadeia({}), '');
  const ish = [{ categoria: 'Máquina', causas: [{ texto: 'Caminhão quebrado', provavel: true }, { texto: 'Pneu', provavel: false }] }, { categoria: 'Método', causas: [{ texto: 'Sem roteiro', provavel: true }] }];
  assert.deepEqual(P.partidasPendentes(ish, pq).map(c => c.texto), ['Sem roteiro']);
});
test('5W2H: ação atrasada, dias de atraso, o que falta nas sete perguntas e o andamento do plano', () => {
  const hoje = '2026-11-20', a = { o_que: 'Trocar a matriz', prazo: '2026-11-17', situacao: 'pendente', responsavel_nome: 'Ana', custo_previsto: 0 };
  assert.equal(P.acaoAtrasada(a, hoje), true); assert.equal(P.diasDeAtraso(a, hoje), 3);
  assert.equal(P.acaoAtrasada({ ...a, prazo: hoje }, hoje), false); assert.equal(P.acaoAtrasada({ ...a, situacao: 'concluida' }, hoje), false); assert.equal(P.diasDeAtraso({ ...a, situacao: 'cancelada' }, hoje), 0);
  assert.deepEqual(P.faltaNo5w2h(a), ['Por quê', 'Onde', 'Como', 'Quanto']);
  assert.deepEqual(P.faltaNo5w2h({ ...a, por_que: 'x', onde: 'y', como: 'z', custo_previsto: 10 }), []);
  const pr = P.progresso([a, { ...a, situacao: 'concluida', custo_previsto: 100, custo_real: 120 }, { ...a, situacao: 'cancelada', custo_previsto: 999 }, { ...a, situacao: 'em_andamento', prazo: '2026-12-01', custo_previsto: 50 }], hoje);
  assert.deepEqual(pr, { total: 3, feitas: 1, abertas: 2, canceladas: 1, pct: 33, atrasadas: 1, previsto: 150, real: 120 });
  assert.equal(P.progresso([]).pct, 0);
});
test('roteiro das quatro ferramentas e pendências para encerrar', () => {
  const p = { ishikawa: [{ categoria: 'Método', causas: [{ texto: 'Sem roteiro', provavel: true }] }], porques: [{ partida: 'Sem roteiro', respostas: ['x'], causa: '' }], causa_raiz: null, pareto: null };
  const A = [{ situacao: 'pendente', prazo: '2099-01-01' }];
  assert.deepEqual(P.etapas(p, A).map(e => e.feito), [false, true, false, false]);
  assert.deepEqual(P.pendenciasParaEncerrar(p, A), ['1 ação(ões) do plano ainda em aberto', 'causa raiz não registrada', 'nenhuma ação concluída']);
  const p2 = { ...p, causa_raiz: 'Falta de padrão', pareto: { itens: [{ nome: 'a', valor: 1 }] } }, A2 = [{ situacao: 'concluida' }, { situacao: 'cancelada' }];
  assert.deepEqual(P.etapas(p2, A2).map(e => e.feito), [true, true, true, true]); assert.deepEqual(P.pendenciasParaEncerrar(p2, A2), []);
  assert.deepEqual(P.pendenciasParaEncerrar(p, [], { exige_causa: false, exige_acao: false }), []);
});
test('painel: problemas abertos, sem plano, ações atrasadas e tempo médio para resolver', () => {
  const hoje = '2026-11-20';
  const PR = [{ id: 1, situacao: 'em_acao', gravidade: 'alta', prazo: '2026-11-01' }, { id: 2, situacao: 'aberto', gravidade: 'baixa' }, { id: 3, situacao: 'verificacao', gravidade: 'critica' },
    { id: 4, situacao: 'encerrado', aberto_em: '2026-10-01T12:00:00Z', encerrado_em: '2026-10-11T12:00:00Z' }, { id: 5, situacao: 'cancelado' }];
  const AC = [{ problema_id: 1, situacao: 'pendente', prazo: '2026-11-10' }, { problema_id: 1, situacao: 'em_andamento', prazo: '2026-11-25' }, { problema_id: 3, situacao: 'concluida', prazo: '2026-11-01' }, { problema_id: 5, situacao: 'pendente', prazo: '2026-01-01' }];
  assert.deepEqual(P.resumo(PR, AC, hoje), { abertos: 3, criticos: 2, verificar: 1, semPlano: 1, acoesAbertas: 2, acoesAtrasadas: 1, acoesSemana: 1, encerrados: 1, diasMedios: 10, problemasAtrasados: 1 });
});
test('origem: a RNC leva os porquês e a causa para o problema; a OS leva a causa', () => {
  const r = P.daOrigem('rnc', { numero: 12, descricao: 'Sacos com cor fora do padrão', porques: ['Cor aprovada no visual', '', 'Sem padrão físico'], causa: 'Falta de padrão de cor' });
  assert.equal(r.origem_ref, 'nº 12'); assert.equal(r.titulo, 'RNC 12: Sacos com cor fora do padrão'); assert.equal(r.area, 'Qualidade'); assert.equal(r.causa_raiz, 'Falta de padrão de cor');
  assert.deepEqual(r.porques, [{ partida: 'Sacos com cor fora do padrão', respostas: ['Cor aprovada no visual', 'Sem padrão físico'], causa: 'Falta de padrão de cor' }]);
  const o = P.daOrigem('manutencao', { numero: 7, descricao: 'Motor travou', causa: null });
  assert.equal(o.origem_ref, 'OS nº 7'); assert.equal(o.area, 'Manutenção'); assert.equal(o.porques, undefined); assert.equal(o.causa_raiz, undefined);
  assert.deepEqual(P.daOrigem('rnc', null), {});
});
test('anexos: nome de arquivo seguro e tamanho legível; fontes novas do Pareto', () => {
  assert.equal(P.nomeDeArquivo('Foto do anél (1).JPG'), 'Foto_do_anel_1_.JPG'); assert.equal(P.nomeDeArquivo(''), 'arquivo');
  assert.equal(P.tamanhoTxt(120000), '117 KB'); assert.equal(P.tamanhoTxt(3 * 1048576), '3,0 MB'); assert.equal(P.tamanhoTxt(null), '');
  assert.deepEqual(['entregas_atraso', 'ocorrencias', 'atraso_fornecedor'].map(k => P.FONTES.find(f => f.k === k)?.area), ['Logística', 'Logística', 'Compras']);
  assert.equal(new Set(P.FONTES.map(f => f.k)).size, 10);
});

// ---- relatórios das abas (02/12/2026): lista de problemas, plano de ação e Pareto
test('relatórios das abas: problemas, plano de ação e Pareto', async () => {
  const { relatorioProblemas, relatorioAcoes, relatorioPareto } = await import('../js/lib/problemas-relatorio.js');
  const o = { esc: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;'), dateBR: (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '') };
  const hoje = '2026-12-02';
  const PR = [
    { id: 'p1', numero: 1, titulo: 'Refugo alto <extrusora 2>', area: 'Produção', gravidade: 'critica', responsavel_nome: 'Ana', aberto_em: '2026-11-01', prazo: '2026-11-20', situacao: 'em_acao', causa_raiz: 'Rosca gasta' },
    { id: 'p2', numero: 2, titulo: 'Atraso de entrega', area: 'Logística', gravidade: 'media', responsavel_nome: 'Diego', aberto_em: '2026-11-10', prazo: '2026-12-20', situacao: 'aberto' },
    { id: 'p3', numero: 3, titulo: 'Erro de etiqueta', area: 'Produção', gravidade: 'baixa', responsavel_nome: 'Ana', aberto_em: '2026-10-01', encerrado_em: '2026-10-11', prazo: '2026-10-15', situacao: 'encerrado', causa_raiz: 'Modelo antigo' }];
  const AC = [
    { id: 'a1', problema_id: 'p1', numero: 1, o_que: 'Trocar a rosca', por_que: 'desgaste', onde: 'Extrusora 2', como: 'parada programada', prazo: '2026-11-25', responsavel_nome: 'Carlos', custo_previsto: 12000, situacao: 'pendente' },
    { id: 'a2', problema_id: 'p1', numero: 2, o_que: 'Treinar operadores', prazo: '2026-12-10', responsavel_nome: 'Ana', custo_previsto: 500, situacao: 'concluida', concluida_em: '2026-11-28', custo_real: 450 },
    { id: 'a3', problema_id: 'p3', numero: 1, o_que: 'Atualizar o modelo', prazo: '2026-10-10', responsavel_nome: 'Ana', custo_previsto: 0, situacao: 'concluida', concluida_em: '2026-10-09' }];
  const acoesDe = (id) => AC.filter(a => a.problema_id === id), probDe = (id) => PR.find(p => p.id === id);
  const sec = (html) => [...html.matchAll(/<h2>(\d+)\. ([^<]+)<\/h2>/g)].map(m => `${m[1]} ${m[2]}`);

  const r1 = relatorioProblemas(PR, acoesDe, hoje, o);
  assert.deepEqual(sec(r1), ['1 Resumo', '2 Problemas', '3 Por área e por gravidade']);
  assert.match(r1, /Refugo alto &lt;extrusora 2>/, 'texto do usuário escapado');
  assert.match(r1, /20\/11\/2026 \(vencido\)/); assert.match(r1, /1 de 2 \(1 atras\.\)/); assert.match(r1, /Rosca gasta/);
  assert.match(r1, /<td>Em aberto<\/td><td class="n">2<\/td>/); assert.match(r1, /Tempo médio para resolver: 10 dia/); assert.match(r1, /12\.500,00/);
  assert.match(r1, /<td>Produção<\/td><td class="n">2<\/td><td class="n">1<\/td>/);
  assert.ok(r1.indexOf('Crítica') < r1.lastIndexOf('Baixa'), 'gravidade da mais alta para a mais baixa');
  assert.match(relatorioProblemas([], acoesDe, hoje, o), /Nenhum problema neste filtro/);

  const r2 = relatorioAcoes(AC, probDe, hoje, o);
  assert.deepEqual(sec(r2), ['1 Resumo', '2 Plano de ação 5W2H', '3 Por responsável']);
  assert.match(r2, /3 ação\(ões\): 2 concluída\(s\), 1 em aberto, 1 atrasada\(s\)/); assert.match(r2, /7 dia\(s\) de atraso/); assert.match(r2, /Concluída em 28\/11\/2026/);
  assert.match(r2, /<td>Carlos<\/td><td class="n">1<\/td><td class="n">1<\/td><td class="n">1<\/td><td class="n">12\.000,00<\/td>/);
  assert.match(relatorioAcoes([], probDe, hoje, o), /Nenhuma ação neste filtro/);

  const r3 = relatorioPareto({ itens: [{ nome: 'Bolha', valor: 50, qtd: 5 }, { nome: 'Furo', valor: 30 }, { nome: 'Cor', valor: 20 }], unidade: 'kg', titulo: 'Refugo por motivo', de: '2026-11-01', ate: '2026-11-30', fonte: 'refugo' }, 80, o);
  assert.deepEqual(sec(r3), ['1 O que foi medido', '2 Gráfico de Pareto', '3 Itens']);
  assert.match(r3, /<svg/); assert.match(r3, /de 01\/11\/2026 a 30\/11\/2026/); assert.match(r3, /Dado da plataforma/); assert.match(r3, /Ocorrências/);
  assert.match(r3, /<td>Bolha<\/td><td class="n">50<\/td><td class="n">50,0%<\/td>/);
});

test('modelos do Ishikawa por área: a área com modelo usa as categorias dela; as outras, as gerais (SQL 202)', () => {
  assert.deepEqual(P.categoriasDe(P.CFG0, 'Produção'), P.CATEGORIAS); assert.deepEqual(P.categoriasDe(P.CFG0, 'Fiscal'), P.CATEGORIAS_ADM); assert.deepEqual(P.categoriasDe(P.CFG0, 'Financeiro'), P.CATEGORIAS_ADM);
  const cfg = { categorias: ['A', 'B', 'C'], categorias_por_area: { Fiscal: ['X', 'Y', 'Z'], Curta: ['só', 'duas'] } };
  assert.deepEqual(P.categoriasDe(cfg, 'Fiscal'), ['X', 'Y', 'Z']); assert.deepEqual(P.categoriasDe(cfg, 'Curta'), ['A', 'B', 'C']); assert.deepEqual(P.categoriasDe(cfg, ''), ['A', 'B', 'C']);
  assert.deepEqual(P.categoriasDe({}, 'Fiscal'), P.CATEGORIAS); assert.deepEqual(P.categoriasDe(undefined, 'RH'), P.CATEGORIAS_ADM);
  const t = P.modelosTexto({ Fiscal: ['Processo', 'Pessoas', 'Sistema'], RH: ['A', 'B', 'C'] });
  assert.equal(t, 'Fiscal: Processo; Pessoas; Sistema\nRH: A; B; C'); assert.deepEqual(P.modelosDoTexto(t + '\n\n'), { Fiscal: ['Processo', 'Pessoas', 'Sistema'], RH: ['A', 'B', 'C'] });
  assert.deepEqual(P.modelosDoTexto(' Fiscal :  a ;b; b ; c;; '), { Fiscal: ['a', 'b', 'c'] }); assert.deepEqual(P.modelosDoTexto(''), {});
  assert.throws(() => P.modelosDoTexto('Fiscal: a; b'), /3 a 10 categorias \(tem 2\)/); assert.throws(() => P.modelosDoTexto('Fiscal a; b; c'), /dois-pontos/);
});

test('tipo da ação e compensação: saldo por ação e total, sem contar a cancelada (SQL 202)', () => {
  assert.equal(P.saldoCompensar({ tipo: 'corretiva' }), null); assert.equal(P.saldoCompensar({}), null); assert.equal(P.saldoCompensar({ tipo: 'compensacao', situacao: 'cancelada', valor_compensar: 100 }), null);
  assert.deepEqual(P.saldoCompensar({ tipo: 'compensacao', valor_compensar: '1250.00', valor_compensado: '500' }), { total: 1250, feito: 500, saldo: 750 });
  assert.deepEqual(P.saldoCompensar({ tipo: 'compensacao', valor_compensar: 100, valor_compensado: 130 }), { total: 100, feito: 130, saldo: 0 });
  assert.deepEqual(P.saldoCompensar({ tipo: 'compensacao', valor_compensar: 0.3, valor_compensado: 0.1 }), { total: 0.3, feito: 0.1, saldo: 0.2 });
  const A = [{ tipo: 'compensacao', valor_compensar: 1250, valor_compensado: 500 }, { tipo: 'compensacao', valor_compensar: 300 }, { tipo: 'preventiva' }, { tipo: 'compensacao', situacao: 'cancelada', valor_compensar: 999 }];
  assert.deepEqual(P.compensacao(A), { n: 2, total: 1550, feito: 500, saldo: 1050 }); assert.deepEqual(P.compensacao([]), { n: 0, total: 0, feito: 0, saldo: 0 });
  assert.deepEqual(Object.keys(P.TIPO_ACAO), ['corretiva', 'preventiva', 'compensacao']);
});

test('relatório do plano de ação: coluna Tipo e a seção de compensação só quando há ação de compensação (SQL 202)', async () => {
  const { relatorioAcoes, relatorioProblemas } = await import('../js/lib/problemas-relatorio.js');
  const o = { esc: (s) => String(s ?? ''), dateBR: (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '') }, sec = (h) => [...h.matchAll(/<h2>(\d+)\. ([^<]+)<\/h2>/g)].map(m => m[1] + ' ' + m[2]);
  const PB = [{ id: 'p', numero: 12, titulo: 'CT-e a maior', area: 'Fiscal', gravidade: 'media', situacao: 'em_acao', aberto_em: '2026-11-20' }], probDe = (id) => PB.find(p => p.id === id);
  const AC = [{ problema_id: 'p', numero: 1, tipo: 'compensacao', o_que: 'Compensar no próximo CT-e', prazo: '2026-12-20', responsavel_nome: 'Marcos', situacao: 'em_andamento', valor_compensar: 1250, valor_compensado: 500, doc_compensacao: 'CT-e 4821' },
    { problema_id: 'p', numero: 2, tipo: 'preventiva', o_que: 'Conferir o CT-e na emissão', prazo: '2026-12-10', responsavel_nome: 'Renata', situacao: 'pendente' }, { problema_id: 'p', numero: 3, o_que: 'Sem tipo', prazo: '2026-12-10', responsavel_nome: 'Renata', situacao: 'pendente' }];
  const r = relatorioAcoes(AC, probDe, '2026-12-02', o);
  assert.deepEqual(sec(r), ['1 Resumo', '2 Plano de ação 5W2H', '3 Compensação de valores', '4 Por responsável']);
  assert.match(r, /A compensar: R\$ 1\.250,00; já compensado: R\$ 500,00; falta compensar: R\$ 750,00/); assert.match(r, /<td class="n">750,00<\/td><td>CT-e 4821<\/td>/);
  assert.match(r, /<td>Compensação<\/td><td>Compensar no próximo CT-e/); assert.match(r, /<td>Preventiva<\/td>/); assert.match(r, /<td>Corretiva<\/td><td>Sem tipo/);
  assert.deepEqual(sec(relatorioAcoes(AC.slice(1), probDe, '2026-12-02', o)), ['1 Resumo', '2 Plano de ação 5W2H', '3 Por responsável']);
  assert.match(relatorioProblemas(PB, () => AC, '2026-12-02', o), /Compensação de valores: R\$ 1\.250,00, falta compensar R\$ 750,00/);
});

test('anexos por análise: cada ferramenta lista os seus; a evidência de ação fica no 5W2H (SQL 203)', () => {
  const AX = [{ id: 1 }, { id: 2, etapa: 'ishikawa' }, { id: 3, acao_id: 'a1' }, { id: 4, etapa: '5w2h' }, { id: 5, etapa: 'eficacia' }, { id: 6, etapa: 'ishikawa' }], AC = [{ id: 'a1', numero: 2 }];
  assert.deepEqual(P.anexosDaEtapa(AX, 'ishikawa').map(a => a.id), [2, 6]); assert.deepEqual(P.anexosDaEtapa(AX, '5w2h').map(a => a.id), [3, 4]);
  assert.deepEqual(P.anexosDaEtapa(AX, 'pareto'), []); assert.deepEqual(P.anexosDaEtapa(AX, 'eficacia').map(a => a.id), [5]); assert.deepEqual(P.anexosDaEtapa([], 'pareto'), []);
  assert.deepEqual(AX.map(a => P.anexoLigadoA(a, AC)), ['Problema', 'Ishikawa', '5W2H · ação 2', '5W2H', 'Eficácia', 'Ishikawa']);
  assert.equal(P.anexoLigadoA({ etapa: 'desconhecida' }), 'Problema');
  assert.deepEqual(Object.keys(P.ETAPAS_ANEXO), ['pareto', 'ishikawa', 'porques', '5w2h', 'eficacia']);
  assert.deepEqual(P.ETAPA_DA_ABA, { pareto: 'pareto', ishikawa: 'ishikawa', porques: 'porques', '5w2h': '5w2h', fechar: 'eficacia' });
});

test('diário de andamento das ações: ordem, dias sem andamento e o relatório (SQL 204)', async () => {
  const AND = [{ id: 1, acao_id: 'a', data: '2026-11-28', criado_em: '2026-11-28T10:00:00Z', texto: 'Liguei', autor: 'Marcos' }, { id: 2, acao_id: 'a', data: '2026-12-01', criado_em: '2026-12-01T09:00:00Z', texto: 'CT-e emitido', autor: 'Renata' },
    { id: 3, acao_id: 'a', data: '2026-12-01', criado_em: '2026-12-01T15:00:00Z', texto: 'Conferido', autor: 'Renata' }, { id: 4, acao_id: 'b', data: '2026-11-30', texto: 'Outra ação', autor: 'Carlos' }];
  assert.deepEqual(P.andamentosDe(AND, 'a').map(x => x.id), [3, 2, 1]); assert.deepEqual(P.andamentosDe(AND, 'z'), []); assert.deepEqual(P.andamentosDe(undefined, 'a'), []);
  assert.equal(P.diasSemAndamento(AND, { id: 'a', situacao: 'em_andamento' }, '2026-12-04'), 3); assert.equal(P.diasSemAndamento(AND, { id: 'a', situacao: 'concluida' }, '2026-12-04'), null);
  assert.equal(P.diasSemAndamento(AND, { id: 'z', situacao: 'pendente' }, '2026-12-04'), null); assert.equal(P.diasSemAndamento(AND, { id: 'b', situacao: 'pendente' }, '2026-11-30'), 0);
  const { relatorioAcoes } = await import('../js/lib/problemas-relatorio.js');
  const o = { esc: (s) => String(s ?? ''), dateBR: (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : ''), andamentos: AND }, sec = (h) => [...h.matchAll(/<h2>(\d+)\. ([^<]+)<\/h2>/g)].map(m => m[1] + ' ' + m[2]);
  const AC = [{ id: 'a', problema_id: 'p', numero: 1, o_que: 'Compensar', prazo: '2026-12-20', responsavel_nome: 'Marcos', situacao: 'em_andamento' }], probDe = () => ({ numero: 12, titulo: 'CT-e a maior' });
  const r = relatorioAcoes(AC, probDe, '2026-12-02', o);
  assert.deepEqual(sec(r), ['1 Resumo', '2 Plano de ação 5W2H', '3 Diário de andamento das ações', '4 Por responsável']);
  assert.ok(r.indexOf('Liguei') < r.indexOf('CT-e emitido') && r.indexOf('CT-e emitido') < r.indexOf('Conferido'), 'em ordem de data'); assert.doesNotMatch(r, /Outra ação/);
  assert.match(r, /<td>28\/11\/2026<\/td><td>12<\/td><td>1 · Compensar<\/td><td>Liguei<\/td><td>Marcos<\/td>/);
  assert.deepEqual(sec(relatorioAcoes(AC, probDe, '2026-12-02', { ...o, andamentos: [] })), ['1 Resumo', '2 Plano de ação 5W2H', '3 Por responsável']);
});
