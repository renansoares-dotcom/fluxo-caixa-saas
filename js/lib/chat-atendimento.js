// Atendimento, melhorias 2 (SQL 213): regras comuns do chat pelo link (página pública) e do "Falar com o suporte". Sem acesso ao banco.
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const ABREV = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const LINK_OK = (l) => /^[0-9a-f]{32}$/.test(String(l || ''));
export const SESSAO_OK = (s) => /^[0-9a-f]{64}$/.test(String(s || ''));
export const AVISO_PADRAO = 'Usamos o seu nome, o contato informado e as mensagens desta conversa somente para atender o seu pedido. Os dados ficam guardados pelo prazo necessário ao atendimento e não são compartilhados com terceiros. Para pedir a correção ou a exclusão, fale com a empresa por este mesmo canal.';

/** "segunda a sexta, das 08:00 às 18:00" a partir de { dias: [1..5], inicio, fim } */
export function textoHorario(h) {
  if (!h || !Array.isArray(h.dias) || !h.dias.length) return '';
  const d = [...new Set(h.dias)].filter(x => x >= 0 && x <= 6).sort((a, b) => a - b), seguido = d.every((x, i) => !i || x === d[i - 1] + 1);
  const dias = d.length === 7 ? 'todos os dias' : d.length > 2 && seguido ? `${DIAS[d[0]]} a ${DIAS[d[d.length - 1]]}` : d.map(x => ABREV[x]).join(', ');
  return `${dias}, das ${h.inicio} às ${h.fim}`;
}
/** frase de situação para quem está sendo atendido */
export function textoSituacao(r, { assistente = '', noHorario = true, horario = null } = {}) {
  if (!r) return '';
  if (r.encerrada) return 'Atendimento encerrado.';
  if (r.situacao === 'humano') return 'Você está falando com a nossa equipe.';
  if (r.situacao === 'aguardando') return noHorario ? 'Aguardando a nossa equipe. Você pode continuar escrevendo.' : `Fora do horário de atendimento${horario ? ' (' + textoHorario(horario) + ')' : ''}. A equipe responde no próximo horário.`;
  return assistente ? `${assistente}, atendimento automático. Uma pessoa pode assumir a qualquer momento.` : 'Em atendimento.';
}
/** validação do formulário de entrada; devolve a mensagem do primeiro problema ou '' */
export function validarEntrada({ nome, contato, texto, aceite }, { exigirContato = true, temAviso = false } = {}) {
  if (String(nome || '').trim().length < 2) return 'Informe o seu nome.';
  const c = String(contato || '').trim();
  if (exigirContato && !(c.replace(/\D/g, '').length >= 8 || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c))) return 'Informe um telefone ou e-mail para retorno.';
  const t = String(texto || '').trim();
  if (!t) return 'Escreva a sua mensagem.';
  if (t.length > 2000) return 'A mensagem passa de 2.000 caracteres.';
  if (temAviso && !aceite) return 'É preciso aceitar o aviso de privacidade para continuar.';
  return '';
}
const hm = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dia = (iso) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
/** as mensagens em HTML: separador por dia, balão de quem escreve à direita. esc = função que escapa o texto */
export function fioHtml(msgs, esc, { assistente = 'Atendimento', digitando = false } = {}) {
  let ult = '', h = '';
  for (const m of msgs || []) {
    const d = dia(m.em); if (d !== ult) { h += `<div class="ch-dia">${d}</div>`; ult = d; }
    const meu = m.autor === 'contato';
    h += `<div class="ch-m ${meu ? 'meu' : m.autor}"><div class="ch-t">${esc(m.texto)}</div><small>${meu ? '' : esc(m.autor === 'ia' ? assistente + ' (automático)' : 'Equipe') + ' · '}${hm(m.em)}</small></div>`;
  }
  if (digitando) h += '<div class="ch-m ia ch-dig"><div class="ch-t">digitando…</div></div>';
  return h || '<div class="ch-dia">Nenhuma mensagem ainda.</div>';
}
/** a última mensagem é de quem pediu? (aguardando resposta) */
export const aguardaResposta = (msgs) => !!(msgs && msgs.length && msgs[msgs.length - 1].autor === 'contato');
/** endereço público do chat da empresa */
export const enderecoChat = (base, link) => `${String(base || '').replace(/[^/]*$/, '')}chat.html?l=${link}`;
/** estilos comuns do fio (página pública e suporte) */
export const CSS = `.ch-fio{display:flex;flex-direction:column;gap:6px;padding:12px;overflow:auto;background:var(--bg);border:1px solid var(--border);border-radius:10px}
.ch-m{max-width:82%;padding:8px 11px;border-radius:12px;background:var(--surface,#fff);border:1px solid var(--border);align-self:flex-start;white-space:pre-wrap;word-break:break-word;font-size:14px;line-height:1.4}
.ch-m.meu{align-self:flex-end;background:var(--primary);border-color:var(--primary);color:var(--primary-ink,#fff)}.ch-m small{display:block;font-size:11px;opacity:.7;margin-top:3px}
.ch-m.equipe{background:var(--pos-soft)}.ch-dia{align-self:center;font-size:12px;color:var(--muted);padding:2px 0}.ch-dig{opacity:.7;font-style:italic}
.ch-env{display:flex;gap:8px;margin-top:10px;align-items:flex-end}.ch-env textarea{flex:1;min-height:44px;max-height:140px;resize:vertical}
.ch-sit{font-size:13px;color:var(--muted);margin:8px 0 0}`;
