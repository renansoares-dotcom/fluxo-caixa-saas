// Dados FICTÍCIOS para os prints dos manuais. Empresa, pessoas, valores e documentos são inventados.
const DB = window.DB = window.DB || {};
let n = 0; const id = (p) => `${p}-${String(++n).padStart(4, '0')}`;
const E = 'emp1', HOJE = '2026-10-29';
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;   // sempre os mesmos números
const pick = (a) => a[Math.floor(rnd() * a.length)];
const dia = (base, d) => { const x = new Date(base + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
DB.empresas = [{ id: E, nome: 'PLÁSTICOS EXEMPLO', razao_social: 'PLÁSTICOS EXEMPLO INDÚSTRIA LTDA', cnpj: '11222333000181', ie: '123456789', logradouro: 'RUA DAS INDÚSTRIAS, 100', municipio: 'CARUARU', uf: 'PE', cep: '55000000', ano_inicio: 2026, mes_inicio_fiscal: 1, mfa_obrigatorio: false }];
DB.membros = [['u1', 'admin', 'Renata Alves'], ['u2', 'financeiro', 'Ana Souza'], ['u3', 'diretor', 'Carlos Lima'], ['u4', 'compras', 'Beatriz Rocha'], ['u5', 'leitura', 'Diego Martins']]
  .map(([u, p, nome]) => ({ empresa_id: E, user_id: u, papel: p, nome, areas: null, created_at: '2026-01-05T10:00:00Z' }));
const PLANO = [
  ['1.01', 'RECEITAS OPERACIONAIS', 'E', 'C', 'receita_bruta', [['1.01.01', 'VENDAS DE PRODUTOS'], ['1.01.02', 'VENDAS DE SERVIÇOS']]],
  ['1.02', 'RECEITAS FINANCEIRAS', 'E', 'C', 'receitas_financeiras', [['1.02.01', 'RENDIMENTOS DE APLICAÇÃO']]],
  ['2.01', 'CUSTOS DIRETOS', 'S', 'D', 'custos_diretos', [['2.01.01', 'MATÉRIA-PRIMA (RESINA)'], ['2.01.02', 'EMBALAGENS E INSUMOS'], ['2.01.03', 'ENERGIA ELÉTRICA']]],
  ['2.02', 'PESSOAL', 'S', 'D', 'despesas_operacionais', [['2.02.01', 'SALÁRIOS'], ['2.02.02', 'ENCARGOS SOCIAIS']]],
  ['2.03', 'DESPESAS ADMINISTRATIVAS', 'S', 'D', 'despesas_operacionais', [['2.03.01', 'ALUGUEL'], ['2.03.02', 'SISTEMAS E INTERNET'], ['2.03.03', 'MANUTENÇÃO']]],
  ['2.04', 'DESPESAS FINANCEIRAS', 'S', 'D', 'despesas_financeiras', [['2.04.01', 'TARIFAS BANCÁRIAS'], ['2.04.02', 'JUROS E DESÁGIO']]],
  ['2.05', 'TRIBUTOS', 'S', 'D', 'tributos', [['2.05.01', 'ICMS'], ['2.05.02', 'PIS/COFINS']]],
  ['2.06', 'LOGÍSTICA', 'S', 'D', 'despesas_operacionais', [['2.06.01', 'FRETES DE TERCEIROS'], ['2.06.02', 'COMBUSTÍVEL']]],
  ['3.01', 'TRANSFERÊNCIAS', 'T', 'D', null, [['3.01.01', 'TRANSFERÊNCIA ENTRE CONTAS']]],
];
DB.plano_contas = [];
for (const [c, nome, tipo, nat, sec, filhos] of PLANO) {
  const pai = { id: id('pl'), empresa_id: E, codigo: c, nome, tipo, natureza: nat, nivel: 1, dre_secao: sec, ativo: true, pai_id: null, prioridade: tipo === 'S' ? (['2.02', '2.05'].includes(c) ? 'Obrigatório' : 'Negociável') : null };
  DB.plano_contas.push(pai);
  for (const [cf, nf] of filhos) DB.plano_contas.push({ id: id('pl'), empresa_id: E, codigo: cf, nome: nf, tipo, natureza: nat, nivel: 2, pai_id: pai.id, ativo: true });
}
const P = (c) => DB.plano_contas.find(p => p.codigo === c);
DB.grupos = [{ id: 'g1', empresa_id: E, nome: 'BANCOS' }, { id: 'g2', empresa_id: E, nome: 'CAIXA' }];
DB.contas = [['01', 'BANCO ALFA', 'g1', 85000], ['02', 'BANCO BETA', 'g1', 42000], ['03', 'COOPERATIVA GAMA', 'g1', 15000], ['04', 'CAIXA', 'g2', 1500]]
  .map(([c, nome, g, si]) => ({ id: id('ct'), empresa_id: E, codigo: c, tipo: g === 'g2' ? 'Caixa' : 'Conta Corrente', nome, grupo_id: g, disponibilidade: 'Conta com recursos disponíveis', instituicao: nome, agencia: '0001', numero: '12345-6', saldo_inicial_aberto: 0, saldo_inicial: si, ativo: true }));
DB.centros_custo = ['EXTRUSÃO', 'CORTE E SOLDA', 'ADMINISTRATIVO', 'COMERCIAL'].map(nome => ({ id: id('cc'), empresa_id: E, nome, ativo: true }));
const FAV = [['cliente', 'SUPERMERCADOS BOA COMPRA LTDA', '11444777000161'], ['cliente', 'DISTRIBUIDORA NORDESTE LTDA', '45723174000110'], ['cliente', 'ATACADO SERTÃO LTDA', '06990590000123'],
  ['cliente', 'FARMÁCIAS SAÚDE MAIS S.A.', '19131243000197'], ['fornecedor', 'RESINAS DO BRASIL S.A.', '33000167000101'], ['fornecedor', 'ENERGIA REGIONAL S.A.', '04895728000180'],
  ['fornecedor', 'EMBALAGENS PRIMAVERA LTDA', '61198164000160'], ['fornecedor', 'TRANSPORTES RÁPIDO LTDA', '27865757000102'], ['fornecedor', 'SISTEMAS NUVEM LTDA', '00623904000173'],
  ['fornecedor', 'IMÓVEIS CENTRO LTDA', '60701190000104'], ['fornecedor', 'JOSÉ CARLOS DA SILVA', '52998224725'], ['colaborador', 'FOLHA DE PAGAMENTO', null]];
DB.favorecidos = FAV.map(([tipo, nome, doc]) => ({ id: id('fv'), empresa_id: E, tipo: { cliente: 'CLIENTES', fornecedor: 'FORNECEDORES', colaborador: 'FUNCIONÁRIOS' }[tipo], nome, documento: doc, ativo: true, tipo_pessoa: doc && doc.length === 11 ? 'F' : 'J', municipio: 'RECIFE', uf: 'PE' }));
const F = (nome) => DB.favorecidos.find(f => f.nome.startsWith(nome));
// lançamentos de julho a dezembro: realizados até hoje, programados depois
DB.lancamentos = [];
const L = (data, plano, fav, valor, desc, extra = {}) => DB.lancamentos.push({ id: id('lc'), empresa_id: E, data, plano_id: P(plano).id, favorecido_id: fav ? F(fav).id : null,
  centro_custo_id: DB.centros_custo[plano.startsWith('2.03') ? 2 : 0].id, conta_id: (extra.conta || DB.contas[plano.startsWith('2.0') ? Math.floor(rnd() * 3) : 0]).id, valor, descricao: desc, status: data <= HOJE ? 'Pago' : 'Em aberto',
  prioridade: extra.prioridade ? 'Obrigatório' : null, origem: 'manual', documento: extra.doc || null, created_at: data + 'T09:00:00Z', ...extra.campos });
for (const m of ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']) {
  for (let k = 0; k < 8; k++) L(`${m}-${String(2 + k * 3).padStart(2, '0')}`, '1.01.01', pick(['SUPERMERCADOS', 'DISTRIBUIDORA', 'ATACADO', 'FARMÁCIAS']), Math.round(25000 + rnd() * 40000), `NF ${4100 + n} — duplicata`, { conta: pick(DB.contas.slice(0, 3)) });
  L(`${m}-05`, '2.01.01', 'RESINAS', Math.round(60000 + rnd() * 25000), 'COMPRA DE RESINA PEBD', { prioridade: 'alta' });
  L(`${m}-15`, '2.01.01', 'RESINAS', Math.round(30000 + rnd() * 15000), 'COMPRA DE RESINA PEAD');
  L(`${m}-10`, '2.01.03', 'ENERGIA', Math.round(21000 + rnd() * 4000), 'ENERGIA ELÉTRICA DA FÁBRICA', { prioridade: 'alta' });
  L(`${m}-12`, '2.01.02', 'EMBALAGENS', Math.round(6000 + rnd() * 3000), 'BOBINAS E CAIXAS');
  L(`${m}-05`, '2.02.01', 'FOLHA', 58000, 'FOLHA DE PAGAMENTO');
  L(`${m}-20`, '2.02.02', null, 19500, 'INSS E FGTS');
  L(`${m}-10`, '2.03.01', 'IMÓVEIS', 12000, 'ALUGUEL DO GALPÃO');
  L(`${m}-15`, '2.03.02', 'SISTEMAS', 1890, 'SISTEMAS E INTERNET');
  L(`${m}-20`, '2.05.01', null, Math.round(24000 + rnd() * 6000), 'ICMS DO MÊS');
  L(`${m}-25`, '2.05.02', null, Math.round(9000 + rnd() * 2000), 'PIS E COFINS');
  L(`${m}-28`, '2.04.01', null, 312.4, 'TARIFAS BANCÁRIAS');
  L(`${m}-18`, '2.06.01', 'TRANSPORTES', Math.round(9000 + rnd() * 5000), 'FRETE CARGA SALVADOR/BA');
  L(`${m}-22`, '2.06.01', 'JOSÉ CARLOS', 4500, 'FRETE AUTÔNOMO — RECIFE/PE');
}
// visão com os nomes (como a view v_lancamentos do banco)
const cl = (p) => DB.plano_contas.find(x => x.id === p.pai_id) || p;
Object.defineProperty(DB, 'v_lancamentos', { configurable: true, enumerable: true, get() {
  return DB.lancamentos.map(l => { const p = DB.plano_contas.find(x => x.id === l.plano_id), c = cl(p), f = DB.favorecidos.find(x => x.id === l.favorecido_id), ct = DB.contas.find(x => x.id === l.conta_id);
    return { ...l, ano: +l.data.slice(0, 4), mes: +l.data.slice(5, 7), valor_sinal: (p.natureza === 'C' ? 1 : -1) * l.valor, plano_codigo: p.codigo, plano_nome: p.nome, tipo: p.tipo,
      classe_id: c.id, classe_codigo: c.codigo, classe_nome: c.nome, favorecido_nome: f?.nome || null, centro_custo_nome: DB.centros_custo.find(x => x.id === l.centro_custo_id)?.nome,
      conta_nome: ct?.nome, grupo_id: ct?.grupo_id, disponibilidade: ct?.disponibilidade, grupo_nome: DB.grupos.find(g => g.id === ct?.grupo_id)?.nome, prioridade_efetiva: l.prioridade || c.prioridade || (p.tipo === 'S' ? 'Negociável' : null), prioridade_classe: c.prioridade }; });
} });
window.SEED = { E, HOJE, id, pick, rnd, dia, P, F };

// ---------- funções do banco (mesma conta das funções reais, sobre os dados acima) ----------
const filtrados = (a, de, ate) => DB.lancamentos.filter(l => l.data >= de && l.data <= ate && (a.p_status || ['Pago']).includes(l.status)
  && (!a.p_conta || l.conta_id === a.p_conta) && (!a.p_cc || l.centro_custo_id === a.p_cc) && (!a.p_favorecido || l.favorecido_id === a.p_favorecido)
  && (!a.p_grupo || DB.contas.find(c => c.id === l.conta_id)?.grupo_id === a.p_grupo)).map(l => { const p = DB.plano_contas.find(x => x.id === l.plano_id); return { ...l, classe_id: p.pai_id, valor_sinal: (p.natureza === 'C' ? 1 : -1) * l.valor, tipoP: p.tipo }; });
const agrupa = (xs, key) => { const m = new Map(); for (const x of xs) { const k = key(x); const o = m.get(k.id) || { ...k.row, total: 0, qtd: 0 }; o.total += x.valor_sinal; o.qtd++; m.set(k.id, o); } return [...m.values()].map(o => ({ ...o, total: Math.round(o.total * 100) / 100 })); };
const saldoIni = (a) => DB.contas.filter(c => (!a.p_conta || c.id === a.p_conta) && (!a.p_grupo || c.grupo_id === a.p_grupo)).reduce((s, c) => s + c.saldo_inicial, 0);
Object.assign(window.RPC = window.RPC || {}, {
  mfa_exigido: false, aceitar_convites: 0, pode_criar_empresa: false, chat_visto: true, chat_marcar_entregue: null,
  resumo_mensal: (a) => agrupa(filtrados(a, `${a.p_ano}-01-01`, `${a.p_ano}-12-31`), l => ({ id: l.plano_id + '|' + +l.data.slice(5, 7), row: { plano_id: l.plano_id, classe_id: l.classe_id, mes: +l.data.slice(5, 7) } })),
  resumo_diario: (a) => { const m = String(a.p_mes).padStart(2, '0'); return agrupa(filtrados(a, `${a.p_ano}-${m}-01`, `${a.p_ano}-${m}-31`), l => ({ id: l.data + '|' + l.classe_id, row: { dia: l.data, classe_id: l.classe_id } })); },
  saldo_em: (a) => Math.round((saldoIni(a) + filtrados(a, '1900-01-01', dia(a.p_data, -1)).reduce((s, l) => s + l.valor_sinal, 0)) * 100) / 100,
  saldos_contas: (a) => DB.contas.map(c => { const ls = DB.lancamentos.filter(l => l.conta_id === c.id), sinal = (l) => DB.plano_contas.find(x => x.id === l.plano_id).natureza === 'C' ? 1 : -1;
    const ate = a.p_ate || HOJE;
    return { conta_id: c.id, nome: c.nome, grupo: DB.grupos.find(g => g.id === c.grupo_id)?.nome, disponibilidade: c.disponibilidade,
      saldo_pago: Math.round((c.saldo_inicial + ls.filter(l => l.status === 'Pago' && l.data <= ate).reduce((s, l) => s + sinal(l) * l.valor, 0)) * 100) / 100,
      a_receber: ls.filter(l => l.status === 'Em aberto' && sinal(l) > 0).reduce((s, l) => s + l.valor, 0), a_pagar: ls.filter(l => l.status === 'Em aberto' && sinal(l) < 0).reduce((s, l) => s + l.valor, 0) }; }),
  orcamento_movimento: (a) => agrupa(filtrados({ p_status: ['Pago', 'Em aberto'] }, `${a.p_ano}-01-01`, `${a.p_ano}-12-31`).map(l => ({ ...l, valor_sinal: l.valor })), l => ({ id: [l.plano_id, l.centro_custo_id, l.data.slice(5, 7), l.status].join('|'), row: { plano_id: l.plano_id, centro_custo_id: l.centro_custo_id, mes: +l.data.slice(5, 7), status: l.status } })),
  listar_membros: () => DB.membros.map(m => ({ user_id: m.user_id, email: m.nome.toLowerCase().split(' ')[0] + '@exemplo.com.br', papel: m.papel, created_at: m.created_at, nome: m.nome })),
  compras_cadastros: () => ({ fornecedores: DB.favorecidos.filter(f => f.tipo === 'FORNECEDORES').map(f => ({ id: f.id, nome: f.nome, documento: f.documento, tipo: f.tipo })),
    centros: DB.centros_custo.map(c => ({ id: c.id, nome: c.nome })), planos: DB.plano_contas.filter(p => p.nivel === 2 && p.tipo === 'S').map(p => ({ id: p.id, codigo: p.codigo, nome: p.nome })),
    parametros: { alcada_valor: 5000, previsao_automatica: true }, pode_aprovar: true }),
  comercial_clientes: () => DB.favorecidos.filter(f => f.tipo === 'CLIENTES').map(f => ({ id: f.id, nome: f.nome, nome_fantasia: null, documento: f.documento, segmento: 'VAREJO', representante_id: 'rp1', representante: 'MARCOS VENDAS', limite_credito: 80000, prazo_padrao: '28/42', email: null, telefone: null, ativo: true })),
  comercial_notas: () => DB.lancamentos.filter(l => DB.plano_contas.find(p => p.id === l.plano_id).codigo === '1.01.01' && l.data <= HOJE).map((l, i) => { const f = DB.favorecidos.find(x => x.id === l.favorecido_id);
    return { nota_id: l.id, numero: 4100 + i, emissao: dia(l.data, -28), favorecido_id: f.id, dest_doc: f.documento, dest_nome: f.nome, dest_uf: 'PE', valor: l.valor, representante_id: 'rp1' }; }),
  comercial_itens: () => [],
});

// ---------- módulos ----------
const CC = (i) => DB.centros_custo[i].id, FV = (nome) => F(nome).id, PL = (c) => P(c).id;
// Pagamentos Antecipados
DB.paraquedas = [
  [21, 'aguardando', 'urgente', 'MANUTENÇÕES ALFA LTDA', '07526557000100', 6800, '2026-10-30', 'Troca do redutor da extrusora 2 — peças', true],
  [20, 'aprovado', 'normal', 'EMBALAGENS PRIMAVERA LTDA', '61198164000160', 3250.5, '2026-10-31', 'Lote de tubetes (pedido 118)', true],
  [19, 'pago', 'normal', 'GRÁFICA CENTRAL LTDA', '43202373000107', 1980, '2026-10-24', 'Clichês para impressão', true],
  [18, 'nota_recebida', 'normal', 'FERRAGENS DO NORTE LTDA', '06947284000104', 845.9, '2026-10-20', 'Rolamentos e correias', true],
  [17, 'rejeitado', 'normal', 'EVENTOS PRIME LTDA', '13347016000117', 5200, '2026-10-18', 'Coffee break da convenção', false],
].map(([numero, status, prioridade, razao, cnpj, valor, data, desc, nota]) => ({ id: id('pa'), empresa_id: E, numero, solicitante: 'Beatriz Rocha', razao_social: razao, cnpj, pix_tipo: 'cnpj', pix_chave: cnpj,
  valor, data_pagamento: data, descricao: desc, tera_nota: nota, previsao_nota: nota ? dia(data, 10) : null, prioridade, plano_id: PL('2.03.03'), centro_custo_id: CC(0), conta_id: DB.contas[0].id, status,
  motivo: status === 'rejeitado' ? 'Fora do orçamento do mês' : null, criado_em: dia(data, -2) + 'T10:00:00Z', atualizado_em: dia(data, -1) + 'T10:00:00Z' }));
DB.paraquedas_pagamentos = []; DB.paraquedas_anexos = [];
// Logística: frota, cargas, transportadores, fretes
DB.log_veiculos = [['TRK-01', 'ABC1D23', 'truck', 12000], ['CAR-01', 'XYZ9A87', 'carreta', 27000], ['VUC-01', 'QWE4R56', 'vuc', 3500]]
  .map(([codigo, placa, tipo, kg]) => ({ id: id('ve'), empresa_id: E, codigo, placa, tipo, carga_kg: kg, comp_m: 7, larg_m: 2.4, alt_m: 2.6, ocupacao_max_pct: 95, max_entregas: 8, consumo_km_l: 3, custo_km: 4.2, motorista: 'PAULO SANTOS', situacao: 'disponivel' }));
DB.log_cargas = [[31, '2026-10-30', 0, 'planejada', 8200], [30, '2026-10-29', 1, 'em_rota', 24500], [29, '2026-10-28', 2, 'concluida', 3100]]
  .map(([numero, data, v, status, peso]) => ({ id: id('cg'), empresa_id: E, numero, data, veiculo_id: DB.log_veiculos[v].id, motorista: 'PAULO SANTOS', status, peso_kg: peso, volume_m3: peso / 300, km_previsto: 420, frete_previsto: 1800 }));
DB.log_transportadores = [
  { id: 'tr1', empresa_id: E, nome: 'JOSÉ CARLOS DA SILVA', documento: '52998224725', tipo: 'tac', rntrc: '12345678', rntrc_validade: '2027-05-30', veiculos: [{ placa: 'JKL2M34', eixos: 5, tipo: 'carreta', tara: 8000, uf: 'PE', tp_rod: '03', tp_car: '02' }], conta_pix: '52998224725', conta_vinculo: 'proprio', contrato_validade: '2027-01-31', ativo: true },
  { id: 'tr2', empresa_id: E, nome: 'TRANSPORTES RÁPIDO LTDA', documento: '27865757000102', tipo: 'etc', rntrc: '87654321', veiculos: [], ativo: true },
  { id: 'tr3', empresa_id: E, nome: 'MARIA LÚCIA FRETES ME', documento: '28270541000185', tipo: 'tac_eq', rntrc: '11223344', veiculos: [], conta_pix: null, conta_vinculo: null, ativo: true },
];
DB.log_fretes = [
  [41, '2026-10-27', 'tr1', 4500, 4380, 'Caruaru/PE', 'Salvador/BA', 820, 'iplamm', '123456789012', 'iplamm'],
  [40, '2026-10-22', 'tr2', 6900, null, 'Caruaru/PE', 'Fortaleza/CE', 690, 'transportadora', '', 'transportadora'],
  [39, '2026-10-15', 'tr3', 3100, 3350, 'Caruaru/PE', 'Natal/RN', 410, 'iplamm', '', 'iplamm'],
].map(([numero, data, t, valor, piso, origem, destino, km, ciot_por, ciot, em]) => ({ id: id('fr'), empresa_id: E, numero, data, transportador_id: t, valor, piso, origem, destino, km, eixos: 5, lotacao: true, tabela: 'A', tipo_carga: 'geral',
  ciot_por, ciot: ciot || null, mdfe_emissor: em, mdfe: {}, pedagio_nao_ha: false, pedagio_valor: numero === 41 ? 312 : null, notas: '4521, 4522', status: 'aberto', placa: 'JKL2M34', motorista: 'JOSÉ CARLOS DA SILVA' }));
DB.log_frete_anexos = [{ id: id('fa'), empresa_id: E, transportador_id: 'tr1', tipo: 'contrato', nome: 'contrato_jose_carlos.pdf', enviado_em: '2026-02-01T10:00:00Z' }];
DB.log_piso_coef = [2, 3, 4, 5, 6, 7, 9].map((e, i) => ({ id: id('pc'), empresa_id: E, tabela: 'A', tipo_carga: 'geral', eixos: e, ccd: [4.07, 5.22, 5.92, 6.83, 7.53, 8.27, 9.41][i], cc: [452, 542, 589, 658, 672, 832, 903][i], vigencia: '2026-05-24', fonte: 'Tabela A — exemplo' }));
DB.log_frete_dispensas = []; DB.log_parametros = [{ id: 'lp1', empresa_id: E, mdfe_padrao: { prod: { tp_carga: '05', nome: 'EMBALAGENS PLÁSTICAS', ncm: '39232190' }, carregamento: [{ cmun: '2604106', xmun: 'CARUARU', uf: 'PE' }], ciot_resp: '11222333000181' } }];
// RH
DB.rh_colaboradores = [['0012', 'ANA PAULA FERREIRA', 'OPERADORA DE EXTRUSORA', 'Extrusão', 0, 2350, '2023-03-01'], ['0015', 'BRUNO COSTA LIMA', 'AUXILIAR DE PRODUÇÃO', 'Corte e solda', 1, 1900, '2024-06-10'],
  ['0021', 'CÍNTIA RAMOS', 'ANALISTA FINANCEIRA', 'Administrativo', 2, 4200, '2022-01-17'], ['0027', 'DANIEL SOUZA', 'VENDEDOR', 'Comercial', 3, 3100, '2025-02-03'], ['0030', 'ELAINE MOURA', 'OPERADORA DE CORTE', 'Corte e solda', 1, 2050, '2025-08-11']]
  .map(([matricula, nome, cargo, setor, c, salario, admissao]) => ({ id: id('rh'), empresa_id: E, matricula, nome, cpf: null, cargo, setor, centro_custo_id: CC(c), vinculo: 'clt', situacao: 'ativo', admissao, salario }));
DB.rh_folhas = []; DB.rh_folha_itens = []; DB.rh_folha_eventos = []; DB.rh_salarios = []; DB.rh_parametros = [];
// Compras
DB.compras_requisicoes = [[52, 'Ana Paula Ferreira', 0, 'Rolamentos para a extrusora 1', 'urgente', 'pendente'], [51, 'Cíntia Ramos', 2, 'Papel A4 e toner', 'normal', 'aprovada'], [50, 'Daniel Souza', 3, 'Amostras para cliente', 'normal', 'atendida']]
  .map(([numero, solicitante, c, necessidade, prioridade, status]) => ({ id: id('rq'), empresa_id: E, numero, solicitante, centro_custo_id: CC(c), necessidade, prioridade, status, criado_em: '2026-10-2' + (numero - 46) + 'T10:00:00Z' }));
DB.compras_requisicao_itens = DB.compras_requisicoes.map(r => ({ id: id('ri'), empresa_id: E, requisicao_id: r.id, descricao: r.necessidade, unidade: 'UN', quantidade: 4 }));
DB.compras_pedidos = [[118, 'EMBALAGENS PRIMAVERA', 'aprovado', 3250.5, '2026-11-05'], [117, 'RESINAS DO BRASIL', 'enviado', 84200, '2026-11-03'], [116, 'RESINAS DO BRASIL', 'recebido', 61900, '2026-10-20'], [115, 'SISTEMAS NUVEM', 'aguardando', 7800, '2026-11-10']]
  .map(([numero, fav, status, total, entrega]) => ({ id: id('pd'), empresa_id: E, numero, favorecido_id: FV(fav), data_pedido: dia(entrega, -12), entrega_prevista: entrega, condicao_pagamento: '28/56', parcelas_dias: [28, 56], plano_id: PL(fav.startsWith('RES') ? '2.01.01' : '2.01.02'), centro_custo_id: CC(0), frete: 0, desconto: 0, total, status, criado_em: dia(entrega, -12) + 'T10:00:00Z' }));
DB.compras_pedido_itens = DB.compras_pedidos.map(p => ({ id: id('pi'), empresa_id: E, pedido_id: p.id, descricao: p.total > 50000 ? 'RESINA PEBD LINEAR' : 'TUBETE 3 POLEGADAS', unidade: p.total > 50000 ? 'KG' : 'UN', quantidade: p.total > 50000 ? 10000 : 500, valor_unitario: p.total > 50000 ? p.total / 10000 : p.total / 500, qtd_recebida: p.status === 'recebido' ? (p.total > 50000 ? 10000 : 500) : 0 }));
DB.compras_cotacoes = []; DB.compras_cotacao_itens = []; DB.compras_recebimentos = []; DB.compras_parametros = [];
// Produtos e produção
DB.produtos = [['PA-100', 'SACO PEBD 40X60 0,10', 'produto_acabado', 'KG'], ['PA-210', 'BOBINA PEAD 30CM 0,05', 'produto_acabado', 'KG'], ['MP-001', 'RESINA PEBD LINEAR', 'materia_prima', 'KG'], ['MP-002', 'MASTERBATCH BRANCO', 'materia_prima', 'KG']]
  .map(([codigo, descricao, tipo, unidade]) => ({ id: id('pr'), empresa_id: E, codigo, descricao, tipo, unidade, ncm: '39232190', ativo: true, origem: 'manual', estoque_minimo: 500 }));
DB.prod_setores = ['Extrusão', 'Impressão', 'Corte e solda'].map((nome, i) => ({ id: id('ps'), empresa_id: E, nome, ordem: i + 1, horas_dia: 22, ativo: true }));
DB.prod_maquinas = [['EXT-01', 'EXTRUSORA 1', 0, 180], ['EXT-02', 'EXTRUSORA 2', 0, 220], ['IMP-01', 'IMPRESSORA FLEXO', 1, 300], ['CS-01', 'CORTE E SOLDA 1', 2, 120]]
  .map(([codigo, nome, s, cap]) => ({ id: id('pm'), empresa_id: E, setor_id: DB.prod_setores[s].id, codigo, nome, capacidade_kg_h: cap, ativo: true }));
DB.prod_ordens = [[1204, 0, 4800, 'SUPERMERCADOS', 'em_producao', '2026-11-04', 2], [1205, 1, 2500, 'DISTRIBUIDORA', 'liberada', '2026-11-06', 3], [1206, 0, 3200, 'ATACADO', 'planejada', '2026-11-10', 3], [1203, 1, 1800, 'FARMÁCIAS', 'concluida', '2026-10-28', 3]]
  .map(([numero, pr, qtd, cli, status, entrega, prio]) => ({ id: id('op'), empresa_id: E, numero, origem: 'plataforma', produto_id: DB.produtos[pr].id, codigo_produto: DB.produtos[pr].codigo, descricao: DB.produtos[pr].descricao, quantidade: qtd, unidade: 'KG', favorecido_id: FV(cli), cliente: F(cli).nome, emissao: dia(entrega, -10), entrega, prioridade: prio, status, criado_em: dia(entrega, -10) + 'T08:00:00Z' }));
DB.prod_ordem_etapas = DB.prod_ordens.flatMap(o => DB.prod_setores.map((s, i) => ({ id: id('pe'), empresa_id: E, ordem_id: o.id, setor_id: s.id, maquina_id: DB.prod_maquinas.find(m => m.setor_id === s.id)?.id, seq: i + 1, status: o.status === 'concluida' ? 'concluida' : i === 0 && o.status === 'em_producao' ? 'em_andamento' : 'aguardando', qtd_prevista: o.quantidade,
  qtd_boa: o.status === 'concluida' ? o.quantidade : i === 0 && o.status === 'em_producao' ? Math.round(o.quantidade * 0.45) : 0, refugo: 0, inicio_previsto: dia(o.entrega, -6 + i * 2), horas_previstas: 14 })));
DB.prod_apontamentos = []; DB.prod_operadores = [{ id: 'po1', empresa_id: E, nome: 'ANA PAULA FERREIRA', ativo: true }]; DB.prod_motivos = []; DB.prod_ferramentas = []; DB.prod_roteiros = [];
// Notas fiscais (cabeçalhos; sem XML)
DB.nfe_notas = DB.lancamentos.filter(l => P('1.01.01').id === l.plano_id && l.data <= HOJE).slice(-14).map((l, i) => { const f = DB.favorecidos.find(x => x.id === l.favorecido_id);
  return { id: id('nf'), empresa_id: E, chave: null, modelo: 55, serie: 1, numero: 4500 + i, emissao: dia(l.data, -28), tipo: 'saida', emissao_propria: true, finalidade: 1, natureza: 'VENDA DE PRODUÇÃO', cfops: ['5101'],
    emit_doc: '11222333000181', emit_nome: 'PLÁSTICOS EXEMPLO INDÚSTRIA LTDA', dest_doc: f.documento, dest_nome: f.nome, dest_uf: 'PE', favorecido_id: f.id, v_prod: l.valor, v_nf: l.valor, v_bc_icms: l.valor, v_icms: Math.round(l.valor * 0.18 * 100) / 100,
    v_pis: Math.round(l.valor * 0.0165 * 100) / 100, v_cofins: Math.round(l.valor * 0.076 * 100) / 100, v_ipi: 0, situacao: 'autorizada', importado_em: l.data + 'T08:00:00Z' }; });
DB.nfe_itens = []; DB.nfe_parcelas = [];
// Conciliação: extrato do Banco Alfa
const imp = { id: 'ei1', empresa_id: E, conta_id: DB.contas[0].id, arquivo: 'extrato_alfa_outubro.ofx', banco: '999', dt_inicio: '2026-10-01', dt_fim: '2026-10-28', saldo_final: 0, saldo_data: '2026-10-28', qtd: 0, novos: 0, created_at: '2026-10-29T08:00:00Z' };
DB.extrato_importacoes = [imp];
DB.extrato_itens = DB.lancamentos.filter(l => l.conta_id === DB.contas[0].id && l.data >= '2026-09-01' && l.data <= HOJE).map((l, i) => { const nat = DB.plano_contas.find(p => p.id === l.plano_id).natureza;
  return { id: id('ex'), empresa_id: E, conta_id: l.conta_id, importacao_id: imp.id, data: l.data, valor: (nat === 'C' ? 1 : -1) * l.valor, tipo: nat === 'C' ? 'CREDIT' : 'DEBIT', fitid: 'F' + i, descricao: l.descricao.toUpperCase().slice(0, 30), status: i % 3 ? 'conciliado' : 'pendente', created_at: imp.created_at }; });
DB.conciliacoes = [];
// Conciliação sugerida (SQL 095): parâmetros e situação dos extratos por conta (FICTÍCIOS)
DB.conc_config = [{ empresa_id: E, dias_exato: 3, dias_baixa: 7, conf_alta: 85, conf_media: 60, pesos: {}, alerta_dias: 5, contas_sem_alerta: [DB.contas[3].id] }];
const DR = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
window.RPC.conc_extratos_situacao = () => [
  { conta_id: DB.contas[0].id, ultimo_fim: DR(-1), ultima_importacao: DR(0) + 'T08:10:00Z', formato: 'cnab240', importacoes: 14, pendentes: DB.extrato_itens.filter(i => i.status === 'pendente').length, pendentes_valor: 18420.55 },
  { conta_id: DB.contas[1].id, ultimo_fim: DR(-9), ultima_importacao: DR(-8) + 'T09:00:00Z', formato: 'ofx', importacoes: 9, pendentes: 4, pendentes_valor: -2310.4 },
  { conta_id: DB.contas[2].id, ultimo_fim: null, ultima_importacao: null, formato: null, importacoes: 0, pendentes: 0, pendentes_valor: 0 },
  { conta_id: DB.contas[3].id, ultimo_fim: null, ultima_importacao: null, formato: null, importacoes: 0, pendentes: 0, pendentes_valor: 0 },
];
// Comercial
DB.comercial_vendedores = [{ id: 'rp1', empresa_id: E, nome: 'MARCOS VENDAS', email: 'marcos@exemplo.com.br', ativo: true, comissao_pct: 2 }];
DB.comercial_oportunidades = [['SUPERMERCADOS', 'Sacolas personalizadas — Natal', 'proposta', 48000, 60], ['ATACADO', 'Bobinas picotadas', 'qualificado', 22000, 40], ['DISTRIBUIDORA', 'Contrato anual de sacos de lixo', 'contato', 120000, 20], ['FARMÁCIAS', 'Sacolas farmácia', 'ganha', 18000, 100]]
  .map(([c, titulo, etapa, valor, prob], i) => ({ id: id('opp'), empresa_id: E, numero: 80 + i, favorecido_id: FV(c), vendedor_id: 'rp1', titulo, etapa, valor_estimado: valor, probabilidade: prob, previsao_fechamento: dia(HOJE, 15 + i * 7), criado_em: '2026-10-01T10:00:00Z', atualizado_em: '2026-10-25T10:00:00Z' }));
DB.comercial_metas = [];
// Créditos e FIDC
DB.creditos = [{ id: id('cr'), empresa_id: E, favorecido_id: FV('ATACADO'), natureza: 'cliente', tipo: 'adiantamento', data: '2026-10-08', valor: 15000, descricao: 'Adiantamento do pedido 7781', cancelado: false, criado_em: '2026-10-08T10:00:00Z' },
  { id: id('cr'), empresa_id: E, favorecido_id: FV('RESINAS'), natureza: 'fornecedor', tipo: 'devolucao', data: '2026-10-14', valor: 3420, descricao: 'Devolução de resina fora de especificação', cancelado: false, criado_em: '2026-10-14T10:00:00Z' }];
DB.creditos_usos = [];
DB.fidc_fundos = [{ id: 'fd1', empresa_id: E, nome: 'FUNDO EXEMPLO FIDC', ativo: true, taxa_am: 2.4, tarifa_operacao: 20, tarifa_titulo: 4.5, custo_assinatura: 70, metodo_desagio: 'fator', dias_compensacao: 3, limite_credito: 600000 },
  { id: 'fd2', empresa_id: E, nome: 'FUNDO ALFA', ativo: true, taxa_am: 2.1, tarifa_operacao: 35, tarifa_titulo: 5, custo_assinatura: 0, metodo_desagio: 'fator', dias_compensacao: 1, limite_credito: 250000, prazo_max: 75 },
  { id: 'fd3', empresa_id: E, nome: 'FUNDO BETA', ativo: true, taxa_am: 2.25, tarifa_operacao: 15, tarifa_titulo: 3.5, custo_assinatura: 0, metodo_desagio: 'simples', dias_compensacao: 2, prazo_max: 120 }];
DB.fidc_propostas = [[12, 'Pendente', 9, 186400, 34, 2.4], [11, 'Aprovada', 7, 142300, 31, 2.4]].map(([numero, status, qtd, face, prazo, taxa]) => ({ id: id('fp'), empresa_id: E, numero, fundo_id: 'fd1', data_operacao: '2026-10-2' + (numero - 4), status, qtd_titulos: qtd, valor_face: face, prazo_medio: prazo, prazo_cobrado: prazo + 3,
  taxa_am: taxa, desagio: Math.round(face * taxa / 100 * (prazo + 3) / 30), ad_valorem: 0, tarifas: 180, iof: Math.round(face * 0.0041 * 100) / 100, liquido: Math.round(face * 0.965), criado_em: '2026-10-20T10:00:00Z' }));
// Auditoria
DB.auditoria = [['Ana Souza', 'lancamentos', 'alterou', 'Marcou como pago: ENERGIA ELÉTRICA DA FÁBRICA'], ['Renata Alves', 'contas', 'alterou', 'Saldo inicial do BANCO BETA'], ['Beatriz Rocha', 'paraquedas', 'incluiu', 'PA nº 21']]
  .map(([nome, tabela, acao, desc], i) => ({ id: id('au'), empresa_id: E, user_id: 'u' + (i + 1), user_email: nome.split(' ')[0].toLowerCase() + '@exemplo.com.br', tabela, registro_id: null, acao, campos: ['status'], antes: {}, depois: { descricao: desc }, criado_em: `2026-10-2${8 - i}T1${i}:15:00Z` }));
// Identidade e crachás
DB.empresa_identidade = [{ empresa_id: E, nome_exibicao: 'PLÁSTICOS EXEMPLO', razao_documentos: 'PLÁSTICOS EXEMPLO INDÚSTRIA LTDA.', cor_primaria: '#0A1A33', cor_secundaria: '#0A1A33', cor_destaque: '#19A7CE',
  telefone: '(81) 3333-4444', site: 'www.exemplo.com.br', unidades: [{ nome: 'Matriz', cnpj: '11.222.333/0001-81', endereco: 'Rua das Indústrias, 100', municipio: 'CARUARU', uf: 'PE', cep: '55000-000' }], cracha_validade_meses: 24 }];
DB.crachas = DB.rh_colaboradores.slice(0, 3).map((c, i) => ({ id: id('ck'), empresa_id: E, tipo: 'colaborador', colaborador_id: c.id, nome: c.nome, cargo: c.cargo, setor: c.setor, matricula: c.matricula,
  codigo: 'a1b2c3d4e5f6a7b8c9d0e1f' + i, via: 1, emitido_em: '2026-10-30', validade: '2028-10-30', status: 'ativo' }));
DB.rh_colaboradores.slice(0, 2).forEach(c => { c.autorizacao_imagem = '2026-10-30'; });
// contratos (SQL 068)
const CT = (numero, tipo, objeto, fav, valor, per, inicio, fim, extra = {}) => ({ id: id('ct'), empresa_id: E, numero, tipo, natureza: 'pagar', objeto, parte_tipo: 'favorecido', favorecido_id: F(fav).id,
  parte_nome: F(fav).nome, parte_documento: F(fav).documento, valor, periodicidade: per, dia_vencimento: 10, inicio, fim, renovacao_automatica: false, aviso_previo_dias: 30, indice: 'IPCA',
  data_base: null, plano_id: P('2.03.01').id, status: 'vigente', responsavel: 'Renata Alves', ...extra });
DB.contratos = [
  CT(1, 'locacao_imovel', 'Locação do galpão de expedição', 'IMÓVEIS CENTRO', 18500, 'mensal', '2024-12-01', '2026-11-30', { aviso_previo_dias: 30, data_base: '2026-12-01', indice: 'IGP-M' }),
  CT(2, 'servico', 'Licença e suporte do sistema de gestão', 'SISTEMAS NUVEM', 3200, 'mensal', '2025-11-05', '2027-11-04', { data_base: '2026-11-05', plano_id: P('2.03.02').id }),
  CT(3, 'locacao_veiculo_motorista', 'Locação de caminhão baú com motorista para rotas do interior', 'TRANSPORTES RÁPIDO', 14800, 'mensal', '2026-03-01', '2027-02-28', { data_base: '2027-03-01', plano_id: P('2.06.01').id,
    modelo: 'locacao_veiculo_motorista', dados: { veiculo: { marca_modelo: 'VW Delivery 11.180', placa: 'ABC1D23', ano: '2022', cor: 'branca', renavam: '01234567890' }, rota: 'Caruaru, Agreste e Sertão de Pernambuco', combustivel: 'da CONTRATADA', foro: 'Caruaru/PE' } }),
  CT(4, 'transporte_tac', 'Transporte de cargas por autônomo — rota Caruaru/Recife', 'JOSÉ CARLOS', 0, 'sem_valor', '2026-06-01', null, { natureza: 'sem_valor', indice: 'nenhum', aviso_previo_dias: 15 }),
  CT(5, 'fornecimento', 'Fornecimento de energia no mercado livre', 'ENERGIA REGIONAL', 46000, 'mensal', '2025-01-01', '2029-12-31', { renovacao_automatica: true, data_base: '2027-01-01', plano_id: P('2.01.03').id, aviso_previo_dias: 180 }),
];
DB.contrato_arquivos = DB.contratos.filter(c => c.numero !== 3).map(c => ({ id: id('ca'), empresa_id: E, contrato_id: c.id, tipo: 'assinado', nome: `contrato-${c.numero}-assinado.pdf`, path: `x/${c.numero}.pdf`, assinatura_digital: true, enviado_em: '2026-10-20T10:00:00Z' }));
DB.contrato_reajustes = [{ id: id('cr'), empresa_id: E, contrato_id: DB.contratos[1].id, data_base: '2026-11-05', indice: 'IPCA', percentual: 4.6812, valor_anterior: 3200, valor_novo: 3349.80,
  fonte: 'Banco Central, série 433 (IPCA), 10/2025 a 09/2026', status: 'proposto', proposto_em: '2026-10-29T15:00:00Z' }];
for (const c of DB.contratos.filter(x => x.natureza === 'pagar')) for (const m of ['2026-11', '2026-12', '2027-01'])
  DB.lancamentos.push({ id: id('lc'), empresa_id: E, data: `${m}-10`, plano_id: c.plano_id, favorecido_id: c.favorecido_id, valor: c.valor, status: 'Em aberto', descricao: `Contrato nº ${c.numero} — ${c.parte_nome}`, documento: 'CT ' + c.numero, origem: 'contrato', contrato_id: c.id });
// gestão da frota (SQL 070)
Object.assign(DB.log_veiculos[0], { marca_modelo: 'VW Delivery 11.180', ano_fab: 2021, ano_mod: 2022, cor: 'BRANCA', renavam: '01234567890', propriedade: 'proprio', km_atual: 118900, km_atual_em: '2026-10-28' });
Object.assign(DB.log_veiculos[1], { marca_modelo: 'Volvo FH 540', ano_fab: 2019, ano_mod: 2019, cor: 'BRANCA', propriedade: 'locado', contrato_id: DB.contratos[2].id, km_atual: 402300, km_atual_em: '2026-10-27' });
Object.assign(DB.log_veiculos[2], { marca_modelo: 'Mercedes Accelo 815', ano_fab: 2023, ano_mod: 2023, cor: 'BRANCA', propriedade: 'proprio', km_atual: 46100, km_atual_em: '2026-10-29' });
const [V1, V2, V3] = DB.log_veiculos;
DB.frota_motoristas = [
  { id: id('mo'), empresa_id: E, nome: 'PAULO SANTOS', cpf: '39053344705', vinculo: 'empregado', cnh_numero: '01234567890', cnh_categoria: 'E', cnh_validade: '2026-11-20', cnh_ear: true, toxicologico_data: '2024-06-10', toxicologico_validade: '2026-12-10', termo_assinado_em: '2026-02-01', ativo: true },
  { id: id('mo'), empresa_id: E, nome: 'RICARDO ALMEIDA', cpf: '11144477735', vinculo: 'empregado', cnh_numero: '09876543210', cnh_categoria: 'D', cnh_validade: '2029-03-15', cnh_ear: true, toxicologico_data: '2025-05-02', toxicologico_validade: '2027-11-02', ativo: true },
  { id: id('mo'), empresa_id: E, nome: 'JOSÉ CARLOS DA SILVA', cpf: '52998224725', vinculo: 'agregado', cnh_numero: '05544332211', cnh_categoria: 'E', cnh_validade: '2028-08-01', cnh_ear: true, toxicologico_validade: '2027-04-01', mopp_validade: '2027-09-30', ativo: true },
];
const [M1, M2] = DB.frota_motoristas;
DB.frota_documentos = [
  { id: id('fd'), empresa_id: E, veiculo_id: V1.id, tipo: 'crlv', numero: '2026', validade: '2027-09-30' }, { id: id('fd'), empresa_id: E, veiculo_id: V1.id, tipo: 'seguro', numero: 'AP-55120', emissor: 'SEGURADORA EXEMPLO', validade: '2026-12-05', valor: 7400 },
  { id: id('fd'), empresa_id: E, veiculo_id: V1.id, tipo: 'tacografo', validade: '2027-03-12' }, { id: id('fd'), empresa_id: E, veiculo_id: V3.id, tipo: 'crlv', validade: '2026-11-10' },
  { id: id('fd'), empresa_id: E, veiculo_id: V3.id, tipo: 'seguro', emissor: 'SEGURADORA EXEMPLO', validade: '2027-05-01', valor: 4300 }, { id: id('fd'), empresa_id: E, veiculo_id: V2.id, tipo: 'crlv', validade: '2027-08-31' },
];
DB.frota_planos = [
  { id: id('fp'), empresa_id: E, veiculo_id: V1.id, descricao: 'Troca de óleo e filtros', a_cada_km: 20000, a_cada_meses: 6, ultimo_km: 100100, ultima_data: '2026-05-20', ativo: true },
  { id: id('fp'), empresa_id: E, veiculo_id: V1.id, descricao: 'Revisão de freios', a_cada_km: 40000, ultimo_km: 90000, ultima_data: '2026-01-10', ativo: true },
  { id: id('fp'), empresa_id: E, veiculo_id: V3.id, descricao: 'Troca de óleo e filtros', a_cada_km: 15000, a_cada_meses: 6, ultimo_km: 40200, ultima_data: '2026-08-02', ativo: true },
];
DB.frota_manutencoes = [
  { id: id('fm'), empresa_id: E, veiculo_id: V1.id, data: '2026-10-08', km: 116500, tipo: 'pneus', oficina: 'PNEUS DO AGRESTE', descricao: 'Dois pneus dianteiros 275/80 R22.5 e alinhamento', valor: 4380, lancamento_id: 'x' },
  { id: id('fm'), empresa_id: E, veiculo_id: V3.id, data: '2026-10-21', km: 45800, tipo: 'corretiva', oficina: 'OFICINA DIESEL CENTRO', descricao: 'Troca do alternador', valor: 1650 },
];
DB.frota_abastecimentos = [];
{ let km1 = 112000, km3 = 42600; const d0 = new Date('2026-09-25T12:00:00Z');
  for (let i = 0; i < 12; i++) { const d = new Date(d0); d.setUTCDate(d.getUTCDate() + i * 3); const ds = d.toISOString().slice(0, 10);
    const l1 = 180 + (i % 3) * 15, k1 = Math.round(l1 * (i === 10 ? 2.4 : 3.6)); km1 += k1;
    DB.frota_abastecimentos.push({ id: id('fa'), empresa_id: E, veiculo_id: V1.id, motorista_id: M1.id, data: ds, km: km1, litros: l1, valor: +(l1 * 6.19).toFixed(2), combustivel: 'diesel_s10', tanque_cheio: true, posto: 'POSTO BR-232' });
    if (i % 2 === 0) { const l3 = 70, k3 = Math.round(l3 * 6.8); km3 += k3; DB.frota_abastecimentos.push({ id: id('fa'), empresa_id: E, veiculo_id: V3.id, motorista_id: M2.id, data: ds, km: km3, litros: l3, valor: +(l3 * 6.19).toFixed(2), combustivel: 'diesel_s10', tanque_cheio: true, posto: 'POSTO CENTRAL' }); } } }
DB.frota_multas = [
  { id: id('fu'), empresa_id: E, veiculo_id: V1.id, motorista_id: M1.id, auto_numero: 'S123456789', orgao: 'PRF', data_infracao: '2026-10-12', local: 'BR-232 km 120', infracao: 'Velocidade superior à máxima em até 20%', codigo: '7455-0', pontos: 4, valor: 130.16, vencimento: '2026-11-25', prazo_indicacao: '2026-11-04', situacao: 'a_indicar' },
  { id: id('fu'), empresa_id: E, veiculo_id: V3.id, motorista_id: M2.id, auto_numero: 'E987654321', orgao: 'DETRAN-PE', data_infracao: '2026-09-02', infracao: 'Estacionar em local proibido', codigo: '5550-1', pontos: 3, valor: 195.23, vencimento: '2026-10-20', situacao: 'paga', desconto_folha: true },
];
// indicadores de logística (SQL 071): cargas e entregas de maio a outubro
DB.log_parametros = [{ id: id('lp'), empresa_id: E, dias_atraso: 3, metas: { prazo_pct: 95, ocupacao_pct: 80, custo_pct: 5, devol_pct: 1 } }];
DB.log_carga_notas = DB.log_carga_notas || [];
{ const CLI = ['SUPERMERCADOS BOA COMPRA LTDA', 'DISTRIBUIDORA NORDESTE LTDA', 'ATACADO SERTÃO LTDA', 'FARMÁCIAS SAÚDE MAIS S.A.'];
  let num = 1, nn = 5000;
  ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'].forEach((m, mi) => {
    for (let c = 0; c < 9; c++) {
      const v = DB.log_veiculos[c % 3], data = `${m}-${String(2 + c * 3).padStart(2, '0')}`;
      const occ = 0.66 + mi * 0.025 + (c % 3) * 0.03, peso = Math.round(+v.carga_kg * occ);
      const cg = { id: id('cg'), empresa_id: E, numero: num++, data, veiculo_id: v.id, motorista: 'PAULO SANTOS', status: 'concluida', peso_kg: peso, volume_m3: +(peso / 380).toFixed(1), km_previsto: 300 + c * 20, km_real: 310 + c * 22, frete_previsto: 1500 };
      DB.log_cargas.push(cg);
      for (let k = 0; k < 4; k++) {
        const em = dia(data, -1 - (k % 2)), atraso = (c + k + mi) % (9 - mi) === 0 ? 3 : 0, entregue = dia(data, k % 2 + atraso);
        const nota = { id: id('nf'), empresa_id: E, chave: String(26e42 + nn), numero: nn++, emissao: em, tipo: 'saida', emissao_propria: true, dest_nome: CLI[(c + k) % 4], v_nf: 18000 + ((c * 7 + k * 13) % 9) * 2500, situacao: 'autorizada' };
        DB.nfe_notas.push(nota);
        const sit = (c * 4 + k + mi) % 47 === 0 ? 'devolvida' : 'entregue';
        DB.log_carga_notas.push({ id: id('cn'), empresa_id: E, carga_id: cg.id, nota_id: nota.id, seq: k, peso_kg: peso / 4, situacao: sit, entregue_em: sit === 'entregue' ? entregue + 'T15:00:00Z' : null });
      }
    }
  }); }
// Notas com itens e impostos para os relatórios de faturamento/compras e a reforma tributária (fictícias)
{ const r2 = (v) => Math.round(v * 100) / 100;
  const PROD = [['PA-100', 'SACO PEBD 40X60 0,10', 11.8], ['PA-210', 'BOBINA PEAD 30CM 0,05', 13.4], ['PA-330', 'FILME STRETCH 50CM', 15.2], ['PA-450', 'SACOLA ALÇA CAMISETA', 12.6]];
  const CLI = [['SUPERMERCADOS BOA COMPRA LTDA', '10111222000101', 'PE'], ['DISTRIBUIDORA NORDESTE LTDA', '20222333000102', 'PB'], ['ATACADO SERTÃO LTDA', '30333444000103', 'PE'],
    ['FARMÁCIAS SAÚDE MAIS S.A.', '40444555000104', 'AL'], ['MERCADINHO SÃO JOSÉ LTDA', '50555666000105', 'PE'], ['EMBALAGENS LITORAL LTDA', '60666777000106', 'BA']];
  const FOR = [['RESINAS BRASIL S.A.', '70777888000107', 'BA', 'RESINA PEBD LINEAR', 8.9, '6101'], ['MASTER CORES LTDA', '80888999000108', 'SP', 'MASTERBATCH BRANCO', 21.5, '6101'], ['ENERGIA PE DISTRIBUIDORA', '90999000000109', 'PE', 'ENERGIA ELÉTRICA', 1, '5253']];
  const imp = (nt, v, uf, ano) => { const icms = r2(v * (uf === 'PE' ? 0.205 : 0.12)), pis = r2(v * 0.0165), cof = r2(v * 0.076), base = r2(v - icms - pis - cof);
    Object.assign(nt, { v_prod: v, v_desc: 0, v_frete: 0, v_seg: 0, v_outro: 0, v_nf: v, v_bc_icms: v, v_icms: icms, v_ipi: 0, v_pis: pis, v_cofins: cof });
    if (ano >= 2026) Object.assign(nt, { v_bc_ibscbs: base, v_cbs: r2(base * 0.009), v_ibs: r2(base * 0.001) }); return { icms, pis, cof }; };
  const itensDe = (nt, cfop, partes) => { let resto = nt.v_prod; partes.forEach(([p, q], k) => { const vp = k === partes.length - 1 ? r2(resto) : r2(q * p[2]); resto -= vp; const f = vp / nt.v_prod;
    DB.nfe_itens.push({ id: id('ni'), empresa_id: E, nota_id: nt.id, n_item: k + 1, cprod: p[0], xprod: p[1], ncm: '39232190', cfop, ucom: 'KG', qcom: q, vprod: vp, vdesc: 0, vfrete: 0, voutro: 0, cst_icms: '00',
      v_icms: r2(nt.v_icms * f), v_st: 0, v_ipi: 0, v_pis: r2(nt.v_pis * f), v_cofins: r2(nt.v_cofins * f), cst_ibscbs: nt.v_bc_ibscbs ? '000' : null, cclass_trib: nt.v_bc_ibscbs ? '000001' : null, v_cbs: nt.v_cbs ? r2(nt.v_cbs * f) : null, v_ibs: nt.v_ibs ? r2(nt.v_ibs * f) : null }); }); };
  // as notas que já existiam (logística, contas a receber): completa impostos e itens
  for (const nt of DB.nfe_notas) {
    const c = CLI.find(x => x[0] === nt.dest_nome) || CLI[(nt.numero || 0) % CLI.length];
    Object.assign(nt, { dest_nome: c[0], dest_doc: c[1], dest_uf: c[2], cfops: [c[2] === 'PE' ? '5101' : '6101'], finalidade: '1', serie: '1', natureza: 'VENDA DE PRODUÇÃO' });
    imp(nt, +nt.v_nf || +nt.v_prod, c[2], +nt.emissao.slice(0, 4));
    const p1 = PROD[(nt.numero || 0) % 4], p2 = PROD[((nt.numero || 0) + 1) % 4];
    itensDe(nt, nt.cfops[0], [[p1, Math.round(nt.v_prod * 0.6 / p1[2])], [p2, 1]]);
  }
  let num = 3000, nf = 900;
  for (let a = 2025; a <= 2026; a++) for (let m = 1; m <= (a === 2026 ? 10 : 12); m++) {
    const mes = `${a}-${String(m).padStart(2, '0')}`, cresc = a === 2026 ? 1.12 : 1, saz = 1 + 0.12 * Math.sin(m / 2);
    // vendas
    CLI.forEach((c, k) => { if (a === 2026 && m >= 5 && k < 4) return;   // de maio/2026 em diante os 4 primeiros já têm as notas da logística
     for (let rep = 0; rep < (!(a === 2026 && m >= 5) && k < 4 ? 8 : 1); rep++) {   // volume parecido com o das notas da logística
      const v = r2((rep ? 26000 : 42000 - k * 5200) * cresc * saz * (0.9 + rnd() * 0.2));
      const nt = { id: id('nf'), empresa_id: E, chave: null, modelo: 55, serie: '1', numero: num++, emissao: `${mes}-${String(Math.min(28, 4 + k * 4 + rep * 2)).padStart(2, '0')}`, tipo: 'saida', emissao_propria: true, finalidade: '1', natureza: 'VENDA DE PRODUÇÃO',
        cfops: [c[2] === 'PE' ? '5101' : '6101'], emit_doc: '11222333000181', emit_nome: 'PLÁSTICOS EXEMPLO INDÚSTRIA LTDA', dest_doc: c[1], dest_nome: c[0], dest_uf: c[2], situacao: 'autorizada', eventos: [] };
      imp(nt, v, c[2], a); const p1 = PROD[k % 4], p2 = PROD[(k + 2) % 4];
      itensDe(nt, nt.cfops[0], [[p1, Math.round(v * 0.55 / p1[2])], [p2, 1]]); DB.nfe_notas.push(nt); } });
    // devolução de cliente a cada 3 meses (emitida pelo cliente)
    if (m % 3 === 0) { const c = CLI[m % CLI.length], v = r2(1800 + m * 110);
      const nt = { id: id('nf'), empresa_id: E, modelo: 55, serie: '1', numero: nf++, emissao: `${mes}-21`, tipo: 'saida', emissao_propria: false, finalidade: '4', natureza: 'DEVOLUÇÃO DE COMPRA', cfops: [c[2] === 'PE' ? '5202' : '6202'],
        emit_doc: c[1], emit_nome: c[0], dest_doc: '11222333000181', dest_nome: 'PLÁSTICOS EXEMPLO INDÚSTRIA LTDA', situacao: 'autorizada', eventos: [] };
      imp(nt, v, c[2], a); itensDe(nt, nt.cfops[0], [[PROD[m % 4], 1]]); DB.nfe_notas.push(nt); }
    // compras
    FOR.forEach((f, k) => { const v = r2([88000, 14500, 9800][k] * cresc * saz * (0.92 + rnd() * 0.16));
      const nt = { id: id('nf'), empresa_id: E, modelo: 55, serie: '1', numero: 70000 + nf++, emissao: `${mes}-${String(6 + k * 7).padStart(2, '0')}`, tipo: 'saida', emissao_propria: false, finalidade: '1', natureza: 'VENDA', cfops: [f[5]],
        emit_doc: f[1], emit_nome: f[0], dest_doc: '11222333000181', dest_nome: 'PLÁSTICOS EXEMPLO INDÚSTRIA LTDA', situacao: 'autorizada', eventos: [] };
      imp(nt, v, f[2], a); itensDe(nt, f[5], [[[k === 2 ? 'EN-01' : `MP-00${k + 1}`, f[3], f[4]], 1]]); DB.nfe_notas.push(nt); });
  }
  // uma cancelada, uma com CBS divergente, uma sem o grupo IBS/CBS e uma com redução (setembro/2026)
  const set = DB.nfe_notas.filter(n => n.emissao_propria && n.emissao.startsWith('2026-09'));
  if (set[0]) set[0].situacao = 'cancelada';
  if (set[1]) set[1].v_cbs = r2(set[1].v_cbs * 1.25);
  if (set[2]) { set[2].v_bc_ibscbs = null; set[2].v_cbs = null; set[2].v_ibs = null; DB.nfe_itens.filter(i => i.nota_id === set[2].id).forEach(i => { i.cst_ibscbs = null; i.v_cbs = null; i.v_ibs = null; }); }
  if (set[3]) { set[3].v_cbs = r2(set[3].v_cbs * 0.4); set[3].v_ibs = r2(set[3].v_ibs * 0.4); DB.nfe_itens.filter(i => i.nota_id === set[3].id).forEach(i => { i.cst_ibscbs = '200'; i.cclass_trib = '200034'; }); }
  // outubro/2026, conferência pela tabela oficial (SQL 171): cClassTrib que não existe, de outro CST, NCM fora do anexo e uma redução válida
  { const o = DB.nfe_notas.filter(n => n.emissao_propria && n.emissao.startsWith('2026-10') && n.situacao === 'autorizada'), it = (n, f) => DB.nfe_itens.filter(i => i.nota_id === n.id).forEach(f);
    if (o[1]) it(o[1], i => { i.cclass_trib = '000010'; });
    if (o[2]) it(o[2], i => { i.cclass_trib = '200003'; });
    if (o[3]) { o[3].v_cbs = 0; o[3].v_ibs = 0; it(o[3], i => { i.cst_ibscbs = '200'; i.cclass_trib = '200003'; }); }
    if (o[4]) { o[4].v_cbs = 0; o[4].v_ibs = 0; it(o[4], i => { i.cst_ibscbs = '200'; i.cclass_trib = '200003'; i.ncm = '10063021'; }); } }
  // títulos das compras de set e out/2026 ligados às notas (apuração da CBS, prévia): parte paga, parte a pagar, parte sem título
  DB.nfe_vinculos = DB.nfe_vinculos || []; const plc = DB.plano_contas.find(x => x.tipo === 'S' && x.nivel === 2);
  DB.nfe_notas.filter(n => !n.emissao_propria && n.finalidade === '1' && /^2026-(09|10)/.test(n.emissao)).forEach((n, k) => { if (k % 5 === 4) return;
    const pago = k % 5 < 2, v = new Date(n.emissao + 'T12:00:00'); v.setDate(v.getDate() + 28 + (k % 3) * 14);
    DB.lancamentos.push({ id: 'cbs-l' + k, empresa_id: E, data: v.toISOString().slice(0, 10), plano_id: plc?.id, favorecido_id: n.favorecido_id || null, valor: n.v_nf, status: pago ? 'Pago' : 'Em aberto', descricao: `NF ${n.numero} — ${n.emit_nome}`, documento: n.numero + '/1', origem: 'nfe' });
    DB.nfe_vinculos.push({ id: 'nv-cbs' + k, empresa_id: E, nota_id: n.id, parcela_id: null, lancamento_id: 'cbs-l' + k, tipo: 'exata' }); });
  // RAD (SQL 168): ligado, uma regra por fornecedor e uma nota já marcada
  { const ab = DB.nfe_vinculos.map(v => ({ v, n: DB.nfe_notas.find(x => x.id === v.nota_id), l: DB.lancamentos.find(x => x.id === v.lancamento_id) })).filter(x => x.l && x.l.status !== 'Pago' && x.n && +x.n.v_cbs > 0);
    DB.rad_config = [{ empresa_id: E, ativo: true, regra_padrao: 'perguntar', plano_darf_id: null }];
    DB.rad_fornecedores = ab[0]?.n.favorecido_id ? [{ id: 'rf1', empresa_id: E, favorecido_id: ab[0].n.favorecido_id, regra: 'sempre', observacao: null }] : [];
    const m = ab[ab.length - 1];
    DB.rad_recolhimentos = m ? [{ id: 'rr-rad1', empresa_id: E, nota_id: m.n.id, chave: m.n.chave, favorecido_id: m.n.favorecido_id, valor_cbs: m.n.v_cbs, situacao: 'marcado', observacao: 'Combinado com o fornecedor', marcado_por_nome: 'Ana Financeiro', marcado_em: '2026-11-12T13:20:00Z' }] : [];
    window.RPC.rad_titulos = () => m ? [{ lancamento_id: m.l.id, recolhimento_id: 'rr-rad1', nota_id: m.n.id, nota_numero: m.n.numero, valor_cbs: m.n.v_cbs, valor_titulo: Math.abs(m.l.valor), liquido_sugerido: Math.round((Math.abs(m.l.valor) - m.n.v_cbs) * 100) / 100 }] : [];
    window.RPC.rad_marcar = () => 'rr-novo'; window.RPC.rad_desmarcar = () => null;
    // Receita Federal (SQL 169): a nota marcada já tem DARF gerado; consultas pedidas e créditos como a Receita os vê
    if (m) Object.assign(DB.rad_recolhimentos[0], { situacao: 'darf_gerado', darf_opcao: 'PAGAMENTO_TOTAL', darf_chave_pix: '00020126580014br.gov.bcb.pix0136darf-exemplo-ficticio5204000053039865802BR', darf_codigo_barras: '85870000006 08330385263 34307163411 20260000001',
      darf_link_pdf: null, darf_data_maxima: '2026-11-30', darf_valor_principal: m.n.v_cbs, darf_valor_total: m.n.v_cbs, darf_gerado_em: '2026-11-18T14:05:00Z', darf_retorno: 'DARF_GERADO', lancamento_id: null });
    DB.rfb_cbs_solicitacoes = [['creditos', '2026-11-18T14:10:00Z', 'CONCLUIDA', 37, '2026-11-18T14:16:00Z', { periodos: ['10/2026', '11/2026'] }, null], ['recolhimentos', '2026-11-18T14:11:00Z', 'EM_PROCESSAMENTO', null, null, null, null],
      ['creditos', '2026-11-17T09:02:00Z', 'CONCLUIDA', 52, '2026-11-17T09:09:00Z', { periodos: ['11/2026'] }, null], ['debitos', '2026-11-17T09:03:00Z', 'EXPIRADA', null, null, null, 'Tempo limite de processamento excedido (240 minutos).']]
      .map(([api, em, situacao, registros, imp, resumo, erro], i) => ({ id: 'rfs' + i, empresa_id: E, api, tiquete: 'tq-' + i, situacao, tea_segundos: 120, registros, importada_em: imp, resumo, mensagem_erro: erro, solicitada_por_nome: 'Ana Financeiro', solicitada_em: em }));
    DB.rfb_cbs_creditos = DB.nfe_notas.filter(n => !n.emissao_propria && +n.v_cbs > 0 && /^2026-(10|11)/.test(n.emissao)).map((n, i) => ({ id: 'rfc' + i, empresa_id: E, chave: (n.chave || '') + '-' + i, pa: n.emissao.slice(5, 7) + '/2026', origem: 0, apurado: n.v_cbs,
      a_apropriar: i % 3 === 0 ? n.v_cbs : 0, apropriado: i % 3 === 0 ? 0 : n.v_cbs, utilizado: 0, saldo_credor: i % 3 === 0 ? 0 : n.v_cbs, atualizacao: '2026-11-18T14:16:00Z' }));
    window.FN = Object.assign(window.FN || {}, { testar: () => ({ ok: true, motivo: 'Credencial aceita pela Receita Federal: token de acesso obtido.' }), solicitar: () => ({ ok: true, tea_segundos: 120 }), atualizar: () => ({ ok: true, situacao: 'EM_PROCESSAMENTO' }),
      rad_gerar: () => ({ ok: true, resultados: [{ ok: true, cdRetorno: 'DARF_GERADO', valor: 61.31, lancamento_id: null }] }) }); }
  DB.trib_aliquotas = [];
}
// Carteira cedida: títulos cedidos a dois fundos fictícios e o relatório de pagos de um deles
{ const CL = ['SUPERMERCADOS BOA COMPRA LTDA', 'DISTRIBUIDORA NORDESTE LTDA', 'ATACADO SERTÃO LTDA', 'FARMÁCIAS SAÚDE MAIS S.A.', 'MERCADINHO SÃO JOSÉ LTDA'];
  DB.fidc_titulos = []; DB.fidc_liquidacoes = []; let nf = 8000, b = 900;
  for (const fundo of ['FUNDO ALFA', 'FUNDO BETA']) for (let k = 0; k < 16; k++) {
    const dop = dia('2026-08-03', k * 5), bord = String(b++);
    for (let p = 1; p <= 3; p++) {
      const venc = dia(dop, 21 * p + (k % 3)), v = Math.round((4200 + ((k * 37 + p * 11) % 9) * 950) * 100) / 100, t = { id: id('ft'), empresa_id: E, fundo, bordero: bord, data_operacao: dop, titulo: `${nf}-00${p}`, vencimento: venc, valor: v, sacado: CL[(k + p) % 5] };
      DB.fidc_titulos.push(t);
      if (fundo === 'FUNDO ALFA' && venc <= '2026-10-22' && !(k === 5 && p === 2) && !(k === 9 && p === 1))
        DB.fidc_liquidacoes.push({ id: id('fl'), empresa_id: E, fundo, titulo: t.titulo, bordero: bord, fidc_titulo_id: t.id, vencimento: venc, quitacao: k === 3 && p === 3 ? dia(venc, 2) : venc, sacado: t.sacado, valor_face: v, desconto: 0, mora: 0, valor_pago: v, tipo: k === 3 && p === 3 ? 'recompra' : 'normal', tipo_fundo: k === 3 && p === 3 ? 'RECOMPRA' : 'NORMAL' });
      nf++;
    }
  }
}
// Notas de débito de juros/multa (fictícias)
{ const ns = DB.nfe_notas.filter(n => n.emissao_propria && n.cfops && DB.nfe_itens.some(i => i.nota_id === n.id) && n.emissao >= '2026-09-01').slice(0, 4);
  const mk = (n, k, o) => ({ id: id('nd'), empresa_id: E, origem: 'recebimento', nota_id: n.id, nf_numero: n.numero, parcela: 2, cliente_nome: n.dest_nome, cliente_doc: n.dest_doc, criado_em: '2026-10-20T10:00:00Z', ...o });
  DB.fiscal_notas_debito = ns.length < 4 ? [] : [
    mk(ns[0], 0, { data_recebimento: '2026-10-29', valor: 241.75, status: 'pendente' }),
    mk(ns[1], 1, { data_recebimento: '2026-10-21', valor: 103.70, status: 'pendente' }),
    mk(ns[2], 2, { origem: 'fidc', data_recebimento: '2026-10-05', valor: 161.19, status: 'a_decidir', motivo: 'Juros recebidos pelo fundo FUNDO ALFA (relatório de pagos): definir com a contabilidade' }),
    mk(ns[3], 3, { data_recebimento: '2026-10-08', valor: 58.40, status: 'emitida', nd_numero: '4521', nd_serie: '1', emitida_em: '2026-10-08' }),
  ];
}
// Base FIDC (operações dos borderôs fictícios), CDI e posição de estoque — para Análise FIDC e Posição de estoque
{ const ops = {};
  for (const t of DB.fidc_titulos || []) {
    const k = t.fundo + '|' + t.bordero;
    const o = ops[k] || (ops[k] = { id: id('fo'), empresa_id: E, fundo: t.fundo, data: t.data_operacao, bordero: t.bordero, conta_id: DB.contas[0].id, qtd_titulos: 0, valor_face: 0, prazoV: 0 });
    o.qtd_titulos++; o.valor_face += +t.valor; o.prazoV += +t.valor * Math.round((Date.parse(t.vencimento) - Date.parse(t.data_operacao)) / 864e5); t.operacao_id = o.id; t.sacado_agrupado = t.sacado;
  }
  DB.fidc_operacoes = Object.values(ops).map(o => { const pm = Math.round(o.prazoV / o.valor_face * 100) / 100, taxa = o.fundo === 'FUNDO ALFA' ? 0.021 : 0.0245, des = Math.round(o.valor_face * taxa * pm / 30 * 100) / 100, tar = 20 + o.qtd_titulos * 4.5;
    const { prazoV, ...r } = o; return { ...r, valor_face: Math.round(o.valor_face * 100) / 100, desagio: des, ad_valorem: 0, tarifas: tar, iof: 0, encargos: 0, recompra: 0, desc_sacado: 0, liquido: Math.round((o.valor_face - des - tar) * 100) / 100, prazo_medio: pm, prazo_cobrado: pm, custo_total: Math.round((des + tar) * 100) / 100 }; });
  DB.indices_mensais = [1.01, 0.99, 0.96, 1.05, 1.14, 1.10, 1.28, 1.16, 1.22, 1.25].map((cdi, i) => ({ id: id('ix'), empresa_id: E, ano: 2026, mes: i + 1, cdi }));
  const esp = (data, f) => { const e = { id: id('es'), empresa_id: E, data_ref: data, arquivo: `posicao_${data}.xlsx`, linhas: DB.produtos.length, criado_em: data + 'T08:00:00Z' }; DB.estoque_espelhos.push(e);
    DB.produtos.forEach((p, k) => DB.estoque_espelho_itens.push({ id: id('ei'), empresa_id: E, espelho_id: e.id, produto_id: p.id, codigo: p.codigo, descricao: p.descricao, deposito: 'GERAL', unidade: p.unidade, quantidade: f[k], custo_unitario: [11.8, 13.4, 8.9, 21.5][k], valor: Math.round(f[k] * [11.8, 13.4, 8.9, 21.5][k] * 100) / 100 })); };
  DB.estoque_espelhos = []; DB.estoque_espelho_itens = [];
  esp('2026-10-15', [6200, 3900, 18400, 950]); esp('2026-10-29', [4800, 2650, 9300, 420]);
  DB.produtos.forEach((p, k) => { p.ponto_pedido = [3000, 3000, 12000, 600][k]; });
  DB.estoque_parametros = [{ empresa_id: E, metodo_custo: 'ultima_compra' }];
}
// Estoque parametrizado (SQL 075): locais, famílias, tipos de movimento, regras por CFOP e um kardex fictício
{ const L = (codigo, nome, finalidade, ordem, o = {}) => ({ id: id('el'), empresa_id: E, codigo, nome, finalidade, posse: 'propria', controla_saldo: true, compoe_custo: true, permite_negativo: false, papeis: null, ordem, ativo: true, ...o });
  DB.est_locais = [L('MP', 'Matéria-prima (resinas, master, aditivos)', 'materia_prima', 10), L('INS', 'Insumos de produção (tintas, solventes, tubetes, embalagens)', 'insumo', 20),
    L('PROC-1', 'Em processo — Extrusão', 'processo', 31, { setor_id: DB.prod_setores[0].id }), L('PROC-2', 'Em processo — Impressão', 'processo', 32, { setor_id: DB.prod_setores[1].id }), L('PROC-3', 'Em processo — Corte e solda', 'processo', 33, { setor_id: DB.prod_setores[2].id }),
    L('ACA', 'Produto acabado', 'acabado', 60), L('APA', 'Aparas e reprocesso', 'aparas', 70), L('MAN', 'Manutenção (peças de reposição)', 'manutencao', 80, { papeis: ['producao'] }), L('UC', 'Uso e consumo (EPI, limpeza, escritório)', 'uso_consumo', 90),
    L('TER', 'Nosso em poder de terceiros (industrialização, conserto)', 'terceiros', 100, { posse: 'em_terceiros' }), L('DTE', 'De terceiros em nosso poder', 'terceiros', 110, { posse: 'de_terceiros', compoe_custo: false }), L('QUA', 'Quarentena (aguardando a qualidade)', 'quarentena', 120)];
  const lc = (c) => DB.est_locais.find(l => l.codigo === c).id;
  const F = (codigo, nome, tipo_sped, loc, lote = false) => ({ id: id('ef'), empresa_id: E, codigo, nome, tipo_sped, local_padrao_id: loc ? lc(loc) : null, controla_lote: lote, ativo: true });
  DB.est_familias = [F('RESINA', 'Resinas', '01', 'MP', true), F('MASTER', 'Master e aditivos', '01', 'MP', true), F('TINTA', 'Tintas e solventes', '10', 'INS'), F('EMBAL', 'Embalagens e tubetes', '02', 'INS'),
    F('SEMI', 'Semiacabado (bobina, fio)', '03', 'PROC-1', true), F('ACABADO', 'Produto acabado', '04', 'ACA'), F('APARA', 'Aparas e reprocessado', '05', 'APA'), F('PECA', 'Peças de reposição', '07', 'MAN'),
    F('CONSUMO', 'Uso e consumo (geral)', '07', 'UC'), F('EPI', 'EPI', '07', 'UC'), F('REVENDA', 'Mercadoria para revenda', '00', 'ACA'), F('SERV', 'Serviços', '09'), F('OUTROS', 'Outros', '99')];
  const T = (codigo, nome, sentido, o = {}) => ({ id: id('et'), empresa_id: E, codigo, nome, sentido, afeta_custo: false, gera_financeiro: false, documento: 'nenhum', sistema: true, ativo: true, ...o });
  DB.est_tipos_movimento = [T('SI', 'Saldo inicial (implantação)', 'E', { afeta_custo: true, documento: 'inventario' }), T('COMPRA', 'Compra', 'E', { afeta_custo: true, gera_financeiro: true, documento: 'nf' }),
    T('DEVCLI', 'Devolução de cliente', 'E', { documento: 'nf', local_destino_id: lc('ACA') }), T('PROD', 'Produção (apontamento)', 'E', { afeta_custo: true, documento: 'op' }), T('AJ+', 'Ajuste de inventário (sobra)', 'E', { documento: 'inventario' }),
    T('VENDA', 'Venda', 'S', { documento: 'nf', local_origem_id: lc('ACA') }), T('REQPROD', 'Requisição para a produção', 'S', { documento: 'requisicao' }), T('REQINT', 'Requisição interna (uso e consumo, manutenção)', 'S', { documento: 'requisicao' }),
    T('REMTER', 'Remessa para terceiros (industrialização, conserto)', 'S', { documento: 'nf', local_destino_id: lc('TER') }), T('PERDA', 'Perda / sucata', 'S'), T('AJ-', 'Ajuste de inventário (falta)', 'S', { documento: 'inventario' }), T('TRF', 'Transferência entre locais', 'T')];
  const tm = (c) => DB.est_tipos_movimento.find(t => t.codigo === c).id;
  const R = (cfop, sentido, t, observacao) => ({ id: id('er'), empresa_id: E, cfop, sentido, tipo_movimento_id: t ? tm(t) : null, prioridade: 100, observacao, ativo: true });
  DB.est_regras_cfop = [R('101', 'entrada', 'COMPRA', 'Compra para industrialização'), R('102', 'entrada', 'COMPRA', 'Compra para comercialização'), R('556', 'entrada', 'COMPRA', 'Compra de material de uso e consumo'),
    R('201', 'entrada', 'DEVCLI', 'Devolução de venda de produção'), R('949', 'entrada', null, 'Outra entrada: não movimenta (revise)'), R('101', 'saida', 'VENDA', 'Venda de produção'), R('102', 'saida', 'VENDA', 'Venda de mercadoria'),
    R('915', 'saida', 'REMTER', 'Remessa para conserto'), R('922', 'saida', null, 'Simples faturamento (entrega futura): não movimenta')];
  const fam = (c) => DB.est_familias.find(f => f.codigo === c);
  DB.produtos.forEach(p => { const f = fam(p.tipo === 'produto_acabado' ? 'ACABADO' : p.codigo === 'MP-002' ? 'MASTER' : 'RESINA'); Object.assign(p, { familia_id: f.id, tipo_sped: f.tipo_sped, local_padrao_id: f.local_padrao_id, controla_lote: f.controla_lote }); });
  DB.produtos.push({ id: id('pr'), empresa_id: E, codigo: 'UC-010', descricao: 'LUVA NITRÍLICA', tipo: 'uso_consumo', unidade: 'PAR', ativo: true, origem: 'manual', familia_id: fam('EPI').id, tipo_sped: '07', local_padrao_id: lc('UC'), controla_lote: false });
  const P = (c) => DB.produtos.find(p => p.codigo === c);
  DB.est_lotes = [['MP-001', 'L-2610-01', 'BRK 7781'], ['MP-001', 'L-2610-02', 'BRK 7802'], ['MP-002', 'L-2610-03', 'CAB 1190']].map(([c, codigo, lf]) => ({ id: id('lt'), empresa_id: E, produto_id: P(c).id, codigo, lote_fornecedor: lf, origem: 'compra' }));
  const lt = (c) => DB.est_lotes.find(l => l.codigo === c).id;
  const M = [ // [data, produto, local, lote, tipo, qtd, custo]
    ['2026-10-01', 'MP-001', 'MP', 'L-2610-01', 'SI', 8000, 10.9], ['2026-10-01', 'MP-002', 'MP', 'L-2610-03', 'SI', 1200, 20.8], ['2026-10-01', 'PA-100', 'ACA', null, 'SI', 3500, 15.2], ['2026-10-01', 'PA-210', 'ACA', null, 'SI', 2100, 17.6],
    ['2026-10-01', 'UC-010', 'UC', null, 'SI', 300, 4.1], ['2026-10-08', 'MP-001', 'MP', 'L-2610-02', 'COMPRA', 12000, 11.75], ['2026-10-09', 'MP-001', 'MP', 'L-2610-01', 'REQPROD', -6500], ['2026-10-09', 'MP-002', 'MP', 'L-2610-03', 'REQPROD', -380],
    ['2026-10-14', 'PA-100', 'ACA', null, 'PROD', 5200, 15.6], ['2026-10-20', 'PA-100', 'ACA', null, 'VENDA', -4100], ['2026-10-21', 'PA-210', 'ACA', null, 'VENDA', -1300], ['2026-10-22', 'UC-010', 'UC', null, 'REQINT', -60],
    ['2026-10-27', 'MP-001', 'MP', 'L-2610-02', 'REQPROD', -5200], ['2026-10-29', 'PA-100', 'ACA', null, 'PROD', 3800, 15.9], ['2026-10-30', 'PA-100', 'ACA', null, 'VENDA', -3600]];
  const cus = {}, sal = {}; DB.est_movimentos = [];
  M.forEach(([data, c, l, lote, t, qt, cu], k) => { const p = P(c), tt = DB.est_tipos_movimento.find(x => x.codigo === t), x = cus[p.id] ||= { q: 0, v: 0, cm: 0 };
    const u = qt > 0 && tt.afeta_custo ? cu : (x.q > 0 ? x.v / x.q : x.cm), val = Math.round(qt * u * 100) / 100; x.q += qt; x.v = Math.round((x.v + val) * 100) / 100; if (x.q > 0) x.cm = x.v / x.q;
    const ks = p.id + '|' + l + '|' + (lote || ''), s = sal[ks] ||= { id: id('ss'), empresa_id: E, produto_id: p.id, local_id: lc(l), lote_id: lote ? lt(lote) : null, quantidade: 0, valor: 0 };
    s.quantidade += qt; s.valor = Math.round((s.valor + val) * 100) / 100; s.ultimo_movimento = data;
    DB.est_movimentos.push({ id: id('mv'), empresa_id: E, data, produto_id: p.id, local_id: lc(l), lote_id: lote ? lt(lote) : null, tipo_movimento_id: tt.id, quantidade: qt, custo_unitario: u, valor: val,
      custo_medio_apos: x.cm, saldo_local_apos: s.quantidade, documento: t === 'VENDA' ? 'NF 90' + (12 + k) : t === 'COMPRA' ? 'NF 55031' : t === 'PROD' ? 'OP 1' + (40 + k) : t === 'SI' ? 'Inventário de implantação' : 'REQ ' + (300 + k), criado_em: data + 'T1' + (k % 10) + ':00:00Z' }); });
  DB.est_saldos = Object.values(sal);
  DB.est_custos = Object.entries(cus).map(([pid, x]) => ({ produto_id: pid, empresa_id: E, quantidade: x.q, valor: x.v, custo_medio: x.cm, ultima_entrada: '2026-10-29' }));
  DB.est_fechamentos = [{ empresa_id: E, mes: '2026-09-01', fechado_em: '2026-10-05T12:00:00Z' }];
  // posição guardada no fechamento de setembro (SQL 179): os saldos fictícios, um pouco menores
  DB.est_fechamento_saldos = (DB.est_saldos || []).filter(x => x.empresa_id === E && +x.quantidade > 0).map((x, i) => ({ id: i + 1, empresa_id: E, mes: '2026-09-01', produto_id: x.produto_id, local_id: x.local_id, lote_id: x.lote_id || null,
    quantidade: Math.round(+x.quantidade * 0.8), valor: Math.round(+x.valor * 0.8 * 100) / 100 }));
}

// regime tributário (SQL 078) — fictício: a empresa de exemplo entrou no Simples e optou pelo IBS/CBS no regime regular em 2027
DB.empresa_tributacao = [
  { id: 'trib1', empresa_id: E, vigencia_inicio: '2026-01-01', regime: 'simples', pis_cofins: null, irpj_apuracao: null,
    simples_atividades: [{ cnae: '2222-6/00', descricao: 'Fabricação de embalagens de material plástico', anexo: 'II', fator_r: false }, { cnae: '4930-2/02', descricao: 'Transporte rodoviário de cargas intermunicipal', anexo: 'III', fator_r: false }],
    sublimite_excedido: false, ibscbs_regular: false, incentivos: null, uf: 'PE', municipio_ibge: '2604106', cnae_principal: '2222-6/00', contabilidade: 'Escritório Contábil Exemplo', fonte: 'Cartão CNPJ e contabilidade' },
  { id: 'trib2', empresa_id: E, vigencia_inicio: '2027-01-01', regime: 'simples', pis_cofins: null, irpj_apuracao: null,
    simples_atividades: [{ cnae: '2222-6/00', descricao: 'Fabricação de embalagens de material plástico', anexo: 'II', fator_r: false }, { cnae: '4930-2/02', descricao: 'Transporte rodoviário de cargas intermunicipal', anexo: 'III', fator_r: false }],
    sublimite_excedido: false, ibscbs_regular: true, incentivos: null, uf: 'PE', municipio_ibge: '2604106', cnae_principal: '2222-6/00', contabilidade: 'Escritório Contábil Exemplo', fonte: 'Opção no Portal do Simples (setembro/2026)' },
];

// NF-e do cliente para o transporte (SQL 081) — dados FICTÍCIOS
DB.nfe_compartilhamento = [{ id: id('nc'), empresa_origem: 'emp-cliente', empresa_destino: E, empresa_id: 'emp-cliente', finalidade: 'transporte', ativo: true, desde: '2026-01-01' }];
Object.assign(window.RPC, {
  log_nfe_cliente: () => [
    { nota_id: 'n1', origem: 'INDÚSTRIA EXEMPLO LTDA', numero: 50101, serie: '1', chave: '2626', emissao: '2026-10-20', dest_nome: 'COMERCIAL ALFA LTDA', dest_uf: 'PE', xmun: 'Recife', v_nf: 18450.5, peso_kg: 2300, transp_doc: '00000000000100', transp_nome: 'TRANSPORTADORA EXEMPLO', mod_frete: '0', desta_empresa: true },
    { nota_id: 'n2', origem: 'INDÚSTRIA EXEMPLO LTDA', numero: 50098, serie: '1', chave: '2626', emissao: '2026-10-19', dest_nome: 'MERCADO BETA LTDA', dest_uf: 'PB', xmun: 'Campina Grande', v_nf: 9200, peso_kg: 1100, transp_doc: null, transp_nome: null, mod_frete: '0', desta_empresa: false },
    { nota_id: 'n3', origem: 'INDÚSTRIA EXEMPLO LTDA', numero: 50095, serie: '1', chave: '2626', emissao: '2026-10-18', dest_nome: 'DISTRIBUIDORA GAMA', dest_uf: 'AL', xmun: 'Maceió', v_nf: 12780, peso_kg: null, transp_doc: null, transp_nome: null, mod_frete: '9', desta_empresa: false },
  ],
});

// e-frete (SQL 082) — parâmetros e tipos de carga FICTÍCIOS
DB.efrete_config = [{ empresa_id: E, ambiente: 'homologacao', tipo_viagem: 'Padrao', tipo_pagamento: 'eFRETE', pct_adiantamento: 40, dias_liberacao_quitacao: 2, prazo_viagem_horas: 48,
  docs_credenciado: ['Canhoto da NF-e assinado pelo destinatario', 'Comprovante de entrega da carga'], entrega_documentacao: 'RedeCredenciada', tipo_embalagem: 'Pallet', unidade_medida: 'Kg',
  tipo_calculo: 'SemQuebra', tolerancia_tipo: 'Nenhum', tolerancia_valor: 0, contratante_endereco: { rua: 'RUA DO EXEMPLO', numero: '100', bairro: 'CENTRO', cep: '55000000', cmun: '2604106' }, observacoes_transportador: [] }];
// retenções do autônomo pessoa física (SQL 159) — valores iniciais de 2026
DB.log_retencao_param = [{ empresa_id: E, vigencia: '2026-01-01', inss_pct: 11, inss_base_pct: 20, inss_teto: 8475.55, sest_senat_pct: 2.5, sest_senat_teto: true, irrf_base_pct: 10, irrf_dependente: 189.59,
  irrf_simplificado: 607.20, irrf_minimo: 10, irrf_faixas: [{ ate: 2428.80, aliq: 0, deduzir: 0 }, { ate: 2826.65, aliq: 7.5, deduzir: 182.16 }, { ate: 3751.05, aliq: 15, deduzir: 394.16 }, { ate: 4664.68, aliq: 22.5, deduzir: 675.49 }, { ate: null, aliq: 27.5, deduzir: 908.73 }],
  irrf_reducao: { isento_ate: 5000, valor_max: 312.89, limite: 7350, a: 978.62, b: 0.133145 }, conferido: false, observacao: 'Valores iniciais de 2026 — a confirmar com a contabilidade.' }];
DB.efrete_tipos_carga = [['granel sólido', 1], ['granel líquido', 2], ['frigorificada', 3], ['conteinerizada', 4], ['geral', 5], ['neogranel', 6], ['perigosa granel sólido', 7], ['perigosa granel líquido', 8],
  ['perigosa frigorificada', 9], ['perigosa conteinerizada', 10], ['perigosa geral', 11], ['granel pressurizada', 12]].map(([tipo_carga, codigo]) => ({ empresa_id: E, tipo_carga, codigo }));
// respostas FICTÍCIAS da função e-frete para as figuras do manual
window.FN = {
  status: () => ({ ambiente: 'homologacao', ponte: true, empresa_integrada: true, segredos: { homologacao: { integrador: true, usuario: true, senha: true }, producao: { integrador: false, usuario: false, senha: false } } }),
  ciot_previa: () => ({ ambiente: 'homologacao', faltas: [{ onde: 'transportador', txt: 'chassi do veículo JKL2M34 (17 caracteres)' }, { onde: 'transportador', txt: 'motorista do CPF 11144477735 no cadastro do transportador (CNH, nascimento, celular)' }],
    resumo: { contratado: 'JOSÉ CARLOS DA SILVA', motorista: null, placas: ['JKL2M34'], origem: 'Caruaru', destino: 'Salvador', valor: 6300, adiantamento: 2520, quitacao: 3780, pagamento: 'eFRETE',
      notas: [4521, 4522], peso: 12400, tipo_carga: 'geral', codigo_antt: 5 }, inicio: '2026-10-30T11:00:00.000Z', fim: '2026-11-01T11:00:00.000Z' }),
};

// Ativo Imobilizado (SQL 084) — bens, contas e depreciações FICTÍCIOS (depreciação calculada pela mesma regra da plataforma)
{
  const CT = [['1.2.30.100.0001', 'MÁQUINAS E EQUIPAMENTOS', 'D'], ['1.2.30.900.0001', '(-) DEPRECIAÇÃO ACUMULADA DE MÁQUINAS', 'C'], ['1.2.30.100.0002', 'VEÍCULOS', 'D'],
    ['1.2.30.900.0002', '(-) DEPRECIAÇÃO ACUMULADA DE VEÍCULOS', 'C'], ['1.2.30.100.0003', 'MÓVEIS E UTENSÍLIOS', 'D'], ['1.2.30.900.0003', '(-) DEPRECIAÇÃO ACUMULADA DE MÓVEIS', 'C'],
    ['1.2.30.100.0004', 'COMPUTADORES E PERIFÉRICOS', 'D'], ['1.2.30.900.0004', '(-) DEPRECIAÇÃO ACUMULADA DE COMPUTADORES', 'C'], ['3.1.20.300.0001', 'DEPRECIAÇÃO', 'D'], ['3.3.10.100.0001', 'CUSTO DO IMOBILIZADO BAIXADO', 'D']];
  DB.contab_contas = (DB.contab_contas || []).concat(CT.map(([c, d, nat], i) => ({ id: `ct-af${i}`, empresa_id: E, classificacao: c, descricao: d, tipo: 'A', natureza: nat, nivel: 5 })));
  const K = [['TER', 'Terrenos', false, 0, 1, 'nenhum', false], ['EDI', 'Edificações e construções', true, 4, 300, 'depreciacao', false], ['INS', 'Instalações', true, 10, 120, 'depreciacao', false],
    ['MAQ', 'Máquinas e equipamentos industriais', true, 10, 120, 'imediato', true, 0, 1, 8], ['EMP', 'Empilhadeiras e movimentação', true, 10, 120, 'nenhum', false],
    ['VCG', 'Caminhões e veículos de carga', true, 25, 48, 'nenhum', false, 2, 3, 8], ['VPS', 'Automóveis de passageiros', true, 20, 60, 'nenhum', false, 2, 3, 8],
    ['INF', 'Computadores e periféricos', true, 20, 60, 'nenhum', false, 6, 7, 8], ['MOV', 'Móveis e utensílios', true, 10, 120, 'nenhum', false, 4, 5, 8],
    ['FER', 'Ferramentas, clichês e cilindros', true, 20, 60, 'nenhum', false], ['SOF', 'Softwares e licenças (intangível)', true, 20, 60, 'nenhum', false]];
  DB.af_classes = K.map(([codigo, nome, deprecia, taxa_fiscal, vida_util_meses, credito_pis_cofins, ciap, a, d, x]) => ({ id: `ak-${codigo}`, empresa_id: E, codigo, nome, deprecia, taxa_fiscal, vida_util_meses, residual_pct: 0,
    conta_ativo_id: a != null ? `ct-af${a}` : null, conta_deprec_id: d != null ? `ct-af${d}` : null, conta_despesa_id: x != null ? `ct-af${x}` : null, credito_pis_cofins, ciap, ativo: true, observacao: null }));
  DB.af_parametros = [{ empresa_id: E, prefixo: 'PAT', regra_inicio: 'mes_seguinte', gerar_contabil: true, conta_custo_baixa_id: 'ct-af9', valor_minimo: 1200, ncm_imobilizado: ['8477', '8471', '8704', '9403'], planos_imobilizado: [], pis_cofins_ate: '2026-12-31', ciap_fatores: { '2026-09': 0.9612 } }];
  const cc = (n) => DB.centros_custo.find(c => c.nome === n)?.id;
  const B = [['EXTRUSORA BALÃO 65 MM', 'MAQ', '2021-03-10', 385000, 'Extrusão', 'EXTRUSÃO', 'EXT-01', 'MAQPLAST', 'MX-65', 'A1123', 46200],
    ['EXTRUSORA BALÃO 55 MM', 'MAQ', '2023-08-22', 298000, 'Extrusão', 'EXTRUSÃO', 'EXT-02', 'MAQPLAST', 'MX-55', 'B2210', 35760],
    ['IMPRESSORA FLEXOGRÁFICA 6 CORES', 'MAQ', '2022-05-04', 640000, 'Impressão', 'EXTRUSÃO', 'IMP-01', 'FLEXOTEC', 'FX-6C', 'F6-0098', 76800],
    ['MÁQUINA DE CORTE E SOLDA AUTOMÁTICA', 'MAQ', '2024-02-15', 182000, 'Corte e solda', 'CORTE E SOLDA', null, 'SOLDAMAX', 'CS-800', 'CS8-551', 21840],
    ['AGLUTINADOR 300 KG/H', 'MAQ', '2019-11-28', 96000, 'Recuperação', 'EXTRUSÃO', null, 'RECICLA', 'AG-300', 'R300-12', 0],
    ['REBOBINADEIRA 1.200 MM', 'MAQ', '2026-03-16', 74500, 'Impressão', 'EXTRUSÃO', null, 'BOBITEC', 'RB-1200', 'RB-7731', 8940],
    ['EMPILHADEIRA A GÁS 2,5 T', 'EMP', '2020-07-01', 118000, 'Expedição', 'COMERCIAL', null, 'LIFTER', 'G25', 'LF-2501', 0],
    ['CAMINHÃO TRUCK BAÚ', 'VCG', '2022-09-12', 412000, 'Pátio', 'COMERCIAL', null, 'RODOMAX', 'R-2428', '9BR-TRUCK01', 0],
    ['CAMINHÃO VUC', 'VCG', '2024-06-03', 228000, 'Pátio', 'COMERCIAL', null, 'RODOMAX', 'V-1016', '9BR-VUC01', 0],
    ['AUTOMÓVEL DA DIRETORIA', 'VPS', '2023-01-20', 168000, 'Administrativo', 'ADMINISTRATIVO', null, 'AUTOCAR', 'SEDAN', '9BR-CAR01', 0],
    ['SERVIDOR DE DADOS', 'INF', '2025-02-10', 38500, 'CPD', 'ADMINISTRATIVO', null, 'DATASERV', 'DS-220', 'SRV-7781', 4620],
    ['NOTEBOOKS DO ADMINISTRATIVO (6)', 'INF', '2025-08-05', 31200, 'Administrativo', 'ADMINISTRATIVO', null, 'NOTEX', 'NX14', 'LOTE-06', 3744],
    ['MOBILIÁRIO DO ESCRITÓRIO', 'MOV', '2021-01-15', 42000, 'Administrativo', 'ADMINISTRATIVO', null, null, null, null, 0],
    ['MESAS DE INSPEÇÃO DA PRODUÇÃO', 'MOV', '2023-04-11', 12800, 'Corte e solda', 'CORTE E SOLDA', null, null, null, null, 0]];
  const cls = (c) => DB.af_classes.find(k => k.codigo === c);
  DB.af_bens = B.map(([descricao, c, data_aquisicao, v, local, ccn, maq, marca, modelo, serie, icms], i) => ({ id: `ab-${i + 1}`, empresa_id: E, numero: i + 1, plaqueta: `PAT-${String(i + 1).padStart(6, '0')}`, descricao, classe_id: cls(c).id,
    marca, modelo, serie, centro_custo_id: cc(ccn), local, responsavel: i < 6 ? 'Encarregado de produção' : null, data_aquisicao, valor_aquisicao: v, valor_residual: 0, vida_util_meses: cls(c).vida_util_meses, taxa_fiscal: cls(c).taxa_fiscal,
    data_corte: data_aquisicao < '2025-12-01' ? '2025-12-31' : null, deprec_inicial: 0, meses_iniciais: 0, icms_credito: icms, situacao: i === 6 ? 'em_manutencao' : 'em_uso', maquina_id: maq ? (DB.prod_maquinas || []).find(m => m.codigo === maq)?.id || null : null,
    nf_numero: String(30100 + i * 7), criado_em: data_aquisicao + 'T12:00:00Z' }));
  // implantação: acumulada até 12/2025 pela vida útil, começando no mês seguinte ao da aquisição
  const dif = (a, b) => { const [x, y] = a.split('-').map(Number), [z, w] = b.split('-').map(Number); return (z * 12 + w) - (x * 12 + y); };
  for (const b of DB.af_bens.filter(b => b.data_corte)) { const m = Math.min(b.vida_util_meses, Math.max(0, dif(b.data_aquisicao.slice(0, 7), '2025-12'))); b.meses_iniciais = m; b.deprec_inicial = Math.round(b.valor_aquisicao / b.vida_util_meses * m * 100) / 100; }
  // aglutinador baixado por venda em setembro
  Object.assign(DB.af_bens[4], { situacao: 'baixado', baixa_data: '2026-09-18', baixa_tipo: 'venda', baixa_valor: 12000, baixa_motivo: 'Vendido para recicladora (NF 4870), substituído por modelo maior' });
  DB.af_depreciacoes = []; DB.af_calculos = [];
  for (let mes = 1; mes <= 9; mes++) {
    const m = `2026-${String(mes).padStart(2, '0')}`, calc = { id: `ac-${mes}`, empresa_id: E, competencia: `${m}-01`, situacao: mes <= 8 ? 'fechado' : 'calculado', qtd: 0, total: 0, total_fiscal: 0, baixas: mes === 9 ? 1 : 0, pendencias: [],
      calculado_por: 'ana.souza@exemplo.com.br', calculado_em: `2026-${String(mes + 1).padStart(2, '0')}-03T12:00:00Z`, fechado_por: mes <= 8 ? 'renata@exemplo.com.br' : null };
    for (const b of DB.af_bens) {
      const k = DB.af_classes.find(x => x.id === b.classe_id); if (!k.deprecia) continue;
      const ini = b.data_aquisicao.slice(0, 7); if (m <= ini || (b.baixa_data && b.baixa_data.slice(0, 7) <= m)) continue;
      const ds = DB.af_depreciacoes.filter(d => d.bem_id === b.id), acum = b.deprec_inicial + ds.reduce((s2, d) => s2 + d.valor, 0), usados = b.meses_iniciais + ds.length;
      const rest = b.valor_aquisicao - acum, faltam = b.vida_util_meses - usados; if (rest <= 0) continue;
      const v = faltam <= 1 ? Math.round(rest * 100) / 100 : Math.round(rest / faltam * 100) / 100, vf = Math.round(Math.min(b.valor_aquisicao - acum, b.valor_aquisicao * b.taxa_fiscal / 1200) * 100) / 100;
      DB.af_depreciacoes.push({ id: DB.af_depreciacoes.length + 1, empresa_id: E, calculo_id: calc.id, bem_id: b.id, competencia: `${m}-01`, meses: 1, valor: v, acumulada: Math.round((acum + v) * 100) / 100, valor_fiscal: vf, centro_custo_id: b.centro_custo_id });
      calc.qtd++; calc.total = Math.round((calc.total + v) * 100) / 100; calc.total_fiscal = Math.round((calc.total_fiscal + vf) * 100) / 100;
    }
    DB.af_calculos.push(calc);
  }
  DB.af_movimentos = [{ id: 1, empresa_id: E, bem_id: 'ab-2', tipo: 'aquisicao', data: '2023-08-22', para: { valor: 298000, local: 'Extrusão' }, usuario: 'renata@exemplo.com.br', criado_em: '2026-11-07T10:00:00Z' },
    { id: 2, empresa_id: E, bem_id: 'ab-2', tipo: 'transferencia', data: '2026-06-10', de: { local: 'Extrusão', responsavel: null }, para: { local: 'Extrusão — linha 2', responsavel: 'Encarregado de produção' }, usuario: 'ana.souza@exemplo.com.br', criado_em: '2026-06-10T14:00:00Z' }];
  DB.af_inventarios = [{ id: 'ai-1', empresa_id: E, numero: 1, descricao: 'Inventário da produção 2026', data_inicio: '2026-10-29', filtro: {}, situacao: 'aberto', criado_por: 'renata@exemplo.com.br', criado_em: '2026-10-29T08:00:00Z' }];
  DB.af_inventario_itens = ['ab-1', 'ab-2', 'ab-3', 'ab-6', 'ab-8', 'ab-11'].map((b, i) => ({ id: `aii-${i}`, empresa_id: E, inventario_id: 'ai-1', bem_id: b, encontrado: true,
    local_encontrado: i === 3 ? 'Corte e solda' : DB.af_bens.find(x => x.id === b).local, estado: i === 4 ? 'regular' : 'bom', conferido_por: 'ana.souza@exemplo.com.br', conferido_em: `2026-10-29T0${8 + i}:15:00Z` }));
  DB.af_anexos = [{ id: 'aa-1', empresa_id: E, bem_id: 'ab-1', caminho: 'x/nf.pdf', nome: 'NF 30100 extrusora.pdf', tipo: 'nota', criado_por: 'renata@exemplo.com.br', criado_em: '2026-11-07T10:00:00Z' }];
  DB.af_ignorados = [];
  Object.assign(window.RPC, {
    af_candidatos: () => [
      { origem: 'nfe', ref_id: 'nfi-1', data: '2026-10-21', documento: 'NF 88214', fornecedor: 'SELADORAS DO NORDESTE LTDA', descricao: 'SELADORA PNEUMÁTICA DE FUNDO 800 MM', ncm: '84778010', quantidade: 1, valor: 46800, icms: 5616, ipi: 0, nota_id: 'nf-x', motivo: 'NCM de bem durável e valor unitário a partir do mínimo' },
      { origem: 'nfe', ref_id: 'nfi-2', data: '2026-10-08', documento: 'NF 1182', fornecedor: 'INFORMÁTICA EXEMPLO', descricao: 'MONITOR 27 POL', ncm: '85285200', quantidade: 4, valor: 6400, icms: 768, ipi: 0, nota_id: 'nf-y', motivo: 'NCM de bem durável e valor unitário a partir do mínimo' },
      { origem: 'maquina', ref_id: (DB.prod_maquinas || [])[3]?.id || 'pm-x', data: null, documento: (DB.prod_maquinas || [])[3]?.codigo || 'CS-01', descricao: (DB.prod_maquinas || [])[3]?.nome || 'CORTE E SOLDA 2', quantidade: 1, valor: null, motivo: 'Máquina da produção sem bem no imobilizado' },
      { origem: 'veiculo', ref_id: (DB.log_veiculos || [])[2]?.id || 'lv-x', data: null, documento: (DB.log_veiculos || [])[2]?.placa || 'QWE4R56', descricao: 'VUC BAÚ', quantidade: 1, valor: null, motivo: 'Veículo próprio sem bem no imobilizado' }],
    af_calcular: (a) => { const m = String(a.p_competencia).slice(0, 7), ds = DB.af_depreciacoes.filter(d => d.competencia.slice(0, 7) === m);
      return { competencia: a.p_competencia, qtd: ds.length || 12, total: ds.reduce((s2, d) => s2 + d.valor, 0) || 31876.45, total_fiscal: ds.reduce((s2, d) => s2 + d.valor_fiscal, 0) || 33980.12, baixas: 0, pendencias: [],
        classes: [{ classe: 'MAQ Máquinas e equipamentos industriais', qtd: 5, valor: 13621.31, fiscal: 13621.31 }, { classe: 'VCG Caminhões e veículos de carga', qtd: 2, valor: 13333.33, fiscal: 13333.33 }, { classe: 'INF Computadores e periféricos', qtd: 2, valor: 1161.67, fiscal: 1161.67 }] }; },
    contab_balancete_gerencial: () => [],
  });
}

// Cadastro pelas notas de entrada (SQL 085) — itens de compra, regras e prontidão FICTÍCIOS
{
  const fam = (c) => DB.est_familias.find(f => f.codigo === c);
  if (!fam('FERRAM')) DB.est_familias.push({ id: 'ef-ferram', empresa_id: E, codigo: 'FERRAM', nome: 'Ferramental (clichês, anilox, lâminas, facas)', tipo_sped: '10', ativo: true },
    { id: 'ef-naoest', empresa_id: E, codigo: 'NAOEST', nome: 'Não é estoque (energia, serviços, obras)', tipo_sped: '99', ativo: true });
  const R = [[10, 'NAOEST', ['2716'], [], 'Energia elétrica'], [12, 'NAOEST', [], ['SERVICO', 'MAO DE OBRA'], 'Serviços'], [20, 'FERRAM', ['8442'], ['CLICHE', 'ANILOX'], 'Ferramental'],
    [30, 'EPI', ['6403'], [' CA ', 'LUVA'], 'EPI'], [60, 'TINTA', ['3215', '3814'], ['TINTA', 'THINNER'], 'Tintas e solventes'], [70, 'MASTER', ['3206', '3812'], ['MASTER', 'MB '], 'Master e aditivos'],
    [75, 'EMBAL', ['4822', '3923'], ['TUBETE', 'STRETCH'], 'Embalagens'], [80, 'RESINA', ['3901', '3902'], [], 'Resinas (só pelo NCM)'], [110, 'PECA', ['84', '85', '40'], [], 'Peças'], [200, 'CONSUMO', [], [], 'Tudo o que sobrar']];
  DB.est_classif_regras = R.map(([ordem, f, ncm_prefixos, palavras, observacao], i) => ({ id: 'ecr-' + i, empresa_id: E, ordem, familia_id: fam(f).id, ncm_prefixos, palavras, valor_unit_min: null, observacao, ativo: true }));
  const I = [['11222333000155', 'PETROQUÍMICA EXEMPLO', 'P2022', 'PEBD 2022N SC 25KG', 'SC', '39011010', 3200, 612000], ['44555666000177', 'DISTRIBUIDORA DE RESINAS ALFA', '000881', 'POLIETILENO BAIXA DENSIDADE 2022N', 'KG', '39011090', 41000, 389500],
    ['11222333000155', 'PETROQUÍMICA EXEMPLO', 'P118', 'PELBD 118W BB 1.250 KG', 'BB', '39014000', 120, 1312000], ['44555666000177', 'DISTRIBUIDORA DE RESINAS ALFA', '000902', 'PEAD HF0144 SC 25KG', 'SC', '39012029', 2400, 514000],
    ['77888999000100', 'MASTERBATCH BETA', 'MB-BR', 'MB BRANCO 70% TIO2 SC 25KG', 'SC', '32061119', 300, 118000], ['77888999000100', 'MASTERBATCH BETA', 'AD-SL', 'MB DESLIZANTE BAIXA MIGRACAO', 'KG', '38123900', 1800, 46800],
    ['22333444000111', 'TINTAS GAMA', 'T-AZ', 'TINTA FLEXO AZUL REFLEX', 'KG', '32151100', 900, 61200], ['22333444000111', 'TINTAS GAMA', 'TH-1', 'THINNER FLEXO', 'L', '38140090', 2600, 33800],
    ['55666777000188', 'TUBETES DELTA', 'TB76', 'TUBETE PAPELAO 76MM X 1,5M', 'UN', '48221000', 4000, 22000], ['33444555000122', 'CLICHERIA EPSILON', 'CL-901', '(006970) CLICHE 1.14 DIGITAL SACO CAFE', 'UN', '84425000', 6, 9600],
    ['66777888000133', 'ROLAMENTOS ZETA', '6205ZZ', 'ROLAMENTO 6205 ZZ', 'PC', '84821010', 40, 1480], ['88999000000144', 'EPI ETA', 'LV-12', 'LUVA NITRILICA CA 12254', 'PAR', '40151900', 200, 1900],
    ['99000111000155', 'DISTRIBUIDORA DE ENERGIA', 'ENE', 'ENERGIA ELETRICA', 'KWH', '27160000', 98000, 81500], ['10203040000199', 'MANUTENÇÃO TETA', 'MO-1', 'MAO DE OBRA', 'UN', '00000000', 1, 2400]];
  window.RPC.produto_depara_pendente = () => I.map(([emit_doc, emit_nome, codigo_fornecedor, descricao, unidade, ncm, quantidade, valor]) => ({ emit_doc, emit_nome, codigo_fornecedor, descricao, unidade, ncm, quantidade, valor, notas: 3, ultima: '2026-10-20' }));
  window.RPC.est_prontidao = () => ({ resumo: [{ sentido: 'entrada', resultado: 'sem_produto', itens: 1180, valor: 3204000 }, { sentido: 'entrada', resultado: 'nao_movimenta', itens: 42, valor: 84000 }, { sentido: 'entrada', resultado: 'sem_regra', itens: 26, valor: 91000 },
      { sentido: 'saida', resultado: 'ok', itens: 2480, valor: 7860000 }, { sentido: 'saida', resultado: 'sem_produto', itens: 12, valor: 18000 }],
    cfops_sem_regra: [{ sentido: 'entrada', cfop: '1252', itens: 18, valor: 81500, exemplo: 'ENERGIA ELETRICA' }, { sentido: 'entrada', cfop: '1910', itens: 8, valor: 9500, exemplo: 'BONIFICAÇÃO MB BRANCO' }], sem_local: [] });
  // espelho do Iniflex com linhas ainda sem produto (para a sugestão do código)
  const esp = [...(DB.estoque_espelhos || [])].sort((x, y) => y.data_ref.localeCompare(x.data_ref))[0];   // linhas novas no espelho mais recente
  if (esp) DB.estoque_espelho_itens = (DB.estoque_espelho_itens || []).concat([['MP0457', 'PEBD 2022N', 'KG', 18400], ['MP0460', 'PELBD 118W', 'KG', 32500], ['MP0471', 'PEAD HF0144', 'KG', 9100], ['AD0102', 'MB BRANCO 70% TIO2', 'KG', 1200]]
    .map(([codigo, descricao, unidade, quantidade]) => ({ id: id('ei'), empresa_id: E, espelho_id: esp.id, produto_id: null, codigo, descricao, deposito: 'ALMOX', unidade, quantidade })));
}

// Manutenção industrial (SQL 086) — equipamentos, planos, OS, horas e peças FICTÍCIOS (datas relativas a hoje)
{
  const agora = Date.now(), H = (h) => new Date(agora - h * 3600000).toISOString(), D0 = (d) => new Date(agora - d * 86400000).toISOString().slice(0, 10);
  const pm = DB.prod_maquinas, cc = (n) => DB.centros_custo.find(c => c.nome === n)?.id;
  DB.man_parametros = [{ empresa_id: E, custo_hora: 62.5, tolerancia_pct: 10, antecedencia_dias: 7, horas_dia: 24, abrir_os_pela_parada: true }];
  DB.man_equipamentos = [
    ...pm.map((m, i) => ({ id: 'me-' + (i + 1), empresa_id: E, codigo: m.codigo, nome: m.nome, tipo: 'maquina', maquina_id: m.id, setor_id: m.setor_id, centro_custo_id: cc(i === 3 ? 'CORTE E SOLDA' : 'EXTRUSÃO'), criticidade: i < 3 ? 'A' : 'B',
      local: DB.prod_setores.find(s => s.id === m.setor_id)?.nome, fabricante: ['CARNEVALLI', 'RULLI STANDARD', 'BOBST', 'MAQPLAS'][i], modelo: ['CHD 65', 'RS 70', 'F&K 20SIX', 'CS 800'][i], ano: [2016, 2019, 2021, 2014][i],
      situacao: i === 1 ? 'em_manutencao' : 'operando', bem_id: (DB.af_bens || [])[i]?.id || null })),
    { id: 'me-5', empresa_id: E, codigo: 'UT-COMP1', nome: 'COMPRESSOR DE PARAFUSO 40 HP', tipo: 'utilidade', criticidade: 'A', local: 'Casa de máquinas', fabricante: 'SCHULZ', modelo: 'SRP 4040', horimetro: 18420, horimetro_em: D0(3), situacao: 'operando', centro_custo_id: cc('EXTRUSÃO') },
    { id: 'me-6', empresa_id: E, codigo: 'UT-CHIL1', nome: 'CHILLER DE ÁGUA GELADA', tipo: 'utilidade', criticidade: 'B', local: 'Casa de máquinas', horimetro: 9310, horimetro_em: D0(10), situacao: 'operando' },
    { id: 'me-7', empresa_id: E, codigo: 'MV-EMP1', nome: 'EMPILHADEIRA ELÉTRICA 2,5 T', tipo: 'movimentacao', criticidade: 'C', local: 'Expedição', horimetro: 6120, horimetro_em: D0(5), situacao: 'operando' }];
  const HORAS = { 'me-1': 6480, 'me-2': 5210, 'me-3': 4390, 'me-4': 3820, 'me-5': 18420, 'me-6': 9310, 'me-7': 6120 };
  DB.man_falhas = [['MEC-01', 'Rolamento danificado', 'mecanica'], ['MEC-02', 'Correia rompida ou patinando', 'mecanica'], ['MEC-03', 'Vazamento de óleo no redutor', 'lubrificacao'], ['ELE-01', 'Resistência queimada', 'eletrica'],
    ['ELE-02', 'Termopar com defeito', 'instrumentacao'], ['ELE-03', 'Inversor de frequência em falha', 'eletronica'], ['PNE-01', 'Vazamento de ar comprimido', 'pneumatica'], ['HID-01', 'Bomba hidráulica sem pressão', 'hidraulica'],
    ['OPE-01', 'Ajuste incorreto pelo operador', 'operacional'], ['MEC-04', 'Faca de corte gasta', 'mecanica']].map(([codigo, nome, categoria], i) => ({ id: 'mf-' + (i + 1), empresa_id: E, codigo, nome, categoria, ativo: true }));
  DB.man_planos = [
    { id: 'mpl-1', equipamento_id: 'me-1', nome: 'Lubrificação do redutor e mancais', tipo: 'lubrificacao', a_cada_dias: 15, ultima_data: D0(18), checklist: ['Verificar nível de óleo do redutor', 'Engraxar mancais do puxador', 'Conferir vazamentos'], exige_parada: false },
    { id: 'mpl-2', equipamento_id: 'me-1', nome: 'Revisão das resistências e termopares', tipo: 'preventiva', a_cada_horas: 2000, ultima_horas: 4620, ultima_data: D0(80), checklist: ['Medir corrente de cada zona', 'Reapertar terminais', 'Testar termopares'], duracao_h: 4 },
    { id: 'mpl-3', equipamento_id: 'me-2', nome: 'Troca de correias do motor principal', tipo: 'preventiva', a_cada_horas: 3000, ultima_horas: 2400, ultima_data: D0(150), checklist: ['Trocar jogo de correias', 'Alinhar polias'] },
    { id: 'mpl-4', equipamento_id: 'me-3', nome: 'Limpeza e inspeção dos anilox', tipo: 'inspecao', a_cada_dias: 30, ultima_data: D0(12), checklist: ['Lavar anilox', 'Inspecionar células no microscópio', 'Registrar volume'] },
    { id: 'mpl-5', equipamento_id: 'me-5', nome: 'Troca de óleo e filtros do compressor', tipo: 'preventiva', a_cada_horas: 4000, ultima_horas: 14200, a_cada_dias: 180, ultima_data: D0(170), checklist: ['Trocar óleo', 'Trocar filtro de ar', 'Trocar separador', 'Drenar condensado'] },
    { id: 'mpl-6', equipamento_id: 'me-7', nome: 'Inspeção de segurança da empilhadeira', tipo: 'inspecao', a_cada_dias: 30, ultima_data: D0(20), checklist: ['Freios', 'Garfos e corrente', 'Bateria', 'Buzina e luzes'] }]
    .map(p => ({ empresa_id: E, a_cada_dias: null, a_cada_horas: null, ultima_horas: null, pecas: [], exige_parada: true, ativo: true, ...p }));
  if (!DB.produtos.some(p => p.codigo === 'PC-6205')) DB.produtos.push(...[['PC-6205', 'ROLAMENTO 6205 ZZ', 'PC'], ['PC-RES1', 'RESISTÊNCIA COLEIRA 1500W', 'PC'], ['PC-COR1', 'CORREIA B-62', 'PC'], ['PC-OLE1', 'ÓLEO REDUTOR ISO 220', 'L'], ['PC-FIL1', 'FILTRO DE AR COMPRESSOR', 'PC']]
    .map(([codigo, descricao, unidade]) => ({ id: 'pr-' + codigo, empresa_id: E, codigo, descricao, tipo: 'peca_manutencao', unidade, ativo: true, origem: 'manual' })));
  // OS: [equip, tipo, prio, situacao, descricao, horas atrás (abertura), duração h (parada), falha, solução, plano]
  const OS = [
    ['me-2', 'corretiva', 'emergencia', 'em_execucao', 'Motor principal desarmando com 15 min de operação', 5, null, 'ELE-03', null], ['me-3', 'corretiva', 'alta', 'aguardando_peca', 'Vazamento de óleo no redutor do desbobinador', 96, null, 'MEC-03', null],
    ['me-1', 'lubrificacao', 'media', 'aberta', 'Lubrificação do redutor e mancais', 30, null, null, null, 'mpl-1'], ['me-5', 'preventiva', 'media', 'programada', 'Troca de óleo e filtros do compressor', 50, null, null, null, 'mpl-5'],
    ['me-4', 'corretiva', 'media', 'solicitada', 'Solda falhando no lado esquerdo do saco', 2, null, null, null], ['me-7', 'corretiva', 'baixa', 'aberta', 'Buzina não funciona', 70, null, null, null],
    ['me-1', 'corretiva', 'emergencia', 'concluida', 'Zona 3 não aquece', 300, 6.5, 'ELE-01', 'Troca da resistência coleira da zona 3'], ['me-1', 'corretiva', 'alta', 'concluida', 'Barulho no mancal do puxador', 620, 3, 'MEC-01', 'Troca do rolamento 6205'],
    ['me-2', 'corretiva', 'alta', 'concluida', 'Correia patinando, perda de velocidade', 450, 4, 'MEC-02', 'Troca do jogo de correias B-62'], ['me-3', 'corretiva', 'media', 'concluida', 'Registro de cor saindo do lugar', 800, 1.5, 'OPE-01', 'Ajuste do registro e treinamento do operador'],
    ['me-2', 'corretiva', 'emergencia', 'concluida', 'Termopar da zona 2 marcando 0 °C', 1100, 5, 'ELE-02', 'Troca do termopar tipo J'], ['me-5', 'corretiva', 'alta', 'concluida', 'Pressão de ar caindo na linha', 900, 2.5, 'PNE-01', 'Reparo de vazamento na conexão'],
    ['me-4', 'corretiva', 'media', 'concluida', 'Faca não corta o filme', 1300, 2, 'MEC-04', 'Troca da faca de corte'], ['me-1', 'corretiva', 'alta', 'concluida', 'Resistência da zona 5 em curto', 1600, 7, 'ELE-01', 'Troca da resistência e do fusível'],
    ['me-1', 'lubrificacao', 'media', 'concluida', 'Lubrificação do redutor e mancais', 440, null, null, 'Feito conforme checklist', 'mpl-1'], ['me-3', 'inspecao', 'media', 'concluida', 'Limpeza e inspeção dos anilox', 290, null, null, 'Anilox 360 com 12% de entupimento', 'mpl-4'],
    ['me-7', 'inspecao', 'media', 'concluida', 'Inspeção de segurança da empilhadeira', 480, null, null, 'Sem ocorrências', 'mpl-6'], ['me-1', 'preventiva', 'media', 'concluida', 'Revisão das resistências e termopares', 1920, 4, null, 'Zonas 1 a 6 medidas, terminais reapertados', 'mpl-2'],
    ['me-6', 'corretiva', 'media', 'concluida', 'Chiller sem refrigerar', 700, null, 'HID-01', 'Limpeza do condensador'], ['me-2', 'melhoria', 'baixa', 'concluida', 'Instalar proteção na correia', 1000, null, null, 'Proteção instalada']];
  DB.man_ordens = OS.map(([eq, tipo, prioridade, situacao, descricao, ha, dur, fa, sol, plano], i) => {
    const conc = situacao === 'concluida', ab = H(ha), fim = conc ? H(ha - (dur || 3) - 1) : null, parou = dur != null || (situacao === 'em_execucao' && prioridade === 'emergencia');
    return { id: 'mo-' + (i + 1), empresa_id: E, numero: 101 + OS.length - i, equipamento_id: eq, tipo, prioridade, situacao, descricao, origem: plano ? 'plano' : i === 0 ? 'parada' : 'solicitacao', plano_id: plano || null,
      solicitante: ['ana.paula@exemplo.com.br', 'jose.carlos@exemplo.com.br'][i % 2], solicitada_em: ab, atualizado_em: situacao === 'aguardando_peca' ? H(90) : ab, responsavel: situacao === 'solicitada' ? null : ['Marcos Lima', 'Paulo Souza'][i % 2],
      inicio: conc || situacao === 'em_execucao' ? H(ha - 0.5) : null, fim, maquina_parou: parou, parada_inicio: parou ? ab : null, parada_fim: parou && conc ? H(ha - dur) : null,
      falha_id: fa ? DB.man_falhas.find(f => f.codigo === fa).id : null, causa: conc && fa ? 'Desgaste natural / fim de vida útil' : null, solucao: sol,
      vence_em: plano ? D0(Math.round(ha / 24) - 7) : null, programada_para: situacao === 'programada' ? D0(-2) : null, valor_terceiros: i === 11 ? 480 : i === 18 ? 1250 : 0, favorecido_id: null,
      checklist: plano ? DB.man_planos.find(p => p.id === plano).checklist.map((item, k) => ({ item, ok: conc ? true : k === 0 ? true : null, obs: null })) : [], concluida_por: conc ? 'marcos@exemplo.com.br' : null };
  });
  DB.man_os_horas = DB.man_ordens.filter(o => o.inicio).map((o, i) => ({ id: 9000 + i, empresa_id: E, ordem_id: o.id, tecnico: o.responsavel, data: o.inicio.slice(0, 10), horas: [3, 2, 4.5, 1.5, 5, 2, 2.5, 6, 1, 1.5, 1, 4, 2, 1][i % 14], custo_hora: 62.5, descricao: null }));
  const PC = [['mo-7', 'PC-RES1', 1, 386], ['mo-8', 'PC-6205', 2, 74], ['mo-9', 'PC-COR1', 4, 212], ['mo-14', 'PC-RES1', 1, 386], ['mo-15', 'PC-OLE1', 4, 168], ['mo-1', 'PC-6205', 1, 37]];
  DB.man_os_pecas = PC.map(([ordem_id, p, quantidade, custo], i) => ({ id: 'mop-' + i, empresa_id: E, ordem_id, produto_id: 'pr-' + p, quantidade, custo, movimento_id: i % 2 ? 'em-x' + i : null, situacao: 'consumida', criado_em: H(10) }));
  DB.man_leituras = [{ id: 1, empresa_id: E, equipamento_id: 'me-5', data: D0(3), horimetro: 18420 }, { id: 2, empresa_id: E, equipamento_id: 'me-5', data: D0(33), horimetro: 17910 }];
  DB.man_anexos = [{ id: 'man-a1', empresa_id: E, ordem_id: 'mo-2', caminho: 'x/vazamento.jpg', nome: 'vazamento-redutor.jpg', tipo: 'foto' }];
  Object.assign(window.RPC, {
    man_horas_maquina: (a) => HORAS[a.p_equipamento] ?? 0, man_gerar_preventivas: () => 2, man_configurar: () => ({ equipamentos: 0, falhas: 0 }),
    man_consumir_peca: () => 'mop-novo', man_estornar_peca: () => null,
  });
}

// Qualidade (SQL 087) — planos, amostragem, inspeções, RNC e bloqueios FICTÍCIOS (datas relativas a hoje)
{
  const agora = Date.now(), H = (h) => new Date(agora - h * 3600000).toISOString(), D0 = (d) => new Date(agora - d * 86400000).toISOString().slice(0, 10);
  const lc = (c) => DB.est_locais.find(l => l.codigo === c)?.id, P = (c) => DB.produtos.find(p => p.codigo === c), FV = (n) => DB.favorecidos.find(f => f.nome.startsWith(n))?.id;
  if (!lc('REP')) DB.est_locais.push({ id: 'el-rep', empresa_id: E, codigo: 'REP', nome: 'Reprovado (não conforme, aguardando disposição)', finalidade: 'quarentena', posse: 'propria', controla_saldo: true, compoe_custo: true, permite_negativo: false, papeis: null, ordem: 125, ativo: true });
  DB.qual_parametros = [{ empresa_id: E, inspecionar_recebimento: true, local_quarentena_id: lc('QUA'), local_reprovado_id: lc('REP'), prazo_horas: 24, papeis_decisao: ['admin', 'diretor', 'financeiro'], meta_aprovacao_pct: 95, prazo_rnc_dias: 15 }];
  DB.qual_amostragem = [[2, 8, 2], [9, 15, 3], [16, 25, 5], [26, 50, 8], [51, 90, 13], [91, 150, 20], [151, 280, 32], [281, 500, 50], [501, 1200, 80], [1201, 3200, 125], [3201, 10000, 200], [10001, 35000, 315], [35001, 150000, 500], [150001, 500000, 800], [500001, null, 1250]]
    .map(([lote_min, lote_max, amostra], i) => ({ id: 'qa-' + i, empresa_id: E, lote_min, lote_max, amostra, ac: 0, re: 1 }));
  const C = (nome, tipo, unidade, nominal, min, max, metodo, critica = false) => ({ nome, tipo, unidade, nominal, min, max, metodo, critica });
  DB.qual_planos = [
    { id: 'qp-1', nome: 'Recebimento de resina PEBD', etapa: 'recebimento', produto_id: P('MP-001').id, amostragem: 'fixa', amostra_fixa: 3, exige_laudo: true, instrucoes: 'Coletar 1 amostra a cada 10 sacos; conferir o laudo do lote (MFI e densidade) com a NF.',
      caracteristicas: [C('Índice de fluidez (MFI)', 'medida', 'g/10min', 2.0, 1.8, 2.2, 'plastômetro 190 °C / 2,16 kg', true), C('Densidade', 'medida', 'g/cm³', 0.922, 0.919, 0.925, 'coluna de gradiente'), C('Umidade', 'medida', '%', null, null, 0.05, 'termobalança'), C('Contaminação / pontos pretos', 'atributo', null, null, null, null, 'visual em 1 kg')] },
    { id: 'qp-2', nome: 'Recebimento de master branco', etapa: 'recebimento', produto_id: P('MP-002').id, amostragem: 'tabela', exige_laudo: true,
      caracteristicas: [C('Teor de TiO2', 'medida', '%', 70, 68, 72, 'calcinação'), C('Embalagem íntegra', 'atributo')] },
    { id: 'qp-3', nome: 'Liberação de setup — saco PEBD', etapa: 'processo', produto_id: P('PA-100').id, amostragem: 'fixa', amostra_fixa: 5, liberacao_primeira: true, instrucoes: 'Medir a espessura em 5 pontos da largura no primeiro metro da bobina; teste de solda com 3 sacos.',
      caracteristicas: [C('Espessura', 'medida', 'µm', 100, 95, 105, 'micrômetro', true), C('Largura', 'medida', 'mm', 400, 398, 402, 'trena'), C('Tratamento corona', 'medida', 'dyn/cm', 40, 38, null, 'caneta de dyna'), C('Solda', 'atributo', null, null, null, null, 'tração manual')] },
    { id: 'qp-4', nome: 'Inspeção final — saco PEBD', etapa: 'final', produto_id: P('PA-100').id, amostragem: 'tabela',
      caracteristicas: [C('Dimensões', 'atributo'), C('Impressão / registro', 'atributo'), C('Contagem por pacote', 'atributo')] }]
    .map(p => ({ empresa_id: E, familia_id: null, setor_id: null, amostra_fixa: null, exige_laudo: false, liberacao_primeira: false, instrucoes: null, ativo: true, criado_em: H(2000), ...p }));
  // lote novo na quarentena (NF de resina recebida hoje)
  const lq = { id: 'lt-q1', empresa_id: E, produto_id: P('MP-001').id, codigo: 'NF55188-1', lote_fornecedor: 'BRK 7911', origem: 'compra', bloqueado: false };
  const lb = DB.est_lotes.find(l => l.codigo === 'L-2610-02'); if (lb) Object.assign(lb, { bloqueado: true, bloqueio_motivo: 'Reclamação de cliente: gel no filme (RNC 4)' });
  DB.est_lotes.push(lq);
  DB.est_saldos.push({ id: 'ss-q1', empresa_id: E, produto_id: lq.produto_id, local_id: lc('QUA'), lote_id: lq.id, quantidade: 12500, valor: 146875, ultimo_movimento: D0(0) },
    { id: 'ss-q2', empresa_id: E, produto_id: P('MP-002').id, local_id: lc('QUA'), lote_id: null, quantidade: 600, valor: 12480, ultimo_movimento: D0(1) },
    { id: 'ss-r1', empresa_id: E, produto_id: P('MP-001').id, local_id: lc('REP'), lote_id: null, quantidade: 500, valor: 5875, ultimo_movimento: D0(9) });
  const ops = DB.prod_ordens || [], op1 = ops[0]?.id, op2 = ops[1]?.id;
  const R = (vals) => Object.entries(vals).map(([nome, v]) => Array.isArray(v) ? { nome, valores: v } : { nome, defeitos: v });
  const resina = (mfi, d, u, cont) => R({ 'Índice de fluidez (MFI)': mfi, Densidade: d, Umidade: u, 'Contaminação / pontos pretos': cont });
  const IN = [ // [etapa, origem, plano, produto, qtd, un, situacao, horas atrás, fornecedor, resultados, motivo, ref]
    ['recebimento', 'nfe', 'qp-1', 'MP-001', 12500, 'KG', 'pendente', 3, 'RESINAS', [], null, 'NF 55188 · RESINAS DO BRASIL S.A.', { movimento_id: 'mv-q1', local_destino_id: lc('MP'), lote_id: lq.id }],
    ['recebimento', 'nfe', 'qp-2', 'MP-002', 600, 'KG', 'em_inspecao', 30, 'EMBALAGENS', R({ 'Teor de TiO2': [70.4, 69.8], 'Embalagem íntegra': 0 }), null, 'NF 3321 · EMBALAGENS PRIMAVERA LTDA', { movimento_id: 'mv-q2', local_destino_id: lc('MP'), laudo_ok: false }],
    ['processo', 'liberacao', 'qp-3', 'PA-100', 118, 'KG', 'pendente', 1, null, [], null, null, { ordem_id: op1, lote_texto: 'B1204-001', prazo: new Date(agora + 3600000).toISOString() }],
    ['recebimento', 'nfe', 'qp-1', 'MP-001', 12000, 'KG', 'aprovada', 700, 'RESINAS', resina([2.01, 1.98, 2.05], [0.921, 0.922, 0.922], [0.02, 0.03, 0.02], 0), null, 'NF 55031 · RESINAS DO BRASIL S.A.', { laudo_ok: true }],
    ['recebimento', 'nfe', 'qp-1', 'MP-001', 10000, 'KG', 'aprovada', 450, 'RESINAS', resina([1.95, 2.0, 1.97], [0.920, 0.921, 0.921], [0.03, 0.03, 0.04], 0), null, 'NF 55102 · RESINAS DO BRASIL S.A.', { laudo_ok: true }],
    ['recebimento', 'nfe', 'qp-1', 'MP-001', 5000, 'KG', 'aprovada_concessao', 220, 'RESINAS', resina([2.18, 2.24, 2.21], [0.922, 0.923, 0.922], [0.04, 0.05, 0.04], 0), 'MFI 2,24 numa amostra; aprovado para a linha de sacos grossos (e-mail do PCP)', 'NF 55150 · RESINAS DO BRASIL S.A.', { laudo_ok: true, qtd_aprovada: 5000, qtd_reprovada: 0 }],
    ['recebimento', 'nfe', 'qp-1', 'MP-001', 2500, 'KG', 'reprovada', 216, 'RESINAS', resina([2.6, 2.7, 2.65], [0.922, 0.922, 0.923], [0.12, 0.10, 0.11], 2), 'MFI 2,7 (máx. 2,2) e umidade 0,12% (máx. 0,05%)', 'NF 55161 · RESINAS DO BRASIL S.A.', { laudo_ok: false, qtd_aprovada: 2000, qtd_reprovada: 500 }],
    ['recebimento', 'nfe', 'qp-2', 'MP-002', 1200, 'KG', 'aprovada', 520, 'EMBALAGENS', R({ 'Teor de TiO2': [70.1, 70.3, 69.9], 'Embalagem íntegra': 0 }), null, 'NF 3290 · EMBALAGENS PRIMAVERA LTDA', { laudo_ok: true }],
    ['recebimento', 'nfe', 'qp-2', 'MP-002', 800, 'KG', 'reprovada', 330, 'EMBALAGENS', R({ 'Teor de TiO2': [66.2, 66.8, 67.0], 'Embalagem íntegra': 1 }), 'TiO2 66% (mín. 68%) e um saco rasgado', 'NF 3305 · EMBALAGENS PRIMAVERA LTDA', { laudo_ok: true, qtd_aprovada: 0, qtd_reprovada: 800 }],
    ['processo', 'liberacao', 'qp-3', 'PA-100', 120, 'KG', 'aprovada', 300, null, R({ Espessura: [99, 101, 100, 102, 98], Largura: [400, 401], 'Tratamento corona': [42], Solda: 0 }), null, null, { ordem_id: op2, lote_texto: 'B1205-001' }],
    ['processo', 'liberacao', 'qp-3', 'PA-100', 115, 'KG', 'reprovada', 160, null, R({ Espessura: [91, 93, 92, 96, 94], Largura: [400, 400], 'Tratamento corona': [36], Solda: 1 }), 'Espessura 91 µm (mín. 95) e corona 36 dyn — reajustar a matriz', null, { ordem_id: op1, lote_texto: 'B1204-000' }],
    ['processo', 'liberacao', 'qp-3', 'PA-100', 122, 'KG', 'aprovada', 150, null, R({ Espessura: [100, 101, 99, 100, 102], Largura: [401, 400], 'Tratamento corona': [41], Solda: 0 }), null, null, { ordem_id: op1, lote_texto: 'B1204-000B' }],
    ['final', 'op', 'qp-4', 'PA-100', 1800, 'KG', 'aprovada', 240, null, R({ Dimensões: 0, 'Impressão / registro': 0, 'Contagem por pacote': 0 }), null, null, { ordem_id: ops[3]?.id }],
    ['final', 'op', 'qp-4', 'PA-100', 4800, 'KG', 'aprovada', 90, null, R({ Dimensões: 0, 'Impressão / registro': 1, 'Contagem por pacote': 0 }), null, null, { ordem_id: op2 }]];
  DB.qual_inspecoes = IN.map(([etapa, origem, plano_id, cod, quantidade, unidade, situacao, ha, forn, resultados, motivo, ref, extra], k) => {
    const dec = ['aprovada', 'aprovada_concessao', 'reprovada'].includes(situacao), am = plano_id === 'qp-1' ? [3, 0, 1] : plano_id === 'qp-3' ? [5, 0, 1] : plano_id === 'qp-2' ? [quantidade > 1200 ? 125 : 80, 1, 2] : [125, 1, 2];
    return { id: 'qi-' + (k + 1), empresa_id: E, numero: 40 + IN.length - k, etapa, origem, plano_id, produto_id: P(cod).id, quantidade, unidade, amostra: am[0], ac: am[1], re: am[2], situacao, resultados,
      defeitos: 0, fornecedor_id: forn ? FV(forn) : null, observacao: ref, motivo, criado_em: H(ha), atualizado_em: H(ha - 2), prazo: H(ha - 24), inspetor: situacao === 'pendente' ? null : 'Carla Mendes',
      inspecionada_em: situacao === 'pendente' ? null : H(ha - 2), decidida_em: dec ? H(ha - 3) : null, decidida_por: dec ? 'renata@exemplo.com.br' : null,
      qtd_aprovada: dec ? (situacao === 'reprovada' ? 0 : quantidade) : null, qtd_reprovada: dec ? (situacao === 'reprovada' ? quantidade : 0) : null, laudo_ok: null, lote_id: null, movimento_id: null, local_destino_id: null, ...extra };
  });
  DB.qual_inspecoes[0].prazo = new Date(agora + 21 * 3600000).toISOString();
  DB.qual_inspecoes[1].prazo = H(6);
  const RN = [
    ['fornecedor', 'qi-7', 'MP-001', 'RESINAS', 'Inspeção 34 reprovada: MFI 2,7 (máx. 2,2) e umidade 0,12% (máx. 0,05%)', 500, 'alta', 'devolver_fornecedor', null, 'acao', 210, 0,
      ['Resina chegou úmida', 'Sacos armazenados ao tempo no fornecedor', 'Falta de cobertura no pátio do distribuidor'], 'Armazenagem do distribuidor sem proteção', 'Exigir laudo de umidade por lote e inspeção do pátio do distribuidor', 'Marcos (Compras)', 4],
    ['fornecedor', 'qi-9', 'MP-002', 'EMBALAGENS', 'Inspeção 32 reprovada: TiO2 66% (mín. 68%) e um saco rasgado', 800, 'media', 'devolver_fornecedor', H(300), 'verificacao', 335, 380,
      ['Teor de TiO2 abaixo', 'Lote produzido com outra carga mineral'], 'Troca de matéria-prima no fornecedor sem aviso', 'Fornecedor passou a enviar o laudo com o teor por lote', 'Marcos (Compras)', -5],
    ['processo', 'qi-11', 'PA-100', null, 'Liberação reprovada: espessura 91 µm (mín. 95) e corona 36 dyn', 115, 'media', 'reclassificar', H(158), 'encerrada', 162, 120,
      ['Espessura baixa no setup', 'Matriz descentralizada', 'Parafuso de centragem frouxo'], 'Parafuso de centragem da matriz frouxo', 'Incluir o reaperto da matriz no checklist de setup', 'Paulo (Extrusão)', -2, 'eficaz'],
    ['cliente', null, 'PA-100', 'SUPERMERCADOS', 'Cliente reclamou de gel (pontos duros) no saco 40x60 da NF 9026', 320, 'alta', 'pendente', null, 'em_analise', 48, 0, [], null, null, 'Carla (Qualidade)', 10]];
  DB.qual_rnc = RN.map(([origem, insp, cod, forn, descricao, quantidade, gravidade, disposicao, exec, situacao, ha, custo, porques, causa, acao_corretiva, responsavel, prazoDias, eficacia], k) => ({
    id: 'qr-' + (k + 1), empresa_id: E, numero: k + 1, origem, inspecao_id: insp, produto_id: P(cod).id, favorecido_id: forn ? FV(forn) : null, descricao, quantidade, unidade: 'KG', gravidade, disposicao,
    disposicao_executada_em: exec, situacao, aberta_em: H(ha), aberta_por: 'carla@exemplo.com.br', custo, porques, causa, acao_corretiva, responsavel, prazo: D0(-prazoDias), eficacia: eficacia || null,
    acao_imediata: k === 3 ? 'Lote L-2610-02 bloqueado; inspeção 100% do estoque do produto' : 'Material segregado no local Reprovado', encerrada_em: situacao === 'encerrada' ? H(30) : null }));
  DB.prod_bobinas = (DB.prod_bobinas || []).concat([
    { id: 'pb-q1', empresa_id: E, codigo: 'B1204-001', ordem_id: op1, peso_kg: 118, situacao: 'estoque', qualidade: 'bloqueada', qual_inspecao_id: 'qi-3', criado_em: H(1) },
    { id: 'pb-q2', empresa_id: E, codigo: 'B1204-002', ordem_id: op1, peso_kg: 121, situacao: 'estoque', qualidade: 'bloqueada', qual_inspecao_id: 'qi-3', criado_em: H(0.5) },
    { id: 'pb-q3', empresa_id: E, codigo: 'B1198-014', ordem_id: op2, peso_kg: 96, situacao: 'estoque', qualidade: 'bloqueada', qual_inspecao_id: null, criado_em: H(50) }]);
  DB.qual_bloqueios = [
    { id: 1, empresa_id: E, tipo: 'lote', lote_id: lb?.id, acao: 'bloqueio', motivo: 'Reclamação de cliente: gel no filme (RNC 4)', usuario: 'carla@exemplo.com.br', criado_em: H(47) },
    { id: 2, empresa_id: E, tipo: 'bobina', bobina_id: 'pb-q3', acao: 'bloqueio', motivo: 'Suspeita de solda fraca (mesma OP da reclamação)', usuario: 'carla@exemplo.com.br', criado_em: H(46) },
    { id: 3, empresa_id: E, tipo: 'bobina', bobina_id: null, acao: 'liberacao', motivo: 'Inspeção 30', usuario: 'renata@exemplo.com.br', criado_em: H(147) },
    { id: 4, empresa_id: E, tipo: 'bobina', bobina_id: null, acao: 'reprovacao', motivo: 'Inspeção 30', usuario: 'renata@exemplo.com.br', criado_em: H(157) }];
  DB.qual_anexos = [{ id: 'qx-1', empresa_id: E, inspecao_id: 'qi-1', caminho: 'x/laudo.pdf', nome: 'laudo-BRK7911.pdf', tipo: 'laudo', criado_em: H(2) }];
  Object.assign(window.RPC, { qual_decidir: (a) => ({ situacao: a.p_decisao, rnc_id: a.p_decisao === 'reprovada' ? 'qr-x' : null }), qual_dispor: () => 'executada', qual_bloquear: () => 'bloqueado',
    qual_gerar_recebimento: () => 0, qual_configurar: () => ({ faixas: 0 }) });
}

// Casa de Tintas (SQL 088) — insumos, cores, receitas, ordens, pesagens e sobras FICTÍCIOS (datas relativas a hoje)
{
  const agora = Date.now(), H = (h) => new Date(agora - h * 3600000).toISOString(), D0 = (d) => new Date(agora - d * 86400000).toISOString().slice(0, 10);
  const lc = (c) => DB.est_locais.find(l => l.codigo === c)?.id, fam = DB.est_familias.find(f => f.codigo === 'TINTA');
  if (!lc('TIN')) DB.est_locais.push({ id: 'el-tin', empresa_id: E, codigo: 'TIN', nome: 'Casa de tintas (tinta pronta e sobras)', finalidade: 'processo', posse: 'propria', controla_saldo: true, compoe_custo: true, permite_negativo: false, papeis: null, ordem: 40, ativo: true });
  const INS = [['TB-AZ', 'TINTA BASE AZUL NC', 21.4], ['TB-VM', 'TINTA BASE VERMELHA NC', 23.9], ['TB-BR', 'TINTA BASE BRANCA TIO2 NC', 18.2], ['PG-AZ', 'PIGMENTO CONCENTRADO AZUL 15:3', 58.0], ['PG-VM', 'PIGMENTO CONCENTRADO VERMELHO 57:1', 64.5],
    ['PG-PT', 'PIGMENTO CONCENTRADO PRETO', 41.0], ['VZ-NC', 'VERNIZ NITROCELULOSE', 16.8], ['SV-AC', 'SOLVENTE ACETATO DE ETILA', 7.9], ['SV-AL', 'SOLVENTE ÁLCOOL ETÍLICO', 5.6], ['RT-01', 'RETARDADOR', 12.3]];
  for (const [codigo, descricao] of INS) if (!DB.produtos.some(p => p.codigo === codigo)) DB.produtos.push({ id: 'pr-' + codigo, empresa_id: E, codigo, descricao, tipo: 'tinta_solvente', unidade: 'KG', ativo: true, origem: 'manual', familia_id: fam?.id, local_padrao_id: lc('INS'), controla_lote: false });
  const tp = (c, n) => ({ id: 'pr-TP-' + c, empresa_id: E, codigo: 'TP-' + c, descricao: 'TINTA PRONTA ' + n, tipo: 'tinta_solvente', unidade: 'KG', ativo: true, origem: 'manual', familia_id: fam?.id, local_padrao_id: lc('TIN'), controla_lote: true });
  DB.produtos.push(tp('AZ286', 'AZUL 286'), tp('VM485', 'VERMELHO 485'), tp('BR01', 'BRANCO OPACO'));
  DB.est_custos = (DB.est_custos || []).concat(INS.map(([c, , cu]) => ({ produto_id: 'pr-' + c, empresa_id: E, quantidade: 400, valor: 400 * cu, custo_medio: cu })));
  DB.tin_parametros = [{ empresa_id: E, local_tinta_id: lc('TIN'), local_insumos_id: lc('INS'), local_maquina_id: lc('PROC-2'), tolerancia_pct: 2, validade_dias: 30, criar_produto: true, papeis_aprovacao: ['admin', 'diretor', 'financeiro'], balanca_baud: 9600 }];
  DB.tin_sistemas = [['Solvente — nitrocelulose', 'Flexografia de superfície em PE'], ['Solvente — poliuretano', 'Laminação e verso'], ['Base água', 'Papel e baixo odor'], ['UV', 'Cura por ultravioleta']].map(([nome, descricao], i) => ({ id: 'ts-' + i, empresa_id: E, nome, descricao, ativo: true }));
  const FV = (n) => DB.favorecidos.find(f => f.nome.startsWith(n))?.id;
  DB.tin_cores = [
    { id: 'tc-1', codigo: 'AZ286', nome: 'AZUL 286', padrao: 'pantone', referencia: 'Pantone 286 C', lab_l: 26.5, lab_a: 21.4, lab_b: -63.9, hex: '#0033A0', produto_id: 'pr-TP-AZ286' },
    { id: 'tc-2', codigo: 'VM485', nome: 'VERMELHO 485', padrao: 'pantone', referencia: 'Pantone 485 C', lab_l: 48.6, lab_a: 66.9, lab_b: 51.3, hex: '#DA291C', produto_id: 'pr-TP-VM485' },
    { id: 'tc-3', codigo: 'BR01', nome: 'BRANCO OPACO', padrao: 'instrumental', referencia: 'Opacidade ≥ 60%', lab_l: 94.8, lab_a: -0.6, lab_b: 1.9, hex: '#F4F4F2', produto_id: 'pr-TP-BR01' },
    { id: 'tc-4', codigo: 'VD-SBC', nome: 'VERDE SUPERMERCADO', padrao: 'cliente', referencia: 'Padrão físico aprovado pelo cliente em 12/10', lab_l: 50.2, lab_a: -48.1, lab_b: 22.6, hex: '#00843D', favorecido_id: FV('SUPERMERCADOS') }]
    .map(c => ({ empresa_id: E, sistema_id: 'ts-0', favorecido_id: null, ativo: true, criado_em: H(3000), ...c }));
  DB.tin_receitas = [['tr-1', 'tc-1', 'R-AZ286', 'Azul 286 — superfície PE'], ['tr-2', 'tc-2', 'R-VM485', 'Vermelho 485 — superfície PE'], ['tr-3', 'tc-3', 'R-BR01', 'Branco opaco — fundo'], ['tr-4', 'tc-4', 'R-VDSBC', 'Verde do supermercado']]
    .map(([id, cor_id, codigo, nome]) => ({ id, empresa_id: E, cor_id, codigo, nome, aplicacao: 'superficie', substrato: 'PE', ativo: true, criado_em: H(3000) }));
  const VE = [['tv-1', 'tr-1', 1, 'obsoleta', 'Primeira versão', 2600], ['tv-2', 'tr-1', 2, 'aprovada', 'Mais pigmento: tom pedido pelo cliente', 900], ['tv-3', 'tr-1', 3, 'em_teste', 'Teste com retardador para o verão', 30],
    ['tv-4', 'tr-2', 1, 'aprovada', 'Primeira versão', 1800], ['tv-5', 'tr-3', 1, 'aprovada', 'Primeira versão', 2000], ['tv-6', 'tr-4', 1, 'rascunho', 'Desenvolvimento para o cliente', 20]];
  DB.tin_versoes = VE.map(([id, receita_id, numero, situacao, motivo, ha]) => ({ id, empresa_id: E, receita_id, numero, situacao, motivo, base_kg: 100, viscosidade_alvo: receita_id === 'tr-3' ? 24 : 22, viscosidade_tol: 2,
    viscosidade_metodo: 'Copo Zahn nº 2 (s)', densidade_alvo: null, densidade_tol: null, delta_e_max: receita_id === 'tr-3' ? 2 : 1.5, criado_em: H(ha), aprovada_em: ['aprovada', 'obsoleta'].includes(situacao) ? H(ha - 20) : null, aprovada_por: ['aprovada', 'obsoleta'].includes(situacao) ? 'renata@exemplo.com.br' : null }));
  const IT = { 'tv-1': [['TB-AZ', 64, 'base'], ['PG-AZ', 20, 'pigmento'], ['SV-AC', 16, 'solvente']], 'tv-2': [['TB-AZ', 58, 'base'], ['PG-AZ', 24, 'pigmento'], ['VZ-NC', 4, 'verniz'], ['SV-AC', 14, 'solvente']],
    'tv-3': [['TB-AZ', 58, 'base'], ['PG-AZ', 24, 'pigmento'], ['VZ-NC', 4, 'verniz'], ['SV-AC', 11, 'solvente'], ['RT-01', 3, 'retardador']], 'tv-4': [['TB-VM', 62, 'base'], ['PG-VM', 22, 'pigmento'], ['SV-AC', 12, 'solvente'], ['SV-AL', 4, 'solvente']],
    'tv-5': [['TB-BR', 80, 'base'], ['VZ-NC', 8, 'verniz'], ['SV-AC', 12, 'solvente']], 'tv-6': [['TB-AZ', 30, 'base'], ['PG-AZ', 6, 'pigmento'], ['TB-BR', 20, 'base'], ['SV-AC', 14, 'solvente']] };
  DB.tin_itens = Object.entries(IT).flatMap(([versao_id, L]) => L.map(([c, quantidade, funcao], k) => ({ id: `ti-${versao_id}-${k}`, empresa_id: E, versao_id, seq: k + 1, produto_id: 'pr-' + c, quantidade, funcao, tolerancia_pct: funcao === 'pigmento' ? 1 : null,
    instrucao: funcao === 'pigmento' ? 'adicionar devagar, com o agitador ligado' : funcao === 'solvente' ? 'ajustar a viscosidade no final' : null })));
  const cus = Object.fromEntries(INS.map(([c, , cu]) => ['pr-' + c, cu])), ops = DB.prod_ordens || [];
  const OR = [ // [versão, kg, situação, horas atrás, OP, pesagens: fator por item (1 = no previsto; null = falta), medições [visc, ΔE]]
    ['tv-2', 40, 'em_pesagem', 1.5, 0, [1.004, 1.035, null, null], []], ['tv-4', 25, 'em_ajuste', 3, 1, [1, 1, 1, 1], [[26.4, 1.1]]],
    ['tv-5', 60, 'aprovada', 6, 0, [1, 1, 1], [[23.6, 0.9]]], ['tv-2', 35, 'entregue', 26, 0, [1.01, 0.995, 1, 1.02], [[22.8, 0.7]]],
    ['tv-2', 30, 'encerrada', 120, 1, [1, 1, 1, 1], [[24.9, 1.9], [22.2, 1.2]]], ['tv-4', 20, 'encerrada', 200, 1, [1.005, 1, 1, 1], [[21.4, 0.8]]],
    ['tv-5', 50, 'encerrada', 260, 2, [0.998, 1, 1.01], [[24.3, 1.3]]], ['tv-2', 30, 'encerrada', 400, 0, [1, 1.012, 1, 1], [[22.5, 0.6]]], ['tv-4', 25, 'encerrada', 500, 3, [1, 0.99, 1, 1], [[23.1, 1.7], [22.0, 1.0]]]];
  DB.tin_ordens = []; DB.tin_pesagens = []; DB.tin_medicoes = [];
  OR.forEach(([versao_id, qtd, situacao, ha, opi, fat, med], k) => {
    const id = 'to-' + (k + 1), v = DB.tin_versoes.find(x => x.id === versao_id), its = DB.tin_itens.filter(i => i.versao_id === versao_id), apr = ['aprovada', 'entregue', 'encerrada'].includes(situacao);
    let tot = 0, cu = 0;
    its.forEach((it, j) => { const f = fat[j]; if (f == null) return; const prev = Math.round(it.quantidade * qtd / 100 * 1000) / 1000, pes = Math.round(prev * f * 1000) / 1000, c = Math.round(pes * cus[it.produto_id] * 100) / 100;
      tot += pes; cu += c; DB.tin_pesagens.push({ id: `tp-${k}-${j}`, empresa_id: E, ordem_id: id, item_id: it.id, produto_id: it.produto_id, prevista: prev, pesada: pes, desvio_pct: Math.round((pes - prev) / prev * 10000) / 100,
        fora_tolerancia: (f - 1) * 100 > (it.tolerancia_pct ?? 2) + 0.001, justificativa: (f - 1) * 100 > (it.tolerancia_pct ?? 2) + 0.001 ? 'Passou na adição do pigmento' : null, ajuste: false, custo: c, balanca: j % 2 === 0, situacao: 'pesada', operador: 'jose@exemplo.com.br', criado_em: H(ha - 0.2 - j * 0.1) }); });
    if (med.length > 1) { const pes = Math.round(qtd * 0.02 * 1000) / 1000, c = Math.round(pes * cus['pr-SV-AC'] * 100) / 100; tot += pes; cu += c;
      DB.tin_pesagens.push({ id: `tp-${k}-aj`, empresa_id: E, ordem_id: id, item_id: null, produto_id: 'pr-SV-AC', prevista: null, pesada: pes, desvio_pct: null, fora_tolerancia: false, justificativa: 'Viscosidade alta: mais solvente', ajuste: true, custo: c, situacao: 'pesada', criado_em: H(ha - 0.8) }); }
    med.forEach(([vi, de], j) => DB.tin_medicoes.push({ id: 900 + k * 10 + j, empresa_id: E, ordem_id: id, viscosidade: vi, delta_e: de, temperatura: 24, ok: Math.abs(vi - v.viscosidade_alvo) <= 2 && de <= v.delta_e_max, criado_em: H(ha - 0.6 - j * 0.3) }));
    const cor = DB.tin_cores.find(c => c.id === DB.tin_receitas.find(r => r.id === v.receita_id).cor_id);
    DB.tin_ordens.push({ id, empresa_id: E, numero: 60 + OR.length - k, versao_id, cor_id: cor.id, quantidade: qtd, ordem_id: ops[opi]?.id || null, situacao, quantidade_real: Math.round(tot * 1000) / 1000,
      custo_total: apr ? Math.round(cu * 100) / 100 : null, custo_kg: apr && tot ? Math.round(cu / tot * 10000) / 10000 : null, lote_codigo: apr ? `T2611-${String(60 + OR.length - k).padStart(4, '0')}` : null,
      validade: apr ? D0(Math.round(ha / 24) - 30) : null, entregue_kg: situacao === 'entregue' ? 28 : situacao === 'encerrada' ? Math.round(tot * 0.85) : 0, retorno_kg: situacao === 'encerrada' ? Math.round(tot * 0.1 * 10) / 10 : 0,
      aprovada_em: apr ? H(ha - 1) : null, aprovada_por: apr ? 'renata@exemplo.com.br' : null, concessao: k === 8 ? 'ΔE 1,7 aceito para o fundo da embalagem' : null, responsavel: 'José (tinteiro)', criado_em: H(ha), atualizado_em: H(ha - 0.5) });
  });
  // sobras na casa de tintas (lotes da tinta pronta)
  const SB = [['pr-TP-AZ286', 'T2611-0064', 12.5, 24], ['pr-TP-VM485', 'T2610-0057', 6.0, -3], ['pr-TP-BR01', 'T2610-0059', 18.0, 18], ['pr-TP-BR01', 'T2611-0067', 60.0, 30], ['pr-TP-AZ286', 'T2610-0054', 3.5, 2]];
  SB.forEach(([produto_id, codigo, q, dias], i) => { DB.est_lotes.push({ id: 'lt-tn' + i, empresa_id: E, produto_id, codigo, origem: 'producao', validade: D0(-dias), fabricacao: D0(-dias + 30) });
    DB.est_saldos.push({ id: 'ss-tn' + i, empresa_id: E, produto_id, local_id: lc('TIN'), lote_id: 'lt-tn' + i, quantidade: q, valor: Math.round(q * 27.3 * 100) / 100, ultimo_movimento: D0(1) }); });
  Object.assign(window.RPC, { tin_pesar: () => ({ estoque: true }), tin_reescalar: (a) => a.p_quantidade, tin_aprovar_ordem: () => ({ lote: 'T2611-0069', estoque: true }), tin_movimentar: (a) => a.p_tipo,
    tin_aprovar_versao: () => 'aprovada', tin_nova_versao: () => 'tv-x', tin_estornar_pesagem: () => null, tin_configurar: () => ({ sistemas: 0 }) });
}

// Pré-impressão (SQL 089) — clientes, embalagens, versões, pinos, decisões e clicheria FICTÍCIOS (marcas inventadas; datas relativas a hoje)
{
  const agora = Date.now(), H = (h) => new Date(agora - h * 3600000).toISOString(), D0 = (d) => new Date(agora - d * 86400000).toISOString().slice(0, 10);
  const hx = (n) => Array.from({ length: 64 }, (_, i) => '0123456789abcdef'[(n * 7 + i * 13 + (i * i) % 11) % 16]).join('');
  const CL = [['fv-vd', 'VILA DOCE ALIMENTOS LTDA', '12345678000195'], ['fv-sa', 'TORREFAÇÃO SERRA AZUL LTDA', '23456789000106'], ['fv-pv', 'POMAR DO VALE SUCOS LTDA', '34567890000117'], ['fv-pt', 'PATINHAS PET FOODS LTDA', '45678901000128']];
  for (const [id, nome, documento] of CL) DB.favorecidos.push({ id, empresa_id: E, tipo: 'CLIENTES', nome, documento, ativo: true, tipo_pessoa: 'J', municipio: 'RECIFE', uf: 'PE' });
  DB.favorecidos.push({ id: 'fv-cl', empresa_id: E, tipo: 'FORNECEDORES', nome: 'CLICHERIA GRAVAFLEX LTDA', documento: '56789012000139', ativo: true, tipo_pessoa: 'J', municipio: 'RECIFE', uf: 'PE' });
  const PRD = [['pr-bisc', 'EMB-BISC-200', 'EMBALAGEM BISCOITO MARIA 200G BOPP'], ['pr-cafe', 'EMB-CAFE-500', 'EMBALAGEM CAFÉ 500G LAMINADO PET/PE'], ['pr-suco', 'ROT-SUCO-1L', 'RÓTULO SUCO LARANJA 1L BOPP'], ['pr-racao', 'EMB-RAC-1K', 'EMBALAGEM RAÇÃO 1KG PE'], ['pr-choc', 'EMB-BISC-CHOC', 'EMBALAGEM BISCOITO CHOCOLATE 200G'], ['pr-c250', 'EMB-CAFE-250', 'EMBALAGEM CAFÉ 250G LAMINADO'], ['pr-uva', 'ROT-SUCO-UVA', 'RÓTULO SUCO UVA 1L']];
  for (const [id, codigo, descricao] of PRD) DB.produtos.push({ id, empresa_id: E, codigo, descricao, tipo: 'produto_acabado', unidade: 'KG', ativo: true, origem: 'manual' });
  DB.prod_ordens.push({ id: 'op-cafe', empresa_id: E, numero: 1210, origem: 'plataforma', produto_id: 'pr-cafe', codigo_produto: 'EMB-CAFE-500', descricao: 'EMBALAGEM CAFÉ 500G LAMINADO PET/PE', quantidade: 2200, unidade: 'KG', favorecido_id: 'fv-sa', cliente: 'TORREFAÇÃO SERRA AZUL LTDA', entrega: D0(-6), prioridade: 2, status: 'planejada', criado_em: H(120) },
    { id: 'op-bisc', empresa_id: E, numero: 1211, origem: 'plataforma', produto_id: 'pr-bisc', codigo_produto: 'EMB-BISC-200', descricao: 'EMBALAGEM BISCOITO MARIA 200G BOPP', quantidade: 3500, unidade: 'KG', favorecido_id: 'fv-vd', cliente: 'VILA DOCE ALIMENTOS LTDA', entrega: D0(-10), prioridade: 3, status: 'planejada', criado_em: H(60) });
  DB.tin_cores = DB.tin_cores || [];
  const cor = (pantone, hex) => ({ nome: pantone, pantone, hex, tin_cor_id: null });
  const CK = ['Textos e ortografia revisados', 'Dimensões, passo e sangria conferidos', 'Cores conferidas com o padrão (Pantone / cliente)', 'Código de barras válido e com contraste', 'Informações legais (CNPJ, lote, validade, símbolo de reciclagem)', 'Registro, trapping e espessura mínima de linha', 'Posição de desbobinamento definida'];
  DB.pre_parametros = [{ empresa_id: E, checklist: CK, exigir_checklist: true, prazo_cliente_dias: 3, bloquear_op: true, papeis_liberacao: ['admin', 'diretor', 'financeiro'],
    termo: 'Declaro que conferi esta arte — textos, ortografia, cores, dimensões, código de barras e informações legais — e autorizo a confecção dos clichês e a impressão. Alterações depois desta aprovação geram nova arte e podem gerar custo.' }];
  const PJ = [
    // id, nº, cliente, produto, OP, nome, código, situação, horas desde criação, cores, ean, desb, prazo(dias), extra
    ['pa-1', 41, 'fv-vd', 'pr-bisc', 'op-bisc', 'Biscoito Crocantíssimo Maria 200 g', 'VD-MAR-200', 'aguardando_cliente', 110, [cor('Pantone 186 C', '#c8102e'), cor('Pantone 7406 C', '#f1c400'), cor('Pantone 1395 C', '#996017'), cor('Preto', '#1d1d1b')], '7899123450129', 1, -2, {}],
    ['pa-2', 40, 'fv-sa', 'pr-cafe', 'op-cafe', 'Café Serra Azul Extraforte 500 g', 'SA-EXT-500', 'aguardando_cliente', 170, [cor('Pantone 289 C', '#0c2340'), cor('Pantone 7404 C', '#f6d55c'), cor('Pantone 7621 C', '#ab2328'), cor('Branco', '#ffffff')], '7899123450297', 4, 2, {}],
    ['pa-3', 39, 'fv-pv', 'pr-suco', null, 'Suco Pomar do Vale Laranja 1 L', 'PV-LAR-1L', 'aprovada', 220, [cor('Pantone 1505 C', '#ff6900'), cor('Pantone 362 C', '#509e2f'), cor('Preto', '#1d1d1b')], '7899123450365', 3, null, {}],
    ['pa-4', 37, 'fv-pt', 'pr-racao', null, 'Ração Patinhas Cães Adultos 1 kg', 'PT-AD-1K', 'na_clicheria', 330, [cor('Pantone 355 C', '#009639'), cor('Pantone 109 C', '#ffd100'), cor('Branco', '#ffffff')], '7899123450433', 2, null, { clicheria_id: 'fv-cl', cliche_enviado_em: D0(3), cliche_previsto: D0(-1), cliche_custo: 2840, cliche_qtd: 3 }],
    ['pa-5', 42, 'fv-vd', 'pr-choc', null, 'Biscoito Vila Doce Chocolate 200 g', 'VD-CHO-200', 'em_criacao', 20, [cor('Pantone 4625 C', '#4f2c1d'), cor('Pantone 186 C', '#c8102e')], null, 1, null, { responsavel: 'Lucas (arte-final)' }],
    ['pa-6', 35, 'fv-sa', 'pr-c250', null, 'Café Serra Azul Tradicional 250 g', 'SA-TRA-250', 'liberada', 600, [cor('Pantone 289 C', '#0c2340'), cor('Pantone 7404 C', '#f6d55c')], '7899123450501', 4, null, { liberada_em: H(110), liberada_por: 'renata@exemplo.com.br', clicheria_id: 'fv-cl', cliche_enviado_em: D0(12), cliche_recebido_em: D0(6), cliche_custo: 1960, cliche_qtd: 2, ferramenta_id: 'pf-cl35' }],
    ['pa-7', 38, 'fv-pv', 'pr-uva', null, 'Suco Pomar do Vale Uva 1 L', 'PV-UVA-1L', 'alteracao_solicitada', 260, [cor('Pantone 2627 C', '#4b1e5b'), cor('Pantone 362 C', '#509e2f')], '7899123450372', 3, null, {}],
  ];
  DB.pre_projetos = PJ.map(([id, numero, favorecido_id, produto_id, ordem_id, nome, codigo_cliente, situacao, ha, cores, ean, desbobinamento, pz, x]) => ({ id, empresa_id: E, numero, favorecido_id, produto_id, ordem_id, nome, codigo_cliente,
    tipo: id === 'pa-6' ? 'reimpressao' : id === 'pa-1' ? 'alteracao' : 'nova', largura_mm: 250, altura_mm: 175, substrato: id === 'pa-2' || id === 'pa-6' ? 'PET 12 µm + PE 60 µm' : id === 'pa-4' ? 'PE 80 µm' : 'BOPP 20 µm',
    processo: id === 'pa-2' || id === 'pa-6' ? 'laminacao' : 'superficie', cores, ean, desbobinamento, responsavel: x.responsavel || 'Lucas (arte-final)', prazo: pz == null ? null : D0(-pz) < D0(0) ? D0(-pz) : D0(-pz),
    situacao, versao_aprovada_id: null, arquivado: false, criado_por: 'renata@exemplo.com.br', criado_em: H(ha), atualizado_em: H(Math.max(2, ha / 4)), ...x }));
  DB.pre_projetos.find(p => p.id === 'pa-2').prazo = D0(1);
  DB.pre_projetos.find(p => p.id === 'pa-1').prazo = D0(-2);
  DB.pre_projetos.find(p => p.id === 'pa-7').atualizado_em = H(76);
  DB.prod_ferramentas = (DB.prod_ferramentas || []).concat([{ id: 'pf-cl35', empresa_id: E, tipo: 'cliche', codigo: 'CL-0035-V1', descricao: 'Clichê Café Serra Azul Tradicional 250 g', produto_id: 'pr-c250', favorecido_id: 'fv-sa', cores: 2, localizacao: 'Pré-impressão', situacao: 'ativa', metros_usados: 0 }]);
  const pre = (a) => `emp1/${a}`;
  const VS = [
    // id, projeto, nº, arquivo svg, origem, enviada (h atrás) ou null, obs, horas criação
    ['pv-1a', 'pa-1', 1, 'biscoito-v1.svg', 'interno', 98, 'Primeira proposta, a partir da arte da linha anterior', 100],
    ['pv-1b', 'pa-1', 2, 'biscoito-v2.svg', 'interno', 20, 'Nome “Maria Tradicional”, selo “Nova receita” e tabela nutricional da nova receita', 22],
    ['pv-2a', 'pa-2', 1, 'cafe-v1.svg', 'interno', 100, null, 150],
    ['pv-3a', 'pa-3', 1, 'suco-v1.svg', 'cliente', null, 'Arte final da nossa agência', 210],
    ['pv-3b', 'pa-3', 2, 'suco-v1.svg', 'interno', 120, 'Arte do cliente com sangria, trapping e registro da impressora', 150],
    ['pv-4a', 'pa-4', 1, 'racao-v1.svg', 'interno', 300, null, 320], ['pv-4b', 'pa-4', 2, 'racao-v1.svg', 'interno', 200, 'Tabela de níveis de garantia corrigida', 210],
    ['pv-5a', 'pa-5', 1, 'biscoito-v1.svg', 'interno', null, 'Base da linha Maria, trocando as cores', 6],
    ['pv-6a', 'pa-6', 1, 'cafe-v1.svg', 'interno', 560, 'Reimpressão sem mudança', 580],
    ['pv-7a', 'pa-7', 1, 'suco-v1.svg', 'interno', 150, null, 240],
  ];
  DB.pre_versoes = VS.map(([id, projeto_id, numero, svg, origem, env, observacao, ha], k) => ({ id, empresa_id: E, projeto_id, numero, caminho: pre(`${projeto_id}/${svg.replace('.svg', '.pdf')}`), nome: `${projeto_id === 'pa-3' && numero === 1 ? 'suco-laranja-agencia' : DB.pre_projetos.find(p => p.id === projeto_id).codigo_cliente.toLowerCase()}-v${numero}.pdf`,
    tipo: 'application/pdf', tamanho: 1800000 + k * 210000, hash: hx(k + 3), previa: pre(`${projeto_id}/${svg}`), previa_largura: 1500, previa_altura: 1050, paginas: 1, mm_largura: 250, mm_altura: 175.2, observacao, origem,
    checklist: CK.map((item, i) => ({ item, ok: id === 'pv-5a' ? i < 4 : true })), enviada_em: env == null ? null : H(env), enviado_por: origem === 'cliente' ? 'compras@pomardovale.exemplo' : 'lucas@exemplo.com.br', criado_em: H(ha) }));
  const ap = { 'pa-3': 'pv-3b', 'pa-4': 'pv-4b', 'pa-6': 'pv-6a' };
  for (const [p, v] of Object.entries(ap)) DB.pre_projetos.find(x => x.id === p).versao_aprovada_id = v;
  const dec = (id, projeto_id, versao_id, decisao, nome, email, h, comentario = null, origem = 'cliente', evidencia = null) => ({ id, empresa_id: E, projeto_id, versao_id, decisao, nome, email, origem, comentario, evidencia,
    termo: decisao === 'aprovada' ? DB.pre_parametros[0].termo : null, hash: DB.pre_versoes.find(v => v.id === versao_id).hash, ip: origem === 'cliente' ? '177.10.20.30' : null,
    navegador: origem === 'cliente' ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130' : null, criado_em: H(h) });
  DB.pre_decisoes = [
    dec('pd-1', 'pa-1', 'pv-1a', 'alteracao', null, 'marketing@viladoce.exemplo', 70, 'Ver os pontos marcados.'),
    dec('pd-2', 'pa-3', 'pv-3b', 'aprovada', 'Ana Paula Ribeiro', 'compras@pomardovale.exemplo', 52),
    dec('pd-3', 'pa-4', 'pv-4a', 'alteracao', null, 'qualidade@patinhas.exemplo', 260, 'Proteína bruta é 21%, não 23%.'),
    dec('pd-4', 'pa-4', 'pv-4b', 'aprovada', 'Marcos Antônio Lima', 'qualidade@patinhas.exemplo', 160),
    dec('pd-5', 'pa-6', 'pv-6a', 'aprovada', 'Carla Menezes', 'carla@serraazul.exemplo', 540, null, 'interno', 'E-mail de carla@serraazul.exemplo em 01/11, 09:42: "Pode seguir com a reimpressão igual à anterior."'),
    dec('pd-6', 'pa-7', 'pv-7a', 'alteracao', null, 'compras@pomardovale.exemplo', 76, 'O roxo está muito escuro; usar o Pantone 2627 do manual da marca.'),
  ];
  const com = (id, versao_id, x, y, texto, origem, autor, h, interno = false, resolvido = false) => ({ id, empresa_id: E, versao_id, x, y, texto, origem, autor, criado_em: H(h), interno, resolvido });
  DB.pre_comentarios = [
    com('pc-1', 'pv-1a', 0.722, 0.29, 'Trocar “Maria” por “Maria Tradicional”, como no novo manual da linha.', 'cliente', 'marketing@viladoce.exemplo', 71, false, true),
    com('pc-2', 'pv-1a', 0.86, 0.45, 'Incluir o selo “Nova receita” aqui, em amarelo.', 'cliente', 'marketing@viladoce.exemplo', 71, false, true),
    com('pc-3', 'pv-1a', 0.33, 0.36, 'A tabela nutricional é da receita antiga — usar a ficha técnica nova (enviada por e-mail).', 'cliente', 'marketing@viladoce.exemplo', 70.5, false, true),
    com('pc-4', 'pv-1a', null, null, 'Recebida a ficha técnica nova da receita; ajustar a tabela e o selo.', 'interno', 'lucas@exemplo.com.br', 68, true, true),
    com('pc-5', 'pv-1b', 0.86, 0.47, 'Selo “Nova receita” aplicado conforme o pedido.', 'interno', 'lucas@exemplo.com.br', 21),
    com('pc-6', 'pv-1b', 0.2, 0.56, 'Trapping de 0,15 mm no vermelho sobre o amarelo — conferir no primeiro material.', 'interno', 'lucas@exemplo.com.br', 21, true),
    com('pc-7', 'pv-7a', 0.25, 0.2, 'O roxo está muito escuro; usar o Pantone 2627 do manual da marca.', 'cliente', 'compras@pomardovale.exemplo', 77),
  ];
  const ev = (projeto_id, h, texto, publico = true, autor = 'lucas@exemplo.com.br') => ({ id: Math.round(Math.random() * 1e9), empresa_id: E, projeto_id, tipo: 'x', texto, publico, autor, criado_em: H(h) });
  DB.pre_eventos = [ev('pa-1', 110, 'Arte criada: Biscoito Crocantíssimo Maria 200 g', true, 'renata@exemplo.com.br'), ev('pa-1', 100, 'Versão 1 criada: Primeira proposta', false), ev('pa-1', 98, 'Versão 1 enviada para aprovação'),
    ev('pa-1', 70, 'Alteração pedida na versão 1: Ver os pontos marcados.', true, 'marketing@viladoce.exemplo'), ev('pa-1', 22, 'Versão 2 criada: Nome “Maria Tradicional”, selo “Nova receita” e tabela nutricional', false), ev('pa-1', 20, 'Versão 2 enviada para aprovação'),
    ev('pa-3', 210, 'Versão 1 enviada pelo cliente: Arte final da nossa agência', true, 'compras@pomardovale.exemplo'), ev('pa-3', 120, 'Versão 2 enviada para aprovação'), ev('pa-3', 52, 'Versão 2 APROVADA por Ana Paula Ribeiro', true, 'compras@pomardovale.exemplo'),
    ev('pa-4', 160, 'Versão 2 APROVADA por Marcos Antônio Lima'), ev('pa-4', 72, 'Arte enviada para a clicheria'),
    ev('pa-2', 100, 'Versão 1 enviada para aprovação')];
  Object.assign(window.RPC, {
    pre_enviar_cliente: () => 'aguardando_cliente', pre_registrar_decisao: () => ({ situacao: 'aprovada' }), pre_clicheria: (a) => a.p_acao, pre_liberar: () => 'liberada',
    pre_arte_produto: (a) => { const p = DB.pre_projetos.filter(x => x.produto_id === a.p_produto).at(-1); return p ? [{ projeto_id: p.id, numero: p.numero, situacao: p.situacao, versao: DB.pre_versoes.find(v => v.id === p.versao_aprovada_id)?.numero, ok: ['aprovada', 'na_clicheria', 'liberada'].includes(p.situacao) }] : []; },
    // Portal do Cliente (a figura do portal entra como o comprador da VILA DOCE)
    portal_aceitar_convites: () => null,
    portal_meus_clientes: () => [{ empresa_id: E, empresa: 'PLÁSTICOS EXEMPLO', favorecido_id: 'fv-vd', cliente: 'VILA DOCE ALIMENTOS LTDA', documento: '12.345.678/0001-95' }],
    portal_artes: (a) => DB.pre_projetos.filter(p => p.favorecido_id === a.p_fav && p.situacao !== 'cancelada').map(p => { const v = DB.pre_versoes.filter(x => x.projeto_id === p.id && (x.enviada_em || x.origem === 'cliente')).at(-1);
      return v && { id: p.id, numero: p.numero, nome: p.nome, codigo_cliente: p.codigo_cliente, situacao: p.situacao, versao: v.numero, versao_id: v.id, enviada_em: v.enviada_em, prazo: p.prazo, pendente: p.situacao === 'aguardando_cliente', atualizado_em: p.atualizado_em }; }).filter(Boolean)
      .concat(a.p_fav === 'fv-vd' ? [{ id: 'pa-x1', numero: 33, nome: 'Biscoito Crocantíssimo Leite 200 g', codigo_cliente: 'VD-LEI-200', situacao: 'liberada', versao: 2, versao_id: 'pv-x1', prazo: null, pendente: false }] : []),
    portal_arte: (a) => { const p = DB.pre_projetos.find(x => x.id === a.p_projeto); const Vs = DB.pre_versoes.filter(v => v.projeto_id === p.id && (v.enviada_em || v.origem === 'cliente'));
      return { projeto: p, termo: DB.pre_parametros[0].termo, versoes: Vs, comentarios: DB.pre_comentarios.filter(c => !c.interno && Vs.some(v => v.id === c.versao_id)).map(c => ({ ...c, autor: c.origem === 'cliente' ? c.autor : 'Equipe' })),
        decisoes: DB.pre_decisoes.filter(d => d.projeto_id === p.id), eventos: DB.pre_eventos.filter(e => e.projeto_id === p.id && e.publico) }; },
    portal_arte_comentar: () => 'pc-x', portal_arte_decidir: () => ({ situacao: 'aprovada' }), portal_arte_enviar: () => 'pv-x',
  });
}

// Avisos (SQL 090) — catálogo e últimos avisos FICTÍCIOS
{
  const agora = Date.now(), H = (h) => new Date(agora - h * 3600000).toISOString();
  DB.notif_tipos = [['paraquedas', 'Pagamentos', 'Pagamentos antecipados', 'Novo pedido para autorizar, autorizado, recusado, pago, comprovante.', false, 10], ['nd_pendente', 'Financeiro', 'Notas de débito a emitir', 'Juros e multa recebidos que pedem nota de débito.', false, 20],
    ['prorrogacao', 'Financeiro', 'Prorrogação pedida pelo cliente', 'Cliente pediu prorrogação de vencimento no Portal.', false, 25], ['bordero', 'Crédito / FIDC', 'Borderôs', 'Proposta de borderô aguardando aprovação e a decisão.', false, 30],
    ['decisao_dia', 'Painéis', 'Decisão do dia', 'Decisão do dia aguardando aprovação e a resposta.', false, 40], ['arte', 'Pré-impressão', 'Resposta do cliente na arte', 'Aprovação, pedido de alteração, comentário ou arquivo enviado pelo cliente no Portal.', false, 50],
    ['os_urgente', 'Manutenção', 'Máquina parada / OS de emergência', 'OS aberta com prioridade de emergência ou com a máquina parada. Passa pelo horário de silêncio.', true, 60], ['chat', 'Comunicação', 'Mensagens nas Conversas', 'Nova mensagem (respeita o silenciar de cada conversa).', false, 70],
    ['teste', 'Sistema', 'Aviso de teste', 'O aviso que você manda para conferir o celular.', false, 99]].map(([codigo, grupo, nome, descricao, urgente, ordem]) => ({ codigo, grupo, nome, descricao, urgente, ordem }));
  DB.notif_preferencias = [{ user_id: 'u1', empresa_id: E, tipo: 'chat', push: false, email: false }];
  DB.notif_horarios = [{ user_id: 'u1', empresa_id: E, silencio: true, inicio: '20:00', fim: '07:00', fim_de_semana: true, fuso: 'America/Sao_Paulo' }];
  DB.notificacoes = (DB.notificacoes || []).concat([
    ['os_urgente', 'MÁQUINA PARADA · OS 118 — EXT-02 Extrusora 2', 'enviado', true, 3], ['arte_decisao', 'Arte nº 39 APROVADA pelo cliente', 'enviado', false, 52],
    ['prorrogacao_nova', 'Prorrogação pedida: SUPERMERCADOS BOA COMPRA LTDA', 'enviado', false, 70], ['chat', 'Nova mensagem de Marcos Vendas', 'desligado', false, 75],
    ['bordero_pendente', 'Borderô nº 52 aguardando aprovação', 'sem_aparelho', false, 96]].map(([tipo, titulo, push_situacao, urgente, h], i) => ({ id: 'nt-' + i, empresa_id: E, user_id: 'u1', tipo, titulo, corpo: '', link: '', urgente, push_situacao, enviado_em: H(h - 0.01), criado_em: H(h), lida_em: H(h - 1) })));
  window.RPC.notif_teste = () => null;
}

// Minhas aprovações (SQL 091) — lista FICTÍCIA juntando os módulos
{
  const agora = Date.now(), H = (h) => new Date(agora - h * 3600000).toISOString(), D0 = (d) => new Date(agora + d * 86400000).toISOString().slice(0, 10);
  window.RPC.minhas_aprovacoes = () => [
    ['pa', 'ap1', 214, 'POSTO SERTÃO LTDA', 'Combustível da viagem a Petrolina', 1850, 5, 0, true, '#/paraquedas', true],
    ['pa', 'ap2', 215, 'JOSÉ CARLOS DA SILVA', 'Diária de montagem da extrusora', 420, 3, 1, false, '#/paraquedas', true],
    ['pedido', 'ap3', 388, 'RESINAS DO BRASIL S.A.', '28/42 dias', 48600, 20, 4, false, '#/compras/pedidos', true],
    ['requisicao', 'ap4', 91, 'Requisição de Manutenção', 'Rolamentos 6205 para a EXT-02', null, 26, 2, true, '#/compras/requisicoes', true],
    ['bordero', 'ap5', 52, 'Borderô — Negocial', '18 título(s) · líquido R$ 176.420,00', 184300, 30, 0, false, '#/fidc-propostas', true],
    ['prorrogacao', 'ap6', null, 'SUPERMERCADOS BOA COMPRA LTDA', 'NF 18.211 · de 10/11 para 25/11 · fluxo apertado na Black Friday', 12480, 70, 3, false, '#/portal-clientes', true],
    ['reajuste', 'ap7', 12, 'Reajuste — Aluguel do galpão 2', 'IGP-M 4,12% · de R$ 18.000,00 para R$ 18.741,60', 18741.6, 50, 20, false, '#/contratos', true],
    ['receita', 'ap8', 2, 'R-VM485 — Vermelho 485 — superfície PE', 'Versão 2 em teste · pigmento 57:1 de outro fornecedor', null, 96, null, false, '#/tintas/receitas', true],
    ['arte', 'ap9', 39, 'Suco Pomar do Vale Laranja 1 L', 'POMAR DO VALE SUCOS LTDA · aprovada pelo cliente', null, 52, null, false, '#/preimpressao/artes', true],
    ['inspecao', 'ap10', 127, 'Inspeção recebimento — RESINA PEBD LINEAR', 'lote RB-2611-07', null, 8, 0, false, '#/qualidade/inspecoes', false],
    ['pagamento', 'au2', 42, 'Autorização nº 42 — 2 título(s) na sua alçada', 'De R$ 5 mil a R$ 50 mil · ENERGIA REGIONAL S.A., IMÓVEIS CENTRO LTDA', 21250, 40, 4, false, '#/autorizacao', true],
  ].map(([tipo, id, numero, titulo, detalhe, valor, h, pz, urgente, link, lote]) => ({ tipo, id, numero, titulo, detalhe, valor, desde: H(h), prazo: pz == null ? null : D0(pz), urgente, link, lote }));
}

// E-mail da plataforma (SQL 092) — configuração e fila FICTÍCIAS (envio ainda desligado, aguardando o domínio)
{
  const agora = Date.now(), H = (h) => new Date(agora - h * 3600000).toISOString();
  DB.email_config = [{ empresa_id: E, ativo: false, remetente_nome: 'PLÁSTICOS EXEMPLO', remetente_email: 'avisos@exemplo.com.br', responder_para: 'financeiro@exemplo.com.br', url_base: 'https://exemplo.github.io/fluxo-caixa-saas/', rodape: 'Mensagem automática da plataforma Indúxis. Dúvidas: responda a este e-mail.' }];
  DB.email_modelos = [];
  window.RPC.email_padrao = () => [
    ['portal_convite', 'Convite para o Portal do Cliente', 'Convite para o Portal do Cliente — {{empresa}}', 'Olá,\n\n{{empresa}} liberou para {{cliente}} o acesso ao Portal do Cliente. Nele você vê os títulos e as notas fiscais, pede prorrogação de vencimento e aprova as artes das embalagens.\n\nClique no botão para criar a sua senha. O convite vale até {{validade}}.', 'Criar meu acesso', 'empresa, cliente, validade'],
    ['arte_aprovacao', 'Arte aguardando a aprovação do cliente', 'Arte nº {{numero}} aguardando a sua aprovação — {{arte}}', 'Olá,\n\nA versão {{versao}} da arte {{arte}} está pronta para a sua conferência.\n\n{{observacao}}\n\nConfira textos, cores, medidas e o código de barras. No Portal você pode marcar pontos na arte, aprovar ou pedir alteração. Responda até {{prazo}}.', 'Conferir a arte', 'empresa, cliente, arte, numero, versao, observacao, prazo'],
    ['prorrogacao_resposta', 'Resposta do pedido de prorrogação', 'Pedido de prorrogação {{decisao}} — {{documento}}', 'Olá,\n\nO seu pedido de prorrogação do título {{documento}} foi {{decisao}}. O vencimento é {{vencimento}}.\n\n{{resposta}}', 'Abrir o Portal', 'empresa, cliente, documento, decisao, vencimento, resposta'],
    ['aviso', 'Avisos da plataforma (Meus avisos)', '{{titulo}}', '{{texto}}', 'Abrir na plataforma', 'empresa, titulo, texto'],
    ['teste', 'E-mail de teste', 'E-mail de teste — {{empresa}}', 'Olá {{nome}},\n\nSe você recebeu esta mensagem, o e-mail da plataforma está funcionando.', null, 'empresa, nome'],
  ].map(([codigo, nome, assunto, corpo, botao, campos]) => ({ codigo, nome, assunto, corpo, botao, campos }));
  DB.email_fila = [
    ['arte_aprovacao', 'marketing@viladoce.exemplo', { empresa: 'PLÁSTICOS EXEMPLO', arte: 'Biscoito Crocantíssimo Maria 200 g', numero: 41, versao: 2 }, 'pendente', null, 20],
    ['portal_convite', 'compras@serraazul.exemplo', { empresa: 'PLÁSTICOS EXEMPLO', cliente: 'TORREFAÇÃO SERRA AZUL LTDA' }, 'pendente', null, 26],
    ['prorrogacao_resposta', 'financeiro@boacompra.exemplo', { empresa: 'PLÁSTICOS EXEMPLO', documento: 'NF 18.211', decisao: 'APROVADA' }, 'pendente', null, 30],
    ['aviso', 'renata@exemplo.com.br', { empresa: 'PLÁSTICOS EXEMPLO', titulo: 'MÁQUINA PARADA · OS 118 — EXT-02 Extrusora 2' }, 'pendente', null, 3],
  ].map(([codigo, para, campos, situacao, erro, h], i) => ({ id: 'ef-' + i, empresa_id: E, codigo, para, campos, situacao, erro, criado_em: H(h) }));
  window.RPC.email_teste = () => 'ef-t';
}

// Recompras FIDC (SQL 093 e 094: motivos) — lista, pendências, motivos e painel FICTÍCIOS
{
  const D0 = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  const MOT = [
    ['inadimplencia', 'Inadimplência', 'O cliente não pagou ao fundo: o título volta para a carteira, em aberto, até o cliente pagar.', 'reabrir', false, false, false, false, 'receita_bruta', '(−) Títulos recomprados por inadimplência', 'plano'],
    ['devolucao', 'Devolução de mercadoria', 'O cliente devolveu a mercadoria (total ou parcial): o título não volta, ou volta só o saldo não devolvido. A dedução da receita vem da nota de devolução.', 'baixar', true, true, false, false, 'receita_bruta', '(−) Recompras por devolução de mercadoria', 'conta'],
    ['substituicao', 'Substituição de título', 'A nota teve erro ou foi trocada: outro título foi cedido no lugar e o primeiro entra como recompra.', 'substituir', false, false, true, false, 'receita_bruta', '(−) Títulos substituídos no fundo', 'cliente'],
    ['abatimento', 'Abatimento ou desconto ao cliente', 'Foi concedido abatimento ou desconto: volta para a carteira só o valor que o cliente ainda vai pagar.', 'reabrir', true, false, false, true, 'receita_bruta', '(−) Abatimentos e descontos concedidos', 'plano'],
    ['pago_empresa', 'Cliente pagou à empresa', 'O cliente pagou direto à empresa em vez de pagar ao fundo: a recompra é o repasse e o recebimento fica vinculado.', 'recebido', false, false, false, false, 'receita_bruta', '(−) Repasses ao fundo de títulos pagos à empresa', 'plano'],
    ['prorrogacao', 'Prorrogação ou renegociação', 'O vencimento foi prorrogado ou o título renegociado com o cliente: volta em aberto com o vencimento novo.', 'reabrir', false, false, false, false, 'receita_bruta', '(−) Títulos recomprados para prorrogação', 'plano'],
    ['erro_fundo', 'Erro do fundo ou duplicidade', 'Débito indevido do fundo (erro ou duplicidade), que será devolvido: o título não volta para a carteira.', 'nenhum', false, false, false, true, 'fora', null, 'plano'],
    ['outros', 'Outros', 'Qualquer outro caso: descreva na observação.', 'reabrir', true, false, false, true, 'receita_bruta', '(−) Outras recompras de títulos', 'plano'],
  ];
  DB.fidc_recompra_motivos = MOT.map(([codigo, nome, descricao, titulo_acao, permite_parcial, exige_nota, exige_substituto, exige_obs, dre_secao, dre_rotulo, contab_modo], i) => ({
    id: 'mo-' + codigo, empresa_id: E, codigo, nome, descricao, titulo_acao, permite_parcial, exige_nota, exige_substituto, exige_obs, dre_secao, dre_rotulo, contab_modo,
    contab_conta_id: contab_modo === 'conta' ? 'ct-dev' : null, ativo: true, ordem: i + 1 }));
  DB.contab_contas = (DB.contab_contas || []).concat([{ id: 'ct-dev', empresa_id: E, classificacao: '4.1.2.1.0001', descricao: 'DEVOLUÇÕES DE VENDAS', tipo: 'A', natureza: 'D', nivel: 5 }]);
  const MO = (c) => DB.fidc_recompra_motivos.find(m => m.codigo === c);
  const R = (numero, mot, data, fundo, documento, cliente, valor_titulo, valor_recompra, conta, st, venc, rec, rconta, extra = {}) => ({ id: 'rc' + numero, numero, data: D0(data), fundo, documento, cliente, valor_titulo, valor_recompra,
    encargos: Math.max(0, Math.round((valor_recompra - valor_titulo) * 100) / 100), conta, vinculada: false, cancelada: false, lancamento_id: 'l' + numero, lanc_reaberto_id: st ? 'lr' + numero : null,
    reaberto_status: st, reaberto_venc: venc == null ? null : D0(venc), recebido_em: rec == null ? null : D0(rec), recebido_conta: rconta,
    motivo_id: MO(mot).id, motivo_nome: MO(mot).nome, motivo_codigo: mot, titulo_acao: MO(mot).titulo_acao, valor_reaberto: st ? valor_titulo : null, ...extra });
  window.RPC.fidc_recompras_lista = () => [
    R(8, 'devolucao', -1, 'FS', '1-38420/1', 'DISTRIBUIDORA NORDESTE LTDA', 6240, 6240, 'FS FIDC', 'Em aberto', 28, null, null, { valor_reaberto: 1560, nota_numero: 9187, rnc_numero: 42, observacao: 'Devolução de 3 de 4 bobinas: impressão fora do padrão' }),
    R(7, 'substituicao', -4, 'Negocial', '1-38302/1', 'FARMÁCIAS SAÚDE MAIS LTDA', 3920, 3920, 'NEGOCIAL', null, null, null, null, { titulo_novo_doc: '1-38355/1' }),
    R(6, 'inadimplencia', -2, 'Negocial', '1-38110/2', 'SUPERMERCADOS BOA COMPRA LTDA', 8420.5, 8611.3, 'NEGOCIAL', 'Em aberto', 12, null, null),
    R(5, 'inadimplencia', -18, 'FS', '1-37602/1', 'ATACADO SERTÃO LTDA', 5310, 5434.88, 'FS FIDC', 'Em aberto', -6, null, null),
    R(4, 'prorrogacao', -25, 'Negocial', '1-37040/3', 'DISTRIBUIDORA NORDESTE LTDA', 12750, 12988.4, 'NEGOCIAL', 'Pago', null, -9, 'UNICRED PRINCIPAL'),
    R(3, 'abatimento', -60, 'Contato', '1-36211/1', 'FARMÁCIAS SAÚDE MAIS LTDA', 2980, 3041.2, 'BRADESCO', 'Pago', null, -40, 'BRADESCO', { valor_reaberto: 2680, observacao: 'Abatimento de 300,00 acordado pelo comercial' }),
    R(1, 'pago_empresa', -170, 'Negocial', '1-34724/1', 'MASTERCOLA (EXEMPLO)', 3186.08, 3256.17, 'NEGOCIAL', 'Pago', null, -117, 'VEXPENSES', { vinculada: true }),
  ];
  window.RPC.fidc_recompras_pendentes = () => [
    { origem: 'fundo', id: 'q1', data: D0(-3), fundo: 'FS', documento: '38544-001', valor: 4185.9, cliente: 'ATACADO SERTÃO LTDA', sugestao_id: 'c1', sugestao_doc: '1-38544/1', sugestao_valor: 4102 },
    { origem: 'manual', id: 'm1', data: D0(-12), fundo: 'Negocial', documento: 'DOCTO REC 37811/1 NEGOCIAL FIDC', valor: 6640.12, cliente: null, sugestao_id: 'c2', sugestao_doc: '1-37811/1', sugestao_valor: 6512 },
  ];
  window.RPC.fidc_cedidos_busca = () => [
    { id: 'c1', data: D0(-40), documento: '1-38544/1', cliente: 'ATACADO SERTÃO LTDA', valor: 4102, fundo: 'FS', conta: 'FS FIDC', vencimento: D0(-4), favorecido_id: 'fv-x' },
    { id: 'c3', data: D0(-40), documento: '1-38544/2', cliente: 'ATACADO SERTÃO LTDA', valor: 4102, fundo: 'FS', conta: 'FS FIDC', vencimento: D0(26), favorecido_id: 'fv-x' },
  ];
  window.RPC.fidc_recompra_notas = () => [
    { id: 'nd1', numero: 9214, emissao: D0(-2), parte: 'ATACADO SERTÃO LTDA', valor: 3076.5, finalidade: '4', do_cliente: true },
    { id: 'nd2', numero: 9187, emissao: D0(-6), parte: 'DISTRIBUIDORA NORDESTE LTDA', valor: 4680, finalidade: '4', do_cliente: false },
  ];
  window.RPC.fidc_recompras_resumo = () => ({ cedido: 486300, recomprado: 42806.58, encargos: 873.4,
    motivos: [['inadimplencia', 13730.5, 2], ['prorrogacao', 12750, 1], ['devolucao', 6240, 1], ['substituicao', 3920, 1], ['pago_empresa', 3186.08, 1], ['abatimento', 2980, 1]]
      .map(([c, valor, qtd]) => ({ id: MO(c).id, nome: MO(c).nome, codigo: c, valor, qtd, encargos: 0 })),
    fundos: [{ fundo: 'Negocial', cedido: 251400, recomprado: 28276.58, qtd: 4 }, { fundo: 'FS', cedido: 168900, recomprado: 11550, qtd: 2 }, { fundo: 'Contato', cedido: 66000, recomprado: 2980, qtd: 1 }],
    clientes: [['DISTRIBUIDORA NORDESTE LTDA', 118400, 18990, 'Devolução de mercadoria, Prorrogação ou renegociação'], ['SUPERMERCADOS BOA COMPRA LTDA', 142300, 8420.5, 'Inadimplência'],
      ['FARMÁCIAS SAÚDE MAIS LTDA', 52800, 6900, 'Abatimento ou desconto ao cliente, Substituição de título'], ['ATACADO SERTÃO LTDA', 96500, 5310, 'Inadimplência'], ['MASTERCOLA (EXEMPLO)', 40200, 3186.08, 'Cliente pagou à empresa']]
      .map(([cliente, cedido, recomprado, motivos], i) => ({ favorecido_id: 'fx' + i, cliente, cedido, recomprado, qtd: 1, motivos })) });
  DB.fidc_recompra_config = [{ empresa_id: E, prazo_dias: 0, limite_taxa_cliente: 10 }];
  // DRE Gerencial: recompras por motivo (só acrescenta as linhas; a classe das despesas financeiras não é mexida no exemplo)
  window.RPC.fidc_recompras_dre = (a) => +a.p_ano !== 2026 ? [] : [[8, 'inadimplencia', -5310], [9, 'abatimento', -2980], [10, 'prorrogacao', -12750], [10, 'inadimplencia', -8420.5], [11, 'devolucao', -6240], [11, 'substituicao', -3920], [11, 'erro_fundo', -1180]]
    .map(([mes, c, total]) => ({ motivo_id: MO(c).id, motivo: MO(c).nome, dre_secao: MO(c).dre_secao, dre_rotulo: MO(c).dre_rotulo, classe_id: null, mes, total, qtd: 1 }));
}

// Regras de classificação, rateios e recorrentes (SQL 096) — FICTÍCIOS
{
  const CC = (n) => DB.centros_custo.find(c => c.nome.startsWith(n)).id;
  DB.cc_rateios = [
    { id: 'rt1', empresa_id: E, nome: 'Energia elétrica', partes: [{ centro_custo_id: CC('EXTRUSÃO'), pct: 60 }, { centro_custo_id: CC('CORTE'), pct: 30 }, { centro_custo_id: CC('ADMIN'), pct: 10 }], ativo: true },
    { id: 'rt2', empresa_id: E, nome: 'Aluguel do galpão', partes: [{ centro_custo_id: CC('EXTRUSÃO'), pct: 50 }, { centro_custo_id: CC('CORTE'), pct: 35 }, { centro_custo_id: CC('ADMIN'), pct: 15 }], ativo: true },
  ];
  const RG = (o) => ({ id: 'rg' + Math.random().toString(36).slice(2, 7), empresa_id: E, campo: 'texto', operador: 'contem', natureza: 'S', prioridade: 100, ativo: true, origem: 'manual', criado_em: '2026-10-01T10:00:00Z', ...o });
  DB.lanc_regras = [
    RG({ nome: 'Combustível da frota', texto: 'POSTO', plano_id: P('2.06.02').id, centro_custo_id: CC('COMERCIAL'), usos: 48, prioridade: 20 }),
    RG({ campo: 'favorecido', operador: 'igual', texto: 'ENERGIA REGIONAL S.A.', plano_id: P('2.01.03').id, rateio_id: 'rt1', usos: 10, prioridade: 50, origem: 'sugerida' }),
    RG({ texto: 'TARIFA', plano_id: P('2.04.01').id, centro_custo_id: CC('ADMIN'), usos: 64, origem: 'sugerida' }),
    RG({ texto: 'FRETE', plano_id: P('2.06.01').id, centro_custo_id: CC('COMERCIAL'), usos: 23, valor_max: 20000 }),
    RG({ campo: 'favorecido', operador: 'igual', texto: 'SISTEMAS NUVEM LTDA', plano_id: P('2.03.02').id, centro_custo_id: CC('ADMIN'), usos: 10, prioridade: 50, origem: 'sugerida' }),
    RG({ nome: 'IOF e juros do banco', operador: 'regex', texto: '^(IOF|JUROS)\\b', plano_id: P('2.04.02').id, usos: 7, prioridade: 30 }),
  ];
  const D0 = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
  const RC = (descricao, plano, fav, valor, dia, frequencia = 'mensal', extra = {}) => ({ id: 'rr' + Math.random().toString(36).slice(2, 7), empresa_id: E, descricao, plano_id: P(plano).id, favorecido_id: fav ? F(fav).id : null,
    centro_custo_id: extra.cc ? CC(extra.cc) : null, conta_id: DB.contas[0].id, valor, frequencia, dia, inicio: '2026-01-01', fim: extra.fim || null, ajuste_fds: 'postergar', meses_a_frente: 3, ativo: extra.ativo !== false, prioridade: extra.prior || null });
  DB.lanc_recorrentes = [
    RC('Aluguel do galpão', '2.03.01', 'IMÓVEIS', 12000, 10, 'mensal', { cc: 'ADMIN', prior: 'Obrigatório' }),
    RC('Sistemas e internet', '2.03.02', 'SISTEMAS', 1890, 15, 'mensal', { cc: 'ADMIN' }),
    RC('Seguro patrimonial', '2.03.03', null, 7400, 20, 'anual', { cc: 'ADMIN' }),
    RC('Honorários contábeis', '2.03.03', null, 4200, 5, 'mensal', { cc: 'ADMIN', prior: 'Obrigatório' }),
    RC('Manutenção preventiva das extrusoras', '2.03.03', null, 6500, 25, 'trimestral', { cc: 'EXTRUSÃO' }),
    RC('Locação de empilhadeira', '2.03.03', null, 2300, 31, 'mensal', { cc: 'EXTRUSÃO', fim: '2026-09-01', ativo: false }),
  ];
  const R = DB.lanc_recorrentes;
  window.RPC.lanc_recorrentes_lista = () => R.map((r, i) => ({ id: r.id, abertos: r.ativo ? (r.frequencia === 'mensal' ? 3 : 1) : 0, abertos_valor: r.ativo ? r.valor * (r.frequencia === 'mensal' ? 3 : 1) : 0,
    proximo: r.ativo ? D0([3, 8, 40, 28, 18][i] ?? 5) : null, ultimo_pago: D0(-([27, 22, 300, 2, 72, 70][i] ?? 30)), pagos_12m: r.valor * 10 }));
  window.RPC.lanc_recorrentes_gerar = () => 0;
}

// Prestação de contas do PA (SQL 097) — FICTÍCIOS
{
  const D0 = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
  const pa19 = DB.paraquedas.find(p => p.numero === 19);
  const mais = [[16, 'TORNEARIA PRECISÃO LTDA', 4300, -42, 'Beatriz Rocha'], [15, 'AUTO PEÇAS CAMPINA LTDA', 1260.4, -24, 'Diego Martins'], [14, 'ELÉTRICA INDUSTRIAL SUL LTDA', 3980, -12, 'Beatriz Rocha'], [13, 'HIDRÁULICA NORDESTE ME', 720, -6, 'Carlos Lima']]
    .map(([numero, razao, valor, d, sol]) => ({ ...pa19, id: 'pa-x' + numero, numero, razao_social: razao, valor, data_pagamento: D0(d), solicitante: sol, previsao_nota: null, descricao: 'Serviço / peças (sem a nota ainda)' }));
  DB.paraquedas.push(...mais);
  const S = [[pa19, -13, 'previsao', 5, 2, 'cobranca', false], ...mais.map((p, i) => [p, [-27, -9, 3, 9][i], i === 1 ? 'prorrogado' : 'padrao', [-42, -24, -12, -6][i], [6, 3, 0, 0][i], ['escalada', 'cobranca', null, null][i], i === 0])]
    .map(([p, rest, origem, pagoHa, n, tipo, esc]) => ({ id: p.id, numero: p.numero, razao_social: p.razao_social, valor: p.valor, criado_por: 'u4', responsavel: p.solicitante,
      data_pago: D0(typeof pagoHa === 'number' && pagoHa < 0 ? pagoHa : -20), prazo: D0(rest), origem_prazo: origem, dias_restantes: rest, cobrancas: n, ultima_cobranca: n ? new Date(Date.now() - 864e5).toISOString() : null, ultimo_tipo: tipo, escalado: esc }));
  window.RPC.pa_prestacao = () => S;
  DB.pa_config = [{ empresa_id: E, prazo_nota_dias: 15, lembrete_antes_dias: 2, cobrar_cada_dias: 3, escalar_apos_dias: 10, escalar_papeis: ['financeiro', 'diretor'], cobrar_ativo: true }];
  DB.pa_cobrancas = [['escalada', 27, 'PA nº 16 sem nota fiscal há 27 dia(s) do prazo'], ['cobranca', 27, 'Nota fiscal do PA nº 16 atrasada há 27 dia(s)'], ['cobranca', 24, 'Nota fiscal do PA nº 16 atrasada há 24 dia(s)'], ['manual', 20, 'Beatriz, a tornearia prometeu a nota para esta semana?'], ['lembrete', 0, 'Nota fiscal do PA nº 16 vence em 2 dia(s)']]
    .map(([tipo, dias_atraso, mensagem], i) => ({ id: i + 1, empresa_id: E, paraquedas_id: 'pa-x16', tipo, dias_atraso, mensagem, enviado_por: tipo === 'manual' ? 'renata@exemplo.com.br' : 'automático', enviado_em: new Date(Date.now() - (i * 3 + 1) * 864e5).toISOString() }));
}

// Auditoria por registro e alertas (SQL 098) — FICTÍCIOS
{
  const H = (d, h) => new Date(Date.now() - d * 864e5 - h * 36e5).toISOString();
  const fav = DB.favorecidos.find(f => f.nome.startsWith('RESINAS'));
  fav.dados_bancarios = 'BANCO 341 AG 1520 CC 88812-4'; fav.pix = '33000167000101';
  const ev = [
    [9, 'renata', 'incluiu', null, null, { nome: fav.nome, documento: fav.documento, dados_bancarios: 'BANCO 237 AG 0451 CC 12034-7', pix: null, forma_pagamento: 'Boleto', tipo: 'FORNECEDORES' }],
    [5, 'ana', 'alterou', ['forma_pagamento', 'pix'], { forma_pagamento: 'Boleto', pix: null }, { forma_pagamento: 'PIX', pix: '33000167000101' }],
    [1, 'beatriz', 'alterou', ['dados_bancarios'], { dados_bancarios: 'BANCO 237 AG 0451 CC 12034-7' }, { dados_bancarios: 'BANCO 341 AG 1520 CC 88812-4' }],
  ].map(([d, u, acao, campos, antes, depois], i) => ({ id: 9000 + i, empresa_id: E, user_id: 'u' + (i + 1), user_email: u + '@exemplo.com.br', tabela: 'favorecidos', registro_id: fav.id, acao, campos, antes, depois, criado_em: H(d, 3) }));
  DB.auditoria.push(...ev);
  window.RPC.auditoria_registros = () => [
    { tabela: 'favorecidos', registro_id: fav.id, eventos: 3, primeiro: ev[0].criado_em, ultimo: ev[2].criado_em, usuarios: 'ana@exemplo.com.br, beatriz@exemplo.com.br, renata@exemplo.com.br', excluido: false, foto: ev[0].depois },
    { tabela: 'lancamentos', registro_id: 'lx1', eventos: 4, primeiro: H(30, 1), ultimo: H(2, 5), usuarios: 'ana@exemplo.com.br', excluido: false, foto: { data: '2026-10-05', valor: 81600, descricao: 'COMPRA DE RESINA PEBD', favorecido_id: fav.id } },
    { tabela: 'paraquedas', registro_id: 'px1', eventos: 2, primeiro: H(12, 2), ultimo: H(11, 2), usuarios: 'beatriz@exemplo.com.br', excluido: true, foto: { numero: 12, razao_social: 'RESINAS DO BRASIL S.A.' } },
  ];
  DB.audit_alertas = [
    ['banco_beneficiario', 'Dados bancários do beneficiário alterados', `${fav.nome}: dados bancários`, 'beatriz', 1, null],
    ['exclusao', 'Exclusão de lançamento', 'COMPRA DE EMBALAGENS · valor 6420.00 · data 2026-10-12', 'ana', 2, null],
    ['valor_pago', 'Valor de lançamento pago alterado', 'FRETE CARGA SALVADOR/BA: 9800.00 → 11800.00', 'ana', 3, null],
    ['papel_usuario', 'Papel ou áreas de usuário alterados', 'compras → financeiro', 'renata', 6, 'renata@exemplo.com.br'],
    ['trava_conta', 'Trava de conta removida', 'BANCO ALFA · até 2026-09-30', 'renata', 8, 'carlos@exemplo.com.br'],
  ].map(([regra, titulo, detalhe, u, d, visto], i) => ({ id: 500 + i, empresa_id: E, auditoria_id: regra === 'banco_beneficiario' ? 9002 : null, regra, titulo, detalhe, user_email: u + '@exemplo.com.br', criado_em: H(d, 1), visto_por: visto, visto_em: visto ? H(d - 1, 0) : null }));
  DB.audit_alertas_config = [];
}

// Uso da plataforma (SQL 099) — FICTÍCIOS
{
  DB.uso_config = []; DB.uso_eventos = [];
  const H = (d) => new Date(Date.now() - d * 864e5).toISOString();
  const telas = [['lancamentos', 214, 6, 61200, 286, 8.4], ['conciliacao', 132, 3, 47800, 362, 4.5], ['hoje', 410, 9, 22100, 54, 41.2], ['dashboard', 188, 7, 18400, 98, 22.3],
    ['paraquedas', 96, 4, 15800, 165, 12.5], ['compras/pedidos', 71, 3, 14100, 199, 9.9], ['fluxo-mensal', 64, 5, 11200, 175, 14.1], ['dre', 38, 4, 6900, 182, 18.4],
    ['fidc-recompras', 22, 2, 5300, 241, 9.1], ['cadastros/favorecidos', 57, 5, 4100, 72, 35.1], ['relatorio', 19, 3, 2600, 137, 57.9], ['decisoes', 31, 3, 2200, 71, 29.0]]
    .map(([rota, acessos, usuarios, segundos, media, rejeicao]) => ({ rota, acessos, usuarios, segundos, media, rejeicao }));
  const perfis = [['financeiro', 'lancamentos', 160, 48000], ['financeiro', 'conciliacao', 120, 44000], ['financeiro', 'fluxo-mensal', 40, 8000], ['financeiro', 'hoje', 180, 9000], ['financeiro', 'cadastros/favorecidos', 40, 3000],
    ['diretor', 'dashboard', 120, 12000], ['diretor', 'dre', 30, 6000], ['diretor', 'decisoes', 25, 2000], ['diretor', 'hoje', 90, 5000],
    ['compras', 'paraquedas', 90, 15000], ['compras', 'compras/pedidos', 70, 14000], ['compras', 'hoje', 60, 3000],
    ['admin', 'lancamentos', 50, 13000], ['admin', 'dashboard', 60, 6000], ['admin', 'fidc-recompras', 22, 5300], ['admin', 'hoje', 80, 5100]]
    .map(([papel, rota, acessos, segundos]) => ({ papel, rota, acessos, segundos }));
  const pessoas = [['Ana Souza', 'financeiro', 22, 241, 78400, 'lancamentos', 0], ['Beatriz Rocha', 'financeiro', 20, 198, 56300, 'conciliacao', 0], ['Renata Alves', 'admin', 18, 212, 29400, 'lancamentos', 0],
    ['Carlos Lima', 'diretor', 14, 265, 25000, 'dashboard', 1], ['Diego Martins', 'compras', 19, 220, 32000, 'paraquedas', 0], ['Fernanda Costa', 'financeiro', 6, 61, 8200, 'lancamentos', 4]]
    .map(([nome, papel, dias, acessos, segundos, tela_mais, d], i) => ({ user_id: 'u' + (i + 1), nome, email: nome.toLowerCase().split(' ')[0] + '@exemplo.com.br', papel, dias, acessos, segundos, tela_mais, ultimo: H(d) }));
  const forms = [['paraquedas', 'Novo pagamento antecipado', 41, 24, 17, 212], ['lancamentos', 'Novo lançamento', 186, 171, 15, 48], ['cadastros/favorecidos', 'Novo beneficiário', 23, 12, 11, 165],
    ['conciliacao', 'Criar lançamento a partir do extrato', 64, 57, 7, 31], ['fidc-recompras', 'Registrar recompra', 14, 9, 5, 274], ['compras/pedidos', 'Novo pedido de compra', 29, 26, 3, 120]]
    .map(([rota, titulo, abertos, concluidos, abandonos, seg_ate_desistir]) => ({ rota, titulo, abertos, concluidos, abandonos, seg_ate_desistir }));
  const erros = [['paraquedas', 'Informe o CNPJ ou CPF do fornecedor', 19, 3, 0], ['lancamentos', 'Informe o plano de contas', 14, 4, 1], ['cadastros/favorecidos', 'Já existe beneficiário com o documento #', 7, 2, 2],
    ['conciliacao', 'Período travado até #: peça ao administrador', 4, 2, 5], ['fidc-recompras', 'Escolha o motivo da recompra', 3, 1, 3]]
    .map(([rota, titulo, vezes, usuarios, d]) => ({ rota, titulo, vezes, usuarios, ultimo: H(d) }));
  const dias = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.now() - (29 - i) * 864e5), fds = [0, 6].includes(d.getDay());
    return { dia: d.toISOString().slice(0, 10), usuarios: fds ? (i % 3 ? 0 : 1) : 4 + ((i * 7) % 3), horas: fds ? 0.4 : 7 + ((i * 5) % 4) }; });
  window.RPC.uso_resumo = () => ({ rejeicao_segundos: 10, guardar_dias: 180,
    kpis: { usuarios: 6, membros: 8, acessos: 1342, horas: 63.4, dias_pessoa: 99, forms: 357, abandonos: 58, erros: 47 },
    telas, perfis, pessoas, forms, erros, dias,
    sem_acesso: [{ user_id: 'u7', nome: 'Gustavo Pereira', email: 'gustavo@exemplo.com.br', papel: 'leitura', ultimo: H(52) }, { user_id: 'u8', nome: 'Helena Dias', email: 'helena@exemplo.com.br', papel: 'vendas', ultimo: null }] });
}

// Privacidade e Acessos (SQL 100) — FICTÍCIOS
{
  const H = (d) => new Date(Date.now() - d * 864e5).toISOString(), D = (d) => H(d).slice(0, 10);
  const cfg = { empresa_id: E, inativos_dias: 60, inativos_acao: 'suspender', aviso_dias: 7, incluir_admin: false, incluir_portal: true, revisao_meses: 6, prazo_resposta_dias: 15, encarregado_nome: 'Renata Alves', encarregado_email: 'privacidade@exemplo.com.br' };
  DB.lgpd_config = [cfg];
  const mem = [['u3', 'Renata Alves', 'admin', 0, true, false], ['u1', 'Ana Souza', 'financeiro', 0], ['u2', 'Beatriz Rocha', 'financeiro', 1], ['u4', 'Carlos Lima', 'diretor', 3],
    ['u5', 'Diego Martins', 'compras', 2], ['u6', 'Fernanda Costa', 'financeiro', 12], ['u7', 'Gustavo Pereira', 'leitura', 56, false, false, 2], ['u8', 'Helena Dias', 'vendas', 41]]
    .map(([user_id, nome, papel, dias, eu, protegido, av]) => ({ user_id, nome, email: nome.toLowerCase().split(' ')[0] + '@exemplo.com.br', papel, areas: papel === 'leitura' ? ['cont'] : null, desde: '2026-01-05T10:00:00Z',
      ultimo: H(dias), dias, avisado_em: av ? H(av) : null, protegido: papel === 'admin', eu: !!eu }));
  window.RPC.acessos_situacao = () => ({ config: cfg, membros: mem,
    suspensos: [{ id: 'sx1', nome: 'Igor Nunes', email: 'igor@exemplo.com.br', papel: 'financeiro', motivo: 'Sem acesso há 61 dias (automático)', automatico: true, suspenso_em: H(9), suspenso_por: 'automático', reativado_em: null },
      { id: 'sx2', nome: 'Júlia Ramos', email: 'julia@exemplo.com.br', papel: 'compras', motivo: 'Saiu da empresa', automatico: false, suspenso_em: H(40), suspenso_por: 'renata@exemplo.com.br', reativado_em: null },
      { id: 'sx3', nome: 'Diego Martins', email: 'diego@exemplo.com.br', papel: 'compras', motivo: 'Férias de 70 dias', automatico: true, suspenso_em: H(120), suspenso_por: 'automático', reativado_em: H(100) }],
    portal: [{ id: 'p1', cliente: 'SUPERMERCADO BOA COMPRA LTDA', email: 'compras@boacompra.com.br', ativo: true, ultimo: H(3), dias: 3 },
      { id: 'p2', cliente: 'PADARIA PÃO DOURADO LTDA', email: 'financeiro@paodourado.com.br', ativo: true, ultimo: H(57), dias: 57 },
      { id: 'p3', cliente: 'DISTRIBUIDORA NORDESTE S.A.', email: 'contas@nordeste.com.br', ativo: false, ultimo: H(75), dias: 75, nunca: true }],
    revisoes: [{ revisado_em: H(190), revisado_por: 'renata@exemplo.com.br', mantidos: 8, suspensos: 1, observacao: 'Revisão semestral com a diretoria' }],
    ultima_revisao: H(190), proxima_revisao: D(7) });
  const pes = (pub) => (pub === 'equipe' ? mem.map(m => ({ nome: m.nome, email: m.email, aceito_em: ['u7', 'u8'].includes(m.user_id) ? null : H(m.dias + 1) }))
    : [{ nome: 'SUPERMERCADO BOA COMPRA LTDA', email: 'compras@boacompra.com.br', aceito_em: H(20) }, { nome: 'PADARIA PÃO DOURADO LTDA', email: 'financeiro@paodourado.com.br', aceito_em: null }]);
  window.RPC.lgpd_termos_situacao = () => ({
    equipe: { id: 't1', versao: 2, titulo: 'Termo de uso e aviso de privacidade', texto: '', publicado_em: H(30), publicado_por: 'renata@exemplo.com.br', pessoas: pes('equipe') },
    portal: { id: 't2', versao: 1, titulo: 'Aviso de privacidade do Portal do Cliente', texto: '', publicado_em: H(25), publicado_por: 'renata@exemplo.com.br', pessoas: pes('portal') } });
  window.RPC.lgpd_dados_titular = () => [
    { origem: 'colaborador', id: 'cx1', nome: 'MARIA APARECIDA SILVA', ativo: false, base_legal: 'Obrigação legal trabalhista e previdenciária (guarda mínima de 5 anos após o desligamento)',
      campos: { CPF: '123.456.789-09', 'Matrícula': '0458', Cargo: 'AUXILIAR DE PRODUÇÃO', Setor: 'EXTRUSÃO', 'Vínculo': 'clt', 'Situação': 'desligado', 'Admissão': '03/02/2022', 'Desligamento': '30/09/2026', Foto: 'sim', 'Histórico salarial': 4 } },
    { origem: 'favorecido', id: 'fx1', nome: 'MARIA APARECIDA SILVA', ativo: true, base_legal: 'Execução de contrato e obrigação legal (fiscal e contábil: os lançamentos e as notas ficam guardados)',
      campos: { Tipo: 'FORNECEDORES', CPF: '123.456.789-09', 'E-mail': 'maria.silva@exemplo.com.br', Pix: '123.456.789-09', 'Lançamentos ligados': 7 } },
    { origem: 'motorista', id: 'mx1', nome: 'MARIA APARECIDA SILVA', ativo: false, base_legal: 'Obrigação legal (Código de Trânsito e Lei 13.103/2015) e execução de contrato', campos: { CPF: '123.456.789-09', 'Vínculo': 'empregado', CNH: '0412****** · D · validade 12/03/2028' } }];
  DB.lgpd_solicitacoes = [
    ['Maria Aparecida Silva', '12345678909', 'maria.silva@exemplo.com.br', 'acesso', 'Pediu por e-mail a cópia dos dados após o desligamento', 4, 'aberta'],
    ['Paulo Henrique Souza', null, '(81) 99999-0000', 'anonimizacao', 'Ex-representante pediu a eliminação do cadastro', 16, 'aberta'],
    ['Joana Freitas', '98765432100', 'joana@exemplo.com.br', 'correcao', 'Endereço desatualizado', 30, 'atendida']]
    .map(([titular_nome, titular_documento, titular_contato, tipo, descricao, d, status], i) => ({ id: 'sl' + i, empresa_id: E, titular_nome, titular_documento, titular_contato, tipo, descricao,
      recebida_em: D(d), prazo: D(d - 15), status, resposta: status === 'atendida' ? 'Endereço corrigido no cadastro e confirmado por e-mail.' : null, atendida_em: status === 'atendida' ? H(d - 3) : null, registros: [] }));
}

// Painel da Diretoria (SQL 101) — FICTÍCIOS
{
  const venda = [812, 845, 790, 702, 768, 880, 905, 870, 931, 958, 902, 975, 921].map(v => v * 1000), dev = [12, 9, 15, 8, 11, 6, 14, 10, 9, 18, 7, 12, 24].map(v => v * 1000);
  const boa = [402, 418, 377, 351, 389, 426, 431, 415, 447, 452, 428, 461, 433].map(v => v * 1000), ref = [27, 30, 26, 25, 27, 29, 28, 27, 29, 31, 28, 30, 34].map(v => v * 1000);
  const med = [118, 124, 109, 98, 112, 127, 131, 122, 133, 138, 129, 141, 132], np = [109, 117, 100, 92, 105, 121, 124, 113, 127, 131, 122, 133, 119];
  window.RPC.diretoria_operacional = () => ({ meses: [], fat_venda: venda, fat_devolucao: dev, prod_boa: boa, prod_refugo: ref,
    rnc_mes: [5, 6, 4, 3, 5, 4, 6, 5, 3, 4, 5, 3, 7], rnc_cliente: [2, 3, 1, 1, 2, 1, 2, 2, 1, 1, 2, 1, 3], rnc_em_aberto: [6, 7, 6, 5, 6, 5, 7, 6, 5, 4, 5, 4, 6], rnc_custo: [3200, 4100, 1800, 1500, 2700, 900, 3300, 2500, 1200, 1100, 2400, 800, 5600],
    ent_notas: med.map(x => x + 4), ent_entregues: med, ent_medidas: med, ent_no_prazo: np, ent_problemas: [2, 3, 1, 1, 2, 1, 2, 2, 1, 2, 1, 1, 3],
    rj_pago: [0, 0, 0, 0, 0, 0, 0, 0, 0, 450000, 450000, 450000, 380000], prazo_entrega_dias: 3, meta_prazo_logistica: 95 });
  DB.diretoria_config = [{ empresa_id: E, tolerancia_pct: 10, rj_previsto: 450000, rj_processo: '0016214-76.2025.8.17.2480', rj_inicio: '2026-07-01', rj_planos: [], producao_setores: null, caixa_contas: null, ocultos: [] }];
  DB.diretoria_metas = [['caixa', 300000], ['faturamento', 950000], ['margem', 8], ['producao', 450000], ['perdas', 6.5], ['qualidade', 1], ['entregas', 95]]
    .map(([indicador, meta]) => ({ empresa_id: E, indicador, ano: 2026, meta }));
  DB.diretoria_comentarios = [{ empresa_id: E, mes: '2026-10-01', indicador: 'perdas', texto: 'Troca de resina do fornecedor na extrusora 2 aumentou a apara na 2ª quinzena; lote devolvido e fornecedor notificado.', autor: 'carlos@exemplo.com.br' },
    { empresa_id: E, mes: '2026-10-01', indicador: 'rj', texto: 'Parcela de outubro paga parcialmente; saldo de R$ 70 mil programado para 10/11.', autor: 'renata@exemplo.com.br' }];
  DB.prod_setores ||= [{ id: 'st1', empresa_id: E, nome: 'Extrusão', ativo: true, ordem: 1 }, { id: 'st2', empresa_id: E, nome: 'Impressão', ativo: true, ordem: 2 }, { id: 'st3', empresa_id: E, nome: 'Corte e solda', ativo: true, ordem: 3 }];
}

// Minha Manhã personalizada (SQL 102) — FICTÍCIOS
{
  const H = (h) => new Date(Date.now() - h * 36e5).toISOString();
  DB.manha_preferencias = [];
  const ont = '2026-11-06';
  window.RPC.manha_resumo = () => ({ desde: H(15.3), ontem: ont, detalhe_pessoas: true,
    mudou: { avisos: 3, notas: { saida: 14, entrada: 6 },
      por_tabela: [['lancamentos', 'fin', 23, 17, 5, 1, 2, 1.1], ['paraquedas', 'fin', 4, 2, 2, 0, 2, 2.4], ['prod_apontamentos', 'prd', 38, 38, 0, 0, 5, 0.7], ['qual_rnc', 'prd', 2, 1, 1, 0, 1, 5.2],
        ['compras_pedidos', 'cmp', 3, 2, 1, 0, 1, 3.9], ['log_carga_notas', 'log', 11, 0, 11, 0, 1, 1.8], ['favorecidos', 'cad', 2, 1, 1, 0, 2, 6.0]]
        .map(([tabela, area, total, incluiu, alterou, excluiu, pessoas, h]) => ({ tabela, area, total, incluiu, alterou, excluiu, pessoas, ultimo: H(h) })),
      recentes: [['beatriz', 'incluiu', 'lancamentos', 'TARIFA BANCÁRIA PIX', 1.1], ['ana', 'alterou', 'paraquedas', 'RESINAS DO BRASIL S.A.', 2.4], ['diego', 'incluiu', 'compras_pedidos', '418', 3.9],
        ['carlos', 'alterou', 'qual_rnc', 'Bobina com variação de espessura', 5.2], ['ana', 'excluiu', 'lancamentos', 'FRETE EM DUPLICIDADE', 6.5]]
        .map(([u, acao, tabela, rotulo, h]) => ({ user_email: u + '@exemplo.com.br', acao, tabela, rotulo, criado_em: H(h) })) },
    dia: { fin: { recebido: 186420.55, pago: 142310.18, lancamentos: 47 }, fat: { notas: 14, valor: 52380.4 }, entradas: { notas: 6, valor: 71240 },
      prod: { boa: 17850, refugo: 1210, apontamentos: 38 }, rnc: 1, log: { cargas: 3, entregues: 11, problemas: 1 } } });
}

// Central de Decisões (SQL 103) — FICTÍCIOS
{
  const H = (d, h = 0) => new Date(Date.now() - d * 864e5 - h * 36e5).toISOString(), D = (d) => H(d).slice(0, 10), F = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
  DB.decisoes_config = []; DB.decisoes_dia ||= [];
  const pessoas = [['u3', 'Renata Alves', 'admin'], ['u1', 'Ana Souza', 'financeiro'], ['u2', 'Beatriz Rocha', 'financeiro'], ['u4', 'Carlos Lima', 'diretor']].map(([user_id, nome, papel]) => ({ user_id, nome, papel }));
  const hist = [
    ['extratos', 'Conciliação', 'Importar os extratos parados', 'delegado', null, 'Beatriz Rocha', 'Importar o OFX do Banco Alfa e conciliar até segunda', 'renata', 0.1],
    ['cadastro-doc', 'Cadastro', 'Completar CNPJ/CPF dos beneficiários', 'adiado', F(10), null, 'Aguardando a planilha da contabilidade', 'ana', 1],
    ['fidc-barato', 'FIDC', 'Priorizar o fundo mais barato nas antecipações', 'resolvido', null, null, 'Borderô de quinta enviado à Negocial; a FS só para o Grupo Total', 'carlos', 2],
    ['caixa-minimo', 'Caixa', 'Cobrir a falta de caixa prevista', 'adiado', D(1), null, 'Esperar a liberação do borderô', 'renata', 6],
    ['pago-sem-conta', 'Caixa', 'Lançamentos pagos sem conta bancária', 'resolvido', null, null, 'Contas informadas nos 12 lançamentos de setembro', 'beatriz', 9],
  ];
  window.RPC.decisoes_situacao = () => ({
    atual: Object.fromEntries(hist.map(([k, origem, titulo, situacao, ate, dn, nota, u, d]) => [k, { situacao, ate, delegado_para: dn ? 'u2' : null, delegado_nome: dn, nota, por_email: u + '@exemplo.com.br', criado_em: H(d), assinatura: situacao === 'resolvido' ? (k === 'fidc-barato' ? 'x' : 'y') : null }])),
    historico: hist.map(([chave, origem, titulo, situacao, ate, delegado_nome, nota, u, d], i) => ({ id: i, chave, origem, titulo, situacao, ate, delegado_nome, nota, por_email: u + '@exemplo.com.br', criado_em: H(d, 2) })),
    pessoas });
  DB.saude_historico = Array.from({ length: 30 }, (_, i) => { const g = Math.round(58 + i * 0.6 + (i % 4) * 2 - (i % 7 === 3 ? 6 : 0)); return { empresa_id: E, dia: D(30 - i), geral: g,
    areas: { fin: g - 12 + (i % 3), com: 88, cmp: 92, prd: g - 2, qua: 80 + (i % 5), log: 90, fis: 85, gov: 76 + (i % 4) }, alertas: 14 - Math.floor(i / 4) }; });
  if (!DB.decisoes_dia.length) DB.decisoes_dia.push(...[[118, 0, 'Pendente', 182400], [117, 1, 'Aprovada', 151230], [116, 2, 'Aprovada', 96410], [115, 3, 'Rejeitada', -12300]].map(([numero, d, status, saldo_fim]) =>
    ({ id: 'dd' + numero, empresa_id: E, numero, data: D(d), status, saldo_fim, criado_em: H(d, 14), decidido_em: status !== 'Pendente' ? H(d, 12) : null, motivo: status === 'Rejeitada' ? 'Segurar o pagamento da resina até o borderô' : null, itens: [], contas: [] })));
}

// Meus Painéis (SQL 104) — FICTÍCIOS
DB.paineis = [
  { id: 'pn1', empresa_id: E, dono: 'u1', dono_nome: 'renata', nome: 'Diretoria', ordem: 1, compartilhado: true, cartoes: [
    { t: 'resumo_diretoria', tam: 3 }, { t: 'graf_faturamento', tam: 2 }, { t: 'ind_diretoria', tam: 1, cfg: { k: 'perdas' } },
    { t: 'graf_producao', tam: 2 }, { t: 'ind_diretoria', tam: 1, cfg: { k: 'entregas' } }, { t: 'graf_necessidade', tam: 2 }, { t: 'kpi_abertos', tam: 1 }] },
  { id: 'pn2', empresa_id: E, dono: 'u1', dono_nome: 'renata', nome: 'Visão do ano', ordem: 2, compartilhado: false, cartoes: [
    { t: 'kpi_saldo', tam: 1 }, { t: 'kpi_entradas_saidas', tam: 1 }, { t: 'kpi_resultado', tam: 1 }, { t: 'graf_entradas_saidas', tam: 2 }, { t: 'kpi_abertos', tam: 1 },
    { t: 'graf_composicao', tam: 1 }, { t: 'tab_saldos', tam: 2 }, { t: 'tab_vencimentos', tam: 3 }] },
  { id: 'pn3', empresa_id: E, dono: 'u4', dono_nome: 'carlos', nome: 'Fábrica', ordem: 1, compartilhado: true, cartoes: [{ t: 'graf_producao', tam: 2 }, { t: 'graf_qualidade', tam: 1 }, { t: 'graf_entregas', tam: 3 }] },
];

// Cenários de caixa (SQL 106) — FICTÍCIOS
DB.caixa_config = [{ empresa_id: E, caixa_minimo: 700000, horizonte_semanas: 13, contas: null, cenario_alerta: null, avisar: true, avisar_papeis: ['admin', 'diretor', 'financeiro'], avisar_semanas: 4 }];
DB.caixa_cenarios = [
  { id: 'cc0', empresa_id: E, nome: 'Otimista', tipo: 'otimista', cor: '#16a34a', ordem: 2, ativo: true, descricao: 'Recebe tudo no prazo e alonga os pagamentos a fornecedores em 7 dias.',
    premissas: { pagar_atraso_dias: 7, forecast_receitas_pct: 105, forecast_despesas_pct: 97 } },
  { id: 'cc1', empresa_id: E, nome: 'Pessimista', tipo: 'pessimista', cor: '#dc2626', ordem: 3, ativo: true, descricao: 'Inadimplência de 10%, atraso de 20 dias e receitas do forecast 15% abaixo.',
    premissas: { receber_pct: 90, receber_atraso_dias: 20, vencidos_receber_pct: 50, forecast_receitas_pct: 85, forecast_despesas_pct: 103 } },
  { id: 'cc2', empresa_id: E, nome: 'RJ homologada em dezembro', tipo: 'personalizado', cor: '#9333ea', ordem: 10, ativo: true, descricao: 'Base + parcelas do plano a partir de dezembro e venda do terreno em janeiro.',
    premissas: { rj: { ativo: true, passivo: 4800000, desagio_pct: 50, carencia_meses: 0, parcelas: 120, juros_aa_pct: 6, inicio: '2026-12', dia: 15 },
      eventos: [{ data: '2027-01-20', descricao: 'Venda do terreno (fictício)', valor: 350000 }] } },
];
window.RPC.caixa_registrar_alerta = () => false;

// Checklist do fechamento (SQL 107) — FICTÍCIOS (mês 10/2026; hoje = D+4)
DB.fechamento_config = [{ empresa_id: E, meta_dia_util: 5, papeis_fechar: ['admin', 'diretor'], exigir_checklist: true, lembrar: true, lembrete_dias_antes: 1, cobrar_atrasadas: true, avisar_reabertura: ['admin', 'diretor', 'financeiro'] }];
{
  const M = [
    [1, 'Importar e conciliar os extratos bancários', 'Extratos até o último dia do mês, sem movimento pendente.', 'Financeiro', 1, null, 'financeiro', 'ext', '#/conciliacao'],
    [2, 'Lançamentos pagos com conta bancária', 'Nenhum lançamento pago fora dos relatórios.', 'Financeiro', 1, null, 'financeiro', 'semconta', '#/lancamentos'],
    [3, 'Baixar ou reprogramar os títulos vencidos', 'Nada em aberto vencido até o fim do mês.', 'Financeiro', 2, 'u2', null, 'abertos', '#/abertos'],
    [4, 'Notas de venda ligadas ao financeiro', 'Toda nota de venda com recebimento, título ou borderô.', 'Faturamento', 2, null, 'financeiro', 'notas', '#/notas'],
    [5, 'Decidir os borderôs FIDC do mês', 'Nenhuma proposta pendente com operação no mês.', 'Financeiro', 2, 'u3', null, 'bord', '#/fidc-propostas'],
    [6, 'Prestação de contas dos pagamentos antecipados', 'Notas dos PAs pagos no mês recebidas ou cobradas.', 'Financeiro', 3, 'u2', null, null, '#/paraquedas'],
    [7, 'Justificar os desvios do orçamento', 'Contas fora da tolerância com justificativa.', 'Controladoria', 4, 'u2', null, 'orc', '#/controle-orcamento'],
    [8, 'Conferir a folha de outubro com o financeiro', 'Salários, encargos e adiantamentos lançados.', 'RH', 3, 'u5', null, null, '#/folha'],
    [9, 'Fechar e travar as contas bancárias', 'Cada conta conciliada, batendo e travada até o fim do mês.', 'Financeiro', 4, 'u1', null, 'contas', '#/fechamento'],
    [10, 'Revisar a DRE Gerencial e enviar à diretoria', 'Conferir as variações relevantes antes de enviar.', 'Controladoria', 5, 'u2', null, null, '#/dre'],
    [11, 'Enviar os documentos à contabilidade', 'Extratos, notas e relatórios do mês para o escritório contábil.', 'Contabilidade', 5, null, 'financeiro', null, null],
  ];
  const PZ = { 1: '2026-11-03', 2: '2026-11-04', 3: '2026-11-05', 4: '2026-11-06', 5: '2026-11-09' };
  DB.fechamento_modelos = M.map(([ordem, titulo, descricao, area, dia_util, responsavel, papel, etapa_auto, link]) => ({ id: 'fm' + ordem, empresa_id: E, ordem, titulo, descricao, area, dia_util, responsavel, papel, etapa_auto, link, obrigatoria: true, ativo: true }));
  const SIT = { 6: ['feita', 'u2', '2026-11-05T15:20:00Z', 'Notas de 9 PAs recebidas; 2 cobradas'], 11: ['nao_aplica', 'u2', '2026-11-06T10:00:00Z', 'Envio passou a ser pelo portal do escritório'] };
  DB.fechamento_tarefas = M.map(([ordem, titulo, descricao, area, dia_util, responsavel, papel, etapa_auto, link]) => {
    const s = SIT[ordem] || ['pendente', null, null, null];
    return { id: 'ft' + ordem, empresa_id: E, mes: '2026-10', modelo_id: 'fm' + ordem, ordem, titulo, descricao, area, dia_util, prazo: PZ[dia_util], responsavel, papel, etapa_auto, link, obrigatoria: true,
      situacao: s[0], feita_por: s[1], feita_em: s[2], observacao: s[3] };
  });
  DB.fechamento_meses = [];
  DB.fechamento_eventos = [
    { id: 2, empresa_id: E, mes: '2026-10', acao: 'tarefa', detalhe: 'Enviar os documentos à contabilidade: não se aplica (Envio passou a ser pelo portal do escritório)', por_email: 'ana@exemplo.com.br', em: '2026-11-06T10:00:00Z' },
    { id: 1, empresa_id: E, mes: '2026-10', acao: 'tarefa', detalhe: 'Prestação de contas dos pagamentos antecipados: feita (Notas de 9 PAs recebidas; 2 cobradas)', por_email: 'ana@exemplo.com.br', em: '2026-11-05T15:20:00Z' },
  ];
  window.RPC.fechamento_gerar = () => 0;
}

// Forecast contínuo (SQL 108) — FICTÍCIOS: budget e forecast 2026 a partir da média dos lançamentos, versões e centros de custo
{
  const planos = DB.plano_contas.filter(p => p.nivel === 2 && ['E', 'S'].includes(p.tipo));
  const media = {};
  for (const l of DB.lancamentos.filter(l => l.data.startsWith('2026') && l.status === 'Pago')) media[l.plano_id] = (media[l.plano_id] || 0) + +l.valor;
  let k = 0; DB.orcamentos = [];
  for (const p of planos) {
    const base = (media[p.id] || 0) / 10; if (base < 500) continue;
    for (let m = 1; m <= 12; m++) {
      const b = Math.round(base * (0.92 + ((k + m) % 5) * 0.03) / 100) * 100;
      DB.orcamentos.push({ id: 'ob' + (++k) + '-' + m, empresa_id: E, cenario: 'budget', ano: 2026, mes: m, plano_id: p.id, centro_custo_id: null, valor: b });
      DB.orcamentos.push({ id: 'of' + k + '-' + m, empresa_id: E, cenario: 'forecast', ano: 2026, mes: m, plano_id: p.id, centro_custo_id: null, valor: Math.round(b * (p.tipo === 'S' ? 1.04 : 0.97) / 100) * 100 });
    }
  }
  const dados = (f) => DB.orcamentos.filter(o => o.cenario === 'forecast').map(o => ({ p: o.plano_id, m: o.mes, v: Math.round(o.valor * f(o)) }));
  const tot = (d, t) => d.filter(x => DB.plano_contas.find(p => p.id === x.p).tipo === t).reduce((s, x) => s + x.v, 0);
  const V = [[0, null, 'inicial', '2026-08-04T12:00:00Z', () => 1.0], [8, 'tendencia', 'fechamento', '2026-09-05T13:10:00Z', (o) => o.mes > 8 ? 1.02 : 0.99], [9, 'tendencia', 'fechamento', '2026-10-06T13:10:00Z', (o) => o.mes > 9 ? 1.05 : 1.01], [9, 'media', 'manual', '2026-10-20T15:30:00Z', (o) => o.mes > 9 ? 0.98 : 1.01]];
  DB.forecast_versoes = V.map(([ref_mes, metodo, motivo, criado_em, f], i) => { const d = dados(f); return { id: 'fv' + i, empresa_id: E, ano: 2026, ref_mes, metodo, motivo, criado_em, dados: d, entradas: tot(d, 'E'), saidas: tot(d, 'S') }; });
  DB.orcamento_config = [{ empresa_id: E, tol_pct: 10, tol_valor: 5000, base_comparacao: 'budget', exigir_justificativa: true, prazo_justificar: 4, avisar: true, avisar_papeis: ['financeiro'], rolar_ao_fechar: true, metodo: 'tendencia', media_meses: 3, tendencia_limite: 30 }];
  const resp = { 'EXTRUSÃO': 'u1', 'CORTE E SOLDA': 'u3', 'ADMINISTRATIVO': 'u2', 'COMERCIAL': null };
  DB.centros_custo.forEach(c => { c.responsavel = resp[c.nome] ?? null; });
  const cc = (n) => DB.centros_custo.find(c => c.nome === n).id;
  DB.orcamento_cc_aprovacoes = [
    { empresa_id: E, ano: 2026, cenario: 'budget', centro_custo_id: cc('EXTRUSÃO'), situacao: 'enviado', total: 0, enviado_por: 'u2', enviado_em: '2026-11-06T14:00:00Z' },
    { empresa_id: E, ano: 2026, cenario: 'budget', centro_custo_id: cc('CORTE E SOLDA'), situacao: 'aprovado', total: 0, enviado_por: 'u2', enviado_em: '2026-11-03T10:00:00Z', decidido_em: '2026-11-04T09:00:00Z' },
    { empresa_id: E, ano: 2026, cenario: 'budget', centro_custo_id: cc('ADMINISTRATIVO'), situacao: 'devolvido', total: 0, enviado_por: 'u2', enviado_em: '2026-11-03T10:00:00Z', decidido_em: '2026-11-05T16:00:00Z', comentario: 'Faltou o reajuste do aluguel a partir de agosto.' },
  ];
  const PCT = { 'EXTRUSÃO': 0.45, 'CORTE E SOLDA': 0.25, 'ADMINISTRATIVO': 0.2, 'COMERCIAL': 0.1 };
  const valoresCC = (ccId, cen) => { const n = DB.centros_custo.find(c => c.id === ccId)?.nome; const f = PCT[n] || 0;
    return DB.orcamentos.filter(o => o.cenario === (cen || 'budget')).map(o => { const p = DB.plano_contas.find(x => x.id === o.plano_id);
      return p.tipo === 'S' ? { plano_id: o.plano_id, codigo: p.codigo, nome: p.nome, tipo: p.tipo, mes: o.mes, valor: Math.round(o.valor * f) } : null; }).filter(x => x && x.valor); };
  for (const a of DB.orcamento_cc_aprovacoes) a.total = valoresCC(a.centro_custo_id).reduce((s, x) => s + x.valor, 0) - (a.situacao === 'aprovado' ? 0 : 0);
  window.RPC.orcamento_cc_valores = (a) => valoresCC(a.p_cc, a.p_cenario);
  window.RPC.orcamento_cc_meus = () => DB.centros_custo.filter(c => c.responsavel === 'u1').map(c => { const a = DB.orcamento_cc_aprovacoes.find(x => x.centro_custo_id === c.id) || {};
    const tot = valoresCC(c.id).reduce((s, x) => s + x.valor, 0); return { centro_custo_id: c.id, nome: c.nome, cenario: a.cenario || 'budget', situacao: a.situacao || null, total: a.total, enviado_em: a.enviado_em, decidido_em: a.decidido_em, comentario: a.comentario, atual: tot }; });
  window.RPC.forecast_rolar = () => ({ realizado: 0, projetado: 0 });
}

// Alçadas e remessa CNAB (SQL 109) — FICTÍCIOS
{
  DB.pag_alcadas = [
    { id: 'pa1', empresa_id: E, nome: 'Até R$ 5 mil', valor_min: 0, valor_max: 5000, centro_custo_id: null, papeis: ['financeiro'], usuarios: [], aprovacoes: 1, ordem: 1, ativo: true },
    { id: 'pa2', empresa_id: E, nome: 'De R$ 5 mil a R$ 50 mil', valor_min: 5000.01, valor_max: 50000, centro_custo_id: null, papeis: ['diretor'], usuarios: [], aprovacoes: 1, ordem: 2, ativo: true },
    { id: 'pa3', empresa_id: E, nome: 'Acima de R$ 50 mil', valor_min: 50000.01, valor_max: null, centro_custo_id: null, papeis: ['diretor', 'admin'], usuarios: [], aprovacoes: 2, ordem: 3, ativo: true },
  ];
  DB.pag_config = [{ empresa_id: E, quem_elabora_nao_aprova: true, avisar_aprovadores: true }];
  const c0 = DB.contas[0]; Object.assign(c0, { banco_codigo: '341', agencia: '0123', agencia_dv: '', numero: '45678', conta_dv: '9', cnab_convenio: '', cnab_nsa: 6, cnab_layout: {} });
  const forn = DB.favorecidos.filter(f => f.tipo === 'FORNECEDORES').slice(0, 6);
  const bancos = [['237', '1234', '5', '56789', '0'], ['001', '3456', 'X', '112233', '4'], ['341', '0123', '', '99887', '1']];
  forn.forEach((f, i) => { f.documento = f.documento || `1234567800${String(i).padStart(2, '0')}95`.slice(0, 14);
    if (i % 3 === 2) Object.assign(f, { pix: 'financeiro@' + f.nome.toLowerCase().split(' ')[0] + '.com.br', pix_tipo: 'email' });
    else { const b = bancos[i % 3]; Object.assign(f, { banco_codigo: b[0], agencia: b[1], agencia_dv: b[2], conta_numero: b[3], conta_dv: b[4], conta_tipo: 'CC' }); } });
  const abertos = DB.lancamentos.filter(l => l.status === 'Em aberto' && DB.plano_contas.find(p => p.id === l.plano_id)?.tipo === 'S').slice(0, 7);
  abertos.forEach((l, i) => { if (!l.favorecido_id && forn[i % forn.length]) l.favorecido_id = forn[i % forn.length].id; });
  const vals = [1850, 3420, 12800, 27600, 64300, 980, 8450];
  DB.autorizacoes = [
    { id: 'au2', empresa_id: E, numero: 42, emissao: '2026-11-06', elaborado_por: 'Ana Souza', status: 'Pendente', total_listado: 186400, total_autorizado: vals.reduce((a, b) => a + b, 0), created_by: 'u2', created_at: '2026-11-06T15:00:00Z' },
    { id: 'au1', empresa_id: E, numero: 41, emissao: '2026-10-30', elaborado_por: 'Ana Souza', status: 'Aprovada', total_listado: 98000, total_autorizado: 41250, created_by: 'u2', created_at: '2026-10-30T15:00:00Z' },
  ];
  const fav = (l) => DB.favorecidos.find(f => f.id === l.favorecido_id)?.nome || 'Fornecedor';
  const alc = (v) => v <= 5000 ? 'pa1' : v <= 50000 ? 'pa2' : 'pa3';
  const sit2 = ['aprovado', 'aprovado', 'pendente', 'aprovado', 'pendente', 'aprovado', 'recusado'];
  DB.autorizacao_itens = [
    ...abertos.map((l, i) => ({ id: 'ai2' + i, autorizacao_id: 'au2', empresa_id: E, lancamento_id: l.id, vencimento: '2026-11-1' + (i % 9), favorecido: fav(l), descricao: l.descricao, valor: vals[i], autoriza: true, valor_autorizado: vals[i], alcada_id: alc(vals[i]), situacao: sit2[i] })),
    ...abertos.slice(0, 4).map((l, i) => ({ id: 'ai1' + i, autorizacao_id: 'au1', empresa_id: E, lancamento_id: l.id, vencimento: '2026-11-0' + (i + 3), favorecido: fav(l), descricao: l.descricao, valor: [9800, 12450, 7600, 11400][i], autoriza: true, valor_autorizado: [9800, 12450, 7600, 11400][i], alcada_id: 'pa2', situacao: 'aprovado' })),
  ];
  DB.pag_aprovacoes = [
    { id: 1, empresa_id: E, item_id: 'ai20', user_id: 'u2', email: 'ana@exemplo.com.br', aprovado: true, em: '2026-11-06T16:00:00Z' },
    { id: 2, empresa_id: E, item_id: 'ai23', user_id: 'u3', email: 'carlos@exemplo.com.br', aprovado: true, em: '2026-11-07T09:10:00Z' },
    { id: 3, empresa_id: E, item_id: 'ai24', user_id: 'u3', email: 'carlos@exemplo.com.br', aprovado: true, em: '2026-11-07T09:12:00Z' },
    { id: 4, empresa_id: E, item_id: 'ai26', user_id: 'u3', email: 'carlos@exemplo.com.br', aprovado: false, motivo: 'negociar o prazo com o fornecedor', em: '2026-11-07T09:13:00Z' },
  ];
  // um título com boleto
  if (abertos[1]) abertos[1].codigo_barras = '23797162800000124503456789012345678901234567';
  DB.pag_remessas = [{ id: 'pr6', empresa_id: E, conta_id: c0.id, autorizacao_id: 'au0', nsa: 6, data_pagamento: '2026-10-23', qtd: 5, total: 38720.4, arquivo: 'ARQUIVO FICTICIO', nome_arquivo: 'PAG_341_20261023_000006.REM', situacao: 'gerada', gerado_em: '2026-10-22T17:40:00Z' }];
  DB.pag_remessa_itens = [];
}
window.RPC.pag_remessa_criar = () => ({ id: 'prx', nsa: 7 });
window.RPC.pag_remessa_gravar = () => null;

// Comparador de fundos (SQL 110) — borderôs FICTÍCIOS de jan a jul/2026 para a série mensal
{
  const tx = { 'FUNDO ALFA': [2.15, 2.12, 2.18, 2.1, 2.08, 2.14, 2.11], 'FUNDO BETA': [2.5, 2.46, 2.52, 2.44, 2.47, 2.41, 2.43], 'FUNDO EXEMPLO FIDC': [2.62, 2.6, 2.55, 2.58, 2.49, 2.53, 2.5] };
  let k = 0;
  for (const [fundo, t] of Object.entries(tx)) t.forEach((taxa, i) => {
    for (const [pm, face] of [[28 + (i % 3) * 6, 61000 + i * 4300], [52 + (i % 2) * 14, 38000 + i * 2100]]) {
      const custo = Math.round(face * (taxa / 100) * pm / 30 / (1 + (taxa / 100) * pm / 30) * 100) / 100 + 60;
      DB.fidc_operacoes.push({ id: 'fox' + (++k), empresa_id: E, fundo, data: `2026-0${i + 1}-1${k % 9}`, bordero: 'X' + k, qtd_titulos: 6, valor_face: face, desagio: custo - 60, ad_valorem: 0, tarifas: 60, iof: 0, encargos: 0,
        recompra: 0, desc_sacado: 0, liquido: face - custo, prazo_medio: pm, custo_total: custo });
    }
  });
  for (const o of DB.fidc_operacoes) if (o.custo_total == null) o.custo_total = +o.desagio + +o.ad_valorem + +o.tarifas + +o.iof + +o.encargos;
  DB.fidc_comparador_config = [{ empresa_id: E, cdi_aa: 13.65, cdi_data: '2026-11-03', periodo_meses: 12, faixas_prazo: [30, 45, 60, 90], respeitar_limites: true, economia_minima: 100 }];
}

// Índices financeiros (SQL 111) — plano contábil resumido e balancetes mensais FICTÍCIOS (jan/2025 a nov/2026)
{
  const S = [['1', 'ATIVO'], ['1.1', 'ATIVO CIRCULANTE'], ['1.1.1', 'DISPONÍVEL'], ['1.1.2', 'CLIENTES'], ['1.1.3', 'OUTROS CRÉDITOS'], ['1.1.5', 'ESTOQUE'],
    ['1.2', 'ATIVO NÃO CIRCULANTE'], ['1.2.1', 'REALIZÁVEL A LONGO PRAZO'], ['1.2.3', 'IMOBILIZADO'], ['1.2.30.7', '(-) DEPRECIAÇÕES ACUMULADAS'],
    ['2', 'PASSIVO'], ['2.1', 'PASSIVO CIRCULANTE'], ['2.1.1', 'OBRIGAÇÕES DO CIRCULANTE'], ['2.1.3', 'FORNECEDORES'], ['2.1.4', 'OBRIGAÇÕES TRIBUTÁRIAS'], ['2.1.5', 'OBRIGAÇÕES TRABALHISTAS'],
    ['2.2', 'PASSIVO NÃO CIRCULANTE'], ['2.2.1', 'PASSIVO EXIGÍVEL A LONGO PRAZO'], ['2.3', 'PATRIMÔNIO LÍQUIDO'], ['2.3.1', 'CAPITAL SOCIAL'], ['2.3.5', 'LUCROS OU PREJUÍZOS ACUMULADOS'],
    ['3', 'CUSTOS E DESPESAS'], ['3.2', 'DESPESAS OPERACIONAIS'], ['3.2.1', 'DESPESAS COM VENDAS'], ['3.2.2', 'DESPESAS ADMINISTRATIVAS'], ['3.2.20.5', 'DESPESAS FINANCEIRAS'],
    ['4', 'RECEITAS'], ['4.1', 'RECEITAS OPERACIONAIS'], ['4.1.1', 'RECEITA BRUTA DE VENDAS'], ['4.1.2', '(-) DEDUÇÕES DA RECEITA BRUTA'], ['4.1.3', 'RECEITAS FINANCEIRAS'],
    ['5', 'CONTAS DE APURAÇÃO'], ['5.1', 'CUSTOS DOS PRODUTOS VENDIDOS']];
  const pai = (c) => { const p = c.split('.'); for (let n = p.length - 1; n > 0; n--) { const x = S.find(s => s[0] === p.slice(0, n).join('.')); if (x) return 'ix-' + x[0]; } return null; };
  DB.contab_contas = (DB.contab_contas || []).concat(S.map(([c, d]) => ({ id: 'ix-' + c, empresa_id: E, classificacao: c, descricao: d, tipo: 'S', natureza: ['1', '3', '5'].includes(c[0]) ? 'D' : 'C', nivel: c.split('.').length, pai_id: pai(c) })));
  const A = {}; // analíticas: uma por grupo
  for (const c of ['1.1.1', '1.1.2', '1.1.3', '1.1.5', '1.2.1', '1.2.3', '1.2.30.7', '2.1.1', '2.1.3', '2.1.4', '2.1.5', '2.2.1', '2.3.1', '2.3.5', '3.2.1', '3.2.2', '3.2.20.5', '4.1.1', '4.1.2', '4.1.3', '5.1']) {
    A[c] = 'ixa-' + c; DB.contab_contas.push({ id: A[c], empresa_id: E, classificacao: c + '.1.0001', descricao: S.find(s => s[0] === c)[1] + ' (exemplo)', tipo: 'A', natureza: ['1', '3', '5'].includes(c[0]) ? 'D' : 'C', nivel: c.split('.').length + 2, pai_id: 'ix-' + c });
  }
  DB.contab_saldos_abertura = [{ empresa_id: E, conta_id: A['1.1.1'], data: '2024-12-31', saldo: 0 }];
  DB.contab_balancetes = DB.contab_balancetes || [];
  DB.indices_config = [];
  DB.indices_comentarios = [{ empresa_id: E, mes: '2026-10-01', texto: 'A liquidez corrente voltou a subir em outubro com a renegociação de fornecedores para 60 dias. O prazo de recebimento caiu com a cessão de títulos ao FIDC.\nPróximo passo: alongar a dívida bancária de curto prazo.', atualizado_em: '2026-11-05T10:00:00Z' }];
  // série mensal: t = 0 (jan/2025) … 22 (nov/2026); valores redondos e fictícios
  const t0 = (ym) => (+ym.slice(0, 4) - 2025) * 12 + (+ym.slice(5, 7) - 1);
  const fluxo = (t) => { const rb = 2600000 + 180000 * Math.sin(t / 2) + 9000 * t; return { rb, ded: rb * 0.22, cmv: rb * 0.78 * 0.66, dv: rb * 0.05, da: 205000, df: 128000 - 1500 * t, rf: 6000, dep: 75000 }; };
  const saldoFim = (t) => {
    const crise = Math.exp(-((t - 15) ** 2) / 18);   // aperto no meio de 2026
    const v = {
      '1.1.1': 260000 - 170000 * crise + 4000 * t, '1.1.2': 2300000 - 380000 * crise - 9000 * t, '1.1.3': 310000, '1.1.5': 1500000 + 250000 * crise, '1.2.1': 420000,
      '1.2.3': 9200000 + 20000 * t, '1.2.30.7': -(3100000 + 75000 * (t + 1)),
      '2.1.1': -(1350000 + 220000 * crise - 8000 * t), '2.1.3': -(1450000 + 300000 * crise + 8000 * t), '2.1.4': -820000, '2.1.5': -460000, '2.2.1': -(5200000 - 30000 * t), '2.3.1': -3000000,
    };
    // resultado do ano corrente (jan até o mês) nas contas de resultado
    const ano = Math.floor(t / 12) * 12; const ac = { '4.1.1': 0, '4.1.2': 0, '5.1': 0, '3.2.1': 0, '3.2.2': 0, '3.2.20.5': 0, '4.1.3': 0 };
    for (let k = ano; k <= t; k++) { const f = fluxo(k); ac['4.1.1'] -= f.rb; ac['4.1.2'] += f.ded; ac['5.1'] += f.cmv; ac['3.2.1'] += f.dv; ac['3.2.2'] += f.da + f.dep; ac['3.2.20.5'] += f.df; ac['4.1.3'] -= f.rf; }
    Object.assign(v, ac);
    v['2.3.5'] = -Object.values(v).reduce((s, x) => s + x, 0);   // prejuízos acumulados fecham o balanço
    return v;
  };
  window.RPC.contab_balancete_gerencial = (a) => {
    const t = t0(String(a.p_fim)); if (t < 0) return [];
    const fim = saldoFim(t), ini = t % 12 === 0 ? Object.fromEntries(Object.keys(fim).map(k => [k, /^[345]/.test(k) ? 0 : saldoFim(t - 1)[k]])) : saldoFim(t - 1);
    const f = fluxo(t), mov = { '4.1.1': [0, f.rb], '4.1.2': [f.ded, 0], '5.1': [f.cmv, 0], '3.2.1': [f.dv, 0], '3.2.2': [f.da + f.dep, 0], '3.2.20.5': [f.df, 0], '4.1.3': [0, f.rf], '1.2.30.7': [0, f.dep] };
    return Object.keys(fim).map(c => { const d = fim[c] - (ini[c] || 0); const [db, cr] = mov[c] || (d >= 0 ? [d, 0] : [0, -d]);
      return { conta_id: A[c], saldo_anterior: Math.round((ini[c] || 0) * 100) / 100, debito: Math.round(db * 100) / 100, credito: Math.round(cr * 100) / 100, saldo_atual: Math.round(fim[c] * 100) / 100 }; });
  };
}

// Implantação do estoque (SQL 112) — situação FICTÍCIA no meio da implantação
{
  DB.est_implantacao_config = [];
  DB.est_implantacao_etapas = [
    { empresa_id: E, etapa: 'espelho', responsavel: 'Controladoria', prevista: '2026-11-04', observacao: 'Saldo de 31/10 exportado do Iniflex' },
    { empresa_id: E, etapa: 'cadastro', responsavel: 'Compras', prevista: '2026-11-13' },
    { empresa_id: E, etapa: 'depara', responsavel: 'Compras', prevista: '2026-11-06' },
    { empresa_id: E, etapa: 'cfop', responsavel: 'Fiscal', prevista: '2026-11-12' },
    { empresa_id: E, etapa: 'saldo', responsavel: 'Controladoria', prevista: '2026-11-20' },
  ];
  window.RPC.est_implantacao_situacao = (a) => ({
    desde: a.p_desde || '2025-11-08',
    espelho: { qtd: 1, data_ref: '2026-10-31', linhas: 1284, valor: 3864210.55, depositos: 6 },
    locais: { ativos: 14, setores: 3, setores_sem_local: 0 },
    cadastro: { produtos: 1655, nao_acabados: 767, esp_linhas: 1284, esp_ligadas: 1037, esp_valor: 3864210.55, esp_valor_ligado: 3520114.9, sem_familia: 4 },
    depara: { qtd: 1102 },
    prontidao: { resumo: [
      { sentido: 'entrada', resultado: 'ok', itens: 4120, valor: 21450300 }, { sentido: 'entrada', resultado: 'nao_movimenta', itens: 610, valor: 1880400 },
      { sentido: 'entrada', resultado: 'sem_produto', itens: 362, valor: 1715200 }, { sentido: 'entrada', resultado: 'sem_regra', itens: 48, valor: 96400 },
      { sentido: 'saida', resultado: 'ok', itens: 9210, valor: 30875000 }, { sentido: 'saida', resultado: 'nao_movimenta', itens: 130, valor: 412000 },
      { sentido: 'saida', resultado: 'sem_regra', itens: 21, valor: 58300 } ],
      cfops_sem_regra: [{ sentido: 'entrada', cfop: '1949', itens: 41, valor: 82100, exemplo: 'PALETE DE MADEIRA (RETORNO)' }, { sentido: 'saida', cfop: '5915', itens: 21, valor: 58300, exemplo: 'CILINDRO PARA CONSERTO' }, { sentido: 'entrada', cfop: '1916', itens: 7, valor: 14300, exemplo: 'RETORNO DE CONSERTO' }] },
    saldo: { implantado_em: null, movimentos: 0, valor: 0 },
    automatico: { ligado: false, pendencias: 0 },
    fechamento: { qtd: 0, ultimo: null },
  });
}

// OEE (SQL 113) — números FICTÍCIOS por máquina e período (a função do banco é simulada aqui)
{
  DB.prod_oee_config = [{ empresa_id: E, meta_oee: 65, meta_disp: 85, meta_perf: 85, meta_qual: 95, atencao_pp: 10, metas_maquina: {}, contar_os_manutencao: true }];
  // perfil de cada máquina: disponibilidade, desempenho e refugo médios
  const PERF = { 'EXT-01': [0.86, 0.84, 0.045], 'EXT-02': [0.74, 0.79, 0.07], 'IMP-01': [0.81, 0.72, 0.03], 'CS-01': [0.66, 0.88, 0.055] };
  const MOT = [['Setup / troca de pedido', true], ['Falta de material', false], ['Ajuste de solda', false], ['Limpeza programada', true], ['Falta de operador', false], ['Troca de bobina', false]];
  window.RPC.prod_oee = (a) => {
    const de = a.p_de, ate = a.p_ate, g = a.p_grupo || 'dia', dias = [];
    for (let d = new Date(de + 'T12:00:00'); d.toISOString().slice(0, 10) <= ate; d.setDate(d.getDate() + 1)) dias.push(d.toISOString().slice(0, 10));
    const perDe = (d) => { if (g === 'dia') return d; if (g === 'mes') return d.slice(0, 8) + '01'; const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
    const grupos = new Map(); for (const d of dias) (grupos.get(perDe(d)) || grupos.set(perDe(d), []).get(perDe(d))).push(d);
    const linhas = [], paradas = [], refugos = [];
    DB.prod_maquinas.forEach((m, mi) => {
      const [dsp, pf, rf] = PERF[m.codigo] || [0.8, 0.8, 0.05];
      let k = 0;
      for (const [per, ds] of grupos) {
        k++; const onda = 1 + 0.06 * Math.sin(k / 1.7 + mi), cal = 22 * ds.length, plan = cal * 0.07, tp = cal - plan;
        const run = tp * Math.min(0.98, dsp * onda), prod = run * m.capacidade_kg_h * Math.min(0.99, pf * (2 - onda) ** 0.3), ref = prod * rf * (2 - onda);
        const os = mi === 1 && k % 3 === 0 ? 6.5 : 0, naoPl = Math.max(0, (tp - run) * 0.62 - os);
        linhas.push({ maquina_id: m.id, per, horas_cal: cal, dias: ds.length, horas_run: +run.toFixed(2), bom: Math.round(prod - ref), refugo: Math.round(ref), apont: ds.length * 3, h_plan: +plan.toFixed(2), h_nao_plan: +naoPl.toFixed(2), h_os: os, qtd_os: os ? 1 : 0 });
      }
      const tot = dias.length * 22;
      MOT.forEach(([motivo, planejada], j) => { const h = tot * (planejada ? 0.035 : [0, 0.05, 0.018, 0, 0.012, 0.022][j]) * (1 + mi * 0.15); if (h > 0) paradas.push({ maquina_id: m.id, motivo, planejada, qtd: Math.max(1, Math.round(h / 1.4)), horas: +h.toFixed(2) }); });
      if (mi === 1) paradas.push({ maquina_id: m.id, motivo: 'Manutenção (OS corretiva)', planejada: false, qtd: 2, horas: 13 });
      [['Bolha / furo no filme', 0.42], ['Espessura fora', 0.25], ['Registro de impressão', 0.18], ['Solda fraca', 0.15]].forEach(([motivo, p]) => refugos.push({ maquina_id: m.id, motivo, kg: Math.round(tot * m.capacidade_kg_h * 0.8 * (PERF[m.codigo]?.[2] || 0.05) * p) }));
    });
    return { de, ate, grupo: g, linhas, paradas, refugos };
  };
}

// Custo das OPs (SQL 114) — composição FICTÍCIA de algumas OPs (a função do banco é simulada aqui)
{
  DB.prod_custo_config = [{ empresa_id: E, custo_hora_padrao: 180, ratear_manutencao: true, dias_preco: 90, tolerancia_pct: 10, margem_minima_pct: 15 }];
  const OPS = [
    [1203, 'PA-210 BOBINA PEAD 30CM 0,05', 'FARMÁCIAS', 1800, 1760, 74, 8.42, 8.31, 0, 12.6, 260, 14.4, 9.6, 'concluida', '2026-11-03'],
    [1198, 'PA-100 SACO PEBD 40X60 0,10', 'SUPERMERCADOS', 5200, 5060, 310, 8.37, 8.31, 2950, 18.5, 380, 13.9, 11.2, 'concluida', '2026-10-28'],
    [1195, 'PA-100 SACO PEBD 40X60 0,10', 'ATACADO', 3000, 2810, 290, 9.25, 8.31, 1840, 15.2, 650, 13.9, 10.4, 'concluida', '2026-10-22'],
    [1191, 'PA-210 BOBINA PEAD 30CM 0,05', 'DISTRIBUIDORA', 2400, 2390, 61, 8.25, 8.31, 0, 13.0, 0, 14.6, 9.7, 'concluida', '2026-10-15'],
    [1187, 'PA-305 SACOLA ALÇA CAMISETA', 'SUPERMERCADOS', 1500, 1430, 95, 9.10, 8.85, 1120, 11.4, 210, 13.4, 11.8, 'concluida', '2026-10-09'],
    [1204, 'PA-100 SACO PEBD 40X60 0,10', 'SUPERMERCADOS', 4800, 2160, 140, 8.33, 8.31, 0, 7.1, 0, null, 10.1, 'em_producao', '2026-11-07'],
  ];
  const bruto = ([numero, produto, cliente, qtd, bom, ref, cMat, cMatOrc, tinta, horas, manut, preco, horasOrc, status, ref_dt], i) => ({
    ordem: { id: 'opc' + i, numero, numero_iniflex: String(81000 + numero), produto, quantidade: qtd, unidade: 'KG', status, cliente, referencia: ref_dt },
    producao: { bom, refugo: ref },
    material: [{ codigo: 'MP-001', descricao: 'RESINA PEBD LINEAR', qtd: Math.round((bom + ref) * 0.93), custo: cMat, fonte: 'custo médio', valor: Math.round((bom + ref) * 0.93 * cMat * 100) / 100 },
      { codigo: 'MP-002', descricao: 'MASTERBATCH BRANCO', qtd: Math.round((bom + ref) * 0.07), custo: 14.2, fonte: i === 4 ? 'última compra' : 'custo médio', valor: Math.round((bom + ref) * 0.07 * 14.2 * 100) / 100 }],
    tinta: tinta ? [{ numero: 300 + i, cor: 'AZUL PROCESSO', kg: Math.round(tinta / 38), valor: tinta }] : [],
    maquina: [{ codigo: 'EXT-01', nome: 'EXTRUSORA 1', setor: 'Extrusão', horas: Math.round(horas * 0.6 * 10) / 10, custo_hora: 180, valor: Math.round(horas * 0.6 * 180) },
      { codigo: 'CS-01', nome: 'CORTE E SOLDA 1', setor: 'Corte e solda', horas: Math.round(horas * 0.4 * 10) / 10, custo_hora: 120, valor: Math.round(horas * 0.4 * 120) }],
    manutencao: manut ? [{ maquina_id: 'm', mes: ref_dt.slice(0, 8) + '01', horas_op: Math.round(horas * 0.6), horas_mes: 410, custo_mes: Math.round(manut * 410 / (horas * 0.6)), valor: manut }] : [],
    orcado: { material: [{ codigo: 'MP-001', valor: Math.round(qtd * 1.02 * 0.93 * cMatOrc) }, { codigo: 'MP-002', valor: Math.round(qtd * 1.02 * 0.07 * 14.2) }], maquina: [{ setor: 'Extrusão', horas: horasOrc, custo_hora: 180, valor: horasOrc * 180 * qtd / 1000 }], tem_estrutura: true },
    venda: { preco, valor: preco ? preco * 20000 : null, qtd: preco ? 20000 : null, notas: preco ? 9 : 0, dias: 90 },
  });
  const LISTA = OPS.map(bruto);
  window.RPC.prod_custo_ops = () => LISTA;
  window.RPC.prod_custo_op = (a) => LISTA.find(x => x.ordem.id === a.p_ordem) || LISTA[0];
}

// Rastreabilidade (SQL 115) — caminho FICTÍCIO de um lote de resina até os clientes
{
  DB.prod_rastreio_config = [{ empresa_id: E, qr_link: true, exigir_nota: true }];
  const o1 = { id: 'rto1', numero: 1188, numero_iniflex: '81188', produto: 'PI-040 BOBINA PEBD 40CM 0,08 (extrusão)', cliente: 'SUPERMERCADOS', status: 'concluida', emissao: '2026-10-12' };
  const o2 = { id: 'rto2', numero: 1190, numero_iniflex: '81190', produto: 'PA-100 SACO PEBD 40X60 0,10 IMPRESSO', cliente: 'SUPERMERCADOS', status: 'concluida', emissao: '2026-10-14' };
  const b = (codigo, ordem_id, peso, sit, extra = {}) => ({ id: 'rtb-' + codigo, codigo, ordem_id, peso_kg: peso, situacao: sit, qualidade: 'liberada', maquina: ordem_id === 'rto1' ? 'EXT-01' : 'IMP-01', criado_em: '2026-10-13T10:00:00Z', ...extra });
  const bob = [b('B-104511', 'rto1', 612.4, 'consumida', { lote_materia: 'LT-BK-2291' }), b('B-104512', 'rto1', 598.1, 'consumida', { lote_materia: 'LT-BK-2291' }), b('B-104513', 'rto1', 605.0, 'estoque', { lote_materia: 'LT-BK-2291', qualidade: 'bloqueada' }),
    b('B-104620', 'rto2', 590.2, 'expedida', { mae_id: 'rtb-B-104511', nota_id: 'rtn1', nota: 4561, expedida_em: '2026-10-16T14:00:00Z' }), b('B-104621', 'rto2', 583.7, 'expedida', { mae_id: 'rtb-B-104512', nota_id: 'rtn2', nota: 4570, expedida_em: '2026-10-18T09:00:00Z' })];
  window.RPC.prod_rastrear = (a) => ({
    termo: String(a.p_termo || '').toUpperCase(), achados: [{ tipo: 'lote', txt: 'Lote ' + String(a.p_termo || '').toUpperCase() }],
    ops: [o1, o2], bobinas: bob,
    materiais: [{ ordem_id: 'rto1', codigo: 'MP-001', descricao: 'RESINA PEBD LINEAR', lote: 'LT-BK-2291', lote_fornecedor: 'BRK-26-0918-A', qtd: 1450, fornecedor: 'RESINAS DO BRASIL S.A.', nota_entrada: 88214, nota_entrada_data: '2026-10-02' },
      { ordem_id: 'rto1', codigo: 'MP-002', descricao: 'MASTERBATCH BRANCO', lote: 'MB-7731', qtd: 95, fornecedor: 'COLOR MASTER LTDA', nota_entrada: 1182, nota_entrada_data: '2026-09-25' }],
    tintas: [{ ordem_id: 'rto2', numero: 312, cor: 'AZUL PROCESSO', lote: 'TI-312', kg: 38.5, situacao: 'entregue', componentes: [{ codigo: 'TN-BASE-AZ', lote: 'L-5521', lote_fornecedor: 'SK-2210' }, { codigo: 'TN-VERNIZ', lote: 'L-5490' }] }],
    qualidade: [{ tipo: 'inspeção', numero: 211, situacao: 'aprovada', ordem_id: 'rto1' }, { tipo: 'RNC', numero: 37, situacao: 'em_analise', bobina_id: 'rtb-B-104513' }],
    notas: [{ id: 'rtn1', numero: 4561, emissao: '2026-10-16', cliente: 'SUPERMERCADOS EXEMPLO LTDA', cnpj: '11', uf: 'PE', bobinas: 1, kg: 590.2, carga: 88, entrega: 'entregue' },
      { id: 'rtn2', numero: 4570, emissao: '2026-10-18', cliente: 'ATACADO MODELO S.A.', cnpj: '22', uf: 'PB', bobinas: 1, kg: 583.7, carga: 91, entrega: 'pendente' }],
  });
}

// Preventivas por horas e peças críticas (SQL 116) — situação FICTÍCIA
{
  const hoje = new Date('2026-11-08T12:00:00'), d = (n) => { const x = new Date(hoje); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  window.RPC.man_preventivas_horas = () => [
    { plano_id: 'ph1', plano: 'Troca do óleo da redutora', equipamento: 'EXT-02 EXTRUSORA 2', criticidade: 'A', a_cada_horas: 2000, desde_ultima: 2045, pct: 102.3, ritmo_h_dia: 19.4, dias_restantes: 0, previsao: d(0), fonte: 'horímetro + apontamentos', os_aberta: 1 },
    { plano_id: 'ph2', plano: 'Revisão das resistências do cilindro', equipamento: 'EXT-01 EXTRUSORA 1', criticidade: 'A', a_cada_horas: 1500, desde_ultima: 1388, pct: 92.5, ritmo_h_dia: 20.1, dias_restantes: 5.6, previsao: d(6), fonte: 'horímetro + apontamentos', os_aberta: 1 },
    { plano_id: 'ph3', plano: 'Lubrificação dos rolos de impressão', equipamento: 'IMP-01 IMPRESSORA FLEXO', criticidade: 'B', a_cada_horas: 500, desde_ultima: 341, pct: 68.2, ritmo_h_dia: 16.8, dias_restantes: 9.5, previsao: d(10), fonte: 'apontamentos', os_aberta: 0 },
    { plano_id: 'ph4', plano: 'Troca da lâmina de solda', equipamento: 'CS-01 CORTE E SOLDA 1', criticidade: 'B', a_cada_horas: 800, desde_ultima: 302, pct: 37.8, ritmo_h_dia: 14.2, dias_restantes: 35.1, previsao: d(36), fonte: 'apontamentos', os_aberta: 0 },
    { plano_id: 'ph5', plano: 'Inspeção do bobinador', equipamento: 'EXT-02 EXTRUSORA 2', criticidade: 'A', a_cada_horas: 1000, desde_ultima: 210, pct: 21, ritmo_h_dia: 19.4, dias_restantes: 40.7, previsao: d(41), fonte: 'horímetro + apontamentos', os_aberta: 0 }];
  window.RPC.man_pecas_situacao = () => [
    { id: 'pc1', produto_id: 'pp1', codigo: 'PC-RES-220', descricao: 'RESISTÊNCIA CERÂMICA 220V 1500W', unidade: 'UN', equipamento: 'EXT-01 EXTRUSORA 1', minimo: 4, ponto_pedido: 6, saldo: 3, consumo_12m: 14, previsto_planos: 4, situacao: 'abaixo', ultimo_preco: 385.0 },
    { id: 'pc2', produto_id: 'pp2', codigo: 'PC-LAM-800', descricao: 'LÂMINA DE SOLDA 800 MM', unidade: 'UN', equipamento: 'CS-01 CORTE E SOLDA 1', minimo: 2, ponto_pedido: 3, saldo: 3, consumo_12m: 9, previsto_planos: 1, situacao: 'comprar', ultimo_preco: 212.4 },
    { id: 'pc3', produto_id: 'pp3', codigo: 'PC-ROL-6206', descricao: 'ROLAMENTO 6206 2RS', unidade: 'UN', equipamento: null, minimo: 6, ponto_pedido: 10, saldo: 18, consumo_12m: 22, previsto_planos: 2, situacao: 'ok', ultimo_preco: 48.9 },
    { id: 'pc4', produto_id: 'pp4', codigo: 'PC-OLEO-220', descricao: 'ÓLEO REDUTOR ISO 220 (BALDE 20 L)', unidade: 'UN', equipamento: 'EXT-02 EXTRUSORA 2', minimo: 1, ponto_pedido: 2, saldo: 2, consumo_12m: 5, previsto_planos: 1, situacao: 'comprar', ultimo_preco: 690.0 },
    { id: 'pc5', produto_id: 'pp5', codigo: 'PC-COR-B68', descricao: 'CORREIA B-68', unidade: 'UN', equipamento: 'IMP-01 IMPRESSORA FLEXO', minimo: 2, ponto_pedido: 3, saldo: 5, consumo_12m: 4, previsto_planos: 0, situacao: 'ok', ultimo_preco: 75.3 }];
  DB.man_parametros = (DB.man_parametros || []).map(p => ({ ...p, gerar_horas_pct: 90, dias_ritmo: 30, horizonte_pecas_dias: 30, avisar_pecas: true, avisar_pecas_dias: 7 }));
}

// Previsão de tinta (SQL 117) — programação e fichas FICTÍCIAS
{
  const d = (n) => { const x = new Date('2026-11-08T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  const CO = [['tpc1', 'AZ-286', 'AZUL PROCESSO 286', '#0033a0'], ['tpc2', 'VM-485', 'VERMELHO 485', '#da291c'], ['tpc3', 'AM-109', 'AMARELO 109', '#ffd100'], ['tpc4', 'BR-OP', 'BRANCO OPACO', '#f4f4f4'], ['tpc5', 'VD-354', 'VERDE 354', '#00b140']];
  const P = [['tpp1', 'PA-100', 'SACO PEBD 40X60 0,10 IMPRESSO'], ['tpp2', 'PA-305', 'SACOLA ALÇA CAMISETA'], ['tpp3', 'PA-410', 'SACO PADARIA 30X45']];
  DB.tin_previsao_config = [{ empresa_id: E, horizonte_dias: 14, ops_media: 10, consumo_padrao_g_kg: 0, setor_impressao_id: null }];
  DB.tin_produto_cores = [['tpp1', 'tpc1', 9.5], ['tpp1', 'tpc4', 14], ['tpp2', 'tpc2', null], ['tpp2', 'tpc3', 6.2], ['tpp3', 'tpc5', 7.8]].map(([produto_id, cor_id, consumo_g_kg], i) => ({ id: 'tpf' + i, empresa_id: E, produto_id, cor_id, consumo_g_kg }));
  DB.produtos = DB.produtos.concat(P.filter(([id]) => !DB.produtos.some(x => x.id === id)).map(([id, codigo, descricao]) => ({ id, empresa_id: E, codigo, descricao, unidade: 'KG', tipo_sped: '04', ativo: true })));
  DB.tin_cores = (DB.tin_cores || []).concat(CO.filter(([id]) => !(DB.tin_cores || []).some(c => c.id === id)).map(([id, codigo, nome, hex]) => ({ id, empresa_id: E, codigo, nome, hex, ativo: true })));
  window.RPC.tin_consumo_real = () => [{ produto_id: 'tpp1', cor_id: 'tpc1', ops: 8, g_kg: 10.4 }, { produto_id: 'tpp1', cor_id: 'tpc4', ops: 8, g_kg: 13.1 }, { produto_id: 'tpp2', cor_id: 'tpc2', ops: 5, g_kg: 8.9 }, { produto_id: 'tpp2', cor_id: 'tpc3', ops: 5, g_kg: 7.6 }];
  const op = (n, prod, cli, dd, kgp, gkg, fonte) => ({ op: n, numero_iniflex: String(81000 + n), produto: prod, cliente: cli, data: d(dd), kg_produto: kgp, g_kg: gkg, fonte, kg_tinta: Math.round(kgp * gkg) / 1000 });
  window.RPC.tin_previsao = () => ({ horizonte: 14, ate: d(14), cores: [
    { cor_id: 'tpc1', codigo: 'AZ-286', nome: 'AZUL PROCESSO 286', hex: '#0033a0', necessidade: 68.4, sobra: 12.5, preparar: 55.9, primeira: d(1), tem_receita: true, sobras: [{ ordem: 298, lote: 'TI-298', kg: 7.5, validade: d(9) }, { ordem: 305, lote: 'TI-305', kg: 5.0, validade: d(21) }],
      ops: [op(1206, 'PA-100 SACO PEBD 40X60 0,10 IMPRESSO', 'ATACADO', 1, 3200, 9.5, 'ficha'), op(1211, 'PA-100 SACO PEBD 40X60 0,10 IMPRESSO', 'SUPERMERCADOS', 6, 4000, 9.5, 'ficha')] },
    { cor_id: 'tpc4', codigo: 'BR-OP', nome: 'BRANCO OPACO', hex: '#f4f4f4', necessidade: 100.8, sobra: 0, preparar: 100.8, primeira: d(1), tem_receita: true, sobras: [], ops: [op(1206, 'PA-100 SACO PEBD 40X60 0,10 IMPRESSO', 'ATACADO', 1, 3200, 14, 'ficha'), op(1211, 'PA-100 SACO PEBD 40X60 0,10 IMPRESSO', 'SUPERMERCADOS', 6, 4000, 14, 'ficha')] },
    { cor_id: 'tpc2', codigo: 'VM-485', nome: 'VERMELHO 485', hex: '#da291c', necessidade: 22.3, sobra: 9.2, preparar: 13.1, primeira: d(3), tem_receita: true, sobras: [{ ordem: 301, lote: 'TI-301', kg: 9.2, validade: d(15) }], ops: [op(1208, 'PA-305 SACOLA ALÇA CAMISETA', 'FARMÁCIAS', 3, 2500, 8.9, 'média de 5 OP(s)')] },
    { cor_id: 'tpc3', codigo: 'AM-109', nome: 'AMARELO 109', hex: '#ffd100', necessidade: 15.5, sobra: 0, preparar: 15.5, primeira: d(3), tem_receita: false, sobras: [], ops: [op(1208, 'PA-305 SACOLA ALÇA CAMISETA', 'FARMÁCIAS', 3, 2500, 6.2, 'ficha')] }],
    insumos: [{ codigo: 'TN-BASE-BR', descricao: 'BASE BRANCA NC', unidade: 'KG', necessidade: 78.6, saldo: 64 }, { codigo: 'TN-BASE-AZ', descricao: 'CONCENTRADO AZUL FTALO', unidade: 'KG', necessidade: 31.3, saldo: 58 },
      { codigo: 'SOLV-ACET', descricao: 'ACETATO DE ETILA', unidade: 'KG', necessidade: 42.5, saldo: 180 }, { codigo: 'TN-BASE-VM', descricao: 'CONCENTRADO VERMELHO RUBI', unidade: 'KG', necessidade: 7.9, saldo: 12 }],
    sem_ficha: [{ op: 1213, produto: 'PA-512 SACO FRUTAS 25X35', produto_id: null, data: d(9), kg: 1800 }], sem_consumo: [],
    sobras_paradas: [{ ordem: 288, cor: 'LJ-151 LARANJA 151', hex: '#ff8200', lote: 'TI-288', kg: 6.3, validade: d(4) }, { ordem: 292, cor: 'PT-PRETO PRETO', hex: '#111', lote: 'TI-292', kg: 11.8, validade: d(26) }] });
  DB.tin_receitas = DB.tin_receitas || [];
}

// Planta ao vivo (SQL 118) — planta e situação FICTÍCIAS: produzindo, em manutenção, parada longa e setup
{
  const [s0, s1, s2] = DB.prod_setores, M = (c) => DB.prod_maquinas.find(m => m.codigo === c);
  const agoraMenos = (min) => new Date(Date.now() - min * 6e4).toISOString();
  DB.prod_planta = [{ empresa_id: E, largura_m: 52, profundidade_m: 24, elementos: [
    { id: 'pe1', t: 'setor', x: 2, y: 2, w: 14, d: 16, nome: s0.nome, setor_id: s0.id }, { id: 'pe2', t: 'setor', x: 20, y: 2, w: 12, d: 16, nome: s1.nome, setor_id: s1.id },
    { id: 'pe3', t: 'setor', x: 36, y: 2, w: 13, d: 16, nome: s2.nome, setor_id: s2.id }, { id: 'pe4', t: 'seta', de: 'pe1', para: 'pe2' }, { id: 'pe5', t: 'seta', de: 'pe2', para: 'pe3' },
    { id: 'pe6', t: 'corredor', x: 1, y: 19.5, w: 50, d: 2.5 }] }];
  [['EXT-01', 4, 4, 'extrusora'], ['EXT-02', 4, 11, 'extrusora'], ['IMP-01', 22, 6, 'impressora'], ['CS-01', 38, 6, 'corte_solda']].forEach(([c, x, y, tv]) => Object.assign(M(c), { pos_x: x, pos_y: y, rotacao: 0, tipo_visual: tv }));
  DB.prod_motivos = [['pm-fm', 'Falta de material', false], ['pm-man', 'Manutenção corretiva', false], ['pm-set', 'Setup / troca de pedido', true]].map(([id, nome, planejada]) => ({ id, empresa_id: E, tipo: 'parada', nome, planejada, ativo: true }));
  const op = DB.prod_ordens.find(o => o.status === 'em_producao') || DB.prod_ordens[0];
  DB.prod_apontamentos = [{ id: 'pa-vivo', empresa_id: E, ordem_id: op.id, maquina_id: M('EXT-01').id, setor_id: s0.id, inicio: agoraMenos(150), fim: null, qtd_boa: 0, refugo: 0, operador_nome: 'ANA PAULA FERREIRA', origem: 'plataforma' }];
  DB.prod_bobinas = (DB.prod_bobinas || []).concat([1, 2, 3, 4].map(i => ({ id: 'pbv' + i, empresa_id: E, codigo: 'B-1047' + i, ordem_id: op.id, apontamento_id: 'pa-vivo', maquina_id: M('EXT-01').id, peso_kg: 112 + i * 3, situacao: 'estoque', qualidade: 'liberada' })));
  DB.prod_paradas = [{ id: 'pp-man', empresa_id: E, maquina_id: M('EXT-02').id, motivo_id: 'pm-man', inicio: agoraMenos(52), fim: null },
    { id: 'pp-fm', empresa_id: E, maquina_id: M('IMP-01').id, motivo_id: 'pm-fm', inicio: agoraMenos(38), fim: null },
    { id: 'pp-set', empresa_id: E, maquina_id: M('CS-01').id, motivo_id: 'pm-set', inicio: agoraMenos(12), fim: null }];
  DB.prod_planta_config = [{ empresa_id: E, atualizar_seg: 30, parada_longa_min: 20, avisar_parada: true, avisar_papeis: ['admin', 'diretor'], tempo_real: true }];
  // OS aberta que parou a EXT-02 (o equipamento ligado à máquina vem junto, como no select com join)
  const eq = (DB.man_equipamentos || []).find(e => e.maquina_id === M('EXT-02').id) || { id: 'me-ext2' };
  DB.man_ordens = (DB.man_ordens || []).map(o => ({ ...o, man_equipamentos: { maquina_id: (DB.man_equipamentos || []).find(e => e.id === o.equipamento_id)?.maquina_id || null } }));
  DB.man_ordens.push({ id: 'mo-vivo', empresa_id: E, numero: 131, equipamento_id: eq.id, tipo: 'corretiva', prioridade: 'alta', situacao: 'em_execucao', descricao: 'Resistência da zona 3 queimada', responsavel: 'Marcos Lima', maquina_parou: true, solicitada_em: agoraMenos(55), parada_inicio: agoraMenos(52), parada_id: 'pp-man', man_equipamentos: { maquina_id: M('EXT-02').id } });
}

// Reposição de estoque (SQL 119) — cálculo FICTÍCIO com o estoque já implantado
{
  DB.est_reposicao_config = [{ empresa_id: E, janela_dias: 90, nivel_servico: 95, lead_time_padrao: 15, intervalo_compra_dias: 15, parado_dias: 90, fonte: 'auto' }];
  const R = (id, codigo, descricao, un, familia, d, sd, lt, ltf, minAt, ppAt, saldo, ped, custo, parado) => {
    const es = Math.round(1.65 * sd * Math.sqrt(lt) * 10) / 10, pp = Math.round((d * lt + es) * 10) / 10, mx = Math.round((pp + d * 15) * 10) / 10;
    const sit = d === 0 && saldo > 0 && parado >= 90 ? 'parado' : saldo <= es ? 'critico' : saldo + ped <= pp ? 'comprar' : saldo > mx * 2 ? 'excesso' : 'ok';
    return { produto_id: id, codigo, descricao, unidade: un, familia, fonte: 'kardex', consumo_janela: Math.round(d * 90), consumo_dia: d, sigma_dia: sd, lead_time: lt, lead_fonte: ltf, estoque_seguranca: es, ponto_pedido: pp, estoque_maximo: mx,
      minimo_atual: minAt, ponto_atual: ppAt, saldo, em_pedido: ped, cobertura_dias: d ? Math.round(saldo / d * 10) / 10 : null, giro_anual: d && saldo ? Math.round(d * 365 / saldo * 100) / 100 : null,
      dias_sem_saida: parado, valor_saldo: Math.round(saldo * custo * 100) / 100, custo, sugestao: sit === 'critico' || sit === 'comprar' ? Math.max(0, Math.round((mx - saldo - ped) * 10) / 10) : 0, situacao: sit };
  };
  window.RPC.est_reposicao = () => [
    R('rp1', 'MP-001', 'RESINA PEBD LINEAR', 'KG', 'Resinas', 1420, 380, 12, 'real', 8000, 15000, 1800, 0, 8.4, 0),
    R('rp2', 'MP-002', 'MASTERBATCH BRANCO', 'KG', 'Masterbatch', 96, 31, 20, 'produto', 500, 1500, 1820, 1000, 14.2, 1),
    R('rp3', 'MP-007', 'RESINA PEAD SOPRO', 'KG', 'Resinas', 610, 190, 12, 'real', 3000, 6000, 3950, 2500, 8.9, 0),
    R('rp4', 'TN-BASE-AZ', 'CONCENTRADO AZUL FTALO', 'KG', 'Tintas e insumos', 4.8, 2.1, 25, 'padrão', 20, 60, 110, 0, 62.5, 2),
    R('rp5', 'IN-TUB-3', 'TUBETE 3 POLEGADAS', 'UN', 'Embalagens', 210, 55, 7, 'real', 800, 2000, 2650, 0, 2.15, 0),
    R('rp6', 'MP-019', 'ADITIVO ANTIBLOQUEIO', 'KG', 'Aditivos', 0, 0, 15, 'padrão', 50, 100, 375, 0, 22.4, 143),
    R('rp7', 'IN-FITA-48', 'FITA ADESIVA 48 MM', 'UN', 'Embalagens', 18, 6, 5, 'real', 50, 120, 820, 0, 4.9, 3)];
}

// Inventário cíclico (SQL 120) — contagens FICTÍCIAS no estoque já implantado
{
  DB.est_config = DB.est_config && DB.est_config.length ? DB.est_config.map(c => ({ dias_retroativos: 60, custo_desvio_pct: 50, exigir_documento: true, papeis_consulta: ['leitura'], ...c, implantado_em: c.implantado_em || '2026-10-01' })) : [{ empresa_id: E, implantado_em: '2026-10-01', dias_retroativos: 60, custo_desvio_pct: 50, exigir_documento: true, papeis_consulta: ['leitura'] }];
  DB.est_inv_config = [{ empresa_id: E, dias_a: 30, dias_b: 60, dias_c: 120, itens_por_contagem: 20, tolerancia_pct: 2, tolerancia_valor: 100, contagem_cega: true, recontar: true, papeis_aprovacao: ['admin', 'diretor', 'financeiro'] }];
  const lc = (c) => DB.est_locais.find(l => l.codigo === c)?.id;
  const PR = (codigo, descricao, unidade, tipo = 'materia_prima') => { let p = DB.produtos.find(x => x.codigo === codigo); if (!p) { p = { id: 'pi-' + codigo, empresa_id: E, codigo, descricao, unidade, tipo, ativo: true }; DB.produtos.push(p); } return p.id; };
  const it = [
    ['MP-001', 'RESINA PEBD LINEAR', 'KG', 'A', 1800, 8.4], ['MP-007', 'RESINA PEAD SOPRO', 'KG', 'A', 3950, 8.9], ['MP-002', 'MASTERBATCH BRANCO', 'KG', 'B', 1820, 14.2],
    ['MP-019', 'ADITIVO ANTIBLOQUEIO', 'KG', 'C', 375, 22.4], ['MP-021', 'MASTERBATCH PRETO', 'KG', 'B', 640, 12.9], ['MP-030', 'ADITIVO DESLIZANTE', 'KG', 'C', 210, 19.8]].map(([c, d, u, cl, s, cu]) => ({ p: PR(c, d, u), cl, s, cu }));
  const lt = DB.est_lotes.find(l => l.codigo === 'L-2610-01');
  const I = (cont, k, sit, contado, recontado, quem, just, lote) => ({ id: `ii-${cont}-${k}`, empresa_id: E, contagem_id: cont, produto_id: it[k].p, lote_id: lote || null, classe: it[k].cl, saldo_sistema: it[k].s, custo: it[k].cu,
    contado, recontado, contado_por: quem, contado_em: contado == null ? null : '2026-11-08T09:' + (10 + k) + ':00Z', situacao: sit, justificativa: just || null });
  DB.est_inv_contagens = [
    { id: 'ic14', empresa_id: E, numero: 14, local_id: lc('MP'), situacao: 'aberta', criada_por: 'beatriz.rocha@exemplo.com', criada_em: '2026-11-08T08:40:00Z' },
    { id: 'ic13', empresa_id: E, numero: 13, local_id: lc('MP'), situacao: 'em_aprovacao', criada_por: 'beatriz.rocha@exemplo.com', criada_em: '2026-11-06T08:30:00Z', enviada_em: '2026-11-06T11:05:00Z' },
    { id: 'ic12', empresa_id: E, numero: 12, local_id: lc('INS') || lc('MP'), situacao: 'aprovada', criada_por: 'beatriz.rocha@exemplo.com', criada_em: '2026-11-03T08:30:00Z', decidida_por: 'carlos.lima@exemplo.com', decidida_em: '2026-11-03T16:20:00Z' }];
  DB.est_inv_itens = [
    I('ic14', 0, 'ok', 1795, null, 'ana.ferreira@exemplo.com', null, lt?.id), I('ic14', 1, 'recontar', 3810, null, 'ana.ferreira@exemplo.com'), I('ic14', 2, 'pendente', null, null, null),
    I('ic14', 3, 'pendente', null, null, null), I('ic14', 4, 'ok', 640, null, 'ana.ferreira@exemplo.com'), I('ic14', 5, 'pendente', null, null, null),
    I('ic13', 0, 'ok', 1802, null, 'ana.ferreira@exemplo.com'), I('ic13', 1, 'divergente', 3700, 3720, 'ana.ferreira@exemplo.com', 'Big bag rasgado no fundo do corredor 3'),
    I('ic13', 2, 'ok', 1818, null, 'ana.ferreira@exemplo.com'), I('ic13', 3, 'divergente', 402, 400, 'ana.ferreira@exemplo.com', 'Sacos achados na área de pesagem'),
    I('ic13', 4, 'ok', 641, null, 'ana.ferreira@exemplo.com'), I('ic13', 5, 'ok', 210, null, 'ana.ferreira@exemplo.com'),
    I('ic12', 2, 'ok', 1820, null, 'bruno.lima@exemplo.com'), I('ic12', 4, 'ajustado', 610, 612, 'bruno.lima@exemplo.com', 'Falta de 1 saco')];
  const hoje = Date.parse('2026-11-08');
  window.RPC.est_inv_abc = () => [...it.map((x, k) => ({ produto_id: x.p, classe: x.cl, valor: x.s * x.cu, ultima_contagem: k < 5 ? '2026-11-06T10:00:00Z' : null })),
    ...Array.from({ length: 34 }, (_, k) => ({ produto_id: 'abc-' + k, classe: k < 4 ? 'A' : k < 12 ? 'B' : 'C', valor: 1000, ultima_contagem: k % 3 ? new Date(hoje - (k * 6) * 864e5).toISOString() : null }))];

  // Inventário geral (SQL 182) — o inventário do dia 01, FICTÍCIO: três locais, um contando, um em auditoria e um concluído
  DB.est_ig_config = [{ empresa_id: E, amostra_pct: 100, amostra_classe_a: true, amostra_divergentes: true, tolerancia_pct: 2, tolerancia_valor: 100, dif_auditoria_pct: 0.5, papeis_aprovacao: ['admin', 'diretor', 'financeiro'], aprovar_quem_contou: false, fechar_mes: true, esconder_saldo: true }];
  DB.est_ig_inventarios = [
    { id: 'ig-2', empresa_id: E, numero: 2, referencia: '2026-10-31', implantacao: false, situacao: 'aberto', observacao: 'Inventário do dia 01', criado_nome: 'Renata Alves', criado_em: '2026-11-01T06:50:00Z' },
    { id: 'ig-1', empresa_id: E, numero: 1, referencia: '2026-09-30', implantacao: true, situacao: 'aprovado', criado_nome: 'Ana Souza', criado_em: '2026-10-01T06:45:00Z', decidido_nome: 'Carlos Lima', decidido_em: '2026-10-01T15:20:00Z', ajustes: 148, valor_ajuste: 412380.5, mes_fechado: true }];
  const G = (k, cod, resp, rn, aud, an, sit, extra = {}) => ({ id: 'igl-' + k, inventario_id: 'ig-2', empresa_id: E, local_id: lc(cod), responsavel_id: resp, responsavel_nome: rn, auditor_id: aud, auditor_nome: an, situacao: sit, ...extra });
  DB.est_ig_locais = [G(1, 'MP', 'u4', 'Beatriz Rocha', 'u2', 'Ana Souza', 'contando', { iniciado_em: '2026-11-01T07:05:00Z' }),
    G(2, 'INS', 'u2', 'Ana Souza', 'u3', 'Carlos Lima', 'auditando', { iniciado_em: '2026-11-01T07:00:00Z', contado_em: '2026-11-01T08:10:00Z' }),
    G(3, 'UC', 'u3', 'Carlos Lima', 'u4', 'Beatriz Rocha', 'concluido', { iniciado_em: '2026-11-01T07:00:00Z', contado_em: '2026-11-01T07:48:00Z', auditado_em: '2026-11-01T08:35:00Z', concluido_em: '2026-11-01T08:52:00Z' })].filter(l => l.local_id);
  const igl = (k) => DB.est_ig_locais.find(l => l.id === 'igl-' + k) || {};
  const X = (k, loc, cod, desc, un, sis, custo, cont, aud, ter, fim, sit, just) => ({ item_id: 'igi-' + k, ig_local_id: 'igl-' + loc, local_id: igl(loc).local_id, produto_id: 'pi-' + cod, codigo: cod, descricao: desc, unidade: un, lote: null, saldo_ref: sis, custo,
    contado: cont, na_amostra: loc !== 1, auditado: aud, terceira: ter, final: fim, situacao: sit, incluido: cod === 'UC-044', justificativa: just || null, diferenca: (fim ?? cont) == null ? null : (fim ?? cont) - sis, valor: (fim ?? cont) == null ? null : Math.round(((fim ?? cont) - sis) * custo * 100) / 100, movimento_id: null });
  const det = [
    X(1, 1, 'MP-001', 'RESINA PEBD LINEAR', 'KG', 1800, 8.4, 1795, null, null, null, 'contado'), X(2, 1, 'MP-007', 'RESINA PEAD SOPRO', 'KG', 3950, 8.9, 3950, null, null, null, 'contado'),
    X(3, 1, 'MP-002', 'MASTERBATCH BRANCO', 'KG', 1820, 14.2, null, null, null, null, 'pendente'), X(4, 1, 'MP-019', 'ADITIVO ANTIBLOQUEIO', 'KG', 375, 22.4, null, null, null, null, 'pendente'),
    X(5, 1, 'MP-021', 'MASTERBATCH PRETO', 'KG', 640, 12.9, 640, null, null, null, 'contado'), X(6, 1, 'MP-030', 'ADITIVO DESLIZANTE', 'KG', 210, 19.8, null, null, null, null, 'pendente'),
    X(7, 2, 'IN-010', 'TINTA FLEXO AZUL', 'KG', 86, 41.5, 84, 84, null, null, 'contado'), X(8, 2, 'IN-014', 'SOLVENTE ACETATO', 'L', 400, 9.7, 380, null, null, null, 'contado'),
    X(9, 2, 'IN-031', 'TUBETE 76 MM', 'UN', 1250, 1.85, 1250, 1250, null, null, 'contado'), X(10, 2, 'IN-040', 'FITA ADESIVA 48 MM', 'RL', 96, 6.2, 96, null, null, null, 'contado'),
    X(11, 3, 'UC-003', 'LUVA DE MALHA', 'PAR', 240, 4.9, 236, 236, null, 236, 'conferido'), X(12, 3, 'UC-011', 'ESTILETE INDUSTRIAL', 'UN', 60, 12.5, 60, 60, null, 60, 'conferido'),
    X(13, 3, 'UC-020', 'DESENGRAXANTE 5 L', 'UN', 18, 64, 15, 16, 16, 16, 'resolvido', 'Dois galões estavam na manutenção'), X(14, 3, 'UC-027', 'PROTETOR AURICULAR', 'UN', 500, 1.2, 500, 500, null, 500, 'conferido'),
    X(15, 3, 'UC-044', 'ÓCULOS DE PROTEÇÃO', 'UN', 0, 9.8, 12, 12, null, 12, 'conferido')].filter(i => i.local_id);
  Object.assign(window.RPC, {
    est_ig_pessoas: () => DB.membros.filter(m => ['admin', 'financeiro', 'diretor', 'compras'].includes(m.papel)).map(m => ({ user_id: m.user_id, nome: m.nome, papel: m.papel })),
    est_ig_detalhe: (a) => (a.p_inventario === 'ig-2' ? det : []),
    est_ig_andamento: (a) => (a.p_inventario !== 'ig-2' ? [] : DB.est_ig_locais.map(l => { const L = det.filter(i => i.ig_local_id === l.id); return { ig_local_id: l.id, itens: L.length, contados: L.filter(i => i.contado != null).length,
      na_amostra: L.filter(i => i.na_amostra).length, auditados: L.filter(i => i.auditado != null).length, divergentes: 0, resolvidos: L.filter(i => i.situacao === 'resolvido').length }; })),
    est_ig_acuracidade: (a) => (a.p_inventario !== 'ig-2' ? [] : DB.est_ig_locais.map(l => { const L = det.filter(i => i.ig_local_id === l.id && i.contado != null), ok = L.filter(i => Math.abs(i.diferenca) <= i.saldo_ref * 0.02 && Math.abs(i.valor) <= 100).length;
      const vs = L.reduce((t, i) => t + i.saldo_ref * i.custo, 0), vd = L.reduce((t, i) => t + Math.abs(i.valor), 0);
      return { ig_local_id: l.id, local_id: l.local_id, itens: L.length, itens_certos: ok, pct_itens: L.length ? Math.round(1000 * ok / L.length) / 10 : null, valor_sistema: vs, valor_diferenca: vd, pct_valor: vs ? Math.round(1000 * (1 - vd / vs)) / 10 : null,
        auditados: L.filter(i => i.auditado != null).length, divergiu_auditoria: L.filter(i => i.terceira != null).length, pct_auditoria: null, minutos_contagem: l.contado_em ? Math.round((Date.parse(l.contado_em) - Date.parse(l.iniciado_em)) / 6e4) : null, minutos_auditoria: null }; })),
    est_ig_lista: (a) => det.filter(i => i.ig_local_id === a.p_ig_local).map(i => ({ item_id: i.item_id, produto_id: i.produto_id, codigo: i.codigo, descricao: i.descricao, unidade: i.unidade, etiqueta: null, lote_id: null, lote: null, lote_etiqueta: null,
      quantidade: i.contado, feito: i.contado != null, incluido: i.incluido, situacao: i.situacao, papel: 'contador', contado: null, auditado: null })),
    est_ig_contar: () => null, est_ig_incluir: () => 'igi-x', est_ig_concluir_contagem: () => 'auditando', est_ig_concluir_auditoria: () => 'concluido', est_ig_terceira: () => 'concluido',
    est_ig_aprovar: () => ({ ajustes: 5, valor: -214.6, mes_fechado: true, implantacao: false }), est_ig_cancelar: () => null, est_ig_trocar: () => null, est_ig_custo: () => null, est_ig_config_salvar: () => null, est_ig_abrir: () => 'ig-2' });

  // Recebimento conferido (SQL 186) — notas FICTÍCIAS a receber, uma conferência em andamento e as recebidas
  DB.est_config = (DB.est_config || []).map(c => ({ ...c, entrada_por: 'recebimento', receb_desde: '2026-11-01', receb_cega: true, receb_tolerancia_pct: 0.5 }));
  const NF = (id, numero, emit_nome, emissao, v_nf) => ({ id, numero, serie: '1', emit_nome, emit_doc: '11222333000155', emissao, v_nf });
  const NFS = [NF('rn1', 48213, 'PETROQUÍMICA EXEMPLO', '2026-11-19', 61250), NF('rn2', 9921, 'TINTAS GRÁFICAS EXEMPLO', '2026-11-20', 8420.5), NF('rn3', 1530, 'EMBALAGENS ALFA', '2026-11-21', 3190),
    NF('rn4', 77801, 'DISTRIBUIDORA DE RESINAS ALFA', '2026-11-12', 40500), NF('rn5', 3312, 'FITAS E ADESIVOS BETA', '2026-11-10', 960)];
  DB.nfe_notas = [...(DB.nfe_notas || []), ...NFS.map(x => ({ ...x, empresa_id: E, tipo: 'entrada', emissao_propria: false, situacao: 'autorizada' }))];
  DB.est_recebimentos = [
    { id: 'rc3', empresa_id: E, numero: 14, nota_id: 'rn3', situacao: 'conferindo', conferente_nome: 'Beatriz Rocha', iniciado_em: '2026-11-22T13:05:00Z', divergencias: 0 },
    { id: 'rc2', empresa_id: E, numero: 13, nota_id: 'rn4', situacao: 'conferido', data: '2026-11-14', conferente_nome: 'Beatriz Rocha', conferido_em: '2026-11-14T10:20:00Z', divergencias: 1, observacao: 'Um saco rasgado', nfe_notas: { numero: 77801, emit_nome: 'DISTRIBUIDORA DE RESINAS ALFA', emissao: '2026-11-12' } },
    { id: 'rc1', empresa_id: E, numero: 12, nota_id: 'rn5', situacao: 'conferido', data: '2026-11-11', conferente_nome: 'Carlos Lima', conferido_em: '2026-11-11T15:00:00Z', divergencias: 0, nfe_notas: { numero: 3312, emit_nome: 'FITAS E ADESIVOS BETA', emissao: '2026-11-10' } }];
  const RI = { rc3: [
      { item_id: 'ri1', n_item: 1, cprod: 'CX-TB76', xprod: 'TUBETE PAPELAO 76MM CX 100', ucom: 'CX', produto_codigo: 'IN-031', produto_descricao: 'TUBETE 76 MM', qtd_nota: 12, contada: 12, avariada: 0 },
      { item_id: 'ri2', n_item: 2, cprod: 'FT-48', xprod: 'FITA ADESIVA 48X100 TRANSP', ucom: 'RL', produto_codigo: 'IN-040', produto_descricao: 'FITA ADESIVA 48 MM', qtd_nota: 144, contada: 140, avariada: 4 },
      { item_id: 'ri3', n_item: 3, cprod: 'SC-60X90', xprod: 'SACO PLASTICO 60X90 PCT 100', ucom: 'PCT', produto_codigo: null, produto_descricao: null, qtd_nota: 20, contada: null, avariada: 0 },
      { item_id: 'ri4', n_item: 4, cprod: 'ETQ-100', xprod: 'ETIQUETA 100X150 ROLO', ucom: 'RL', produto_codigo: 'IN-052', produto_descricao: 'ETIQUETA 100X150', qtd_nota: 30, contada: null, avariada: 0 }],
    rc2: [{ item_id: 'rj1', n_item: 1, cprod: 'PEBD-2022', xprod: 'POLIETILENO BAIXA DENSIDADE 2022N SC 25KG', ucom: 'SC', produto_codigo: 'MP-001', produto_descricao: 'RESINA PEBD LINEAR', qtd_nota: 180, contada: 180, avariada: 1, qtd_entra: 179, divergencia: 'avariado 1' }] };
  Object.assign(window.RPC, {
    est_receb_fila: () => [['rn1', null, 0], ['rn2', 'rcd', 0], ['rn3', 'rc3', 2]].map(([id, rid, cont]) => { const x = NFS.find(y => y.id === id); const it = RI[rid] ? RI[rid].length : (id === 'rn1' ? 2 : 6);
      return { nota_id: id, numero: x.numero, serie: x.serie, emit_nome: x.emit_nome, emit_doc: x.emit_doc, emissao: x.emissao, v_nf: x.v_nf, itens: it, recebimento_id: rid, situacao: rid === 'rcd' ? 'dispensa_pedida' : rid ? 'conferindo' : 'a_receber', conferente_nome: rid ? 'Beatriz Rocha' : null, contados: cont, dias: Math.round((Date.parse('2026-11-22') - Date.parse(x.emissao)) / 864e5) }; }),
    est_receb_itens: (a) => (RI[a.p_receb] || []).map(i => ({ ...i, qtd_nota: a.p_receb === 'rc3' ? null : i.qtd_nota, etiqueta: null })),
    est_receb_nota: (a) => { const r = DB.est_recebimentos.find(x => x.id === a.p_receb); const x = NFS.find(y => y.id === r?.nota_id); return x ? [{ numero: x.numero, serie: x.serie, emit_nome: x.emit_nome, emissao: x.emissao }] : []; },
    est_receb_iniciar: () => 'rc3', est_receb_contar: () => null, est_receb_concluir: () => ({ divergencias: 1, lancados: 3 }), est_receb_dispensar: () => null, est_receb_dispensa_decidir: () => 'dispensado', est_receb_salvar: () => null });
}

// Programação inteligente (SQL 121) — OPs de impressão FICTÍCIAS com cores e impedimentos
{
  DB.prod_prog_config = [{ empresa_id: E, considerar_arte: true, considerar_cliche: true, considerar_tinta: true, considerar_material: true, troca_cor_min: 20, limpeza_escuro_claro_min: 40, janela_entrega_dias: 3, horizonte_dias: 21, setor_impressao_id: null }];
  const S = (n) => DB.prod_setores.find(s => s.nome.startsWith(n)), imp = S('Impress'), ext = S('Extrus'), IMP = DB.prod_maquinas.find(m => m.setor_id === imp.id);
  const C = { BR: ['BR-01', 'BRANCO OPACO', '#F7F7F2', 3], AM: ['AM-02', 'AMARELO OURO', '#F6C21C', 18], VM: ['VM-05', 'VERMELHO 485', '#D52B1E', 52], AZ: ['AZ-03', 'AZUL 286', '#0033A0', 78], VD: ['VD-07', 'VERDE BANDEIRA', '#00843D', 60], PT: ['PT-01', 'PRETO', '#1A1A1A', 92] };
  const cor = (k) => ({ id: 'tc-' + k, codigo: C[k][0], nome: C[k][1], hex: C[k][2], esc: C[k][3] });
  const OPS = [
    [1210, 'PA-310', 'SACO PADARIA 30X45 IMPRESSO', 'PANIFICADORA PÃO BOM', '2026-11-10', 2, ['PT', 'VM'], 7.5, []],
    [1211, 'PA-322', 'SACO HORTIFRUTI 40X60', 'SUPERMERCADOS', '2026-11-11', 3, ['AM', 'VD'], 6, []],
    [1212, 'PA-410', 'BOBINA AUTOMÁTICA CAFÉ', 'TORREFAÇÃO SERRA', '2026-11-11', 3, ['BR', 'AM'], 5, []],
    [1213, 'PA-415', 'SACO RAÇÃO 15 KG', 'AGRO NORDESTE', '2026-11-12', 3, ['AZ', 'VM', 'AM'], 9, [{ tipo: 'cliche', texto: 'Clichê não recebido (previsto 12/11)' }]],
    [1214, 'PA-120', 'SACO FARMÁCIA 20X30', 'FARMÁCIAS', '2026-11-13', 3, ['VD', 'BR'], 4.5, []],
    [1215, 'PA-501', 'FILME LAMINAÇÃO SNACK', 'SNACKS DO VALE', '2026-11-14', 3, ['VM', 'AM', 'PT'], 8, [{ tipo: 'arte', texto: 'Arte não aprovada (projeto nº 88: aguardando cliente)' }, { tipo: 'tinta', texto: 'Tinta VM-05 não preparada' }]],
    [1216, 'PA-133', 'SACO DELIVERY 35X50', 'DISTRIBUIDORA', '2026-11-17', 3, ['AZ'], 5, []],
    [1217, 'PA-210', 'BOBINA PEAD IMPRESSA', 'ATACADO', '2026-11-18', 3, ['BR'], 6, [{ tipo: 'material', texto: 'MP-001 sem saldo: faltam 1.250,0 KG' }]]];
  window.__progRows = [];
  OPS.forEach(([n, cod, desc, cli, ent, pri, cs, h, imped], k) => {
    const op = { id: 'opi' + n, empresa_id: E, numero: n, origem: 'plataforma', codigo_produto: cod, descricao: desc, quantidade: 1500 + k * 250, unidade: 'KG', cliente: cli, entrega: ent, prioridade: pri, status: 'liberada', emissao: '2026-11-01', criado_em: '2026-11-01T08:00:00Z' };
    DB.prod_ordens.push(op);
    const e1 = { id: 'pei' + n + 'a', empresa_id: E, ordem_id: op.id, setor_id: ext.id, seq: 1, status: k < 5 ? 'concluida' : 'aguardando', qtd_prevista: op.quantidade, horas_previstas: 8 };
    const e2 = { id: 'pei' + n + 'b', empresa_id: E, ordem_id: op.id, setor_id: imp.id, seq: 2, status: 'aguardando', qtd_prevista: op.quantidade, horas_previstas: h, maquina_id: null };
    DB.prod_ordem_etapas.push(e1, e2);
    window.__progRows.push({ etapa_id: e2.id, ordem_id: op.id, numero: n, maquina_id: null, setor_id: imp.id, seq: 2, impressao: true, impedimentos: imped,
      avisos: k < 5 ? [] : [{ tipo: 'etapa', texto: 'Aguarda a etapa anterior (Extrusão)' }], cores: cs.map(cor).sort((a, b) => a.esc - b.esc), escuridao: Math.max(...cs.map(c => C[c][3])) });
  });
  window.RPC.prod_prontidao = () => window.__progRows;
}

// Desempenho (SQL 123) — tempos de abertura FICTÍCIOS
{
  DB.uso_config = [{ empresa_id: E, ativo: true, guardar_dias: 180, rejeicao_segundos: 10, limite_ms: 2000, cache_cadastros: true }];
  const T = (rota, cargas, usuarios, p50, p90, pior, pct) => ({ rota, cargas, usuarios, p50, p90, pior, pct_acima: pct });
  window.RPC.desempenho_resumo = () => ({ limite_ms: 2000, total: 4870, acima: 312, p50: 640, p90: 1580,
    telas: [T('fluxo-mensal', 210, 4, 1900, 3400, 7200, 38.1), T('lancamentos', 1320, 6, 820, 2350, 5100, 14.2), T('estoque/kardex', 180, 3, 1100, 2100, 3900, 11.7),
      T('dashboard', 640, 7, 700, 1500, 2600, 4.1), T('producao/terminal', 1450, 9, 380, 900, 1800, 0), T('hoje', 760, 8, 420, 880, 1500, 0), T('producao/ordens', 310, 5, 510, 1100, 2200, 1.3)],
    dias: [] });
}

// App do motorista (SQL 124) — carga de hoje FICTÍCIA com entregas pelo celular
{
  const hoje = new Date().toISOString().slice(0, 10), M1 = DB.frota_motoristas[0], V1 = DB.log_veiculos[0];
  M1.user_id = 'u-mot1'; DB.frota_motoristas[1].user_id = 'u-mot2';
  DB.log_app_config = [{ empresa_id: E, exigir_canhoto: true, exigir_assinatura: false, exigir_recebedor: true, exigir_km: true, rastrear_min: 10, avisar_cliente_saida: true, avisar_cliente_entrega: true, portal_mostra_fila: true, papeis_ocorrencia: ['admin', 'financeiro', 'diretor'] }];
  const cg = { id: 'cg-app', empresa_id: E, numero: 32, data: hoje, veiculo_id: V1.id, motorista_id: M1.id, motorista: M1.nome, status: 'em_rota', peso_kg: 7600, volume_m3: 21, km_previsto: 180, frete_previsto: 900,
    saida_em: hoje + 'T10:40:00Z', km_saida: 118920 };
  DB.log_cargas.push(cg);
  const EN = [
    ['SUPERMERCADOS BOA COMPRA LTDA', 'AV. AGAMENON MAGALHÃES', '1200', 'MAURÍCIO DE NASSAU', 'CARUARU', '55012000', '8137210000', 24, 'entregue', 'JOÃO PEREIRA', '11:32'],
    ['FARMÁCIAS SAÚDE MAIS S.A.', 'RUA DUQUE DE CAXIAS', '455', 'CENTRO', 'CARUARU', '55002000', '8137224411', 8, 'entregue', 'ANA LÚCIA', '12:05'],
    ['ATACADO SERTÃO LTDA', 'ROD. BR-104', 'KM 62', 'DISTRITO INDUSTRIAL', 'TORITAMA', '55125000', '', 30, 'nao_entregue', null, null],
    ['DISTRIBUIDORA NORDESTE LTDA', 'RUA SANTA CRUZ', '87', 'CENTRO', 'SANTA CRUZ DO CAPIBARIBE', '55190000', '8137311122', 16, 'pendente', null, null],
    ['MERCADINHO SÃO JOÃO', 'RUA DO COMÉRCIO', '12', 'CENTRO', 'TAQUARITINGA DO NORTE', '55790000', '8137561010', 6, 'pendente', null, null]];
  window.__appEnt = EN.map(([cli, lgr, nro, bai, cid, cep, fone, vol, sit, rec, hora], k) => {
    const nota = { id: 'nf-app' + k, empresa_id: E, chave: 'APP' + k, numero: 6120 + k, emissao: hoje, tipo: 'saida', emissao_propria: true, dest_nome: cli, dest_doc: '1122233300018' + k, dest_uf: 'PE', v_nf: 8000 + k * 1500, situacao: 'autorizada' };
    DB.nfe_notas.push(nota);
    const cn = { id: 'cn-app' + k, empresa_id: E, carga_id: cg.id, nota_id: nota.id, seq: k + 1, peso_kg: 1500, volume_m3: 4, situacao: sit, entregue_em: hora ? `${hoje}T${String(+hora.slice(0, 2) + 3).padStart(2, '0')}:${hora.slice(3)}:00Z` : null,
      chegada_em: hora ? new Date(Date.parse(`${hoje}T${String(+hora.slice(0, 2) + 3).padStart(2, '0')}:${hora.slice(3)}:00Z`) - 12 * 60000).toISOString() : null, recebedor_nome: rec, recebedor_doc: rec ? '1234567' : null,
      canhoto_path: rec ? `${E}/entregas/cg-app/cn-app${k}-canhoto.jpg` : null, baixa_por: sit === 'pendente' ? null : 'app' };
    DB.log_carga_notas.push(cn);
    return { id: cn.id, seq: k + 1, situacao: sit, chegada_em: cn.chegada_em, entregue_em: cn.entregue_em, recebedor_nome: rec, tem_canhoto: !!rec, peso_kg: 1500, nota: nota.numero, serie: '1', valor: nota.v_nf, cliente: cli, documento: nota.dest_doc,
      logradouro: lgr, nro, bairro: bai, cidade: cid, uf: 'PE', cep, fone, volumes: vol, restricao: k === 3 ? 'Recebe das 8h às 16h · doca lateral' : null, ocorrencias: k === 2 ? 1 : 0 };
  });
  DB.log_ocorrencias = [{ id: 'oc-app1', empresa_id: E, carga_id: cg.id, carga_nota_id: 'cn-app2', tipo: 'ausente', descricao: 'Galpão fechado, ninguém atendeu no telefone', nao_entregue: true, criado_em: hoje + 'T15:48:00Z', lat: -7.98, lng: -36.06, foto_path: `${E}/entregas/cg-app/ocorrencia-1.jpg` }];
  DB.log_posicoes = [{ id: 1, empresa_id: E, carga_id: cg.id, lat: -7.95, lng: -36.2, em: hoje + 'T16:10:00Z' }];
  window.RPC.log_motorista_cargas = () => [{ id: cg.id, empresa_id: E, empresa: 'PLÁSTICOS EXEMPLO', numero: 32, data: hoje, status: 'em_rota', veiculo: V1.codigo, placa: V1.placa, motorista: M1.nome, saida_em: cg.saida_em, km_saida: cg.km_saida,
    observacao: 'Levar a nota de devolução do Atacado Sertão (NF 5871).', config: DB.log_app_config[0], entregas: window.__appEnt }];
  window.RPC.log_notas_das_cargas = (a) => DB.log_carga_notas.filter(cn => (a.p_cargas || []).includes(cn.carga_id)).sort((x, y) => x.seq - y.seq).map(cn => {
    const n = DB.nfe_notas.find(x => x.id === cn.nota_id) || {}, e = (window.__appEnt || []).find(x => x.id === cn.id) || {};
    return { carga_nota_id: cn.id, carga_id: cn.carga_id, nota_id: n.id, seq: cn.seq, situacao: cn.situacao, entregue_em: cn.entregue_em, numero: n.numero, emissao: n.emissao, dest_doc: n.dest_doc || n.dest_nome, dest_nome: n.dest_nome,
      uf: 'PE', cmun: null, xmun: e.cidade || 'CARUARU', bairro: e.bairro, cep: e.cep, logradouro: e.logradouro, nro: e.nro, peso_kg: cn.peso_kg, volume_m3: cn.volume_m3, v_nf: n.v_nf };
  });
}

// WhatsApp (SQL 125) — configuração e fila FICTÍCIAS
{
  DB.wa_config = [{ empresa_id: E, ativo: true, phone_number_id: '104857392018475', numero_exibicao: '(81) 3721-0000', idioma: 'pt_BR', url_base: 'https://exemplo.github.io/fluxo-caixa-saas/' }];
  DB.wa_modelos = [{ empresa_id: E, codigo: 'aviso', template: 'aviso_plataforma_v2', parametros: ['titulo', 'texto'], botao_campo: 'caminho', ativo: true }];
  DB.wa_contatos = [{ user_id: 'u1', numero: '5581998765432', optin_em: '2026-11-08T09:00:00Z' }];
  window.RPC.wa_padrao = () => [
    ['arte_aprovacao', 'Arte aguardando a aprovação do cliente', 'arte_para_aprovar', ['empresa', 'arte', 'versao', 'prazo'], 'caminho', 'Olá! {{1}} enviou a versão {{3}} da arte {{2}} para a sua aprovação. Responda até {{4}} pelo Portal do Cliente.'],
    ['prorrogacao_resposta', 'Resposta do pedido de prorrogação', 'resposta_prorrogacao', ['empresa', 'documento', 'decisao', 'vencimento'], 'caminho', 'Olá! {{1}} respondeu o seu pedido de prorrogação do título {{2}}: {{3}}. O vencimento é {{4}}.'],
    ['entrega_saiu', 'Pedido saiu para entrega', 'pedido_saiu_entrega', ['empresa', 'notas', 'veiculo'], 'caminho', 'Olá! A mercadoria das notas {{2}} de {{1}} saiu para entrega hoje, no veículo {{3}}. Acompanhe pelo Portal do Cliente.'],
    ['entrega_feita', 'Pedido entregue', 'pedido_entregue', ['empresa', 'nota', 'quando', 'recebedor'], 'caminho', 'Olá! A nota {{2}} de {{1}} foi entregue em {{3}} e recebida por {{4}}. O canhoto está no Portal do Cliente.'],
    ['aviso', 'Avisos da plataforma (Meus avisos)', 'aviso_plataforma', ['empresa', 'titulo', 'texto'], 'caminho', 'Aviso da plataforma {{1}}: {{2}}. {{3}}'],
    ['teste', 'Mensagem de teste', 'teste_plataforma', ['empresa', 'nome'], null, 'Olá {{2}}! Esta é uma mensagem de teste da plataforma {{1}}. O WhatsApp está funcionando.'],
  ].map(([codigo, nome, template, parametros, botao_campo, texto]) => ({ codigo, nome, template, parametros, botao_campo, texto }));
  const F = (min, cod, para, sit, erro) => ({ id: 'wf' + min, empresa_id: E, codigo: cod, para, situacao: sit, erro: erro || null, campos: {}, criado_em: new Date(Date.parse('2026-11-08T14:00:00Z') - min * 60000).toISOString() });
  DB.wa_fila = [F(3, 'entrega_feita', '5581991234567', 'enviado'), F(25, 'entrega_saiu', '5581991234567', 'enviado'), F(26, 'entrega_saiu', '5587988776655', 'enviado'),
    F(70, 'aviso', '5581998765432', 'enviado'), F(130, 'arte_aprovacao', '5581977665544', 'erro', '132001: Template name does not exist in the translation'), F(200, 'teste', '5581998765432', 'enviado')];
}

// Cobrança (SQL 126) — títulos em aberto e régua FICTÍCIOS
{
  const hoje = new Date().toISOString().slice(0, 10), dd = (n) => new Date(Date.parse(hoje + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const pl = DB.plano_contas.find(p => p.codigo === '1.01.01'), fv = (n) => DB.favorecidos.find(f => f.nome.startsWith(n));
  const T = [['SUPERMERCADOS', 6, 18400, '4812/1'], ['SUPERMERCADOS', -12, 9800, '4790/2'], ['DISTRIBUIDORA', -2, 12600, '4801/1'], ['DISTRIBUIDORA', -38, 7300, '4702/3'],
    ['ATACADO', -95, 21500, '4511/2'], ['ATACADO', -64, 6200, '4588/1'], ['FARMÁCIAS', 3, 5400, '4820/1'], ['FARMÁCIAS', 15, 5400, '4820/2'], ['SUPERMERCADOS', 25, 18400, '4812/2'], ['DISTRIBUIDORA', -20, 4100, '4760/1']];
  T.forEach(([n, d, v, doc], k) => { const f = fv(n); if (f) DB.lancamentos.push({ id: 'cob-l' + k, empresa_id: E, data: dd(d), plano_id: pl.id, favorecido_id: f.id, valor: v, descricao: 'NF ' + doc.split('/')[0] + ' — duplicata', documento: doc, status: 'Em aberto', conta_id: DB.contas[0].id }); });
  const fs = fv('SUPERMERCADOS'), fd = fv('DISTRIBUIDORA'), fa = fv('ATACADO');
  if (fs) fs.email = 'financeiro@boacompra.exemplo';
  DB.cob_config = [{ empresa_id: E, ativo: true, pix_chave: '12345678000195', pix_nome: 'PLASTICOS EXEMPLO LTDA', pix_cidade: 'CARUARU', valor_minimo: 100, excluir_cedidos: true, canais: ['email', 'whatsapp'] }];
  DB.cob_etapas = [[-3, 'cob_lembrete'], [0, 'cob_vencimento'], [3, 'cob_atraso'], [10, 'cob_atraso'], [30, 'cob_atraso']].map(([dias, modelo], k) => ({ id: 'ce' + k, empresa_id: E, dias, modelo, ativo: true }));
  const V = (min, l, dias, mod, canal, para, manual) => ({ id: 'cv' + min, empresa_id: E, lancamento_id: l, etapa_dias: dias, modelo: mod, canal, para, manual: !!manual, criado_por: manual ? 'renata@exemplo.com.br' : null, criado_em: new Date(Date.now() - min * 3600e3).toISOString() });
  DB.cob_envios = [V(2, 'cob-l1', 10, 'cob_atraso', 'email', 'financeiro@boacompra.exemplo'), V(3, 'cob-l1', 10, 'cob_atraso', 'whatsapp', '5581991234567'), V(5, 'cob-l2', null, 'cob_atraso', 'email', 'contas@distribuidora.exemplo', true),
    V(26, 'cob-l9', 3, 'cob_atraso', 'sem_contato', null), V(50, 'cob-l0', -3, 'cob_lembrete', 'email', 'financeiro@boacompra.exemplo'), V(170, 'cob-l1', 3, 'cob_atraso', 'email', 'financeiro@boacompra.exemplo')];
  DB.cob_pausas = fa ? [{ id: 'cp1', empresa_id: E, favorecido_id: fa.id, ate: dd(12), motivo: 'Negociação do parcelamento com o diretor (reunião dia 15)', criado_por: 'renata@exemplo.com.br' }] : [];
}

// Portal: boleto, DANFE e uso (SQL 127) — dados FICTÍCIOS (o portal entra como a VILA DOCE)
{
  const hoje = new Date().toISOString().slice(0, 10), dd = (n) => new Date(Date.parse(hoje + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  // linha digitável FICTÍCIA com os dígitos certos (banco 999 inexistente), para o título e o vencimento do exemplo
  const m10 = (n) => { let s = 0, p = 2; for (let i = n.length - 1; i >= 0; i--) { let x = +n[i] * p; if (x > 9) x -= 9; s += x; p = p === 2 ? 1 : 2; } return (10 - s % 10) % 10; };
  const m11 = (n) => { let s = 0, p = 2; for (let i = n.length - 1; i >= 0; i--) { s += +n[i] * p; p = p === 9 ? 2 : p + 1; } const d = 11 - s % 11; return d === 0 || d > 9 ? 1 : d; };
  const linhaFicticia = (venc, valor, livre) => {
    const f = Math.round((Date.parse(venc) - Date.UTC(2025, 1, 22)) / 864e5) + 1000, v = String(Math.round(valor * 100)).padStart(10, '0');
    const sem = '9999' + f + v + livre, dv = m11(sem), c1 = '9999' + livre.slice(0, 5), c2 = livre.slice(5, 15), c3 = livre.slice(15, 25);
    return `${c1.slice(0, 5)}.${c1.slice(5)}${m10(c1)} ${c2.slice(0, 5)}.${c2.slice(5)}${m10(c2)} ${c3.slice(0, 5)}.${c3.slice(5)}${m10(c3)} ${dv} ${f}${v}`;
  };
  const XML = "<?xml version=\"1.0\" encoding=\"UTF-8\"?><nfeProc xmlns=\"http://www.portalfiscal.inf.br/nfe\" versao=\"4.00\"><NFe><infNFe Id=\"NFe26110812345678000195550010000182111000182118\" versao=\"4.00\">\n<ide><natOp>VENDA DE PRODU\u00c7\u00c3O</natOp><serie>1</serie><nNF>18211</nNF><dhEmi>2026-11-03T09:12:00-03:00</dhEmi><dhSaiEnt>2026-11-03T14:00:00-03:00</dhSaiEnt><tpNF>1</tpNF><tpAmb>1</tpAmb></ide>\n<emit><CNPJ>12345678000195</CNPJ><xNome>PLASTICOS EXEMPLO LTDA</xNome><enderEmit><xLgr>Rua A</xLgr><nro>100</nro><xBairro>Distrito Industrial</xBairro><xMun>Caruaru</xMun><UF>PE</UF><CEP>55000000</CEP></enderEmit><IE>123456789</IE></emit>\n<dest><CNPJ>98765432000110</CNPJ><xNome>VILA DOCE ALIMENTOS LTDA</xNome><enderDest><xLgr>Av. B</xLgr><nro>5</nro><xBairro>Centro</xBairro><xMun>Recife</xMun><UF>PE</UF><CEP>50000000</CEP></enderDest><IE>987654</IE></dest>\n<det nItem=\"1\"><prod><cProd>SAC-01</cProd><xProd>SACOLA 40X50</xProd><NCM>39232190</NCM><CFOP>5101</CFOP><uCom>KG</uCom><qCom>100.0000</qCom><vUnCom>12.3450</vUnCom><vProd>1234.50</vProd></prod>\n<imposto><ICMS><ICMS00><orig>0</orig><CST>00</CST><vBC>1234.50</vBC><pICMS>18.00</pICMS><vICMS>222.21</vICMS></ICMS00></ICMS><IPI><cEnq>999</cEnq><IPITrib><CST>50</CST><vBC>1234.50</vBC><pIPI>0.00</pIPI><vIPI>0.00</vIPI></IPITrib></IPI></imposto><infAdProd>Lote 7</infAdProd></det>\n<det nItem=\"2\"><prod><cProd>BOB-02</cProd><xProd>BOBINA</xProd><NCM>39201099</NCM><CFOP>5101</CFOP><uCom>KG</uCom><qCom>1</qCom><vUnCom>10</vUnCom><vProd>10.00</vProd></prod><imposto><ICMS><ICMSSN102><orig>0</orig><CSOSN>102</CSOSN></ICMSSN102></ICMS></imposto></det>\n<total><ICMSTot><vBC>1234.50</vBC><vICMS>222.21</vICMS><vBCST>0</vBCST><vST>0</vST><vProd>1244.50</vProd><vFrete>0</vFrete><vSeg>0</vSeg><vDesc>0</vDesc><vIPI>0</vIPI><vOutro>0</vOutro><vNF>1244.50</vNF></ICMSTot></total>\n<transp><modFrete>0</modFrete><transporta><xNome>TRANSPORTES EXEMPLO</xNome></transporta><vol><qVol>3</qVol><esp>FARDO</esp><pesoL>100.000</pesoL><pesoB>103.500</pesoB></vol></transp>\n<cobr><dup><nDup>001</nDup><dVenc>2026-12-03</dVenc><vDup>622.25</vDup></dup><dup><nDup>002</nDup><dVenc>2027-01-03</dVenc><vDup>622.25</vDup></dup></cobr>\n<infAdic><infCpl>Pedido 4521</infCpl></infAdic></infNFe></NFe><protNFe><infProt><tpAmb>1</tpAmb><chNFe>26110812345678000195550010000182111000182118</chNFe><dhRecbto>2026-11-03T09:13:05-03:00</dhRecbto><nProt>126260000123456</nProt><cStat>100</cStat></infProt></protNFe></nfeProc>";
  window.RPC.portal_titulos = () => [
    { id: 'pt1', data: dd(-4), documento: '18190/2', valor: 6220.5, situacao: 'aberto', prorrogacao: null, pode_prorrogar: false },
    { id: 'pt2', data: dd(6), documento: '18211/1', valor: 622.25, situacao: 'aberto', prorrogacao: null, pode_prorrogar: true },
    { id: 'pt3', data: dd(36), documento: '18211/2', valor: 622.25, situacao: 'aberto', prorrogacao: null, pode_prorrogar: true },
    { id: 'pt4', data: dd(-20), documento: '18102/1', valor: 4810, situacao: 'pago' }, { id: 'pt5', data: dd(-35), documento: '18050/2', valor: 3920.4, situacao: 'pago' }];
  window.RPC.portal_boletos_meus = () => [{ lancamento_id: 'pt1', linha_digitavel: linhaFicticia(dd(-4), 6220.5, '0000001819000020000000001'), arquivo_path: 'e/boletos/pt1/boleto.pdf', vencimento: dd(-4) },
    { lancamento_id: 'pt2', linha_digitavel: linhaFicticia(dd(6), 622.25, '0000001821100010000000002'), arquivo_path: null, vencimento: dd(6) }];
  window.RPC.portal_notas = () => [
    { id: 'pn1', numero: 18211, serie: '1', emissao: dd(-5), valor: 1244.5, parcelas: [{ vencimento: dd(6), valor: 622.25 }, { vencimento: dd(36), valor: 622.25 }], chave: '26110812345678000195550010000182111000182118', tem_xml: true },
    { id: 'pn2', numero: 18190, serie: '1', emissao: dd(-34), valor: 12441, parcelas: [{ vencimento: dd(-34), valor: 6220.5 }, { vencimento: dd(-4), valor: 6220.5 }], chave: '26101012345678000195550010000181901000181904', tem_xml: true },
    { id: 'pn3', numero: 18102, serie: '1', emissao: dd(-50), valor: 4810, parcelas: [{ vencimento: dd(-20), valor: 4810 }], chave: '26100912345678000195550010000181021000181029', tem_xml: false }];
  window.RPC.portal_nota_xml = () => XML;
  window.RPC.portal_registrar = () => null;
  const U = (email, cliente, ult, dias, t, n, e, a, da, x, b, p, c, ar, pr, wa, ativo = true) => ({ user_id: email, email, cliente, favorecido_id: cliente, ativo, ultimo_acesso: ult, dias_com_acesso: dias, titulos: t, notas: n, entregas: e, artes: a, danfe: da, xml: x, boletos: b, pix: p, canhotos: c, artes_respondidas: ar, prorrogacoes: pr, whatsapp: wa });
  const H = (h) => new Date(Date.now() - h * 36e5).toISOString();
  window.RPC.portal_uso = () => [
    U('compras@viladoce.exemplo', 'VILA DOCE ALIMENTOS LTDA', H(2), 14, 22, 9, 6, 11, 7, 3, 4, 2, 1, 5, 1, true),
    U('financeiro@boacompra.exemplo', 'SUPERMERCADOS BOA COMPRA LTDA', H(26), 9, 15, 4, 2, 0, 3, 3, 6, 5, 0, 0, 2, true),
    U('marketing@serraazul.exemplo', 'TORREFAÇÃO SERRA AZUL LTDA', H(70), 4, 2, 1, 0, 6, 0, 0, 0, 0, 0, 3, 0, false),
    U('fiscal@distribuidoranorte.exemplo', 'DISTRIBUIDORA NORTE LTDA', H(24 * 12), 2, 2, 3, 0, 0, 1, 4, 0, 0, 0, 0, 0, false),
    U('compras@atacadosul.exemplo', 'ATACADO SUL LTDA', H(24 * 75), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, false),
    U('ex@farmavida.exemplo', 'FARMÁCIAS VIDA LTDA', null, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, false, false)];
  DB.portal_boletos = [{ id: 'pb1', empresa_id: E, lancamento_id: 'cob-l1', linha_digitavel: linhaFicticia(dd(-12), 9800, '0000004790000020000000003'), arquivo_path: E + '/boletos/cob-l1/boleto.pdf', vencimento: dd(-12) }];
}

// Reclamação pelo Portal e certificado (SQL 128) — dados FICTÍCIOS
{
  const agora = Date.now(), Hh = (h) => new Date(agora - h * 36e5).toISOString(), dd = (n) => new Date(agora + n * 864e5).toISOString().slice(0, 10);
  Object.assign(DB.qual_parametros[0], { portal_reclamacao: true, portal_mostrar_8d: true, portal_prazo_resposta_dias: 2, portal_papeis_aviso: ['admin', 'diretor', 'producao'],
    certificado_ativo: true, certificado_responsavel: 'Carla Menezes', certificado_cargo: 'Coordenadora da Qualidade' });
  const nota = DB.nfe_notas[DB.nfe_notas.length - 1];
  const R1 = { id: 'qr-p1', empresa_id: E, numero: 6, origem: 'cliente', produto_id: 'pr-bisc', favorecido_id: 'fv-vd', nota_id: nota?.id, portal_visivel: true, portal_user_id: 'u-portal',
    produto_cliente: 'Embalagem biscoito Maria 200 g', lote_cliente: 'B1211-018', quantidade_cliente: 1200, unidade_cliente: 'UN', descricao: 'A solda inferior abre na máquina de empacotar: cerca de 1.200 embalagens do fardo 3 perderam o produto.',
    gravidade: 'alta', disposicao: 'pendente', situacao: 'aberta', aberta_em: Hh(5), aberta_por: 'Portal: compras@viladoce.exemplo', custo: 0, porques: [], prazo: dd(15), prazo_resposta: dd(1), equipe: null };
  const R2 = { id: 'qr-p2', empresa_id: E, numero: 5, origem: 'cliente', produto_id: 'pr-bisc', favorecido_id: 'fv-vd', nota_id: nota?.id, portal_visivel: true, produto_cliente: 'Embalagem biscoito Maria 200 g',
    lote_cliente: 'B1198-007', quantidade_cliente: 40, unidade_cliente: 'KG', descricao: 'Cor vermelha mais clara que o padrão aprovado em parte da bobina.', gravidade: 'media', disposicao: 'pendente', situacao: 'acao',
    aberta_em: Hh(24 * 9), aberta_por: 'Portal: compras@viladoce.exemplo', custo: 0, prazo: dd(6), prazo_resposta: dd(-7), equipe: 'Carla (Qualidade), Paulo (Impressão), Lucas (Casa de Tintas)',
    acao_imediata: 'Bobinas restantes do lote separadas e conferidas no espectrofotômetro; reposição de 40 kg enviada na NF 18233', causa: 'Viscosidade da tinta acima do padrão no fim do turno',
    porques: ['Cor mais clara no fim da bobina', 'Tinta mais viscosa', 'Diluição não corrigida no fim do turno'], acao_corretiva: 'Medição da viscosidade a cada 2 horas, com registro no Terminal', responsavel: 'Paulo (Impressão)',
    prevencao: 'Checklist de viscosidade incluído em todas as impressoras', resposta_cliente: 'Identificamos a viscosidade da tinta acima do padrão no fim do turno. Enviamos a reposição de 40 kg e passamos a medir a viscosidade a cada 2 horas, com registro. Acompanhamos as próximas entregas no espectrofotômetro.',
    respondida_em: Hh(24 * 7), respondida_por: 'carla@exemplo.com.br' };
  DB.qual_rnc.unshift(R1, R2);
  DB.qual_anexos.push({ id: 'qx-p1', empresa_id: E, rnc_id: 'qr-p1', caminho: E + '/portal/x/reclamacao-foto1.svg', nome: 'foto1.jpg', tipo: 'foto', portal_visivel: true, criado_em: Hh(5) },
    { id: 'qx-p2', empresa_id: E, rnc_id: 'qr-p1', caminho: E + '/portal/x/reclamacao-foto2.svg', nome: 'foto2.jpg', tipo: 'foto', portal_visivel: true, criado_em: Hh(5) });
  const cli = (r) => ({ id: r.id, numero: r.numero, aberta_em: r.aberta_em, nota: nota?.numero, produto: r.produto_cliente, lote: r.lote_cliente, quantidade: r.quantidade_cliente, unidade: r.unidade_cliente, descricao: r.descricao,
    situacao: r.situacao, prazo_resposta: r.prazo_resposta, resposta: r.resposta_cliente || null, respondida_em: r.respondida_em || null,
    d8: { equipe: r.equipe, contencao: r.acao_imediata || null, causa: r.causa || null, porques: r.porques, corretiva: r.acao_corretiva || null, prazo: r.prazo, eficacia: r.eficacia || null, prevencao: r.prevencao || null },
    fotos: DB.qual_anexos.filter(a => a.rnc_id === r.id).map(a => ({ caminho: a.caminho, nome: a.nome })) });
  Object.assign(window.RPC, {
    portal_qualidade_cfg: () => ({ reclamacao: true, mostrar_8d: true, certificado: true, abertas: 2 }),
    portal_reclamacoes: () => [cli(R1), cli(R2)], portal_reclamar: () => 7, portal_reclamacao_avaliar: () => null, qual_responder_cliente: () => 2,
    portal_certificados: () => ['pn1', 'pn2'] });
  const CERT = { nota: { numero: 18211, serie: '1', emissao: dd(-5), chave: '26110812345678000195550010000182111000182118', cliente: 'VILA DOCE ALIMENTOS LTDA', cliente_doc: '12345678000195' },
    empresa: { nome: 'PLÁSTICOS EXEMPLO LTDA', cnpj: '12.345.678/0001-95' }, responsavel: 'Carla Menezes', cargo: 'Coordenadora da Qualidade', bobinas: 3, kg: 1386.4, gerado_em: new Date().toISOString(),
    texto: 'Declaramos que os produtos desta nota fiscal foram fabricados e inspecionados conforme os planos de inspeção da empresa e atendem às especificações acordadas.',
    ops: [{ numero: 1211, produto: 'EMB-BISC-200 · EMBALAGEM BISCOITO MARIA 200G BOPP', expedida: true,
      bobinas: [{ codigo: 'B1211-016', peso_kg: 462.1, metros: 6120, lote_materia: 'LT-BK-2291' }, { codigo: 'B1211-017', peso_kg: 458.9, metros: 6080, lote_materia: 'LT-BK-2291' }, { codigo: 'B1211-018', peso_kg: 465.4, metros: 6150, lote_materia: 'LT-BK-2302' }],
      inspecoes: [{ numero: 214, etapa: 'processo', situacao: 'aprovada', data: dd(-6), inspetor: 'Renata', plano: 'Liberação da impressão', caracteristicas: [{ nome: 'Delta E da cor 186 C', tipo: 'medida', min: 0, max: 2 }, { nome: 'Registro', tipo: 'medida', min: 0, max: 0.3, unidade: 'mm' }, { nome: 'Código de barras', tipo: 'atributo' }],
          resultados: [{ nome: 'Delta E da cor 186 C', valores: [0.8, 1.1, 0.9] }, { nome: 'Registro', valores: [0.1, 0.2, 0.15] }, { nome: 'Código de barras', defeitos: 0 }] },
        { numero: 219, etapa: 'final', situacao: 'aprovada', data: dd(-5), inspetor: 'Renata', plano: 'Final embalagem BOPP', caracteristicas: [{ nome: 'Espessura', tipo: 'medida', min: 28, max: 32, unidade: 'µm' }, { nome: 'Resistência da solda', tipo: 'medida', min: 1.5, unidade: 'kgf' }, { nome: 'Aparência', tipo: 'atributo' }],
          resultados: [{ nome: 'Espessura', valores: [29.6, 30.2, 30.1, 29.8, 30.4] }, { nome: 'Resistência da solda', valores: [2.1, 2.3, 1.9, 2.2, 2.0] }, { nome: 'Aparência', defeitos: 0 }] }] },
      { numero: 1204, produto: 'FILME BOPP 30 µm (extrusão)', expedida: false, bobinas: [],
        inspecoes: [{ numero: 205, etapa: 'processo', situacao: 'aprovada', data: dd(-9), inspetor: 'Paulo', plano: 'Liberação da extrusão', caracteristicas: [{ nome: 'Tratamento corona', tipo: 'medida', min: 38, unidade: 'dyn' }], resultados: [{ nome: 'Tratamento corona', valores: [40, 41, 40] }] }] }] };
  window.RPC.portal_certificado = () => CERT; window.RPC.qual_certificado = () => CERT;
}

// Curva ABC, mapa e rotas (SQL 129) — cidades e visitas FICTÍCIAS
{
  const CID = [[2611606, 'Recife', 'PE', -8.0467, -34.8771], [2604106, 'Caruaru', 'PE', -8.2845, -35.9699], [2504009, 'Campina Grande', 'PB', -7.222, -35.8731], [2607901, 'Jaboatão dos Guararapes', 'PE', -8.113, -35.015],
    [2507507, 'João Pessoa', 'PB', -7.1151, -34.8641], [2606002, 'Garanhuns', 'PE', -8.8824, -36.4966], [2704302, 'Maceió', 'AL', -9.666, -35.735], [2609600, 'Olinda', 'PE', -8.0102, -34.8545],
    [2927408, 'Salvador', 'BA', -12.9718, -38.5011], [2408102, 'Natal', 'RN', -5.7936, -35.1986], [2604007, 'Carpina', 'PE', -7.8457, -35.2514], [2304400, 'Fortaleza', 'CE', -3.7166, -38.5423],
    [2613107, 'São Caetano', 'PE', -8.3376, -36.2869], [3550308, 'São Paulo', 'SP', -23.5329, -46.6395], [2602902, 'Cabo de Santo Agostinho', 'PE', -8.2822, -35.0253], [2610707, 'Paulista', 'PE', -7.934, -34.8684]];
  DB.geo_municipios = CID.map(([codigo_ibge, nome, uf, lat, lng]) => ({ codigo_ibge, nome, uf, lat, lng }));
  // mais clientes fictícios, com histórico de notas de 24 meses (perfis: frequente, esfriando, inativo, novo)
  const NOMES = ['MERCADINHO SOL NASCENTE', 'PADARIA TRIGO BOM', 'DISTRIBUIDORA AGRESTE', 'SUPERMERCADO BOA VIZINHANÇA', 'ATACAREJO DO POVO', 'FRIGORÍFICO SERTANEJO', 'LATICÍNIOS VALE VERDE',
    'CAFÉ SERRA ALTA', 'DOCES DA VOVÓ', 'BISCOITOS PRIMAVERA', 'SORVETES POLAR', 'TEMPEROS DO NORDESTE', 'AÇAÍ DA PRAIA', 'RAÇÕES CAMPEÃ', 'POLPAS TROPICAL', 'ÁGUA MINERAL FONTE CLARA',
    'MASSAS DONA BENTA FICTÍCIA', 'GRANJA OVO FELIZ', 'CASA DO PÃO', 'EMPÓRIO NATURAL'];
  const PERF = [[22, 9], [14, 5], [20, 5], [26, 3], [30, 3], [40, 4], [35, 2.4], [28, 2], [21, 1.2], [45, 1], [60, 0.9], [30, 0.7], [18, 0.5], [70, 0.45], [25, 0.35], [90, 0.3], [35, 0.25], [50, 0.15], [40, 0.1], [30, 0.08]];
  const PARADO = { 2: 70, 5: 95, 9: 210, 13: 260, 16: 75 }, NOVO = { 11: 60, 18: 40 };
  const hoje0 = new Date(), dd0 = (n) => new Date(hoje0.getTime() - n * 864e5).toISOString().slice(0, 10);
  const extra = NOMES.map((nome, i) => ({ id: 'fv-x' + i, empresa_id: E, tipo: 'CLIENTES', nome: nome + ' LTDA', documento: String(10000000000100 + i * 1013), ativo: true }));
  const notasX = [];
  extra.forEach((f, i) => { const [cada, mil] = PERF[i], fim = PARADO[i] || (i % 3), ini = NOVO[i] || 720; let n = 0;
    for (let d = ini; d >= fim; d -= cada) notasX.push({ nota_id: f.id + '-' + n, numero: 5000 + notasX.length, emissao: dd0(d), favorecido_id: f.id, dest_doc: f.documento, dest_nome: f.nome, dest_uf: 'PE', valor: Math.round(mil * 1000 * cada / 30 * (0.85 + ((n++ * 37) % 30) / 100)), representante_id: i % 2 ? 'rp1' : 'rp2' }); });
  const cc0 = window.RPC.comercial_clientes, cn0 = window.RPC.comercial_notas;
  window.RPC.comercial_clientes = (a) => cc0(a).concat(extra.map((f, i) => ({ id: f.id, nome: f.nome, nome_fantasia: null, documento: f.documento, segmento: 'VAREJO', representante_id: i % 2 ? 'rp1' : 'rp2', representante: i % 2 ? 'MARCOS VENDAS' : 'JULIANA REPRESENTAÇÕES', limite_credito: 50000, prazo_padrao: '28', email: null, telefone: null, ativo: true })));
  window.RPC.comercial_notas = (a) => cn0(a).concat(notasX);
  const cli = DB.favorecidos.filter(f => f.tipo === 'CLIENTES').concat(extra);
  window.RPC.comercial_geo_clientes = () => cli.map((f, i) => { if (i === cli.length - 1) return { id: f.id, cod_municipio: null, municipio: null, uf: null, lat: null, lng: null };
    const [cod_municipio, municipio, uf, lat, lng] = CID[i % CID.length]; return { id: f.id, cod_municipio, municipio, uf, lat, lng }; });
  window.RPC.comercial_origem = () => [{ codigo_ibge: 2604106, nome: 'Caruaru', uf: 'PE', lat: -8.2845, lng: -35.9699 }];
  window.RPC.comercial_geo_preencher = () => 0;
  DB.comercial_config = [{ empresa_id: E, abc_a_pct: 80, abc_b_pct: 95, abc_meses: 12, esfriando_fator: 1.5, esfriando_min_dias: 20, inativo_dias: 180, novo_dias: 90, visita_dias_a: 30, visita_dias_b: 60, visita_dias_c: 120,
    acao_a: 'visita', acao_b: 'ligacao', acao_c: 'whatsapp', prazo_acao_dias: 7, origem_cod_municipio: 2604106, visitas_por_dia: 4, km_por_dia: 350, fator_estrada: 1.25, raio_km: 250 }];
  const H0 = (d) => new Date(Date.now() - d * 864e5).toISOString();
  DB.comercial_interacoes = (DB.comercial_interacoes || []).concat(cli.slice(0, 6).map((f, i) => ({ id: 'civ' + i, empresa_id: E, favorecido_id: f.id, tipo: 'visita', data: H0([12, 75, 20, 140, 45, 95][i]), resumo: 'Visita de relacionamento', concluido: true })));
}

// Comissões (SQL 130) — recebimentos e fechamentos FICTÍCIOS
{
  DB.comercial_vendedores[0].comissao_pct = 3;
  DB.comercial_vendedores.push({ id: 'rp2', empresa_id: E, nome: 'JULIANA REPRESENTAÇÕES', email: 'juliana@exemplo.com.br', ativo: true, comissao_pct: 2.5 });
  const pl = DB.plano_contas.find(p => p.tipo === 'S' && p.nivel === 2);
  DB.comissao_config = [{ empresa_id: E, base: 'sem_impostos', fidc_regra: 'vencimento', fidc_carencia_dias: 5, atraso_dias: 15, atraso_reducao_pct: 50, inicio: '2026-07-01', plano_id: pl?.id, dia_pagamento: 10, papeis_fechar: ['admin', 'diretor', 'financeiro'] }];
  const cli = (n) => DB.favorecidos.find(f => f.nome.startsWith(n))?.id || null;
  DB.comissao_excecoes = [{ id: 'cx1', empresa_id: E, vendedor_id: null, favorecido_id: 'fv-x3', pct: 1.5, motivo: 'Preço especial negociado pela diretoria' }];
  const I = (dia, nf, cliente, doc, rec, pct, red = 0, atraso = 0, tipo = 'comissao') => { const base = Math.round(rec * 0.92 * 100) / 100;
    return { lancamento_id: 'cl' + nf + doc, tipo, nota_numero: nf, cliente, documento: nf + '/' + doc, recebido_em: '2026-10-' + String(dia).padStart(2, '0'), vencimento: '2026-10-' + String(Math.max(1, dia - atraso)).padStart(2, '0'),
      dias_atraso: atraso, valor_recebido: rec, base, pct, reducao_pct: red, comissao: Math.round(base * pct / 100 * (1 - red / 100) * 100) / 100 }; };
  const itM = [I(2, 4812, 'SUPERMERCADOS BOA COMPRA LTDA', 1, 18400, 3), I(6, 4790, 'SUPERMERCADOS BOA COMPRA LTDA', 2, 9800, 3), I(9, 4801, 'ATACADO SERTÃO LTDA', 1, 12600, 3, 50, 22),
    I(14, 4820, 'FARMÁCIAS SAÚDE MAIS S.A.', 1, 5400, 3), I(21, 4833, 'DISTRIBUIDORA NORDESTE LTDA', 1, 7300, 3), I(28, 4702, 'DISTRIBUIDORA NORDESTE LTDA', 3, -7300, 3, 0, 0, 'estorno')];
  const itJ = [I(3, 4815, 'SUPERMERCADO BOA VIZINHANÇA LTDA', 1, 6200, 2.5), I(10, 4826, 'MERCADINHO SOL NASCENTE LTDA', 2, 8150, 2.5), I(17, 4841, 'ATACAREJO DO POVO LTDA', 1, 4300, 1.5), I(24, 4850, 'PADARIA TRIGO BOM LTDA', 1, 2900, 2.5)];
  const sum = (L, k) => Math.round(L.reduce((s, x) => s + x[k], 0) * 100) / 100;
  window.RPC.comissao_apurar = (a) => String(a.p_competencia).startsWith('2026-09') ? [
      { vendedor_id: 'rp2', nome: 'JULIANA REPRESENTAÇÕES', pct: 2.5, itens: [], fechamento: { id: 'cf2', total: 512.4, base_total: 20496, comissao_total: 512.4, ajuste: 0, fechado_em: '2026-10-03T12:00:00Z', fechado_por: 'renata@exemplo.com.br' } },
      { vendedor_id: 'rp1', nome: 'MARCOS VENDAS', pct: 3, itens: [], fechamento: { id: 'cf1', total: 1365.2, base_total: 45507, comissao_total: 1365.2, ajuste: 0, fechado_em: '2026-10-03T12:00:00Z', fechado_por: 'renata@exemplo.com.br' } }]
    : [{ vendedor_id: 'rp2', nome: 'JULIANA REPRESENTAÇÕES', pct: 2.5, itens: itJ, fechamento: null }, { vendedor_id: 'rp1', nome: 'MARCOS VENDAS', pct: 3, itens: itM, fechamento: null }];
  const F = (id, comp, vend, it, pago, pag) => ({ id, competencia: comp, vendedor: vend, base_total: sum(it, 'base'), comissao_total: sum(it, 'comissao'), ajuste: 0, total: sum(it, 'comissao'), lancamento_id: 'lc' + id, pago, pagamento: pag,
    fechado_em: comp.slice(0, 8) + '28T12:00:00Z', fechado_por: 'renata@exemplo.com.br', itens: it.map(x => ({ ...x, recebido_em: comp.slice(0, 8) + x.recebido_em.slice(8) })) });
  window.RPC.comissao_extrato = () => [F('cf1', '2026-09-01', 'MARCOS VENDAS', itM.slice(0, 5), false, '2026-10-10'), F('cf2', '2026-09-01', 'JULIANA REPRESENTAÇÕES', itJ, false, '2026-10-10'),
    F('cf3', '2026-08-01', 'MARCOS VENDAS', itM.slice(0, 4), true, '2026-09-10'), F('cf4', '2026-08-01', 'JULIANA REPRESENTAÇÕES', itJ.slice(0, 3), true, '2026-09-10')];
  window.RPC.comissao_fechar = () => 'cf-x'; window.RPC.comissao_cancelar = () => null;
}

// Prova de cor, lembretes e biblioteca de artes (SQL 131) — tintas e eventos FICTÍCIOS
{
  Object.assign(DB.pre_parametros[0], { lembrete_ativo: true, lembrete_apos_dias: 2, lembrete_intervalo_dias: 2, lembrete_max: 3, lembrete_avisar_equipe: true, prova_de_ok: 2, prova_de_atencao: 3.5 });
  const TC = [['tcp-186', 'VM186', 'VERMELHO 186', 'Pantone 186 C', 48.5, 64.0, 47.0, '#d9452c'], ['tcp-7406', 'AM7406', 'AMARELO 7406', 'Pantone 7406 C', 79.9, 7.6, 83.1, '#efc000'],
    ['tcp-1395', 'MR1395', 'MARROM 1395', 'Pantone 1395 C', 46.5, 21.4, 50.6, '#9a6418'], ['tcp-pr', 'PR01', 'PRETO', 'Preto', 18.9, 0.6, 1.2, '#2b2b29']];
  DB.tin_cores = DB.tin_cores.concat(TC.map(([id, codigo, nome, referencia, lab_l, lab_a, lab_b, hex]) => ({ id, empresa_id: E, codigo, nome, padrao: 'pantone', referencia, lab_l, lab_a, lab_b, hex, ativo: true })));
  const pj = DB.pre_projetos.find(p => p.id === 'pa-1');
  if (pj) pj.cores = pj.cores.map(c => ({ ...c, tin_cor_id: { 'Pantone 186 C': 'tcp-186', 'Pantone 7406 C': 'tcp-7406', 'Pantone 1395 C': 'tcp-1395', 'Preto': 'tcp-pr' }[c.pantone] || null }));
  const v1 = DB.pre_versoes.filter(v => v.projeto_id === 'pa-1' && v.enviada_em).at(-1);
  if (v1) DB.pre_eventos = (DB.pre_eventos || []).concat([{ id: 9901, empresa_id: E, projeto_id: 'pa-1', tipo: 'lembrete', texto: 'Lembrete 1 de 3 enviado ao cliente (versão ' + v1.numero + ')', publico: false, autor: 'plataforma', criado_em: new Date(Date.parse(v1.enviada_em) + 2 * 864e5).toISOString() }]);
  window.RPC.pre_lembrar_agora = () => 2;
}

// Cotação por link (SQL 132) — requisição, cotações e convites FICTÍCIOS
{
  const agora = Date.now(), Hh = (h) => new Date(agora - h * 36e5).toISOString(), dd = (n) => new Date(agora + n * 864e5).toISOString().slice(0, 10);
  const R = { id: 'rq-cot', empresa_id: E, numero: 53, solicitante: 'Paulo (Extrusão)', centro_custo_id: DB.compras_requisicoes[0].centro_custo_id, necessidade: dd(12), prioridade: 'normal', status: 'aprovada', criado_em: Hh(72), observacao: 'Reposição do estoque de matéria-prima para a programação de dezembro' };
  DB.compras_requisicoes.unshift(R);
  const IT = [['rqi1', 'RESINA PEBD LINEAR (SACO 25 KG)', 'KG', 10000, 9.8], ['rqi2', 'MASTERBATCH BRANCO 60%', 'KG', 400, 21], ['rqi3', 'ADITIVO DESLIZANTE', 'KG', 120, 34]];
  DB.compras_requisicao_itens.push(...IT.map(([id, descricao, unidade, quantidade, valor_estimado]) => ({ id, empresa_id: E, requisicao_id: R.id, descricao, unidade, quantidade, valor_estimado })));
  const C = [['cq1', 'RESINAS DO BRASIL S.A.', 7, '28/42/56', [28, 42, 56], 0, false, [9.45, 20.5, 35.9]], ['cq2', 'POLÍMEROS NORDESTE LTDA', 4, 'à vista', [0], 380, true, [9.3, 22.4, 31.5]],
    ['cq3', 'COLOR MASTER LTDA', 10, '30 dias', [30], 150, true, [null, 19.8, 33.2]]];
  DB.compras_cotacoes = DB.compras_cotacoes.concat(C.map(([id, fornecedor, prazo_entrega_dias, condicao_pagamento, parcelas_dias, frete, link]) => ({ id, empresa_id: E, requisicao_id: R.id, fornecedor, prazo_entrega_dias, condicao_pagamento, parcelas_dias, frete,
    validade: dd(10), escolhida: false, respondida_pelo_fornecedor: link, criado_em: Hh(link ? 20 : 40) })));
  C.forEach(([cid, , , , , , , pr]) => pr.forEach((v, k) => { if (v != null) DB.compras_cotacao_itens.push({ id: cid + k, empresa_id: E, cotacao_id: cid, requisicao_item_id: IT[k][0], valor_unitario: v }); }));
  DB.compras_parametros = [{ empresa_id: E, alcada_valor: 5000, previsao_automatica: true, cotacao_link_dias: 5, taxa_mensal_vp: 1.5, cotacao_mostra_estimado: false, cotacao_mensagem: 'Entrega no galpão 2 (Caruaru). Informe o preço com ICMS e IPI.' }];
  const tk = (n) => String(n).repeat(64).slice(0, 64);
  DB.compras_cotacao_convites = [
    { id: 'cv1', empresa_id: E, requisicao_id: R.id, fornecedor: 'POLÍMEROS NORDESTE LTDA', email: 'vendas@polimerosne.exemplo', telefone: null, token: tk('a'), expira_em: dd(2), situacao: 'respondido', aberto_em: Hh(26), respondido_em: Hh(20), cotacao_id: 'cq2', criado_em: Hh(48) },
    { id: 'cv2', empresa_id: E, requisicao_id: R.id, fornecedor: 'COLOR MASTER LTDA', email: 'comercial@colormaster.exemplo', telefone: '81988776655', token: tk('b'), expira_em: dd(2), situacao: 'respondido', aberto_em: Hh(30), respondido_em: Hh(22), cotacao_id: 'cq3', criado_em: Hh(48) },
    { id: 'cv3', empresa_id: E, requisicao_id: R.id, fornecedor: 'PLÁSTICOS DO AGRESTE', email: null, telefone: '81977665544', token: tk('c'), expira_em: dd(2), situacao: 'aberto', aberto_em: Hh(6), criado_em: Hh(48) },
    { id: 'cv4', empresa_id: E, requisicao_id: R.id, fornecedor: 'DISTRIBUIDORA QUÍMICA SUL', email: 'cotacoes@dqsul.exemplo', telefone: null, token: tk('d'), expira_em: dd(2), situacao: 'recusado', recusa_motivo: 'Não atendemos Pernambuco', respondido_em: Hh(30), criado_em: Hh(48) }];
  window.RPC.compras_convidar = () => tk('e');
  window.RPC.cotacao_link_abrir = () => ({ empresa: 'PLÁSTICOS EXEMPLO LTDA', fornecedor: 'PLÁSTICOS DO AGRESTE', numero: 53, necessidade: dd(12), situacao: 'aberto', expira_em: dd(2), vencido: false,
    mensagem: 'Entrega no galpão 2 (Caruaru). Informe o preço com ICMS e IPI.', itens: IT.map(([id, descricao, unidade, quantidade]) => ({ id, descricao, unidade, quantidade, observacao: id === 'rqi1' ? 'Índice de fluidez entre 0,8 e 1,2' : null, preco: null })), resposta: null });
  window.RPC.cotacao_link_responder = () => null; window.RPC.cotacao_link_recusar = () => null;
}

// Confronto pedido × nota (SQL 133) — notas, divergências e bloqueios FICTÍCIOS
{
  const agora = Date.now(), dd = (n) => new Date(agora + n * 864e5).toISOString().slice(0, 10), Hh = (h) => new Date(agora - h * 36e5).toISOString();
  Object.assign(DB.compras_parametros[0], { conf_tol_preco_pct: 2, conf_tol_qtd_pct: 5, conf_tol_valor: 10, conf_tol_prazo_dias: 3, conf_tol_entrega_dias: 2, conf_bloquear: true, conf_papeis_liberar: ['admin', 'diretor', 'financeiro'] });
  const p117 = DB.compras_pedidos.find(p => p.numero === 117);
  if (p117) { p117.parcelas_dias = [28, 42, 56]; p117.entrega_prevista = dd(-6); }
  window.RPC.compras_notas_candidatas = () => [{ id: 'nf-cf1', numero: 77310, serie: '1', emissao: dd(-2), v_nf: 87570, emit_doc: '11222333000144', ja_recebida: false,
    itens: [{ id: 'nfi-cf1', n_item: 1, xprod: 'RESINA PEBD LINEAR', ucom: 'KG', qcom: 10000, vuncom: 8.715, cprod: 'PEBDL', ncm: '39011092' },
      { id: 'nfi-cf2', n_item: 2, xprod: 'PALETE PBR (RETORNÁVEL)', ucom: 'UN', qcom: 12, vuncom: 35, cprod: 'PLT', ncm: '44152000' }],
    parcelas: [[1, 26], [2, 40], [3, 54]].map(([numero, d]) => ({ numero, vencimento: dd(d), valor: 29190, vinculada: false })) }];
  window.RPC.compras_confrontar = (a) => (a.p_nota ? [
    { tipo: 'preco', bloqueia: true, valor: 2950, texto: 'RESINA PEBD LINEAR: preço da nota 8,7150 acima do pedido 8,4200 (+3,5%; tolerância 2%)' },
    { tipo: 'item_fora', bloqueia: true, valor: 420, texto: 'Itens da nota fora do pedido: R$ 420,00 (tolerância R$ 10,00)' },
    { tipo: 'entrega', bloqueia: false, texto: 'Entrega 4 dia(s) depois do previsto' }] : []);
  const B = (id, v, divs, sit = 'bloqueada', lib = {}) => ({ id, situacao: sit, valor_divergente: v, divergencias: divs, criado_em: Hh(30), ...lib });
  const d1 = [{ tipo: 'preco', bloqueia: true, valor: 2950, texto: 'RESINA PEBD LINEAR: preço da nota 8,7150 acima do pedido 8,4200 (+3,5%; tolerância 2%)' },
    { tipo: 'item_fora', bloqueia: true, valor: 420, texto: 'Itens da nota fora do pedido: R$ 420,00 (tolerância R$ 10,00)' }, { tipo: 'entrega', bloqueia: false, texto: 'Entrega 4 dia(s) depois do previsto' }];
  const d2 = [{ tipo: 'prazo_pagamento', bloqueia: true, texto: `Parcela 1 vence ${dd(6).split('-').reverse().join('/')}; pelo pedido (28 dias) seria ${dd(20).split('-').reverse().join('/')}` }, { tipo: 'parcelas', bloqueia: false, texto: 'A nota tem 2 parcela(s); o pedido, 3' }];
  const d3 = [{ tipo: 'quantidade', bloqueia: true, valor: 980, texto: 'FILME STRETCH 500 MM: recebido 1.140 de 1.000 pedidos (tolerância 5%)' }];
  window.RPC.compras_confronto_lista = () => [
    { nota_id: 'n1', numero: 77310, serie: '1', emissao: dd(-2), fornecedor: 'RESINAS DO BRASIL S.A.', v_nf: 87570, pedidos: [{ id: 'x', numero: 117 }], divergencias: d1, bloqueio: B('bq1', 3370, d1),
      titulos: [{ id: 't1', data: dd(26), valor: 29190, status: 'Em aberto', bloqueado: true }, { id: 't2', data: dd(40), valor: 29190, status: 'Em aberto', bloqueado: true }, { id: 't3', data: dd(54), valor: 29190, status: 'Em aberto', bloqueado: true }] },
    { nota_id: 'n2', numero: 5521, serie: '2', emissao: dd(-4), fornecedor: 'COLOR MASTER LTDA', v_nf: 8400, pedidos: [{ id: 'y', numero: 114 }], divergencias: d2, bloqueio: B('bq2', 0, d2),
      titulos: [{ id: 't4', data: dd(6), valor: 4200, status: 'Em aberto', bloqueado: true }, { id: 't5', data: dd(36), valor: 4200, status: 'Em aberto', bloqueado: true }] },
    { nota_id: 'n3', numero: 1290, serie: '1', emissao: dd(-6), fornecedor: 'EMBALAGENS PRIMAVERA', v_nf: 2310, pedidos: [], divergencias: [], bloqueio: null, titulos: [{ id: 't6', data: dd(22), valor: 2310, status: 'Em aberto', bloqueado: false }] },
    { nota_id: 'n4', numero: 66012, serie: '1', emissao: dd(-9), fornecedor: 'POLÍMEROS NORDESTE LTDA', v_nf: 51200, pedidos: [{ id: 'z', numero: 112 }], divergencias: [{ tipo: 'entrega', bloqueia: false, texto: 'Entrega 3 dia(s) depois do previsto' }], bloqueio: null,
      titulos: [{ id: 't7', data: dd(19), valor: 51200, status: 'Em aberto', bloqueado: false }] },
    { nota_id: 'n5', numero: 30455, serie: '1', emissao: dd(-12), fornecedor: 'TRANSFILMES LTDA', v_nf: 18980, pedidos: [{ id: 'w', numero: 110 }], divergencias: d3,
      bloqueio: B('bq3', 980, d3, 'liberada', { liberado_por: 'diretoria@plasticosexemplo.com.br', liberado_em: Hh(50), liberado_motivo: 'Fornecedor emitiu nota de débito de R$ 980,00 (ND 112); excesso fica em estoque' }),
      titulos: [{ id: 't8', data: dd(16), valor: 18980, status: 'Em aberto', bloqueado: false }] },
    { nota_id: 'n6', numero: 9081, serie: '1', emissao: dd(-15), fornecedor: 'RESINAS DO BRASIL S.A.', v_nf: 61900, pedidos: [{ id: 'v', numero: 116 }], divergencias: [], bloqueio: null,
      titulos: [{ id: 't9', data: dd(13), valor: 61900, status: 'Em aberto', bloqueado: false }] }];
  window.RPC.compras_liberar_pagamento = () => 3;
}

// IQF do fornecedor (SQL 134) — notas e eventos FICTÍCIOS
{
  const agora = Date.now(), dd = (n) => new Date(agora + n * 864e5).toISOString().slice(0, 10);
  Object.assign(DB.compras_parametros[0], { iqf_peso_qualidade: 40, iqf_peso_entrega: 35, iqf_peso_preco: 25, iqf_meses: 12, iqf_meta: 80, iqf_faixa_a: 90, iqf_pontos_dia_atraso: 10, iqf_min_eventos: 3 });
  const ids = { 'RESINAS DO BRASIL S.A.': 'fv-iqf1', 'POLÍMEROS NORDESTE LTDA': 'fv-iqf2', 'COLOR MASTER LTDA': 'fv-iqf3' };
  for (const c of DB.compras_cotacoes) if (ids[c.fornecedor]) c.favorecido_id = ids[c.fornecedor];
  const L = [
    ['fv-iqf4', 'TRANSFILMES LTDA', 50, 4, 55, 6, 75, 4, 57.8, 'C'],
    ['fv-iqf1', 'RESINAS DO BRASIL S.A.', 87.5, 8, 80, 10, 70, 10, 80.5, 'B'],
    ['fv-iqf3', 'COLOR MASTER LTDA', 100, 5, 72.5, 4, 100, 3, 89.9, 'B'],
    ['fv-iqf5', 'EMBALAGENS PRIMAVERA', null, 0, 100, 5, 100, 5, 100, 'A'],
    ['fv-iqf2', 'POLÍMEROS NORDESTE LTDA', 100, 6, 100, 7, 85.7, 7, 96.4, 'A'],
    ['fv-iqf6', 'TUBETES CARUARU', null, 0, 100, 2, null, 0, 100, 'N']];
  const lista = L.map(([favorecido_id, nome, qualidade, n_qualidade, entrega, n_entrega, preco, n_preco, iqf, classe]) => ({ favorecido_id, nome, qualidade, n_qualidade, entrega, n_entrega, preco, n_preco, iqf, classe, eventos: null }));
  const EV = [['qualidade', -6, 0, 'Inspeção 412: reprovada (espessura fora da tolerância)'], ['entrega', -6, 70, 'PC 110: entregue 5 dia(s) depois do previsto'], ['preco', -6, 0, 'PC 110: FILME STRETCH 500 MM: recebido 1.140 de 1.000 pedidos (tolerância 5%)'],
    ['qualidade', -35, 100, 'Inspeção 377: aprovada'], ['entrega', -35, 100, 'PC 98: entregue no prazo'], ['preco', -35, 100, 'PC 98: nota conferiu com o pedido'],
    ['qualidade', -70, 50, 'Inspeção 341: aprovada com concessão'], ['entrega', -70, 0, 'PC 87: entregue 14 dia(s) depois do previsto'], ['preco', -70, 100, 'PC 87: nota conferiu com o pedido'],
    ['qualidade', -110, 50, 'Inspeção 298: aprovada com concessão'], ['entrega', -110, 60, 'PC 75: entregue 6 dia(s) depois do previsto'], ['preco', -110, 100, 'PC 75: nota conferiu com o pedido']];
  window.RPC.compras_iqf = (a) => a.p_favorecido ? lista.filter(f => f.favorecido_id === a.p_favorecido).map(f => ({ ...f, eventos: EV.map(([dimensao, d, nota, texto]) => ({ dimensao, data: dd(d), nota, texto })) })) : lista;
}

// Frete próprio × terceirizado por rota (SQL 135) — números FICTÍCIOS
{
  const hoje = new Date(), fim = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
  const ini = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() - 5, 1)).toISOString().slice(0, 10);
  Object.assign(DB.log_parametros[0], { comp_rota_por: 'municipio', comp_meses: 6, comp_dif_pct: 10, comp_min_t: 1 });
  const L = (viagens, notas, peso_kg, custo) => ({ viagens, notas, peso_kg, custo, rs_t: peso_kg ? Math.round(custo / peso_kg * 1000 * 100) / 100 : null });
  const r = (rota, p, t, sugestao) => { const dif = p.rs_t && t.rs_t ? Math.round((t.rs_t / p.rs_t - 1) * 1000) / 10 : null;
    const economia = sugestao === 'terceirizar' ? Math.round((p.rs_t - t.rs_t) * p.peso_kg / 1000 * 100) / 100 : sugestao === 'frota_propria' ? Math.round((t.rs_t - p.rs_t) * t.peso_kg / 1000 * 100) / 100 : 0;
    return { rota, proprio: p, terceiro: t, dif_pct: sugestao === 'sem_base' ? null : dif, sugestao, economia }; };
  window.RPC.log_frete_comparativo = () => ({ de: ini, ate: fim, rota_por: 'municipio', dif_pct: 10, min_t: 1, rotas: [
    r('RECIFE / PE', L(38, 214, 142300, 21345), L(6, 31, 21800, 3270), 'equivalente'),
    r('JOÃO PESSOA / PB', L(9, 47, 36400, 9100), L(7, 39, 30100, 5719), 'terceirizar'),
    r('MACEIÓ / AL', L(4, 18, 14200, 2556), L(11, 52, 48600, 11178), 'frota_propria'),
    r('CARUARU / PE', L(26, 131, 88900, 4890), L(0, 0, 0, 0), 'sem_base'),
    r('NATAL / RN', L(0, 0, 0, 0), L(5, 22, 19800, 6336), 'sem_base'),
    r('FORTALEZA/CE', L(0, 0, 0, 0), L(2, 0, 0, 4800), 'sem_base')] });
}

// Frota: pneus, VExpenses e avisos de vencimento (SQL 136) — dados FICTÍCIOS
{
  Object.assign(DB.log_parametros[0], { frota_alerta_ativo: true, frota_alerta_dias: 30, frota_alerta_km: 1000, frota_alerta_papeis: ['admin', 'financeiro', 'diretor'],
    frota_vexp_palavras: 'POSTO, COMBUST, DIESEL, SHELL, IPIRANGA, PETROBRAS, RAIZEN, ALE COMBUST, GASOLINA, ETANOL, ARLA' });
  const [V1, , V3] = DB.log_veiculos, [M1, M2] = DB.frota_motoristas;
  globalThis.MOCK_VEXPENSES = { inicio: '2026-11-01', fim: '2026-11-07', itens: [
    { fitid: 'vx:1', data: '2026-11-02', valor: -1238.00, tipo: 'CARTAO', descricao: 'AUTO POSTO BR-232 — PAULO SANTOS' },
    { fitid: 'vx:2', data: '2026-11-02', valor: -38.90, tipo: 'CARTAO', descricao: 'RESTAURANTE DO TREVO — PAULO SANTOS' },
    { fitid: 'vx:3', data: '2026-11-03', valor: -433.30, tipo: 'CARTAO', descricao: 'POSTO IPIRANGA CARUARU — RICARDO ALMEIDA' },
    { fitid: 'vx:4', data: '2026-11-05', valor: -96.00, tipo: 'CARTAO', descricao: 'ARLA 32 POSTO SHELL — PAULO SANTOS' },
    { fitid: 'vx:5', data: '2026-11-06', valor: -1190.25, tipo: 'CARTAO', descricao: 'AUTO POSTO BR-232 — PAULO SANTOS' }] };
  DB.frota_abastecimentos.push({ id: 'fa-vx', empresa_id: E, veiculo_id: V1.id, motorista_id: M1.id, data: '2026-11-02', km: Math.max(...DB.frota_abastecimentos.filter(a => a.veiculo_id === V1.id).map(a => +a.km)) + 690, litros: 200, valor: 1238, combustivel: 'diesel_s10', tanque_cheio: true, posto: 'AUTO POSTO BR-232', origem: 'vexpenses', vexp_ref: 'vx:1' });
  window.RPC.frota_vencimentos = () => [
    { chave: 'a', fase: 'vencido', origem: V3.codigo, item: 'CRLV / licenciamento', vence: '2026-11-10', dias: -2, falta_km: null },
    { chave: 'b', fase: 'aviso', origem: 'PAULO SANTOS', item: 'CNH', vence: '2026-11-20', dias: 12, falta_km: null },
    { chave: 'c', fase: 'aviso', origem: V1.codigo, item: 'Preventiva: Troca de óleo e filtros', vence: '2026-11-20', dias: 12, falta_km: 640 },
    { chave: 'd', fase: 'aviso', origem: V1.codigo, item: 'Seguro', vence: '2026-12-05', dias: 27, falta_km: null }];
  window.RPC.frota_avisar_agora = () => 0;
  DB.frota_manutencoes.push({ id: 'fm-pn', empresa_id: E, veiculo_id: V1.id, data: '2026-11-04', km: 120500, tipo: 'pneus', oficina: 'PNEUS DO AGRESTE', descricao: 'Recapagem de 4 pneus de tração', valor: 2240 },
    { id: 'fm-pv', empresa_id: E, veiculo_id: V1.id, data: '2026-11-05', km: 120600, tipo: 'preventiva', oficina: 'OFICINA DIESEL CENTRO', descricao: 'Lubrificação e regulagem de freios', valor: 380 });
}

// Pergunte à plataforma (SQL 137) — respostas e números FICTÍCIOS
{
  DB.ia_config = [{ empresa_id: E, ativo: true, modelo: 'claude-sonnet-5-5', papeis: ['admin', 'diretor', 'financeiro', 'compras'], limite_dia: 30, max_consultas: 6, guardar_dias: 180, instrucoes: 'Arredonde os valores grandes para mil reais quando fizer comparações.' }];
  DB.ia_perguntas = [];
  window.RPC.ia_pode = () => true;
  window.RPC.ia_uso = () => ({ perguntas: 148, pessoas: 6, erros: 3, positivas: 41, negativas: 4, tokens_entrada: 612400, tokens_saida: 58300, ms_medio: 6400,
    por_pessoa: [{ email: 'diretoria@exemplo.com.br', n: 52 }, { email: 'financeiro@exemplo.com.br', n: 47 }, { email: 'compras@exemplo.com.br', n: 31 }, { email: 'renan@exemplo.com.br', n: 18 }] });
  let n = 0;
  const base = { modelo: 'claude-sonnet-5-5', tokens_entrada: 4100, tokens_saida: 380, ms: 5200 };
  window.FN = window.FN || {};
  window.FN.perguntar = (b) => {
    n++;
    if (/client/i.test(b.pergunta)) return { id: 'ia' + n, ...base, pergunta: b.pergunta,
      resposta: 'Nos últimos 12 meses (nov/2025 a out/2026), os 10 maiores clientes somaram **R$ 9.842.300,00**, 61% do faturamento.\n- **SUPERMERCADOS BOM PREÇO** lidera com R$ 2.184.600,00\n- os três primeiros respondem por 34% do faturamento',
      grafico: { tipo: 'barras', titulo: 'Faturamento por cliente — 12 meses', consulta: 0 }, link: '#/notas', link_rotulo: 'Notas Fiscais',
      consultas: [{ fonte: 'notas', metrica: 'valor', agrupar: 'cliente', de: '2025-11-01', ate: '2026-10-31', n: 10, total: 16135000 }],
      tabela: { colunas: ['destinatário da nota', 'valor total das notas'], metrica: 'valor', agrupar: 'cliente', linhas: [
        ['SUPERMERCADOS BOM PREÇO LTDA', 2184600], ['DISTRIBUIDORA NORDESTE ALIMENTOS', 1563200], ['PANIFICADORA PÃO DOURADO', 1742100], ['ATACADÃO DO AGRESTE', 980400],
        ['FRIGORÍFICO SERTÃO', 812900], ['LATICÍNIOS VALE VERDE', 744300], ['MERCADINHO SÃO JOSÉ', 551800], ['ÁGUAS CRISTALINAS', 472300], ['CEREALISTA RECIFE', 422100], ['HORTIFRÚTI DA SERRA', 368600]].sort((a, b) => b[1] - a[1]) } };
    return { id: 'ia' + n, ...base, pergunta: b.pergunta,
      resposta: 'Em 2026, até 08/11, o faturamento (notas de saída próprias) foi de **R$ 13.426.900,00**, média de R$ 1.342.690,00 por mês.\n- melhor mês: **outubro**, com R$ 1.612.400,00\n- novembro tem só 8 dias e fica fora da comparação\n- de janeiro a outubro, o faturamento cresceu 21%',
      grafico: { tipo: 'linha', titulo: 'Faturamento por mês — 2026', consulta: 0 }, link: '#/notas', link_rotulo: 'Notas Fiscais',
      consultas: [{ fonte: 'notas', metrica: 'valor', agrupar: 'mes', filtros: { tipo: 'saida', propria: 'true' }, de: '2026-01-01', ate: '2026-11-08', n: 11, total: 13426900 }],
      tabela: { colunas: ['mês (AAAA-MM)', 'valor total das notas'], metrica: 'valor', agrupar: 'mes', linhas: [
        ['2026-01', 1331800], ['2026-02', 1207300], ['2026-03', 1365900], ['2026-04', 1298400], ['2026-05', 1402100], ['2026-06', 1355600],
        ['2026-07', 1421700], ['2026-08', 1489200], ['2026-09', 1514600], ['2026-10', 1612400], ['2026-11', 427900]] } };
  };
}

// Relatórios agendados (SQL 138) — relatórios, envios e tabelas FICTÍCIOS
{
  const agora = Date.now(), H = (h) => new Date(agora + h * 36e5).toISOString();
  window.RPC.ia_catalogo = () => ({"saldos": {"descricao": "Posição de caixa: saldo das contas bancárias ativas (pagos até a data final), e o que está em aberto a receber e a pagar em cada conta. Use só a data final (ate); sem ela, hoje.", "link": "#/fluxo-diario", "rotulo": "Fluxo de Caixa Diário", "metricas": {"saldo": "saldo realizado das contas", "a_receber": "em aberto a receber", "a_pagar": "em aberto a pagar"}, "agrupar": {"conta": "conta bancária", "grupo": "grupo de contas", "disponibilidade": "disponibilidade da conta"}, "filtros": {"conta": "parte do nome da conta", "disponibilidade": "parte da disponibilidade"}}, "lancamentos": {"descricao": "Lançamentos do financeiro (contas a pagar e a receber, pagos e em aberto), pela data do lançamento. Valor sempre positivo; o tipo diz se é entrada (receita/recebimento) ou saída (despesa/pagamento). Transferências entre contas aparecem como saída e entrada; exclua com excluir_transferencias.", "link": "#/lancamentos", "rotulo": "Lançamentos", "metricas": {"valor": "soma dos valores", "saldo": "entradas menos saídas", "quantidade": "número de lançamentos", "media": "valor médio"}, "agrupar": {"mes": "mês (AAAA-MM)", "ano": "ano", "dia": "dia", "plano": "conta do plano de contas (nível 2)", "classe": "classe do plano (nível 1)", "favorecido": "cliente/fornecedor/beneficiário", "centro_custo": "centro de custo", "conta": "conta bancária", "status": "Pago ou Em aberto", "tipo": "entrada ou saída"}, "filtros": {"status": "Pago | Em aberto", "tipo": "entrada | saida", "plano": "código ou início do código do plano (ex.: 2.03)", "plano_nome": "parte do nome da conta do plano", "favorecido": "parte do nome", "centro_custo": "parte do nome", "conta": "parte do nome da conta bancária", "texto": "parte da descrição", "excluir_transferencias": "true para tirar as transferências entre contas"}}, "notas": {"descricao": "Notas fiscais eletrônicas autorizadas (faturamento = saída própria; compras = entrada), pela data de emissão. Valor = valor total da nota.", "link": "#/notas", "rotulo": "Notas Fiscais", "metricas": {"valor": "valor total das notas", "produtos": "valor dos produtos", "frete": "frete destacado na nota", "icms": "ICMS", "ipi": "IPI", "quantidade": "número de notas", "ticket": "valor médio por nota"}, "agrupar": {"mes": "mês", "ano": "ano", "dia": "dia", "cliente": "destinatário da nota", "fornecedor": "emitente da nota", "uf": "UF do destinatário", "natureza": "natureza da operação", "cfop": "primeiro CFOP da nota"}, "filtros": {"tipo": "saida | entrada", "propria": "true = emitida pela empresa", "cliente": "parte do nome do destinatário", "fornecedor": "parte do nome do emitente", "uf": "sigla da UF", "cfop": "CFOP ou início (ex.: 5101, 61)", "natureza": "parte da natureza da operação"}}, "fretes": {"descricao": "Fretes contratados de terceiros (Fretes e CIOT), não cancelados, pela data do frete.", "link": "#/logistica/fretes", "rotulo": "Fretes e CIOT", "metricas": {"valor": "valor dos fretes", "pedagio": "pedágio", "km": "quilômetros", "quantidade": "número de fretes", "media": "valor médio do frete"}, "agrupar": {"mes": "mês", "ano": "ano", "transportador": "transportadora", "destino": "destino", "placa": "placa"}, "filtros": {"transportador": "parte do nome", "destino": "parte do destino"}}, "compras": {"descricao": "Pedidos de compra não cancelados, pela data do pedido. Valor = total do pedido.", "link": "#/compras/pedidos", "rotulo": "Pedidos de compra", "metricas": {"valor": "valor dos pedidos", "quantidade": "número de pedidos", "media": "valor médio"}, "agrupar": {"mes": "mês", "ano": "ano", "fornecedor": "fornecedor", "status": "situação do pedido"}, "filtros": {"fornecedor": "parte do nome", "status": "rascunho | aprovacao | aprovado | enviado | recebido_parcial | recebido"}}, "producao": {"descricao": "Apontamentos de produção (quilos bons, refugo e horas) por máquina e setor, pela data de início.", "link": "#/producao", "rotulo": "Painel de Produção", "metricas": {"kg": "quilos bons produzidos", "refugo": "quilos de refugo/apara", "refugo_pct": "refugo em % do total", "horas": "horas apontadas", "quantidade": "número de apontamentos"}, "agrupar": {"mes": "mês", "ano": "ano", "dia": "dia", "maquina": "máquina", "setor": "setor", "turno": "turno", "operador": "operador"}, "filtros": {"maquina": "parte do nome", "setor": "parte do nome", "turno": "turno"}}});
  window.RPC.rel_pode = () => true;
  const B = (titulo, fonte, metrica, agrupar, periodo, filtros = {}) => ({ titulo, fonte, metrica, agrupar, periodo, filtros, limite: 15 });
  DB.rel_agendados = [
    { id: 'rl1', empresa_id: E, nome: 'Posição de caixa', frequencia: 'dias_uteis', dia_semana: 1, dia_mes: 1, hora: 8, ativo: true, destinatarios: ['diretoria@plasticosexemplo.com.br', 'financeiro@plasticosexemplo.com.br'],
      blocos: [B('Saldo das contas', 'saldos', 'saldo', 'conta', 'hoje'), B('A pagar nos próximos 7 dias', 'lancamentos', 'valor', 'favorecido', 'proximos_7', { status: 'Em aberto', tipo: 'saida', excluir_transferencias: 'true' }),
        B('A receber nos próximos 7 dias', 'lancamentos', 'valor', 'favorecido', 'proximos_7', { status: 'Em aberto', tipo: 'entrada', excluir_transferencias: 'true' })],
      proximo_envio: H(11), ultimo_envio: H(-13), ultimo_erro: null },
    { id: 'rl2', empresa_id: E, nome: 'Faturamento semanal', frequencia: 'semanal', dia_semana: 1, dia_mes: 1, hora: 8, ativo: true, destinatarios: ['diretoria@plasticosexemplo.com.br', 'comercial@plasticosexemplo.com.br'],
      blocos: [B('Semana passada por cliente', 'notas', 'valor', 'cliente', 'semana_passada', { tipo: 'saida', propria: 'true' }), B('Ano por mês', 'notas', 'valor', 'mes', 'ano_atual', { tipo: 'saida', propria: 'true' })],
      proximo_envio: H(11), ultimo_envio: H(-157), ultimo_erro: null },
    { id: 'rl3', empresa_id: E, nome: 'Despesas do mês anterior', frequencia: 'mensal', dia_semana: 1, dia_mes: 2, hora: 8, ativo: true, destinatarios: ['diretoria@plasticosexemplo.com.br'],
      blocos: [B('Por classe', 'lancamentos', 'valor', 'classe', 'mes_anterior', { status: 'Pago', tipo: 'saida', excluir_transferencias: 'true' })], proximo_envio: H(565), ultimo_envio: H(-155), ultimo_erro: null },
    { id: 'rl4', empresa_id: E, nome: 'Produção de ontem', frequencia: 'dias_uteis', dia_semana: 1, dia_mes: 1, hora: 7, ativo: false, destinatarios: ['producao@plasticosexemplo.com.br'],
      blocos: [B('Quilos por máquina', 'producao', 'kg', 'maquina', 'ontem')], proximo_envio: null, ultimo_envio: H(-60), ultimo_erro: 'Quem criou o relatório não tem mais acesso (perfil administrador, diretor ou financeiro).' }];
  DB.rel_envios = [{ id: 'ev1', empresa_id: E, rel_id: 'rl1', enviado_em: H(-13), manual: false, destinatarios: 2, blocos: 3, erro: null }, { id: 'ev2', empresa_id: E, rel_id: 'rl1', enviado_em: H(-37), manual: false, destinatarios: 2, blocos: 3, erro: null },
    { id: 'ev3', empresa_id: E, rel_id: 'rl1', enviado_em: H(-40), manual: true, destinatarios: 2, blocos: 3, erro: null }];
  window.RPC.rel_previa = () => [
    { titulo: 'Saldo das contas', periodo: 'hoje (09/11/2026)', colunas: ['conta bancária', 'saldo realizado das contas'], linhas: [['BANCO DO NORDESTE C/C', 'R$ 412.830,15'], ['ITAÚ C/C', 'R$ 188.402,77'], ['CAIXA ECONÔMICA C/C', 'R$ 64.120,00'], ['CAIXA INTERNO', 'R$ 2.315,40']], total: 'R$ 667.668,32' },
    { titulo: 'A pagar nos próximos 7 dias', periodo: 'próximos 7 dias (09/11 a 15/11/2026)', colunas: ['cliente/fornecedor/beneficiário', 'soma dos valores'], linhas: [['RESINAS DO BRASIL S.A.', 'R$ 87.570,00'], ['FOLHA DE PAGAMENTO', 'R$ 64.200,00'], ['COPEL ENERGIA', 'R$ 38.912,44'], ['COLOR MASTER LTDA', 'R$ 8.400,00']], total: 'R$ 199.082,44' },
    { titulo: 'A receber nos próximos 7 dias', periodo: 'próximos 7 dias (09/11 a 15/11/2026)', colunas: ['cliente/fornecedor/beneficiário', 'soma dos valores'], linhas: [['SUPERMERCADOS BOM PREÇO LTDA', 'R$ 112.450,00'], ['PANIFICADORA PÃO DOURADO', 'R$ 46.300,00'], ['ATACADÃO DO AGRESTE', 'R$ 22.180,00']], total: 'R$ 180.930,00' }];
  window.RPC.rel_enviar_agora = () => 2;
}

// Central de Integrações (SQL 139) — situações FICTÍCIAS
{
  const H = (h) => new Date(Date.now() - h * 36e5).toISOString();
  const I = (codigo, nome, area, descricao, link, situacao, ultima, dias_uteis, qtd_30d, max_dias, max_padrao, extra = {}) => ({ codigo, nome, area, descricao, link, ativo: situacao !== 'desligada', situacao, ultima, dias_uteis, qtd_30d, max_dias, max_padrao, falhas_7d: 0, ...extra });
  window.RPC.integ_painel = () => [
    I('extratos', 'Extratos bancários', 'Financeiro', 'OFX, CNAB 240 e extrato do ERP importados na Conciliação Bancária, por conta.', '#/conciliacao', 'atrasada', H(5), 0, 41, 2, 2,
      { atrasadas: 1, pendentes: 23, detalhe: '1 conta(s) com o extrato atrasado; 23 lançamento(s) do extrato a conciliar', proximo_passo: 'Importe o extrato de 1 conta(s) atrasada(s) na Conciliação Bancária.' }),
    I('vexpenses', 'VExpenses', 'Financeiro', 'Extrato de despesas dos cartões (VExpenses) importado na Conciliação.', '#/conciliacao', 'ok', H(98), 4, 5, 7, 7, { proximo_passo: 'Em dia.' }),
    I('nfe_saida', 'NF-e de saída', 'Fiscal', 'XML das notas emitidas pela empresa, importados em Notas Fiscais.', '#/notas', 'ok', H(16), 1, 22, 1, 1, { detalhe: 'última emissão importada: 06/11/2026', proximo_passo: 'Em dia.' }),
    I('nfe_entrada', 'NF-e de entrada', 'Fiscal', 'XML das notas dos fornecedores, importados em Notas Fiscais.', '#/notas', 'atrasada', H(150), 5, 9, 3, 3,
      { proximo_passo: 'Importe os XML das notas de fornecedores recebidas. Última: há 5 dia(s) útil(eis); esperado a cada 3.' }),
    I('iniflex', 'Iniflex — produção', 'Produção', 'Apontamentos de produção importados do Iniflex.', '#/producao/importar', 'ok', H(20), 1, 19, 1, 1, { proximo_passo: 'Em dia.' }),
    I('efrete', 'e-frete (CIOT)', 'Logística', 'Chamadas ao e-frete para declarar e encerrar o CIOT dos fretes.', '#/logistica/fretes', 'falha', H(30), 1, 14, 0, 0,
      { falhas_7d: 1, ultimo_erro: 'Excecao: certificado digital vencido em 05/11/2026', proximo_passo: 'Abra o frete e repita a chamada; se persistir, confira o certificado e as credenciais do e-frete.' }),
    I('cnab_remessa', 'Remessa de pagamentos (CNAB)', 'Financeiro', 'Arquivos de pagamento gerados na Autorização de Pagamentos para o banco.', '#/autorizacao', 'ok', H(26), 1, 8, 0, 0, { proximo_passo: 'Em dia.' }),
    I('email', 'E-mail', 'Comunicação', 'Envio dos e-mails da plataforma pelo Resend.', '#/config/email', 'ok', H(1), 0, 312, 0, 0, { proximo_passo: 'Em dia.' }),
    I('whatsapp', 'WhatsApp', 'Comunicação', 'Envio das mensagens pela API oficial do WhatsApp.', '#/config/whatsapp', 'sem_uso', null, null, 0, 0, 0, { proximo_passo: 'Ainda não usado.' }),
    I('rotinas', 'Rotinas automáticas', 'Plataforma', 'Agendamentos do banco (avisos, cobranças, relatórios, recorrentes, limpezas).', '#/integracoes', 'ok', H(0.1), 0, 9840, 0, 0, { proximo_passo: 'Em dia.' })];
  DB.integ_geral = [{ empresa_id: E, avisar: true, papeis: ['admin', 'financeiro'] }];
  DB.integ_config = [];
}

// NF-e da SEFAZ (SQL 140) — notas e fornecedores FICTÍCIOS
{
  const D = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  const ch = (i) => `26261112345678000190550010000${String(4810 + i).padStart(5, '0')}1000${String(4810 + i).padStart(5, '0')}`.slice(0, 44);
  const X = '<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe"><NFe><infNFe Id="NFe"><ide><nNF>4811</nNF></ide></infNFe></NFe></nfeProc>';
  const d = (i, nome, doc, dias, valor, situacao, man, extra = {}) => ({ id: 'dfe-' + i, empresa_id: E, chave: ch(i), nsu: 1200 + i, emitente_doc: doc, emitente_nome: nome, emissao: D(dias), valor,
    situacao_nfe: 'autorizada', situacao, manifestacao: man, manifestado_em: man ? new Date().toISOString() : null, manifestacao_erro: null, nota_id: situacao === 'importada' ? 'nf-x' : null,
    recebido_em: new Date().toISOString(), xml: situacao === 'xml_disponivel' ? X : null, ...extra });
  DB.dfe_documentos = [
    d(1, 'RESINAS DO BRASIL S.A.', '12.345.678/0001-90', 1, 87570, 'xml_disponivel', 'ciencia'),
    d(2, 'COLOR MASTER TINTAS LTDA', '23.456.789/0001-01', 2, 8400, 'xml_disponivel', 'ciencia'),
    d(3, 'EMBALAGENS NORDESTE LTDA', '34.567.890/0001-12', 0, 15320.5, 'resumo', null),
    d(4, 'QUIMICA AGRESTE EIRELI', '45.678.901/0001-23', 3, 4210, 'xml_disponivel', 'ciencia'),
    d(5, 'ADESIVOS PRIME S.A.', '56.789.012/0001-34', 6, 22980, 'importada', 'confirmacao'),
    d(6, 'FILMES TÉCNICOS LTDA', '67.890.123/0001-45', 9, 51200, 'importada', 'ciencia'),
    d(7, 'TRANSPORTES RÁPIDO SUL', '78.901.234/0001-56', 12, 1830, 'ignorada', null),
    d(8, 'FORNECEDOR DESCONHECIDO LTDA', '89.012.345/0001-67', 4, 3990, 'resumo', 'desconhecimento'),
    d(9, 'PAPELÃO DO CABO LTDA', '90.123.456/0001-78', 5, 6740, 'resumo', null, { situacao_nfe: 'cancelada' })];
  DB.dfe_config = [{ empresa_id: E, ativo: true, ambiente: 'producao', ciencia_automatica: true, avisar: true, papeis: ['admin', 'financeiro', 'compras'], ultimo_nsu: 1209, max_nsu: 1209,
    proxima_consulta: new Date(Date.now() + 42 * 6e4).toISOString(), ultima_consulta: new Date(Date.now() - 18 * 6e4).toISOString(), ultimo_cstat: '137', ultimo_motivo: 'Nenhum documento localizado', ultimo_erro: null,
    validade_certificado: '2027-06-30T00:00:00Z' }];
  window.RPC.dfe_resumo = () => { const L = DB.dfe_documentos, c = (s) => L.filter(x => x.situacao === s).length;
    return { resumo: c('resumo'), xml: c('xml_disponivel'), importadas: c('importada'), ignoradas: c('ignorada'),
      valor_pendente: L.filter(x => ['resumo', 'xml_disponivel'].includes(x.situacao) && x.situacao_nfe === 'autorizada').reduce((a, x) => a + x.valor, 0) }; };
  window.RPC.dfe_ignorar = () => null;
  window.FN = window.FN || {};
  window.FN.consultar = () => ({ empresas: [{ novas: 2, xml: 1, ciencias: 1 }] });
  window.FN.manifestar = () => ({ ok: true, cStat: '135' });
}

// Apuração etapa 2 (SQL 141) — parâmetros FICTÍCIOS (percentuais de exemplo, não os da empresa)
DB.fisc_param = [{ id: 'fp-1', empresa_id: E, vigencia_inicio: '2026-01-01', prodepe_ativo: true, prodepe_credito_pct: 75, prodepe_base: 'saldo_proporcional', prodepe_cfops: ['5101', '6101'], prodepe_ncm: ['3923'],
  feef_pct: 10, feef_base: 'beneficio', ad_diper_pct: 2, fecep_pct: 2, fecep_ncm: ['3926'], fecep_cfops: [], pis_pct: 1.65, cofins_pct: 7.6, pc_cfops_credito: ['5101', '5102', '6101', '6102'],
  pc_incluir_frete: true, pc_incluir_ipi: false, pc_excluir_icms: true, fonte: 'Exemplo fictício para o manual', observacao: null }];
DB.fisc_apuracoes = [];

// Fechamento contábil (SQL 142) — valores e contas FICTÍCIOS
{
  const CF = [['ct-fc1', '3.1.2.01.0011', 'PROVISÃO DE 13º SALÁRIO (DESPESA)', 'D', 3121], ['ct-fc2', '2.1.3.02.0001', '13º SALÁRIO A PAGAR', 'C', 2131], ['ct-fc3', '3.1.2.01.0012', 'PROVISÃO DE FÉRIAS (DESPESA)', 'D', 3122],
    ['ct-fc4', '2.1.3.02.0002', 'FÉRIAS A PAGAR', 'C', 2132], ['ct-fc5', '3.1.2.01.0013', 'ENCARGOS SOBRE PROVISÕES', 'D', 3123], ['ct-fc6', '2.1.3.02.0003', 'ENCARGOS SOBRE PROVISÕES A PAGAR', 'C', 2133],
    ['ct-fc7', '4.1.3.01.0001', 'ICMS SOBRE VENDAS', 'D', 4131], ['ct-fc8', '2.1.4.01.0001', 'ICMS A RECOLHER', 'C', 2141], ['ct-fc9', '4.1.3.01.0003', 'PIS E COFINS SOBRE VENDAS', 'D', 4133], ['ct-fc10', '2.1.4.01.0003', 'PIS E COFINS A RECOLHER', 'C', 2143],
    ['ct-fc11', '3.1.3.05.0001', 'HONORÁRIOS CONTÁBEIS', 'D', 3135], ['ct-fc12', '2.1.1.01.0009', 'HONORÁRIOS A PAGAR', 'C', 2119]];
  DB.contab_contas = (DB.contab_contas || []).concat(CF.map(([id, c, d, nat, cod]) => ({ id, empresa_id: E, classificacao: c, descricao: d, tipo: 'A', natureza: nat, nivel: 5, codigo: cod })));
  const sg = (id, codigo, nome, tipo, valor, base, d, c, extra = {}) => ({ regra_id: id, codigo, nome, tipo, valor, base, aviso: null, conta_debito_id: d, conta_credito_id: c, historico: nome, gerado: false, lancamento_id: null, valor_gerado: null, ...extra });
  window.RPC.contab_fech_resumo = () => ({ situacao: 'aberto', fechado_em: null, exportado_em: null, lancamentos: 412, por_origem: { financeiro: 386, depreciacao: 18, folha: 3, apuracao: 2, manual: 3 },
    depreciacao: true, apuracao_fechada: true, balancete_importado: false, sem_partidas_fechando: 0 });
  window.RPC.contab_fech_sugestoes = () => [
    sg('rg1', 'decimo', 'Provisão de 13º salário', 'decimo', 21430.52, '8,3333% de 257.168,40 em salários (94 pessoa(s))', 'ct-fc1', 'ct-fc2', { gerado: true, valor_gerado: 21430.52 }),
    sg('rg2', 'ferias', 'Provisão de férias + 1/3', 'ferias', 28574.06, '11,1111% de 257.168,40 em salários (94 pessoa(s))', 'ct-fc3', 'ct-fc4', { gerado: true, valor_gerado: 28574.06 }),
    sg('rg3', 'encargos', 'Encargos sobre as provisões (INSS e FGTS)', 'encargos', 14001.15, '28% sobre as provisões de 50.004,58', 'ct-fc5', 'ct-fc6', { gerado: true, valor_gerado: 13500 }),
    sg('rg4', 'icms', 'ICMS a recolher (apuração fechada)', 'icms', 37086.40, 'apuração fechada em 05/11/2026', 'ct-fc7', 'ct-fc8'),
    sg('rg5', 'ipi', 'IPI a recolher (apuração fechada)', 'ipi', 0, 'apuração fechada em 05/11/2026', 'ct-fc7', 'ct-fc8'),
    sg('rg6', 'pis_cofins', 'PIS e COFINS a recolher (apuração fechada)', 'pis_cofins', 83365.05, 'apuração fechada em 05/11/2026', 'ct-fc9', 'ct-fc10'),
    sg('rg7', 'feef_fecep', 'FEEF, AD/DIPER e FECEP (apuração fechada)', 'feef_fecep', 13351.10, 'apuração fechada em 05/11/2026', null, null, { aviso: 'Escolha as contas de débito e crédito' }),
    sg('rg8', 'fixo_hon', 'Honorários contábeis do mês', 'fixo', 6800, 'valor fixo do mês', 'ct-fc11', 'ct-fc12')];
  window.RPC.contab_fech_conferencia = () => ({ fonte: 'plataforma', tolerancia: 1, contas: [
    { conta_id: 'b1', nome: 'BANCO ALFA C/C', fluxo: 184320.55, contabil: 184320.55, classificacao: '1.1.1.02.0001', conta_contabil: 'BANCO ALFA', mapeada: true, diferenca: 0, ok: true },
    { conta_id: 'b2', nome: 'BANCO BETA C/C', fluxo: 52110.08, contabil: 51890.08, classificacao: '1.1.1.02.0002', conta_contabil: 'BANCO BETA', mapeada: true, diferenca: -220, ok: false },
    { conta_id: 'b3', nome: 'CAIXA GERAL', fluxo: 1250, contabil: 1250, classificacao: '1.1.1.01.0001', conta_contabil: 'CAIXA', mapeada: true, diferenca: 0, ok: true },
    { conta_id: 'b4', nome: 'SUBCONTA FOLHA', fluxo: 3400, contabil: 0, classificacao: null, conta_contabil: null, mapeada: false, diferenca: -3400, ok: false }] });
  DB.contab_fech_regras = [['rg1', 'decimo', 'Provisão de 13º salário', 'decimo', 8.3333, null, 'ct-fc1', 'ct-fc2'], ['rg2', 'ferias', 'Provisão de férias + 1/3', 'ferias', 11.1111, null, 'ct-fc3', 'ct-fc4'],
    ['rg3', 'encargos', 'Encargos sobre as provisões (INSS e FGTS)', 'encargos', 28, null, 'ct-fc5', 'ct-fc6'], ['rg4', 'icms', 'ICMS a recolher (apuração fechada)', 'icms', null, null, 'ct-fc7', 'ct-fc8'],
    ['rg8', 'fixo_hon', 'Honorários contábeis do mês', 'fixo', null, 6800, 'ct-fc11', 'ct-fc12']]
    .map(([id, codigo, nome, tipo, percentual, valor_fixo, d, c], i) => ({ id, empresa_id: E, codigo, nome, tipo, ativo: true, percentual, valor_fixo, conta_debito_id: d, conta_credito_id: c, historico: nome, ordem: (i + 1) * 10 }));
  DB.contab_fech_config = [{ empresa_id: E, vinculos: ['clt', 'aprendiz'], tolerancia: 1, dom_separador: ';', dom_data: 'dd/mm/aaaa', dom_decimal: ',', dom_conta: 'codigo', dom_campos: ['data', 'debito', 'credito', 'valor', 'historico_codigo', 'complemento'], dom_historico_codigo: '1', dom_cabecalho: false, dom_origens: ['financeiro', 'folha', 'apuracao', 'depreciacao', 'manual'] }];
}

// Centros de custo em níveis e rateio (SQL 143) — estrutura e valores FICTÍCIOS
{
  const C = DB.centros_custo, by = (n) => C.find(c => c.nome === n);
  const novo = (nome, pai, codigo, tipo) => { const c = { id: id('cc'), empresa_id: E, nome, ativo: true, pai_id: pai ? by(pai).id : null, codigo, tipo, nivel: pai ? (by(pai).nivel || 1) + 1 : 1 }; C.push(c); return c; };
  novo('INDÚSTRIA', null, '1', null); novo('ADMINISTRAÇÃO E VENDAS', null, '2', null);
  Object.assign(by('EXTRUSÃO'), { pai_id: by('INDÚSTRIA').id, codigo: '1.1', tipo: 'produtivo', nivel: 2 });
  Object.assign(by('CORTE E SOLDA'), { pai_id: by('INDÚSTRIA').id, codigo: '1.2', tipo: 'produtivo', nivel: 2 });
  novo('IMPRESSÃO', 'INDÚSTRIA', '1.3', 'produtivo'); novo('MANUTENÇÃO', 'INDÚSTRIA', '1.4', 'apoio');
  Object.assign(by('ADMINISTRATIVO'), { pai_id: by('ADMINISTRAÇÃO E VENDAS').id, codigo: '2.1', tipo: 'administrativo', nivel: 2 });
  Object.assign(by('COMERCIAL'), { pai_id: by('ADMINISTRAÇÃO E VENDAS').id, codigo: '2.2', tipo: 'comercial', nivel: 2 });
  novo('FINANCEIRO', 'ADMINISTRATIVO', '2.1.1', 'administrativo'); novo('TI', 'ADMINISTRATIVO', '2.1.2', 'apoio');
  DB.cc_config = [{ empresa_id: E, niveis: 3, nomes_niveis: ['Área', 'Departamento', 'Centro de custo'], so_ultimo_nivel: false, base_valores: 'pago' }];
  const L = (n, rec, des, rr = 0, re = 0) => ({ cc_id: by(n).id, receitas: rec, despesas: des, rateio_recebido: rr, rateio_enviado: re });
  window.RPC.cc_resultado = () => ({ base: 'pago', meses_aplicados: [{ mes: '2026-10-01', situacao: 'aplicado' }], linhas: [
    L('EXTRUSÃO', 612400, 318250.4, 64210.5), L('CORTE E SOLDA', 254300, 121480.9, 31560.2), L('IMPRESSÃO', 198700, 96310.15, 28940.3), L('MANUTENÇÃO', 0, 42800, 0, 42800),
    L('ADMINISTRATIVO', 0, 18450, 0, 18450), L('FINANCEIRO', 0, 27630.8, 0, 27630.8), L('TI', 0, 14320, 0, 14320), L('COMERCIAL', 0, 58900.6, 0, 21510.2),
    { cc_id: null, receitas: 3200, despesas: 4870.25, rateio_recebido: 0, rateio_enviado: 0 }] });
  const D = (n, peso, valor) => ({ cc_id: by(n).id, peso, valor });
  window.RPC.cc_rateio_calcular = () => [
    { regra_id: 'rr1', nome: 'Administração para as áreas', criterio: 'pessoas', base_nome: null, origem_cc_id: by('ADMINISTRATIVO').id, direto: 60400.8, recebido: 0, total: 60400.8, aviso: null, soma_pesos: 86,
      destinos: [D('EXTRUSÃO', 38, 26688.96), D('CORTE E SOLDA', 21, 14748.99), D('IMPRESSÃO', 18, 12642.03), D('MANUTENÇÃO', 9, 6320.82)] },
    { regra_id: 'rr2', nome: 'Manutenção para a produção', criterio: 'base', base_nome: 'horas-máquina', origem_cc_id: by('MANUTENÇÃO').id, direto: 42800, recebido: 6320.82, total: 49120.82, aviso: null, soma_pesos: 1240,
      destinos: [D('EXTRUSÃO', 640, 25352.68), D('CORTE E SOLDA', 330, 13072.64), D('IMPRESSÃO', 270, 10695.50)] },
    { regra_id: 'rr3', nome: 'Comercial por faturamento', criterio: 'percentual', base_nome: null, origem_cc_id: by('COMERCIAL').id, direto: 58900.6, recebido: 0, total: 58900.6, aviso: 'Os percentuais somam 95,00%, não 100%', soma_pesos: 95,
      destinos: [D('EXTRUSÃO', 55, 0), D('CORTE E SOLDA', 25, 0), D('IMPRESSÃO', 15, 0)] }];
  DB.cc_rateio_meses = [{ empresa_id: E, mes: (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 8) + '01'; })(), situacao: 'aplicado', aplicado_em: new Date().toISOString() }];
  DB.cc_rateio_regras = [
    { id: 'rr1', empresa_id: E, nome: 'Administração para as áreas', ativo: true, ordem: 10, origem_cc_id: by('ADMINISTRATIVO').id, planos: [], criterio: 'pessoas', base_nome: null },
    { id: 'rr2', empresa_id: E, nome: 'Manutenção para a produção', ativo: true, ordem: 20, origem_cc_id: by('MANUTENÇÃO').id, planos: [], criterio: 'base', base_nome: 'horas-máquina' },
    { id: 'rr3', empresa_id: E, nome: 'Comercial por faturamento', ativo: true, ordem: 30, origem_cc_id: by('COMERCIAL').id, planos: [], criterio: 'percentual', base_nome: null }];
  DB.cc_rateio_destinos = [['rr1', 'EXTRUSÃO'], ['rr1', 'CORTE E SOLDA'], ['rr1', 'IMPRESSÃO'], ['rr1', 'MANUTENÇÃO'], ['rr2', 'EXTRUSÃO', null, 640], ['rr2', 'CORTE E SOLDA', null, 330], ['rr2', 'IMPRESSÃO', null, 270],
    ['rr3', 'EXTRUSÃO', 55], ['rr3', 'CORTE E SOLDA', 25], ['rr3', 'IMPRESSÃO', 15]].map(([r, n, p = null, b = null]) => ({ regra_id: r, cc_id: by(n).id, percentual: p, base: b }));
}

// Folha completa (SQL 144) — pessoas e valores FICTÍCIOS
{
  const R = DB.rh_colaboradores, by = (m) => R.find(c => c.matricula === m);
  const comp = new Date().toISOString().slice(0, 7) + '-01';
  DB.rh_horas_extras = [['0012', 12, 4], ['0015', 8, 0], ['0030', 6, 2]].map(([m, h1, h2]) => { const c = by(m), hora = c.salario / 220; return { id: id('he'), empresa_id: E, colaborador_id: c.id, competencia: comp, horas_1: h1, horas_2: h2, valor: Math.round((hora * h1 * 1.5 + hora * h2 * 2) * 100) / 100 }; });
  const fid = id('rf'); DB.rh_folhas.push({ id: fid, empresa_id: E, competencia: comp, tipo: 'mensal', status: 'prevista', real_importado_em: null, real_totais: null });
  R.forEach(c => DB.rh_folha_itens.push({ id: id('ri'), empresa_id: E, folha_id: fid, colaborador_id: c.id, salario: c.salario, proventos: 0, descontos: 0, adiantamento: Math.round(c.salario * 0.4 * 100) / 100, liquido: Math.round(c.salario * 0.52 * 100) / 100, real: null }));
  { const m = comp.slice(0, 7), [a, mm] = m.split('-').map(Number), prox = `${mm === 12 ? a + 1 : a}-${String(mm === 12 ? 1 : mm + 1).padStart(2, '0')}`;
    [['adiantamento', 'Adiantamento salarial', `${m}-13`, 5440], ['saldo', 'Saldo da folha', `${prox}-05`, 7072], ['inss', 'INSS (guia)', `${prox}-18`, 1428], ['fgts', 'FGTS (guia)', `${prox}-18`, 1088]]
      .forEach(([evento, descricao, vencimento, valor]) => DB.rh_folha_eventos.push({ id: id('rv'), empresa_id: E, folha_id: fid, evento, descricao, vencimento, valor, plano_id: null, conta_id: null, lancamento_id: null })); }
  DB.rh_ferias = [
    { id: 'fe1', empresa_id: E, colaborador_id: by('0021').id, aquisitivo_ini: '2024-01-17', gozo_ini: '2026-12-07', dias: 20, abono_dias: 10, adiantar_13: false, salario: 4200, valores: {}, total: 7466.67, pagamento: '2026-12-05', situacao: 'programada', lancamento_id: 'x' },
    { id: 'fe2', empresa_id: E, colaborador_id: by('0012').id, aquisitivo_ini: '2024-03-01', gozo_ini: '2025-07-01', dias: 30, abono_dias: 0, adiantar_13: true, salario: 2300, valores: {}, total: 4216.67, pagamento: '2025-06-29', situacao: 'paga' },
    { id: 'fe3', empresa_id: E, colaborador_id: by('0012').id, aquisitivo_ini: '2025-03-01', gozo_ini: '2027-01-11', dias: 30, abono_dias: 0, adiantar_13: false, salario: 2350, valores: {}, total: 3133.33, pagamento: '2027-01-09', situacao: 'programada', lancamento_id: 'x' }];
  DB.rh_rescisoes = [{ id: 'rs1', empresa_id: E, colaborador_id: by('0027').id, data_desligamento: '2026-11-14', motivo: 'sem_justa_causa', aviso: 'indenizado', salario: 3100, saldo_fgts: 5420, ferias_vencidas_dias: 0,
    verbas: [], total: 9817.22, multa_fgts: 2364.4, pagamento: '2026-11-24', situacao: 'simulada' }];
  window.RPC.rh_ferias_lancar = () => 'x'; window.RPC.rh_rescisao_lancar = () => ({}); window.RPC.rh_rescisao_cancelar = () => null; window.RPC.rh_folha_real = () => ({});
}

// Portal do colaborador e SST (SQL 145) — pessoas, documentos e datas FICTÍCIOS
{
  const R = DB.rh_colaboradores, by = (m) => R.find(c => c.matricula === m), comp = new Date().toISOString().slice(0, 8) + '01';
  const ant = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 8) + '01'; })();
  const D = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  DB.rh_documentos = R.map((c, i) => ({ id: 'doc' + i, empresa_id: E, colaborador_id: c.id, tipo: 'holerite', competencia: comp, titulo: 'Holerite Nov/2026', path: `${E}/${c.id}/h.pdf`, publicado: true,
    visto_em: i < 3 ? new Date(Date.now() - (i + 1) * 864e5).toISOString() : null, enviado_em: new Date(Date.now() - 4 * 864e5).toISOString() }))
    .concat([{ id: 'docx', empresa_id: E, colaborador_id: by('0021').id, tipo: 'aviso_ferias', competencia: comp, titulo: 'Aviso de férias', path: `${E}/x/a.pdf`, publicado: true, visto_em: null, enviado_em: new Date().toISOString() }]);
  DB.rh_sst_tipos = [['st1', 'ASO periódico', 'aso', 12, 30, true, [], []], ['st2', 'NR-12 Segurança em máquinas', 'nr', 24, 45, false, [], ['Extrusão', 'Corte']], ['st3', 'NR-11 Empilhadeira', 'nr', 12, 30, false, ['EMPILHADEIRA'], []],
    ['st4', 'Brigada de incêndio', 'treinamento', 12, 30, false, [], []]].map(([id, nome, categoria, validade_meses, antecedencia_dias, todos, cargos, setores]) => ({ id, empresa_id: E, nome, categoria, validade_meses, antecedencia_dias, todos, cargos, setores, ativo: true }));
  const S = (m, tipo, tid, cat, realizado, vence, situacao, dias, obrig = true) => { const c = by(m); return { colaborador_id: c.id, nome: c.nome, cargo: c.cargo, setor: c.setor, tipo_id: tid, tipo, categoria: cat, realizado_em: realizado, vence_em: vence, situacao, dias, obrigatorio: obrig }; };
  const Q = [S('0012', 'ASO periódico', 'st1', 'aso', D(-352), D(13), 'a_vencer', 13), S('0012', 'NR-12 Segurança em máquinas', 'st2', 'nr', D(-700), D(30), 'a_vencer', 30),
    S('0015', 'ASO periódico', 'st1', 'aso', D(-380), D(-15), 'vencido', -15), S('0015', 'NR-12 Segurança em máquinas', 'st2', 'nr', null, null, 'pendente', null),
    S('0021', 'ASO periódico', 'st1', 'aso', D(-120), D(245), 'em_dia', 245), S('0027', 'ASO periódico', 'st1', 'aso', D(-200), D(165), 'em_dia', 165),
    S('0030', 'ASO periódico', 'st1', 'aso', D(-90), D(275), 'em_dia', 275), S('0030', 'NR-12 Segurança em máquinas', 'st2', 'nr', D(-60), D(670), 'em_dia', 670),
    S('0021', 'Brigada de incêndio', 'st4', 'treinamento', D(-30), D(335), 'em_dia', 335, false)];
  window.RPC.rh_sst_situacao = () => Q;
  DB.rh_sst_registros = Q.filter(x => x.realizado_em).map((x, i) => ({ id: 'sr' + i, empresa_id: E, colaborador_id: x.colaborador_id, tipo_id: x.tipo_id, realizado_em: x.realizado_em, vence_em: x.vence_em, resultado: x.categoria === 'aso' ? 'apto' : 'concluido', carga_horaria: x.categoria === 'aso' ? null : 8 }));
  DB.rh_portal_config = [{ empresa_id: E, ativo: true, mostrar_ferias: true, mostrar_sst: true, mensagem: 'Holerites disponíveis até o 5º dia útil. Dúvidas: RH, ramal 210.', sst_avisar: true, sst_avisar_colaborador: true }];
  window.RPC.rh_usuarios_portal = () => [{ user_id: 'up1', email: 'ana.ferreira@exemplo.com.br', colaborador_id: by('0012').id }, { user_id: 'up2', email: 'bruno.lima@exemplo.com.br', colaborador_id: by('0015').id }, { user_id: 'up3', email: 'elaine.moura@exemplo.com.br', colaborador_id: null }];
  const ana = by('0012');
  window.RPC.portal_meus_dados = () => ({ ligado: true, ativo: true, mensagem: 'Holerites disponíveis até o 5º dia útil. Dúvidas: RH, ramal 210.',
    colaborador: { id: ana.id, nome: ana.nome, cargo: ana.cargo, setor: ana.setor, matricula: ana.matricula, admissao: ana.admissao, vinculo: 'clt' },
    documentos: [{ id: 'pd1', tipo: 'holerite', competencia: ant, titulo: 'Holerite Out/2026', path: 'x', visto_em: null, enviado_em: new Date().toISOString() },
      { id: 'pd2', tipo: 'holerite', competencia: '2026-09-01', titulo: 'Holerite Set/2026', path: 'x', visto_em: '2026-10-06T10:00:00Z', enviado_em: '2026-10-05T10:00:00Z' },
      { id: 'pd3', tipo: 'informe_rendimentos', competencia: '2025-12-01', titulo: 'Informe de rendimentos 2025', path: 'x', visto_em: '2026-02-27T10:00:00Z', enviado_em: '2026-02-26T10:00:00Z' },
      { id: 'pd4', tipo: 'aviso_ferias', competencia: '2025-06-01', titulo: 'Aviso e recibo de férias', path: 'x', visto_em: '2025-06-02T10:00:00Z', enviado_em: '2025-06-01T10:00:00Z' }],
    ferias: DB.rh_ferias.filter(f => f.colaborador_id === ana.id).map(f => ({ aquisitivo_ini: f.aquisitivo_ini, gozo_ini: f.gozo_ini, dias: f.dias, abono_dias: f.abono_dias, situacao: f.situacao, pagamento: f.pagamento })),
    sst: Q.filter(x => x.colaborador_id === ana.id) });
}

// Horas × folha (SQL 146) — horas FICTÍCIAS
{
  let R = DB.rh_colaboradores; const by = (m) => R.find(c => c.matricula === m);
  const P = (m, setor_prod, contrato, extras, apont, ferias = 0, ligado = true) => { const c = by(m); return { colaborador_id: c.id, nome: c.nome, cargo: c.cargo, setor: c.setor, salario: c.salario, situacao: 'ativo', setor_prod,
    dias_ativos: 31, dias_ferias: ferias, horas_contrato: contrato, horas_extras: extras, horas_apontadas: apont, ligado }; };
  const extra = [['0101', 'CARLOS ALVES', 'OPERADOR DE EXTRUSORA', 'Extrusão', 2400], ['0102', 'RITA GOMES', 'OPERADORA DE EXTRUSORA', 'Extrusão', 2350], ['0103', 'PAULO NUNES', 'AUXILIAR DE PRODUÇÃO', 'Corte e solda', 1900],
    ['0104', 'JÚLIA PRADO', 'IMPRESSORA', 'Impressão', 2600]].map(([matricula, nome, cargo, setor, salario]) => ({ id: id('rh'), empresa_id: E, matricula, nome, cpf: null, cargo, setor, vinculo: 'clt', situacao: 'ativo', admissao: '2024-02-01', salario }));
  R = R.concat(extra);   // só para esta figura: não entram no cadastro do mock
  window.RPC.hf_horas = () => ({ mes: '2026-10-01', horas_mes: 220, meta_pct: 85, pessoas: [
    P('0012', 'Extrusão', 220, 12, 201.5), P('0101', 'Extrusão', 220, 8, 214), P('0102', 'Extrusão', 113.5, 0, 98, 15),
    P('0015', 'Corte e solda', 220, 0, 152.5), P('0030', 'Corte e solda', 220, 6, 171), P('0103', 'Corte e solda', 220, 0, 0, 0, false),
    P('0104', 'Impressão', 220, 4, 190.5)], operadores_sem_ligacao: [{ operador_id: 'ox', nome: 'TURNO NOITE (genérico)', matricula: null, horas: 46.5 }] });
  window.RPC.hf_operadores = () => [{ id: 'po1', nome: 'ANA PAULA FERREIRA', matricula: '12', ativo: true, colaborador_id: by('0012').id }, { id: 'po2', nome: 'ELAINE MOURA', matricula: '30', ativo: true, colaborador_id: by('0030').id },
    { id: 'po3', nome: 'BRUNO COSTA', matricula: '15', ativo: true, colaborador_id: by('0015').id }, { id: 'po4', nome: 'TURNO NOITE (genérico)', matricula: null, ativo: true, colaborador_id: null }];
  DB.hf_config = [{ empresa_id: E, horas_mes: 220, limite_apontamento_h: 12, descontar_ferias: true, setores_rh: ['Extrusão', 'Corte e solda', 'Impressão'], meta_pct: 85 }];
}

// Qualidade do cadastro (SQL 147) — cadastros repetidos FICTÍCIOS
{
  const novo = (tipo, nome, documento, extra = {}) => DB.favorecidos.push({ id: id('fv'), empresa_id: E, tipo, nome, documento, ativo: true, tipo_pessoa: 'PJ', ...extra });
  novo('FORNECEDORES', 'RESINAS BRASIL SA', '33.000.167/0001-01', { email: 'vendas@resinasbr.com.br', telefone: '1133334444' });
  novo('FORNECEDORES', 'EMBALAGENS PRIMAVERA', null, { municipio: 'CARUARU', uf: 'PE' });
  novo('CLIENTES', 'MERCADINHO SÃO JOSÉ', '11.111.111/1111-11');
  novo('FORNECEDORES', 'GRÁFICA ANTIGA LTDA', '04252011000110', { receita_situacao: 'BAIXADA', receita_consultada_em: '2026-11-03T10:00:00Z' });
  DB.favorecidos.filter(f => ['RESINAS DO BRASIL S.A.', 'ENERGIA REGIONAL S.A.', 'SUPERMERCADOS BOA COMPRA LTDA'].includes(f.nome)).forEach(f => Object.assign(f, { receita_situacao: 'ATIVA', receita_consultada_em: '2026-11-05T10:00:00Z',
    logradouro: 'AV. INDUSTRIAL', cep: '50000-000', email: 'contato@exemplo.com.br', telefone: '8132221000', pix: f.documento }));
  DB.qc_config = [{ empresa_id: E, similaridade: 0.85, pesos_fav: {}, pesos_prod: {}, meta: 80 }]; DB.qc_ignorados = [];
}

// Perfis por tela e login (SQL 148) — perfis FICTÍCIOS
DB.acesso_perfis = [{ id: 'ap1', empresa_id: E, nome: 'Contas a pagar', descricao: 'Lançamentos, autorização e decisão de pagamentos', telas: ['hoje', 'lancamentos', 'autorizacao', 'decisoes', 'paraquedas', 'conciliacao'] },
  { id: 'ap2', empresa_id: E, nome: 'Contador externo', descricao: 'Só as demonstrações e o fechamento contábil', telas: ['contab/balancete', 'contab/balanco', 'contab/dre', 'contab/dfc', 'contab/fechamento', 'fiscal/apuracao'] }];
window.RPC.membros_perfis = () => [{ user_id: 'u2', perfil_id: 'ap1' }, { user_id: 'u5', perfil_id: 'ap2' }];
DB.plataforma_login = [{ id: 1, senha: true, google: true, microsoft: true, aviso: 'Use o seu e-mail da empresa.' }];

// Contratos automáticos (SQL 149) — índices FICTÍCIOS
DB.contrato_config = [{ empresa_id: E, propor_reajuste: true, dias_antes_reajuste: 30, gerar_parcelas: true, meses_parcelas: 12, avisar: true, dias_aviso_vencimento: 30, papeis: ['admin', 'financeiro'] }];
DB.indices_economicos = ['IPCA', 'IGP-M', 'INPC'].map((k, i) => ({ indice: k, mes: '2026-' + ['10', '10', '09'][i] + '-01', pct: 0.4 }));

// Ajuda na tela (SQL 150) — vídeo FICTÍCIO (só o título aparece na figura)
DB.ajuda_videos = [{ id: 'av1', empresa_id: E, rota: 'fiscal/apuracao', titulo: 'Fechar a apuração do mês (2 min)', url: 'https://youtu.be/aaaaaaaaaaa', ordem: 10 }];
window.RPC.ajuda_tour_pendente = () => false; window.RPC.ajuda_tour_visto = () => null;

// Recuperadora (SQL 151) — reciclagem FICTÍCIA: catadores, cooperativa e sucateiro inventados, pesos e preços de exemplo
{
  const fv = (nome, doc, rec_tipo, ci, pix) => { const f = { id: id('fv'), empresa_id: E, tipo: 'FORNECEDORES', nome, documento: doc, ativo: true, tipo_pessoa: doc.length === 11 ? 'F' : 'J', municipio: 'CARUARU', uf: 'PE', rec_tipo, rec_coletor_incentivado: ci, pix }; DB.favorecidos.push(f); return f; };
  const F1 = fv('JOSÉ AMARO DA SILVA', '52998224725', 'catador_pf', true, '52998224725'), F2 = fv('COOPERATIVA RECICLA AGRESTE', '45678912000150', 'cooperativa', true, 'recicla@exemplo.com.br'),
    F3 = fv('APARAS NORDESTE COMÉRCIO LTDA', '34567891000162', 'sucateiro_pj', false, '34567891000162'), F4 = fv('MARIA DAS DORES SOUZA', '11144477735', 'catador_pf', true, '81988887777');
  const pc = DB.plano_contas.find(p => p.codigo === '2.01.01');
  DB.rec_config = [{ empresa_id: E, modo: 'ambos', aparas_auto: true, apara_material_padrao_id: 'rm5', apara_custo_kg: 0, tolerancia_kg: 2, desconto_max_pct: 25, exigir_foto: false, plano_compra_id: pc?.id, plano_adiantamento_id: pc?.id,
    prazo_pagamento_dias: 2, abater_adiantamento: true, integrar_estoque: false, est_local_id: null, balanca_baud: 9600, prefixo_entrada: 'LE', prefixo_apara: 'AP' }];
  DB.rec_materiais = [['rm1', 'PEBD-T', 'Filme PEBD transparente', 'PEBD', 'transparente', 'sujo', '39151000'], ['rm2', 'PEBD-C', 'Filme PEBD colorido', 'PEBD', 'colorido', 'impresso', '39151000'],
    ['rm3', 'PEAD', 'Embalagem PEAD rígida', 'PEAD', 'mista', 'sujo', '39151000'], ['rm4', 'PP-R', 'Ráfia e sacaria de PP', 'PP', 'mista', 'sujo', '39159000'], ['rm5', 'AP-PEBD', 'Apara interna PEBD', 'PEBD', 'mista', 'limpo', null]]
    .map(([i, codigo, nome, polimero, cor, condicao, ncm]) => ({ id: i, empresa_id: E, codigo, nome, polimero, cor, condicao, ncm, produto_id: null, ativo: true }));
  DB.rec_classes = [['rcA', 'A', 'Limpo e seco', 2, 1], ['rcB', 'B', 'Sujeira leve', 8, 2], ['rcC', 'C', 'Sujo ou úmido', 15, 3]].map(([i, codigo, nome, d, o]) => ({ id: i, empresa_id: E, codigo, nome, desconto_padrao_pct: d, ordem: o, ativo: true }));
  DB.rec_precos = [['rm1', null, '2026-07-01', 1.6], ['rm1', null, '2026-11-01', 1.8], ['rm1', 'rcA', '2026-11-01', 2.2], ['rm2', null, '2026-11-01', 1.2], ['rm3', null, '2026-09-01', 1.9], ['rm4', null, '2026-09-01', 0.95], ['rm1', null, '2026-12-01', 1.9]]
    .map(([m, c, v, p]) => ({ id: id('rp'), empresa_id: E, material_id: m, classe_id: c, vigencia: v, preco_kg: p }));
  DB.rec_tickets = []; DB.rec_ticket_itens = []; DB.rec_lotes = [];
  const prec = { rm1: 1.8, rm2: 1.2, rm3: 1.9, rm4: 0.95 };
  const tk = (num, dh, f, placa, bruto, tara, itens, sit = 'fechado', extra = {}) => {
    const t = { id: 'rt' + num, empresa_id: E, numero: num, data_hora: dh, origem: f ? 'compra' : 'transferencia', fornecedor_id: f?.id || null, placa, motorista: extra.motorista || null, peso_bruto: bruto, tara, peso_liquido: bruto - tara,
      frete_valor: 0, nf_numero: extra.nf || null, nf_chave: null, situacao: sit, fotos: [], observacao: extra.obs || null, total: null, abatido: extra.abatido || 0 };
    let tot = 0, k = 0;
    for (const [m, c, kgv, d] of itens) {
      const desc = d ?? DB.rec_classes.find(x => x.id === c)?.desconto_padrao_pct ?? 0, preco = c === 'rcA' && m === 'rm1' ? 2.2 : prec[m];
      const pago = Math.round(kgv * (1 - desc / 100) * 1000) / 1000, valor = Math.round(pago * preco * 100) / 100;
      const it = { id: id('ri'), empresa_id: E, ticket_id: t.id, rec_ticket_id: t.id, material_id: m, classe_id: c, peso_kg: kgv, desconto_pct: sit === 'fechado' ? desc : null, preco_kg: sit === 'fechado' ? preco : null,
        peso_pago: sit === 'fechado' ? pago : null, valor: sit === 'fechado' ? valor : null };
      DB.rec_ticket_itens.push(it);
      if (sit === 'fechado') { tot += valor; k++; DB.rec_lotes.push({ id: id('rl'), empresa_id: E, codigo: `LE${num}-${k}`, tipo: 'entrada', material_id: m, classe_id: c, fornecedor_id: f?.id, ticket_item_id: it.id, data: dh.slice(0, 10),
        peso_kg: pago, saldo_kg: extra.consumido ? 0 : pago, custo_total: valor, situacao: extra.consumido ? 'consumido' : extra.bloq && k === 1 ? 'bloqueado' : 'disponivel', observacao: extra.bloq && k === 1 ? 'Muita terra: aguardar a lavagem extra' : null }); it.lote_id = DB.rec_lotes.at(-1).id; }
    }
    if (sit === 'fechado') t.total = Math.round(tot * 100) / 100;
    DB.rec_tickets.push(t); return t;
  };
  tk(118, '2026-11-02T08:40:00-03:00', F3, 'PEB4F21', 6840, 3120, [['rm1', 'rcB', 2410], ['rm4', 'rcB', 1308]], 'fechado', { nf: '4521', motorista: 'Reginaldo', consumido: true });
  tk(119, '2026-11-03T10:15:00-03:00', F1, 'KGT2E07', 1980, 1250, [['rm1', 'rcC', 512], ['rm3', 'rcB', 216]], 'fechado', { abatido: 300 });
  tk(120, '2026-11-04T09:05:00-03:00', F2, 'QWE7H33', 4560, 2010, [['rm1', 'rcA', 1460], ['rm2', 'rcB', 1088]], 'fechado', { motorista: 'Severino' });
  tk(121, '2026-11-05T14:30:00-03:00', F4, null, 312, 0, [['rm1', 'rcB', 312]], 'aberto');
  tk(122, '2026-11-06T08:10:00-03:00', F3, 'PEB4F21', 7120, 3120, [['rm1', 'rcB', 2390], ['rm4', 'rcC', 1608]], 'fechado', { nf: '4533', motorista: 'Reginaldo', bloq: true });
  tk(123, '2026-11-09T07:50:00-03:00', F1, 'KGT2E07', 2140, 1250, [['rm1', 'rcB', 640], ['rm3', 'rcB', 248]], 'aberto');
  DB.rec_lotes.push(...[['2026-11-03', 186.5, 'disponivel'], ['2026-11-04', 214, 'disponivel'], ['2026-11-05', 172.5, 'disponivel'], ['2026-11-06', 240, 'disponivel']].map(([d, kgv, s], i) =>
    ({ id: id('rl'), empresa_id: E, codigo: `AP-${d.slice(2).replace(/-/g, '')}-AP-PEBD`, tipo: 'apara', material_id: 'rm5', classe_id: null, fornecedor_id: null, ticket_item_id: null, data: d, peso_kg: kgv, saldo_kg: kgv, custo_total: 0, situacao: s, observacao: null })));
  DB.rec_apara_registros = DB.rec_lotes.filter(l => l.tipo === 'apara').flatMap(l => [1, 2, 3].map(j => ({ apontamento_id: id('ap'), empresa_id: E, lote_id: l.id, kg: Math.round(l.peso_kg / 3 * 10) / 10 })));
  DB.rec_adiantamentos = [{ id: 'ra1', empresa_id: E, fornecedor_id: F1.id, data: '2026-10-30', valor: 300, situacao: 'quitado', observacao: 'vale da semana' },
    { id: 'ra2', empresa_id: E, fornecedor_id: F1.id, data: '2026-11-06', valor: 400, situacao: 'aberto', observacao: 'vale da semana' }, { id: 'ra3', empresa_id: E, fornecedor_id: F4.id, data: '2026-11-07', valor: 150, situacao: 'aberto', observacao: null }];
  DB.rec_adiant_abatimentos = [{ id: 'rab1', empresa_id: E, adiantamento_id: 'ra1', ticket_id: 'rt119', valor: 300 }];
  DB.rec_apara_regras = (() => { const set = (n) => DB.prod_setores?.find(s => (s.nome || '').toLowerCase().includes(n)); const r = [];
    if (set('extrus')) r.push({ id: 'rr1', empresa_id: E, setor_id: set('extrus').id, maquina_id: null, motivo_id: null, material_id: 'rm5', ignorar: false, ativo: true });
    if (set('impress')) r.push({ id: 'rr2', empresa_id: E, setor_id: set('impress').id, maquina_id: null, motivo_id: null, material_id: 'rm2', ignorar: false, ativo: true });
    if (set('recup')) r.push({ id: 'rr3', empresa_id: E, setor_id: set('recup').id, maquina_id: null, motivo_id: null, material_id: null, ignorar: true, ativo: true }); return r; })();
  const fech = DB.rec_tickets.filter(t => t.situacao === 'fechado'), its = DB.rec_ticket_itens.filter(i => fech.some(t => t.id === i.ticket_id));
  const sumBy = (arr, f) => arr.reduce((s, x) => s + (+f(x) || 0), 0), nomeM = (m) => { const x = DB.rec_materiais.find(y => y.id === m); return x.codigo + ' — ' + x.nome; };
  window.RPC.rec_painel = () => ({ mes: '2026-11-01', comprado_kg: sumBy(its, i => i.peso_kg), pago_kg: sumBy(its, i => i.peso_pago), valor: sumBy(fech, t => t.total), outras_entradas_kg: 0, apara_kg: 813,
    tickets: fech.length, tickets_abertos: 2, a_pagar: 9870.45, adiant_saldo: 550, aparas_sem_material: 0,
    por_material: DB.rec_materiais.map(m => ({ material: nomeM(m.id), kg: sumBy(its.filter(i => i.material_id === m.id), i => i.peso_kg), pago_kg: sumBy(its.filter(i => i.material_id === m.id), i => i.peso_pago),
      valor: sumBy(its.filter(i => i.material_id === m.id), i => i.valor), apara_kg: m.id === 'rm5' ? 813 : 0, estoque_kg: sumBy(DB.rec_lotes.filter(l => l.material_id === m.id && ['disponivel', 'bloqueado'].includes(l.situacao)), l => l.saldo_kg) }))
      .filter(x => x.kg || x.apara_kg || x.estoque_kg).sort((a, b) => b.kg - a.kg),
    fornecedores: [F3, F2, F1].map(f => { const tt = fech.filter(t => t.fornecedor_id === f.id), ii = its.filter(i => tt.some(t => t.id === i.ticket_id)), kgv = sumBy(ii, i => i.peso_kg), pg = sumBy(ii, i => i.peso_pago), v = sumBy(ii, i => i.valor);
      return { fornecedor: f.nome, rec_tipo: f.rec_tipo, tickets: tt.length, kg: kgv, pago_kg: pg, valor: v, desconto_pct: Math.round((1 - pg / kgv) * 10000) / 100, preco_medio: Math.round(v / pg * 10000) / 10000 }; }),
    dias: Array.from({ length: 30 }, (_, i) => { const d = `2026-11-${String(i + 1).padStart(2, '0')}`; return { dia: d, compra_kg: sumBy(its.filter(x => DB.rec_tickets.find(t => t.id === x.ticket_id).data_hora.slice(0, 10) === d), x => x.peso_kg),
      apara_kg: sumBy(DB.rec_lotes.filter(l => l.tipo === 'apara' && l.data === d), l => l.peso_kg) }; }) });
  window.RPC.rec_relacao_nota = () => [F1, F2].map(f => { const tt = fech.filter(t => t.fornecedor_id === f.id && !t.nf_numero); return tt.length ? DB.rec_materiais.map(m => { const ii = its.filter(i => tt.some(t => t.id === i.ticket_id) && i.material_id === m.id);
    return ii.length ? { fornecedor_id: f.id, fornecedor: f.nome, documento: f.documento, rec_tipo: f.rec_tipo, coletor_incentivado: true, material: nomeM(m.id), ncm: m.ncm, tickets: tt.filter(t => ii.some(i => i.ticket_id === t.id)).map(t => t.numero).join(', '),
      kg: sumBy(ii, i => i.peso_pago), valor: sumBy(ii, i => i.valor), preco_medio: Math.round(sumBy(ii, i => i.valor) / sumBy(ii, i => i.peso_pago) * 10000) / 10000 } : null; }).filter(Boolean) : []; }).flat();
}

// Recuperadora parte 2 (SQL 152) — reprocesso FICTÍCIO: ordens, etapas, ensaios e saídas inventados
{
  DB.rec_materiais.push({ id: 'rm6', empresa_id: E, codigo: 'GR-PEBD', nome: 'Grão PEBD reciclado', polimero: 'PEBD', cor: 'cinza claro', condicao: 'limpo', ncm: '39011092', produto_id: null, ativo: true });
  Object.assign(DB.rec_config[0], { custo_kwh: 0.78, custo_m3_agua: 12.5, custo_hora_mo: 24, custo_hora_maquina: 45, meta_rendimento_pct: 82, exigir_ensaio: true, prefixo_grao: 'GR' });
  DB.rec_etapas = [['TRI', 'Triagem', 1], ['MOA', 'Moagem', 2], ['LAV', 'Lavagem', 3], ['SEC', 'Secagem', 4], ['AGL', 'Aglutinação', 5], ['EXT', 'Extrusão e granulação', 6]].map(([codigo, nome, ordem]) => ({ id: 'et' + codigo, empresa_id: E, codigo, nome, ordem, ativo: true }));
  DB.rec_resina_virgem = [{ id: 'rv1', empresa_id: E, polimero: 'PEBD', vigencia: '2026-10-01', preco_kg: 9.8, fonte: 'cotação do distribuidor (exemplo)' }, { id: 'rv2', empresa_id: E, polimero: 'PP', vigencia: '2026-10-01', preco_kg: 8.9, fonte: 'cotação do distribuidor (exemplo)' }];
  DB.rec_especificacoes = [{ id: 'es1', empresa_id: E, material_id: 'rm6', mfi_min: 0.8, mfi_max: 2.5, umidade_max: 0.3, densidade_min: 0.915, densidade_max: 0.935, contaminacao_max: 0.5, observacao: 'Para filme de embalagem industrial' }];
  const prodSaco = DB.produtos?.[0]; DB.rec_limites = prodSaco ? [{ id: 'li1', empresa_id: E, produto_id: prodSaco.id, max_pct: 30 }] : [];
  const maq = DB.prod_maquinas?.find(m => m.tipo_visual === 'aglutinador') || DB.prod_maquinas?.[0];
  DB.rec_ordens = []; DB.rec_ordem_entradas = []; DB.rec_ordem_etapas = []; DB.rec_ensaios = []; DB.rec_lote_saidas = [];
  const grao = (num, data, ent, sai, cm, cp, sit, en) => {
    const lid = 'GRL' + num, o = { id: 'ro' + num, empresa_id: E, numero: num, data, material_saida_id: 'rm6', maquina_id: maq?.id || null, situacao: 'concluida', energia_kwh: Math.round(ent * 0.32), agua_m3: Math.round(ent / 400 * 10) / 10,
      quimicos_valor: Math.round(ent * 0.02), mo_horas: Math.round(ent / 250 * 10) / 10, outros_valor: 0, peso_entrada: ent, peso_saida: sai, custo_material: cm, custo_processo: cp, custo_total: cm + cp, lote_saida_id: lid, observacao: null };
    DB.rec_ordens.push(o);
    DB.rec_lotes.push({ id: lid, empresa_id: E, codigo: `GR-${data.slice(2).replace(/-/g, '')}-${num}`, tipo: 'grao', material_id: 'rm6', classe_id: null, fornecedor_id: null, ticket_item_id: null, data, peso_kg: sai, saldo_kg: sit === 'disponivel' ? Math.round(sai * 0.4) : sai, custo_total: cm + cp, situacao: sit, observacao: null });
    if (en) DB.rec_ensaios.push({ id: id('re'), empresa_id: E, lote_id: lid, data, ...en });
    return o;
  };
  grao(1, '2026-11-03', 3420, 2858, 5280.4, 2342.1, 'disponivel', { mfi: 1.6, umidade: 0.18, densidade: 0.924, contaminacao: 0.2, cor: 'cinza claro', resultado: 'aprovado', motivos: [] });
  grao(2, '2026-11-04', 1210, 1032, 1010.6, 869.4, 'disponivel', { mfi: 1.9, umidade: 0.22, densidade: 0.921, contaminacao: 0.3, cor: 'cinza claro', resultado: 'aprovado', motivos: [] });
  grao(3, '2026-11-05', 2680, 2034, 4105.7, 1902.3, 'bloqueado', { mfi: 2.9, umidade: 0.41, densidade: 0.926, contaminacao: 0.4, cor: 'cinza', resultado: 'reprovado', motivos: ['índice de fluidez acima de 2.5', 'umidade acima de 0.3%'] });
  grao(4, '2026-11-06', 812.5, 696, 0, 581.2, 'disponivel', { mfi: 1.2, umidade: 0.12, densidade: 0.923, contaminacao: 0.1, cor: 'natural', resultado: 'aprovado', motivos: [] });
  grao(5, '2026-11-07', 2510, 2088, 3907.5, 1774.6, 'bloqueado', null);
  // ordem aberta com lotes e etapas
  const lotesE = DB.rec_lotes.filter(l => ['LE122-1', 'AP-261106-AP-PEBD'].includes(l.codigo));
  DB.rec_ordens.push({ id: 'ro6', empresa_id: E, numero: 6, data: '2026-11-09', material_saida_id: 'rm6', maquina_id: maq?.id || null, situacao: 'aberta', energia_kwh: 640, agua_m3: 5.2, quimicos_valor: 42, mo_horas: 9, outros_valor: 0, peso_entrada: null, peso_saida: null, observacao: null });
  for (const [l, kgv] of [[lotesE[0], 1600], [lotesE[1], 240]]) if (l) { DB.rec_ordem_entradas.push({ id: id('oe'), empresa_id: E, ordem_id: 'ro6', rec_ordem_id: 'ro6', lote_id: l.id, rec_lote_id: l.id, kg: kgv, custo: Math.round(kgv * l.custo_total / l.peso_kg * 100) / 100, criado_em: '2026-11-09T07:00:00Z' }); l.saldo_kg = Math.round((l.saldo_kg - kgv) * 1000) / 1000; l.situacao = 'em_processo'; }
  const mq = (c) => DB.prod_maquinas?.find(m => (m.codigo || '').toUpperCase().includes(c))?.id || null;
  DB.rec_ordem_etapas = [['etTRI', null, 1.5, 1840, 1795, 0, 45, 0, 0, 'Severino'], ['etMOA', mq('MO'), 2.5, 1795, 1781, 0, 0, 14, 0, 'Severino'], ['etLAV', null, 3, 1781, 1638, 0, 79, 0, 0, 'Josué'], ['etSEC', null, 2, 1638, 1547, 91, 0, 0, 0, 'Josué'], ['etEXT', null, 4, 1820.5, 1802, 0, 0, 18.5, 0, 'Josué']]
    .map(([etapa_id, maquina_id, h, ke, ks, pu, ps, pf, pr, operador], i) => ({ id: 'oet' + i, empresa_id: E, ordem_id: 'ro6', etapa_id, maquina_id, operador, horas_maquina: h, kg_entrada: ke, kg_saida: ks, perda_umidade: pu, perda_sujeira: ps, perda_finos: pf, perda_rejeito: pr, criado_em: `2026-11-09T0${8 + i}:00:00Z` }));
  // expedição (SQL 167)
  { const cli = (n) => DB.favorecidos.find(f => f.nome.includes(n))?.id || DB.favorecidos[0].id, gl = DB.rec_lotes.filter(l => l.tipo === 'grao'), disp = gl.filter(l => l.situacao === 'disponivel'), bloq = gl.find(l => l.situacao === 'bloqueado'), CLX = DB.favorecidos.filter(f => /LTDA|S\.A\./.test(f.nome) && !/NUVEM|ENERGIA|APARAS|COOPERATIVA/.test(f.nome));
    Object.assign(DB.rec_config[0], { plano_venda_id: DB.plano_contas.find(x => x.tipo === 'E' && x.nivel === 2)?.id || null, prazo_recebimento_dias: 28, expedicao_exigir_nf: false });
    DB.rec_expedicoes = [[1, '2026-11-04', 'expedida', '10431', 'TRANSNORTE CARGAS', 'QRT4B21', 'Edvaldo', 2400, 96, 15840, 6412.8], [2, '2026-11-06', 'expedida', '10452', 'Retira o cliente', 'PEX9H07', 'Márcio', 619, 25, 4023.5, 1127.9],
      [3, '2026-11-10', 'cancelada', null, null, null, null, null, null, null, null], [4, '2026-11-12', 'aberta', null, 'TRANSNORTE CARGAS', 'QRT4B21', 'Edvaldo', null, null, null, null]]
      .map(([numero, data, situacao, nf_numero, transportador, placa, motorista, peso_total, volumes_total, valor_total, custo_total], i) => ({ id: 'rx' + numero, empresa_id: E, numero, data, situacao, nf_numero, transportador, placa, motorista, peso_total, volumes_total, valor_total, custo_total,
        cliente_id: (CLX[i % CLX.length] || DB.favorecidos[0]).id, lancamento_id: situacao === 'expedida' ? 'lx' + numero : null, observacao: null, cancelamento_motivo: situacao === 'cancelada' ? 'Cliente adiou o pedido' : null, cancelada_em: situacao === 'cancelada' ? '2026-11-10T14:00:00Z' : null }));
    DB.rec_expedicao_itens = [['rx1', gl[0], 2400, 96, 'Saco de 25 kg', 6.6], ['rx2', gl[1], 619, 25, 'Saco de 25 kg', 6.5], ['rx4', disp[0], 1500, 2, 'Big bag', 6.8], ['rx4', disp[1], 750, 30, 'Saco de 25 kg', 6.8], ['rx4', bloq, 400, 16, 'Saco de 25 kg', null]]
      .filter(([, l]) => l).map(([expedicao_id, l, kgv, volumes, embalagem, preco_kg], i) => ({ id: 'rxi' + i, empresa_id: E, expedicao_id, rec_expedicoe_id: expedicao_id, lote_id: l.id, rec_lote_id: l.id, kg: kgv, volumes, embalagem, preco_kg, valor: preco_kg == null ? null : Math.round(kgv * preco_kg * 100) / 100, custo: null, saida_id: null, criado_em: `2026-11-12T1${i}:00:00Z` }));
    window.RPC.rec_expedicao_expedir = () => ({ numero: 4, lotes: 3, kg: 2650, volumes: 48, valor: 15300, custo: 6890, margem: 8410, lancamento_id: 'lx4', sem_preco: 1 });
    window.RPC.rec_expedicao_cancelar = () => null; }
  // separação por densidade (SQL 166)
  Object.assign(DB.rec_config[0], { usar_separacao: true, separacao_custo: 'peso', prefixo_separado: 'SP' });
  if (!DB.rec_materiais.some(m => m.codigo === 'PET-S')) DB.rec_materiais.push({ ...DB.rec_materiais[0], id: 'rmPET', codigo: 'PET-S', nome: 'PET separado no tanque', polimero: 'PET', produto_id: null, ativo: true });
  DB.rec_ordem_separacoes = [{ id: 'os1', empresa_id: E, ordem_id: 'ro6', material_id: 'rmPET', fracao: 'afundou', kg: 64, custo: null, lote_id: null, criado_em: '2026-11-09T10:30:00Z' }];
  // receita do grão e aditivos (SQL 165)
  Object.assign(DB.rec_config[0], { usar_aditivos: true, aditivo_baixar_estoque: true, aditivo_local_id: DB.est_locais?.find(l => l.codigo === 'MP')?.id || null, aditivo_desvio_pct: 20 });
  const ADP = [['pr-MB-PRETO', 'MB-PRETO', 'MASTERBATCH PRETO 40%', 'aditivo', 18.4], ['pr-ANTIOX', 'AD-ANTIOX', 'ANTIOXIDANTE PARA RECICLADO', 'aditivo', 31.5], ['pr-DESLIZ', 'AD-DESLIZ', 'DESLIZANTE ERUCAMIDA', 'aditivo', 27.9],
    ['pr-CARB', 'CG-CARB', 'CARBONATO DE CÁLCIO (CARGA)', 'aditivo', 3.2], ['pr-PEBDV', 'MP-PEBD-V', 'RESINA PEBD VIRGEM', 'materia_prima', 9.8]];
  DB.produtos = DB.produtos.concat(ADP.filter(([pid]) => !DB.produtos.some(x => x.id === pid)).map(([pid, codigo, descricao, tipo]) => ({ id: pid, empresa_id: E, codigo, descricao, tipo, unidade: 'KG', ativo: true })));
  DB.est_custos = (DB.est_custos || []).concat(ADP.map(([pid, , , , cu]) => ({ produto_id: pid, empresa_id: E, quantidade: 1000, valor: 1000 * cu, custo_medio: cu })));
  DB.rec_receitas = [['rr1', 'Grão preto para sacola', true, true], ['rr2', 'Grão natural com carga', false, true], ['rr3', 'Grão canela (teste)', false, false]].map(([rid, nome, padrao, ativo]) => ({ id: rid, empresa_id: E, material_id: 'rm6', nome, padrao, ativo, observacao: null }));
  DB.rec_receita_itens = [['rr1', 'pr-MB-PRETO', 'pigmento', 2], ['rr1', 'pr-ANTIOX', 'aditivo', 0.3], ['rr1', 'pr-PEBDV', 'resina_virgem', 10], ['rr2', 'pr-CARB', 'carga', 5], ['rr2', 'pr-DESLIZ', 'aditivo', 0.15], ['rr3', 'pr-MB-PRETO', 'pigmento', 0.8]]
    .map(([receita_id, produto_id, tipo, dosagem_pct], i) => ({ id: 'rri' + i, empresa_id: E, receita_id, rec_receita_id: receita_id, produto_id, tipo, dosagem_pct }));
  DB.rec_ordens.find(o => o.id === 'ro6').receita_id = 'rr1';
  DB.rec_ordem_aditivos = [['pr-MB-PRETO', 'pigmento', 38, 36.8], ['pr-ANTIOX', 'aditivo', 5.5, 5.52], ['pr-PEBDV', 'resina_virgem', 230, 184]]
    .map(([produto_id, tipo, kgv, prev], i) => ({ id: 'oa' + i, empresa_id: E, ordem_id: 'ro6', produto_id, tipo, kg: kgv, kg_previsto: prev, custo_unitario: null, custo: null, est_movimento_id: null, criado_em: `2026-11-09T1${i}:00:00Z` }));
  window.RPC.rec_ordem_aplicar_receita = () => 3;
  window.RPC.rec_aditivos_resumo = () => ({ desvio_pct: 20, total: { ordens: 4, kg: 1012.4, custo: 9871.3, entrada: 10632.5, reciclado: 9620.1, reciclado_pct: 90.48 },
    tipos: [{ tipo: 'resina_virgem', kg: 790, custo: 7742 }, { tipo: 'pigmento', kg: 196.3, custo: 3611.92 }, { tipo: 'aditivo', kg: 26.1, custo: 822.15 }],
    itens: [{ produto: 'MP-PEBD-V — RESINA PEBD VIRGEM', tipo: 'resina_virgem', kg: 790, previsto: 742, custo: 7742, custo_kg: 9.8, ordens: 4 }, { produto: 'MB-PRETO — MASTERBATCH PRETO 40%', tipo: 'pigmento', kg: 196.3, previsto: 180.4, custo: 3611.92, custo_kg: 18.4, ordens: 4 },
      { produto: 'AD-ANTIOX — ANTIOXIDANTE PARA RECICLADO', tipo: 'aditivo', kg: 26.1, previsto: 22.3, custo: 822.15, custo_kg: 31.5, ordens: 4 }],
    desvios: [{ ordem_id: 'ro3', numero: 3, data: '2026-11-05', produto: 'MB-PRETO — MASTERBATCH PRETO 40%', kg: 62, previsto: 41.2, desvio_pct: 50.5 }] });
  DB.rec_lote_saidas = [{ id: 'ls1', empresa_id: E, lote_id: 'GRL1', data: '2026-11-05', destino: 'producao', kg: 1715, custo: 4573.6, documento: 'OP 2318', observacao: null }, { id: 'ls2', empresa_id: E, lote_id: 'GRL2', data: '2026-11-06', destino: 'venda', kg: 619, custo: 1127.9, documento: 'NF 10452', observacao: null }];
  const Fn = (t) => DB.favorecidos.find(f => f.nome.startsWith(t));
  window.RPC.rec_rendimento = () => ({ meta_pct: 82, total: { ordens: 5, entrada: 10632.5, saida: 8708, rendimento: 0.819, custo_material: 14304.2, custo_processo: 7469.6, custo_aditivos: 9871.3, aditivos: 1012.4, custo_kg: 3.634 },
    perdas: { umidade: 612.4, sujeira: 978.3, finos: 186.9, rejeito: 146.9 },
    grao: [{ material: 'GR-PEBD — Grão PEBD reciclado', polimero: 'PEBD', ordens: 5, entrada: 10632.5, saida: 8708, rendimento: 0.819, custo_material_kg: 1.6427, custo_processo_kg: 0.8578, custo_aditivos_kg: 1.1336, aditivos: 1012.4, custo_kg: 3.634, virgem_kg: 9.8, economia: 53693.53 }],
    fornecedores: [
      { fornecedor_id: Fn('APARAS NORDESTE').id, fornecedor: 'APARAS NORDESTE COMÉRCIO LTDA', rec_tipo: 'sucateiro_pj', pesado: 3718, consumido: 3421, grao: 2858.6, rendimento: 0.8356, rendimento_pesado: 0.7689, pago: 5134.15, custo_grao_kg: 1.796, preco_pago_kg: 1.3809 },
      { fornecedor_id: Fn('COOPERATIVA').id, fornecedor: 'COOPERATIVA RECICLA AGRESTE', rec_tipo: 'cooperativa', pesado: 2548, consumido: 2432.3, grao: 2116.1, rendimento: 0.87, rendimento_pesado: 0.8305, pago: 4348.91, custo_grao_kg: 2.0552, preco_pago_kg: 1.7068 },
      { fornecedor_id: Fn('JOSÉ AMARO').id, fornecedor: 'JOSÉ AMARO DA SILVA', rec_tipo: 'catador_pf', pesado: 728, consumido: 634.3, grao: 470.4, rendimento: 0.7416, rendimento_pesado: 0.6462, pago: 1160.93, custo_grao_kg: 2.4679, preco_pago_kg: 1.5947 },
      { fornecedor_id: null, fornecedor: 'Aparas internas', rec_tipo: null, pesado: 812.5, consumido: 812.5, grao: 696, rendimento: 0.8566, rendimento_pesado: 0.8566, pago: 0, custo_grao_kg: 0, preco_pago_kg: 0 }],
    materiais: [{ material: 'PEBD-T — Filme PEBD transparente', tipo: 'entrada', consumido: 5120.4, grao: 4352.3, rendimento: 0.85 }, { material: 'PP-R — Ráfia e sacaria de PP', tipo: 'entrada', consumido: 1308, grao: 1046.4, rendimento: 0.8 },
      { material: 'PEBD-C — Filme PEBD colorido', tipo: 'entrada', consumido: 1000.96, grao: 790.8, rendimento: 0.79 }, { material: 'AP-PEBD — Apara interna PEBD', tipo: 'apara', consumido: 812.5, grao: 696, rendimento: 0.8566 }],
    ordens: DB.rec_ordens.filter(o => o.situacao === 'concluida').map(o => ({ id: o.id, numero: o.numero, data: o.data, material: 'GR-PEBD', entrada: o.peso_entrada, saida: o.peso_saida, rendimento: Math.round(o.peso_saida / o.peso_entrada * 10000) / 10000, custo_kg: Math.round(o.custo_total / o.peso_saida * 10000) / 10000 })).reverse() });
}

// Recuperadora parte 3 (SQL 153) — ambiental e fiscal FICTÍCIOS: destinador, MTR, CDF, licenças e percentuais de exemplo
{
  const fv = (nome, doc) => { const f = { id: id('fv'), empresa_id: E, tipo: 'FORNECEDORES', nome, documento: doc, ativo: true, tipo_pessoa: 'J', municipio: 'CARUARU', uf: 'PE' }; DB.favorecidos.push(f); return f; };
  const AT = fv('ECOATERRO AGRESTE LTDA', '67891234000171'), TR = fv('TRANSRESÍDUOS PE LTDA', '78912345000182');
  Object.assign(DB.rec_config[0], { balanco_tolerancia_pct: 2, licenca_antecedencia_dias: 60, ensaio_alerta_dias: 2, adiant_alerta_dias: 30, avisar_licencas: true });
  DB.rec_residuos = [['2026-11-07', 'lodo', 1840, 'Tratamento de efluentes', '2611070042', '2026-11-07', null, null, 920], ['2026-11-04', 'rejeito', 312.5, 'Aterro industrial', '2611040017', '2026-11-04', 'CDF-88231', '2026-11-06', 468.75],
    ['2026-10-21', 'rejeito', 286, 'Aterro industrial', '2610210009', '2026-10-21', 'CDF-87912', '2026-10-24', 429], ['2026-10-02', 'borra', 140, 'Coprocessamento', '2610020003', '2026-10-02', null, null, 280]]
    .map(([data, tipo, kg, destinacao, mtr, mtrd, cdf, cdfd, valor]) => ({ id: id('rs'), empresa_id: E, data, tipo, kg, destinacao, transportador_id: TR.id, destinador_id: AT.id, mtr_numero: mtr, mtr_data: mtrd, cdf_numero: cdf, cdf_data: cdfd, valor, lancamento_id: 'x', arquivos: [], observacao: null }));
  DB.rec_licencas = [['Licença de Operação (LO)', '07.24.04.001234-5', 'CPRH', '2024-04-15', '2026-12-28', null, 'Condicionante: relatório semestral de efluentes'], ['Cadastro Técnico Federal (CTF/IBAMA)', '8123456', 'IBAMA', '2025-03-31', '2026-03-31', 30, null],
    ['Outorga de uso de água', 'OUT-2023-0456', 'APAC', '2023-06-01', '2028-06-01', 120, 'Poço tubular: 8 m³/h'], ['AVCB (Corpo de Bombeiros)', 'AVCB 2025/1187', 'CBMPE', '2025-08-10', '2027-08-10', 90, null]]
    .map(([tipo, numero, orgao, emissao, validade, ant, obs]) => ({ id: id('lc'), empresa_id: E, tipo, numero, orgao, emissao, validade, antecedencia_dias: ant, arquivos: [{ path: 'x', nome: 'licenca.pdf' }], observacao: obs, ativo: true }));
  DB.rec_fiscal_param = [['2026-01-01', 0, 0, 9.25, 'Lei 10.833/2003, art. 3º, e Tema 304 do STF — conferido com a contabilidade (exemplo)'], ['2027-01-01', 7, 0, 0, 'LC 214/2025, art. 170 — conferir com a contabilidade'], ['2029-01-01', 7, 1.3, 0, 'LC 214/2025, art. 170 — conferir com a contabilidade'],
    ['2033-01-01', 7, 13, 0, 'LC 214/2025, art. 170 — conferir com a contabilidade']].map(([vigencia, cbs, ibs, pc, fonte]) => ({ id: id('fp'), empresa_id: E, vigencia, cbs_presumido_pct: cbs, ibs_presumido_pct: ibs, pis_cofins_pct: pc, fonte }));
  window.RPC.rec_balanco = () => ({ mes: '2026-11-01', tolerancia_pct: 2,
    material: { estoque_inicial: 2386.4, pesado: 10992, desconto: 940, comprado: 10052, aparas: 813, outras: 0, consumido: 10632.5, estoque_final: 2618.9 },
    processo: { entrada: 10632.5, produzido: 8708, perda: 1924.5, perda_apontada: 1924.5, nao_explicada: 0, nao_explicada_pct: 0, rendimento: 0.819, perdas: { umidade: 612.4, sujeira: 978.3, finos: 186.9, rejeito: 146.9 } },
    grao: { estoque_inicial: 1240, produzido: 8708, saidas: { producao: 6215, venda: 1880 }, estoque_final: 1853 },
    residuos: { rejeito_apontado: 146.9, destinado: 2152.5, por_tipo: [{ tipo: 'lodo', kg: 1840, com_cdf: 0, sem_cdf: 1840 }, { tipo: 'rejeito', kg: 312.5, com_cdf: 312.5, sem_cdf: 0 }], sem_cdf: 1980 } });
  window.RPC.rec_alertas = () => [{ k: 'licenca', nivel: 'medio', item: { tipo: 'Licença de Operação (LO)', numero: '07.24.04.001234-5', validade: '2026-12-28', dias: 49 } },
    { k: 'ensaio', nivel: 'medio', item: { lotes: 1, kg: 2088 } }, { k: 'rendimento', nivel: 'medio', item: { ordens: 1, meta: 82, rendimento: 81.9 } }, { k: 'cdf', nivel: 'medio', item: { destinacoes: 1, kg: 140 } }];
  const Fn = (t) => DB.favorecidos.find(f => f.nome.startsWith(t));
  window.RPC.rec_fiscal = () => ({ total: { compras: 15900.29, coletor: 5509.84, pj: 10390.45, outros: 0, cbs: 0, ibs: 0, pis_cofins: 961.12, sem_parametro: 0 },
    fornecedores: [{ fornecedor: 'APARAS NORDESTE COMÉRCIO LTDA', documento: '34567891000162', rec_tipo: 'sucateiro_pj', coletor: false, pj: true, tickets: 2, valor: 10390.45, cbs: 0, ibs: 0, pis_cofins: 961.12 },
      { fornecedor: 'COOPERATIVA RECICLA AGRESTE', documento: '45678912000150', rec_tipo: 'cooperativa', coletor: true, pj: true, tickets: 1, valor: 4348.91, cbs: 0, ibs: 0, pis_cofins: 0 },
      { fornecedor: 'JOSÉ AMARO DA SILVA', documento: '52998224725', rec_tipo: 'catador_pf', coletor: true, pj: false, tickets: 1, valor: 1160.93, cbs: 0, ibs: 0, pis_cofins: 0 }],
    meses: [{ mes: '2026-11-01', valor: 15900.29, cbs: 0, ibs: 0, pis_cofins: 961.12, fonte: 'Lei 10.833/2003, art. 3º, e Tema 304 do STF — conferido com a contabilidade (exemplo)' }] });
  window.RPC.rec_reciclado = () => ({ grao: [], origem: [], residuos: [] });
}

// ---------------------------------------------------------------- Controle de Cheques (SQL 154) — dados fictícios
{
  const hoje = new Date().toISOString().slice(0, 10), dd = (n) => new Date(Date.parse(hoje + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  DB.contas.push({ id: 'ct-chq-c', empresa_id: E, codigo: '90', tipo: 'Cheques', nome: 'CHEQUES EM CARTEIRA', grupo_id: 'g2', disponibilidade: 'Conta com recursos bloqueados', saldo_inicial: 0, ativo: true },
    { id: 'ct-chq-e', empresa_id: E, codigo: '91', tipo: 'Cheques', nome: 'CHEQUES EMITIDOS A COMPENSAR', grupo_id: 'g2', disponibilidade: 'Conta com recursos bloqueados', saldo_inicial: 0, ativo: true });
  const B1 = DB.contas[0].id, B2 = DB.contas[1].id, pl = (nat, i = 0) => DB.plano_contas.filter(p => p.nivel === 2 && p.natureza === nat && p.tipo !== 'T')[i]?.id || null;
  DB.chq_config = [{ empresa_id: E, conta_carteira_id: 'ct-chq-c', conta_emitidos_id: 'ct-chq-e', plano_transferencia_id: DB.plano_contas.find(p => p.nivel === 2 && p.tipo === 'T')?.id,
    plano_avulso_id: pl('C'), plano_devolvido_receber_id: pl('C', 1), plano_estorno_id: pl('D', 3), plano_perda_id: null, plano_juros_id: pl('C', 2), plano_tarifa_id: pl('D', 4), plano_fidc_devolvido_id: pl('C', 1),
    plano_repasse_entrada_id: pl('C', 1), plano_repasse_pagar_id: pl('D', 5), prazo_praca: 30, prazo_fora: 60, prescricao_meses: 6, max_reapresentacoes: 1, limite_cliente: 80000, alerta_devolucoes: 1 }];
  const cl = (n) => F(n).id;
  const C = (numero, banco, ag, conta, cliente, emitente, doc, valor, bom, rec, situacao, x = {}) => ({ id: 'chq' + numero, empresa_id: E, recebimento: 'rec' + (x.rec || numero), banco, agencia: ag, conta, numero, cmc7: null,
    emitente, emitente_doc: doc, favorecido_id: cl(cliente), valor, emissao: dd(rec), bom_para: dd(bom), recebido_em: dd(rec), praca_outra: false, situacao, devolucoes: 0, alinea: null, devolvido_em: null, origem_devolucao: null,
    deposito_id: null, conta_deposito_id: null, fidc_proposta_id: null, fundo: null, repasse_favorecido_id: null, lanc_cobranca_id: null, encerrado_em: null, observacao: null, fotos: [], ...x });
  DB.chq_cheques = [
    C('000451', '001', '3321', '18450-2', 'SUPERMERCADOS', 'SUPERMERCADOS BOA COMPRA LTDA', '11444777000161', 12400, -3, -20, 'carteira'),
    C('000452', '001', '3321', '18450-2', 'SUPERMERCADOS', 'SUPERMERCADOS BOA COMPRA LTDA', '11444777000161', 12400, 27, -20, 'carteira', { rec: '000451' }),
    C('000453', '001', '3321', '18450-2', 'SUPERMERCADOS', 'SUPERMERCADOS BOA COMPRA LTDA', '11444777000161', 12400, 57, -20, 'carteira', { rec: '000451' }),
    C('118822', '237', '0456', '77120-9', 'ATACADO', 'ATACADO SERTÃO LTDA', '06990590000123', 8750.5, -28, -40, 'carteira'),
    C('003310', '104', '1290', '00034567-1', 'DISTRIBUIDORA', 'MERCADINHO DO BAIRRO EXEMPLO ME', '27865757000102', 3200, 0, -12, 'carteira', { observacao: 'cheque de terceiro, endossado pelo cliente' }),
    C('003311', '104', '1290', '00034567-1', 'DISTRIBUIDORA', 'MERCADINHO DO BAIRRO EXEMPLO ME', '27865757000102', 3200, 14, -12, 'carteira', { rec: '003310' }),
    C('770015', '341', '8801', '45210-7', 'FARMÁCIAS', 'FARMÁCIAS SAÚDE MAIS S.A.', '19131243000197', 21900, -2, -30, 'depositado', { deposito_id: 'dep2', conta_deposito_id: B1 }),
    C('770016', '341', '8801', '45210-7', 'FARMÁCIAS', 'FARMÁCIAS SAÚDE MAIS S.A.', '19131243000197', 15300, -2, -30, 'depositado', { deposito_id: 'dep2', conta_deposito_id: B1, rec: '770015' }),
    C('118820', '237', '0456', '77120-9', 'ATACADO', 'ATACADO SERTÃO LTDA', '06990590000123', 6900, -9, -45, 'devolvido', { devolucoes: 1, alinea: '11', devolvido_em: dd(-6), origem_devolucao: 'deposito', conta_deposito_id: B1 }),
    C('003302', '104', '1290', '00034567-1', 'DISTRIBUIDORA', 'MERCADINHO DO BAIRRO EXEMPLO ME', '27865757000102', 2850, -25, -50, 'devolvido', { devolucoes: 2, alinea: '12', devolvido_em: dd(-15), origem_devolucao: 'deposito', conta_deposito_id: B2 }),
    C('000448', '001', '3321', '18450-2', 'SUPERMERCADOS', 'SUPERMERCADOS BOA COMPRA LTDA', '11444777000161', 18600, 12, -25, 'fidc', { fundo: 'FUNDO EXEMPLO FIDC' }),
    C('000449', '001', '3321', '18450-2', 'SUPERMERCADOS', 'SUPERMERCADOS BOA COMPRA LTDA', '11444777000161', 18600, 42, -25, 'fidc', { fundo: 'FUNDO EXEMPLO FIDC', rec: '000448' }),
    C('118815', '237', '0456', '77120-9', 'ATACADO', 'ATACADO SERTÃO LTDA', '06990590000123', 4300, 6, -18, 'repassado', { repasse_favorecido_id: F('TRANSPORTES').id }),
    C('770010', '341', '8801', '45210-7', 'FARMÁCIAS', 'FARMÁCIAS SAÚDE MAIS S.A.', '19131243000197', 19800, -35, -60, 'compensado', { deposito_id: 'dep1', conta_deposito_id: B1, encerrado_em: dd(-33) }),
    C('118810', '237', '0456', '77120-9', 'ATACADO', 'ATACADO SERTÃO LTDA', '06990590000123', 5100, -70, -95, 'compensado', { devolucoes: 1, alinea: '11', deposito_id: 'dep1', conta_deposito_id: B1, encerrado_em: dd(-60) }),
    C('003290', '104', '1290', '00034567-1', 'DISTRIBUIDORA', 'MERCADINHO DO BAIRRO EXEMPLO ME', '27865757000102', 1950, -80, -100, 'cobranca', { devolucoes: 2, alinea: '13', devolvido_em: dd(-70), origem_devolucao: 'deposito' }),
  ];
  DB.chq_depositos = [{ id: 'dep2', empresa_id: E, numero: 2, data: dd(-1), conta_id: B1, qtd: 2, valor: 37200, lancamento_id: null }, { id: 'dep1', empresa_id: E, numero: 1, data: dd(-34), conta_id: B1, qtd: 2, valor: 24900, lancamento_id: null }];
  DB.chq_taloes = [{ id: 'tal1', empresa_id: E, conta_id: B1, numero_ini: 850101, numero_fim: 850120, ativo: true }, { id: 'tal2', empresa_id: E, conta_id: B2, numero_ini: 300041, numero_fim: 300060, ativo: true }];
  const M = (numero, conta, fornecedor, valor, em, bom, situacao, x = {}) => ({ id: 'em' + numero, empresa_id: E, conta_id: conta, talao_id: conta === B1 ? 'tal1' : 'tal2', numero, favorecido_id: fornecedor ? F(fornecedor).id : null, nominal: fornecedor ? F(fornecedor).nome : null,
    valor, emissao: dd(em), bom_para: dd(bom), cruzado: true, situacao, compensado_em: null, alinea: null, devolvido_em: null, motivo: null, observacao: null, ...x });
  DB.chq_emitidos = [
    M(850107, B1, 'RESINAS', 28400, -2, 5, 'emitido'), M(850106, B1, 'EMBALAGENS', 9650, -6, 2, 'emitido'), M(850105, B1, 'TRANSPORTES', 4120, -12, -10, 'emitido'),
    M(850104, B1, 'IMÓVEIS', 7800, -20, -20, 'compensado', { compensado_em: dd(-18) }), M(850103, B1, null, 0, -22, -22, 'cancelado', { motivo: 'folha rasurada' }),
    M(850102, B1, 'SISTEMAS', 2300, -30, -30, 'sustado', { motivo: 'fornecedor pediu PIX' }), M(850101, B1, 'ENERGIA', 6480, -40, -38, 'compensado', { compensado_em: dd(-37) }),
    M(300041, B2, 'JOSÉ CARLOS', 1850, -4, 10, 'emitido', { observacao: 'frete avulso' }),
  ];
  DB.chq_eventos = [['chq118820', 'recebido', -45, 'bom para ' + dd(-9).split('-').reverse().join('/')], ['chq118820', 'depositado', -9, 'depósito nº 1'], ['chq118820', 'devolvido', -6, 'alínea 11']]
    .map(([cheque_id, tipo, d, detalhe], i) => ({ id: 'ev' + i, empresa_id: E, cheque_id, emitido_id: null, tipo, data: dd(d), detalhe, created_at: dd(d) + 'T12:00:00Z' }));
  DB.chq_receb_titulos = []; DB.chq_emitido_titulos = [];
}

// ---------------------------------------------------------------- Agenda única (SQL 155) — dados fictícios
{
  const hoje = new Date().toISOString().slice(0, 10), dd = (n) => new Date(Date.parse(hoje + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const seg = dd(-((new Date(hoje + 'T12:00:00Z').getUTCDay() + 6) % 7));   // segunda desta semana
  DB.agenda_config = [{ empresa_id: E, fontes_desligadas: [], semana_inicio: 0, fim_de_semana: true, saldo_dia: true, saldo_papeis: ['admin', 'diretor', 'financeiro'], saldo_cheques: true, vencidos_em_hoje: true, visao_padrao: 'mes' }];
  const A = (id, titulo, tipo, data, hora, fim, x = {}) => ({ id: 'ag' + id, empresa_id: E, titulo, tipo, data, hora, hora_fim: fim, descricao: null, local: null, repetir: 'nao', intervalo: 1, dias_semana: [], repetir_ate: null,
    dono: 'u1', responsavel: 'u1', participantes: [], privado: false, favorecido_id: null, situacao: 'aberto', feito_em: null, feito_por: null, ...x });
  DB.agenda_compromissos = [
    A(1, 'Posição de caixa com a diretoria', 'reuniao', dd(-70), '08:30', '09:00', { repetir: 'semanal', dias_semana: [1], participantes: ['u2', 'u3'], local: 'Sala de reuniões' }),
    A(2, 'Reunião com o banco: renovação do limite', 'reuniao', hoje, '10:00', '11:00', { participantes: ['u3'], local: 'Agência Centro', descricao: 'Levar o fluxo projetado e o balancete de outubro.' }),
    A(3, 'Ligar para a Atacado Sertão sobre o cheque devolvido', 'ligacao', hoje, '14:30', null, { responsavel: 'u2', dono: 'u1' }),
    A(4, 'Visita ao cliente Supermercados Boa Compra', 'visita', dd(2), '09:00', '11:30', { local: 'Caruaru/PE', participantes: ['u3'] }),
    A(5, 'Entregar documentos ao contador', 'tarefa', dd(1), null, null, {}),
    A(6, 'Fechamento da folha', 'tarefa', dd(-40), null, null, { repetir: 'mensal', responsavel: 'u2', participantes: ['u1'] }),
    A(7, 'Comitê de crédito', 'reuniao', dd(6), '15:00', '16:00', { participantes: ['u2', 'u3'] }),
    A(8, 'Renovar o certificado digital', 'lembrete', dd(9), null, null, {}),
    A(9, 'Conferir a apuração de impostos', 'tarefa', dd(-2), null, null, { situacao: 'feito' }),
    A(10, 'Inventário rotativo do almoxarifado', 'tarefa', dd(4), '07:30', null, { responsavel: 'u4', dono: 'u4', participantes: [] }),
  ];
  DB.agenda_excecoes = [{ id: 'agx1', compromisso_id: 'ag1', empresa_id: E, data: dd(-7 + ((8 - new Date(hoje + 'T12:00:00Z').getUTCDay()) % 7) - 7), acao: 'feito' }];
  window.RPC.agenda_ocorrencia = () => null; window.RPC.agenda_encerrar_repeticao = () => null;
}

// ---------------------------------------------------------------- Emissão de NF-e (SQL 156) — dados fictícios
{
  const hoje = new Date().toISOString().slice(0, 10), dd = (n) => new Date(Date.parse(hoje + 'T12:00:00Z') + n * 864e5).toISOString();
  if (!DB.empresas) DB.empresas = [];
  if (!DB.empresas.some(x => x.id === E)) DB.empresas.push({ id: E, nome: 'PLÁSTICOS EXEMPLO', razao_social: 'PLÁSTICOS EXEMPLO INDÚSTRIA LTDA', cnpj: '11444777000161', ie: '018456723', logradouro: 'Rodovia BR-232, km 100', municipio: 'Bezerros', uf: 'PE', cep: '55660000' });
  DB.nfe_naturezas = [
    { id: 'nat1', empresa_id: E, nome: 'Venda de produção', natureza_operacao: 'VENDA DE PRODUCAO DO ESTABELECIMENTO', tipo_documento: 1, finalidade: 1, cfop_interno: '5101', cfop_interestadual: '6101', icms_cst: '00', icms_aliquota_interna: 20.5, icms_aliquota_inter: null, icms_reducao: 0,
      ipi_cst: '50', ipi_aliquota: 15, ipi_enquadramento: '999', pis_cst: '01', pis_aliquota: 1.65, cofins_cst: '01', cofins_aliquota: 7.6, ibs_cbs_cst: '000', ibs_cbs_classificacao: '000001', cbs_aliquota: 0.9, ibs_uf_aliquota: 0.1, ibs_mun_aliquota: 0, info_complementar: null, ativo: true },
    { id: 'nat2', empresa_id: E, nome: 'Remessa de amostra grátis', natureza_operacao: 'REMESSA DE AMOSTRA GRATIS', tipo_documento: 1, finalidade: 1, cfop_interno: '5911', cfop_interestadual: '6911', icms_cst: '40', icms_aliquota_interna: 0, icms_aliquota_inter: null, icms_reducao: 0,
      ipi_cst: '53', ipi_aliquota: 0, ipi_enquadramento: '999', pis_cst: '08', pis_aliquota: 0, cofins_cst: '08', cofins_aliquota: 0, ibs_cbs_cst: null, ibs_cbs_classificacao: null, cbs_aliquota: 0, ibs_uf_aliquota: 0, ibs_mun_aliquota: 0, info_complementar: null, ativo: true },
    { id: 'nat3', empresa_id: E, nome: 'Devolução de compra', natureza_operacao: 'DEVOLUCAO DE COMPRA PARA INDUSTRIALIZACAO', tipo_documento: 1, finalidade: 4, cfop_interno: '5201', cfop_interestadual: '6201', icms_cst: '00', icms_aliquota_interna: 20.5, icms_aliquota_inter: null, icms_reducao: 0,
      ipi_cst: '99', ipi_aliquota: 0, ipi_enquadramento: '999', pis_cst: '49', pis_aliquota: 0, cofins_cst: '49', cofins_aliquota: 0, ibs_cbs_cst: null, ibs_cbs_classificacao: null, cbs_aliquota: 0, ibs_uf_aliquota: 0, ibs_mun_aliquota: 0, info_complementar: null, ativo: true }];
  DB.nfe_config = [{ empresa_id: E, ambiente: 'homologacao', papeis: ['financeiro'], crt: 3, nome_fantasia: 'PLÁSTICOS EXEMPLO', numero: 'S/N', complemento: null, bairro: 'Distrito Industrial', telefone: '8135550100', serie: '1', natureza_padrao_id: 'nat1',
    modalidade_frete: 0, forma_pagamento: '15', prazos_padrao: [28, 35, 42], info_padrao: 'Mercadoria de produção própria.', pis_cofins_exclui_icms: true, ibs_cbs_exclui_tributos: true, danfe_logo: true, email_copia: 'fiscal@exemplo.com.br', enviar_email_destinatario: true }];
  const dest = (nome, doc, mun, uf) => ({ nome, documento: doc, ie: '112233445', indicador_ie: 1, email: 'compras@exemplo.com.br', logradouro: 'Av. das Indústrias', numero: '1500', bairro: 'Centro', municipio: mun, uf, cep: '60000000', telefone: '8533330000' });
  const it = (cod, desc, q, vu, cfop, al) => ({ produto_id: null, codigo: cod, descricao: desc, ncm: '39201099', unidade: 'KG', quantidade: q, valor_unitario: vu, desconto: 0, cfop, icms_origem: '0', icms_cst: '00', icms_aliquota: al, icms_reducao: 0, ipi_cst: '50', ipi_aliquota: 15, ipi_enquadramento: '999',
    pis_cst: '01', pis_aliquota: 1.65, cofins_cst: '01', cofins_aliquota: 7.6, ibs_cbs_cst: '000', ibs_cbs_classificacao: '000001', cbs_aliquota: 0.9, ibs_uf_aliquota: 0.1, ibs_mun_aliquota: 0, info: '' });
  const N = (id, status, numero, d, itens, total, dias, x = {}) => ({ id: 'nf' + id, empresa_id: E, ambiente: 'homologacao', status, natureza_id: 'nat1', natureza_operacao: 'VENDA DE PRODUCAO DO ESTABELECIMENTO', tipo_documento: 1, finalidade: 1, consumidor_final: false, presenca: 9,
    data_emissao: dd(dias), favorecido_id: null, destinatario: d, itens, transporte: { modalidade: 0, nome: 'TRANSPORTES RÁPIDO LTDA', documento: '19131243000197', volumes: 18, especie: 'BOBINA', peso_liquido: 2400, peso_bruto: 2460 }, valor_frete: 0, valor_seguro: 0, valor_outras: 0,
    duplicatas: [], forma_pagamento: '15', referenciadas: [], info_complementar: 'Mercadoria de produção própria.', totais: {}, valor_total: total, numero, serie: numero ? '1' : null, chave: numero ? '2611' + '11444777000161' + '55001' + String(numero).padStart(9, '0') + '1' + '00000000' + '5' : null,
    protocolo: numero ? '1262600000' + numero : null, erros: [], xml: null, autorizada_em: status === 'autorizada' || status === 'cancelada' ? dd(dias) : null, cartas: [], criado_em: dd(dias), ...x });
  DB.nfe_emissoes = [
    N(1, 'rascunho', null, dest('SUPERMERCADOS BOA COMPRA LTDA', '06990590000123', 'Fortaleza', 'CE'), [it('F-1020', 'FILME PEBD LISO 0,05 X 800 MM', 1500, 13.8, '6101', 12), it('F-2040', 'BOBINA IMPRESSA 4 CORES - PÃO DE FORMA', 900, 21.4, '6101', 12)], 45954, 0),
    N(2, 'erro', null, dest('ATACADO SERTÃO LTDA', '27865757000102', 'Caruaru', 'PE'), [it('F-1020', 'FILME PEBD LISO 0,05 X 800 MM', 800, 13.8, '5101', 20.5)], 12696, -1, { erros: ['Rejeição 233: IE do destinatário não cadastrada'], status_sefaz: '233' }),
    N(3, 'autorizada', '1204', dest('FARMÁCIAS SAÚDE MAIS S.A.', '19131243000197', 'Recife', 'PE'), [it('S-3310', 'SACOLA PERSONALIZADA 30 X 40', 2000, 9.9, '5101', 20.5)], 22770, -1),
    N(4, 'autorizada', '1203', dest('DISTRIBUIDORA NORDESTE LTDA', '33000167000101', 'João Pessoa', 'PB'), [it('F-2040', 'BOBINA IMPRESSA 4 CORES - BISCOITO', 1200, 22.1, '6101', 12)], 30498, -3, { cartas: [{ seq: 1, texto: 'Correção do endereço de entrega', em: dd(-2) }] }),
    N(5, 'cancelada', '1202', dest('TORREFAÇÃO SERRA AZUL LTDA', '45543915000181', 'Garanhuns', 'PE'), [it('F-2051', 'BOBINA IMPRESSA 6 CORES - CAFÉ 500 G', 600, 24.5, '5101', 20.5)], 16905, -5),
    N(6, 'autorizada', '1201', dest('SUPERMERCADOS BOA COMPRA LTDA', '06990590000123', 'Fortaleza', 'CE'), [it('F-1020', 'FILME PEBD LISO 0,05 X 800 MM', 2600, 13.6, '6101', 12)], 40664, -8),
  ];
  window.RPC.nfe_pode = () => true; window.RPC.nfe_naturezas_padrao = () => 0;
}

// ---------------------------------------------------------------- Importação de matéria-prima (SQL 158) — dados fictícios
{
  const hoje = new Date().toISOString().slice(0, 10), dd = (n) => new Date(Date.parse(hoje + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const fv = (id, nome) => { if (!DB.favorecidos.some(f => f.id === id)) DB.favorecidos.push({ id, empresa_id: E, tipo: 'FORNECEDORES', nome, documento: '', ativo: true, tipo_pessoa: 'J', municipio: '', uf: 'EX' }); return id; };
  const X1 = fv('fvx1', 'PETROCHEM EXEMPLO LLC'), X2 = fv('fvx2', 'POLYMERS EXEMPLO CO. LTD'), X3 = fv('fvx3', 'QUÍMICA EXEMPLO S.A.'), DSP = fv('fvx4', 'DESPACHOS ADUANEIROS EXEMPLO LTDA'), AGE = fv('fvx5', 'AGENTE DE CARGAS EXEMPLO LTDA');
  for (const [codigo, descricao] of [['MP-003', 'RESINA PEAD FILME'], ['MP-004', 'RESINA PP HOMOPOLÍMERO']]) if (!DB.produtos.some(p => p.codigo === codigo)) DB.produtos.push({ id: 'pr-' + codigo, empresa_id: E, codigo, descricao, tipo: 'materia_prima', unidade: 'KG', ncm: '39012029', ativo: true, origem: 'manual' });
  const pid = (c) => DB.produtos.find(p => p.codigo === c)?.id || null, conta = DB.contas[0]?.id || null;
  DB.imp_config = [{ empresa_id: E, papeis: ['financeiro', 'diretor', 'compras'], moeda_padrao: 'USD', rateio: 'valor', recupera_icms: true, recupera_ipi: true, recupera_pis_cofins: true, gerar_titulos: true,
    plano_mercadoria_id: null, plano_impostos_id: null, plano_despesas_id: null, plano_bancarias_id: null, centro_custo_id: null, local_id: null, tipo_movimento_id: null, free_time_padrao: 14, dias_aviso_chegada: 7, dias_aviso_cambio: 5, dias_aviso_freetime: 3, avisar: true }];
  DB.imp_ptax = [[0, 5.4018, 5.4012], [-1, 5.3871, 5.3865], [-2, 5.4102, 5.4096], [-3, 5.3954, 5.3948]].map(([d, v, c]) => ({ moeda: 'USD', data: dd(d), venda: v, compra: c, fonte: 'Banco Central (PTAX)' }))
    .concat([{ moeda: 'EUR', data: dd(0), venda: 6.2431, compra: 6.2419, fonte: 'Banco Central (PTAX)' }]);
  const P = (n, status, fav, ref, x = {}) => ({ id: 'imp' + n, empresa_id: E, numero: n, referencia: ref, favorecido_id: fav, pais_origem: 'Estados Unidos', incoterm: 'FOB', moeda: 'USD', taxa_prevista: 5.4, taxa_di: null, modal: 'maritimo',
    local_embarque: 'Houston', local_destino: 'Porto de Suape', status, data_pedido: null, embarque_previsto: null, data_embarque: null, chegada_prevista: null, data_chegada: null, data_registro: null, data_desembaraco: null, data_recebimento: null,
    data_encerramento: null, proforma: 'PF-' + (2200 + n), invoice: null, conhecimento: null, navio: null, containers: null, declaracao: null, canal: null, despachante_id: DSP, agente_id: AGE, free_time_dias: 14, data_devolucao_container: null,
    peso_liquido: null, peso_bruto: null, rateio: null, estimativa: {}, pedido_id: null, nfe_nota_id: null, observacao: null, motivo_cancelamento: null, criado_em: dd(-60), ...x });
  DB.imp_processos = [
    P(6, 'negociacao', X2, 'RFQ-0931', { pais_origem: 'China', local_embarque: 'Ningbo', incoterm: 'CIF', embarque_previsto: dd(25) }),
    P(5, 'pedido', X1, 'PO-7812', { data_pedido: dd(-6), embarque_previsto: dd(12), chegada_prevista: dd(40) }),
    P(4, 'embarcado', X1, 'PO-7790', { data_pedido: dd(-48), data_embarque: dd(-21), chegada_prevista: dd(6), invoice: 'INV-55871', conhecimento: 'HLCUHOU2611047', navio: 'MV ATLÂNTICO EXEMPLO', containers: 'HLXU 310447-2 · HLXU 310448-8' }),
    P(3, 'chegada', X3, 'OC-4410', { pais_origem: 'Argentina', local_embarque: 'Buenos Aires', incoterm: 'CFR', data_pedido: dd(-40), data_embarque: dd(-19), chegada_prevista: dd(-10), data_chegada: dd(-12), data_devolucao_container: dd(2),
      invoice: 'FC-A-00098213', conhecimento: 'MEDUBA4471902', navio: 'MSC EXEMPLO', containers: 'MSCU 771204-5' }),
    P(2, 'desembaracado', X1, 'PO-7744', { data_pedido: dd(-75), data_embarque: dd(-47), chegada_prevista: dd(-20), data_chegada: dd(-19), data_registro: dd(-12), data_desembaraco: dd(-3), data_devolucao_container: dd(-5), taxa_di: 5.38,
      invoice: 'INV-55102', conhecimento: 'HLCUHOU2609981', navio: 'MV NORDESTE EXEMPLO', containers: 'HLXU 298811-0 · HLXU 298812-6', declaracao: '26/1840377-2', canal: 'verde', peso_liquido: 50000, peso_bruto: 50900,
      estimativa: { taxa: 5.4, frete: 4200, seguro: 310, siscomex: 154.23, afrmm_pct: 8, despesas: 14500 } }),
    P(1, 'encerrado', X1, 'PO-7701', { data_pedido: dd(-150), data_embarque: dd(-120), chegada_prevista: dd(-95), data_chegada: dd(-96), data_registro: dd(-90), data_desembaraco: dd(-86), data_recebimento: dd(-84), data_encerramento: dd(-70), taxa_di: 5.29,
      invoice: 'INV-54310', conhecimento: 'HLCUHOU2606120', declaracao: '26/1422915-0', canal: 'verde' }),
  ];
  const I = (id, p, cod, desc, ncm, q, vu, x = {}) => ({ id, empresa_id: E, processo_id: 'imp' + p, produto_id: pid(cod), descricao: desc, ncm, unidade: 'KG', quantidade: q, valor_unitario: vu, peso_liquido: null,
    aliq_ii: 12.6, aliq_ipi: 0, aliq_pis: 2.1, aliq_cofins: 9.65, aliq_icms: 18, lote: null, qtd_recebida: 0, custo_unitario: null, ordem: +id.slice(-1), ...x });
  DB.imp_itens = [
    I('ii61', 6, 'MP-002', 'MASTERBATCH BRANCO 70% TiO2', '32061910', 12000, 2.35, { aliq_ipi: 5 }),
    I('ii51', 5, 'MP-001', 'RESINA PEBD LINEAR BUTENO', '39011010', 48000, 1.18),
    I('ii41', 4, 'MP-001', 'RESINA PEBD LINEAR BUTENO', '39011010', 50000, 1.21), I('ii42', 4, 'MP-003', 'RESINA PEAD FILME', '39012029', 25000, 1.16),
    I('ii31', 3, 'MP-004', 'RESINA PP HOMOPOLÍMERO', '39021020', 26000, 1.09, { aliq_ii: 0 }),
    I('ii21', 2, 'MP-001', 'RESINA PEBD LINEAR BUTENO', '39011010', 40000, 1.2), I('ii22', 2, 'MP-002', 'MASTERBATCH BRANCO 70% TiO2', '32061910', 10000, 2.3, { aliq_ipi: 5 }),
    I('ii11', 1, 'MP-001', 'RESINA PEBD LINEAR BUTENO', '39011010', 50000, 1.15, { qtd_recebida: 50000, custo_unitario: 6.9412, lote: 'LT-54310' }),
  ];
  const C = (id, p, tipo, v, venc, status, x = {}) => ({ id, empresa_id: E, processo_id: 'imp' + p, tipo, valor_moeda: v, vencimento: venc, status, contrato: null, banco: null, data_contratacao: null, taxa: null, data_liquidacao: null, valor_brl: null, conta_id: null, lancamento_id: null, observacao: null, criado_em: dd(-30), ...x });
  DB.imp_cambios = [
    C('ic51', 5, 'adiantamento', 16992, dd(3), 'previsto'), C('ic52', 5, 'saldo', 39648, dd(45), 'previsto'),
    C('ic41', 4, 'adiantamento', 26850, dd(-45), 'liquidado', { contrato: 'CC-2611-0144', banco: 'BANCO ALFA', data_contratacao: dd(-46), taxa: 5.31, data_liquidacao: dd(-45), valor_brl: 142573.5, conta_id: conta }),
    C('ic42', 4, 'saldo', 62650, dd(14), 'contratado', { contrato: 'CC-2611-0207', banco: 'BANCO ALFA', data_contratacao: dd(-4), taxa: 5.39 }),
    C('ic31', 3, 'saldo', 28340, dd(20), 'previsto'),
    C('ic21', 2, 'adiantamento', 21300, dd(-72), 'liquidado', { contrato: 'CC-2609-0098', banco: 'BANCO ALFA', data_contratacao: dd(-73), taxa: 5.27, data_liquidacao: dd(-72), valor_brl: 112251, conta_id: conta }),
    C('ic22', 2, 'saldo', 49700, dd(-10), 'liquidado', { contrato: 'CC-2611-0031', banco: 'BANCO ALFA', data_contratacao: dd(-14), taxa: 5.42, data_liquidacao: dd(-10), valor_brl: 269374, conta_id: conta }),
    C('ic11', 1, 'saldo', 57500, dd(-80), 'liquidado', { contrato: 'CC-2608-0412', banco: 'BANCO ALFA', data_contratacao: dd(-82), taxa: 5.33, data_liquidacao: dd(-80), valor_brl: 306475, conta_id: conta }),
  ];
  const D2 = (id, cat, v, x = {}) => ({ id, empresa_id: E, processo_id: 'imp2', item_id: null, categoria: cat, descricao: null, favorecido_id: null, documento: null, valor: v, valor_moeda: null, taxa: null, vencimento: dd(-12), pago: true, data_pagamento: dd(-12), conta_id: conta,
    compoe_custo: !['icms', 'ipi', 'pis', 'cofins', 'bancaria', 'demurrage', 'multa'].includes(cat), lancamento_id: null, criado_em: dd(-12), ...x });
  DB.imp_despesas = [
    D2('id21', 'frete_internacional', 22596, { valor_moeda: 4200, taxa: 5.38, favorecido_id: AGE, documento: 'BL HLCUHOU2609981', vencimento: dd(-18), data_pagamento: dd(-18) }), D2('id22', 'seguro', 1667.8, { valor_moeda: 310, taxa: 5.38, vencimento: dd(-18), data_pagamento: dd(-18) }),
    D2('id23', 'ii', 50538.28, { documento: '26/1840377-2' }), D2('id24', 'ipi', 7005.71, { documento: '26/1840377-2' }), D2('id25', 'pis', 8423.05, { documento: '26/1840377-2' }), D2('id26', 'cofins', 38705.91, { documento: '26/1840377-2' }),
    D2('id27', 'icms', 111950.42, { documento: '26/1840377-2' }), D2('id28', 'siscomex', 154.23, { documento: '26/1840377-2' }), D2('id29', 'afrmm', 1807.68, { documento: '26/1840377-2' }),
    D2('id2a', 'capatazia', 3980, { favorecido_id: AGE, vencimento: dd(-8), data_pagamento: dd(-8) }), D2('id2b', 'armazenagem', 2640, { vencimento: dd(-3), pago: false, data_pagamento: null, conta_id: null }),
    D2('id2c', 'despachante', 2900, { favorecido_id: DSP, documento: 'NFS-e 4471', vencimento: dd(4), pago: false, data_pagamento: null, conta_id: null }),
    D2('id2d', 'frete_interno', 5200, { descricao: 'Suape → fábrica, 2 contêineres', vencimento: dd(7), pago: false, data_pagamento: null, conta_id: null }),
    D2('id2e', 'demurrage', 1850, { descricao: '5 dias além do prazo livre', vencimento: dd(10), pago: false, data_pagamento: null, conta_id: null }), D2('id2f', 'bancaria', 480, { descricao: 'tarifas dos dois contratos', vencimento: dd(-10), data_pagamento: dd(-10) }),
  ];
  DB.imp_eventos = [['negociacao', -82], ['pedido', -75], ['producao', -68], ['embarcado', -47], ['chegada', -19], ['registro', -12], ['desembaracado', -3]].map(([etapa, d], i) => ({ id: 'ie' + i, empresa_id: E, processo_id: 'imp2', etapa, data: dd(d), texto: null, em: dd(d) + 'T14:20:00Z' }));
  DB.imp_anexos = [['proforma', 'PF-2202.pdf'], ['invoice', 'INV-55102.pdf'], ['packing', 'Packing list INV-55102.pdf'], ['conhecimento', 'BL HLCUHOU2609981.pdf'], ['declaracao', 'Extrato DI 26-1840377-2.pdf'], ['cambio', 'Contrato CC-2609-0098.pdf']]
    .map(([tipo, nome], i) => ({ id: 'ia' + i, empresa_id: E, processo_id: 'imp2', tipo, nome, caminho: `${E}/imp2/${nome}`, tamanho: 180000, em: dd(-70 + i * 10) + 'T10:00:00Z' }));
  // importação por meio de terceiro (SQL 159): o intermediário importa e a empresa repassa reais
  const INT = fv('fvx6', 'RESINAS DO NORTE EXEMPLO LTDA');
  for (const x of DB.imp_processos) { x.modalidade = 'direta'; x.intermediario_id = null; x.total_informado_brl = null; }
  DB.imp_processos.unshift(P(7, 'embarcado', X1, 'PO-7830', { modalidade: 'terceiro', intermediario_id: INT, total_informado_brl: 820000, incoterm: 'CFR', taxa_prevista: 5.6, local_destino: 'Manaus', data_pedido: dd(-55), data_embarque: dd(-30),
    chegada_prevista: dd(9), conhecimento: 'HLCUHOU2610555', navio: 'MV AMAZONAS EXEMPLO', despachante_id: null, agente_id: null, observacao: 'Nota fiscal de entrada será emitida pelo intermediário.' }));
  DB.imp_itens.push(I('ii7a', 7, 'MP-003', 'RESINA PEBDL FILME', '39014000', 40000, 1.2, { ordem: 1 }), I('ii7b', 7, 'MP-004', 'RESINA PEBD COM ADITIVOS', '39011030', 60000, 1.5, { ordem: 2 }));
  DB.imp_repasses = [
    { id: 'ir1', empresa_id: E, processo_id: 'imp7', credito_id: 'cr-imp1', lancamento_id: 'l-imp1', data: dd(-52), valor: 150000, valor_moeda: 30000, taxa: 5, confirmado: true, observacao: 'antecipação de 20% ao exportador', criado_em: dd(-52) },
    { id: 'ir2', empresa_id: E, processo_id: 'imp7', credito_id: 'cr-imp2', lancamento_id: 'l-imp2', data: dd(-1), valor: 180000, valor_moeda: null, taxa: null, confirmado: true, observacao: null, criado_em: dd(-1) },
    { id: 'ir3', empresa_id: E, processo_id: 'imp7', credito_id: null, lancamento_id: null, data: null, valor: 50000, valor_moeda: null, taxa: null, confirmado: false, observacao: 'informado pelo intermediário; falta o comprovante', criado_em: dd(0) },
  ];
  DB.imp_despesas.push(...[['taxa_bl', 'liberação do conhecimento', 8000], ['siscomex', null, 192.79], ['suframa', null, 340], ['frete_interno', 'porto → fábrica, 4 contêineres', 4500], ['armazenagem', null, 12000], ['despachante', null, 680]]
    .map(([categoria, descricao, valor], i) => ({ id: 'id7' + i, empresa_id: E, processo_id: 'imp7', item_id: null, categoria, descricao, favorecido_id: null, documento: null, valor, valor_moeda: null, taxa: null, vencimento: dd(9), pago: false, data_pagamento: null, conta_id: null, compoe_custo: true, lancamento_id: null })));
  window.RPC.imp_adiantamentos_livres = () => [{ id: 'cr-imp3', data: dd(0), valor: 90000, descricao: 'ADIANTAMENTO FORNECEDOR: RESINAS DO NORTE EXEMPLO LTDA', conta: DB.contas[0]?.nome || 'BANCO EXEMPLO', pago: true }];
  window.RPC.imp_pode = () => true; window.RPC.imp_receber = () => ({ movimentos: 2, registrados: 0, faltam: 0 }); window.RPC.imp_ptax_gravar = () => 0;
}

// ---------------------------------------------------------------- RMA da recuperação judicial (SQL 162) — dados fictícios
{
  const DOCS = [['01', 'Departamento Contábil', 'Balancete de verificação mensal (PDF e Excel)', 'Balancete', 'anexo', 'contab/balancete', ['pdf', 'xlsx'], 'O balancete oficial vem da contabilidade. Anexe o PDF e a planilha do mês.'],
    ['02', 'Departamento Contábil', 'Demonstração de Resultado do Exercício (DRE)', 'DRE', 'anexo', 'contab/dre', ['pdf'], 'DRE contábil do mês, emitida pela contabilidade.'],
    ['03', 'Departamento Contábil', 'Balanço patrimonial (quando encerrado o período)', 'Balanco_Patrimonial', 'anexo', 'contab/balanco', ['pdf'], 'Só nos meses em que há balanço encerrado.'],
    ['04', 'Departamento Financeiro', 'Fluxo de caixa', 'Fluxo_de_Caixa', 'fluxo_caixa', 'fluxo-mensal', ['pdf', 'xlsx'], 'Gerado pela plataforma: entradas e saídas pagas no mês e saldo das contas.'],
    ['05', 'Departamento Financeiro', 'Conciliações bancárias', 'Conciliacao_Bancaria', 'anexo', 'conciliacao', ['pdf'], 'Uma por conta: saldo do extrato × saldo da plataforma no último dia do mês.'],
    ['06', 'Departamento Financeiro', 'Extratos bancários completos de todas as contas de titularidade da recuperanda', 'Extratos_Bancarios', 'extrato_conta', 'fechamento', ['pdf'], 'Gerado ao fechar o banco no Fechamento do Mês: extrato conciliado de cada conta, com o saldo conferido.'],
    ['07', 'Departamento Financeiro', 'Relatórios de contas a pagar e a receber', 'Contas_a_Pagar_e_Receber', 'titulos', 'contas', ['pdf', 'xlsx'], 'Gerado pela plataforma: títulos em aberto no último dia do mês.'],
    ['08', 'Departamento Financeiro', 'Relatório de faturamento mensal', 'Faturamento_Mensal', 'faturamento', 'notas', ['pdf', 'xlsx'], 'Gerado pela plataforma a partir das notas de saída do mês.'],
    ['09', 'Relatórios', 'Relação de notas fiscais emitidas', 'Notas_Fiscais_Emitidas', 'notas_emitidas', 'notas', ['pdf', 'xlsx'], 'Gerado pela plataforma: todas as notas emitidas no mês.'],
    ['10', 'Relatórios', 'Relatório de produção e/ou vendas', 'Producao_e_Vendas', 'vendas', 'producao', ['pdf', 'xlsx'], 'Gerado pela plataforma: vendas do mês por cliente.'],
    ['11', 'Relatórios', 'Relatório de estoque, quando aplicável', 'Estoque', 'anexo', 'estoque', ['pdf'], 'Posição do estoque no último dia do mês.'],
    ['12', 'Relatórios', 'Relação de contratos firmados, alterados ou rescindidos no período', 'Contratos_do_Periodo', 'contratos', 'contratos', ['pdf', 'xlsx'], 'Gerado pela plataforma a partir de Cadastros › Contratos.'],
    ['13', 'Geral', 'Relação atualizada de processos judiciais e administrativos', 'Processos_Judiciais', 'anexo', null, ['pdf'], 'Relação fornecida pelo jurídico.'],
    ['14', 'Geral', 'Informações sobre constrições judiciais eventualmente existentes', 'Constricoes_Judiciais', 'anexo', null, ['pdf'], 'Bloqueios, penhoras e arrestos do mês.']];
  DB.rma_config = [{ empresa_id: E, ativo: true, papeis: ['financeiro', 'diretor'], sigla: 'EXEMPLO', processo: '0001234-56.2026.8.17.0001', vara: 'Vara Regional Empresarial', escritorio: 'Escritório Exemplo Advogados', contato_nome: 'Dra. Marina Exemplo',
    contato_email: 'rma@exemplo.adv.br', mes_inicio: '2026-04-01', dia_entrega: 20, dias_aviso: 5, avisar: true, auto_extrato: true, auto_relatorios: true, contas_fora: [] }];
  DB.rma_documentos = DOCS.map(([codigo, grupo, nome, arquivo, fonte, tela, formatos, orientacao], i) => ({ id: 'rd' + codigo, empresa_id: E, codigo, grupo, nome, arquivo, fonte, tela, formatos, obrigatorio: true, orientacao, ordem: (i + 1) * 10, ativo: true }));
  const MS = ['2026-04-01', '2026-05-01', '2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01'], prazo = (m) => { const a = +m.slice(0, 4), x = +m.slice(5, 7); return `${x === 12 ? a + 1 : a}-${String(x === 12 ? 1 : x + 1).padStart(2, '0')}-20`; };
  DB.rma_meses = MS.map((mes, i) => ({ empresa_id: E, mes, prazo: prazo(mes), status: i < 5 ? 'enviado' : 'aberto', enviado_em: i < 5 ? prazo(mes).slice(0, 8) + '18T15:30:00Z' : null, enviado_por: null, protocolo: i < 5 ? `E-mail de 18/${prazo(mes).slice(5, 7)}/2026, 15h30` : null, comentario: null }));
  DB.rma_entregas = []; DB.rma_arquivos = [];
  const prontosOut = new Set(['06']);
  for (const mes of MS) for (const d of DB.rma_documentos) {
    const out = mes === '2026-10-01', na = d.codigo === '03' || (d.codigo === '14' && !out), pronto = !na && (!out || prontosOut.has(d.codigo)), id = `re${mes.slice(5, 7)}${d.codigo}`;
    DB.rma_entregas.push({ id, empresa_id: E, mes, documento_id: d.id, status: na ? 'nao_aplica' : pronto ? 'pronto' : 'pendente', justificativa: na ? (d.codigo === '03' ? 'Sem balanço encerrado no mês.' : 'Sem constrições judiciais no período.') : null, observacao: null });
    const CT = DB.contas.filter(c => c.ativo !== false).slice(0, out ? 2 : 99);
    if (pronto) for (const ext of d.codigo === '06' ? CT.map(() => 'pdf') : d.formatos) { const seq = DB.rma_arquivos.filter(a => a.entrega_id === id).length, nome = d.codigo === '06' ? `EXEMPLO_RMA_${mes.slice(0, 7)}_06_Extrato_${CT[seq].nome.replace(/\s+/g, '_')}.pdf` : `EXEMPLO_RMA_${mes.slice(0, 7)}_${d.codigo}_${d.arquivo}.${ext}`;
      DB.rma_arquivos.push({ id: `ra${id}${seq}`, conta_id: d.codigo === '06' ? CT[seq].id : null, empresa_id: E, entrega_id: id, nome, caminho: `${E}/${mes.slice(0, 7)}/${nome}`, tamanho: 90000, origem: d.fonte === 'anexo' ? 'anexo' : 'gerado', em: prazo(mes).slice(0, 8) + '12T10:00:00Z' }); }
  }
  DB.rma_comentarios = [['re1006', 'Extratos do Banco Alfa e do Banco Beta conferidos com o banco.', 'Ana Financeiro', '2026-11-10T14:12:00Z'], ['re1006', 'Falta fechar o Caixa para liberar os demais relatórios.', 'Ana Financeiro', '2026-11-12T09:40:00Z'],
    ['re1001', 'Balancete pedido à contabilidade em 05/11; prometido para o dia 18.', 'Carlos Diretor', '2026-11-05T16:05:00Z']].map(([entrega_id, texto, por_nome, em], i) => ({ id: 'rc' + i, empresa_id: E, entrega_id, texto, por: null, por_nome, em }));
  DB.contas_travas = DB.contas.filter(c => c.ativo !== false).map((c, i) => ({ id: 'tv' + i, empresa_id: E, conta_id: c.id, ate: i < 2 ? '2026-10-31' : '2026-09-30', saldo_banco: null, saldo_sistema: null, observacao: 'conciliado e batendo', ativo: true, criado_em: '2026-11-10T14:00:00Z' }));
  window.RPC.rma_pode = () => true; window.RPC.rma_abrir_mes = () => 14; window.RPC.rma_enviar = () => null; window.RPC.rma_reabrir = () => null; window.RPC.rma_documentos_padrao = () => 13;
}

// Tabelas oficiais de classificação do IBS/CBS (SQL 171): recorte da base da Receita para as figuras
DB.rtc_base = [{"id":1,"fonte":"github.com/ReceitaFederal/calculadora-rtc-regime-regular","commit":"150cccb","linhas":{"cst":18,"classtrib":164,"ncm":981,"excecoes":76},"calculadora":"1.6.0","versao_base":"V0059","carregada_em":"2026-11-19T11:49:15.47333-03:00"}];
DB.rtc_cst = [{"cst":"000","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Tributação integral","diferimento":false,"grupo_ibscbs":true},{"cst":"010","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Tributação com alíquotas uniformes","diferimento":false,"grupo_ibscbs":true},{"cst":"011","fim":null,"inicio":"2026-01-01","reducao":true,"descricao":"Tributação com alíquotas uniformes reduzidas","diferimento":false,"grupo_ibscbs":true},{"cst":"200","fim":null,"inicio":"2026-01-01","reducao":true,"descricao":"Alíquota reduzida","diferimento":false,"grupo_ibscbs":true},{"cst":"220","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Alíquota fixa","diferimento":false,"grupo_ibscbs":true},{"cst":"221","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Alíquota fixa proporcional","diferimento":false,"grupo_ibscbs":true},{"cst":"222","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Redução de Base de Cálculo","diferimento":false,"grupo_ibscbs":true},{"cst":"400","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Isenção","diferimento":false,"grupo_ibscbs":false},{"cst":"410","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Imunidade e não incidência","diferimento":false,"grupo_ibscbs":false},{"cst":"510","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Diferimento","diferimento":true,"grupo_ibscbs":true},{"cst":"515","fim":null,"inicio":"2026-01-01","reducao":true,"descricao":"Diferimento com redução de alíquota","diferimento":true,"grupo_ibscbs":true},{"cst":"550","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Suspensão","diferimento":false,"grupo_ibscbs":true},{"cst":"620","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Tributação monofásica","diferimento":false,"grupo_ibscbs":false},{"cst":"800","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Transferência de crédito","diferimento":false,"grupo_ibscbs":false},{"cst":"810","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Ajustes de IBS na ZFM","diferimento":false,"grupo_ibscbs":false},{"cst":"811","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Ajustes","diferimento":false,"grupo_ibscbs":false},{"cst":"820","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Tributação em documento específico","diferimento":false,"grupo_ibscbs":false},{"cst":"830","fim":null,"inicio":"2026-01-01","reducao":false,"descricao":"Exclusão de base de cálculo","diferimento":false,"grupo_ibscbs":true}];
DB.rtc_classtrib = [{"cst":"000","fim":null,"anexo":null,"codigo":"000001","inicio":"2026-01-01","modelos":[55,57,62,63,65,66,67,75,76,83,91,95,96],"red_cbs":0,"descricao":"Situações tributadas integralmente pelo IBS e CBS.","fundamento":"LC 214/2025","red_ibs_uf":0,"red_ibs_mun":0,"nomenclatura":"NBS ou NCM","atualizado_em":"2025-12-15","tipo_aliquota":"Padrão","credito_antecedente":"Manutenção","credito_adquirente_cbs":true,"credito_adquirente_ibs":true,"credito_presumido_adquirente":false,"credito_presumido_fornecedor":false},{"cst":"200","fim":null,"anexo":"1","codigo":"200003","inicio":"2026-01-01","modelos":[55,65,96],"red_cbs":100,"descricao":"Vendas de produtos destinados à alimentação humana (Anexo I)","fundamento":"Art. 125","red_ibs_uf":100,"red_ibs_mun":100,"nomenclatura":"NCM","atualizado_em":"2025-12-15","tipo_aliquota":"Padrão","credito_antecedente":"Manutenção","credito_adquirente_cbs":false,"credito_adquirente_ibs":false,"credito_presumido_adquirente":false,"credito_presumido_fornecedor":false},{"cst":"200","fim":null,"anexo":"7","codigo":"200034","inicio":"2026-01-01","modelos":[55,65,96],"red_cbs":60,"descricao":"Fornecimento dos alimentos destinados ao consumo humano (Anexo VII)","fundamento":"Art. 135","red_ibs_uf":60,"red_ibs_mun":60,"nomenclatura":"NCM","atualizado_em":"2025-12-15","tipo_aliquota":"Padrão","credito_antecedente":"Manutenção","credito_adquirente_cbs":true,"credito_adquirente_ibs":true,"credito_presumido_adquirente":false,"credito_presumido_fornecedor":false},{"cst":"410","fim":null,"anexo":null,"codigo":"410999","inicio":"2026-01-01","modelos":[55,57,62,63,65,66,67,75,76,77,83,91,93,96],"red_cbs":0,"descricao":"Operações não onerosas sem previsão de tributação, não especificadas anteriormente","fundamento":"Art. 4º, § 1º","red_ibs_uf":0,"red_ibs_mun":0,"nomenclatura":"NBS ou NCM","atualizado_em":"2025-12-15","tipo_aliquota":"Sem alíquota","credito_antecedente":"Manutenção","credito_adquirente_cbs":false,"credito_adquirente_ibs":false,"credito_presumido_adquirente":false,"credito_presumido_fornecedor":false},{"cst":"510","fim":null,"anexo":"90281","codigo":"510001","inicio":"2026-01-01","modelos":[55,66,96],"red_cbs":0,"descricao":"Operações, sujeitas a diferimento, com energia elétrica, relativas à importação, geração, comercialização, distribuição e transmissão","fundamento":"Art. 28, § 1º","red_ibs_uf":0,"red_ibs_mun":0,"nomenclatura":"NCM","atualizado_em":"2026-01-23","tipo_aliquota":"Padrão","credito_antecedente":"Manutenção","credito_adquirente_cbs":false,"credito_adquirente_ibs":false,"credito_presumido_adquirente":false,"credito_presumido_fornecedor":false},{"cst":"620","fim":null,"anexo":"91726","codigo":"620006","inicio":"2026-01-01","modelos":[55,65],"red_cbs":0,"descricao":"Tributação monofásica sobre combustíveis cobrada anteriormente","fundamento":"Art. 180","red_ibs_uf":0,"red_ibs_mun":0,"nomenclatura":"NCM","atualizado_em":"2026-04-15","tipo_aliquota":"Uniforme setorial","credito_antecedente":"Manutenção","credito_adquirente_cbs":true,"credito_adquirente_ibs":true,"credito_presumido_adquirente":false,"credito_presumido_fornecedor":false}];
DB.rtc_classtrib_ncm = [{"id":1,"fim":null,"ncm":"100620","codigo":"200003","inicio":"2026-01-01"},{"id":2,"fim":null,"ncm":"100630","codigo":"200003","inicio":"2026-01-01"},{"id":3,"fim":null,"ncm":"10064000","codigo":"200003","inicio":"2026-01-01"},{"id":4,"fim":null,"ncm":"04011010","codigo":"200003","inicio":"2026-01-01"},{"id":5,"fim":null,"ncm":"04011090","codigo":"200003","inicio":"2026-01-01"},{"id":6,"fim":null,"ncm":"04012010","codigo":"200003","inicio":"2026-01-01"},{"id":7,"fim":null,"ncm":"04012090","codigo":"200003","inicio":"2026-01-01"},{"id":8,"fim":null,"ncm":"04014010","codigo":"200003","inicio":"2026-01-01"},{"id":9,"fim":null,"ncm":"04015010","codigo":"200003","inicio":"2026-01-01"},{"id":10,"fim":null,"ncm":"04021010","codigo":"200003","inicio":"2026-01-01"},{"id":11,"fim":null,"ncm":"04021090","codigo":"200003","inicio":"2026-01-01"},{"id":12,"fim":null,"ncm":"04022110","codigo":"200003","inicio":"2026-01-01"},{"id":13,"fim":null,"ncm":"04022120","codigo":"200003","inicio":"2026-01-01"},{"id":14,"fim":null,"ncm":"04022910","codigo":"200003","inicio":"2026-01-01"},{"id":15,"fim":null,"ncm":"04022920","codigo":"200003","inicio":"2026-01-01"},{"id":16,"fim":null,"ncm":"19011010","codigo":"200003","inicio":"2026-01-01"},{"id":17,"fim":null,"ncm":"19011090","codigo":"200003","inicio":"2026-01-01"},{"id":18,"fim":null,"ncm":"21069090","codigo":"200003","inicio":"2026-01-01"},{"id":19,"fim":null,"ncm":"04051000","codigo":"200003","inicio":"2026-01-01"},{"id":20,"fim":null,"ncm":"15171000","codigo":"200003","inicio":"2026-01-01"},{"id":21,"fim":null,"ncm":"07133319","codigo":"200003","inicio":"2026-01-01"},{"id":22,"fim":null,"ncm":"07133329","codigo":"200003","inicio":"2026-01-01"},{"id":23,"fim":null,"ncm":"07133399","codigo":"200003","inicio":"2026-01-01"},{"id":24,"fim":null,"ncm":"07133590","codigo":"200003","inicio":"2026-01-01"},{"id":25,"fim":null,"ncm":"0901","codigo":"200003","inicio":"2026-01-01"},{"id":26,"fim":null,"ncm":"21011","codigo":"200003","inicio":"2026-01-01"},{"id":27,"fim":null,"ncm":"15132120","codigo":"200003","inicio":"2026-01-01"},{"id":28,"fim":null,"ncm":"11062000","codigo":"200003","inicio":"2026-01-01"},{"id":29,"fim":null,"ncm":"19030000","codigo":"200003","inicio":"2026-01-01"},{"id":30,"fim":null,"ncm":"11022000","codigo":"200003","inicio":"2026-01-01"},{"id":31,"fim":null,"ncm":"11031300","codigo":"200003","inicio":"2026-01-01"},{"id":32,"fim":null,"ncm":"11041900","codigo":"200003","inicio":"2026-01-01"},{"id":33,"fim":null,"ncm":"11042300","codigo":"200003","inicio":"2026-01-01"},{"id":34,"fim":null,"ncm":"11010010","codigo":"200003","inicio":"2026-01-01"},{"id":35,"fim":null,"ncm":"17011400","codigo":"200003","inicio":"2026-01-01"},{"id":36,"fim":null,"ncm":"17019900","codigo":"200003","inicio":"2026-01-01"},{"id":37,"fim":null,"ncm":"19021","codigo":"200003","inicio":"2026-01-01"},{"id":38,"fim":null,"ncm":"19059090","codigo":"200003","inicio":"2026-01-01"},{"id":39,"fim":null,"ncm":"19012010","codigo":"200003","inicio":"2026-01-01"},{"id":40,"fim":null,"ncm":"19012090","codigo":"200003","inicio":"2026-01-01"},{"id":41,"fim":null,"ncm":"11041200","codigo":"200003","inicio":"2026-01-01"},{"id":42,"fim":null,"ncm":"11042200","codigo":"200003","inicio":"2026-01-01"},{"id":43,"fim":null,"ncm":"11029000","codigo":"200003","inicio":"2026-01-01"},{"id":44,"fim":null,"ncm":"0201","codigo":"200003","inicio":"2026-01-01"},{"id":45,"fim":null,"ncm":"0202","codigo":"200003","inicio":"2026-01-01"},{"id":46,"fim":null,"ncm":"02061000","codigo":"200003","inicio":"2026-01-01"},{"id":47,"fim":null,"ncm":"02062","codigo":"200003","inicio":"2026-01-01"},{"id":48,"fim":null,"ncm":"0203","codigo":"200003","inicio":"2026-01-01"},{"id":49,"fim":null,"ncm":"02063000","codigo":"200003","inicio":"2026-01-01"},{"id":50,"fim":null,"ncm":"02064","codigo":"200003","inicio":"2026-01-01"},{"id":51,"fim":null,"ncm":"020910","codigo":"200003","inicio":"2026-01-01"},{"id":52,"fim":null,"ncm":"02101","codigo":"200003","inicio":"2026-01-01"},{"id":53,"fim":null,"ncm":"0204","codigo":"200003","inicio":"2026-01-01"},{"id":54,"fim":null,"ncm":"02109920","codigo":"200003","inicio":"2026-01-01"},{"id":55,"fim":null,"ncm":"02109990","codigo":"200003","inicio":"2026-01-01"},{"id":56,"fim":null,"ncm":"02068000","codigo":"200003","inicio":"2026-01-01"},{"id":57,"fim":null,"ncm":"02069000","codigo":"200003","inicio":"2026-01-01"},{"id":58,"fim":null,"ncm":"0207","codigo":"200003","inicio":"2026-01-01"},{"id":59,"fim":null,"ncm":"0207","codigo":"200003","inicio":"2026-01-01"},{"id":60,"fim":null,"ncm":"02099000","codigo":"200003","inicio":"2026-01-01"},{"id":61,"fim":null,"ncm":"0210991","codigo":"200003","inicio":"2026-01-01"},{"id":62,"fim":null,"ncm":"0302","codigo":"200003","inicio":"2026-01-01"},{"id":63,"fim":null,"ncm":"0302","codigo":"200003","inicio":"2026-01-01"},{"id":64,"fim":null,"ncm":"0302","codigo":"200003","inicio":"2026-01-01"},{"id":65,"fim":null,"ncm":"0302","codigo":"200003","inicio":"2026-01-01"},{"id":66,"fim":null,"ncm":"0302","codigo":"200003","inicio":"2026-01-01"},{"id":67,"fim":null,"ncm":"0302","codigo":"200003","inicio":"2026-01-01"},{"id":68,"fim":null,"ncm":"0303","codigo":"200003","inicio":"2026-01-01"},{"id":69,"fim":null,"ncm":"0303","codigo":"200003","inicio":"2026-01-01"},{"id":70,"fim":null,"ncm":"0303","codigo":"200003","inicio":"2026-01-01"},{"id":71,"fim":null,"ncm":"0303","codigo":"200003","inicio":"2026-01-01"},{"id":72,"fim":null,"ncm":"0303","codigo":"200003","inicio":"2026-01-01"},{"id":73,"fim":null,"ncm":"0303","codigo":"200003","inicio":"2026-01-01"},{"id":74,"fim":null,"ncm":"0304","codigo":"200003","inicio":"2026-01-01"},{"id":75,"fim":null,"ncm":"0304","codigo":"200003","inicio":"2026-01-01"},{"id":76,"fim":null,"ncm":"0304","codigo":"200003","inicio":"2026-01-01"},{"id":77,"fim":null,"ncm":"0304","codigo":"200003","inicio":"2026-01-01"},{"id":78,"fim":null,"ncm":"0304","codigo":"200003","inicio":"2026-01-01"},{"id":79,"fim":null,"ncm":"04061010","codigo":"200003","inicio":"2026-01-01"},{"id":80,"fim":null,"ncm":"04061090","codigo":"200003","inicio":"2026-01-01"},{"id":81,"fim":null,"ncm":"04062000","codigo":"200003","inicio":"2026-01-01"},{"id":82,"fim":null,"ncm":"04069010","codigo":"200003","inicio":"2026-01-01"},{"id":83,"fim":null,"ncm":"04069020","codigo":"200003","inicio":"2026-01-01"},{"id":84,"fim":null,"ncm":"04069030","codigo":"200003","inicio":"2026-01-01"},{"id":85,"fim":null,"ncm":"25010020","codigo":"200003","inicio":"2026-01-01"},{"id":86,"fim":null,"ncm":"25010090","codigo":"200003","inicio":"2026-01-01"},{"id":87,"fim":null,"ncm":"0903","codigo":"200003","inicio":"2026-01-01"},{"id":88,"fim":null,"ncm":"19019090","codigo":"200003","inicio":"2026-01-01"},{"id":89,"fim":null,"ncm":"19021900","codigo":"200003","inicio":"2026-01-01"},{"id":90,"fim":null,"ncm":"21069090","codigo":"200003","inicio":"2026-01-01"},{"id":319,"fim":null,"ncm":"03061","codigo":"200034","inicio":"2026-01-01"},{"id":320,"fim":null,"ncm":"03061","codigo":"200034","inicio":"2026-01-01"},{"id":321,"fim":null,"ncm":"03063","codigo":"200034","inicio":"2026-01-01"},{"id":322,"fim":null,"ncm":"03063","codigo":"200034","inicio":"2026-01-01"},{"id":323,"fim":null,"ncm":"03063","codigo":"200034","inicio":"2026-01-01"},{"id":324,"fim":null,"ncm":"03073100","codigo":"200034","inicio":"2026-01-01"},{"id":325,"fim":null,"ncm":"03073200","codigo":"200034","inicio":"2026-01-01"},{"id":326,"fim":null,"ncm":"03074200","codigo":"200034","inicio":"2026-01-01"},{"id":327,"fim":null,"ncm":"030743","codigo":"200034","inicio":"2026-01-01"},{"id":328,"fim":null,"ncm":"03075100","codigo":"200034","inicio":"2026-01-01"},{"id":329,"fim":null,"ncm":"03075200","codigo":"200034","inicio":"2026-01-01"},{"id":330,"fim":null,"ncm":"03079100","codigo":"200034","inicio":"2026-01-01"},{"id":331,"fim":null,"ncm":"03079200","codigo":"200034","inicio":"2026-01-01"},{"id":332,"fim":null,"ncm":"04032000","codigo":"200034","inicio":"2026-01-01"},{"id":333,"fim":null,"ncm":"04039000","codigo":"200034","inicio":"2026-01-01"},{"id":334,"fim":null,"ncm":"22029900","codigo":"200034","inicio":"2026-01-01"},{"id":335,"fim":null,"ncm":"04090000","codigo":"200034","inicio":"2026-01-01"},{"id":336,"fim":null,"ncm":"110100","codigo":"200034","inicio":"2026-01-01"},{"id":337,"fim":null,"ncm":"1102","codigo":"200034","inicio":"2026-01-01"},{"id":338,"fim":null,"ncm":"1102","codigo":"200034","inicio":"2026-01-01"},{"id":339,"fim":null,"ncm":"1105","codigo":"200034","inicio":"2026-01-01"},{"id":340,"fim":null,"ncm":"1106","codigo":"200034","inicio":"2026-01-01"},{"id":341,"fim":null,"ncm":"1208","codigo":"200034","inicio":"2026-01-01"},{"id":342,"fim":null,"ncm":"11031100","codigo":"200034","inicio":"2026-01-01"},{"id":343,"fim":null,"ncm":"11031900","codigo":"200034","inicio":"2026-01-01"},{"id":344,"fim":null,"ncm":"11041","codigo":"200034","inicio":"2026-01-01"},{"id":345,"fim":null,"ncm":"11041","codigo":"200034","inicio":"2026-01-01"},{"id":346,"fim":null,"ncm":"11042","codigo":"200034","inicio":"2026-01-01"},{"id":347,"fim":null,"ncm":"11042","codigo":"200034","inicio":"2026-01-01"},{"id":348,"fim":null,"ncm":"11081200","codigo":"200034","inicio":"2026-01-01"},{"id":349,"fim":null,"ncm":"150790","codigo":"200034","inicio":"2026-01-01"},{"id":350,"fim":null,"ncm":"1508","codigo":"200034","inicio":"2026-01-01"},{"id":351,"fim":null,"ncm":"1511","codigo":"200034","inicio":"2026-01-01"},{"id":352,"fim":null,"ncm":"1512","codigo":"200034","inicio":"2026-01-01"},{"id":353,"fim":null,"ncm":"1513","codigo":"200034","inicio":"2026-01-01"},{"id":354,"fim":null,"ncm":"1514","codigo":"200034","inicio":"2026-01-01"},{"id":355,"fim":null,"ncm":"1515","codigo":"200034","inicio":"2026-01-01"},{"id":356,"fim":null,"ncm":"19022000","codigo":"200034","inicio":"2026-01-01"},{"id":357,"fim":null,"ncm":"19023000","codigo":"200034","inicio":"2026-01-01"},{"id":358,"fim":null,"ncm":"2009","codigo":"200034","inicio":"2026-01-01"},{"id":359,"fim":null,"ncm":"2008","codigo":"200034","inicio":"2026-01-01"},{"id":360,"fim":null,"ncm":"19059010","codigo":"200034","inicio":"2026-01-01"},{"id":361,"fim":null,"ncm":"20029000","codigo":"200034","inicio":"2026-01-01"},{"id":362,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":363,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":364,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":365,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":366,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":367,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":368,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":369,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":370,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":371,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":372,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":373,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":374,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":375,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":376,"fim":null,"ncm":"07","codigo":"200034","inicio":"2026-01-01"},{"id":377,"fim":null,"ncm":"07095","codigo":"200034","inicio":"2026-01-01"},{"id":378,"fim":null,"ncm":"07108000","codigo":"200034","inicio":"2026-01-01"},{"id":379,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":380,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":381,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":382,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":383,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":384,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":385,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":386,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":387,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":388,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":389,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":390,"fim":null,"ncm":"08","codigo":"200034","inicio":"2026-01-01"},{"id":391,"fim":null,"ncm":"10","codigo":"200034","inicio":"2026-01-01"},{"id":392,"fim":null,"ncm":"10","codigo":"200034","inicio":"2026-01-01"},{"id":393,"fim":null,"ncm":"10","codigo":"200034","inicio":"2026-01-01"},{"id":394,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":395,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":396,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":397,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":398,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":399,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":400,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":401,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":402,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":403,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":404,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":405,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":406,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":407,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":408,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":409,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":410,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":411,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":412,"fim":null,"ncm":"12","codigo":"200034","inicio":"2026-01-01"},{"id":413,"fim":null,"ncm":"2004","codigo":"200034","inicio":"2026-01-01"},{"id":414,"fim":null,"ncm":"2005","codigo":"200034","inicio":"2026-01-01"},{"id":415,"fim":null,"ncm":"20021000","codigo":"200034","inicio":"2026-01-01"},{"id":416,"fim":null,"ncm":"20081","codigo":"200034","inicio":"2026-01-01"},{"id":2155,"fim":null,"ncm":"02102000","codigo":"200003","inicio":"2026-01-01"},{"id":2158,"fim":null,"ncm":"03074900","codigo":"200034","inicio":"2026-01-01"},{"id":2159,"fim":null,"ncm":"03074900","codigo":"200034","inicio":"2026-01-01"}];
DB.rtc_classtrib_ncm_exc = [{"id":1,"fim":null,"ncm":"02074300","inicio":"2026-01-01","vinculo_id":58},{"id":2,"fim":null,"ncm":"02075300","inicio":"2026-01-01","vinculo_id":59},{"id":3,"fim":null,"ncm":"03021","inicio":"2026-01-01","vinculo_id":62},{"id":4,"fim":null,"ncm":"03023","inicio":"2026-01-01","vinculo_id":63},{"id":5,"fim":null,"ncm":"03025100","inicio":"2026-01-01","vinculo_id":64},{"id":6,"fim":null,"ncm":"03025200","inicio":"2026-01-01","vinculo_id":65},{"id":7,"fim":null,"ncm":"03025300","inicio":"2026-01-01","vinculo_id":66},{"id":8,"fim":null,"ncm":"03029","inicio":"2026-01-01","vinculo_id":67},{"id":9,"fim":null,"ncm":"03031","inicio":"2026-01-01","vinculo_id":68},{"id":10,"fim":null,"ncm":"03034","inicio":"2026-01-01","vinculo_id":69},{"id":11,"fim":null,"ncm":"03036300","inicio":"2026-01-01","vinculo_id":70},{"id":12,"fim":null,"ncm":"03036400","inicio":"2026-01-01","vinculo_id":71},{"id":13,"fim":null,"ncm":"03036500","inicio":"2026-01-01","vinculo_id":72},{"id":14,"fim":null,"ncm":"03039","inicio":"2026-01-01","vinculo_id":73},{"id":15,"fim":null,"ncm":"03044","inicio":"2026-01-01","vinculo_id":74},{"id":16,"fim":null,"ncm":"03045","inicio":"2026-01-01","vinculo_id":75},{"id":17,"fim":null,"ncm":"03047","inicio":"2026-01-01","vinculo_id":76},{"id":18,"fim":null,"ncm":"03048","inicio":"2026-01-01","vinculo_id":77},{"id":19,"fim":null,"ncm":"03049","inicio":"2026-01-01","vinculo_id":78},{"id":20,"fim":null,"ncm":"030611","inicio":"2026-01-01","vinculo_id":319},{"id":21,"fim":null,"ncm":"03061500","inicio":"2026-01-01","vinculo_id":320},{"id":22,"fim":null,"ncm":"03063100","inicio":"2026-01-01","vinculo_id":321},{"id":23,"fim":null,"ncm":"03063400","inicio":"2026-01-01","vinculo_id":322},{"id":24,"fim":null,"ncm":"03063910","inicio":"2026-01-01","vinculo_id":323},{"id":25,"fim":null,"ncm":"11010010","inicio":"2026-01-01","vinculo_id":336},{"id":26,"fim":null,"ncm":"11022000","inicio":"2026-01-01","vinculo_id":337},{"id":27,"fim":null,"ncm":"11029000","inicio":"2026-01-01","vinculo_id":338},{"id":28,"fim":null,"ncm":"11062000","inicio":"2026-01-01","vinculo_id":340},{"id":29,"fim":null,"ncm":"11041900","inicio":"2026-01-01","vinculo_id":344},{"id":30,"fim":null,"ncm":"11041200","inicio":"2026-01-01","vinculo_id":345},{"id":31,"fim":null,"ncm":"11042300","inicio":"2026-01-01","vinculo_id":346},{"id":32,"fim":null,"ncm":"11042200","inicio":"2026-01-01","vinculo_id":347},{"id":33,"fim":null,"ncm":"0711","inicio":"2026-01-01","vinculo_id":362},{"id":34,"fim":null,"ncm":"07133319","inicio":"2026-01-01","vinculo_id":363},{"id":35,"fim":null,"ncm":"07133329","inicio":"2026-01-01","vinculo_id":364},{"id":36,"fim":null,"ncm":"07133399","inicio":"2026-01-01","vinculo_id":365},{"id":37,"fim":null,"ncm":"07133590","inicio":"2026-01-01","vinculo_id":366},{"id":38,"fim":null,"ncm":"0701","inicio":"2026-01-01","vinculo_id":367},{"id":39,"fim":null,"ncm":"07020000","inicio":"2026-01-01","vinculo_id":368},{"id":40,"fim":null,"ncm":"0703","inicio":"2026-01-01","vinculo_id":369},{"id":41,"fim":null,"ncm":"0704","inicio":"2026-01-01","vinculo_id":370},{"id":42,"fim":null,"ncm":"0705","inicio":"2026-01-01","vinculo_id":371},{"id":43,"fim":null,"ncm":"0706","inicio":"2026-01-01","vinculo_id":372},{"id":44,"fim":null,"ncm":"07070000","inicio":"2026-01-01","vinculo_id":373},{"id":45,"fim":null,"ncm":"0708","inicio":"2026-01-01","vinculo_id":374},{"id":46,"fim":null,"ncm":"0709","inicio":"2026-01-01","vinculo_id":375},{"id":47,"fim":null,"ncm":"0710","inicio":"2026-01-01","vinculo_id":376},{"id":48,"fim":null,"ncm":"0812","inicio":"2026-01-01","vinculo_id":379},{"id":49,"fim":null,"ncm":"08140000","inicio":"2026-01-01","vinculo_id":380},{"id":50,"fim":null,"ncm":"0803","inicio":"2026-01-01","vinculo_id":381},{"id":51,"fim":null,"ncm":"0804","inicio":"2026-01-01","vinculo_id":382},{"id":52,"fim":null,"ncm":"0805","inicio":"2026-01-01","vinculo_id":383},{"id":53,"fim":null,"ncm":"0806","inicio":"2026-01-01","vinculo_id":384},{"id":54,"fim":null,"ncm":"0807","inicio":"2026-01-01","vinculo_id":385},{"id":55,"fim":null,"ncm":"0808","inicio":"2026-01-01","vinculo_id":386},{"id":56,"fim":null,"ncm":"0809","inicio":"2026-01-01","vinculo_id":387},{"id":57,"fim":null,"ncm":"0810","inicio":"2026-01-01","vinculo_id":388},{"id":58,"fim":null,"ncm":"0811","inicio":"2026-01-01","vinculo_id":389},{"id":59,"fim":null,"ncm":"08011","inicio":"2026-01-01","vinculo_id":390},{"id":60,"fim":null,"ncm":"100620","inicio":"2026-01-01","vinculo_id":391},{"id":61,"fim":null,"ncm":"100630","inicio":"2026-01-01","vinculo_id":392},{"id":62,"fim":null,"ncm":"10064000","inicio":"2026-01-01","vinculo_id":393},{"id":71,"fim":null,"ncm":"07141000","inicio":"2026-01-01","vinculo_id":362},{"id":72,"fim":null,"ncm":"07142000","inicio":"2026-01-01","vinculo_id":362},{"id":73,"fim":null,"ncm":"07143000","inicio":"2026-01-01","vinculo_id":362},{"id":74,"fim":null,"ncm":"07144000","inicio":"2026-01-01","vinculo_id":362},{"id":75,"fim":null,"ncm":"07145000","inicio":"2026-01-01","vinculo_id":362},{"id":76,"fim":null,"ncm":"07149000","inicio":"2026-01-01","vinculo_id":362}];

// Análise de Problemas (PAI013, SQL 172): problemas fictícios com Pareto, Ishikawa, 5 porquês e plano 5W2H
{
  const d = (n) => { const x = new Date(); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };   // a tela usa a data de hoje para o atraso
  const PES = [['u1', 'Renata Alves', 'admin'], ['u2', 'Carlos Menezes', 'producao'], ['u3', 'Juliana Prado', 'compras'], ['u4', 'Marcos Tavares', 'financeiro'], ['u5', 'Paula Siqueira', 'vendas']];
  const PAR = { paradas: [['Troca de matriz', 46.5, 31], ['Falta de matéria-prima', 38, 12], ['Quebra do motor da rosca', 21.5, 4], ['Ajuste de espessura', 9, 22], ['Falta de energia', 6.5, 3], ['Limpeza de filtro', 4, 9], ['Aguardando arte', 3.5, 5], ['Outros', 2, 6]],
    refugos: [['Bolha instável', 1840, 44], ['Variação de espessura', 1210, 37], ['Furo no filme', 560, 21], ['Emenda', 310, 18], ['Contaminação', 190, 6], ['Cor fora do padrão', 120, 4], ['Impressão borrada', 95, 5]],
    falhas: [['Rolamento', 9, 9], ['Resistência queimada', 7, 7], ['Correia', 4, 4], ['Sensor', 3, 3], ['Vazamento de óleo', 2, 2]],
    rnc_produto: [['Bobina PEBD 0,05', 6, 6], ['Saco impresso 4 cores', 4, 4], ['Filme técnico', 2, 2], ['Sacola camiseta', 1, 1]],
    rnc_custo: [['Cliente', 18400, 5], ['Processo', 7300, 9], ['Fornecedor', 4100, 3], ['Inspeção', 900, 4]],
    devolucoes: [['SUPERMERCADOS BOA COMPRA LTDA', 42800, 3], ['ATACADO SERTÃO LTDA', 15300, 2], ['FARMÁCIAS SAÚDE MAIS S.A.', 6900, 1], ['DISTRIBUIDORA NORDESTE LTDA', 2400, 1]],
    vencidos: [['ATACADO SERTÃO LTDA', 86500, 4], ['DISTRIBUIDORA NORDESTE LTDA', 31200, 2], ['MERCADINHO DO BAIRRO ME', 9800, 3], ['PADARIA PÃO QUENTE LTDA', 4100, 2], ['LOJA DA ESQUINA ME', 1900, 1]] };
  const it = (k) => PAR[k].map(([nome, valor, qtd]) => ({ nome, valor, qtd }));
  DB.prob_config = [];
  DB.prob_problemas = [
    { id: 'pb1', empresa_id: E, numero: 1, titulo: 'Refugo por bolha instável na extrusora 2 acima de 1,8 t em três meses', descricao: 'A extrusora 2 perde filme por instabilidade da bolha, principalmente no segundo turno. O refugo volta como apara e custa energia, mão de obra e prazo.',
      area: 'Produção', gravidade: 'alta', origem_tipo: 'pareto', origem_id: null, origem_ref: 'Refugos · Bolha instável', responsavel_id: 'u2', responsavel_nome: 'Carlos Menezes', prazo: d(25),
      pareto: { fonte: 'refugos', titulo: 'Quilos de refugo por motivo', unidade: 'kg', de: d(-90), ate: d(-1), itens: it('refugos'), foco: ['Bolha instável'] },
      ishikawa: [{ categoria: 'Método', causas: [{ texto: 'Sem padrão de regulagem do anel de ar por produto', provavel: true }, { texto: 'Troca de pedido sem ficha de processo', provavel: false }] },
        { categoria: 'Máquina', causas: [{ texto: 'Anel de ar com saída desigual', provavel: true }, { texto: 'Ventilador sem manutenção', provavel: false }, { texto: 'Matriz com resíduo carbonizado', provavel: false }] },
        { categoria: 'Mão de obra', causas: [{ texto: 'Operador do 2º turno sem treinamento de partida', provavel: true }] },
        { categoria: 'Material', causas: [{ texto: 'Mistura com reciclado acima do previsto', provavel: false }, { texto: 'Resina com índice de fluidez diferente', provavel: false }] },
        { categoria: 'Medida', causas: [{ texto: 'Sem registro da temperatura por zona', provavel: false }] },
        { categoria: 'Meio ambiente', causas: [{ texto: 'Corrente de ar pelo portão da expedição', provavel: true }] }],
      porques: [{ partida: 'Anel de ar com saída desigual', respostas: ['O anel está descentralizado', 'Foi montado sem gabarito depois da última limpeza', 'Não existe procedimento de montagem do anel', 'A limpeza é feita por quem estiver no turno, sem instrução'], causa: 'Falta de procedimento e de gabarito para montar o anel de ar depois da limpeza' },
        { partida: 'Operador do 2º turno sem treinamento de partida', respostas: ['A partida é ensinada na prática, por quem está na máquina', 'Não há roteiro de treinamento da extrusão'], causa: '' }],
      causa_raiz: 'Falta de procedimento e de gabarito para montar o anel de ar depois da limpeza', situacao: 'em_acao', eficacia: null, eficacia_obs: null, eficacia_em: null,
      aberto_por: 'u1', aberto_por_nome: 'Renata Alves', aberto_em: d(-18) + 'T13:10:00Z', encerrado_em: null, encerrado_por: null, cancelado_motivo: null, atualizado_em: d(-1) + 'T17:00:00Z' },
    { id: 'pb2', empresa_id: E, numero: 2, titulo: '12% dos pedidos de setembro foram entregues com atraso', descricao: 'Clientes de Fortaleza e do interior reclamaram de entregas fora da data combinada.', area: 'Logística', gravidade: 'media', origem_tipo: 'manual', origem_id: null, origem_ref: null,
      responsavel_id: 'u1', responsavel_nome: 'Renata Alves', prazo: d(12), pareto: null,
      ishikawa: [{ categoria: 'Método', causas: [{ texto: 'Roteiro montado no dia da carga', provavel: true }] }, { categoria: 'Máquina', causas: [{ texto: 'Caminhão parado por falta de peça', provavel: true }] }],
      porques: [{ partida: 'Caminhão parado por falta de peça', respostas: ['A manutenção foi adiada', 'A peça não estava no estoque', 'A compra não foi aprovada'], causa: 'Orçamento de manutenção da frota insuficiente' }],
      causa_raiz: 'Orçamento de manutenção da frota insuficiente', situacao: 'verificacao', eficacia: null, aberto_por: 'u5', aberto_por_nome: 'Paula Siqueira', aberto_em: d(-40) + 'T12:00:00Z', atualizado_em: d(-2) + 'T12:00:00Z' },
    { id: 'pb3', empresa_id: E, numero: 3, titulo: 'Títulos vencidos do Atacado Sertão somam R$ 86,5 mil', descricao: 'O cliente concentra mais da metade do valor vencido da carteira.', area: 'Financeiro', gravidade: 'critica', origem_tipo: 'pareto', origem_ref: 'Títulos a receber vencidos · ATACADO SERTÃO LTDA',
      responsavel_id: 'u4', responsavel_nome: 'Marcos Tavares', prazo: d(-3), pareto: { fonte: 'vencidos', titulo: 'Valor vencido e em aberto por cliente', unidade: 'R$', de: d(-120), ate: d(-1), itens: it('vencidos'), foco: ['ATACADO SERTÃO LTDA'] },
      ishikawa: [], porques: [], causa_raiz: null, situacao: 'em_analise', aberto_por: 'u1', aberto_por_nome: 'Renata Alves', aberto_em: d(-9) + 'T12:00:00Z', atualizado_em: d(-9) + 'T12:00:00Z' },
    { id: 'pb4', empresa_id: E, numero: 4, titulo: 'Paradas por troca de matriz passam de 46 horas no trimestre', descricao: null, area: 'Produção', gravidade: 'media', origem_tipo: 'pareto', origem_ref: 'Paradas de máquina · Troca de matriz',
      responsavel_id: 'u2', responsavel_nome: 'Carlos Menezes', prazo: d(40), pareto: null, ishikawa: [], porques: [], causa_raiz: null, situacao: 'aberto', aberto_por: 'u2', aberto_por_nome: 'Carlos Menezes', aberto_em: d(-2) + 'T12:00:00Z', atualizado_em: d(-2) + 'T12:00:00Z' },
    { id: 'pb5', empresa_id: E, numero: 5, titulo: 'Sacos impressos devolvidos por cor fora do padrão', descricao: null, area: 'Qualidade', gravidade: 'alta', origem_tipo: 'rnc', origem_ref: 'nº 12', responsavel_id: 'u3', responsavel_nome: 'Juliana Prado', prazo: d(-30), pareto: null,
      ishikawa: [{ categoria: 'Medida', causas: [{ texto: 'Cor aprovada só no visual', provavel: true }] }], porques: [{ partida: 'Cor aprovada só no visual', respostas: ['Não havia padrão físico assinado pelo cliente'], causa: 'Falta de padrão de cor aprovado por pedido' }],
      causa_raiz: 'Falta de padrão de cor aprovado por pedido', situacao: 'encerrado', eficacia: 'eficaz', eficacia_obs: 'Dois meses sem devolução por cor; conferido nas RNC de agosto e setembro.', eficacia_em: d(-20),
      aberto_por: 'u3', aberto_por_nome: 'Juliana Prado', aberto_em: d(-75) + 'T12:00:00Z', encerrado_em: d(-20) + 'T15:00:00Z', encerrado_por: 'Juliana Prado', atualizado_em: d(-20) + 'T15:00:00Z' },
    { id: 'pb6', empresa_id: E, numero: 6, titulo: 'CT-e da Transportadora Rota Sul emitido R$ 1.250,00 acima do frete combinado', descricao: 'O CT-e saiu com o valor da tabela antiga. O pagamento foi feito pelo valor combinado, e o prazo de cancelamento do documento já passou.',
      area: 'Fiscal', gravidade: 'media', origem_tipo: 'manual', origem_ref: null, responsavel_id: 'u4', responsavel_nome: 'Marcos Tavares', prazo: d(20), pareto: null,
      ishikawa: [{ categoria: 'Processo', causas: [{ texto: 'O valor do frete é combinado por telefone e não fica registrado', provavel: true }, { texto: 'O CT-e só é conferido depois do prazo de cancelamento', provavel: true }] },
        { categoria: 'Sistema', causas: [{ texto: 'Tabela de frete da transportadora desatualizada', provavel: false }] },
        { categoria: 'Informação e documentos', causas: [{ texto: 'Pedido de coleta sem o valor do frete', provavel: true }] },
        { categoria: 'Terceiros', causas: [{ texto: 'A transportadora emite pelo valor da tabela, não pelo combinado', provavel: false }] }],
      porques: [{ partida: 'O CT-e só é conferido depois do prazo de cancelamento', respostas: ['A conferência acontece no pagamento', 'Ninguém confere o CT-e na chegada', 'Não há rotina de conferência do CT-e contra o frete combinado'], causa: 'Falta de conferência do CT-e na emissão, contra o frete combinado' }],
      causa_raiz: 'Falta de conferência do CT-e na emissão, contra o frete combinado', situacao: 'em_acao', eficacia: null, eficacia_obs: null, eficacia_em: null,
      aberto_por: 'u4', aberto_por_nome: 'Marcos Tavares', aberto_em: d(-6) + 'T12:00:00Z', encerrado_em: null, encerrado_por: null, cancelado_motivo: null, atualizado_em: d(-1) + 'T12:00:00Z' }];
  const ac = (id, pb, numero, o_que, por_que, onde, ini, prazo, rid, como, custo, situacao = 'pendente', x = {}) => ({ id, empresa_id: E, problema_id: pb, numero, o_que, por_que, onde, inicio: ini == null ? null : d(ini), prazo: d(prazo),
    responsavel_id: rid, responsavel_nome: rid ? PES.find(p => p[0] === rid)[1] : x.nome, como, custo_previsto: custo, custo_real: null, situacao, concluida_em: null, evidencia: null, ...x });
  DB.prob_acoes = [
    ac('pa1', 'pb1', 1, 'Escrever o procedimento de montagem do anel de ar', 'Eliminar a causa raiz: montagem sem padrão', 'Extrusão', -15, -8, 'u2', 'Com a manutenção, fotografar cada passo e validar na extrusora 2', 0, 'concluida', { concluida_em: d(-9), evidencia: 'POP-EXT-014 publicado e afixado na máquina' }),
    ac('pa2', 'pb1', 2, 'Fabricar o gabarito de centralização do anel', 'Garantir a mesma folga em toda a volta', 'Ferramentaria', -10, -4, 'u1', 'Usinar em alumínio conforme o desenho do fabricante', 1800, 'em_andamento'),
    ac('pa3', 'pb1', 3, 'Treinar os operadores dos três turnos na partida da extrusora', 'O 2º turno parte a máquina sem método', 'Sala de treinamento', 2, 9, 'u2', 'Roteiro de 2 horas com prática na máquina e lista de presença', 600),
    ac('pa4', 'pb1', 4, 'Instalar cortina de ar no portão da expedição', 'A corrente de ar desestabiliza a bolha', 'Galpão 1', 5, 20, null, 'Três orçamentos e instalação no fim de semana', 7500, 'pendente', { nome: 'Engenharia Frio Norte (terceiro)' }),
    ac('pa5', 'pb2', 1, 'Aprovar verba mensal de manutenção da frota', 'Peça em falta para o caminhão', 'Diretoria', -30, -20, 'u4', 'Incluir no orçamento do centro de custo Logística', 4000, 'concluida', { concluida_em: d(-21), custo_real: 4200, evidencia: 'Verba aprovada na reunião de diretoria' }),
    ac('pa6', 'pb2', 2, 'Montar o roteiro de entregas na véspera', 'O roteiro no dia atrasa a saída', 'Expedição', -25, -10, 'u1', 'Usar a tela de Fretes para fechar a carga até as 16h', 0, 'concluida', { concluida_em: d(-12), evidencia: 'Rotina implantada em 3 semanas seguidas' }),
    ac('pa7', 'pb5', 1, 'Exigir padrão físico de cor assinado em cada arte nova', 'Aprovação só no visual', 'Pré-impressão', -70, -50, 'u3', 'Campo obrigatório na aprovação da arte', 0, 'concluida', { concluida_em: d(-52), evidencia: 'Campo criado e usado em 14 artes' }),
    ac('pa8', 'pb6', 1, 'Compensar a diferença nos próximos CT-e da Rota Sul', 'O CT-e a maior não pode mais ser cancelado', 'Fiscal e transportadora', -5, 18, 'u4', 'Combinar por escrito com a transportadora e a contabilidade; emitir os próximos fretes com valor menor até zerar a diferença', 0, 'em_andamento', { tipo: 'compensacao', valor_compensar: 1250, valor_compensado: 500, doc_compensacao: 'CT-e 4821' }),
    ac('pa9', 'pb6', 2, 'Conferir todo CT-e contra o frete combinado no dia da emissão', 'Eliminar a causa raiz: falta de conferência na emissão', 'Logística', 1, 10, 'u1', 'Registrar o frete combinado no pedido de coleta e conferir o CT-e antes do prazo de cancelamento', 0, 'pendente', { tipo: 'preventiva' })];
  DB.prob_diario = [
    { id: 'pd1', empresa_id: E, problema_id: 'pb1', tipo: 'sistema', texto: 'Problema aberto por Renata Alves.', autor: 'Renata Alves', criado_em: d(-18) + 'T13:10:00Z' },
    { id: 'pd2', empresa_id: E, problema_id: 'pb1', tipo: 'comentario', texto: 'Medimos a folga do anel hoje: 1,2 mm de um lado e 0,4 mm do outro.', autor: 'Carlos Menezes', criado_em: d(-16) + 'T18:40:00Z' },
    { id: 'pd3', empresa_id: E, problema_id: 'pb1', tipo: 'sistema', texto: 'Ação 1 concluída.', autor: 'Carlos Menezes', criado_em: d(-9) + 'T14:00:00Z' },
    { id: 'pd4', empresa_id: E, problema_id: 'pb1', tipo: 'comentario', texto: 'Gabarito na ferramentaria, fica pronto na sexta.', autor: 'Renata Alves', criado_em: d(-1) + 'T17:00:00Z' }];
  DB.prob_anexos = [
    { id: 'px1', empresa_id: E, problema_id: 'pb1', acao_id: null, caminho: E + '/pb1/1-bolha.jpg', nome: 'Bolha instável no 2º turno.jpg', tipo: 'image/jpeg', tamanho: 1840000, criado_por: 'u2', criado_por_nome: 'Carlos Menezes', criado_em: d(-17) + 'T14:20:00Z' },
    { id: 'px2', empresa_id: E, problema_id: 'pb1', acao_id: null, caminho: E + '/pb1/2-medicao.xlsx', nome: 'Medição da folga do anel.xlsx', tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', tamanho: 48000, criado_por: 'u2', criado_por_nome: 'Carlos Menezes', criado_em: d(-16) + 'T18:45:00Z' },
    { id: 'px3', empresa_id: E, problema_id: 'pb1', acao_id: 'pa1', caminho: E + '/pb1/3-pop.pdf', nome: 'POP-EXT-014 Montagem do anel de ar.pdf', tipo: 'application/pdf', tamanho: 620000, criado_por: 'u1', criado_por_nome: 'Renata Alves', criado_em: d(-9) + 'T13:55:00Z', etapa: '5w2h' },
    { id: 'px4', empresa_id: E, problema_id: 'pb6', acao_id: null, etapa: 'ishikawa', descricao: 'CT-e emitido com o valor da tabela antiga', caminho: E + '/pb6/1-cte.pdf', nome: 'CT-e 4780 Rota Sul.pdf', tipo: 'application/pdf', tamanho: 96000, criado_por: 'u4', criado_por_nome: 'Marcos Tavares', criado_em: d(-6) + 'T12:30:00Z' },
    { id: 'px5', empresa_id: E, problema_id: 'pb6', acao_id: null, etapa: 'ishikawa', descricao: 'Mensagem com o frete combinado', caminho: E + '/pb6/2-frete.png', nome: 'Frete combinado.png', tipo: 'image/png', tamanho: 310000, criado_por: 'u4', criado_por_nome: 'Marcos Tavares', criado_em: d(-6) + 'T12:34:00Z' },
    { id: 'px6', empresa_id: E, problema_id: 'pb6', acao_id: null, etapa: '5w2h', descricao: 'Acordo de compensação assinado pela transportadora', caminho: E + '/pb6/3-acordo.pdf', nome: 'Acordo de compensação.pdf', tipo: 'application/pdf', tamanho: 142000, criado_por: 'u4', criado_por_nome: 'Marcos Tavares', criado_em: d(-4) + 'T15:00:00Z' }];
  Object.assign(PAR, { entregas_atraso: [['SUPERMERCADOS BOA COMPRA LTDA', 9, 9], ['ATACADO SERTÃO LTDA', 6, 6], ['FARMÁCIAS SAÚDE MAIS S.A.', 3, 3], ['MERCADINHO DO BAIRRO ME', 2, 2], ['PADARIA PÃO QUENTE LTDA', 1, 1]],
    ocorrencias: [['Cliente ausente', 11, 11], ['Endereço errado', 6, 6], ['Recusa da mercadoria', 4, 4], ['Avaria', 3, 3], ['Problema no veículo', 2, 2]],
    atraso_fornecedor: [['PETROQUÍMICA NORTE S.A.', 7, 7], ['TINTAS GRÁFICAS LTDA', 4, 4], ['EMBALAGENS PAPELÃO ME', 2, 2], ['ADITIVOS BRASIL LTDA', 1, 1]] });
  DB.prob_andamentos = [
    { id: 'pn1', empresa_id: E, problema_id: 'pb6', acao_id: 'pa8', data: d(-5), texto: 'Reunião por telefone com a Rota Sul: reconheceram a diferença de R$ 1.250,00 e aceitaram compensar nos próximos fretes.', autor: 'Marcos Tavares', autor_id: 'u4', criado_em: d(-5) + 'T14:00:00Z' },
    { id: 'pn2', empresa_id: E, problema_id: 'pb6', acao_id: 'pa8', data: d(-4), texto: 'Acordo de compensação assinado e enviado à contabilidade, que confirmou a forma de registrar o acerto.', autor: 'Marcos Tavares', autor_id: 'u4', criado_em: d(-4) + 'T15:10:00Z' },
    { id: 'pn3', empresa_id: E, problema_id: 'pb6', acao_id: 'pa8', data: d(-1), texto: 'CT-e 4821 emitido com abatimento de R$ 500,00. Faltam R$ 750,00.', autor: 'Renata Alves', autor_id: 'u1', criado_em: d(-1) + 'T12:20:00Z' },
    { id: 'pn4', empresa_id: E, problema_id: 'pb1', acao_id: 'pa2', data: d(-6), texto: 'Desenho do gabarito aprovado pela manutenção; material comprado.', autor: 'Renata Alves', autor_id: 'u1', criado_em: d(-6) + 'T13:00:00Z' }];
  window.RPC.prob_acao_andamento = () => 'pn9'; window.RPC.prob_andamento_excluir = () => null;
  // Pós-venda (SQL 207): devoluções fictícias de clientes fictícios
  { const dd = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), C = DB.favorecidos.filter(f => f.tipo === 'CLIENTES'), c = (i) => C[i % C.length];
    const dv = (n, cli, x) => ({ id: 'pv' + n, empresa_id: E, numero: n, favorecido_id: cli.id, cliente_nome: cli.nome, nota_id: 'nx' + n, nota_numero: 48100 + n * 7, nota_emissao: dd(-40 + n), motivo: 'qualidade', motivo_nome: 'Defeito ou qualidade do produto',
      descricao: null, solicitante: null, solucao: 'a_definir', retorna_mercadoria: true, total: false, valor: 0, situacao: 'solicitada', prazo_analise: null, prazo_retorno: null, rnc_id: null, aberta_por: 'u1', aberta_por_nome: 'Renata Alves',
      aberta_em: dd(-10) + 'T12:00:00Z', analisada_por: null, analisada_em: null, analise_obs: null, nf_devolucao: null, recebida_em: null, recebida_por: null, recebimento_obs: null, conclusao_doc: null, conclusao_obs: null, concluida_por: null, concluida_em: null, cancelada_motivo: null, ...x });
    DB.pv_config = [];
    DB.pv_devolucoes = [
      dv(6, c(0), { descricao: 'Bobinas com furos em toda a extensão, percebido na máquina do cliente.', solicitante: 'Sr. Paulo (compras)', solucao: 'credito', valor: 3840, aberta_em: dd(-1) + 'T13:10:00Z', prazo_analise: dd(2) }),
      dv(5, c(1), { motivo: 'avaria', motivo_nome: 'Avaria no transporte', descricao: 'Três fardos chegaram rasgados e molhados.', solucao: 'reposicao', valor: 1260, aberta_em: dd(-6) + 'T10:00:00Z', prazo_analise: dd(-3) }),
      dv(4, c(2), { motivo: 'quantidade', motivo_nome: 'Quantidade errada', descricao: 'Vieram 200 kg a mais do que o pedido.', solucao: 'credito', valor: 2150, situacao: 'autorizada', aberta_em: dd(-9) + 'T09:00:00Z', analisada_por: 'Juliana Prado', analisada_em: dd(-8) + 'T15:00:00Z', analise_obs: 'Conferido com o pedido.', prazo_analise: dd(-6), prazo_retorno: dd(7) }),
      dv(3, c(0), { motivo: 'especificacao', motivo_nome: 'Fora da especificação pedida', descricao: 'Largura da bobina 2 cm menor que a pedida.', solucao: 'reposicao', valor: 5600, total: true, situacao: 'recebida', aberta_em: dd(-20) + 'T09:00:00Z', analisada_por: 'Juliana Prado', analisada_em: dd(-19) + 'T11:00:00Z', prazo_retorno: dd(-4), nf_devolucao: '5521', recebida_em: dd(-5), recebida_por: 'Carlos Lima', recebimento_obs: 'Material em bom estado, guardado no local de devolvidos.' }),
      dv(2, c(3), { motivo: 'pedido', motivo_nome: 'Erro de pedido ou de faturamento', descricao: 'Preço faturado acima da tabela combinada.', solucao: 'abatimento', retorna_mercadoria: false, valor: 480, situacao: 'concluida', aberta_em: dd(-45) + 'T09:00:00Z', analisada_por: 'Juliana Prado', analisada_em: dd(-44) + 'T09:00:00Z', conclusao_doc: 'Abatimento de R$ 480,00 no título 4410', concluida_por: 'Marcos Tavares', concluida_em: dd(-41) + 'T16:00:00Z' }),
      dv(1, c(1), { motivo: 'atraso', motivo_nome: 'Atraso na entrega', descricao: 'Cliente pediu a devolução por causa do atraso de 12 dias.', valor: 2900, situacao: 'recusada', aberta_em: dd(-60) + 'T09:00:00Z', analisada_por: 'Juliana Prado', analisada_em: dd(-58) + 'T09:00:00Z', analise_obs: 'Material já utilizado pelo cliente; combinado desconto na próxima compra.' })];
    const it = (dev, n, codigo, descricao, unidade, quantidade, valor_unit, rec = null) => ({ id: dev + 'i' + n, empresa_id: E, devolucao_id: dev, nfe_item_id: dev + 'n' + n, codigo, descricao, unidade, quantidade, valor_unit, valor: Math.round(quantidade * valor_unit * 100) / 100, quantidade_recebida: rec });
    DB.pv_devolucao_itens = [it('pv6', 1, 'BOB-040', 'Bobina PEBD 40 micras 60 cm', 'KG', 320, 12), it('pv5', 1, 'SAC-3040', 'Saco PEBD 30×40 transparente', 'MIL', 9, 140), it('pv4', 1, 'BOB-060', 'Bobina PEAD 60 micras 80 cm', 'KG', 200, 10.75),
      it('pv3', 1, 'BOB-040', 'Bobina PEBD 40 micras 58 cm', 'KG', 400, 12, 400), it('pv3', 2, 'SAC-5070', 'Saco PEBD 50×70 leitoso', 'MIL', 5, 160, 5), it('pv2', 1, 'SAC-3040', 'Saco PEBD 30×40 transparente', 'MIL', 4, 120), it('pv1', 1, 'BOB-060', 'Bobina PEAD 60 micras 80 cm', 'KG', 270, 10.74)];
    DB.pv_eventos = [{ id: 1, devolucao_id: 'pv3', tipo: 'sistema', texto: 'Devolução nº 3 aberta: Fora da especificação pedida, nota 48121.', autor: 'Renata Alves', criado_em: dd(-20) + 'T09:00:00Z' },
      { id: 2, devolucao_id: 'pv3', tipo: 'sistema', texto: 'Devolução autorizada: reposição combinada com a produção.', autor: 'Juliana Prado', criado_em: dd(-19) + 'T11:00:00Z' },
      { id: 3, devolucao_id: 'pv3', tipo: 'comentario', texto: 'Cliente avisado; a transportadora coleta na quinta-feira.', autor: 'Renata Alves', criado_em: dd(-18) + 'T14:20:00Z' },
      { id: 4, devolucao_id: 'pv3', tipo: 'sistema', texto: 'Mercadoria recebida, NF de devolução 5521.', autor: 'Carlos Lima', criado_em: dd(-5) + 'T10:00:00Z' },
      { id: 5, devolucao_id: 'pv6', tipo: 'sistema', texto: 'Devolução nº 6 aberta: Defeito ou qualidade do produto, nota 48142.', autor: 'Renata Alves', criado_em: dd(-1) + 'T13:10:00Z' }];
    window.RPC.pv_nota_itens = () => ({ nota_id: 'nx9', numero: 48163, emissao: dd(-12), valor: 9600, favorecido_id: c(0).id, itens: [
      { id: 'nq1', n_item: 1, codigo: 'BOB-040', descricao: 'Bobina PEBD 40 micras 60 cm', unidade: 'KG', quantidade: 600, valor_unit: 12, valor: 7200, devolvido: 120 },
      { id: 'nq2', n_item: 2, codigo: 'SAC-3040', descricao: 'Saco PEBD 30×40 transparente', unidade: 'MIL', quantidade: 20, valor_unit: 120, valor: 2400, devolvido: 0 }] });
    window.RPC.pv_cliente_visao = () => ({ cliente: { id: c(0).id, nome: c(0).nome, nome_fantasia: null, documento: '11.444.777/0001-61', municipio: 'Recife', uf: 'PE', telefone: '(81) 3000-0000', email: 'compras@boacompra.exemplo', ativo: true },
      notas: [{ id: 'n1', numero: 48163, emissao: dd(-12), valor: 9600, entrega: { situacao: 'entregue', entregue_em: dd(-10) + 'T14:00:00Z', recebedor: 'José (portaria)', canhoto: true } }, { id: 'n2', numero: 48142, emissao: dd(-34), valor: 12480, entrega: { situacao: 'entregue', entregue_em: dd(-32) + 'T10:00:00Z', recebedor: 'Paulo', canhoto: true } },
        { id: 'n3', numero: 48121, emissao: dd(-61), valor: 5600, entrega: { situacao: 'entregue', entregue_em: dd(-59) + 'T16:00:00Z', recebedor: 'Paulo', canhoto: true } }, { id: 'n4', numero: 48090, emissao: dd(-95), valor: 15200, entrega: null }],
      ocorrencias: [{ id: 'o1', tipo: 'ausente', descricao: 'Cliente fechado no horário da entrega; reentrega no dia seguinte.', nao_entregue: true, criado_em: dd(-33) + 'T17:00:00Z', resolvida_em: dd(-32) + 'T10:00:00Z', resolucao: 'Reentregue', nota: 48142 }],
      reclamacoes: [{ id: 'r1', numero: 14, descricao: 'Bobinas com furos em toda a extensão.', gravidade: 'alta', situacao: 'em_analise', aberta_em: dd(-2) + 'T09:00:00Z', encerrada_em: null, prazo_resposta: dd(0), respondida_em: null, cliente_aceite: null, custo: null, origem: 'cliente' }],
      devolucoes: DB.pv_devolucoes.filter(d => d.favorecido_id === c(0).id).map(d => ({ id: d.id, numero: d.numero, motivo_nome: d.motivo_nome, situacao: d.situacao, valor: d.valor, aberta_em: d.aberta_em, nota_numero: d.nota_numero, solucao: d.solucao, concluida_em: d.concluida_em, retorna_mercadoria: d.retorna_mercadoria })),
      contatos: [{ id: 'k1', tipo: 'ligacao', data: dd(-3) + 'T15:00:00Z', resumo: 'Ligação para acompanhar a reclamação das bobinas; cliente aguarda a análise.', proximo_contato: dd(4), proximo_assunto: 'Retorno da análise', concluido: false },
        { id: 'k2', tipo: 'visita', data: dd(-50) + 'T10:00:00Z', resumo: 'Visita de rotina; apresentou a linha de sacos leitosos.', proximo_contato: null, proximo_assunto: null, concluido: true }],
      atendimentos: [{ id: 'a1', situacao: 'encerrada', resumo: 'Pediu a segunda via do boleto da nota 48142.', criado_em: dd(-20) + 'T11:00:00Z', ultima_em: dd(-20) + 'T11:06:00Z', motivo_transferencia: null }] });
    for (const f of ['pv_devolucao_abrir', 'pv_devolucao_analisar', 'pv_devolucao_receber', 'pv_devolucao_concluir', 'pv_devolucao_cancelar', 'pv_devolucao_comentar', 'pv_config_salvar']) window.RPC[f] = () => null; }
  // Portaria (SQL 210): movimento fictício de um dia de guarita
  { const h = (n) => new Date(Date.now() - n * 36e5).toISOString(), dd = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const ac = (n, x) => ({ id: 'pa' + n, empresa_id: E, numero: n, tipo: 'veiculo', categoria: 'descarga', placa: null, veiculo: null, pessoa_nome: '', pessoa_documento: null, empresa_origem: null, acompanhantes: 0, destino_setor: null, destino_nome: null,
      destino_user: null, motivo: null, documento_ref: null, cracha: null, entrada_em: null, saida_em: null, km_saida: null, km_retorno: null, situacao: 'dentro', aberto_por: 'u9', aberto_por_nome: 'Marcos Portaria', fechado_por_nome: null, fechamento_obs: null,
      cancelado_motivo: null, cancelado_por_nome: null, criado_em: x.entrada_em || x.saida_em, ...x });
    DB.port_acessos = [
      ac(31, { placa: 'RTA4B17', veiculo: 'Truck baú branco', pessoa_nome: 'Josué Ferreira', pessoa_documento: 'CNH 0412', empresa_origem: 'Transportes Litoral', destino_setor: 'Almoxarifado', destino_nome: 'Beatriz Rocha', destino_user: 'u4', documento_ref: 'NF 77410', entrada_em: h(1.4) }),
      ac(30, { tipo: 'pessoa', categoria: 'visitante', pessoa_nome: 'Helena Prado', pessoa_documento: 'RG 5.211.008', empresa_origem: 'Embalagens Norte', acompanhantes: 1, destino_setor: 'Comercial', destino_nome: 'Carlos Lima', destino_user: 'u3', cracha: 'V-04', motivo: 'Reunião comercial', entrada_em: h(0.6) }),
      ac(29, { categoria: 'carga', placa: 'PEX7C52', veiculo: 'Carreta sider azul', pessoa_nome: 'Antônio Beltrão', pessoa_documento: 'CNH 9930', empresa_origem: 'Rodoviário Agreste', destino_setor: 'Expedição', documento_ref: 'Carga 214', entrada_em: h(15) }),
      ac(28, { tipo: 'pessoa', categoria: 'prestador', pessoa_nome: 'Rui Tavares', pessoa_documento: 'RG 3.870.441', empresa_origem: 'Refrigeração Polar', destino_setor: 'Manutenção', motivo: 'Manutenção do chiller', cracha: 'P-02', entrada_em: h(3.2) }),
      ac(27, { categoria: 'proprio', placa: 'QMC2F08', veiculo: 'Saveiro prata', pessoa_nome: 'Paulo Nunes', motivo: 'Banco e cartório', saida_em: h(2.1), km_saida: 48210, situacao: 'fora' }),
      ac(26, { placa: 'OKL9D33', veiculo: 'VUC branco', pessoa_nome: 'Cícero Melo', pessoa_documento: 'CNH 5567', empresa_origem: 'Resinas Brasil', destino_setor: 'Almoxarifado', documento_ref: 'NF 20388', entrada_em: h(6.5), saida_em: h(5.4), situacao: 'encerrado', fechado_por_nome: 'Marcos Portaria' }),
      ac(25, { categoria: 'proprio', placa: 'QMC2F08', veiculo: 'Saveiro prata', pessoa_nome: 'Paulo Nunes', motivo: 'Entrega de amostras', saida_em: h(27), entrada_em: h(24.5), km_saida: 48132, km_retorno: 48210, situacao: 'encerrado', fechado_por_nome: 'Marcos Portaria' }),
      ac(24, { tipo: 'pessoa', categoria: 'visitante', pessoa_nome: 'Lia Campos', pessoa_documento: 'RG 4.002.115', destino_setor: 'RH', motivo: 'Entrevista', entrada_em: h(29), saida_em: h(28), situacao: 'encerrado', fechado_por_nome: 'Marcos Portaria' }),
      ac(23, { placa: 'KJU1A90', pessoa_nome: 'Lançado em duplicidade', pessoa_documento: '—', destino_setor: 'Almoxarifado', entrada_em: h(30), situacao: 'cancelado', cancelado_motivo: 'Lançado duas vezes', cancelado_por_nome: 'Renata Alves' })];
    const pr = (n, x) => ({ id: 'pp' + n, empresa_id: E, numero: n, tipo: 'Encomenda', remetente: '', entregador: null, referencia: null, volumes: 1, descricao: null, destino_setor: null, destino_nome: null, destino_user: null, recebido_em: h(1), recebido_por: 'u9',
      recebido_por_nome: 'Marcos Portaria', situacao: 'aguardando', baixa_em: null, baixa_para: null, baixa_por_nome: null, baixa_obs: null, cancelado_motivo: null, cancelado_por_nome: null, ...x });
    DB.port_protocolos = [
      pr(18, { tipo: 'Encomenda', remetente: 'Ferramentas Pernambuco', entregador: 'Transportadora Veloz', referencia: 'NF 5512', volumes: 2, destino_setor: 'Manutenção', recebido_em: h(2.5) }),
      pr(17, { tipo: 'Boleto', remetente: 'Banco Exemplo', entregador: 'Correios', referencia: 'AR 884120', destino_setor: 'Financeiro', destino_nome: 'Ana Souza', destino_user: 'u2', recebido_em: h(5) }),
      pr(16, { tipo: 'Correspondência', remetente: 'Cartório do 2º Ofício', entregador: 'Motoboy', destino_setor: 'Diretoria', destino_nome: 'Carlos Lima', destino_user: 'u3', recebido_em: h(98) }),
      pr(15, { tipo: 'Nota fiscal', remetente: 'Resinas Brasil', referencia: 'NF 20388', destino_setor: 'Compras', recebido_em: h(26), situacao: 'entregue', baixa_em: h(25), baixa_para: 'Beatriz Rocha', baixa_por_nome: 'Marcos Portaria' }),
      pr(14, { tipo: 'Documento', remetente: 'Prefeitura Municipal', entregador: 'Oficial', destino_nome: 'Setor fiscal', recebido_em: h(50), situacao: 'devolvido', baixa_em: h(49), baixa_por_nome: 'Marcos Portaria', baixa_obs: 'Endereçado a outra empresa' })];
    const sa = (n, x) => ({ id: 'ps' + n, empresa_id: E, numero: n, origem: 'autorizacao', nota_numero: null, nota_id: null, descricao: '', quantidade: null, destino: null, motivo: null, portador_nome: null, portador_documento: null, placa: null, retorna: false,
      previsao_retorno: null, autorizada_por: null, autorizada_por_nome: null, autorizada_em: null, situacao: 'saiu', saiu_em: null, liberada_por_nome: null, retornou_em: null, retorno_por_nome: null, retorno_obs: null, cancelado_motivo: null, cancelado_por_nome: null, criado_em: h(1), ...x });
    DB.port_saidas = [
      sa(9, { descricao: 'Motor do misturador 2', quantidade: '1 peça', destino: 'Oficina Elétrica Central', motivo: 'Conserto', retorna: true, previsao_retorno: dd(5), autorizada_por: 'u2', autorizada_por_nome: 'Ana Souza', autorizada_em: h(1.2), situacao: 'autorizada', criado_em: h(1.2) }),
      sa(8, { origem: 'nota', nota_numero: '48231', nota_id: 'nx1', descricao: '12 bobinas de filme', quantidade: '12 volumes', destino: 'Mercado Central', portador_nome: 'Antônio Beltrão', portador_documento: 'CNH 9930', placa: 'PEX7C52', saiu_em: h(4), liberada_por_nome: 'Marcos Portaria', criado_em: h(4) }),
      sa(7, { descricao: 'Balança de piso', quantidade: '1 unidade', destino: 'Aferições Nordeste', motivo: 'Aferição anual', portador_nome: 'Rui Tavares', retorna: true, previsao_retorno: dd(-2), autorizada_por: 'u3', autorizada_por_nome: 'Carlos Lima', autorizada_em: h(200), saiu_em: h(198), liberada_por_nome: 'Marcos Portaria', criado_em: h(200) }),
      sa(6, { origem: 'nota', nota_numero: '48190', nota_id: null, descricao: 'Paletes vazios', quantidade: '20 unidades', destino: 'Fornecedor de paletes', portador_nome: 'Cícero Melo', placa: 'OKL9D33', saiu_em: h(30), liberada_por_nome: 'Marcos Portaria', criado_em: h(30) }),
      sa(5, { descricao: 'Projetor', quantidade: '1 unidade', destino: 'Feira do setor', motivo: 'Empréstimo', portador_nome: 'Paulo Nunes', retorna: true, previsao_retorno: dd(-6), autorizada_por: 'u1', autorizada_por_nome: 'Renata Alves', autorizada_em: h(240), saiu_em: h(238), liberada_por_nome: 'Marcos Portaria',
        situacao: 'retornou', retornou_em: h(120), retorno_por_nome: 'Marcos Portaria', retorno_obs: 'Voltou sem avarias', criado_em: h(240) })];
    DB.port_config = [];
    Object.assign(window.RPC, { port_ve: () => true, port_opera: () => true,
      port_configurar: () => ({ empresa_id: E, opera_papeis: ['admin', 'portaria'], consulta_papeis: ['admin', 'diretor', 'financeiro'], autoriza_papeis: ['admin', 'diretor', 'financeiro'], cancela_papeis: ['admin'],
        setores: ['Administrativo', 'Financeiro', 'Compras', 'Comercial', 'Produção', 'Almoxarifado', 'Expedição', 'Manutenção', 'Qualidade', 'RH', 'Diretoria'], tipos_documento: ['Correspondência', 'Nota fiscal', 'Boleto', 'Encomenda', 'Documento', 'Outro'],
        exigir_documento: true, exigir_destino: true, saida_exige_autorizacao: true, avisar_destinatario: true, retroativo_horas: 12, horas_alerta_permanencia: 12, dias_alerta_protocolo: 3, opera: true, autoriza: true, cancela: true, admin: true }),
      port_destinatarios: () => DB.membros.map(m => ({ user_id: m.user_id, nome: m.nome })),
      port_sugerir: (a) => (a.p_placa === 'OKL9D33' ? { placa: 'OKL9D33', veiculo: 'VUC branco', pessoa_nome: 'Cícero Melo', pessoa_documento: 'CNH 5567', empresa_origem: 'Resinas Brasil', categoria: 'descarga', destino_setor: 'Almoxarifado', situacao: 'encerrado', numero: 26, quando: h(6.5), vezes: 7 } : null) });
    for (const f of ['port_acesso_abrir', 'port_acesso_fechar', 'port_protocolo_receber', 'port_protocolo_baixar', 'port_saida_autorizar', 'port_saida_liberar', 'port_saida_retorno', 'port_cancelar', 'port_config_salvar']) window.RPC[f] = () => null; }
  // Recrutamento e seleção (SQL 214): vagas, candidatos e avaliações fictícios
  { const d = (n) => new Date(Date.now() - n * 864e5).toISOString(), LK = '7b2e9c4a1d6f4e30a5c8b1d3e7f9a2c6';
    const ET = [['re1', 'Inscrito', 'inicio', 10, 'Recebemos a sua candidatura para a vaga {{vaga}}. Vamos analisar e avisamos sobre os próximos passos.'], ['re2', 'Em triagem', 'andamento', 20, null],
      ['re3', 'Entrevista', 'andamento', 30, 'Você foi selecionado(a) para a próxima etapa da vaga {{vaga}}. Vamos entrar em contato para combinar a entrevista.'], ['re4', 'Avaliação do gestor', 'andamento', 40, null], ['re5', 'Proposta', 'andamento', 50, null],
      ['re6', 'Contratado', 'contratado', 90, null], ['re7', 'Não aprovado', 'reprovado', 95, 'Agradecemos o seu interesse na vaga {{vaga}}. Neste processo seguimos com outros candidatos.'], ['re8', 'Desistiu', 'desistente', 99, null]]
      .map(([id, nome, tipo, ordem, aviso]) => ({ id, empresa_id: E, nome, tipo, ordem, aviso, ativo: true }));
    const CFGR = { empresa_id: E, ativo: true, link: LK, titulo: 'Trabalhe na Plásticos Exemplo', apresentacao: 'Indústria de embalagens plásticas com 180 colaboradores. Valorizamos segurança, organização e vontade de aprender.',
      privacidade: 'Os dados desta ficha e o currículo são usados somente no processo seletivo desta empresa. Parte da análise é apoiada por inteligência artificial; a decisão é sempre de uma pessoa. Para corrigir ou excluir a sua ficha, fale com a empresa.',
      espontanea: true, triagem_cega: false, ia_ativa: true, modelo: 'claude-sonnet-5-5', limite_ia_dia: 100, limite_hora: 60, guardar_dias: 365, avisar_email: true, avisar_whatsapp: false,
      edita: true, admin: true, email_ligado: true, whatsapp_ligado: false, etapas: ET };
    const REQ = [{ id: 'r1', texto: 'Experiência com extrusão de plásticos', tipo: 'obrigatorio', peso: 5 }, { id: 'r2', texto: 'Ensino médio completo', tipo: 'obrigatorio', peso: 3 },
      { id: 'r3', texto: 'Disponibilidade para revezamento de turno', tipo: 'obrigatorio', peso: 4 }, { id: 'r4', texto: 'Curso de NR-12', tipo: 'desejavel', peso: 2 }];
    const PER = [{ id: 'p1', texto: 'Tem disponibilidade para trabalhar em turnos de revezamento?', tipo: 'sim_nao', opcoes: [], eliminatoria: true, esperada: 'sim' },
      { id: 'p2', texto: 'Como você vem para a fábrica?', tipo: 'opcao', opcoes: ['Transporte próprio', 'Ônibus', 'Outro'], eliminatoria: false, esperada: null },
      { id: 'p3', texto: 'Conte uma situação de parada de máquina que você ajudou a resolver.', tipo: 'texto', opcoes: [], eliminatoria: false, esperada: null }];
    const vaga = (id, numero, titulo, setor, situacao, x = {}) => ({ id, empresa_id: E, numero, titulo, setor, local: 'Fábrica (Distrito Industrial)', contrato: 'clt', turno: 'Revezamento 6x2', quantidade: 1, descricao: null, atividades: null, beneficios: null,
      salario: null, requisitos: [], perguntas: [], situacao, prazo: null, gestor: null, gestor_nome: null, candidatos: 0, novos: 0, em_andamento: 0, contratados: 0, aberta_em: d(12), ...x });
    const VG = [vaga('rv1', 7, 'Operador de extrusora', 'Produção', 'aberta', { quantidade: 2, requisitos: REQ, perguntas: PER, salario: 'A combinar', prazo: new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10), gestor: 'u5', gestor_nome: 'Diego Lima',
        descricao: 'Operar a linha de extrusão de filme, garantindo a qualidade e o ritmo de produção.', atividades: 'Abastecer a máquina, ajustar temperatura e velocidade, conferir a espessura e registrar a produção.',
        beneficios: 'Vale-alimentação, plano de saúde e transporte da empresa.', candidatos: 6, novos: 2, em_andamento: 3, contratados: 0 }),
      vaga('rv2', 6, 'Auxiliar de almoxarifado', 'Almoxarifado', 'aberta', { turno: 'Comercial', requisitos: [{ id: 'r1', texto: 'Experiência com conferência de materiais', tipo: 'obrigatorio', peso: 4 }], candidatos: 3, novos: 1, em_andamento: 2 }),
      vaga('rv3', 5, 'Analista fiscal', 'Fiscal', 'encerrada', { turno: 'Comercial', local: 'Escritório', candidatos: 9, contratados: 1 }), vaga('rv4', 8, 'Eletricista de manutenção', 'Manutenção', 'rascunho', { aberta_em: null })];
    const ad = (a1, e1, a2, e2, a3, e3, a4, e4) => REQ.map((r, i) => ({ requisito: r.id, texto: r.texto, tipo: r.tipo, peso: r.peso, atende: [a1, a2, a3, a4][i], evidencia: [e1, e2, e3, e4][i] }));
    const cand = (id, numero, nome, etapa_id, nota_ia, falt, x = {}) => ({ id, numero, etapa_id, candidato_id: 'p' + id, nome, cidade: 'Bezerros', uf: 'PE', escolaridade: 'medio', pretensao: 2400, turnos: ['noite', 'revezamento'], tem_curriculo: true,
      eliminatorias: 0, nota_ia, obrigatorios_faltando: falt, ia_em: nota_ia === null ? null : d(1), ia_erro: null, nota_rh: null, origem: 'whatsapp', criado_em: d(4), atualizado_em: d(1), ...x });
    const CD = [cand('rc1', 41, 'Marina Lopes Ferreira', 're3', 93, 0, { nota_rh: 4, origem: 'linkedin' }), cand('rc2', 44, 'Tiago Nunes Barbosa', 're2', 79, 0, { escolaridade: 'tecnico', origem: 'cartaz' }),
      cand('rc3', 39, 'Sandro Melo Pires', 're2', 64, 0, { tem_curriculo: false, origem: 'whatsapp' }), cand('rc4', 46, 'Eduarda Reis Campos', 're1', 57, 1, { eliminatorias: 1, cidade: 'Gravatá' }),
      cand('rc5', 47, 'Paulo Henrique Assis', 're1', null, null, { tem_curriculo: false, origem: 'portaria', escolaridade: 'fundamental' }), cand('rc6', 38, 'Luan Costa Vieira', 're7', 21, 2, { origem: 'indicacao' })];
    const FICHA = { id: 'prc1', nome: 'Marina Lopes Ferreira', email: 'marina.ferreira@exemplo.com.br', telefone: '81999990123', whatsapp_ok: true, cidade: 'Bezerros', uf: 'PE', escolaridade: 'medio', curso: null,
      experiencias: [{ empresa: 'Plásticos Alfa', cargo: 'Operadora de extrusora', inicio: '2020-02', fim: '2026-08', atividades: 'Operação e setup da linha de filme, troca de matriz e controle de espessura.' },
        { empresa: 'Embalagens Beta', cargo: 'Auxiliar de produção', inicio: '2017-05', fim: '2020-01', atividades: 'Abastecimento de máquinas e embalagem.' }],
      turnos: ['noite', 'revezamento'], inicio: 'imediato', pretensao: 2400, cnh: 'B', cursos: 'NR-12 (2024); operador de empilhadeira', resumo: 'Seis anos em extrusão de filme, com experiência em setup e pequenos ajustes de processo.',
      curriculo_path: E + '/prc1/1.pdf', curriculo_nome: 'curriculo-marina.pdf', banco_talentos: true, origem: 'linkedin', criado_em: d(4), atualizado_em: d(1) };
    const DET = { id: 'rc1', numero: 41, etapa_id: 're3', respostas: { p1: 'sim', p2: 'Ônibus', p3: 'A máquina parou por queda de temperatura. Identifiquei a resistência queimada, avisei a manutenção e retomamos em 40 minutos.' }, eliminatorias: 0, nota_ia: 93, obrigatorios_faltando: 0,
      ia_em: d(3), ia_erro: null, nota_rh: 4, parecer: 'Boa experiência prática e comunicação clara. Confirmar a referência na Plásticos Alfa.', parecer_em: d(2), parecer_por: 'Ana Souza', origem: 'linkedin', criado_em: d(4), candidato: FICHA,
      ia: { resumo: 'Operadora de extrusora há seis anos, com atuação em setup e controle de espessura. Ensino médio completo e curso de NR-12. Disponível de imediato para turnos de revezamento.',
        aderencia: ad('sim', 'Operadora de extrusora na Plásticos Alfa de 02/2020 a 08/2026', 'sim', 'Ficha informa ensino médio completo', 'sim', 'Respondeu "sim" à pergunta sobre revezamento e marcou os turnos noite e revezamento', 'parcial', 'Informa NR-12 de 2024; o certificado não está no currículo'),
        pontos_fortes: ['Seis anos na função da vaga', 'Experiência com setup e troca de matriz'], pontos_atencao: ['Conferir a validade do certificado de NR-12', 'Motivo da saída da última empresa não informado'], usou_curriculo: true },
      vaga: { id: 'rv1', numero: 7, titulo: 'Operador de extrusora', requisitos: REQ, perguntas: PER, situacao: 'aberta' }, outras: [],
      historico: [{ em: d(4), de: null, para: 'Inscrito', por: 'inscrição pelo link', obs: null, avisado: true }, { em: d(3), de: 'Inscrito', para: 'Em triagem', por: 'Ana Souza', obs: null, avisado: false },
        { em: d(2), de: 'Em triagem', para: 'Entrevista', por: 'Ana Souza', obs: 'Agendar para quinta, 14h', avisado: true }] };
    const BANCO = [{ ...FICHA, candidaturas: 1, ultima_vaga: 'Operador de extrusora' },
      { ...FICHA, id: 'pb2', nome: 'Rogério Dias Moura', email: 'rogerio.moura@exemplo.com.br', telefone: '81988880456', escolaridade: 'tecnico', curso: 'Técnico em eletromecânica', cidade: 'Caruaru', turnos: ['manha', 'tarde'],
        experiencias: [{ empresa: 'Metalúrgica Gama', cargo: 'Eletricista de manutenção', inicio: '2018-03', fim: null, atividades: 'Manutenção elétrica de máquinas.' }], candidaturas: 0, ultima_vaga: null, atualizado_em: d(9) },
      { ...FICHA, id: 'pb3', nome: 'Jéssica Prado Lins', email: 'jessica.lins@exemplo.com.br', telefone: '81977770789', escolaridade: 'superior', curso: 'Ciências Contábeis', cidade: 'Gravatá', turnos: ['manha', 'tarde'],
        experiencias: [{ empresa: 'Escritório Delta', cargo: 'Assistente fiscal', inicio: '2021-06', fim: '2026-03', atividades: 'Escrituração e apuração.' }], candidaturas: 1, ultima_vaga: 'Analista fiscal', atualizado_em: d(30) }];
    const pubVaga = (v) => ({ numero: v.numero, titulo: v.titulo, setor: v.setor, local: v.local, contrato: v.contrato, turno: v.turno, quantidade: v.quantidade, prazo: v.prazo });
    Object.assign(window.RPC, { recr_configurar: () => ({ ...CFGR }), recr_vagas_lista: () => VG, recr_candidaturas_lista: (a) => (a.p_vaga === 'rv1' ? CD : []), recr_candidatura: () => DET, recr_banco: () => BANCO,
      recr_link_gerar: () => LK, recr_banco_incluir: () => 'rc9', recr_candidato_manual: () => ({ candidato: 'p9', candidatura: 'rc9' }),
      recr_pub_abrir: () => ({ empresa: 'PLÁSTICOS EXEMPLO', titulo: CFGR.titulo, apresentacao: CFGR.apresentacao, privacidade: CFGR.privacidade, espontanea: true, vagas: VG.filter(v => v.situacao === 'aberta').map(pubVaga) }),
      recr_pub_vaga: (a) => { const v = VG.find(x => x.numero === a.p_numero && x.situacao === 'aberta'); return v ? { ...pubVaga(v), descricao: v.descricao, atividades: v.atividades, beneficios: v.beneficios, salario: v.salario,
        requisitos: v.requisitos.map(r => ({ texto: r.texto, tipo: r.tipo })), perguntas: v.perguntas.map(x => ({ id: x.id, texto: x.texto, tipo: x.tipo, opcoes: x.opcoes })) } : { erro: 'vaga' }; },
      recr_pub_inscrever: () => ({ numero: 48, envio: 'e'.repeat(64), vaga: 'Operador de extrusora' }) });
    // etapa 2 (SQL 215): roteiro, avaliação do gestor, entrevistas e indicações
    const fut = (n, h, mi = 0) => { const x = new Date(Date.now() + n * 864e5); x.setHours(h, mi, 0, 0); return x.toISOString(); };
    ET.find(e => e.id === 're4').gestor = true; for (const e of ET) e.gestor = !!e.gestor;
    const ROT = [{ id: 'tec', texto: 'Conhecimento técnico para a função' }, { id: 'exp', texto: 'Experiência prática' }, { id: 'com', texto: 'Comunicação' }, { id: 'seg', texto: 'Postura de segurança e organização' }];
    for (const v of VG) v.roteiro = v.id === 'rv1' ? ROT : [];
    const ENT = [{ id: 'en1', candidatura_id: 'rc1', quando: fut(2, 14, 30), duracao: 60, modo: 'presencial', local: 'Portaria da fábrica, procurar o RH', entrevistador: 'u5', entrevistador_nome: 'Diego Lima', situacao: 'agendada', obs: null, avisado: true },
      { id: 'en2', candidatura_id: 'rc2', quando: fut(3, 9, 0), duracao: 45, modo: 'video', local: 'https://meet.exemplo.com/sala-rh', entrevistador: 'u2', entrevistador_nome: 'Ana Souza', situacao: 'agendada', obs: null, avisado: true },
      { id: 'en3', candidatura_id: 'rc3', quando: fut(-2, 10, 0), duracao: 60, modo: 'presencial', local: 'Sala de reunião', entrevistador: 'u2', entrevistador_nome: 'Ana Souza', situacao: 'realizada', obs: 'Compareceu no horário.', avisado: true }];
    const AVG = { id: 'av1', por: 'Diego Lima', papel: 'gestor', media: 4.3, recomendacao: 'avancar', em: d(1), minha: false, parecer: 'Domina a operação e o setup da extrusora. Respondeu bem sobre parada de máquina. Precisa reciclar a NR-12.',
      notas: [{ id: 'tec', texto: ROT[0].texto, nota: 5 }, { id: 'exp', texto: ROT[1].texto, nota: 5 }, { id: 'com', texto: ROT[2].texto, nota: 4 }, { id: 'seg', texto: ROT[3].texto, nota: 3 }] };
    const INDS = [{ id: 'in1', nome: 'Carlos Menezes', codigo: '4f2a9c1b7e', ativo: true, colaborador_id: 'k1', setor: 'Produção', candidatos: 3, em_andamento: 2, contratados: 1 },
      { id: 'in2', nome: 'Fernanda Rocha', codigo: '9b3d5e7a2c', ativo: true, colaborador_id: 'k2', setor: 'Almoxarifado', candidatos: 1, em_andamento: 1, contratados: 0 },
      { id: 'in3', nome: 'Jorge Batista', codigo: '1c8e4a6f0d', ativo: true, colaborador_id: 'k3', setor: 'Manutenção', candidatos: 0, em_andamento: 0, contratados: 0 },
      { id: 'in4', nome: 'Agência Parceira Exemplo', codigo: '7a0b2c4d6e', ativo: false, colaborador_id: null, setor: null, candidatos: 2, em_andamento: 0, contratados: 0 }];
    const nomeCd = (id) => CD.find(c => c.id === id)?.nome;
    const FILA = { candidatos: [{ id: 'rc2', numero: 44, vaga_id: 'rv1', vaga: 'Operador de extrusora', vaga_numero: 7, nome: 'Tiago Nunes Barbosa', escolaridade: 'tecnico', nota_ia: 79, obrigatorios_faltando: 0, eliminatorias: 0, nota_rh: 4, etapa: 'Avaliação do gestor', desde: d(1), avaliada: false, media: null, recomendacao: null },
        { id: 'rc3', numero: 39, vaga_id: 'rv1', vaga: 'Operador de extrusora', vaga_numero: 7, nome: 'Sandro Melo Pires', escolaridade: 'medio', nota_ia: 64, obrigatorios_faltando: 0, eliminatorias: 0, nota_rh: 3, etapa: 'Avaliação do gestor', desde: d(1), avaliada: false, media: null, recomendacao: null },
        { id: 'rc1', numero: 41, vaga_id: 'rv1', vaga: 'Operador de extrusora', vaga_numero: 7, nome: 'Marina Lopes Ferreira', escolaridade: 'medio', nota_ia: 93, obrigatorios_faltando: 0, eliminatorias: 0, nota_rh: 4, etapa: 'Avaliação do gestor', desde: d(2), avaliada: true, media: 4.3, recomendacao: 'avancar' }],
      entrevistas: [{ ...ENT[0], entrevistador: (window.USER_ID || 'u1'), candidato: 'Marina Lopes Ferreira', vaga: 'Operador de extrusora', numero: 41 }] };
    const { email, telefone, whatsapp_ok, pretensao, origem, banco_talentos, ...FICHA_G } = FICHA;
    Object.assign(window.RPC, { recr_vaga_extras: (a) => (a.p_vaga === 'rv1' ? { rc1: { gestor: { media: 4.3, recomendacao: 'avancar', por: 'Diego Lima' }, entrevista: ENT[0].quando }, rc2: { entrevista: ENT[1].quando }, rc6: { indicador: 'Carlos Menezes' }, rc3: { indicador: 'Fernanda Rocha' } } : {}),
      recr_extras: () => ({ avaliacoes: [AVG], entrevistas: [ENT[0]], indicador: null }),
      recr_agenda: () => ENT.map(n => ({ ...n, candidato: nomeCd(n.candidatura_id), telefone: '8199999012' + n.id.slice(-1), vaga: 'Operador de extrusora', vaga_id: 'rv1', vaga_numero: 7, numero: CD.find(c => c.id === n.candidatura_id).numero })),
      recr_indicadores_lista: () => INDS, recr_indicadores_gerar: () => 0, recr_indicador_salvar: () => 'in9', recr_gestor_tem: () => true, recr_gestor_fila: () => FILA,
      recr_gestor_candidatura: () => ({ id: 'rc2', numero: 44, respostas: DET.respostas, eliminatorias: 0, ia: { ...DET.ia, resumo: 'Técnico em plásticos com três anos como operador de extrusora de perfis. Disponível para revezamento. Não informa curso de NR-12.',
          aderencia: ad('sim', 'Operador de extrusora de perfis na Polímeros Sigma de 03/2023 a 10/2026', 'sim', 'Curso técnico em plásticos concluído', 'sim', 'Respondeu "sim" à pergunta sobre revezamento', 'sem_informacao', 'A ficha não cita NR-12'),
          pontos_atencao: ['Experiência é com perfis, não com filme', 'Confirmar se tem NR-12'] }, nota_ia: 79, obrigatorios_faltando: 0, ia_em: d(2), nota_rh: 4, parecer: 'Boa postura na entrevista. Experiência em linha parecida, vale a avaliação técnica do gestor.', criado_em: d(5),
        candidato: { ...FICHA_G, id: 'prc2', nome: 'Tiago Nunes Barbosa', escolaridade: 'tecnico', curso: 'Técnico em plásticos', cursos: 'Operador de ponte rolante', resumo: 'Três anos em extrusão de perfis, com rotina de setup e controle dimensional.', curriculo_nome: 'curriculo-tiago.pdf',
          experiencias: [{ empresa: 'Polímeros Sigma', cargo: 'Operador de extrusora', inicio: '2023-03', fim: '2026-10', atividades: 'Operação de extrusora de perfis, setup e controle dimensional.' }] },
        vaga: { id: 'rv1', numero: 7, titulo: 'Operador de extrusora', setor: 'Produção', requisitos: REQ, perguntas: PER, roteiro: ROT }, minha: null, entrevistas: [ENT[1]] }) });
    for (const f of ['recr_vaga_roteiro', 'recr_etapa_gestor', 'recr_avaliar', 'recr_entrevista_salvar', 'recr_entrevista_situacao']) window.RPC[f] = () => null;
    window.RPC.recr_pub_inscrever_ind = window.RPC.recr_pub_inscrever;
    for (const f of ['recr_config_salvar', 'recr_etapa_salvar', 'recr_vaga_salvar', 'recr_vaga_situacao', 'recr_mover', 'recr_parecer', 'recr_candidato_excluir', 'recr_curriculo_registrar']) window.RPC[f] = () => null;
    window.FN = Object.assign(window.FN || {}, { triagem: () => ({ ok: true }), curriculo: () => ({ ok: true }), triar: () => ({ ok: true }) }); }
  // Rastreamento da frota (SQL 211): posições fictícias em torno de uma base fictícia
  { const m = (n) => new Date(Date.now() - n * 60000).toISOString(), B = [-8.283, -35.976];
    const v = (i, codigo, placa, tipo, motorista, estado, x = {}) => ({ veiculo_id: 'rv' + i, codigo, placa, tipo, motorista, situacao_veiculo: 'ativo', dispositivo_id: estado === 'sem_rastreador' ? null : 'rd' + i,
      identificador: estado === 'sem_rastreador' ? null : '86000000000000' + i, apelido: null, lat: null, lng: null, velocidade: null, direcao: null, ignicao: null, odometro_km: null, posicao_em: null, movendo_desde: null, parado_desde: null, na_base: null, excesso: false, estado, ...x });
    const FR = [
      v(1, 'TRK-01', 'ABC1D23', 'truck', 'Paulo Santos', 'movendo', { lat: -8.2412, lng: -35.8921, velocidade: 72, direcao: 80, ignicao: true, odometro_km: 118962.4, posicao_em: m(0.4), movendo_desde: m(48), na_base: false }),
      v(2, 'CAR-01', 'XYZ9A87', 'carreta', 'Cícero Melo', 'movendo', { lat: -8.3391, lng: -36.0718, velocidade: 96, direcao: 250, ignicao: true, odometro_km: 402377.9, posicao_em: m(0.7), movendo_desde: m(112), na_base: false, excesso: true }),
      v(3, 'VUC-01', 'QWE4R56', 'vuc', 'José Almeida', 'parado', { lat: -8.2671, lng: -35.9342, velocidade: 0, ignicao: true, odometro_km: 46128.3, posicao_em: m(1), parado_desde: m(27), na_base: false }),
      v(4, 'VUC-02', 'RTY7U89', 'vuc', 'Marcos Lima', 'desligado', { lat: -8.2832, lng: -35.9763, velocidade: 0, ignicao: false, odometro_km: 31540.0, posicao_em: m(3), parado_desde: m(190), na_base: true }),
      v(5, 'TRK-02', 'FGH2J45', 'truck', 'Antônio Reis', 'sem_sinal', { lat: -8.3105, lng: -35.8404, velocidade: 0, ignicao: false, odometro_km: 87410.6, posicao_em: m(260), parado_desde: m(260), na_base: false }),
      v(6, 'UTL-01', 'KLM3N67', 'utilitário', null, 'sem_posicao'), v(7, 'UTL-02', 'PQR5S01', 'utilitário', null, 'sem_rastreador')];
    const CFG = { empresa_id: E, ativo: true, fornecedor: 'Rastreador Exemplo', consulta_papeis: ['admin', 'diretor', 'financeiro', 'portaria'], parado_min: 5, sem_sinal_min: 30, velocidade_max: 90, atualizar_seg: 30, guardar_dias: 90,
      base_lat: B[0], base_lng: B[1], base_raio_m: 300, chave_final: '7c3e', chave_gerada_em: m(60 * 26), chave_gerada_por: 'Ana Souza', ultima_recepcao: m(0.4), recebidas: 18452, recusadas: 37, tem_chave: true, admin: true };
    // caminho do dia do TRK-01: sai da base, para duas vezes e segue
    const t0 = Math.floor(new Date(new Date().toISOString().slice(0, 10) + 'T10:00:00Z').getTime() / 1000), TR = []; let t = t0;
    const anda = (de, ate, n, vel) => { for (let i = 1; i <= n; i++) { t += 60; TR.push([+(de[0] + (ate[0] - de[0]) * i / n).toFixed(6), +(de[1] + (ate[1] - de[1]) * i / n).toFixed(6), t, vel, true]); } };
    const para = (p, min) => { for (let i = 0; i < min; i += 2) { t += 120; TR.push([p[0], p[1], t, 0, true]); } };
    const P1 = [-8.2702, -35.9521], P2 = [-8.2548, -35.9204], P3 = [-8.2412, -35.8921];
    TR.push([B[0], B[1], t, 0, true]); anda(B, P1, 9, 38); para(P1, 22); anda(P1, P2, 8, 52); para(P2, 14); anda(P2, P3, 7, 72);
    Object.assign(window.RPC, { rast_ve: () => true, rast_configurar: () => ({ ...CFG }), rast_frota: () => ({ agora: new Date().toISOString(), veiculos: FR }),
      rast_dispositivos_lista: () => ({ dispositivos: FR.filter(x => x.dispositivo_id).map((x, i) => ({ id: x.dispositivo_id, veiculo_id: x.veiculo_id, codigo: x.codigo, placa: x.placa, identificador: x.identificador, apelido: i < 2 ? 'Cabine' : null, ativo: true,
          instalado_em: new Date(Date.now() - (40 + i * 3) * 864e5).toISOString().slice(0, 10), observacao: null, posicao_em: x.posicao_em, posicoes: [4120, 5230, 3980, 2710, 2412, 0][i] })),
        veiculos: FR.map(x => ({ id: x.veiculo_id, codigo: x.codigo, placa: x.placa, tipo: x.tipo })) }),
      rast_trajeto: (a) => (a.p_veiculo === 'rv1' ? TR : []), rast_chave_gerar: () => 'chave-de-exemplo-nao-e-uma-chave-real-0000000000000000000000000', rast_simular: () => ({ gravadas: 1, repetidas: 0, invalidas: 0, desconhecidos: [] }), rast_limpar_testes: () => 0 });
    for (const f of ['rast_config_salvar', 'rast_dispositivo_salvar', 'rast_dispositivo_excluir']) window.RPC[f] = () => null; }
  // Patrimônio físico e descarte (SQL 205): bens fictícios, sem valor
  { const dd = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const bem = (n, descricao, x = {}) => ({ id: 'pf' + n, numero: n, plaqueta: 'PAT-' + String(n).padStart(6, '0'), descricao, classe: 'Controle físico (sem valor contábil)', marca: null, modelo: null, serie: null, local: 'Almoxarifado', responsavel: null,
      situacao: 'em_uso', controle_fisico: true, estado: 'bom', fora_uso_desde: null, destino: null, destino_obs: null, destino_aprovado_por: null, destino_aprovado_em: null, data_aquisicao: dd(-3), baixa_data: null, fotos: 0, ...x });
    const fora = (dias, destino, x = {}) => ({ situacao: 'ocioso', fora_uso_desde: dd(-dias), destino, ...x });
    const PF = [
      bem(1, 'Furadeira de bancada', { marca: 'Motomil', modelo: 'FBM-160', local: 'Almoxarifado, estante 3', estado: 'bom', fotos: 1 }),
      bem(2, 'Motor elétrico trifásico 5 cv', { marca: 'WEG', serie: '10458831', local: 'Almoxarifado, fundo', estado: 'sucata', fotos: 2, ...fora(48, 'vender', { destino_obs: 'Bobina queimada. Vender como sucata de cobre; dois sucateiros cotados.' }) }),
      bem(3, 'Balança de plataforma 300 kg', { marca: 'Balmak', local: 'Almoxarifado, fundo', estado: 'quebrado', fotos: 1, ...fora(21, 'consertar', { destino_obs: 'Célula de carga com defeito. Orçamento pedido.' }) }),
      bem(4, 'Paleteira manual 2 t', { local: 'Expedição', estado: 'quebrado', ...fora(9, 'a_definir') }),
      bem(5, 'Compressor de ar 10 pés', { marca: 'Schulz', local: 'Manutenção', estado: 'sucata', fotos: 1, ...fora(35, 'descartar', { destino_obs: 'Cabeçote trincado, sem conserto.', destino_aprovado_por: 'Juliana Prado', destino_aprovado_em: dd(-2) + 'T14:00:00Z' }) }),
      bem(6, 'Armário de aço 2 portas', { local: 'Almoxarifado, entrada', estado: 'regular' }),
      bem(7, 'Esmerilhadeira angular', { marca: 'Bosch', local: 'Manutenção', estado: 'bom' }),
      bem(8, 'Bomba d\'água 1 cv', { local: 'Recuperadora', estado: 'sucata', ...fora(62, 'doar', { destino_obs: 'Doar para a oficina-escola do bairro.' }) }),
      bem(9, 'Extrusora balão EX-01', { classe: 'Máquinas e equipamentos', controle_fisico: false, local: 'Extrusão', estado: null, data_aquisicao: '2019-03-10' })];
    window.RPC.af_fisico_lista = () => ({ parametros: { aprovar_destino: true, dias_alerta_descarte: 30, etiqueta_faixa: true, fisico_editar_papeis: ['admin'] }, opera: true, aprova: true, baixa: true, edita: true, bens: PF });
    window.RPC.af_fisico_editar = () => null; window.RPC.af_fisico_excluir = () => [];
    for (const f of ['af_bem_estado', 'af_destino_aprovar', 'af_baixar']) window.RPC[f] = () => null;
    window.RPC.af_achado_cadastrar = () => ({ id: 'pf1', numero: 1, plaqueta: 'PAT-000001' }); }
  window.RPC.prob_anexar = () => 'px9'; window.RPC.prob_anexo_excluir = () => null;
  window.RPC.prob_pessoas = () => PES.map(([user_id, nome, papel]) => ({ user_id, nome, papel }));
  window.RPC.prob_pareto = (a) => (PAR[a.p_fonte] || []).map(([nome, valor, qtd]) => ({ nome, valor, qtd }));
  for (const f of ['prob_abrir', 'prob_salvar', 'prob_acao_salvar', 'prob_acao_situacao', 'prob_encerrar', 'prob_cancelar', 'prob_reabrir', 'prob_acao_reabrir', 'prob_comentar', 'prob_config_salvar', 'prob_modelos_salvar', 'prob_acao_tipo', 'prob_anexo_classificar']) window.RPC[f] = () => null;
}

// ---------- padrão de relatórios (SQL 174): catálogo, emissões, variantes e parâmetros ----------
{
  const emp = DB.empresas[0].id, ha = (dias, hh, mm) => { const d = new Date(); d.setDate(d.getDate() - dias); d.setHours(hh, mm, 0, 0); return d.toISOString(); };
  const loc = DB.est_locais?.[0];
  const kx = (aba, busca) => ({ c: [{ k: '#ano-global', t: 's', v: String(new Date().getFullYear()) }, { k: '#kx-abas', t: 'f', v: aba, a: 'a' }, { k: '#kx-loc', t: 's', v: loc?.id || '' }, { k: '#kx-bus', t: 'i', v: busca }] });
  const pk = (visao, busca) => [['Ano de trabalho', String(new Date().getFullYear())], ['Visão', visao], ['Local', loc?.nome || ''], ['Busca (código ou descrição)', busca]];
  DB.relp_config = [{ empresa_id: emp, registrar: true, meses_historico: 24, variante_publica: 'gerencia', cnpj_cabecalho: true }];
  DB.relp_catalogo = [['EST002', 1, 'Kardex – planilha', 'estoque/kardex'], ['FIN009', 1, 'Extrato das contas', 'conferencia'], ['FIN019', 1, 'Carteira cedida', 'fidc-carteira'], ['FIN019', 2, 'Carteira cedida – planilha', 'fidc-carteira'],
    ['FIS002', 1, 'Apuração de Impostos – planilha', 'fiscal/apuracao'], ['CMP002', 1, 'Pedido de compra', 'compras/pedidos'], ['CTB006', 1, 'Mapa de depreciação', 'contab/imobilizado'], ['RHT001', 1, 'Relação de colaboradores', 'rh/colaboradores']]
    .map(([tela, seq, nome, rota], i) => ({ id: i + 1, tela, seq, codigo: `${tela}-R0${seq}`, nome, rota }));
  const E = (numero, dias, hh, mm, codigo, formato, quem, parametros, filtros, rota, tipo = 'relatorio') => { const c = DB.relp_catalogo.find(x => x.codigo === codigo);
    return { id: 'rem' + numero, empresa_id: emp, numero, codigo, nome: c.nome, tela: c.tela, rota: rota || c.rota, formato, tipo, parametros, filtros, usuario_id: quem === 'Renata Alves' ? 'u1' : 'u-' + quem, usuario_nome: quem, emitido_em: ha(dias, hh, mm) }; };
  DB.relp_emissoes = [
    E(131, 0, 9, 42, 'EST002-R01', 'xlsx', 'Renata Alves', pk('Saldo por produto', 'resina'), kx('produtos', 'resina')),
    E(130, 0, 9, 15, 'FIN019-R01', 'pdf', 'Renata Alves', [['Ano de trabalho', '2026'], ['Visão', 'Títulos'], ['Fundo', ''], ['Situação', 'Em risco']], { c: [] }),
    E(129, 1, 16, 30, 'CMP002-R01', 'pdf', 'Carlos Lima', [], null, 'compras/pedidos', 'documento'),
    E(128, 1, 11, 5, 'FIS002-R01', 'xlsx', 'Renata Alves', [['Ano de trabalho', '2026'], ['Mês', 'Out/2026'], ['Visão', 'Livro por CFOP / CST']], { c: [] }),
    E(127, 2, 14, 20, 'EST002-R01', 'xlsx', 'Marcos Silva', pk('Movimentos', ''), kx('movs', '')),
    E(126, 4, 8, 50, 'CTB006-R01', 'pdf', 'Renata Alves', [['Ano de trabalho', '2026'], ['Posição em', '31/10/2026'], ['Período de', '01/2026'], ['Até', '10/2026']], { c: [] }),
    E(125, 6, 10, 12, 'FIN009-R01', 'pdf', 'Renata Alves', [['Ano de trabalho', '2026'], ['Conta', ''], ['De', '01/10/2026'], ['Até', '31/10/2026']], { c: [] }),
    E(124, 9, 15, 40, 'RHT001-R01', 'pdf', 'Carlos Lima', [['Ano de trabalho', '2026'], ['Situação', 'Ativos'], ['Setor', '']], { c: [] }),
  ];
  DB.relp_variantes = [
    { id: 'rv1', empresa_id: emp, tela: 'EST002', rota: 'estoque/kardex', nome: 'Resinas – saldo por produto', parametros: pk('Saldo por produto', 'resina').slice(1), filtros: kx('produtos', 'resina'), publica: true, usuario_id: 'u1', usuario_nome: 'Renata Alves', atualizado_em: ha(3, 10, 0) },
    { id: 'rv2', empresa_id: emp, tela: 'EST002', rota: 'estoque/kardex', nome: 'Movimentos – todos os locais', parametros: [['Visão', 'Movimentos'], ['Local', ''], ['Busca (código ou descrição)', '']], filtros: { c: [{ k: '#kx-abas', t: 'f', v: 'movs', a: 'a' }, { k: '#kx-loc', t: 's', v: '' }, { k: '#kx-bus', t: 'i', v: '' }] }, publica: false, usuario_id: 'u1', usuario_nome: 'Renata Alves', atualizado_em: ha(8, 9, 0) },
  ];
  window.RPC.relp_emitir = (a) => {
    const tela = a.p_tela || 'GER'; let c = DB.relp_catalogo.find(x => x.tela === tela && x.nome.toLowerCase() === a.p_nome.toLowerCase());
    if (!c) { const seq = Math.max(0, ...DB.relp_catalogo.filter(x => x.tela === tela).map(x => x.seq)) + 1; c = { id: DB.relp_catalogo.length + 1, tela, seq, codigo: `${tela}-R${String(seq).padStart(2, '0')}`, nome: a.p_nome, rota: a.p_rota }; DB.relp_catalogo.push(c); }
    const numero = Math.max(...DB.relp_emissoes.map(x => x.numero)) + 1;
    DB.relp_emissoes.unshift({ id: 'rem' + numero, empresa_id: emp, numero, codigo: c.codigo, nome: c.nome, tela, rota: a.p_rota, formato: a.p_formato, tipo: a.p_tipo, parametros: a.p_parametros, filtros: a.p_filtros, usuario_id: 'u1', usuario_nome: 'Renata Alves', emitido_em: new Date().toISOString() });
    return { codigo: c.codigo, numero, usuario: 'Renata Alves', emitido_em: new Date().toISOString(), cnpj: DB.empresas[0].cnpj };
  };
  window.RPC.relp_variante_salvar = (a) => { DB.relp_variantes.push({ id: 'rv' + (DB.relp_variantes.length + 1), empresa_id: emp, tela: a.p_tela, rota: a.p_rota, nome: a.p_nome, parametros: a.p_parametros, filtros: a.p_filtros, publica: a.p_publica, usuario_id: 'u1', usuario_nome: 'Renata Alves', atualizado_em: new Date().toISOString() }); return 'rvn'; };
  window.RPC.relp_variante_excluir = (a) => { DB.relp_variantes = DB.relp_variantes.filter(v => v.id !== a.p_id); return null; };
  window.RPC.relp_config_salvar = () => null;
}

// ---------- leitor de código de barras: nota de entrada com chave válida (a mesma do recebimento do PC 117) ----------
{
  const dv = (c) => { let s = 0, p = 2; for (let i = c.length - 1; i >= 0; i--) { s += +c[i] * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
  const hoje = new Date(), aamm = String(hoje.getFullYear()).slice(2) + String(hoje.getMonth() + 1).padStart(2, '0');
  const chave = (cnpj, numero) => { const b = '26' + aamm + cnpj + '55' + '001' + String(numero).padStart(9, '0') + '1' + '00077310'; return b + dv(b); };
  const ped = DB.compras_pedidos.find(p => p.numero === 117), E0 = DB.empresas[0].id, iso = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
  window.CHAVE_LIDA = chave('11222333000144', 77310);
  if (!DB.nfe_notas.some(n => n.id === 'nf-cf1')) DB.nfe_notas.push({ id: 'nf-cf1', empresa_id: E0, chave: window.CHAVE_LIDA, modelo: 55, serie: '1', numero: 77310, emissao: iso(-2), tipo: 'entrada', emissao_propria: false, finalidade: '1',
    natureza: 'VENDA DE PRODUÇÃO', cfops: ['5101'], emit_nome: 'RESINAS DO BRASIL S.A.', emit_doc: '11222333000144', dest_nome: DB.empresas[0].razao_social, favorecido_id: ped?.favorecido_id, v_prod: 87570, v_nf: 87570, situacao: 'autorizada', eventos: [] });
  else Object.assign(DB.nfe_notas.find(n => n.id === 'nf-cf1'), { chave: window.CHAVE_LIDA, favorecido_id: ped?.favorecido_id });
  window.CHAVE_SEFAZ = chave('23456789000101', 8841);
  const dfe = DB.dfe_documentos?.find(d => d.situacao === 'xml_disponivel' && /COLOR MASTER/.test(d.emitente_nome)); if (dfe) dfe.chave = window.CHAVE_SEFAZ;
  window.CHAVE_FORA = chave('34567890000112', 5120);
}

// ---------- etiquetas de mercadoria (SQL 175): código por produto e por lote, lote da NF 77310 e seu saldo ----------
{
  let n = 100; const E0 = DB.empresas[0].id, hoje = new Date().toISOString().slice(0, 10);
  DB.produtos.forEach(p => { p.etiqueta = 'P' + String(++n).padStart(7, '0'); });
  DB.est_lotes.forEach(l => { l.etiqueta = 'L' + String(++n).padStart(7, '0'); });
  const p = DB.produtos.find(x => x.codigo === 'MP-001'), locMP = DB.est_locais.find(l => l.finalidade === 'materia_prima') || DB.est_locais[0], tm = DB.est_tipos_movimento.find(t => t.codigo === 'COMPRA') || DB.est_tipos_movimento[0];
  if (p && locMP) {
    const lote = { id: 'lt-nf77310', empresa_id: E0, produto_id: p.id, codigo: 'NF77310-1', lote_fornecedor: 'BRK 7915', origem: 'compra', etiqueta: 'L0000123' };
    DB.est_lotes.push(lote);
    DB.est_movimentos.push({ id: 'mv-nf77310', empresa_id: E0, data: hoje, produto_id: p.id, local_id: locMP.id, lote_id: lote.id, tipo_movimento_id: tm.id, quantidade: 10000, custo_unitario: 8.715, valor: 87150, nota_id: 'nf-cf1', documento: 'NF 77310', estorno_de: null, criado_em: new Date().toISOString() });
    DB.est_saldos.push({ id: 'sd-nf77310', empresa_id: E0, produto_id: p.id, local_id: locMP.id, lote_id: lote.id, quantidade: 10000, valor: 87150, ultimo_movimento: hoje });
  }
  DB.etq_config = [];
  window.RPC.est_transferir = window.RPC.est_transferir || (() => 'trf1');
  window.RPC.etq_config_salvar = () => null;
}

// ---------- requisição de material ao almoxarifado (SQL 176) ----------
{
  const E0 = DB.empresas[0].id, uc = DB.est_locais.find(l => l.finalidade === 'uso_consumo'), ins = DB.est_locais.find(l => l.finalidade === 'insumo');
  const ha = (dias, hh, mm) => { const d = new Date(); d.setDate(d.getDate() - dias); d.setHours(hh, mm, 0, 0); return d.toISOString(); };
  let n = 900;
  const P = [['UC-101', 'PAPEL A4 RESMA 500 FOLHAS', 'UN', 86, 28.9], ['UC-102', 'CANETA ESFEROGRAFICA AZUL', 'UN', 240, 1.35], ['UC-103', 'TONER IMPRESSORA HP 85A', 'UN', 5, 389], ['UC-104', 'MASCARA PFF2', 'UN', 320, 2.8],
    ['UC-105', 'DETERGENTE NEUTRO 5 L', 'UN', 22, 31.5], ['UC-106', 'PROTETOR AURICULAR TIPO PLUG', 'PAR', 150, 1.9], ['UC-107', 'GRAMPEADOR DE MESA', 'UN', 0, 34]].map(([codigo, descricao, unidade, saldo, custo]) => {
    const p = { id: 'alp' + (++n), empresa_id: E0, codigo, descricao, unidade, tipo: 'uso_consumo', tipo_sped: '07', ativo: true, controla_lote: false, local_padrao_id: uc.id, etiqueta: 'P' + String(n).padStart(7, '0') };
    DB.produtos.push(p); if (saldo) DB.est_saldos.push({ id: 'als' + n, empresa_id: E0, produto_id: p.id, local_id: uc.id, lote_id: null, quantidade: saldo, valor: saldo * custo, ultimo_movimento: ha(3, 9, 0).slice(0, 10) });
    return { ...p, saldo, custo }; });
  const luva = DB.produtos.find(x => x.codigo === 'UC-010'); if (luva) { luva.local_padrao_id = uc.id; P.push({ ...luva, saldo: 240, custo: 4.1 }); }
  const ctrl = new Set([P[2].id]), cod = (c) => P.find(p => p.codigo === c), K = DB.rh_colaboradores;
  DB.alm_config = [{ empresa_id: E0, valor_aprovacao: 500, papeis_almoxarife: ['admin', 'diretor', 'compras'], almoxarifes: [], papeis_aprovador: ['admin', 'diretor'], aprovadores: [], exigir_cracha: false, permitir_balcao: true, locais: null }];
  const R = (numero, sit, origem, quemI, sol, dias, hh, motivo, itens, extra = {}) => { const k = K[quemI]; const id = 'alr' + numero;
    DB.alm_requisicao_itens.push(...itens.map(([c, q, ent], i) => ({ id: id + 'i' + i, requisicao_id: id, empresa_id: E0, produto_id: cod(c).id, codigo: c, descricao: cod(c).descricao, unidade: cod(c).unidade, quantidade: q, qtd_entregue: ent || 0, controlado: ctrl.has(cod(c).id) })));
    return { id, empresa_id: E0, numero, situacao: sit, origem, solicitante_id: sol[0], solicitante_nome: sol[1], colaborador_id: k.id, para_nome: k.nome, setor: k.setor, motivo, valor_estimado: itens.reduce((t, [c, q]) => t + q * cod(c).custo, 0), criado_em: ha(dias, hh, 10), atualizado_em: ha(dias, hh, 10), ...extra }; };
  DB.alm_requisicao_itens = []; const EU = ['u1', 'Renata Alves'], DI = ['u5', 'Diego Martins'], BE = ['u4', 'Beatriz Rocha'];
  DB.alm_requisicoes = [
    R(48, 'aberta', 'pedido', 3, DI, 0, 8, 'Reposição do administrativo', [['UC-101', 10], ['UC-102', 24]]),
    R(47, 'aprovacao', 'pedido', 3, DI, 0, 9, 'Impressora da recepção sem toner', [['UC-103', 1]], { motivo_aprovacao: 'item controlado: TONER IMPRESSORA HP 85A' }),
    R(46, 'parcial', 'pedido', 0, EU, 1, 14, 'EPI da extrusão para a semana', [['UC-104', 60, 60], ['UC-106', 40, 20], ['UC-010', 30, 30]]),
    R(45, 'atendida', 'balcao', 1, BE, 1, 10, 'Limpeza do refeitório', [['UC-105', 4, 4]]),
    R(44, 'atendida', 'pedido', 2, EU, 3, 11, 'Material de escritório do faturamento', [['UC-101', 6, 6], ['UC-102', 12, 12]]),
    R(43, 'recusada', 'pedido', 3, DI, 5, 15, null, [['UC-101', 30]], { motivo_aprovacao: 'valor estimado de R$ 867,00 acima do limite de R$ 500,00', decidido_nome: 'Carlos Lima', decidido_em: ha(5, 16, 0), decisao_motivo: 'Quantidade acima do consumo do mês. Peça 10 resmas.' }),
    R(42, 'atendida', 'balcao', 0, BE, 6, 7, 'Troca de turno', [['UC-104', 20, 20], ['UC-106', 20, 20]]),
    R(41, 'encerrada', 'pedido', 4, EU, 9, 13, 'Manutenção', [['UC-010', 20, 12], ['UC-107', 1, 0]], { encerrado_motivo: 'Grampeador sem saldo; pedido de compra aberto.' }),
  ];
  const Et = (req, dias, hh, nomeI, cracha, valor, obs) => ({ id: 'ale' + req + dias + hh, empresa_id: E0, requisicao_id: 'alr' + req, entregue_por: 'u4', entregue_nome: 'Beatriz Rocha', retirou_colaborador_id: K[nomeI].id, retirou_nome: K[nomeI].nome, cracha_lido: cracha, valor, observacao: obs || null, entregue_em: ha(dias, hh, 30) });
  DB.alm_entregas = [Et(46, 1, 15, 0, true, 329), Et(45, 1, 10, 1, true, 126), Et(44, 3, 13, 2, false, 189.6), Et(42, 6, 7, 0, true, 94), Et(41, 8, 9, 4, true, 49.2, 'Levou 12 pares; o restante não tinha.')];
  DB.alm_devolucoes = [{ id: 'ald1', empresa_id: E0, numero: 2, requisicao_id: 'alr41', devolveu_nome: K[4].nome, recebido_nome: 'Beatriz Rocha', cracha_lido: true, motivo: 'Sobrou da troca de turno', criado_em: '2026-11-18T16:20:00Z',
    alm_devolucao_itens: DB.alm_requisicao_itens.filter(i => i.requisicao_id === 'alr41' && i.qtd_entregue > 0).map(i => ({ quantidade: 2, estado: 'boa', produto_id: i.produto_id })) }];
  DB.alm_controlados = [...ctrl].map(produto_id => ({ produto_id, empresa_id: E0 }));
  const saldoDe = (pid) => DB.est_saldos.filter(s => s.produto_id === pid && [uc.id, ins?.id].includes(s.local_id)).reduce((t, s) => t + +s.quantidade, 0);
  Object.assign(window.RPC, {
    alm_almoxarife: () => true, alm_aprovador: () => true,
    alm_valores: (a) => (a.p_ids || []).map(id => { const r = DB.alm_requisicoes.find(x => x.id === id); return r ? { requisicao_id: id, valor_estimado: r.valor_estimado, motivo_detalhe: r.motivo_detalhe || r.motivo_aprovacao || null, entregas: Object.fromEntries(DB.alm_entregas.filter(e => e.requisicao_id === id).map(e => [e.id, e.valor])) } : null; }).filter(Boolean),
    alm_catalogo: () => P.map(p => ({ produto_id: p.id, codigo: p.codigo, descricao: p.descricao, unidade: p.unidade, saldo: saldoDe(p.id), controlado: ctrl.has(p.id), custo: p.custo, etiqueta: p.etiqueta })).sort((a, b) => a.descricao.localeCompare(b.descricao)),
    alm_saldos: (a) => DB.est_saldos.filter(s => a.p_produtos.includes(s.produto_id) && s.local_id === uc.id && +s.quantidade).map(s => ({ produto_id: s.produto_id, local_id: s.local_id, local_nome: uc.nome, quantidade: +s.quantidade })),
    alm_pessoas: () => K.map(k => ({ colaborador_id: k.id, nome: k.nome, matricula: k.matricula, setor: k.setor })),
    alm_cracha: (a) => { const c = DB.crachas.find(x => x.codigo === a.p_codigo); return c ? { achou: true, colaborador_id: c.colaborador_id, nome: c.nome, setor: c.setor, tipo: 'colaborador', valido: true, situacao: 'válido' } : { achou: false }; },
    alm_usuarios: () => DB.membros.map(m => ({ user_id: m.user_id, nome: m.nome, papel: m.papel })),
    alm_requisitar: (a) => { const numero = Math.max(...DB.alm_requisicoes.map(r => r.numero)) + 1, id = 'alr' + numero, k = K.find(x => x.id === a.p_colaborador) || K[3];
      const valor = a.p_itens.reduce((t, i) => t + i.quantidade * (P.find(p => p.id === i.produto_id)?.custo || 0), 0), cs = a.p_itens.filter(i => ctrl.has(i.produto_id)).map(i => P.find(p => p.id === i.produto_id).descricao);
      const mot = [cs.length ? 'item controlado: ' + cs.join(', ') : '', valor > 500 ? 'valor estimado acima do limite de R$ 500,00' : ''].filter(Boolean).join('; ') || null;
      DB.alm_requisicao_itens.push(...a.p_itens.map((i, x) => { const p = P.find(y => y.id === i.produto_id); return { id: id + 'i' + x, requisicao_id: id, empresa_id: E0, produto_id: p.id, codigo: p.codigo, descricao: p.descricao, unidade: p.unidade, quantidade: i.quantidade, qtd_entregue: 0, controlado: ctrl.has(p.id) }; }));
      DB.alm_requisicoes.unshift({ id, empresa_id: E0, numero, situacao: mot ? 'aprovacao' : 'aberta', origem: a.p_origem || 'pedido', solicitante_id: 'u1', solicitante_nome: 'Renata Alves', colaborador_id: k.id, para_nome: a.p_para_nome || k.nome, setor: k.setor, motivo: a.p_motivo, valor_estimado: valor, motivo_aprovacao: mot, criado_em: new Date().toISOString() });
      return { id, numero, situacao: mot ? 'aprovacao' : 'aberta', motivo_aprovacao: mot }; },
    alm_entregar: (a) => { const r = DB.alm_requisicoes.find(x => x.id === a.p_id); let valor = 0;
      for (const i of a.p_itens) { const it = DB.alm_requisicao_itens.find(x => x.id === i.item_id); it.qtd_entregue += i.quantidade; valor += i.quantidade * (P.find(p => p.id === it.produto_id)?.custo || 0); const s = DB.est_saldos.find(x => x.produto_id === it.produto_id && x.local_id === i.local_id); if (s) s.quantidade -= i.quantidade; }
      r.situacao = DB.alm_requisicao_itens.some(x => x.requisicao_id === r.id && x.qtd_entregue < x.quantidade) ? 'parcial' : 'atendida';
      const k = K.find(x => x.id === a.p_retirou);
      DB.alm_entregas.push({ id: 'ale' + Date.now(), empresa_id: E0, requisicao_id: r.id, entregue_por: 'u1', entregue_nome: 'Renata Alves', retirou_colaborador_id: a.p_retirou, retirou_nome: k?.nome || a.p_retirou_nome, cracha_lido: !!a.p_cracha, valor, observacao: a.p_obs, entregue_em: new Date().toISOString() });
      return { situacao: r.situacao, valor }; },
    alm_balcao: (a) => { const v = window.RPC.alm_requisitar({ p_itens: a.p_itens, p_motivo: a.p_motivo, p_colaborador: a.p_retirou, p_para_nome: a.p_retirou_nome, p_origem: 'balcao' }); if (v.situacao !== 'aberta') return { ...v, entregue: false };
      const e = window.RPC.alm_entregar({ p_id: v.id, p_itens: DB.alm_requisicao_itens.filter(i => i.requisicao_id === v.id).map(i => ({ item_id: i.id, quantidade: i.quantidade, local_id: uc.id })), p_retirou: a.p_retirou, p_retirou_nome: a.p_retirou_nome, p_cracha: a.p_cracha }); return { ...v, ...e, entregue: true }; },
    alm_decidir: (a) => { const r = DB.alm_requisicoes.find(x => x.id === a.p_id); r.situacao = a.p_aprova ? 'aberta' : 'recusada'; r.decidido_nome = 'Renata Alves'; r.decidido_em = new Date().toISOString(); r.decisao_motivo = a.p_motivo; return null; },
    alm_cancelar: (a) => { const r = DB.alm_requisicoes.find(x => x.id === a.p_id); r.situacao = r.situacao === 'parcial' ? 'encerrada' : 'cancelada'; r.encerrado_motivo = a.p_motivo; return r.situacao; },
    alm_devolviveis: (a) => DB.alm_requisicao_itens.filter(i => i.requisicao_id === a.p_requisicao && i.qtd_entregue > 0).map((i, k) => ({ entrega_item_id: 'aei' + i.id, entregue_em: (DB.alm_entregas.find(e => e.requisicao_id === i.requisicao_id) || {}).entregue_em,
      retirou_nome: '', produto_id: i.produto_id, codigo: i.codigo, descricao: i.descricao, unidade: i.unidade, local_id: uc.id, local_nome: uc.nome, lote_id: null, lote: null, entregue: i.qtd_entregue, devolvido: 0, pode_devolver: i.qtd_entregue, prazo_ate: '2026-11-30' })),
    alm_devolver: () => ({ numero: 3, itens: 1, valor: 24 }), alm_devolucao_salvar: () => null,
    alm_config_salvar: () => null, alm_controlar: (a) => { a.p_sim ? ctrl.add(a.p_produto) : ctrl.delete(a.p_produto); return null; },
  });
}

// ---------- endereçamento (SQL 193) — almoxarifado de estantes FICTÍCIO: A a D, 4 prateleiras, 2 níveis ----------
{
  const E0 = DB.empresas[0].id, uc = DB.est_locais.find(l => l.finalidade === 'uso_consumo'), mp = DB.est_locais.find(l => l.codigo === 'MP');
  uc.enderecado = true;
  let n = 4100, o = 0; DB.est_enderecos = [];
  const gera = (loc, ests, prat, niv) => { for (const e of ests) for (let p = 1; p <= prat; p++) for (let v = 1; v <= Math.max(niv, 1); v++) {
    const codigo = `${e}-${String(p).padStart(2, '0')}${niv ? '-' + v : ''}`;
    DB.est_enderecos.push({ id: `en-${loc.codigo}-${codigo}`, empresa_id: E0, local_id: loc.id, codigo, estante: e, prateleira: String(p).padStart(2, '0'), nivel: niv ? String(v) : null, descricao: null, ordem: (o += 10), etiqueta: 'E' + String(++n).padStart(7, '0'), ativo: true }); } };
  gera(uc, ['A', 'B', 'C', 'D'], 4, 2); if (mp) gera(mp, ['R1', 'R2'], 3, 0);
  DB.est_enderecos.push({ id: 'en-UC-PISO-01', empresa_id: E0, local_id: uc.id, codigo: 'PISO-01', estante: 'PISO', prateleira: '01', nivel: null, descricao: 'Paletes perto da porta', ordem: (o += 10), etiqueta: 'E' + String(++n).padStart(7, '0'), ativo: true });
  const en = (loc, c) => DB.est_enderecos.find(x => x.local_id === loc.id && x.codigo === c)?.id, pr = (c) => DB.produtos.find(p => p.codigo === c)?.id;
  DB.est_produto_enderecos = [['UC-101', 'A-01-1'], ['UC-102', 'A-01-2'], ['UC-103', 'A-02-1'], ['UC-104', 'B-01-1'], ['UC-106', 'B-01-2'], ['UC-010', 'B-02-1'], ['UC-105', 'PISO-01']]
    .map(([p, e]) => ({ produto_id: pr(p), local_id: uc.id, empresa_id: E0, endereco_id: en(uc, e) })).filter(x => x.produto_id && x.endereco_id);
  const ENDMP = { 'MP-001': 'R1-01', 'MP-007': 'R1-02', 'MP-021': 'R1-03', 'MP-002': 'R2-01', 'MP-019': 'R2-02' };
  const lista0 = window.RPC.est_ig_lista;
  window.RPC.est_ig_lista = (a) => lista0(a).map(i => { const e = ENDMP[i.codigo] && mp && DB.est_enderecos.find(x => x.local_id === mp.id && x.codigo === ENDMP[i.codigo]);
    return { ...i, endereco_id: e?.id || null, endereco: e?.codigo || null, endereco_ordem: e?.ordem ?? null }; }).sort((x, y) => (x.endereco_ordem ?? 1e9) - (y.endereco_ordem ?? 1e9));
  Object.assign(window.RPC, { est_end_gerar: () => 18, est_end_salvar: () => 'en-novo', est_end_excluir: () => 1, est_end_ordenar: () => null,
    est_end_atribuir: (a) => ({ atribuidos: a.p_itens.filter(x => x.endereco_id).length, removidos: a.p_itens.filter(x => !x.endereco_id).length,
      trocados: a.p_itens.map(x => { const ant = DB.est_produto_enderecos.find(y => y.produto_id === x.produto_id && y.local_id === x.local_id); const de = ant && DB.est_enderecos.find(e => e.id === ant.endereco_id)?.codigo, para = DB.est_enderecos.find(e => e.id === x.endereco_id)?.codigo;
        return de && para && de !== para ? { produto: x.produto_id, de, para } : null; }).filter(Boolean) }), etq_config_endereco_salvar: () => null });
}

// ---------- arquivo morto (SQL 194) — caixas FICTÍCIAS ----------
{
  const E0 = DB.empresas[0].id; let n = 5200;
  const T = [['fiscal', 'Notas fiscais de entrada e saída', 5, true], ['fiscal', 'Livros e apurações fiscais', 5, true], ['fiscal', 'Guias de recolhimento de tributos', 5, true],
    ['contabil', 'Livros contábeis e balanços', 10, false], ['financeiro', 'Comprovantes de pagamento e recebimento', 5, true], ['financeiro', 'Extratos bancários', 5, true],
    ['rh', 'Registro de empregados (livro ou fichas)', null, false], ['rh', 'Folha de pagamento e recibos', 10, false], ['rh', 'Rescisões', 5, false], ['rh', 'Saúde e segurança do trabalho (ASO, PPP, laudos)', 20, false],
    ['administrativo', 'Contratos com clientes e fornecedores', 5, true], ['juridico', 'Processos judiciais e administrativos', null, false]];
  DB.arq_tipos = T.map(([area, nome, prazo_anos, conf], i) => ({ id: 'at' + i, empresa_id: E0, area, nome, prazo_anos, prazo_confirmado: conf, confirmado_nome: conf ? 'Carlos Lima' : null, confirmado_em: conf ? '2026-11-20T10:00:00Z' : null, observacao: conf ? 'Confirmado com a contabilidade' : null, ativo: true }));
  const tp = (nome) => DB.arq_tipos.find(t => t.nome === nome);
  DB.arq_config = [{ empresa_id: E0, papeis_gestor: ['admin', 'financeiro', 'diretor'], arquivistas: [], papeis_consulta: ['admin', 'financeiro', 'diretor', 'compras'], papeis_descarte: ['admin', 'diretor'], emprestimo_dias: 7, descarte_suspenso: false }];
  DB.arq_locais = [{ id: 'al1', empresa_id: E0, nome: 'Sala do arquivo (mezanino)', ativo: true }];
  DB.arq_enderecos = []; let o = 0;
  for (const e of ['A', 'B', 'C', 'D']) for (let p = 1; p <= 4; p++) DB.arq_enderecos.push({ id: `ae-${e}${p}`, empresa_id: E0, local_id: 'al1', codigo: `${e}-0${p}`, ordem: (o += 10), descricao: null, etiqueta: 'S' + String(++n).padStart(7, '0'), ativo: true });
  const desc = (prazo, fim) => (prazo == null ? null : `${+fim.slice(0, 4) + 1 + prazo}-01-01`);
  DB.arq_itens = []; DB.arq_caixas = [];
  const CX = (num, area, setor, titulo, end, itens, extra = {}) => { const id = 'ac' + num;
    itens.forEach(([nome, ini, fim, d], k) => DB.arq_itens.push({ caixa_id: id, empresa_id: E0, tipo_id: tp(nome).id, descricao: d || null, inicio: ini, fim, ordem: k + 1 }));
    const ts = itens.map(([nome, , fim]) => ({ t: tp(nome), fim })), perm = ts.some(x => x.t.prazo_anos == null);
    DB.arq_caixas.push({ id, empresa_id: E0, numero: num, etiqueta: 'C' + String(++n).padStart(7, '0'), area, setor, titulo, endereco_id: end ? 'ae-' + end : null,
      periodo_inicio: itens.map(i => i[1]).sort()[0], periodo_fim: itens.map(i => i[2]).sort().pop(), permanente: perm, prazo_pendente: ts.some(x => !x.t.prazo_confirmado && x.t.prazo_anos != null),
      descartar_em: perm ? null : ts.map(x => desc(x.t.prazo_anos, x.fim)).sort().pop(), reter: false, situacao: 'arquivada', ...extra }); };
  CX(1, 'fiscal', 'Fiscal', 'Notas fiscais de entrada — 2018', 'A1', [['Notas fiscais de entrada e saída', '2018-01-01', '2018-12-31', 'Jan a dez']]);
  CX(2, 'fiscal', 'Fiscal', 'Notas fiscais de saída — 2019', 'A1', [['Notas fiscais de entrada e saída', '2019-01-01', '2019-12-31']]);
  CX(3, 'fiscal', 'Fiscal', 'Apurações de ICMS e IPI — 2019 e 2020', 'A2', [['Livros e apurações fiscais', '2019-01-01', '2020-12-31'], ['Guias de recolhimento de tributos', '2019-01-01', '2020-12-31']]);
  CX(4, 'contabil', 'Contabilidade', 'Balancetes e razão — 2017', 'A3', [['Livros contábeis e balanços', '2017-01-01', '2017-12-31']]);
  CX(5, 'financeiro', 'Contas a pagar', 'Comprovantes de pagamento — 1º semestre 2020', 'B1', [['Comprovantes de pagamento e recebimento', '2020-01-01', '2020-06-30']]);
  CX(6, 'financeiro', 'Tesouraria', 'Extratos bancários — 2021', 'B1', [['Extratos bancários', '2021-01-01', '2021-12-31']], { situacao: 'emprestada' });
  CX(7, 'rh', 'Departamento Pessoal', 'Fichas de registro — 2010 a 2015', 'C1', [['Registro de empregados (livro ou fichas)', '2010-01-01', '2015-12-31']]);
  CX(8, 'rh', 'Departamento Pessoal', 'Folhas e recibos — 2016', 'C2', [['Folha de pagamento e recibos', '2016-01-01', '2016-12-31']]);
  CX(9, 'rh', 'Departamento Pessoal', 'Rescisões — 2018', 'C2', [['Rescisões', '2018-01-01', '2018-12-31']]);
  CX(10, 'administrativo', 'Administrativo', 'Contratos encerrados — 2017 a 2019', 'D1', [['Contratos com clientes e fornecedores', '2017-01-01', '2019-12-31']], { reter: true, reter_motivo: 'Recuperação judicial: manter até o encerramento' });
  CX(11, 'juridico', 'Jurídico', 'Processos trabalhistas encerrados', 'D2', [['Processos judiciais e administrativos', '2012-01-01', '2020-12-31']]);
  CX(12, 'fiscal', 'Fiscal', 'Notas fiscais de entrada — 2024', null, [['Notas fiscais de entrada e saída', '2024-01-01', '2024-12-31']]);
  const ha = (d) => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString(); }, dia = (d) => ha(-d).slice(0, 10);
  DB.arq_emprestimos = [
    { id: 'ap1', empresa_id: E0, caixa_id: 'ac3', situacao: 'pedido', pedido_por: 'u5', pedido_nome: 'Diego Martins', pedido_em: ha(0), motivo: 'Conferir a apuração de ICMS de 2019 para o contador' },
    { id: 'ap2', empresa_id: E0, caixa_id: 'ac6', situacao: 'retirada', para_nome: 'Escritório de contabilidade', motivo: 'Conciliação de 2021', retirado_nome: 'Ana Souza', retirado_em: ha(12), previsto: dia(-3), pedido_em: ha(12) },
    { id: 'ap3', empresa_id: E0, caixa_id: 'ac1', situacao: 'devolvida', para_nome: 'Beatriz Rocha', motivo: 'Nota de 2018 para a auditoria', retirado_em: ha(30), previsto: dia(-23), devolvido_em: ha(25), pedido_em: ha(30) }];
  DB.arq_descartes = [{ id: 'ad1', empresa_id: E0, numero: 1, situacao: 'proposto', proposto_por: 'u2', proposto_nome: 'Ana Souza', proposto_em: ha(1), observacao: 'Notas de 2018 vencidas' }];
  DB.arq_descarte_caixas = [{ descarte_id: 'ad1', caixa_id: 'ac1' }];
  Object.assign(window.RPC, { _arq_gestor: () => true, _arq_aprova: () => true, _arq_consulta: () => true,
    arq_descartaveis: () => DB.arq_caixas.filter(c => c.descartar_em && c.descartar_em <= dia(365) && c.situacao !== 'descartada' && c.id !== 'ac1').map(c => ({ caixa_id: c.id, numero: c.numero, area: c.area, titulo: c.titulo, periodo_inicio: c.periodo_inicio, periodo_fim: c.periodo_fim, descartar_em: c.descartar_em,
      impede: c.situacao === 'emprestada' ? 'está retirada' : c.reter ? 'retida: ' + c.reter_motivo : c.prazo_pendente ? 'prazo de guarda ainda não confirmado' : c.descartar_em > dia(0) ? 'guarda até ' + c.descartar_em : null })).sort((a, b) => a.descartar_em.localeCompare(b.descartar_em)),
    arq_pessoas: () => DB.membros.filter(m => m.papel !== 'motorista').map(m => ({ user_id: m.user_id, nome: m.nome, papel: m.papel })),
    arq_caixa_salvar: () => 'ac1', arq_caixa_mover: () => 1, arq_emp_pedir: () => 'ap9', arq_emp_retirar: () => 'ap9', arq_emp_devolver: () => null, arq_emp_cancelar: () => null,
    arq_descarte_propor: () => 'ad9', arq_descarte_decidir: () => null, arq_descarte_executar: () => 1, arq_descarte_cancelar: () => null, arq_tipo_salvar: () => 'at0', arq_configurar: () => 20,
    arq_local_salvar: () => 'al1', arq_end_gerar: () => 16, arq_config_salvar: () => null });
}

// ---------- arquivo morto: pastas e digitalização (SQL 195) — FICTÍCIO ----------
{
  const E0 = DB.empresas[0].id; let n = 5400; const tp = (nome) => DB.arq_tipos.find(t => t.nome === nome)?.id;
  DB.arq_config[0].pasta_largura_mm = 70; DB.arq_config[0].pasta_altura_mm = 35;
  DB.arq_pastas = [['ac3', 1, 'Apuração de ICMS — 2019', 'Livros e apurações fiscais', '2019-01-01', '2019-12-31'], ['ac3', 2, 'Apuração de ICMS — 2020', 'Livros e apurações fiscais', '2020-01-01', '2020-12-31'],
    ['ac3', 3, 'Guias DARF e GNRE — 2019 e 2020', 'Guias de recolhimento de tributos', '2019-01-01', '2020-12-31'], ['ac2', 1, 'Notas de saída — 1º semestre', 'Notas fiscais de entrada e saída', '2019-01-01', '2019-06-30']]
    .map(([cx, numero, titulo, tipo, inicio, fim]) => ({ id: `pa-${cx}-${numero}`, empresa_id: E0, caixa_id: cx, numero, etiqueta: 'F' + String(++n).padStart(7, '0'), titulo, tipo_id: tp(tipo), inicio, fim, descricao: null }));
  DB.arq_arquivos = [['pa-ac3-1', 'ICMS 2019 jan-jun.pdf', 8400000], ['pa-ac3-1', 'ICMS 2019 jul-dez.pdf', 7900000], ['pa-ac3-3', 'Guias 2019.pdf', 3100000]]
    .map(([pasta_id, nome, tamanho], k) => ({ id: 'aa' + k, empresa_id: E0, pasta_id, caminho: `${E0}/x/${pasta_id}/${k}.pdf`, nome, tamanho, enviado_nome: 'Ana Souza', enviado_em: '2026-11-21T14:00:00Z' }));
  Object.assign(window.RPC, { arq_pasta_salvar: () => 'pa-ac3-1', arq_pasta_excluir: () => null, arq_arquivo_registrar: () => 'aa9', arq_arquivo_excluir: () => 'x' });
}

// ---------- gestão de processos (SQL 196) — FICTÍCIO (processos sugeridos pela plataforma; nomes inventados) ----------
{
  const E0 = DB.empresas[0].id, ha = (d) => new Date(Date.now() - d * 864e5).toISOString(), dia = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
  const MAC = [['GES', 'Gestão e melhoria'], ['COM', 'Comercial e faturamento'], ['SUP', 'Suprimentos e estoque'], ['QUA', 'Qualidade'], ['FIN', 'Financeiro e controladoria'], ['ADM', 'Administrativo']];
  DB.proc_config = [{ empresa_id: E0, papeis_gestor: ['admin', 'diretor'], papeis_ve: ['admin', 'financeiro', 'diretor', 'compras', 'producao', 'vendas', 'leitura'], papeis_elabora: ['admin', 'financeiro', 'diretor', 'compras', 'producao', 'vendas'],
    papeis_diretoria: ['diretor'], criticos_diretoria: true, autoaprovacao: false, revisao_meses: 12, aviso_revisao_dias: 30, leitura_dias: 7, cobrar_leitura: true }];
  DB.proc_macros = MAC.map(([codigo, nome], i) => ({ id: 'pm-' + codigo, empresa_id: E0, codigo, nome, ordem: (i + 1) * 10, ativo: true }));
  const P = [{"mac": "SUP", "cod": "SUP-01", "nome": "Compras de materiais e serviços", "obj": "Comprar o que a empresa precisa, no prazo, com cotação e dentro da alçada.", "ent": "Requisição de compra do setor", "sai": "Pedido de compra enviado ao fornecedor", "cli": "Setor solicitante; Almoxarifado", "et": [{"tipo": "inicio", "responsavel": "Solicitante", "o_que": "Necessidade de material ou serviço"}, {"tipo": "atividade", "responsavel": "Solicitante", "o_que": "Abrir a requisição de compra", "tela": "compras/requisicoes"}, {"tipo": "atividade", "responsavel": "Compras", "o_que": "Cotar com os fornecedores", "prazo": "2 dias úteis", "tela": "compras"}, {"tipo": "decisao", "responsavel": "Compras", "o_que": "Acima da alçada de Compras?", "nao": 6}, {"tipo": "atividade", "responsavel": "Diretoria", "o_que": "Aprovar a compra", "prazo": "1 dia útil", "tela": "aprovacoes"}, {"tipo": "atividade", "responsavel": "Compras", "o_que": "Emitir o pedido e enviar ao fornecedor", "tela": "compras/pedidos"}, {"tipo": "atividade", "responsavel": "Compras", "o_que": "Acompanhar o prazo de entrega", "tela": "compras/pedidos"}, {"tipo": "fim", "responsavel": "Compras", "o_que": "Entrega: segue no Recebimento (SUP-02)"}]}, {"mac": "SUP", "cod": "SUP-02", "nome": "Recebimento de notas e mercadorias", "obj": "Receber somente o que foi comprado, conferido em quantidade e qualidade, com a nota fiscal válida.", "ent": "Mercadoria e nota fiscal do fornecedor", "sai": "Estoque atualizado e título a pagar", "cli": "Almoxarifado; Financeiro; Produção", "et": [{"tipo": "inicio", "responsavel": "Portaria", "o_que": "Mercadoria chega com a nota"}, {"tipo": "atividade", "responsavel": "Fiscal", "o_que": "Conferir a nota na SEFAZ e manifestar", "tela": "notas/sefaz"}, {"tipo": "atividade", "responsavel": "Almoxarifado", "o_que": "Conferir produto e quantidade com o leitor", "tela": "estoque/recebimento"}, {"tipo": "decisao", "responsavel": "Almoxarifado", "o_que": "Divergência ou defeito?", "nao": 7}, {"tipo": "atividade", "responsavel": "Qualidade", "o_que": "Registrar a não conformidade", "tela": "qualidade/nao-conformidades"}, {"tipo": "atividade", "responsavel": "Compras", "o_que": "Tratar com o fornecedor (devolução ou abatimento)", "tela": "compras/recebimentos"}, {"tipo": "atividade", "responsavel": "Almoxarifado", "o_que": "Dar entrada no estoque e guardar no endereço", "tela": "estoque/recebimento"}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Conferir o título a pagar", "tela": "abertos"}, {"tipo": "fim", "responsavel": "Financeiro", "o_que": "Mercadoria recebida"}]}, {"mac": "SUP", "cod": "SUP-03", "nome": "Requisição de material do almoxarifado", "obj": "Entregar ao setor o material pedido, com aprovação e baixa no estoque.", "ent": "Necessidade do setor", "sai": "Material entregue e baixado no Kardex", "cli": "Setores da fábrica", "et": [{"tipo": "inicio", "responsavel": "Setor", "o_que": "Setor precisa de material"}, {"tipo": "atividade", "responsavel": "Setor", "o_que": "Pedir o material", "tela": "almoxarifado"}, {"tipo": "atividade", "responsavel": "Chefe do setor", "o_que": "Aprovar a requisição", "tela": "almoxarifado"}, {"tipo": "atividade", "responsavel": "Almoxarifado", "o_que": "Separar pela rota de endereços e entregar", "tela": "almoxarifado"}, {"tipo": "atividade", "responsavel": "Setor", "o_que": "Confirmar o recebimento", "tela": "almoxarifado"}, {"tipo": "fim", "responsavel": "Almoxarifado", "o_que": "Baixa no estoque"}]}, {"mac": "SUP", "cod": "SUP-04", "nome": "Inventário do estoque", "obj": "Garantir que o estoque do sistema é o estoque físico.", "ent": "Data do inventário (geral ou rotativo)", "sai": "Estoque ajustado e acuracidade medida", "cli": "Controladoria; Diretoria", "et": [{"tipo": "inicio", "responsavel": "Almoxarifado", "o_que": "Data do inventário"}, {"tipo": "atividade", "responsavel": "Almoxarifado", "o_que": "Abrir o inventário e imprimir as guias", "tela": "estoque/inventario-geral"}, {"tipo": "atividade", "responsavel": "Contadores", "o_que": "Contar por endereço com o leitor", "tela": "estoque/inventario-geral"}, {"tipo": "decisao", "responsavel": "Almoxarifado", "o_que": "Diferença acima da tolerância?", "nao": 6}, {"tipo": "atividade", "responsavel": "Contadores", "o_que": "Recontar os itens com diferença", "tela": "estoque/inventario-geral"}, {"tipo": "atividade", "responsavel": "Controladoria", "o_que": "Aprovar os ajustes", "tela": "estoque/inventario-geral"}, {"tipo": "fim", "responsavel": "Controladoria", "o_que": "Estoque ajustado no Kardex"}]}, {"mac": "COM", "cod": "COM-01", "nome": "Venda e faturamento", "obj": "Transformar o pedido do cliente em produto entregue e faturado, com crédito aprovado.", "ent": "Pedido ou proposta do cliente", "sai": "NF-e emitida, entrega e título a receber", "cli": "Cliente; Financeiro", "et": [{"tipo": "inicio", "responsavel": "Cliente", "o_que": "Pedido do cliente"}, {"tipo": "atividade", "responsavel": "Comercial", "o_que": "Registrar a proposta ou o pedido", "tela": "comercial/funil"}, {"tipo": "decisao", "responsavel": "Financeiro", "o_que": "Crédito do cliente aprovado?", "sim": 5, "nao": 4}, {"tipo": "atividade", "responsavel": "Comercial", "o_que": "Negociar garantia ou pagamento antecipado", "tela": "creditos"}, {"tipo": "atividade", "responsavel": "PCP", "o_que": "Programar a produção", "tela": "producao/programacao"}, {"tipo": "atividade", "responsavel": "Faturamento", "o_que": "Emitir a NF-e", "tela": "notas/emissao"}, {"tipo": "atividade", "responsavel": "Logística", "o_que": "Expedir e entregar", "tela": "logistica/fretes"}, {"tipo": "fim", "responsavel": "Financeiro", "o_que": "Título a receber gerado"}]}, {"mac": "QUA", "cod": "QUA-01", "nome": "Inspeção e não conformidade", "obj": "Liberar só o que atende ao plano de inspeção e tratar o que não atende.", "ent": "Lote produzido ou recebido", "sai": "Lote liberado ou bloqueado com RNC", "cli": "Produção; Expedição; Compras", "et": [{"tipo": "inicio", "responsavel": "Produção", "o_que": "Lote pronto para inspeção"}, {"tipo": "atividade", "responsavel": "Qualidade", "o_que": "Inspecionar pelo plano de inspeção", "tela": "qualidade/inspecoes"}, {"tipo": "decisao", "responsavel": "Qualidade", "o_que": "Lote aprovado?", "sim": 5, "nao": 4}, {"tipo": "atividade", "responsavel": "Qualidade", "o_que": "Bloquear o lote e abrir a RNC", "tela": "qualidade/nao-conformidades", "ir": 6}, {"tipo": "atividade", "responsavel": "Qualidade", "o_que": "Liberar o lote", "tela": "qualidade/inspecoes"}, {"tipo": "fim", "responsavel": "Qualidade", "o_que": "Lote com destino definido"}]}, {"mac": "FIN", "cod": "FIN-01", "nome": "Contas a pagar", "obj": "Pagar no vencimento só o que foi conferido e aprovado, com o centro de custo certo.", "ent": "Nota, contrato, folha ou guia", "sai": "Pagamento feito e conciliado", "cli": "Fornecedores; Contabilidade", "et": [{"tipo": "inicio", "responsavel": "Financeiro", "o_que": "Título a pagar chega"}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Lançar com centro de custo e vencimento", "tela": "abertos"}, {"tipo": "decisao", "responsavel": "Financeiro", "o_que": "Acima da alçada?", "nao": 5}, {"tipo": "atividade", "responsavel": "Diretoria", "o_que": "Autorizar o pagamento", "tela": "autorizacao"}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Pagar no vencimento (remessa ao banco)", "tela": "abertos"}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Conciliar com o extrato", "tela": "conciliacao"}, {"tipo": "fim", "responsavel": "Financeiro", "o_que": "Título baixado"}]}, {"mac": "FIN", "cod": "FIN-02", "nome": "Contas a receber e cobrança", "obj": "Receber no prazo e cobrar logo o que atrasou.", "ent": "NF-e emitida", "sai": "Recebimento conciliado", "cli": "Clientes; Comercial", "et": [{"tipo": "inicio", "responsavel": "Financeiro", "o_que": "Título a receber gerado"}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Registrar o boleto ou a duplicata", "tela": "duplicatas"}, {"tipo": "decisao", "responsavel": "Financeiro", "o_que": "Pago no vencimento?", "sim": 5, "nao": 4}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Cobrar e negociar", "prazo": "no dia seguinte ao vencimento", "tela": "cobranca"}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Baixar e conciliar", "tela": "conciliacao"}, {"tipo": "fim", "responsavel": "Financeiro", "o_que": "Título recebido"}]}, {"mac": "FIN", "cod": "FIN-03", "nome": "Fechamento mensal", "obj": "Fechar o mês com os números conferidos e apresentados à Diretoria.", "ent": "Movimento do mês", "sai": "DRE, fluxo de caixa, RMA e reunião de resultados", "cli": "Diretoria; Contabilidade; Recuperação judicial", "et": [{"tipo": "inicio", "responsavel": "Financeiro", "o_que": "Fim do mês"}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Conciliar todas as contas", "prazo": "até o 3º dia útil", "tela": "conciliacao"}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Conferir o fechamento", "tela": "conferencia"}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Fechar o mês", "tela": "fechamento"}, {"tipo": "atividade", "responsavel": "Contabilidade", "o_que": "Fechamento contábil (balancete e DRE)", "tela": "contab/fechamento"}, {"tipo": "atividade", "responsavel": "Financeiro", "o_que": "Preparar o RMA", "tela": "rma"}, {"tipo": "atividade", "responsavel": "Diretoria", "o_que": "Reunião mensal de resultados", "tela": "diretoria"}, {"tipo": "fim", "responsavel": "Diretoria", "o_que": "Mês fechado"}]}, {"mac": "ADM", "cod": "ADM-01", "nome": "Arquivo morto", "obj": "Guardar os documentos encerrados pelo prazo legal, achar rápido e descartar com termo.", "ent": "Documentos encerrados nos setores", "sai": "Caixas guardadas, retiradas controladas e descarte com termo", "cli": "Todos os setores; Contabilidade; Jurídico", "et": [{"tipo": "inicio", "responsavel": "Setor", "o_que": "Documentos encerrados"}, {"tipo": "atividade", "responsavel": "Setor", "o_que": "Montar a caixa e registrar o conteúdo", "tela": "arquivo"}, {"tipo": "atividade", "responsavel": "Arquivo", "o_que": "Etiquetar e guardar na prateleira", "tela": "arquivo"}, {"tipo": "atividade", "responsavel": "Arquivo", "o_que": "Registrar retiradas e devoluções", "tela": "arquivo"}, {"tipo": "atividade", "responsavel": "Arquivo", "o_que": "Propor o descarte do que venceu", "tela": "arquivo"}, {"tipo": "atividade", "responsavel": "Diretoria", "o_que": "Aprovar o descarte", "tela": "arquivo"}, {"tipo": "atividade", "responsavel": "Arquivo", "o_que": "Descartar e emitir o termo", "tela": "arquivo"}, {"tipo": "fim", "responsavel": "Arquivo", "o_que": "Documentos descartados"}]}, {"mac": "GES", "cod": "GES-01", "nome": "Tratamento de problemas e melhoria", "obj": "Achar a causa dos problemas, agir e mudar o processo para não repetir.", "ent": "Problema, reclamação ou não conformidade", "sai": "Causa tratada e POP atualizado", "cli": "Todos os setores", "et": [{"tipo": "inicio", "responsavel": "Qualquer setor", "o_que": "Problema identificado"}, {"tipo": "atividade", "responsavel": "Qualquer setor", "o_que": "Abrir o problema", "tela": "problemas"}, {"tipo": "atividade", "responsavel": "Responsável", "o_que": "Analisar a causa (Pareto, Ishikawa, 5 Porquês)", "tela": "problemas"}, {"tipo": "atividade", "responsavel": "Responsável", "o_que": "Montar o plano de ação (5W2H)", "tela": "problemas"}, {"tipo": "atividade", "responsavel": "Responsável", "o_que": "Executar as ações", "tela": "problemas"}, {"tipo": "decisao", "responsavel": "Responsável", "o_que": "As ações resolveram?", "nao": 3}, {"tipo": "atividade", "responsavel": "Dono do processo", "o_que": "Atualizar o processo e o POP", "tela": "processos"}, {"tipo": "fim", "responsavel": "Dono do processo", "o_que": "Problema encerrado"}]}];
  const DONO = { 'SUP-01': 'u4', 'SUP-02': 'u4', 'SUP-03': 'u4', 'SUP-04': 'u4', 'FIN-01': 'u1', 'FIN-02': 'u2', 'FIN-03': 'u1', 'ADM-01': 'u2', 'GES-01': 'u3' };
  DB.proc_processos = P.map((p) => ({ id: 'pp-' + p.cod, empresa_id: E0, macro_id: 'pm-' + p.mac, codigo: p.cod, nome: p.nome, objetivo: p.obj, entradas: p.ent, saidas: p.sai, clientes: p.cli,
    dono_id: DONO[p.cod] || null, critico: ['SUP-01', 'FIN-01', 'FIN-03'].includes(p.cod), sugerido: !DONO[p.cod], ativo: true, ordem: +p.cod.split('-')[1] * 10,
    atualizado_nome: DONO[p.cod] ? 'Renata Alves' : null, atualizado_em: DONO[p.cod] ? ha(1) : null }));
  DB.proc_etapas = P.flatMap(p => p.et.map((e, k) => ({ id: `pe-${p.cod}-${k + 1}`, processo_id: 'pp-' + p.cod, empresa_id: E0, n: k + 1, tipo: e.tipo, responsavel: e.responsavel, o_que: e.o_que,
    detalhe: null, prazo: e.prazo || null, tela: e.tela || null, ir: e.ir || null, sim: e.sim || null, nao: e.nao || null })));
  const V = (id, pop, versao, situacao, o = {}) => ({ id, pop_id: pop, empresa_id: E0, versao, situacao, etapas: [], publico: [], leitores: [], elaborado_por: 'u2', elaborado_nome: 'Ana Souza', elaborado_em: ha(40), ...o });
  DB.proc_pops = [
    { id: 'po1', empresa_id: E0, processo_id: 'pp-SUP-01', codigo: 'POP-SUP-001', titulo: 'Cotação de compras', versao_vigente: 2, revisar_em: '2027-10-05', ativo: true },
    { id: 'po2', empresa_id: E0, processo_id: 'pp-SUP-02', codigo: 'POP-SUP-002', titulo: 'Conferência na chegada com o leitor', versao_vigente: 1, revisar_em: dia(12), ativo: true },
    { id: 'po3', empresa_id: E0, processo_id: 'pp-FIN-01', codigo: 'POP-FIN-001', titulo: 'Lançamento e pagamento de títulos', versao_vigente: null, revisar_em: null, ativo: true },
    { id: 'po4', empresa_id: E0, processo_id: 'pp-FIN-03', codigo: 'POP-FIN-002', titulo: 'Conciliação bancária do fechamento', versao_vigente: 1, revisar_em: dia(-6), ativo: true }];
  const PROC1 = '1. Abra a requisição em Compras e confira a descrição, a quantidade e a data de necessidade.\n2. Peça cotação a pelo menos três fornecedores homologados, com o mesmo prazo de resposta.\n3. Compare preço, prazo de entrega, condição de pagamento e frete (CIF ou FOB).\n4. Registre as três cotações na plataforma, inclusive as que não foram respondidas.\n5. Escolha a melhor proposta; se não for a de menor preço, escreva o motivo.\n6. Acima da alçada de Compras, a compra vai para a aprovação da Diretoria.';
  DB.proc_versoes = [
    V('pv1', 'po1', 1, 'obsoleta', { objetivo: 'Comprar pelo melhor custo total.', procedimento: '1. Pedir cotação a três fornecedores.', publico: ['compras'], vigente_desde: '2026-02-10', obsoleta_em: '2026-10-05', aprovado_nome: 'Beatriz Rocha', aprovado_em: '2026-02-09T10:00:00Z', aprovador_tipo: 'dono', diretoria_nome: 'Carlos Lima', diretoria_em: '2026-02-10T10:00:00Z' }),
    V('pv2', 'po1', 2, 'vigente', { objetivo: 'Comprar o que a empresa precisa pelo melhor custo total, com cotação registrada e dentro da alçada.', aplicacao: 'Compras de materiais e serviços de todas as áreas, menos importação.',
      responsabilidades: 'Solicitante: abre a requisição com a necessidade completa.\nCompras: cota, registra e emite o pedido.\nDiretoria: aprova acima da alçada.', procedimento: PROC1, registros: 'Requisição, cotações e pedido na plataforma (Compras).',
      referencias: 'Política de alçadas; POP-SUP-002.', elaborado_em: '2026-09-28T10:00:00Z', etapas: [2, 3, 4], motivo: 'Prazo de 2 dias úteis para a cotação e registro das cotações não respondidas.', publico: ['compras', 'admin'], leitores: ['u2'],
      vigente_desde: '2026-10-05', aprovado_nome: 'Beatriz Rocha', aprovado_em: '2026-10-04T10:00:00Z', aprovador_tipo: 'dono', diretoria_nome: 'Carlos Lima', diretoria_em: '2026-10-05T09:00:00Z' }),
    V('pv3', 'po2', 1, 'vigente', { elaborado_por: 'u4', elaborado_nome: 'Beatriz Rocha', objetivo: 'Dar entrada só no que chegou, conferido.', procedimento: '1. Leia a chave da nota.\n2. Conte sem ver a quantidade da nota (conferência cega).\n3. Leia a etiqueta de cada volume.\n4. Divergência: registre e avise Compras.', etapas: [3, 4, 7],
      publico: ['compras'], vigente_desde: '2025-12-05', aprovado_nome: 'Carlos Lima', aprovado_em: '2025-11-29T10:00:00Z', aprovador_tipo: 'diretoria' }),
    V('pv4', 'po3', 1, 'em_aprovacao', { objetivo: 'Pagar no vencimento só o que foi conferido e aprovado.', procedimento: '1. Confira a nota com o pedido e o recebimento.\n2. Lance com o centro de custo.\n3. Programe o pagamento.', publico: ['financeiro'], enviado_em: ha(1), fase: 1, aprovador_tipo: 'dono', elaborado_em: ha(3) }),
    V('pv5', 'po4', 1, 'vigente', { objetivo: 'Conciliar todas as contas até o 3º dia útil.', procedimento: '1. Importe os extratos.\n2. Concilie as sugestões.\n3. Justifique o que ficou em aberto.', publico: ['financeiro', 'admin'], vigente_desde: '2025-11-17',
      aprovado_nome: 'Carlos Lima', aprovado_em: '2025-11-16T10:00:00Z', aprovador_tipo: 'diretoria' })];
  DB.proc_leituras = [{ versao_id: 'pv3', empresa_id: E0, user_id: 'u1', nome: 'Renata Alves', lido_em: ha(300) }, { versao_id: 'pv5', empresa_id: E0, user_id: 'u1', nome: 'Renata Alves', lido_em: ha(360) }];
  Object.assign(window.RPC, { proc_acesso: () => ({ ve: true, gestor: true, elabora: true, diretoria: false, admin: true }),
    proc_pessoas: () => DB.membros.filter(m => !['motorista', 'colaborador'].includes(m.papel)).map(m => ({ user_id: m.user_id, nome: m.nome, papel: m.papel })),
    proc_leitores: (a) => { const v = DB.proc_versoes.find(x => x.id === a.p_versao); return DB.membros.filter(m => v.publico.includes(m.papel) || v.leitores.includes(m.user_id))
      .map((m, i) => ({ user_id: m.user_id, nome: m.nome, papel: m.papel, obrigatorio: true, lido_em: i === 1 ? null : ha(10 + i) })); },
    proc_configurar: () => 0, proc_salvar: () => 'pp-SUP-01', proc_macro_salvar: () => 'pm-SUP', proc_excluir: () => null, proc_pop_criar: () => 'po3', proc_versao_salvar: () => null,
    proc_versao_enviar: () => 'dono', proc_versao_decidir: () => 'vigente', proc_pop_revisar: () => 'pv4', proc_versao_descartar: () => null, proc_pop_obsoletar: () => null, proc_ler: () => null, proc_config_salvar: () => null });
}
// Análise de Competitividade de Preço (SQL 197) — parâmetros pré-carregados e análises FICTÍCIAS
{
  const E0 = DB.empresas[0].id, ha = (d) => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString().slice(0, 10); };
  const UF = [['AC', 19], ['AL', 20.5], ['AM', 20], ['AP', 18], ['BA', 20.5], ['CE', 20], ['DF', 20], ['ES', 17], ['GO', 19], ['MA', 23], ['MG', 18], ['MS', 17], ['MT', 17], ['PA', 19], ['PB', 20], ['PE', 20.5], ['PI', 22.5],
    ['PR', 19.5], ['RJ', 20], ['RN', 20], ['RO', 19.5], ['RR', 20], ['RS', 17], ['SC', 17], ['SE', 19], ['SP', 18], ['TO', 20]];
  DB.fisc_icms_interna = UF.map(([uf, a], i) => ({ id: 'fi' + i, empresa_id: E0, uf, ncm_prefixo: '', aliquota: a, fecp: 0, vigencia_inicio: uf === 'PE' ? '2024-01-01' : '2023-04-01',
    norma: uf === 'PE' ? 'Lei 15.730/2016, art. 15, VII (redação da Lei 18.305/2023)' : 'lei estadual', fonte: 'pré-carga', situacao: ['PE', 'SE', 'SP', 'BA'].includes(uf) ? 'vigente' : 'a_conferir', ativo: true }));
  DB.fisc_icms_inter_regra = [{ id: 'fr1', empresa_id: E0, vigencia_inicio: '2013-01-01', ufs_sul_sudeste: ['SP', 'RJ', 'MG', 'PR', 'SC', 'RS'], aliq_ss_para_nne: 7, aliq_geral: 12, aliq_importado: 4,
    norma: 'Resolução do Senado 22/1989 (7% e 12%) e 13/2012 (4% para importados)' }];
  DB.fisc_antecipacao = [[7, 15.27, 'Sul/Sudeste, exceto ES'], [12, 8.34, 'N/NE/CO e ES'], [4, 19.44, 'importado a 4%']].map(([ai, pct, t], i) => ({ id: 'fa' + i, empresa_id: E0, uf_destino: 'PE', aliq_inter: ai, aliq_interna: 20.5, pct,
    tipos_cliente: ['comercio'], vigencia_inicio: '2024-01-01', norma: `Decreto 44.650/2017 (redação do Decreto 55.981/2023): ${t}`, ativo: true }));
  DB.com_comp_config = [{ empresa_id: E0, papeis_usa: ['admin', 'diretor', 'financeiro', 'vendas'], papeis_margem: ['admin', 'diretor'], usuarios_margem: [], margem_min_pct: 10, despesas_pct: 3, taxa_mensal: 0,
    pc_pct: 9.25, pc_excluir_icms: true, pc_cumulativo_pct: 3.65, simples_pct: null, reforma_padrao: false }];
  const pr = DB.produtos.find(p => p.codigo === 'PA-100');
  const lin = (L) => L.map(([k, txt, v, obs]) => ({ k, txt, v, obs: obs || '' }));
  const A = (n, d, cli, cnome, k, p, R, st, obs, resp) => ({ id: 'ca' + n, empresa_id: E0, numero: n, data: ha(d), cliente_id: cli, cliente_nome: cnome,
    cliente: { uf: 'PE', tipo: 'industria', regime: 'real', cred_icms: true, cred_pc: false, documento: '' }, produto_id: pr?.id, produto_desc: pr ? `${pr.codigo} — ${pr.descricao}` : 'SACO PEBD', ncm: '39232190',
    concorrente: k, proposta: p, resultado: R, parametros: { interna: { uf: 'PE', aliquota: 20.5, vigencia_inicio: '2024-01-01', norma: 'Lei 15.730/2016', situacao: 'vigente' }, pc_pct: 9.25, taxa_mensal: 0 },
    status: st, status_obs: obs, historico: [{ em: ha(d) + 'T12:00:00Z', por: resp, status: 'negociacao', obs: 'Análise criada' }], responsavel_nome: resp, criado_em: ha(d) });
  const R = (c, nn, e) => ({ conc: { custo: c, custoVp: c, linhas: [] }, nos: { custo: nn, custoVp: nn, linhas: [] }, dif: nn - c, difPct: (nn - c) / c * 100, empate: e, empateBruto: e, ganha: nn <= c });
  DB.com_competitividade = [
    A(3, 2, 'fv-sa', 'TORREFAÇÃO SERRA AZUL LTDA', { nome: 'EMBALAGENS LITORAL', uf: 'SE', preco: 17, aliq: 12, frete_tipo: 'CIF' }, { uf: 'PE', preco: 18.5, aliq: 20.5, frete_tipo: 'CIF' }, R(14.96, 14.71, 18.81), 'negociacao', null, 'Marcos Vendas'),
    A(2, 9, 'fv-vd', 'VILA DOCE ALIMENTOS LTDA', { nome: 'PLÁSTICOS PAULISTA', uf: 'SP', preco: 16.2, aliq: 7, frete_tipo: 'FOB', frete_un: 0.4 }, { uf: 'PE', preco: 18.9, aliq: 20.5, frete_tipo: 'CIF' }, R(15.47, 15.03, 19.45), 'ganha', 'Fechado a 18,90 com frete CIF', 'Marcos Vendas'),
    A(1, 21, 'fv-pv', 'POMAR DO VALE SUCOS LTDA', { nome: 'POLÍMEROS BAHIA', uf: 'BA', preco: 15.8, aliq: 12, frete_tipo: 'CIF' }, { uf: 'PE', preco: 20.4, aliq: 20.5, frete_tipo: 'CIF' }, R(13.9, 16.22, 17.49), 'perdida', 'preço', 'Renata Alves')];
  DB.com_competitividade_margem = [{ analise_id: 'ca3', empresa_id: E0, dados: { proposta: { margem: 3.12, pct: 16.9 } } }, { analise_id: 'ca2', empresa_id: E0, dados: { proposta: { margem: 3.4, pct: 18 } } }, { analise_id: 'ca1', empresa_id: E0, dados: { proposta: { margem: 4.2, pct: 20.6 } } }];
  Object.assign(window.RPC, { comp_acesso: () => ({ usa: true, margem: true, admin: true }), comp_configurar: () => 0,
    comp_base: (a) => ({ uf: 'PE', regime: 'real', pis_cofins: 'nao_cumulativo', incentivos: 'PRODEPE', fisc: DB.fisc_param[0],
      reforma: [{ ano: 2027, cbs: 8.8, ibs_uf: 0.05, ibs_mun: 0.05, pis_cofins: false, icms_pct: 100, situacao: 'estimada' }, { ano: 2029, cbs: 8.8, ibs_uf: 1.6, ibs_mun: 0.2, pis_cofins: false, icms_pct: 90, situacao: 'estimada' },
        { ano: 2031, cbs: 8.8, ibs_uf: 4.8, ibs_mun: 0.6, pis_cofins: false, icms_pct: 70, situacao: 'estimada' }, { ano: 2033, cbs: 8.8, ibs_uf: 15.1, ibs_mun: 2.6, pis_cofins: false, icms_pct: 0, situacao: 'estimada' }],
      custo: a?.p_produto ? { custo_medio: 12.35, quantidade: 4200, ultima_entrada: '2026-11-20' } : null }),
    comercial_geo_clientes: window.RPC.comercial_geo_clientes || (() => DB.favorecidos.filter(f => f.tipo === 'CLIENTES').map(f => ({ id: f.id, uf: f.uf || 'PE' }))),
    comp_pessoas: () => DB.membros.map(m => ({ user_id: m.user_id, nome: m.nome, papel: m.papel })), comp_salvar: () => ({ id: 'ca4', numero: 4 }), comp_status: () => null, comp_excluir: () => null, comp_config_salvar: () => null });
}
// Atualização Cadastral da Reforma (SQL 198) — questionários FICTÍCIOS
{
  const E0 = DB.empresas[0].id, ha = (d) => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString(); };
  const cli = DB.favorecidos.filter(f => f.tipo === 'CLIENTES');
  const tk = (i) => String(i).repeat(64).slice(0, 64).replace(/[^0-9a-f]/g, 'a');
  const Q = (n, i, sit, dias, extra = {}) => ({ id: 'cq' + n, empresa_id: E0, numero: n, favorecido_id: cli[i]?.id, cliente: cli[i]?.nome || 'CLIENTE EXEMPLO', token: tk(n),
    expira_em: new Date(Date.now() + (30 - dias) * 864e5).toISOString().slice(0, 10), situacao: sit, criado_em: ha(dias), ...extra });
  const resp = { nome_fantasia: 'SERRA AZUL', ie: '0456789-12', cep: '55660-000', logradouro: 'RUA DAS FLORES', numero: '120', bairro: 'CENTRO', municipio: 'BEZERROS', uf: 'PE',
    email_nfe: 'nfe@serraazul.exemplo', telefone: '(81) 3728-0000', contato_fiscal: { nome: 'Joana Lima', email: 'fiscal@serraazul.exemplo' }, contador: { nome: 'Contábil Exemplo', email: 'contato@contabil.exemplo' },
    contribuinte_icms: '1', destinacao: ['industrializacao'], tipo: 'industria', cnae: '1081-3/02', regime: 'real', cred_icms: 'sim', cred_pc: 'sim', simples_regular: '',
    especiais: { beneficio_icms: 'PRODEPE', reducao: 'nenhuma', zfm: false, orgao_publico: false, produtor_rural: false }, declarante: { nome: 'Joana Lima', cargo: 'Analista fiscal', email: 'fiscal@serraazul.exemplo' }, aceite: true };
  DB.cadq_questionarios = [
    Q(5, 0, 'respondido', 3, { respondido_em: ha(1), respondido_por: 'Joana Lima (Analista fiscal) <fiscal@serraazul.exemplo>', resposta: resp }),
    Q(4, 1, 'aberto', 5, { aberto_em: ha(4) }), Q(3, 2, 'enviado', 6),
    Q(2, 3, 'aplicado', 12, { respondido_em: ha(10), respondido_por: 'Carlos Souza (Compras)', resposta: { ...resp, regime: 'simples', simples_regular: 'avaliando', cred_icms: 'nao', cred_pc: 'nao' }, aplicado_em: ha(9), aplicado_por: 'Ana Souza', aplicado_campos: ['regime', 'simples_regular'] }),
    Q(1, 4, 'enviado', 40)];
  DB.cadq_config = [{ empresa_id: E0, validade_dias: 30, mensagem: 'Qualquer dúvida, fale com o seu representante.', papeis_usa: ['admin', 'diretor', 'financeiro', 'vendas'], papeis_aplicar: ['admin', 'diretor', 'financeiro'] }];
  DB.cad_perfil_fiscal = [];
  if (cli[0]) Object.assign(cli[0], { email: 'compras@serraazul.exemplo', uf: 'PE', regime_tributario: 'Lucro Presumido', cep: '55660000', municipio: 'BEZERROS', telefone: '(81) 3728-0000' });
  Object.assign(window.RPC, { cadq_acesso: () => ({ usa: true, aplica: true, admin: true, validade_dias: 30 }),
    cadq_gerar: (a) => (a.p_favorecidos || []).map((f, i) => ({ id: 'cqn' + i, numero: 6 + i, favorecido_id: f, cliente: DB.favorecidos.find(x => x.id === f)?.nome, token: tk(6 + i), expira_em: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), novo: true })),
    cadq_aplicar: () => null, cadq_situacao: () => null, cadq_config_salvar: () => null,
    cadq_link_abrir: (a) => ({ publico: String(a?.p_token || '').startsWith('f') ? 'fornecedor' : 'cliente', empresa: 'PLÁSTICOS EXEMPLO LTDA', numero: 4, cliente: cli[1]?.nome || 'CLIENTE EXEMPLO', situacao: 'aberto', expira_em: new Date(Date.now() + 25 * 864e5).toISOString().slice(0, 10), vencido: false,
      mensagem: 'Qualquer dúvida, fale com o seu representante.', atual: { razao_social: cli[1]?.nome || 'CLIENTE EXEMPLO', documento: cli[1]?.documento || '12.345.678/0001-90', uf: 'PE', municipio: 'CARUARU', email_nfe: 'compras@cliente.exemplo',
        regime: 'presumido', contribuinte_icms: '1', destinacao: [], especiais: {}, contato_fiscal: {}, contador: {} } }),
    cadq_link_responder: () => null });
}
// Compra inteligente (SQL 199) — dados fiscais FICTÍCIOS na cotação da requisição 53 e questionários de fornecedores
{
  const E0 = DB.empresas[0].id;
  // na tela de compras, a empresa fictícia aparece como Lucro Real (para mostrar os créditos)
  if (!/regime|apuracao|reforma|simples/.test(location.href)) DB.empresa_tributacao.push({ id: 'trib-aq', empresa_id: E0, vigencia_inicio: '2026-11-01', regime: 'real', pis_cofins: 'nao_cumulativo', irpj_apuracao: 'trimestral',
    simples_atividades: [], sublimite_excedido: false, ibscbs_regular: false, incentivos: 'PRODEPE', uf: 'PE', municipio_ibge: '2604106', cnae_principal: '2222-6/00', fonte: 'fictício' });
  const NCM = { rqi1: '39011092', rqi2: '32061190', rqi3: '38123990' };
  DB.compras_requisicao_itens.forEach(i => { if (NCM[i.id]) Object.assign(i, { ncm: NCM[i.id], destinacao: 'insumo' }); });
  const FC = { cq1: { uf: 'SP', regime: 'real' }, cq2: { uf: 'PE', regime: 'simples', simples_credito_pct: 2.5, simples_regular: 'avaliando' }, cq3: { uf: 'BA', regime: 'real' } };
  DB.compras_cotacoes.forEach(c => { if (FC[c.id]) Object.assign(c, FC[c.id]); });
  const AL = { cq1: 7, cq2: null, cq3: 12 }, IPI = { rqi1: 0, rqi2: 5, rqi3: 5 };
  DB.compras_cotacao_itens.forEach(x => { if (x.cotacao_id in AL) Object.assign(x, { icms_aliq: AL[x.cotacao_id], ipi_aliq: IPI[x.requisicao_item_id] ?? 0, st_un: 0, fonte_fiscal: x.cotacao_id === 'cq1' ? 'comprador' : 'fornecedor' }); });
  Object.assign(DB.compras_parametros[0], { aq_prodepe_saidas_pct: 100, aq_simples_credito_ibs_pct: 3, aq_ciap_meses: 48, aq_ipi_contribuinte: true, aq_reforma: false });
  DB.trib_aliquotas = [[2027, 8.8, 0.05, 0.05, 100], [2029, 8.8, 1.6, 0.2, 90], [2031, 8.8, 4.8, 0.6, 70], [2033, 8.8, 15.1, 2.6, 0]]
    .map(([ano, cbs, ibs_uf, ibs_mun, icms_pct]) => ({ id: 'ta' + ano, empresa_id: E0, ano, cbs, ibs_uf, ibs_mun, pis_cofins: false, icms_pct, situacao: 'estimada' }));
  window.RPC.compras_hist_fiscal = () => [{ ncm: '39011092', p_icms: 12, ipi_pct: 0, st_un: 0, orig: '0', uf: 'BA', simples: false, emissao: '2026-10-20' }, { ncm: '32061190', p_icms: 12, ipi_pct: 5, st_un: 0, orig: '0', uf: 'BA', simples: false, emissao: '2026-10-20' }];
  // a página do fornecedor com os dados fiscais e a sugestão pelas notas
  const ca = window.RPC.cotacao_link_abrir;
  window.RPC.cotacao_link_abrir = (a) => { const r = ca(a); r.itens = r.itens.map(i => ({ ...i, ncm: NCM[i.id] }));
    return { ...r, fiscal: { uf: 'PE', regime: 'simples', simples_credito_pct: 2.5, simples_regular: null }, historico: [{ ncm: '39011092', p_icms: 0, ipi_pct: 0, st_un: 0, orig: '0', uf: 'PE', simples: true, emissao: '2026-09-15' }] }; };
  // questionários: os de antes são de clientes; dois de fornecedores
  (DB.cadq_questionarios || []).forEach(x => { x.publico = x.publico || 'cliente'; });
  const forn = DB.favorecidos.filter(f => f.tipo === 'FORNECEDORES');
  const tk2 = (n) => ('f' + n).repeat(40).slice(0, 64);
  DB.cadq_questionarios.push(
    { id: 'cqf2', empresa_id: E0, numero: 7, publico: 'fornecedor', favorecido_id: forn[0]?.id, cliente: forn[0]?.nome || 'FORNECEDOR EXEMPLO', token: tk2(2), expira_em: new Date(Date.now() + 28 * 864e5).toISOString().slice(0, 10), situacao: 'respondido',
      criado_em: new Date(Date.now() - 2 * 864e5).toISOString(), respondido_em: new Date(Date.now() - 864e5).toISOString(), respondido_por: 'Roberto Lima (Comercial)',
      resposta: { regime: 'simples', simples_credito_pct: '2.5', simples_regular: 'avaliando', atividade: 'distribuidor', uf: 'PE', contribuinte_icms: '1', email_nfe: 'nfe@fornecedor.exemplo', declarante: { nome: 'Roberto Lima', cargo: 'Comercial' }, aceite: true } },
    { id: 'cqf1', empresa_id: E0, numero: 6, publico: 'fornecedor', favorecido_id: forn[1]?.id, cliente: forn[1]?.nome || 'FORNECEDOR DOIS', token: tk2(1), expira_em: new Date(Date.now() + 25 * 864e5).toISOString().slice(0, 10), situacao: 'enviado', criado_em: new Date(Date.now() - 5 * 864e5).toISOString() });
  window.RPC.cadq_acesso_publico = () => ({ usa: true, aplica: true, admin: true, validade_dias: 30 });
}
// ---------- impostos no pedido e no recebimento (SQL 200)
{
  const ped = (n) => DB.compras_pedidos.find(p => p.numero === n), it = (p) => DB.compras_pedido_itens.filter(i => i.pedido_id === p.id);
  const p117 = ped(117), p116 = ped(116);
  Object.assign(p117, { uf: 'SP', regime: 'real' }); it(p117).forEach(i => Object.assign(i, { destinacao: 'insumo', ncm: '39011092', icms_aliq: 7, ipi_aliq: 5, st_un: null }));
  p117.total = Math.round(it(p117).reduce((t, i) => t + i.quantidade * i.valor_unitario * 1.05, 0) * 100) / 100;
  Object.assign(p116, { uf: 'BA', regime: 'real' }); it(p116).forEach(i => Object.assign(i, { destinacao: 'insumo', ncm: '39011092', icms_aliq: 12, ipi_aliq: 0, st_un: null }));
  if (!DB.compras_recebimentos.some(r => r.pedido_id === p116.id))
    DB.compras_recebimentos.push({ id: 'rc116', empresa_id: p116.empresa_id, pedido_id: p116.id, nfe_nota_id: 'nf116', data: '2026-10-21', observacao: null,
      divergencias: [{ tipo: 'imposto_icms', item: 'RESINA PEBD LINEAR', esperado: 12, recebido: 7, custo: 3095, desembolso: 0, valor: 3095, bloqueia: true, texto: 'RESINA PEBD LINEAR: ICMS da nota 7% × pedido 12% — crédito R$ 3.095,00 menor' }] });
  window.RPC.compras_liquido_realizado = (a) => [{ pedido_id: p116.id, pedido: 116, fornecedor: 'RESINAS DO BRASIL S.A.', uf: 'BA', regime: 'real', simples_credito_pct: null, recebimento: '2026-10-21', nota: 45120, uf_nota: 'BA',
    item: 'RESINA PEBD LINEAR', unidade: 'KG', ncm: '39011092', destinacao: 'insumo', quantidade: 10000, vu_pedido: 6.19, icms_pedido: 12, ipi_pedido: 0, st_un_pedido: null,
    vu_nota: 6.19, icms_nota: 7, nota_simples: false, ipi_nota: 0, st_un_nota: 0, comparavel: true }].filter(x => !a.p_pedido || x.pedido_id === a.p_pedido);
  window.RPC.compras_confrontar = window.RPC.compras_confrontar || (() => []);
}
// ---------- atendimento pelo WhatsApp com IA (SQL 201)
{
  const E0 = DB.empresas[0].id, ha = (min) => new Date(Date.now() - min * 60000).toISOString();
  const cli = DB.favorecidos.filter(f => f.tipo === 'CLIENTES'), forn = DB.favorecidos.filter(f => f.tipo === 'FORNECEDORES');
  DB.atd_config = [{ empresa_id: E0, ativo: true, ia_ativa: true, nome_assistente: 'Lia', modelo: 'claude-sonnet-5-5', instrucoes: 'Trate por você. Pedidos de orçamento vão para Vendas.', fuso: 'America/Recife',
    dias: [1, 2, 3, 4, 5], hora_inicio: '08:00:00', hora_fim: '18:00:00', prazo_resposta_min: 30, confiar_telefone: true, assuntos: ['boletos', 'recebimentos', 'notas', 'pedidos_compra', 'cotacoes'],
    limite_ia_dia: 300, encerrar_horas: 24, protocolo_inicial: 1, web_ativo: true, web_link: '3f9a1c7e5b2d4f608a1b9c3d7e5f2a40', web_titulo: 'Fale com a gente', web_boas_vindas: 'Olá! Conte como podemos ajudar.',
    web_privacidade: null, web_exigir_contato: true, web_limite_hora: 30, web_limite_msgs_min: 10, web_guardar_dias: 365, papeis_atender: ['admin', 'diretor', 'financeiro', 'compras', 'vendas'] }];
  DB.atd_setores = [
    { id: 'as1', empresa_id: E0, nome: 'Financeiro', quando: 'boleto vencido, negociação de prazo, comprovante de pagamento', responsaveis: ['u2'], prazo_min: 20, ordem: 1, ativo: true },
    { id: 'as2', empresa_id: E0, nome: 'Entregas', quando: 'atraso, avaria ou falta na entrega', responsaveis: ['u5'], prazo_min: 10, ordem: 2, ativo: true },
    { id: 'as3', empresa_id: E0, nome: 'Vendas', quando: 'orçamento, novo pedido, amostras', responsaveis: [], prazo_min: null, ordem: 3, ativo: true }];
  const conv = (id, fav, numero, perfil, situacao, extra = {}) => ({ id, empresa_id: E0, numero, nome_perfil: perfil, favorecido_id: fav?.id || null, identificado: !!fav, identificado_por: fav ? 'telefone' : null,
    situacao, setor_id: null, atendente: null, resumo: null, motivo_transferencia: null, nao_lidas: 0, simulada: false, criado_em: ha(300), ultima_em: ha(5), ultima_cliente_em: ha(6), aguardando_desde: null, encerrada_em: null, protocolo: null, motivo_encerramento: null, encerramento_obs: null,
    canal: 'whatsapp', web_contato: null, web_visto_em: null, origem_rotulo: null, ...extra });
  DB.atd_conversas = [
    conv('ac1', cli[0], '5581999990001', 'Rafael', 'aguardando', { setor_id: 'as2', nao_lidas: 1, aguardando_desde: ha(4), ultima_em: ha(2), ultima_cliente_em: ha(2),
      resumo: 'Rafael, da ' + (cli[0]?.nome || 'cliente') + ': a entrega do pedido chegou com 2 caixas a menos pela segunda vez. Pediu para falar com uma pessoa.', motivo_transferencia: 'pediu pessoa' }),
    conv('ac2', cli[1], '5581988880002', 'Compras Serra', 'ia', { ultima_em: ha(1), ultima_cliente_em: ha(1) }),
    conv('ac3', forn[0], '5511977770003', 'Marcos', 'humano', { setor_id: 'as1', atendente: 'u2', ultima_em: ha(18), ultima_cliente_em: ha(25) }),
    conv('ac4', null, '5581966660004', 'Juliana', 'aguardando', { nao_lidas: 2, aguardando_desde: ha(52), ultima_em: ha(50), ultima_cliente_em: ha(50),
      resumo: 'Juliana diz ser da Padaria Exemplo e pede a 2ª via de um boleto. Número fora do cadastro: confirmar quem é antes de informar.', motivo_transferencia: 'contato não identificado' }),
    conv('ac5', cli[2], '5581955550005', 'Paulo', 'encerrada', { ultima_em: ha(1500), ultima_cliente_em: ha(1510), encerrada_em: ha(1490), motivo_encerramento: 'resolvido', encerramento_obs: 'Enviada a segunda via do boleto' }),
    conv('ac7', null, 'web', 'Camila Duarte', 'aguardando', { canal: 'web', web_contato: 'camila@padariaexemplo.com.br', web_visto_em: ha(0.2), nao_lidas: 1, aguardando_desde: ha(3), ultima_em: ha(1), ultima_cliente_em: ha(1),
      resumo: 'Camila, da Padaria Exemplo, quer saber se a empresa atende pedidos pequenos de sacolas personalizadas. Entrou pelo link do site.', motivo_transferencia: 'assunto de vendas' }),
    conv('ac6', cli[0], 'simulacao', 'Simulação', 'ia', { simulada: true, identificado_por: 'simulacao', ultima_em: ha(0), ultima_cliente_em: ha(0) })];
  DB.atd_conversas.forEach((c, i) => { if (!c.simulada) c.protocolo = [1287, 1288, 1284, 1281, 1263, 1289][i]; });
  let k = 0; const msg = (c, autor, texto, min, extra = {}) => ({ id: 'am' + (++k), empresa_id: E0, conversa_id: c, direcao: autor === 'contato' ? 'entrada' : autor === 'sistema' ? 'interna' : 'saida', autor, user_id: null, texto, tipo: 'texto',
    situacao: autor === 'contato' || autor === 'sistema' ? 'recebida' : 'enviada', provedor_id: null, erro: null, criado_em: ha(min), ...extra });
  DB.atd_mensagens = [
    msg('ac7', 'contato', 'Boa tarde! Vocês fazem sacola personalizada em pedido pequeno?', 5), msg('ac7', 'ia', 'boa tarde, Camila! quem cuida de orçamento é o pessoal de Vendas, já passo pra eles', 4),
    msg('ac7', 'ia', 'me diz a quantidade e o tamanho que você precisa, pra adiantar', 4),
    msg('ac7', 'sistema', 'Passada para a equipe (Vendas). Resumo: quer saber se a empresa atende pedidos pequenos de sacolas personalizadas.', 3), msg('ac7', 'contato', 'umas 500 unidades, 30x40', 1),
    msg('ac1', 'contato', 'a entrega chegou faltando de novo', 6), msg('ac1', 'contato', 'quero falar com uma pessoa', 6),
    msg('ac1', 'ia', 'entendi, Rafael, já te passo pro pessoal de Entregas', 5), msg('ac1', 'ia', 'o Diego te responde em até 10 minutos', 5),
    msg('ac1', 'ia', 'me confirma o número do pedido ou da nota que ele já abre o caso', 5),
    msg('ac1', 'sistema', 'Passada para a equipe (Entregas). Resumo: a entrega chegou com 2 caixas a menos pela segunda vez. Pediu para falar com uma pessoa.', 4),
    msg('ac1', 'contato', 'nota 4512', 2),
    msg('ac2', 'contato', 'bom dia, tem como me mandar o boleto que vence essa semana?', 3),
    msg('ac2', 'ia', 'bom dia! tem um título em aberto: R$ 4.870,00, vence em 04/12, da nota 4498', 2),
    msg('ac2', 'ia', 'a linha digitável é 34191.79001 01043.510047 91020.150008 5 99990000487000', 2),
    msg('ac2', 'contato', 'perfeito, obrigado', 1), msg('ac2', 'ia', 'por nada! qualquer coisa é só chamar', 1),
    msg('ac3', 'contato', 'boa tarde, o pagamento da NF 880 já foi programado?', 40), msg('ac3', 'ia', 'boa tarde, Marcos. a NF 880 está em conferência aqui, então ainda não tem data', 39),
    msg('ac3', 'ia', 'vou passar pro Financeiro te dar o retorno certo, a Ana responde em até 20 minutos', 39),
    msg('ac3', 'sistema', 'Passada para a equipe (Financeiro). Resumo: fornecedor pergunta a data do pagamento da NF 880, que está em conferência.', 39),
    msg('ac3', 'sistema', 'Atendimento assumido pela equipe.', 30), msg('ac3', 'humano', 'Oi, Marcos, aqui é a Ana. A nota veio com o ICMS diferente do pedido; assim que o comercial de vocês confirmar a correção eu libero.', 28, { user_id: 'u2' }),
    msg('ac3', 'contato', 'entendi, vou ver com eles e te aviso', 25),
    msg('ac4', 'contato', 'oi, preciso da segunda via do boleto da Padaria Exemplo', 52), msg('ac4', 'ia', 'oi, Juliana! consigo te ajudar, sim. como esse número não está no nosso cadastro, me passa o CNPJ da empresa?', 52),
    msg('ac4', 'contato', '00.000.000/0001-00', 51), msg('ac4', 'ia', 'obrigada. vou passar pro pessoal confirmar o cadastro e te mandar o boleto, a resposta sai em até 30 minutos', 50),
    msg('ac4', 'sistema', 'Passada para a equipe. Resumo: Juliana diz ser da Padaria Exemplo e pede a 2ª via de um boleto. Número fora do cadastro.', 50),
    msg('ac5', 'contato', 'qual o horário de vocês?', 1510), msg('ac5', 'ia', 'de segunda a sexta, das 8h às 18h', 1509), msg('ac5', 'sistema', 'Conversa encerrada.', 1490),
    msg('ac6', 'contato', 'minha nota de novembro já saiu?', 1, { situacao: 'recebida' }), msg('ac6', 'ia', 'saiu, sim: nota 4512, emitida em 18/11, no valor de R$ 12.340,00', 0, { situacao: 'simulada' }),
    msg('ac6', 'ia', 'quer que eu confira também o boleto dela?', 0, { situacao: 'simulada' })];
  Object.assign(window.RPC, {
    atd_acesso: () => ({ pode: true, admin: true, configurado: true, whatsapp: true }),
    atd_uso: () => ({ conversas: 184, resolvidas_ia: 121, passadas: 63, aguardando: 2, identificadas: 150, respostas_ia: 506, tokens_entrada: 742300, tokens_saida: 38120, encerradas: 178,
      motivos: { resolvido: 139, sem_retorno: 14, inatividade: 19, engano: 4, outro: 2, sem_motivo: 0 } }),
    atd_historico: (a) => (a.p_conversa === 'ac1' ? { total: 4, resolvidos: 3, primeiro_em: ha(60 * 24 * 58), itens: [
        { id: 'ah1', protocolo: 1241, criado_em: ha(60 * 24 * 9), encerrada_em: ha(60 * 24 * 9 - 40), situacao: 'encerrada', motivo: 'resolvido', obs: 'Reposição das 2 caixas combinada para a entrega seguinte', resumo: null, setor: 'Entregas', atendente: 'Diego Lima', mensagens: 14 },
        { id: 'ah2', protocolo: 1198, criado_em: ha(60 * 24 * 21), encerrada_em: ha(60 * 24 * 21 - 6), situacao: 'encerrada', motivo: 'resolvido', obs: null, resumo: 'Pediu a segunda via do boleto da nota 4390.', setor: null, atendente: null, mensagens: 5 },
        { id: 'ah3', protocolo: 1122, criado_em: ha(60 * 24 * 37), encerrada_em: ha(60 * 24 * 36), situacao: 'encerrada', motivo: 'inatividade', obs: null, resumo: 'Perguntou o prazo de entrega de um pedido novo e não respondeu mais.', setor: 'Vendas', atendente: null, mensagens: 3 },
        { id: 'ah4', protocolo: 1034, criado_em: ha(60 * 24 * 58), encerrada_em: ha(60 * 24 * 58 - 25), situacao: 'encerrada', motivo: 'resolvido', obs: 'Comprovante conferido e título baixado', resumo: null, setor: 'Financeiro', atendente: 'Ana Souza', mensagens: 9 }] }
      : a.p_conversa === 'ac3' ? { total: 1, resolvidos: 1, primeiro_em: ha(60 * 24 * 30), itens: [{ id: 'ah5', protocolo: 1150, criado_em: ha(60 * 24 * 30), encerrada_em: ha(60 * 24 * 30 - 15), situacao: 'encerrada', motivo: 'resolvido', obs: null, resumo: 'Confirmou o recebimento do pedido de compra.', setor: null, atendente: null, mensagens: 4 }] }
      : { total: 0, resolvidos: 0, primeiro_em: null, itens: [] }),
    atd_ler: () => null, atd_assumir: () => null, atd_enviar: () => 'x', atd_encerrar: () => null, atd_devolver_ia: () => null, atd_passar: () => null, atd_vincular: () => null,
    atd_config_salvar: () => null, atd_setor_salvar: () => 'x', atd_simular: () => 'ac6', atd_web_link_gerar: () => '3f9a1c7e5b2d4f608a1b9c3d7e5f2a40',
    // chat pelo link (página pública) e suporte da plataforma — SQL 213
    atd_web_abrir: () => ({ empresa: 'PLÁSTICOS EXEMPLO', titulo: 'Fale com a gente', boas_vindas: 'Olá! Conte como podemos ajudar.', exigir_contato: true, assistente: 'Lia', no_horario: true,
      privacidade: 'Usamos o seu nome, o contato informado e as mensagens desta conversa somente para atender o seu pedido. Os dados não são compartilhados com terceiros.', horario: { dias: [1, 2, 3, 4, 5], inicio: '08:00', fim: '18:00' } }),
    atd_web_iniciar: () => ({ sessao: 'a'.repeat(64), protocolo: 1289, responder_ia: false }), atd_web_enviar: () => ({ encerrada: false, responder_ia: false }),
    atd_web_ler: () => ({ protocolo: 1289, situacao: 'humano', encerrada: false, nome: 'Camila Duarte', assistente: 'Lia', mensagens: [
      { id: 'w1', autor: 'contato', texto: 'Boa tarde! Vocês fazem sacola personalizada em pedido pequeno?', em: ha(9) }, { id: 'w2', autor: 'ia', texto: 'boa tarde, Camila! quem cuida de orçamento é o pessoal de Vendas, já passo pra eles', em: ha(8) },
      { id: 'w3', autor: 'ia', texto: 'me diz a quantidade e o tamanho que você precisa, pra adiantar', em: ha(8) }, { id: 'w4', autor: 'contato', texto: 'umas 500 unidades, 30x40', em: ha(6) },
      { id: 'w5', autor: 'equipe', texto: 'Oi, Camila, aqui é o Bruno, de Vendas. Fazemos a partir de 300 unidades. Te mando o orçamento ainda hoje no e-mail que você informou.', em: ha(2) }] }),
    sup_situacao: () => ({ disponivel: true, no_horario: true, assistente: 'Íris', horario: { dias: [1, 2, 3, 4, 5], inicio: '08:00', fim: '18:00' }, prazo_min: 30, admin_plataforma: true, recebe_aqui: false }),
    sup_definir: () => null, sup_enviar: () => ({ conversa: 'sp1', protocolo: 412, nova: false, responder_ia: false }),
    sup_ler: () => ({ conversa: 'sp1', protocolo: 412, situacao: 'humano', encerrada: false, aberta_em: ha(40), mensagens: [
      { id: 's1', autor: 'contato', texto: 'Bom dia. Importei o extrato do ERP e a tela não deixou gravar. Aparece um aviso de conta.', em: ha(38) },
      { id: 's2', autor: 'ia', texto: 'bom dia! esse aviso aparece quando o relatório vem sem o banco no cabeçalho', em: ha(37) }, { id: 's3', autor: 'ia', texto: 'vou passar pra equipe confirmar com você, respondem em até 30 minutos', em: ha(37) },
      { id: 's4', autor: 'equipe', texto: 'Olá! Confirmado: exporte um relatório por banco no ERP e escolha a conta do sistema antes de gravar. Se preferir, me diga o banco que eu acompanho a importação com você.', em: ha(12) },
      { id: 's5', autor: 'contato', texto: 'Deu certo com um por banco. Obrigado!', em: ha(3) }] }) });
  window.FN = Object.assign(window.FN || {}, { ia: () => ({ respostas: 1 }), enviar: () => ({ enviadas: 1 }), web: () => ({ ok: true }), suporte: () => ({ ok: true }) });
}
