// Ajuda › Falar com o suporte (AJU004) — Atendimento, melhorias 2, SQL 213, 09/12/2026.
// Decisão do Renan: o suporte da própria plataforma entra já nesta etapa, com o usuário identificado.
// O atendimento abre na empresa que a plataforma definiu como suporte (parâmetro, na tela Atendimento › Parâmetros dessa empresa) e
// chega lá com o nome, o perfil e a empresa de quem pediu. Quem pede só vê o próprio atendimento (sup_ler); não lê nada da empresa de suporte.
import { sb, state, q } from '../lib/data.js';
import { $, esc, toast, fail } from '../lib/ui.js';
import { textoHorario, textoSituacao, fioHtml, aguardaResposta, CSS } from '../lib/chat-atendimento.js';

export const title = 'Falar com o suporte';
let timer = null, S = null, digitandoAte = 0, ultimo = '';

export async function render(root) {
  clearInterval(timer); ultimo = '';
  root.innerHTML = '<div class="loading">Carregando…</div>';
  let R;
  try { [S, R] = await Promise.all([q(sb.rpc('sup_situacao', { p_empresa: state.empresa.id })), q(sb.rpc('sup_ler', {}))]); }
  catch (err) { console.error(err); root.innerHTML = `<div class="card"><div class="empty">${/sup_situacao|sup_ler/.test(err.message || '') ? 'Esta tela precisa do SQL 213.' : 'Não foi possível carregar.'}</div></div>`; return; }
  const email = '<a href="mailto:suporte@induxis.com.br">suporte@induxis.com.br</a>';
  if (!S.disponivel && !R.conversa) {
    root.innerHTML = `<div class="card"><div class="empty">O suporte pelo chat não está disponível no momento.<br><span class="small">Escreva para ${email}.</span>
      ${S.admin_plataforma ? '<br><span class="small muted">Administrador da plataforma: ligue em Comercial › Atendimento › Parâmetros da empresa que vai receber o suporte.</span>' : ''}</div></div>`;
    return;
  }
  root.innerHTML = `<style>${CSS} #sp-fio{min-height:320px;max-height:58vh}</style>
    <div class="card"><div class="toolbar"><div><h3 style="margin:0">Suporte da plataforma <span class="muted small" id="sp-prot"></span></h3>
      <div class="small muted">${S.horario ? `Equipe: ${esc(textoHorario(S.horario))}.` : ''} ${S.disponivel && !S.no_horario ? 'Agora fora do horário: a equipe responde no próximo horário.' : ''} Outro canal: ${email}.</div></div>
      <span class="spacer"></span><a class="btn ghost" href="#/tutoriais">Ver os manuais</a></div>
    <p class="small muted" style="margin:8px 0">O suporte recebe o seu nome, o seu perfil e a empresa em que você está (${esc(state.empresa.nome || '')}). Não envie senhas nem dados que não sejam necessários.</p>
    <div class="ch-fio" id="sp-fio"></div><p class="ch-sit" id="sp-sit"></p><div id="sp-acao"></div></div>`;
  pintar(root, R);
  timer = setInterval(async () => {
    if (!root.isConnected) return clearInterval(timer);
    if (document.hidden) return;
    try { pintar(root, await q(sb.rpc('sup_ler', {}))); } catch { /* tenta de novo na próxima volta */ }
  }, 5000);
}

function pintar(root, r) {
  const fio = $('#sp-fio', root); if (!fio) return;
  if (!aguardaResposta(r.mensagens) || r.situacao !== 'ia') digitandoAte = 0;
  const marca = JSON.stringify([r.conversa, r.mensagens.length, r.situacao, digitandoAte > Date.now()]);
  if (marca !== ultimo) {
    ultimo = marca;
    $('#sp-prot', root).textContent = r.protocolo ? `· protocolo #${r.protocolo}` : '';
    fio.innerHTML = r.conversa ? fioHtml(r.mensagens, esc, { assistente: S.assistente || 'Atendimento', digitando: digitandoAte > Date.now() })
      : '<div class="ch-dia">Escreva a sua dúvida ou o problema. Diga em que tela aconteceu e, se houver, a mensagem de erro.</div>';
    fio.scrollTop = fio.scrollHeight;
    $('#sp-sit', root).textContent = r.conversa ? textoSituacao(r, { assistente: S.assistente, noHorario: S.no_horario !== false, horario: S.horario }) + (r.encerrada ? ' Para um assunto novo, escreva abaixo: abre outro atendimento.' : '') : '';
  }
  const a = $('#sp-acao', root);
  if (!S.disponivel) { a.innerHTML = '<p class="small muted">O suporte pelo chat foi desligado. A conversa acima fica para leitura.</p>'; return; }
  if ($('#sp-txt', root)) return;
  a.innerHTML = '<div class="ch-env"><textarea id="sp-txt" maxlength="2000" placeholder="Escreva a sua mensagem (Ctrl+Enter envia)" rows="2"></textarea><button class="btn" id="sp-env">Enviar</button></div>';
  const enviar = async () => {
    const t = $('#sp-txt', root).value.trim(); if (!t) return toast('Escreva a mensagem', true);
    $('#sp-env', root).disabled = true;
    try {
      const e = await q(sb.rpc('sup_enviar', { p_empresa: state.empresa.id, p_texto: t }));
      $('#sp-txt', root).value = '';
      if (e.responder_ia || e.limite_atingido) { if (e.responder_ia) digitandoAte = Date.now() + 45000; sb.functions.invoke('atendimento', { body: { acao: 'suporte', conversa: e.conversa } }).catch(() => {}); }
      pintar(root, await q(sb.rpc('sup_ler', {})));
    } catch (err) { fail(err); }
    const b = $('#sp-env', root); if (b) b.disabled = false;
  };
  $('#sp-env', root).onclick = enviar;
  $('#sp-txt', root).onkeydown = (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) enviar(); };
}
