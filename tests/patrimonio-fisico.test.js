// Patrimônio físico e descarte (SQL 205): fila, passos, resumo, filtro, etiqueta com faixa e relatório
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/lib/patrimonio-fisico.js';

const HOJE = '2026-12-02';
const B = [
  { id: 1, numero: 1, plaqueta: 'PAT-000001', descricao: 'Furadeira de bancada', situacao: 'em_uso', estado: 'bom', controle_fisico: true, local: 'Almoxarifado' },
  { id: 2, numero: 2, plaqueta: 'PAT-000002', descricao: 'Motor elétrico', situacao: 'ocioso', estado: 'sucata', controle_fisico: true, fora_uso_desde: '2026-10-15', destino: 'vender', local: 'Fundo', serie: 'X9' },
  { id: 3, numero: 3, plaqueta: 'PAT-000003', descricao: 'Balança', situacao: 'ocioso', estado: 'quebrado', controle_fisico: true, fora_uso_desde: '2026-11-25', destino: 'consertar' },
  { id: 4, numero: 4, plaqueta: 'PAT-000004', descricao: 'Paleteira', situacao: 'ocioso', estado: 'quebrado', fora_uso_desde: '2026-11-30', destino: 'a_definir' },
  { id: 5, numero: 5, plaqueta: 'PAT-000005', descricao: 'Compressor', situacao: 'ocioso', estado: 'sucata', fora_uso_desde: '2026-10-01', destino: 'descartar', destino_aprovado_em: '2026-11-30T10:00:00Z', destino_aprovado_por: 'Diretor' },
  { id: 6, numero: 6, plaqueta: 'PAT-000006', descricao: 'Bomba baixada', situacao: 'baixado', estado: 'sucata', destino: 'descartar', baixa_data: '2026-11-01' },
  { id: 7, numero: 7, plaqueta: 'PAT-000007', descricao: 'Extrusora', situacao: 'em_uso', estado: null, data_aquisicao: '2019-03-10' }];

test('fila de descarte: só quebrado ou sucata que ainda não foi baixado', () => {
  assert.deepEqual(B.filter(F.naFila).map(b => b.id), [2, 3, 4, 5]);
  assert.equal(F.diasFora(B[1], HOJE), 48); assert.equal(F.diasFora(B[0], HOJE), null); assert.equal(F.diasFora(B[5], HOJE), null);
  assert.equal(F.diasFora({ situacao: 'ocioso', estado: 'sucata' }, HOJE), null); assert.equal(F.diasFora({ situacao: 'ocioso', estado: 'sucata', fora_uso_desde: '2026-12-10' }, HOJE), 0);
});

test('passos da fila: definir → consertar | aprovar → baixar, com a aprovação ligada ou desligada', () => {
  assert.deepEqual(B.map(b => F.passo(b)), [null, 'aprovar', 'consertar', 'definir', 'baixar', null, null]);
  assert.equal(F.passo(B[1], { aprovar_destino: false }), 'baixar'); assert.equal(F.passo({ situacao: 'ocioso', estado: 'quebrado' }), 'definir');
  assert.equal(F.passo(B[1], {}), 'aprovar', 'sem o parâmetro, exige a aprovação');
  assert.deepEqual(Object.keys(F.DESTINO_BAIXA), ['vender', 'doar', 'descartar']); assert.equal(F.DESTINO_BAIXA.descartar, 'sucata');
});

test('resumo do painel e bens parados além do prazo', () => {
  assert.deepEqual(F.resumo(B, F.CFG0, HOJE), { ativos: 6, controle: 3, semEstado: 1, fila: 4, definir: 1, consertar: 1, aprovar: 1, baixar: 1, parados: 2, quebrados: 2, sucata: 2 });
  assert.equal(F.resumo(B, { ...F.CFG0, dias_alerta_descarte: 5 }, HOJE).parados, 3); assert.equal(F.resumo([], F.CFG0, HOJE).fila, 0);
});

test('filtro e busca: por passo, por texto sem acento e pela plaqueta lida no QR', () => {
  const ids = (o) => F.filtrar(B, o).map(b => b.id);
  assert.deepEqual(ids({}), [2, 3, 4, 5]); assert.deepEqual(ids({ filtro: 'aprovar' }), [2]); assert.deepEqual(ids({ filtro: 'baixados' }), [6]);
  assert.deepEqual(ids({ filtro: 'ativos' }), [1, 2, 3, 4, 5, 7]); assert.deepEqual(ids({ filtro: 'sem_estado' }), [7]); assert.equal(ids({ filtro: 'todos' }).length, 7);
  assert.deepEqual(ids({ filtro: 'todos', busca: 'eletrico' }), [2]); assert.deepEqual(ids({ filtro: 'todos', busca: 'x9' }), [2]);
  assert.deepEqual(ids({ filtro: 'todos', busca: 'https://app.exemplo/#/contab/inventario?pat=PAT-000003' }), [3]);
  assert.equal(F.codigoLido(' pat-000001 '), 'pat-000001'); assert.equal(F.codigoLido('x?pat=PAT%2D000009&y=1'), 'PAT-000009');
  assert.deepEqual(F.ordenarFila(B.filter(F.naFila), HOJE).map(b => b.id), [5, 2, 3, 4], 'quem está parado há mais tempo vem primeiro');
  assert.deepEqual(F.locais(B), ['Almoxarifado', 'Fundo']);
});

test('etiqueta: mesmo tamanho das etiquetas de mercadoria, com os detalhes do bem e a faixa de aviso', () => {
  assert.equal(F.faixaEtiqueta(B[0]), ''); assert.equal(F.faixaEtiqueta(B[1]), 'SUCATA — AGUARDANDO DESCARTE'); assert.equal(F.faixaEtiqueta(B[2]), 'QUEBRADO — NÃO USAR');
  const dBR = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '');
  const o = { esc: (s) => String(s ?? ''), dateBR: dBR, empresa: 'Plásticos Exemplo', qr: (b) => `<svg data-q="${b.plaqueta}"></svg>` };
  const X = { ...B[1], marca: 'WEG', modelo: 'W22', responsavel: 'Almoxarife', destino_obs: 'Bobina queimada', criado_em: '2026-12-01T12:00:00Z' };
  assert.deepEqual(F.detalhesEtiqueta(X, dBR), [['Estado', 'Sucata desde 15/10/2026'], ['Local', 'Fundo'], ['Marca / modelo', 'WEG W22'], ['Série', 'X9'], ['Responsável', 'Almoxarife'], ['Destino', 'Vender'], ['Etiquetado em', '01/12/2026'], ['Obs.', 'Bobina queimada']]);
  assert.deepEqual(F.detalhesEtiqueta(B[0], dBR), [['Estado', 'Bom'], ['Local', 'Almoxarifado']]);
  assert.deepEqual(F.detalhesEtiqueta({ ...B[6], classe: 'Máquinas' }, dBR), [['Classe', 'Máquinas'], ['Aquisição', '10/03/2019']], 'bem do imobilizado: classe e aquisição');
  assert.deepEqual(F.detalhesEtiqueta({ situacao: 'em_uso', estado: 'bom', observacao: 'veio da filial', destino_obs: 'antiga' }, dBR).pop(), ['Obs.', 'veio da filial'], 'fora da fila vale a observação do bem');
  const h = F.etiquetasHTML([B[0], X, B[6]], o);
  assert.match(h, /@page\{size:100mm 70mm;margin:0\}/, 'padrão 100 × 70 mm'); assert.equal((h.match(/class="e( fx)?"/g) || []).length, 3); assert.equal((h.match(/class="fx-t"/g) || []).length, 1);
  assert.match(h, /SUCATA — AGUARDANDO DESCARTE/); assert.match(h, /<svg data-q="PAT-000002">/); assert.match(h, /Plásticos Exemplo · Patrimônio/);
  assert.match(h, /Marca \/ modelo: <b>WEG W22<\/b>/); assert.match(h, /Série: <b>X9<\/b>/); assert.match(h, /class="l o">Obs\.: <b>Bobina queimada<\/b>/); assert.match(h, /Aquisição: <b>10\/03\/2019<\/b>/);
  const p = F.etiquetasHTML([X], { ...o, faixa: false, cfg: { largura_mm: 50, altura_mm: 35 } });
  assert.match(p, /@page\{size:50mm 35mm;margin:0\}/); assert.match(p, /\.e\{width:50mm;height:35mm;padding:1\.50mm/, 'as medidas encolhem com a etiqueta'); assert.doesNotMatch(p, /class="fx-t"/);
});

test('relatório da fila: resumo e uma seção por passo, sem valores', () => {
  const o = { esc: (s) => String(s ?? ''), dateBR: (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '') }, sec = (h) => [...h.matchAll(/<h2>(\d+)\. ([^<]+)<\/h2>/g)].map(m => m[1] + ' ' + m[2]);
  const r = F.relatorioFila(B, F.CFG0, HOJE, o);
  assert.deepEqual(sec(r), ['1 Resumo', '2 Aguardando aprovação do destino (1)', '3 Sem destino definido (1)', '4 Liberados para a baixa (1)', '5 Aguardando conserto (1)']);
  assert.match(r, /Bens na fila de descarte: <b>4<\/b> \(2 quebrado\(s\) e 2 sucata\)/); assert.match(r, /Parados há mais de 30 dias: <b>2<\/b>/);
  assert.match(r, /<td>PAT-000005<\/td><td>Compressor<\/td><td>Sucata<\/td>/); assert.match(r, /Diretor em 30\/11\/2026/); assert.match(r, /<td class="n">48<\/td>/);
  assert.doesNotMatch(r, /Bomba baixada|R\$/);
  assert.deepEqual(sec(F.relatorioFila([B[0]], F.CFG0, HOJE, o)), ['1 Resumo', '2 Fila de descarte']);
});

test('editar e excluir: perfis do parâmetro, sempre com o administrador; só o controle físico é excluído (SQL 206)', () => {
  assert.deepEqual(F.CFG0.fisico_editar_papeis, ['admin']);
  assert.deepEqual(F.papeisEditar([]), ['admin']); assert.deepEqual(F.papeisEditar(['financeiro', 'leitura', 'compras', 'compras']), ['admin', 'financeiro', 'compras']);
  assert.deepEqual(F.papeisEditar(['admin', 'producao', 'diretor']), ['admin', 'diretor', 'producao'], 'na ordem da lista, sem repetir');
  assert.equal(F.quemEdita(), 'administrador'); assert.equal(F.quemEdita({ fisico_editar_papeis: ['admin', 'diretor'] }), 'administrador e diretor');
  assert.equal(F.quemEdita({ fisico_editar_papeis: ['financeiro', 'compras'] }), 'administrador, financeiro e compras'); assert.equal(F.quemEdita({}), 'administrador');
  assert.equal(F.podeExcluir({ controle_fisico: true }), true); assert.equal(F.podeExcluir({ controle_fisico: false }), false); assert.equal(F.podeExcluir({}), false);
});
