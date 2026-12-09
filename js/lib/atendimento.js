// Atendimento automatizado pelo WhatsApp (SQL 201): regras de tela, sem banco. As regras da IA ficam na função de borda
// "atendimento" (supabase/functions/atendimento) e as travas, no banco (atd_consultar, atd_enviar).
export const SITUACOES = { ia: 'Com o atendente automático', aguardando: 'Aguardando a equipe', humano: 'Com a equipe', encerrada: 'Encerrada' };
export const SIT_CURTA = { ia: 'automático', aguardando: 'aguardando', humano: 'equipe', encerrada: 'encerrada' };
export const ASSUNTOS = [
  ['boletos', 'Títulos e boletos a pagar', 'o que o contato tem a pagar à empresa'],
  ['recebimentos', 'Pagamentos a receber', 'o que a empresa tem a pagar ao contato'],
  ['notas', 'Notas fiscais', 'as últimas notas entre a empresa e o contato'],
  ['pedidos_compra', 'Pedidos de compra', 'pedidos feitos ao fornecedor: situação e entrega'],
  ['cotacoes', 'Cotações', 'cotações pedidas ao fornecedor: situação e prazo'],
];
export const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const MODELOS = [['claude-sonnet-5-5', 'Claude Sonnet 5.5 (recomendado)'], ['claude-haiku-5-5', 'Claude Haiku 5.5 (mais rápido e barato)'], ['claude-opus-5-5', 'Claude Opus 5.5 (mais cuidadoso, mais caro)']];
export const PAPEIS = [['diretor', 'Diretor'], ['financeiro', 'Financeiro'], ['compras', 'Compras'], ['vendas', 'Vendas'], ['producao', 'Produção']];

// 5581999990001 → (81) 99999-0001
export function foneBR(n) {
  const d = String(n || '').replace(/\D/g, ''), s = d.length >= 12 && d.startsWith('55') ? d.slice(2) : d;
  if (s.length === 11) return `(${s.slice(0, 2)}) ${s.slice(2, 7)}-${s.slice(7)}`;
  if (s.length === 10) return `(${s.slice(0, 2)}) ${s.slice(2, 6)}-${s.slice(6)}`;
  return n === 'simulacao' ? 'simulação' : String(n || '');
}
// "há 5 min", "há 2 h", "há 3 d"
export function haQuanto(iso, agora = Date.now()) {
  if (!iso) return '';
  const m = Math.max(0, Math.floor((agora - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : `há ${Math.floor(m / 1440)} d`;
}
// o WhatsApp só aceita resposta livre até 24 h depois da última mensagem do contato. Devolve os minutos que restam (0 = fechou).
export function janelaRestante(conv, agora = Date.now()) {
  if (conv?.simulada || (conv?.canal && conv.canal !== 'whatsapp')) return Infinity;   // link e suporte não têm a regra de 24 horas
  if (!conv?.ultima_cliente_em) return 0;
  return Math.max(0, Math.floor((new Date(conv.ultima_cliente_em).getTime() + 24 * 3600e3 - agora) / 60000));
}
export function textoJanela(conv, agora = Date.now()) {
  const m = janelaRestante(conv, agora);
  if (m === Infinity) return '';
  if (m <= 0) return 'Passaram 24 horas da última mensagem do contato: o WhatsApp não aceita mais resposta livre nesta conversa.';
  return m < 120 ? `Restam ${m < 60 ? m + ' min' : '1 h ' + (m - 60) + ' min'} para responder (regra de 24 horas do WhatsApp).` : '';
}
// quem espera há mais tempo vem primeiro; depois as conversas com a equipe, com a IA e as encerradas
const PESO = { aguardando: 0, humano: 1, ia: 2, encerrada: 3 };
export function ordenar(convs) {
  return [...(convs || [])].sort((a, b) => (PESO[a.situacao] - PESO[b.situacao])
    || (a.situacao === 'aguardando' ? new Date(a.aguardando_desde || a.ultima_em) - new Date(b.aguardando_desde || b.ultima_em) : new Date(b.ultima_em) - new Date(a.ultima_em)));
}
export function filtrar(convs, filtro, simuladas = false) {
  return (convs || []).filter(c => !!c.simulada === simuladas && (filtro === 'todas' || (filtro === 'abertas' ? c.situacao !== 'encerrada' : c.situacao === filtro)));
}
// a equipe prometeu responder em N minutos: quanto já passou do prazo (minutos; 0 = dentro)
export function atraso(conv, prazoMin, agora = Date.now()) {
  if (conv?.situacao !== 'aguardando' || !conv.aguardando_desde) return 0;
  return Math.max(0, Math.floor((agora - new Date(conv.aguardando_desde).getTime()) / 60000) - (+prazoMin || 0));
}
// horário de atendimento (para o aviso da tela; o banco decide de verdade, no fuso da empresa)
export function noHorario(cfg, d = new Date()) {
  if (!cfg) return true;
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return (cfg.dias || []).includes(d.getDay()) && hm >= String(cfg.hora_inicio).slice(0, 5) && hm < String(cfg.hora_fim).slice(0, 5);
}
export function contarPorSituacao(convs) {
  const n = { ia: 0, aguardando: 0, humano: 0, encerrada: 0 };
  for (const c of convs || []) if (!c.simulada) n[c.situacao] = (n[c.situacao] || 0) + 1;
  return n;
}

// ------------------------------------------------------------ melhorias 1 (SQL 212): protocolo, motivo do encerramento e histórico do contato
// motivo → [rótulo, classe do selo]. "inatividade" é do sistema (conversa parada além do prazo dos parâmetros); os outros, de quem atende
export const MOTIVOS = { resolvido: ['Resolvido', 'pago'], sem_retorno: ['Contato não respondeu', 'negoc'], inatividade: ['Encerrada por inatividade', ''], engano: ['Engano ou fora do assunto', ''], outro: ['Outro motivo', ''] };
export const MOTIVOS_EQUIPE = ['resolvido', 'sem_retorno', 'engano', 'outro'];
export const protocolo = (c) => (c?.protocolo ? '#' + c.protocolo : c?.simulada ? 'simulação' : '');
// como a conversa terminou, para a lista e o histórico
export function desfecho(c) {
  if (c?.situacao !== 'encerrada') return SITUACOES[c?.situacao] || '';
  return MOTIVOS[c.motivo || c.motivo_encerramento]?.[0] || 'Encerrada';
}
// busca por protocolo ("#152" ou "152"), nome, telefone (só os dígitos) ou resumo
export function buscar(convs, termo, nomeDe = () => '') {
  const t = String(termo || '').trim().toLowerCase(); if (!t) return convs || [];
  const num = t.replace(/\D/g, ''), soProt = /^#?\d{1,9}$/.test(t);
  return (convs || []).filter(c => (soProt && String(c.protocolo || '') === num)
    || (!t.startsWith('#') && ((num.length >= 4 && String(c.numero || '').includes(num))
      || [nomeDe(c), c.nome_perfil, c.resumo].some(x => String(x || '').toLowerCase().includes(t)))));
}
// frase do alto do histórico: "3 atendimentos anteriores · 2 resolvidos · o primeiro em 12/10/2026"
export function resumoHistorico(h) {
  const n = +h?.total || 0; if (!n) return 'Primeiro atendimento deste contato.';
  const r = +h.resolvidos || 0, d = h.primeiro_em ? new Date(h.primeiro_em).toLocaleDateString('pt-BR') : '';
  return `${n} atendimento${n > 1 ? 's' : ''} anterior${n > 1 ? 'es' : ''} · ${r} resolvido${r === 1 ? '' : 's'}${d ? ' · o primeiro em ' + d : ''}`;
}
// encerramentos do período em percentual de resolvidos (para o quadro de uso); null quando nada foi encerrado
export function taxaResolucao(uso) {
  const e = +uso?.encerradas || 0; if (!e || !uso.motivos) return null;
  return Math.round((+uso.motivos.resolvido || 0) * 100 / e);
}

// ------------------------------------------------------------ melhorias 2 (SQL 213): canais (WhatsApp, chat pelo link, suporte da plataforma)
export const CANAIS = { whatsapp: 'WhatsApp', web: 'Chat pelo link', suporte: 'Suporte' };
export const canalDe = (c) => (c?.simulada ? 'simulação' : CANAIS[c?.canal] || CANAIS.whatsapp);
// por onde responder ao contato: o telefone, o contato que o visitante informou ou quem pediu o suporte
export function contatoDe(c) {
  if (c?.canal === 'web') return c.web_contato || 'sem contato informado';
  if (c?.canal === 'suporte') return c.origem_rotulo || c.web_contato || 'usuário da plataforma';
  return foneBR(c?.numero);
}
// o visitante do link está com a página aberta? (leu há menos de 1 minuto)
export const visitanteNaPagina = (c, agora = Date.now()) => c?.canal === 'web' && c.situacao !== 'encerrada' && !!c.web_visto_em && agora - new Date(c.web_visto_em).getTime() < 60000;
