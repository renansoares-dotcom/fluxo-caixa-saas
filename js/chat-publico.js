// Página pública do chat pelo link fixo da empresa (Atendimento, melhorias 2, SQL 213): o visitante abre chat.html?l=<link>, sem
// login, informa o nome e o contato, aceita o aviso de privacidade e conversa. Tudo passa por funções do banco que só aceitam o
// link da empresa (atd_web_abrir / atd_web_iniciar) ou a sessão deste navegador (atd_web_enviar / atd_web_ler).
// O visitante começa NÃO identificado: o atendente automático não informa dado nenhum até a equipe confirmar quem é.
import { createClient } from '../vendor/supabase-2.117.2.esm.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { $, esc, toast } from './lib/ui.js';
import { LINK_OK, SESSAO_OK, textoHorario, textoSituacao, validarEntrada, fioHtml, aguardaResposta, CSS } from './lib/chat-atendimento.js';

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const q = async (p) => { const { data, error } = await p; if (error) throw error; return data; };
const link = new URLSearchParams(location.search).get('l') || '';
const main = $('#cw-main'), CHAVE = 'atd-chat-' + link;
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
let C = null, sessao = '', timer = null, digitandoAte = 0, ultimo = '';
const guardar = (s) => { try { if (s) localStorage.setItem(CHAVE, s); else localStorage.removeItem(CHAVE); } catch { /* navegador sem armazenamento: a conversa vale enquanto a aba estiver aberta */ } };
const lembrar = () => { try { return localStorage.getItem(CHAVE) || ''; } catch { return ''; } };
const fora = (t, d) => { main.innerHTML = `<div class="card"><h2 style="margin-top:0">${t}</h2><p>${d}</p></div>`; };

async function iniciar() {
  if (!LINK_OK(link)) return fora('Link inválido', 'Confira se o endereço foi copiado inteiro.');
  try { C = await q(sb.rpc('atd_web_abrir', { p_link: link })); } catch { return fora('Não foi possível abrir', 'Verifique a sua conexão e tente de novo.'); }
  if (C.erro) return fora('Atendimento indisponível', 'Este canal não está ativo no momento. Procure a empresa por outro meio.');
  $('#cw-tit').textContent = C.titulo; $('#cw-emp').textContent = C.empresa || ''; document.title = `${C.titulo} — ${C.empresa}`;
  sessao = lembrar();
  if (SESSAO_OK(sessao)) { try { const r = await q(sb.rpc('atd_web_ler', { p_sessao: sessao })); return conversa(r); } catch { guardar(''); sessao = ''; } }
  entrada();
}

function entrada() {
  clearInterval(timer);
  main.innerHTML = `<div class="card">${C.boas_vindas ? `<p style="margin-top:0;white-space:pre-wrap">${esc(C.boas_vindas)}</p>` : ''}
    ${C.no_horario ? '' : `<p class="small muted" style="margin-top:0">Estamos fora do horário da equipe (${esc(textoHorario(C.horario))}). ${C.assistente ? 'O atendimento automático responde agora e a equipe retorna no próximo horário.' : 'Deixe a sua mensagem: a equipe responde no próximo horário.'}</p>`}
    <label>Seu nome<input id="cw-n" maxlength="80" autocomplete="name"></label>
    <label>Telefone ou e-mail para retorno${C.exigir_contato ? '' : ' (opcional)'}<input id="cw-c" maxlength="120" autocomplete="email"></label>
    <label>Como podemos ajudar?<textarea id="cw-t" rows="4" maxlength="2000"></textarea></label>
    ${C.privacidade ? `<div class="cw-aviso"><b>Aviso de privacidade</b>\n${esc(C.privacidade)}</div><label class="chk"><input type="checkbox" id="cw-a"> Li e aceito o aviso de privacidade.</label>` : ''}
    <div style="margin-top:14px;text-align:right"><button class="btn" id="cw-ok">Iniciar o atendimento</button></div></div>`;
  $('#cw-ok').onclick = async () => {
    const f = { nome: $('#cw-n').value, contato: $('#cw-c').value, texto: $('#cw-t').value, aceite: !!$('#cw-a')?.checked };
    const erro = validarEntrada(f, { exigirContato: C.exigir_contato, temAviso: !!C.privacidade }); if (erro) return toast(erro, true);
    $('#cw-ok').disabled = true;
    try {
      const r = await q(sb.rpc('atd_web_iniciar', { p_link: link, p_nome: f.nome, p_contato: f.contato, p_texto: f.texto, p_aceite: f.aceite }));
      sessao = r.sessao; guardar(sessao); chamarAtendente(r);
      conversa(await q(sb.rpc('atd_web_ler', { p_sessao: sessao })));
    } catch (err) { toast(err.message || 'Não foi possível iniciar.', true); $('#cw-ok').disabled = false; }
  };
}

// avisa a função de borda que há mensagem nova para o atendente automático; a resposta chega pela leitura periódica
function chamarAtendente(r) {
  if (!r?.responder_ia && !r?.limite_atingido) return;
  if (r.responder_ia) digitandoAte = Date.now() + 45000;
  sb.functions.invoke('atendimento', { body: { acao: 'web', sessao } }).catch(() => {});
}

function conversa(r) {
  clearInterval(timer);
  main.innerHTML = `<div class="small muted" style="margin-bottom:8px">${esc(r.nome || '')}${r.protocolo ? ` · protocolo <b>#${r.protocolo}</b>` : ''}</div>
    <div class="ch-fio" id="cw-fio"></div><p class="ch-sit" id="cw-sit"></p>
    <div id="cw-acao"></div>`;
  pintar(r);
  timer = setInterval(async () => { if (document.hidden) return; try { pintar(await q(sb.rpc('atd_web_ler', { p_sessao: sessao }))); } catch { /* tenta de novo na próxima volta */ } }, 4000);
}

function pintar(r) {
  const fio = $('#cw-fio'); if (!fio) return;
  if (!aguardaResposta(r.mensagens) || r.situacao !== 'ia') digitandoAte = 0;
  const marca = JSON.stringify([r.mensagens.length, r.situacao, digitandoAte > Date.now()]);
  if (marca !== ultimo) {
    ultimo = marca;
    fio.innerHTML = fioHtml(r.mensagens, esc, { assistente: r.assistente || 'Atendimento', digitando: digitandoAte > Date.now() });
    fio.scrollTop = fio.scrollHeight;
    $('#cw-sit').textContent = textoSituacao(r, { assistente: r.assistente, noHorario: C.no_horario, horario: C.horario });
  }
  const a = $('#cw-acao');
  if (r.encerrada && !a.dataset.fim) {
    a.dataset.fim = '1'; clearInterval(timer);
    a.innerHTML = '<div style="margin-top:12px;text-align:center"><button class="btn" id="cw-novo">Iniciar um novo atendimento</button></div>';
    $('#cw-novo').onclick = () => { guardar(''); sessao = ''; ultimo = ''; entrada(); };
  } else if (!r.encerrada && !$('#cw-txt')) {
    a.innerHTML = '<div class="ch-env"><textarea id="cw-txt" maxlength="2000" placeholder="Escreva a sua mensagem" rows="1"></textarea><button class="btn" id="cw-env">Enviar</button></div>';
    const enviar = async () => {
      const t = $('#cw-txt').value.trim(); if (!t) return;
      $('#cw-env').disabled = true;
      try {
        const e = await q(sb.rpc('atd_web_enviar', { p_sessao: sessao, p_texto: t }));
        $('#cw-txt').value = ''; if (!e.encerrada) chamarAtendente(e);
        pintar(await q(sb.rpc('atd_web_ler', { p_sessao: sessao })));
      } catch (err) { toast(err.message || 'Não foi possível enviar.', true); }
      const b = $('#cw-env'); if (b) b.disabled = false;
    };
    $('#cw-env').onclick = enviar;
    $('#cw-txt').onkeydown = (ev) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); enviar(); } };
  }
}
iniciar();
