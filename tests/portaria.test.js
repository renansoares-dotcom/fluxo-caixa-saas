// Portaria, etapa 1 (SQL 210): placa, permanência, alertas, resumo, filtros, validações, parâmetros, relatórios e cadastro da tela
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as PT from '../js/lib/portaria.js';

const AGORA = new Date('2026-12-04T15:00:00-03:00').getTime(), HOJE = '2026-12-04';
const A = [
  { id: 'a1', numero: 1, tipo: 'veiculo', categoria: 'descarga', placa: 'ABC1D23', pessoa_nome: 'José da Silva', pessoa_documento: '123', empresa_origem: 'Transportes Exemplo', acompanhantes: 1, destino_setor: 'Almoxarifado', entrada_em: '2026-12-04T13:30:00-03:00', situacao: 'dentro' },
  { id: 'a2', numero: 2, tipo: 'pessoa', categoria: 'visitante', pessoa_nome: 'Ana Visitante', pessoa_documento: 'RG 9', acompanhantes: 2, destino_nome: 'Sr. Fulano', entrada_em: '2026-12-03T08:00:00-03:00', situacao: 'dentro' },
  { id: 'a3', numero: 3, tipo: 'veiculo', categoria: 'proprio', placa: 'QQQ1A11', pessoa_nome: 'Motorista da casa', saida_em: '2026-12-04T09:00:00-03:00', km_saida: 1000, situacao: 'fora' },
  { id: 'a4', numero: 4, tipo: 'veiculo', categoria: 'carga', placa: 'XYZ9876', pessoa_nome: 'Pedro', entrada_em: '2026-12-04T07:00:00-03:00', saida_em: '2026-12-04T09:15:00-03:00', situacao: 'encerrado' },
  { id: 'a5', numero: 5, tipo: 'veiculo', categoria: 'proprio', placa: 'QQQ2B22', pessoa_nome: 'Outro', saida_em: '2026-12-03T08:00:00-03:00', entrada_em: '2026-12-04T10:00:00-03:00', situacao: 'encerrado' },
  { id: 'a6', numero: 6, tipo: 'pessoa', categoria: 'prestador', pessoa_nome: 'Cancelado', entrada_em: '2026-12-04T10:00:00-03:00', situacao: 'cancelado' },
];
const P = [
  { id: 'p1', numero: 1, tipo: 'Boleto', remetente: 'Banco Exemplo', destino_setor: 'Financeiro', volumes: 1, recebido_em: '2026-12-04T10:00:00-03:00', situacao: 'aguardando' },
  { id: 'p2', numero: 2, tipo: 'Encomenda', remetente: 'Fornecedor Exemplo', referencia: 'AR123', destino_nome: 'Maria', volumes: 3, recebido_em: '2026-11-30T10:00:00-03:00', situacao: 'aguardando' },
  { id: 'p3', numero: 3, tipo: 'Correspondência', remetente: 'Cartório', volumes: 1, recebido_em: '2026-11-20T10:00:00-03:00', situacao: 'entregue', baixa_para: 'João', baixa_em: '2026-11-21T10:00:00-03:00' },
];
const S = [
  { id: 's1', numero: 1, origem: 'autorizacao', descricao: 'Motor da extrusora', situacao: 'autorizada', retorna: true, previsao_retorno: '2026-12-10', autorizada_por_nome: 'Gerente' },
  { id: 's2', numero: 2, origem: 'nota', nota_numero: '98801', nota_id: 'n1', descricao: '10 bobinas', situacao: 'saiu', retorna: false, portador_nome: 'Carlos', placa: 'ABC1D23', saiu_em: '2026-12-04T11:00:00-03:00' },
  { id: 's3', numero: 3, origem: 'autorizacao', descricao: 'Balança', situacao: 'saiu', retorna: true, previsao_retorno: '2026-12-01', portador_nome: 'Zé', saiu_em: '2026-11-25T11:00:00-03:00' },
  { id: 's4', numero: 4, origem: 'nota', nota_numero: '555', nota_id: null, descricao: 'Caixas', situacao: 'retornou', retorna: true, retornou_em: '2026-12-02T11:00:00-03:00' },
];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dateBR = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '');

test('placa: normaliza, valida e formata', () => {
  assert.equal(PT.placa(' abc-1d23 '), 'ABC1D23'); assert.equal(PT.placaFmt('abc1d23'), 'ABC-1D23'); assert.equal(PT.placaFmt('AB123'), 'AB123');
  assert.ok(PT.placaValida('abc-1234')); assert.ok(!PT.placaValida('ab')); assert.ok(!PT.placaValida('')); assert.ok(!PT.placaValida('ABCDEFGHI'));
});

test('abertura, fechamento e tempo: terceiro entra e sai; veículo da empresa sai e retorna', () => {
  assert.equal(PT.abertura(A[0]), A[0].entrada_em); assert.equal(PT.abertura(A[2]), A[2].saida_em);
  assert.equal(PT.fechamento(A[0]), null); assert.equal(PT.fechamento(A[3]), A[3].saida_em); assert.equal(PT.fechamento(A[4]), A[4].entrada_em);
  assert.equal(PT.minutos(A[0], AGORA), 90); assert.equal(PT.minutos(A[3], AGORA), 135); assert.equal(PT.minutos(A[4], AGORA), 26 * 60); assert.equal(PT.minutos(A[5], AGORA), null);
  assert.equal(PT.duracao(45), '45 min'); assert.equal(PT.duracao(60), '1 h'); assert.equal(PT.duracao(135), '2 h 15'); assert.equal(PT.duracao(26 * 60), '1 d 2 h'); assert.equal(PT.duracao(48 * 60), '2 d'); assert.equal(PT.duracao(null), '');
});

test('alertas: permanência longa, documento parado e retorno atrasado seguem os parâmetros', () => {
  assert.ok(!PT.permanenciaLonga(A[0], PT.CFG0, AGORA)); assert.ok(PT.permanenciaLonga(A[1], PT.CFG0, AGORA)); assert.ok(PT.permanenciaLonga(A[0], { horas_alerta_permanencia: 1 }, AGORA));
  assert.ok(!PT.permanenciaLonga(A[2], { horas_alerta_permanencia: 1 }, AGORA), 'veículo da empresa fora não é permanência');
  assert.equal(PT.diasParado(P[0], AGORA), 0); assert.equal(PT.diasParado(P[1], AGORA), 4); assert.equal(PT.diasParado(P[2], AGORA), 0);
  assert.ok(PT.protocoloParado(P[1], PT.CFG0, AGORA)); assert.ok(!PT.protocoloParado(P[1], { dias_alerta_protocolo: 10 }, AGORA));
  assert.ok(PT.aguardaRetorno(S[2])); assert.ok(!PT.aguardaRetorno(S[1])); assert.ok(!PT.aguardaRetorno(S[0]));
  assert.ok(PT.retornoAtrasado(S[2], HOJE)); assert.ok(!PT.retornoAtrasado(S[0], HOJE)); assert.ok(!PT.retornoAtrasado({ ...S[2], previsao_retorno: null }, HOJE));
});

test('resumo do topo', () => {
  const r = PT.resumo({ acessos: A, protocolos: P, saidas: S }, PT.CFG0, AGORA, HOJE);
  assert.deepEqual(r, { veiculosDentro: 1, pessoasDentro: 4, propriosFora: 1, permanenciaLonga: 1, protocolosAguardando: 2, protocolosParados: 1, saidasAutorizadas: 1, retornosPendentes: 1, retornosAtrasados: 1 });
  assert.equal(PT.pessoasDe(A[0]), 1); assert.equal(PT.pessoasDe(A[1]), 3);
  assert.deepEqual(PT.resumo({}), { veiculosDentro: 0, pessoasDentro: 0, propriosFora: 0, permanenciaLonga: 0, protocolosAguardando: 0, protocolosParados: 0, saidasAutorizadas: 0, retornosPendentes: 0, retornosAtrasados: 0 });
});

test('filtros: situação, tipo, categoria e busca (sem acento, por placa)', () => {
  const n = (L) => L.map(x => x.numero);
  assert.deepEqual(n(PT.filtrarAcessos(A, { sit: 'abertos' })), [1, 2, 3]); assert.deepEqual(n(PT.filtrarAcessos(A, { sit: 'cancelado' })), [6]);
  assert.deepEqual(n(PT.filtrarAcessos(A, { tipo: 'pessoa' })), [2, 6]); assert.deepEqual(n(PT.filtrarAcessos(A, { tipo: 'proprio' })), [3, 5]);
  assert.deepEqual(n(PT.filtrarAcessos(A, { busca: 'jose' })), [1]); assert.deepEqual(n(PT.filtrarAcessos(A, { busca: 'abc-1d' })), [1]); assert.deepEqual(n(PT.filtrarAcessos(A, { busca: 'almox' })), [1]);
  assert.deepEqual(n(PT.filtrarAcessos(A, {})), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(n(PT.filtrarProtocolos(P, { sit: 'aguardando' })), [1, 2]); assert.deepEqual(n(PT.filtrarProtocolos(P, { busca: 'ar123' })), [2]); assert.deepEqual(n(PT.filtrarProtocolos(P, { busca: 'cartorio' })), [3]);
  assert.deepEqual(n(PT.filtrarSaidas(S, { sit: 'retorno' })), [3]); assert.deepEqual(n(PT.filtrarSaidas(S, { sit: 'saiu' })), [2, 3]); assert.deepEqual(n(PT.filtrarSaidas(S, { busca: 'balanca' })), [3]);
});

test('validação da entrada segue os parâmetros', () => {
  const v = { tipo: 'veiculo', categoria: 'descarga', placa: 'abc-1d23', pessoa_nome: 'José', pessoa_documento: '1', destino_setor: 'Almoxarifado' };
  assert.equal(PT.validarAcesso(v), '');
  assert.match(PT.validarAcesso({ ...v, placa: '' }), /placa/); assert.match(PT.validarAcesso({ ...v, pessoa_nome: 'J' }), /dirige/);
  assert.match(PT.validarAcesso({ ...v, pessoa_documento: '' }), /documento/); assert.equal(PT.validarAcesso({ ...v, pessoa_documento: '' }, { ...PT.CFG0, exigir_documento: false }), '');
  assert.match(PT.validarAcesso({ ...v, destino_setor: '' }), /setor/); assert.equal(PT.validarAcesso({ ...v, destino_setor: '', destino_user: 'u1' }), ''); assert.equal(PT.validarAcesso({ ...v, destino_setor: '' }, { ...PT.CFG0, exigir_destino: false }), '');
  assert.equal(PT.validarAcesso({ tipo: 'veiculo', categoria: 'proprio', placa: 'QQQ1A11', pessoa_nome: 'Motorista' }), '', 'veículo da empresa não pede documento nem destino');
  assert.equal(PT.validarAcesso({ tipo: 'veiculo', categoria: 'colaborador', placa: 'QQQ1A11', pessoa_nome: 'Colega', destino_setor: 'RH' }), '', 'colaborador não pede documento');
  assert.match(PT.validarAcesso({ tipo: 'pessoa', categoria: 'descarga', pessoa_nome: 'Ana', pessoa_documento: '1', destino_setor: 'RH' }), /Categoria/);
  assert.match(PT.validarAcesso({ tipo: 'pessoa', categoria: 'visitante', pessoa_nome: '', pessoa_documento: '1' }), /entra/);
});

test('validação do protocolo e da saída de material', () => {
  assert.equal(PT.validarProtocolo({ tipo: 'Boleto', remetente: 'Banco', destino_setor: 'Financeiro' }), '');
  assert.match(PT.validarProtocolo({ tipo: 'Inventado', remetente: 'Banco', destino_setor: 'Financeiro' }), /tipo/); assert.match(PT.validarProtocolo({ tipo: 'Boleto', remetente: '', destino_setor: 'Financeiro' }), /quem veio/);
  assert.match(PT.validarProtocolo({ tipo: 'Boleto', remetente: 'Banco' }), /setor ou pessoa/); assert.equal(PT.validarProtocolo({ tipo: 'Boleto', remetente: 'Banco', destino_nome: 'Maria' }), '');
  assert.equal(PT.validarSaida({ nota_numero: '98.801', descricao: 'bobinas', portador_nome: 'Carlos' }), '');
  assert.match(PT.validarSaida({ nota_numero: '98801', descricao: 'bobinas' }), /levando/); assert.match(PT.validarSaida({ descricao: 'motor', portador_nome: 'Zé' }), /autorização/);
  assert.equal(PT.validarSaida({ descricao: 'motor', portador_nome: 'Zé' }, { ...PT.CFG0, saida_exige_autorizacao: false }), ''); assert.match(PT.validarSaida({ nota_numero: '1', descricao: '', portador_nome: 'Zé' }), /material/);
  assert.match(PT.validarSaida({ nota_numero: '1', descricao: 'caixa', portador_nome: 'Zé', placa: 'x' }), /Placa/);
  assert.equal(PT.validarSaida({ portador_nome: 'Zé' }, PT.CFG0, { autorizacao: true }), '', 'liberar uma autorização só pede o portador');
});

test('listas dos parâmetros: um por linha, sem vazios nem repetidos', () => {
  assert.deepEqual(PT.listaDoTexto(' Financeiro \n\nPortão 2\nFinanceiro\n'), ['Financeiro', 'Portão 2']); assert.equal(PT.listaTexto(['A', 'B']), 'A\nB');
  assert.throws(() => PT.listaDoTexto('\n \n'), /pelo menos um/); assert.throws(() => PT.listaDoTexto(Array.from({ length: 5 }, (_, i) => 'S' + i).join('\n'), 4), /máximo 4/);
  assert.throws(() => PT.listaDoTexto('x'.repeat(41)), /40 letras/);
  assert.deepEqual(PT.listaDoTexto(PT.listaTexto(PT.CFG0.setores)), PT.CFG0.setores);
});

test('perfis dos parâmetros: o administrador está em todas as listas e o padrão cabe no permitido', () => {
  for (const k of Object.keys(PT.PAPEIS_DE)) { assert.ok(PT.PAPEIS_DE[k].includes('admin'), k); assert.ok(PT.CFG0[k].every(p => PT.PAPEIS_DE[k].includes(p)), k); assert.ok(PT.PAPEIS_DE[k].every(p => PT.PAPEIS[p]), k); }
  assert.ok(PT.CFG0.opera_papeis.includes('portaria')); assert.ok(!PT.PAPEIS_DE.autoriza_papeis.includes('portaria'), 'o porteiro não autoriza a própria saída');
});

test('relatórios: livro da portaria, protocolo e saída de material', () => {
  const livro = PT.livroHTML(A, { esc, agora: AGORA });
  assert.match(livro, /ABC-1D23/); assert.match(livro, /a pé/); assert.match(livro, /6 registro\(s\): 4 veículo\(s\) e 4 pessoa\(s\)/); assert.match(livro, /Veículo da empresa/); assert.match(livro, /2 h 15/);
  assert.match(PT.livroHTML([], { esc }), /Nenhum registro/);
  assert.match(PT.livroHTML([{ ...A[0], pessoa_nome: '<b>x</b>' }], { esc, agora: AGORA }), /&lt;b&gt;x/);
  const prot = PT.protocolosHTML(P, { esc }); assert.match(prot, /3 protocolo\(s\), 2 aguardando/); assert.match(prot, /AR123/); assert.match(PT.protocolosHTML([], { esc }), /Nenhum protocolo/);
  const sai = PT.saidasHTML(S, { esc, dateBR }); assert.match(sai, /NF 98801/); assert.match(sai, /não localizada/); assert.match(sai, /previsto 01\/12\/2026/); assert.match(sai, /não retorna/); assert.match(sai, /4 registro\(s\), 1 aguardando retorno/);
});

test('a tela está cadastrada: rota, código, menu, perfil portaria e manual', () => {
  const ler = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const app = ler('js/app.js'), index = ler('index.html'), telas = ler('js/lib/telas.js'), tut = ler('js/lib/tutoriais.js'), pagina = ler('js/pages/portaria.js'), css = ler('css/app.css'), cfg = ler('js/pages/config.js');
  assert.match(app, /'portaria': \(\) => import\(`\.\/pages\/portaria\.js/); assert.match(telas, /'portaria': 'LOG007'/);
  assert.match(index, /data-route="portaria"[^>]*class="[^"]*nav-portaria[^"]*"[^>]*>Portaria</); assert.match(pagina, /export const title = 'Portaria'/);
  assert.match(tut, /id: 'portaria'[^}]*rotas: \['portaria'\]/); assert.ok(ler('tutoriais/portaria.md').includes('LOG007'));
  // o porteiro só chega à Portaria, aos avisos, ao Meu Portal e aos manuais
  assert.match(app, /const rotaDePortaria = \(r\) => \['portaria', 'logistica\/rastreamento', 'portal', 'suporte', 'tutoriais', 'meus-avisos'\]/); assert.match(app, /state\.papel === 'portaria' && !rotaDePortaria\(route\)/);
  assert.match(css, /\.so-portaria #nav/); assert.match(cfg, /\['portaria', 'Portaria/);
  for (const r of ['meus-avisos', 'portal']) assert.match(index, new RegExp(`data-route="${r}" class="[^"]*nav-portaria`));
  // quem autoriza ou consulta nos perfis de menu reduzido também alcança a tela
  for (const f of ['rotaDeCompras', 'rotaDeVendas', 'rotaDeProducao']) assert.match(app, new RegExp(`const ${f} = \\(r\\) => [^\\n]*'portaria'`));
});
