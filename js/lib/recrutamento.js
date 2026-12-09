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
export function enderecoVagas(base, link, { vaga = null, origem = '', indicacao = '' } = {}) {
  const p = new URLSearchParams({ l: link }); if (vaga) p.set('v', vaga); if (origem) p.set('o', origem); if (indicacao) p.set('i', indicacao);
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

// ------------------------------------------------------------ etapa 2 (SQL 215): gestor, entrevistas e indicação
export const RECOMENDACOES = { avancar: ['Avançar', 'pago'], duvida: ['Em dúvida', 'negoc'], nao_avancar: ['Não avançar', 'vencido'] };
export const MODOS = [['presencial', 'Presencial'], ['video', 'Por vídeo'], ['telefone', 'Por telefone']];
export const SITUACOES_ENTREVISTA = { agendada: ['Agendada', 'negoc'], realizada: ['Realizada', 'pago'], faltou: ['Não compareceu', 'vencido'], cancelada: ['Cancelada', ''] };
export const ROTEIRO_PADRAO = ['Conhecimento técnico para a função', 'Experiência prática', 'Comunicação', 'Postura de segurança e organização', 'Disponibilidade e interesse'];
export const CODIGO_OK = (c) => /^[0-9a-f]{10}$/.test(String(c || ''));
/** o que a tela confere antes de mandar a avaliação (o banco confere de novo) */
export function validarAvaliacao(a, roteiro = []) {
  for (const r of roteiro) { const n = +a.notas?.[r.id]; if (!(n >= 1 && n <= 5)) return `Dê a nota de 1 a 5 em: ${r.texto}`; }
  if (!roteiro.length && !(+a.nota_geral >= 1 && +a.nota_geral <= 5)) return 'Dê a nota geral de 1 a 5.';
  if (!RECOMENDACOES[a.recomendacao]) return 'Escolha a recomendação.';
  if (String(a.parecer || '').trim().length < 5) return 'Escreva o parecer: o que pesou a favor e contra.';
  return '';
}
export const mediaNotas = (notas = []) => (notas.length ? Math.round(notas.reduce((s, n) => s + (+n.nota || 0), 0) / notas.length * 10) / 10 : null);
export const notaBR = (n) => (n === null || n === undefined || n === '' ? '—' : Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
/** selo da avaliação do gestor na lista do RH */
export const seloGestor = (g) => (g ? [`Gestor: ${RECOMENDACOES[g.recomendacao]?.[0] || '—'} · ${notaBR(g.media)}`, RECOMENDACOES[g.recomendacao]?.[1] || ''] : null);
/** data e hora da entrevista por extenso curto: "qui, 12/12 às 14:30" */
export function quandoBR(iso, { ano = false } = {}) {
  if (!iso) return '—'; const d = new Date(iso); if (isNaN(d)) return '—';
  const dia = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', ...(ano ? { year: 'numeric' } : {}) }).replace('.', '');
  return `${dia} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}
/** valor para o campo datetime-local a partir do que o banco guarda, e o caminho de volta */
export const paraCampoData = (iso) => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; const z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
export const doCampoData = (v) => { const d = new Date(v); return v && !isNaN(d) ? d.toISOString() : ''; };
export function validarEntrevista(e, agora = new Date()) {
  if (!e.quando) return 'Informe a data e a hora da entrevista.';
  if (new Date(e.quando) < agora) return 'A entrevista precisa ser marcada para uma data futura.';
  if (!MODOS.some(m => m[0] === e.modo)) return 'Escolha como será a entrevista.';
  if (!(+e.duracao >= 15 && +e.duracao <= 480)) return 'A duração vai de 15 minutos a 8 horas.';
  if (e.modo === 'video' && e.local && !/^https:\/\//i.test(e.local)) return 'O endereço da chamada de vídeo deve começar com https://';
  return '';
}
const PALAVRAS_SOLTAS = new Set(['para', 'com', 'sem', 'por', 'uma', 'dos', 'das', 'que', 'nos', 'nas', 'aos', 'curso', 'experiencia', 'completo', 'completa', 'disponibilidade', 'conhecimento', 'ensino', 'vaga', 'area', 'setor', 'trabalho', 'trabalhar']);
const palavras = (t) => [...new Set(String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !PALAVRAS_SOLTAS.has(w)))];
const raiz = (w) => w.slice(0, 6);   // "operador" e "operadora", "extrusora" e "extrusão" contam como a mesma palavra
/**
 * Quem do banco de talentos tem a ver com a vaga: compara as palavras do título e dos requisitos com a ficha (cargos, atividades, cursos, resumo).
 * É uma busca por palavras, sem IA: serve para o RH lembrar de quem já se inscreveu antes. Quem já está na vaga fica de fora.
 */
export function sugerirDoBanco(vaga, banco = [], jaNaVaga = []) {
  const fora = new Set(jaNaVaga), alvo = new Map(palavras([vaga?.titulo, vaga?.setor, ...(vaga?.requisitos || []).map(r => r.texto)].join(' ')).map(w => [raiz(w), w]).reverse());
  if (!alvo.size) return [];
  return banco.filter(p => !fora.has(p.id)).map(p => {
    const texto = new Set(palavras([p.curso, p.cursos, p.resumo, ...(p.experiencias || []).flatMap(e => [e.cargo, e.atividades])].join(' ')).map(raiz));
    const achou = [...alvo].filter(([r]) => texto.has(r)).map(([, w]) => w).reverse();
    return { ...p, pontos: achou.length, achou };
  }).filter(p => p.pontos > 0).sort((a, b) => b.pontos - a.pontos || String(b.atualizado_em || '').localeCompare(String(a.atualizado_em || ''))).slice(0, 20);
}
/** agenda: separa as entrevistas por dia, na ordem */
export function porDia(entrevistas = []) {
  const m = new Map();
  for (const e of [...entrevistas].sort((a, b) => String(a.quando).localeCompare(String(b.quando)))) { const d = new Date(e.quando), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; if (!m.has(k)) m.set(k, []); m.get(k).push(e); }
  return [...m].map(([dia, itens]) => ({ dia, itens }));
}
