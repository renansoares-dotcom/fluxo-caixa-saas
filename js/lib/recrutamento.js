// Recrutamento e seleção (SQL 214): regras comuns da tela da equipe e da página pública de vagas. Sem acesso ao banco.
// A ficha é a fonte principal (o currículo é opcional): todo candidato responde as mesmas coisas, para o RH comparar.
// De propósito a ficha NÃO tem data de nascimento, sexo, estado civil, foto nem endereço completo.
export const ESCOLARIDADES = [['fundamental_incompleto', 'Fundamental incompleto'], ['fundamental', 'Fundamental completo'], ['medio_incompleto', 'Médio incompleto'], ['medio', 'Médio completo'],
  ['tecnico', 'Técnico'], ['superior_incompleto', 'Superior incompleto'], ['superior', 'Superior completo'], ['pos', 'Pós-graduação']];
export const TURNOS = [['manha', 'Manhã'], ['tarde', 'Tarde'], ['noite', 'Noite'], ['revezamento', 'Revezamento / escala'], ['fim_de_semana', 'Fins de semana']];
export const INICIOS = [['imediato', 'Imediato'], ['15_dias', 'Em 15 dias'], ['30_dias', 'Em 30 dias'], ['a_combinar', 'A combinar']];
export const CNHS = [['nenhuma', 'Não tenho'], ['A', 'A'], ['B', 'B'], ['AB', 'AB'], ['C', 'C'], ['D', 'D'], ['E', 'E']];
export const CONTRATOS = [['clt', 'CLT'], ['temporario', 'Temporário'], ['estagio', 'Estágio'], ['aprendiz', 'Jovem aprendiz'], ['pj', 'Prestador (PJ)']];
export const SITUACOES_VAGA = { rascunho: ['Rascunho', ''], aberta: ['Aberta', 'pago'], pausada: ['Pausada', 'negoc'], encerrada: ['Encerrada', ''] };
export const ATENDE = { sim: ['Atende', 'pago'], parcial: ['Atende em parte', 'negoc'], nao: ['Não atende', 'vencido'], sem_informacao: ['Sem informação', ''] };
// canais com link próprio: a origem fica gravada na candidatura
export const CANAIS = [['whatsapp', 'WhatsApp'], ['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['cartaz', 'Cartaz (QR code)'], ['site', 'Site'], ['indicacao', 'Indicação']];
export const ORIGENS = { link: 'Link', manual: 'Cadastro pela equipe', banco: 'Banco de talentos', portaria: 'Portaria', ...Object.fromEntries(CANAIS) };
export const AVISO_PADRAO = 'Os dados desta ficha e o currículo são usados somente no processo seletivo desta empresa. Parte da análise é apoiada por inteligência artificial, que compara a ficha com os requisitos da vaga; a decisão é sempre de uma pessoa, e você pode pedir a revisão. Os dados ficam guardados pelo prazo informado pela empresa e são apagados depois. Para corrigir ou excluir a sua ficha, fale com a empresa.';
export const rotulo = (lista, v) => (lista.find(x => x[0] === v) || [, v || '—'])[1];
export const LINK_OK = (l) => /^[0-9a-f]{32}$/.test(String(l || ''));
export const ARQUIVO_TIPOS = ['application/pdf', 'image/png', 'image/jpeg'];
export const ARQUIVO_MAX = 5 * 1024 * 1024;

/** endereço público: a página de vagas, uma vaga e o canal de origem */
export function enderecoVagas(base, link, { vaga = null, origem = '' } = {}) {
  const p = new URLSearchParams({ l: link }); if (vaga) p.set('v', vaga); if (origem) p.set('o', origem);
  return `${String(base || '').replace(/[^/]*$/, '')}vagas.html?${p}`;
}
/** só os dígitos do telefone; '' quando não parece telefone com DDD */
export const soTelefone = (v) => { const d = String(v || '').replace(/\D/g, '').replace(/^0+/, ''); return d.length >= 10 && d.length <= 13 ? d : ''; };
export const foneBR = (d) => { const s = String(d || '').replace(/^55(?=\d{10,11}$)/, ''); return s.length === 11 ? `(${s.slice(0, 2)}) ${s.slice(2, 7)}-${s.slice(7)}` : s.length === 10 ? `(${s.slice(0, 2)}) ${s.slice(2, 6)}-${s.slice(6)}` : String(d || ''); };

/** confere a ficha antes de enviar; devolve a mensagem do primeiro problema ou '' */
export function validarFicha(f, { perguntas = [], respostas = {}, temVaga = true, aceite = false, banco = false } = {}) {
  const nome = String(f.nome || '').trim().replace(/\s+/g, ' ');
  if (nome.length < 3 || !nome.includes(' ')) return 'Informe o seu nome completo.';
  const email = String(f.email || '').trim(), fone = String(f.telefone || '').trim();
  if (!email && !fone) return 'Informe um telefone ou um e-mail para contato.';
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return 'Confira o e-mail.';
  if (fone && !soTelefone(fone)) return 'Confira o telefone: informe com o DDD.';
  if (!f.escolaridade) return 'Informe a sua escolaridade.';
  if (!(f.turnos || []).length) return 'Marque ao menos um turno em que você pode trabalhar.';
  for (const e of f.experiencias || []) {
    if (e.empresa && e.inicio && e.fim && e.fim < e.inicio) return `Na experiência em ${e.empresa}, a saída está antes da entrada.`;
  }
  if (f.pretensao !== undefined && f.pretensao !== '' && !(numeroBR(f.pretensao) >= 0)) return 'Confira a pretensão salarial.';
  for (const q of perguntas) if (!String(respostas[q.id] || '').trim()) return `Responda: ${q.texto}`;
  if (!temVaga && !banco) return 'Para se cadastrar sem vaga é preciso autorizar o banco de talentos.';
  if (!aceite) return 'É preciso aceitar o aviso de privacidade para se inscrever.';
  return '';
}
export const numeroBR = (v) => { if (typeof v === 'number') return v; const s = String(v ?? '').trim(); if (!s) return NaN; const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); return Number.isFinite(n) ? n : NaN; };
/** confere o arquivo do currículo (opcional); devolve a mensagem do problema ou '' */
export function validarArquivo(a) {
  if (!a) return '';
  if (!ARQUIVO_TIPOS.includes(a.type)) return 'Envie o currículo em PDF ou em foto (PNG ou JPEG).';
  if (a.size > ARQUIVO_MAX) return 'O arquivo passa de 5 MB.';
  return '';
}
/** meses de experiência somando os períodos informados (sem fim = até hoje); períodos sobrepostos contam uma vez */
export function mesesExperiencia(exps = [], hoje = new Date()) {
  const m = (s) => { const [a, b] = String(s || '').split('-').map(Number); return a && b ? a * 12 + (b - 1) : null; };
  const agora = hoje.getFullYear() * 12 + hoje.getMonth(), faixas = [];
  for (const e of exps) { const i = m(e.inicio), f = m(e.fim) ?? agora; if (i !== null && f >= i) faixas.push([i, Math.min(f, agora)]); }
  faixas.sort((a, b) => a[0] - b[0]);
  let total = 0, fim = -Infinity;
  for (const [i, f] of faixas) { if (f <= fim) continue; total += f - Math.max(i, fim + 1) + 1; fim = f; }
  return total;
}
export const tempoTexto = (meses) => (meses <= 0 ? 'sem experiência informada' : meses < 12 ? `${meses} ${meses === 1 ? 'mês' : 'meses'}` : `${Math.floor(meses / 12)} ano${meses >= 24 ? 's' : ''}${meses % 12 ? ` e ${meses % 12} ${meses % 12 === 1 ? 'mês' : 'meses'}` : ''}`);
export const periodo = (e) => { const f = (s) => (s ? s.slice(5) + '/' + s.slice(0, 4) : ''); return e.inicio ? `${f(e.inicio)} a ${e.fim ? f(e.fim) : 'atual'}` : ''; };

/** selo da aderência: nota de 0 a 100 calculada no banco pelos pesos dos requisitos */
export function seloNota(c) {
  if (c?.ia_erro && (c.nota_ia === null || c.nota_ia === undefined)) return ['IA indisponível', 'vencido'];
  if (c?.nota_ia === null || c?.nota_ia === undefined) return ['Sem triagem', ''];
  const n = Math.round(c.nota_ia);
  return [`${n}% aderente`, c.obrigatorios_faltando ? 'vencido' : n >= 70 ? 'pago' : n >= 40 ? 'negoc' : ''];
}
/** sinais que a equipe precisa ver na lista (não são reprovação) */
export function alertas(c) {
  const a = [];
  if (c?.obrigatorios_faltando) a.push(`${c.obrigatorios_faltando} requisito${c.obrigatorios_faltando > 1 ? 's' : ''} obrigatório${c.obrigatorios_faltando > 1 ? 's' : ''} sem comprovação`);
  if (c?.eliminatorias) a.push(`${c.eliminatorias} resposta${c.eliminatorias > 1 ? 's' : ''} fora do esperado`);
  return a;
}
/** candidatos de uma etapa, do mais aderente para o menos; sem triagem por último, pela ordem de chegada */
export function ordenar(lista = []) {
  return [...lista].sort((a, b) => ((b.nota_ia ?? -1) - (a.nota_ia ?? -1)) || ((a.obrigatorios_faltando || 0) - (b.obrigatorios_faltando || 0)) || (new Date(a.criado_em) - new Date(b.criado_em)));
}
/** agrupa por etapa, na ordem das etapas ativas (uma etapa desativada que ainda tem gente aparece no fim) */
export function funil(etapas = [], lista = []) {
  const usadas = new Set(lista.map(c => c.etapa_id));
  return etapas.filter(e => e.ativo || usadas.has(e.id)).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome)).map(e => ({ ...e, itens: ordenar(lista.filter(c => c.etapa_id === e.id)) }));
}
/** triagem às cegas: na lista, o candidato aparece pelo número da candidatura */
export const nomeNaLista = (c, cega) => (cega ? `Candidato nº ${c.numero}` : c.nome);
/** de onde vieram os candidatos e os contratados de uma vaga */
export function porOrigem(lista = [], etapas = []) {
  const contratado = new Set(etapas.filter(e => e.tipo === 'contratado').map(e => e.id)), m = {};
  for (const c of lista) { const o = c.origem || 'link'; m[o] = m[o] || { origem: o, rotulo: ORIGENS[o] || o, candidatos: 0, contratados: 0 }; m[o].candidatos++; if (contratado.has(c.etapa_id)) m[o].contratados++; }
  return Object.values(m).sort((a, b) => b.candidatos - a.candidatos || a.rotulo.localeCompare(b.rotulo));
}
/** texto do anúncio da vaga, para colar em redes e sites de emprego */
export function anuncio(v, empresa, url) {
  const req = (v.requisitos || []), ob = req.filter(r => r.tipo !== 'desejavel'), de = req.filter(r => r.tipo === 'desejavel');
  const linhas = [`${empresa} contrata: ${v.titulo}${v.quantidade > 1 ? ` (${v.quantidade} vagas)` : ''}`, '',
    [v.local, rotulo(CONTRATOS, v.contrato), v.turno && `Turno: ${v.turno}`, v.salario && `Remuneração: ${v.salario}`].filter(Boolean).join(' · ')];
  if (v.descricao) linhas.push('', v.descricao);
  if (v.atividades) linhas.push('', 'Atividades:', v.atividades);
  if (ob.length) linhas.push('', 'Requisitos:', ...ob.map(r => `• ${r.texto}`));
  if (de.length) linhas.push('', 'Diferenciais:', ...de.map(r => `• ${r.texto}`));
  if (v.beneficios) linhas.push('', 'Benefícios:', v.beneficios);
  linhas.push('', `Inscrições${v.prazo ? ` até ${v.prazo.split('-').reverse().join('/')}` : ''}: ${url}`);
  return linhas.join('\n');
}
/** confere a vaga antes de salvar; devolve a mensagem do primeiro problema ou '' */
export function validarVaga(v) {
  if (String(v.titulo || '').trim().length < 3) return 'Informe o título da vaga.';
  if (!(+v.quantidade >= 1 && +v.quantidade <= 500)) return 'Quantidade de vagas: de 1 a 500.';
  for (const r of v.requisitos || []) if (String(r.texto || '').trim().length > 0 && String(r.texto).trim().length < 3) return 'Há um requisito com texto curto demais.';
  for (const q of v.perguntas || []) {
    if (!String(q.texto || '').trim()) continue;
    if (q.tipo === 'opcao' && (q.opcoes || []).filter(o => String(o).trim()).length < 2) return `A pergunta "${q.texto}" precisa de ao menos duas opções.`;
    if (q.eliminatoria && q.tipo === 'texto') return `A pergunta "${q.texto}" é de texto livre e não pode ser eliminatória.`;
    if (q.eliminatoria && !String(q.esperada || '').trim()) return `Informe a resposta esperada da pergunta eliminatória "${q.texto}".`;
    if (q.eliminatoria && q.tipo === 'opcao' && !(q.opcoes || []).includes(q.esperada)) return `A resposta esperada de "${q.texto}" precisa ser uma das opções.`;
  }
  return '';
}
/** arquivo → base64 (sem o prefixo), para enviar o currículo pela página pública */
export const emBase64 = (arquivo) => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, '')); r.onerror = () => erro(new Error('Não foi possível ler o arquivo.')); r.readAsDataURL(arquivo); });
