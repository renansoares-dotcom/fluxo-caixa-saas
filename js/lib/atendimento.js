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
  if (conv?.simulada) return Infinity;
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
