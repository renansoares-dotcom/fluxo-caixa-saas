// Comercial › Atendimento (COM011) — SQL 201, 01/12/2026.
// Renan: "Quero um atendimento automatizado", com o exemplo de uma conversa de WhatsApp em que a IA responde como gente e
// passa para uma pessoa com o contexto, em vez do menu "digite 1, 2, 3".
// Aqui a equipe vê as conversas (atendente automático, aguardando, com a equipe, encerradas), assume, responde, identifica o
// contato e encerra. O administrador testa o atendente na Simulação (nada sai para fora) e ajusta os Parâmetros.
// Quem recebe, chama a IA e envia é a função de borda "atendimento"; as travas ficam no banco (atd_consultar, atd_enviar).
import { sb, state, q } from '../lib/data.js';
import { $, $$, esc, fail, toast, modal, dateBR, today } from '../lib/ui.js';
import { SITUACOES, SIT_CURTA, ASSUNTOS, DIAS, MODELOS, PAPEIS, foneBR, haQuanto, textoJanela, janelaRestante, ordenar, filtrar, atraso, contarPorSituacao, MOTIVOS, MOTIVOS_EQUIPE, protocolo, desfecho, buscar, resumoHistorico, taxaResolucao, CANAIS, canalDe, contatoDe, visitanteNaPagina } from '../lib/atendimento.js';
import { AVISO_PADRAO, enderecoChat } from '../lib/chat-atendimento.js';

export const title = 'Atendimento';
const ui = { aba: 'conversas', filtro: 'abertas', sel: null, simSel: null, simFav: '', busca: '', hist: false };
let A = null, CFG = null, SET = [], CONVS = [], EXTRA = [], timer = null;
const BADGE = { ia: 'negoc', aguardando: 'vencido', humano: 'pago', encerrada: '' };
const hora = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const nomeDe = (c) => state.cad?.favById?.[c.favorecido_id]?.nome || c.nome_perfil || contatoDe(c);

export async function render(root) {
  const e = state.empresa.id;
  clearInterval(timer);
  try {
    A = await q(sb.rpc('atd_acesso', { p_empresa: e }));
  } catch (err) {
    root.innerHTML = `<div class="card"><div class="empty">${/atd_acesso/.test(err.message || '') ? 'Esta tela precisa do SQL 201.' : 'Não foi possível carregar.'}</div></div>`; return;
  }
  if (!A.pode) { root.innerHTML = '<div class="card"><div class="empty">O seu perfil não atende as conversas do WhatsApp.<br><span class="small">O administrador escolhe quem atende em Atendimento › Parâmetros.</span></div></div>'; return; }
  const p = new URLSearchParams((location.hash.split('?')[1] || '')); if (p.get('c')) { ui.sel = p.get('c'); ui.aba = 'conversas'; ui.filtro = 'todas'; }
  const abas = [['conversas', 'Conversas'], ...(A.admin ? [['simular', 'Simulação'], ['parametros', 'Parâmetros']] : [])];
  if (!abas.some(a => a[0] === ui.aba)) ui.aba = 'conversas';
  root.innerHTML = `<div class="card toolbar"><div class="chips" id="at-abas">${abas.map(([k, t]) => `<span class="chip ${ui.aba === k ? 'on' : ''}" data-a="${k}">${t}</span>`).join('')}</div>
      <span class="spacer"></span><span class="small muted" id="at-estado"></span></div><div id="at-corpo" style="margin-top:12px"></div>`;
  $('#at-abas', root).onclick = (ev) => { const a = ev.target.closest('[data-a]')?.dataset.a; if (a && a !== ui.aba) { ui.aba = a; render(root); } };
  try { await carregar(); } catch (err) { return fail(err); }
  $('#at-estado', root).innerHTML = !CFG ? 'Atendimento ainda não configurado.' : !CFG.ativo ? 'Atendimento <b>desligado</b>.'
    : `${CFG.ia_ativa ? `Atendente automático <b>${esc(CFG.nome_assistente)}</b> ligado` : 'Atendente automático desligado: tudo vai para a equipe'}${A.whatsapp ? '' : ' · <span class="neg">WhatsApp da empresa não está ligado</span>'}`;
  const c = $('#at-corpo', root);
  if (ui.aba === 'parametros') return parametros(c, root);
  if (ui.aba === 'simular') return simular(c, root);
  conversas(c, root);
  timer = setInterval(async () => {                              // novas mensagens: confere a cada 10 s enquanto a tela está aberta
    if (!root.isConnected) return clearInterval(timer);
    if (document.hidden || document.activeElement?.id === 'at-b' || document.activeElement?.id === 'at-txt' && $('#at-txt', root).value) return;
    try { const antes = JSON.stringify(CONVS.map(x => [x.id, x.ultima_em, x.situacao])); await carregar(true);
      if (antes !== JSON.stringify(CONVS.map(x => [x.id, x.ultima_em, x.situacao]))) conversas(c, root); } catch { /* tenta de novo na próxima volta */ }
  }, 10000);
}

async function carregar(soConversas = false) {
  const e = state.empresa.id;
  const [cv, cfg, st] = await Promise.all([
    q(sb.from('atd_conversas').select('*').eq('empresa_id', e).order('ultima_em', { ascending: false }).limit(300)),
    soConversas ? CFG : q(sb.from('atd_config').select('*').eq('empresa_id', e)).then(r => r[0] || null),
    soConversas ? SET : q(sb.from('atd_setores').select('*').eq('empresa_id', e).order('ordem').order('nome'))]);
  CONVS = [...cv, ...EXTRA.filter(x => !cv.some(z => z.id === x.id))]; CFG = cfg; SET = st;   // EXTRA: atendimento antigo aberto pelo histórico, fora das 300 mais recentes
}
const mensagens = (id) => q(sb.from('atd_mensagens').select('*').eq('conversa_id', id).order('criado_em').order('id').limit(500));
const fio = (M) => (M.length ? M.map(m => (m.direcao === 'interna'
  ? `<div class="atd-s">${esc(m.texto)} · ${hora(m.criado_em)}</div>`
  : `<div class="atd-b ${m.autor}${m.situacao === 'erro' ? ' erro' : ''}">${esc(m.texto)}<small>${m.autor === 'ia' ? esc(CFG?.nome_assistente || 'automático') + ' (automático) · ' : m.autor === 'humano' ? 'equipe · ' : ''}${hora(m.criado_em)}${m.situacao === 'pendente' ? ' · enviando…' : m.situacao === 'erro' ? ' · não enviada: ' + esc(m.erro || '') : m.situacao === 'simulada' ? ' · simulação' : ''}</small></div>`)).join('')
  : '<div class="atd-s">Sem mensagens.</div>');

// ------------------------------------------------------------ conversas
function conversas(c, root) {
  if (!CFG) { c.innerHTML = `<div class="card"><div class="empty">O atendimento ainda não foi configurado.${A.admin ? '<br><span class="small">Abra <b>Parâmetros</b>, ligue o atendimento e cadastre os setores.</span>' : '<br><span class="small">Peça ao administrador.</span>'}</div></div>`; return; }
  const n = contarPorSituacao(CONVS), L = ordenar(buscar(filtrar(CONVS, ui.busca.trim() ? 'todas' : ui.filtro), ui.busca, nomeDe));
  const F = [['abertas', `Abertas (${n.ia + n.aguardando + n.humano})`], ['aguardando', `Aguardando (${n.aguardando})`], ['ia', `Automático (${n.ia})`], ['humano', `Com a equipe (${n.humano})`], ['encerrada', 'Encerradas'], ['todas', 'Todas']];
  if (!L.some(x => x.id === ui.sel)) ui.sel = L[0]?.id || null;
  c.innerHTML = `<div class="toolbar" style="margin-bottom:10px;gap:10px;flex-wrap:wrap"><div class="chips" id="at-f">${F.map(([k, t]) => `<span class="chip ${ui.filtro === k && !ui.busca.trim() ? 'on' : ''}" data-f="${k}">${t}</span>`).join('')}</div>
      <span class="spacer"></span><input type="search" id="at-b" placeholder="Protocolo, nome ou telefone" value="${esc(ui.busca)}" style="min-width:260px" title="A busca olha todas as conversas, abertas e encerradas"></div>
    <div class="atd"><div class="card atd-lista" id="at-l">${L.length ? L.map(x => { const at = atraso(x, SET.find(s => s.id === x.setor_id)?.prazo_min ?? CFG.prazo_resposta_min);
      return `<a class="atd-item ${x.id === ui.sel ? 'on' : ''}" data-c="${x.id}"><div class="l1"><b>${esc(nomeDe(x))}</b><span class="small muted">${x.protocolo ? `<span class="atd-prot">#${x.protocolo}</span> · ` : ''}${haQuanto(x.ultima_em)}</span></div>
        <div class="l2"><span class="badge ${x.situacao === 'encerrada' ? (MOTIVOS[x.motivo_encerramento]?.[1] || '') : BADGE[x.situacao]}">${x.situacao === 'encerrada' && x.motivo_encerramento ? esc(MOTIVOS[x.motivo_encerramento][0].toLowerCase()) : SIT_CURTA[x.situacao]}</span>${x.canal && x.canal !== 'whatsapp' ? ` <span class="badge negoc">${CANAIS[x.canal]}</span>` : ''}${SET.find(s => s.id === x.setor_id) ? ` <span class="badge">${esc(SET.find(s => s.id === x.setor_id).nome)}</span>` : ''} ${x.nao_lidas ? `<span class="chat-n">${x.nao_lidas}</span>` : ''} ${x.identificado ? '' : '<span class="muted">não identificado</span>'}
        ${at ? `<span class="neg"> · ${at} min além do prazo</span>` : ''}${x.resumo ? ' · ' + esc(x.resumo) : ''}</div></a>`; }).join('')
      : `<div class="empty">${ui.busca.trim() ? 'Nenhuma conversa encontrada na busca.' : 'Nenhuma conversa neste filtro.'}</div>`}</div><div class="card" id="at-d"></div></div>`;
  $('#at-f', c).onclick = (ev) => { const f = ev.target.closest('[data-f]')?.dataset.f; if (f) { ui.filtro = f; ui.busca = ''; conversas(c, root); } };
  $('#at-b', c).oninput = (ev) => { ui.busca = ev.target.value; clearTimeout(conversas.t); conversas.t = setTimeout(() => { conversas(c, root); const b = $('#at-b', c); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }, 300); };
  $('#at-l', c).onclick = (ev) => { const id = ev.target.closest('[data-c]')?.dataset.c; if (id) { ui.sel = id; conversas(c, root); } };
  detalhe($('#at-d', c), CONVS.find(x => x.id === ui.sel), () => carregar(true).then(() => conversas(c, root)), async (id) => {   // abrir um atendimento anterior do histórico
    if (!CONVS.some(z => z.id === id)) { try { const r = await q(sb.from('atd_conversas').select('*').eq('id', id)); if (r[0]) { EXTRA = [r[0]]; CONVS.push(r[0]); } } catch (err) { return fail(err); } }
    ui.sel = id; ui.filtro = 'todas'; ui.busca = ''; conversas(c, root);
  });
}

async function detalhe(el, x, recarregar, abrir) {
  if (!x) { el.innerHTML = '<div class="empty">Escolha uma conversa.</div>'; return; }
  let M = [], H = null;
  try { [M, H] = await Promise.all([mensagens(x.id), abrir && !x.simulada ? q(sb.rpc('atd_historico', { p_conversa: x.id })).catch(() => null) : null]); if (x.nao_lidas) { sb.rpc('atd_ler', { p_conversa: x.id }).then(() => {}); x.nao_lidas = 0; } } catch (err) { return fail(err); }
  const fav = state.cad?.favById?.[x.favorecido_id], aberta = x.situacao !== 'encerrada', jan = textoJanela(x), fechada = janelaRestante(x) <= 0;
  const setor = SET.find(s => s.id === x.setor_id);
  el.innerHTML = `<div class="toolbar" style="margin-bottom:8px"><div><h3 style="margin:0">${esc(nomeDe(x))}${x.protocolo ? ` <span class="atd-prot" title="Protocolo do atendimento">#${x.protocolo}</span>` : ''}</h3>
      <div class="small muted">${x.canal && x.canal !== 'whatsapp' ? `<span class="badge negoc">${CANAIS[x.canal]}</span> ` : ''}${esc(contatoDe(x))}${x.nome_perfil && fav ? ` · ${x.canal === 'web' ? 'no chat' : x.canal === 'suporte' ? 'usuário' : 'no WhatsApp'}: ` + esc(x.nome_perfil) : ''}${visitanteNaPagina(x) ? ' · <span class="pos">com a página aberta</span>' : ''} · <span class="badge ${BADGE[x.situacao]}">${SITUACOES[x.situacao]}</span>${setor ? ' · ' + esc(setor.nome) : ''}</div>
      <div class="small ${x.identificado ? 'muted' : 'neg'}">${x.identificado ? `Identificado: ${esc(fav?.nome || 'cadastro')} (${x.identificado_por === 'telefone' ? 'pelo telefone do cadastro' : x.identificado_por === 'simulacao' ? 'simulação' : 'pela equipe'})`
        : x.canal === 'suporte' ? 'Usuário da plataforma, identificado pelo login. Não está ligado a um cadastro de cliente ou fornecedor desta empresa.'
        : x.canal === 'web' ? 'Visitante do link: o nome e o contato foram informados por ele e não foram conferidos. O atendente automático não informa dado nenhum até a equipe confirmar quem é.'
        : 'Contato não identificado: o atendente automático não informa dado nenhum até a equipe confirmar quem é.'}</div></div>
      <span class="spacer"></span><div class="chat-reg-acoes">
        ${aberta ? `<button class="btn ghost" data-x="vincular">${x.identificado ? 'Trocar identificação' : 'Identificar contato'}</button>` : ''}
        ${aberta && x.situacao !== 'humano' ? '<button class="btn" data-x="assumir">Assumir</button>' : ''}
        ${aberta && x.situacao !== 'ia' && CFG?.ia_ativa ? '<button class="btn ghost" data-x="devolver">Devolver ao automático</button>' : ''}
        ${aberta && x.situacao !== 'aguardando' ? '<button class="btn ghost" data-x="passar">Passar para setor</button>' : ''}
        ${aberta ? '<button class="btn ghost" data-x="encerrar">Encerrar</button>' : ''}</div></div>
    ${x.resumo ? `<p class="small" style="margin:0 0 8px"><b>Resumo do atendente automático:</b> ${esc(x.resumo)}${x.motivo_transferencia ? ` <span class="muted">(${esc(x.motivo_transferencia)})</span>` : ''}</p>` : ''}
    ${H ? `<details class="atd-hist" id="at-h" ${ui.hist && H.total ? 'open' : ''}><summary>${esc(resumoHistorico(H))}</summary>
      ${H.itens.length ? `<div class="table-wrap"><table><thead><tr><th>Protocolo</th><th>Aberto em</th><th>Como terminou</th><th>Quem atendeu</th><th class="num">Mensagens</th><th>Resumo</th></tr></thead><tbody>
      ${H.itens.map(h => `<tr class="clickable" data-h="${h.id}" title="Abrir este atendimento"><td><b>${h.protocolo ? '#' + h.protocolo : ''}</b>${h.canal && h.canal !== 'whatsapp' ? ` <span class="muted small">${CANAIS[h.canal]}</span>` : ''}</td><td>${hora(h.criado_em)}</td><td><span class="badge ${h.situacao === 'encerrada' ? (MOTIVOS[h.motivo]?.[1] || '') : BADGE[h.situacao]}">${esc(h.motivo === 'inatividade' ? 'Inatividade' : desfecho(h))}</span></td>
        <td>${esc(h.atendente || (h.situacao === 'encerrada' ? 'automático' : '—'))}${h.setor ? ` <span class="muted small">· ${esc(h.setor)}</span>` : ''}</td><td class="num">${h.mensagens}</td><td class="wrap small">${esc(h.obs || h.resumo || '')}</td></tr>`).join('')}</tbody></table></div>
      ${H.total > H.itens.length ? `<p class="small muted" style="margin:6px 0 0">Mostrando os ${H.itens.length} mais recentes de ${H.total}.</p>` : ''}` : ''}</details>` : ''}
    <div class="atd-fio" id="at-fio">${fio(M)}</div>
    ${aberta ? `${jan ? `<p class="small ${fechada ? 'neg' : 'muted'}" style="margin:8px 0 0">${jan}</p>` : ''}
      <div class="atd-env"><textarea id="at-txt" maxlength="4096" placeholder="${fechada ? 'Fora da janela de 24 horas' : x.situacao === 'humano' ? 'Escreva a resposta' : 'Escreva para assumir e responder'}" ${fechada ? 'disabled' : ''}></textarea>
      <button class="btn" id="at-env" ${fechada ? 'disabled' : ''}>Enviar</button></div>` : `<p class="small muted" style="margin:8px 0 0">Conversa encerrada em ${hora(x.encerrada_em || x.ultima_em)}${x.motivo_encerramento ? ' · ' + esc(MOTIVOS[x.motivo_encerramento]?.[0] || '') : ''}${x.encerramento_obs ? ': ' + esc(x.encerramento_obs) : ''}.</p>`}`;
  const dh = $('#at-h', el); if (dh) { dh.ontoggle = () => { ui.hist = dh.open; }; $$('[data-h]', dh).forEach(tr => { tr.onclick = () => abrir(tr.dataset.h); }); }
  const f = $('#at-fio', el); f.scrollTop = f.scrollHeight;
  const agir = (fn) => async () => { try { await fn(); await recarregar(); } catch (err) { fail(err); } };
  const b = (k) => $(`[data-x="${k}"]`, el);
  b('assumir') && (b('assumir').onclick = agir(() => q(sb.rpc('atd_assumir', { p_conversa: x.id }))));
  b('devolver') && (b('devolver').onclick = agir(() => q(sb.rpc('atd_devolver_ia', { p_conversa: x.id }))));
  b('encerrar') && (b('encerrar').onclick = () => encerrar(x, recarregar));
  b('passar') && (b('passar').onclick = () => passar(x, recarregar));
  b('vincular') && (b('vincular').onclick = () => vincular(x, recarregar));
  const enviar = async () => {
    const t = $('#at-txt', el).value.trim(); if (!t) return;
    $('#at-env', el).disabled = true;
    try {
      await q(sb.rpc('atd_enviar', { p_conversa: x.id, p_texto: t }));
      if (!x.simulada && (x.canal || 'whatsapp') === 'whatsapp') { const { data, error } = await sb.functions.invoke('atendimento', { body: { acao: 'enviar', conversa: x.id } }); if (error || data?.erro) toast('Mensagem gravada, mas não saiu: ' + (data?.erro || error.message), true); }
      await recarregar();
    } catch (err) { fail(err); $('#at-env', el).disabled = false; }
  };
  $('#at-env', el) && ($('#at-env', el).onclick = enviar);
  $('#at-txt', el) && ($('#at-txt', el).onkeydown = (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) enviar(); });
}

// encerrar: o motivo fica gravado (resolvido, sem retorno, engano, outro) e entra nos números do período
function encerrar(x, recarregar) {
  const m = modal({ title: `Encerrar o atendimento${x.protocolo ? ' #' + x.protocolo : ''}`, narrow: true, body: `<p class="small muted" style="margin-top:0">A próxima mensagem do contato abre um atendimento novo, com outro protocolo.</p>
      <div class="grid-form"><label class="c4">Como terminou<select id="en-m">${MOTIVOS_EQUIPE.map(k => `<option value="${k}">${MOTIVOS[k][0]}</option>`).join('')}</select></label>
      <label class="c4">Observação <span class="muted small" id="en-ob">(opcional)</span><input id="en-o" maxlength="300" placeholder="Ex.: enviada a segunda via do boleto"></label></div>`,
    foot: '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="en-ok">Encerrar</button>' });
  $('#en-m', m.el).onchange = (ev) => { $('#en-ob', m.el).textContent = ev.target.value === 'outro' ? '(obrigatória)' : '(opcional)'; };
  $('#en-ok', m.el).onclick = async () => {
    const mot = $('#en-m', m.el).value, obs = $('#en-o', m.el).value.trim();
    if (mot === 'outro' && !obs) return toast('Descreva o motivo do encerramento', true);
    try { await q(sb.rpc('atd_encerrar', { p_conversa: x.id, p_motivo: mot, p_obs: obs || null })); m.close(); await recarregar(); } catch (err) { fail(err); }
  };
}
function passar(x, recarregar) {
  const m = modal({ title: 'Passar para um setor', narrow: true, body: `<div class="grid-form">
      <label class="c4">Setor<select id="ps-s"><option value="">Equipe (sem setor)</option>${SET.filter(s => s.ativo).map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('')}</select></label>
      <label class="c4">Resumo para quem vai atender<textarea id="ps-r" rows="3" maxlength="1000">${esc(x.resumo || '')}</textarea></label></div>`,
    foot: '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="ps-ok">Passar</button>' });
  $('#ps-ok', m.el).onclick = async () => { try { await q(sb.rpc('atd_passar', { p_conversa: x.id, p_setor: $('#ps-s', m.el).value || null, p_resumo: $('#ps-r', m.el).value })); m.close(); await recarregar(); } catch (err) { fail(err); } };
}
function vincular(x, recarregar) {
  const favs = (state.cad?.favorecidos || []).filter(f => f.ativo !== false);
  const m = modal({ title: 'Identificar o contato', narrow: true, body: `<p class="small muted" style="margin-top:0">Confirme quem é antes de vincular: depois disso o atendente automático passa a informar títulos, notas e pedidos deste cadastro para este número.</p>
      <div class="grid-form"><label class="c4">Cliente ou fornecedor<input id="vc-f" list="vc-dl" placeholder="Digite o nome" value="${esc(state.cad?.favById?.[x.favorecido_id]?.nome || '')}">
      <datalist id="vc-dl">${favs.map(f => `<option value="${esc(f.nome)}">`).join('')}</datalist></label></div>`,
    foot: `${x.identificado ? '<button class="btn ghost" id="vc-rm">Remover identificação</button>' : ''}<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="vc-ok">Vincular</button>` });
  const ir = async (id) => { try { await q(sb.rpc('atd_vincular', { p_conversa: x.id, p_favorecido: id })); m.close(); await recarregar(); } catch (err) { fail(err); } };
  $('#vc-ok', m.el).onclick = () => { const f = favs.find(z => z.nome === $('#vc-f', m.el).value.trim()); if (!f) return toast('Escolha um cadastro da lista', true); ir(f.id); };
  $('#vc-rm', m.el) && ($('#vc-rm', m.el).onclick = () => ir(null));
}

// ------------------------------------------------------------ simulação (administrador): nada sai para o WhatsApp
async function simular(c, root) {
  if (!CFG) { c.innerHTML = '<div class="card"><div class="empty">Salve os <b>Parâmetros</b> antes de simular.</div></div>'; return; }
  const S = ordenar(filtrar(CONVS, 'abertas', true)), x = S.find(z => z.id === ui.simSel) || null;
  const favs = (state.cad?.favorecidos || []).filter(f => f.ativo !== false);
  let M = []; try { if (x) M = await mensagens(x.id); } catch (err) { return fail(err); }
  c.innerHTML = `<div class="card"><h3 style="margin-top:0">Simulação do atendente automático</h3>
    <p class="small muted" style="margin-top:0">Escreva como se fosse o contato. O atendente responde com as regras e os dados reais do cadastro escolhido, mas <b>nada é enviado para fora</b> e ninguém é avisado. Serve para ajustar o tom e conferir o que ele informa.</p>
    <div class="grid-form"><label class="c2">Quem está falando<input id="sm-f" list="sm-dl" placeholder="Número desconhecido (não identificado)" value="${esc(x ? (state.cad?.favById?.[x.favorecido_id]?.nome || '') : ui.simFav)}" ${x ? 'disabled' : ''}>
      <datalist id="sm-dl">${favs.map(f => `<option value="${esc(f.nome)}">`).join('')}</datalist></label>
      <label style="align-self:end">${x ? `<span class="badge ${BADGE[x.situacao]}">${SITUACOES[x.situacao]}</span>` : ''}</label>
      <label style="align-self:end"><button class="btn ghost" id="sm-nova">Nova simulação</button></label></div>
    ${x?.resumo ? `<p class="small"><b>Resumo que a equipe receberia:</b> ${esc(x.resumo)}</p>` : ''}
    <div class="atd-fio" id="sm-fio" style="margin-top:10px">${x ? fio(M) : '<div class="atd-s">Escreva a primeira mensagem do contato.</div>'}</div>
    <div class="atd-env"><textarea id="sm-txt" maxlength="2000" placeholder="Mensagem do contato (ex.: quero a 2ª via do boleto)" ${x && x.situacao !== 'ia' ? 'disabled' : ''}></textarea><button class="btn" id="sm-env" ${x && x.situacao !== 'ia' ? 'disabled' : ''}>Enviar</button></div>
    ${x && x.situacao !== 'ia' ? '<p class="small muted" style="margin:8px 0 0">O atendente passou esta conversa para a equipe. Abra uma nova simulação para continuar testando.</p>' : ''}</div>`;
  const f = $('#sm-fio', c); f.scrollTop = f.scrollHeight;
  $('#sm-nova', c).onclick = async () => { if (x) { try { await q(sb.rpc('atd_encerrar', { p_conversa: x.id })); } catch { /* segue */ } } ui.simSel = null; ui.simFav = ''; await carregar(true); simular(c, root); };
  const enviar = async () => {
    const t = $('#sm-txt', c).value.trim(); if (!t) return;
    const nome = $('#sm-f', c).value.trim(), fav = nome ? favs.find(z => z.nome === nome) : null;
    if (!x && nome && !fav) return toast('Escolha um cadastro da lista, ou deixe em branco para testar um número desconhecido', true);
    $('#sm-env', c).disabled = true; $('#sm-env', c).textContent = 'Respondendo…';
    try {
      ui.simSel = await q(sb.rpc('atd_simular', { p_empresa: state.empresa.id, p_conversa: x?.id || null, p_texto: t, p_favorecido: x ? null : fav?.id || null })); ui.simFav = nome;
      const { data, error } = await sb.functions.invoke('atendimento', { body: { acao: 'ia', conversa: ui.simSel } });
      if (error || data?.erro) toast('O atendente não respondeu: ' + (data?.erro || error.message), true);
      await carregar(true); simular(c, root);
    } catch (err) { fail(err); $('#sm-env', c).disabled = false; $('#sm-env', c).textContent = 'Enviar'; }
  };
  $('#sm-env', c).onclick = enviar;
  $('#sm-txt', c).onkeydown = (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) enviar(); };
}

// ------------------------------------------------------------ parâmetros (administrador)
async function parametros(c, root) {
  const p = CFG || {}, e = state.empresa.id, v = (k, d) => p[k] ?? d;
  let MEMB = [], USO = null, SUP = null;
  try { [MEMB, USO, SUP] = await Promise.all([q(sb.rpc('listar_membros', { p_empresa: e })).catch(() => []), q(sb.rpc('atd_uso', { p_empresa: e, p_de: today().slice(0, 8) + '01', p_ate: today() })).catch(() => null),
    q(sb.rpc('sup_situacao', { p_empresa: e })).catch(() => null)]); } catch { /* segue sem a lista */ }
  const url = p.web_link ? enderecoChat(location.origin + location.pathname, p.web_link) : '';
  const nomeM = (id) => { const m = MEMB.find(z => z.user_id === id); return m ? String(m.email || '').split('@')[0] : 'usuário'; };
  c.innerHTML = `<div class="card"><h3 style="margin-top:0">Parâmetros do atendimento</h3>
    ${A.whatsapp ? '' : '<p class="small neg" style="margin-top:0">O WhatsApp oficial da empresa ainda não está ligado (Central de Integrações › WhatsApp). Sem ele, só a Simulação funciona.</p>'}
    <div class="atd-chk"><label class="chk"><input type="checkbox" id="pa-at" ${p.ativo ? 'checked' : ''}> Receber as conversas do WhatsApp nesta tela</label>
      <label class="chk"><input type="checkbox" id="pa-ia" ${v('ia_ativa', true) ? 'checked' : ''}> Atendente automático (IA) responde primeiro</label></div>
    <div class="grid-form" style="margin-top:10px">
      <label>Nome do atendente<input id="pa-nm" maxlength="40" value="${esc(v('nome_assistente', 'Assistente'))}"></label>
      <label class="c2">Modelo da IA<select id="pa-md">${MODELOS.map(([k, t]) => `<option value="${k}" ${v('modelo', 'claude-sonnet-5-5') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="xs" title="Respostas automáticas em 24 horas, somando todas as conversas. Passou disso, as conversas vão para a equipe.">Limite de respostas por dia<input id="pa-lm" type="number" min="0" max="100000" value="${v('limite_ia_dia', 300)}"></label>
      </div>
    <label style="display:block;margin-top:10px">Tom de voz e orientações da empresa (o atendente segue; não libera dado além dos assuntos abaixo)<textarea id="pa-in" rows="3" maxlength="4000" style="width:100%" placeholder="Ex.: trate por você; somos uma indústria de embalagens; pedidos de orçamento vão para Vendas.">${esc(p.instrucoes || '')}</textarea></label>
    <fieldset style="margin-top:10px"><legend>Horário da equipe</legend><div class="atd-chk">${DIAS.map((d, k) => `<label class="chk"><input type="checkbox" class="pa-d" value="${k}" ${v('dias', [1, 2, 3, 4, 5]).includes(k) ? 'checked' : ''}> ${d}</label>`).join('')}</div>
      <div class="grid-form" style="margin-top:6px"><label class="xs">Das<input id="pa-hi" type="time" value="${String(v('hora_inicio', '08:00')).slice(0, 5)}"></label><label class="xs">Às<input id="pa-hf" type="time" value="${String(v('hora_fim', '18:00')).slice(0, 5)}"></label>
      <label class="xs" title="O que o atendente promete ao passar para a equipe, quando o setor não tem prazo próprio">Prazo de resposta (min)<input id="pa-pz" type="number" min="1" max="2880" value="${v('prazo_resposta_min', 30)}"></label>
      <label class="xs" title="Sem mensagem por este tempo, a conversa encerra; a próxima mensagem abre outra">Encerrar parada há (horas)<input id="pa-eh" type="number" min="1" max="720" value="${v('encerrar_horas', 24)}"></label>
      <label class="xs" title="Cada atendimento recebe um número em sequência. Mude aqui para começar de um número maior; os atendimentos já numerados não mudam.">Protocolo: começar em<input id="pa-pi" type="number" min="1" max="900000000" value="${v('protocolo_inicial', 1)}"></label></div>
      <p class="small muted" style="margin:4px 0 0">Fora do horário o atendente automático continua respondendo o que pode e avisa que a equipe retorna no próximo horário.</p></fieldset>
    <fieldset style="margin-top:10px"><legend>O que o atendente automático pode informar (só ao próprio contato identificado)</legend>
      <div class="atd-chk">${ASSUNTOS.map(([k, t, d]) => `<label class="chk" title="${esc(d)}"><input type="checkbox" class="pa-a" value="${k}" ${v('assuntos', ASSUNTOS.map(a => a[0])).includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div>
      <div class="atd-chk" style="margin-top:6px"><label class="chk"><input type="checkbox" id="pa-ct" ${v('confiar_telefone', true) ? 'checked' : ''}> Identificar o contato pelo telefone do cadastro (um único cadastro com o número)</label></div>
      <p class="small muted" style="margin:4px 0 0">Desmarcado, todo contato começa não identificado e só a equipe confirma quem é. O atendente nunca altera cadastro, dá desconto ou promete prazo.</p></fieldset>
    <fieldset style="margin-top:10px"><legend>Quem atende (além do administrador)</legend><div class="atd-chk">${PAPEIS.map(([k, t]) => `<label class="chk"><input type="checkbox" class="pa-p" value="${k}" ${v('papeis_atender', ['admin', 'diretor', 'financeiro', 'compras', 'vendas']).includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div></fieldset>
    <fieldset style="margin-top:10px"><legend>Chat pelo link (site, assinatura de e-mail, QR code)</legend>
      <div class="atd-chk"><label class="chk"><input type="checkbox" id="pa-wa" ${p.web_ativo ? 'checked' : ''}> Atender também pelo link fixo da empresa, sem WhatsApp</label>
        <label class="chk"><input type="checkbox" id="pa-wc" ${v('web_exigir_contato', true) ? 'checked' : ''}> Exigir telefone ou e-mail do visitante</label></div>
      <div style="margin-top:8px">${url ? `<div class="small muted">Endereço do chat</div><div class="atd-link" id="pa-url">${esc(url)}</div>` : '<span class="small muted">O endereço aparece aqui depois de gerar o link.</span>'}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">${url ? '<button class="btn ghost" id="pa-wcp">Copiar o endereço</button><a class="btn ghost" target="_blank" rel="noopener" href="' + esc(url) + '">Abrir</a>' : ''}
          <button class="btn ghost" id="pa-wg" ${CFG ? '' : 'disabled'}>${url ? 'Gerar novo endereço' : 'Gerar o endereço'}</button></div></div>
      <div class="grid-form" style="margin-top:8px"><label class="c2">Título da página<input id="pa-wt" maxlength="80" value="${esc(p.web_titulo || '')}" placeholder="Atendimento"></label>
        <label class="xs" title="Atendimentos novos pelo link em uma hora, somando todos os visitantes. Protege contra abuso e contra o custo da IA.">Novos por hora (máx.)<input id="pa-wh" type="number" min="1" max="1000" value="${v('web_limite_hora', 30)}"></label>
        <label class="xs" title="Mensagens que o mesmo visitante pode mandar em um minuto">Mensagens por minuto<input id="pa-wm" type="number" min="1" max="60" value="${v('web_limite_msgs_min', 10)}"></label>
        <label class="xs" title="Em branco: os atendimentos do link ficam guardados. Preenchido: os encerrados há mais tempo são apagados sozinhos, toda madrugada.">Guardar por (dias)<input id="pa-wd" type="number" min="30" max="3650" value="${p.web_guardar_dias ?? ''}" placeholder="sem prazo"></label></div>
      <label style="display:block;margin-top:8px">Mensagem de boas-vindas<textarea id="pa-wb" rows="2" maxlength="500" style="width:100%" placeholder="Ex.: Olá! Conte como podemos ajudar.">${esc(p.web_boas_vindas || '')}</textarea></label>
      <label style="display:block;margin-top:8px">Aviso de privacidade (o visitante precisa aceitar antes de começar)<textarea id="pa-wp" rows="3" maxlength="1500" style="width:100%">${esc(p.web_privacidade ?? AVISO_PADRAO)}</textarea></label>
      <p class="small muted" style="margin:4px 0 0">Quem entra pelo link começa não identificado: o atendente automático conversa e passa para a equipe, mas não informa título, nota ou pedido até a equipe confirmar quem é. Revise o aviso de privacidade com o responsável pela LGPD.</p></fieldset>
    ${SUP?.admin_plataforma ? `<fieldset style="margin-top:10px"><legend>Suporte da plataforma (só o administrador da plataforma vê)</legend>
      <div class="atd-chk"><label class="chk"><input type="checkbox" id="pa-sup" ${SUP.recebe_aqui ? 'checked' : ''} ${CFG ? '' : 'disabled'}> Esta empresa recebe os atendimentos de "Ajuda › Falar com o suporte" de todos os usuários da plataforma</label></div>
      <p class="small muted" style="margin:4px 0 0">Só uma empresa recebe o suporte. Marcar aqui tira de onde estava. O atendimento chega com o nome, o perfil e a empresa de quem pediu.</p></fieldset>` : ''}
    <div style="margin-top:12px;text-align:right"><button class="btn" id="pa-ok">Salvar parâmetros</button></div></div>
    <div class="card" style="margin-top:12px"><div class="toolbar"><h3 style="margin:0">Setores</h3><span class="spacer"></span><button class="btn ghost" id="st-novo" ${CFG ? '' : 'disabled'}>Novo setor</button></div>
      <p class="small muted">O atendente escolhe o setor pelo assunto e avisa os responsáveis. Com um só responsável, ele diz o nome ao contato ("o Diego te responde em até 10 minutos").</p>
      <div class="table-wrap"><table><thead><tr><th>Setor</th><th>Quando passar para ele</th><th>Responsáveis</th><th class="num">Prazo (min)</th><th></th></tr></thead><tbody>
      ${SET.length ? SET.map(s => `<tr class="${s.ativo ? '' : 'muted'}"><td>${esc(s.nome)}${s.ativo ? '' : ' (inativo)'}</td><td class="wrap">${esc(s.quando || '')}</td><td class="wrap">${s.responsaveis.map(nomeM).map(esc).join(', ') || '<span class="muted">todos que atendem</span>'}</td>
        <td class="num">${s.prazo_min ?? `<span class="muted">${v('prazo_resposta_min', 30)}</span>`}</td><td><button class="btn ghost" data-st="${s.id}">Editar</button></td></tr>`).join('') : '<tr><td colspan="5" class="empty">Nenhum setor. Sem setores, a conversa vai para todos que atendem.</td></tr>'}</tbody></table></div></div>
    ${USO ? `<div class="card" style="margin-top:12px"><h3 style="margin-top:0">Uso neste mês</h3><p class="small" style="margin:0">${USO.conversas} conversa(s) · ${USO.resolvidas_ia} resolvida(s) só pelo atendente automático · ${USO.passadas} passada(s) para a equipe · ${USO.respostas_ia} resposta(s) automática(s) ·
      ${(+USO.tokens_entrada + +USO.tokens_saida).toLocaleString('pt-BR')} tokens de IA (${(+USO.tokens_entrada).toLocaleString('pt-BR')} de entrada e ${(+USO.tokens_saida).toLocaleString('pt-BR')} de saída).</p>
      ${USO.motivos && USO.encerradas ? `<p class="small" style="margin:6px 0 0"><b>Como terminaram ${USO.encerradas} atendimento(s):</b> ${[...Object.keys(MOTIVOS), 'sem_motivo'].filter(k => +USO.motivos[k]).map(k => `${USO.motivos[k]} ${esc((MOTIVOS[k]?.[0] || 'sem motivo registrado').toLowerCase())}`).join(' · ')}${taxaResolucao(USO) === null ? '' : ` · <b>${taxaResolucao(USO)}% resolvidos</b>`}.</p>` : ''}</div>` : ''}`;
  $('#pa-ok', c).onclick = async () => {
    const row = { ativo: $('#pa-at', c).checked, ia_ativa: $('#pa-ia', c).checked, nome_assistente: $('#pa-nm', c).value.trim(), modelo: $('#pa-md', c).value, instrucoes: $('#pa-in', c).value,
      dias: $$('.pa-d:checked', c).map(z => +z.value), hora_inicio: $('#pa-hi', c).value, hora_fim: $('#pa-hf', c).value, prazo_resposta_min: +$('#pa-pz', c).value, encerrar_horas: +$('#pa-eh', c).value,
      protocolo_inicial: +$('#pa-pi', c).value || 1,
      web_ativo: $('#pa-wa', c).checked, web_exigir_contato: $('#pa-wc', c).checked, web_titulo: $('#pa-wt', c).value, web_boas_vindas: $('#pa-wb', c).value, web_privacidade: $('#pa-wp', c).value,
      web_limite_hora: +$('#pa-wh', c).value, web_limite_msgs_min: +$('#pa-wm', c).value, web_guardar_dias: $('#pa-wd', c).value.trim(), limite_ia_dia: +$('#pa-lm', c).value, confiar_telefone: $('#pa-ct', c).checked, assuntos: $$('.pa-a:checked', c).map(z => z.value), papeis_atender: $$('.pa-p:checked', c).map(z => z.value) };
    if (row.nome_assistente.length < 2) return toast('Dê um nome ao atendente', true);
    if (!row.dias.length) return toast('Escolha os dias de atendimento', true);
    if (!(row.protocolo_inicial >= 1 && row.protocolo_inicial <= 900000000)) return toast('Número inicial do protocolo inválido', true);
    if (!(row.hora_fim > row.hora_inicio)) return toast('O horário final tem de ser depois do inicial', true);
    if (row.web_ativo && !p.web_link) return toast('Gere o endereço do chat antes de ligar o atendimento pelo link', true);
    if (row.web_ativo && !row.web_privacidade.trim()) return toast('Escreva o aviso de privacidade do chat pelo link', true);
    if (!(row.web_limite_hora >= 1 && row.web_limite_hora <= 1000) || !(row.web_limite_msgs_min >= 1 && row.web_limite_msgs_min <= 60)) return toast('Confira os limites do chat pelo link', true);
    if (row.web_guardar_dias && !(+row.web_guardar_dias >= 30 && +row.web_guardar_dias <= 3650)) return toast('Prazo de guarda: de 30 a 3.650 dias, ou em branco', true);
    try {
      await q(sb.rpc('atd_config_salvar', { p_empresa: e, p: row }));
      const sp = $('#pa-sup', c); if (sp && sp.checked !== !!SUP?.recebe_aqui) await q(sb.rpc('sup_definir', { p_empresa: e, p_ligar: sp.checked }));
      toast('Parâmetros salvos'); render(root);
    } catch (err) { fail(err); }
  };
  $('#pa-wg', c).onclick = async () => {
    if (url && !confirm('Gerar um novo endereço? O endereço atual deixa de funcionar na hora: quem estiver com ele no site, no e-mail ou em QR code precisa receber o novo.')) return;
    try { await q(sb.rpc('atd_web_link_gerar', { p_empresa: e })); toast('Endereço gerado'); render(root); } catch (err) { fail(err); }
  };
  $('#pa-wcp', c) && ($('#pa-wcp', c).onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Endereço copiado'); } catch { toast('Selecione o endereço e copie', true); } });
  $('#st-novo', c).onclick = () => setor(null, MEMB, root);
  $$('[data-st]', c).forEach(b => { b.onclick = () => setor(SET.find(s => s.id === b.dataset.st), MEMB, root); });
}
function setor(s, MEMB, root) {
  const m = modal({ title: s ? 'Setor' : 'Novo setor', body: `<div class="grid-form">
      <label class="c2">Nome *<input id="se-n" maxlength="60" value="${esc(s?.nome || '')}" placeholder="Ex.: Financeiro"></label>
      <label class="xs">Prazo (min)<input id="se-p" type="number" min="1" max="2880" value="${s?.prazo_min ?? ''}" placeholder="padrão"></label>
      <label class="xs">Ordem<input id="se-o" type="number" value="${s?.ordem ?? 0}"></label>
      <label class="c4">Quando o atendente deve passar para este setor<textarea id="se-q" rows="2" maxlength="400" placeholder="Ex.: boleto vencido, negociação de prazo, comprovante de pagamento">${esc(s?.quando || '')}</textarea></label></div>
    <fieldset style="margin-top:8px"><legend>Responsáveis (recebem o aviso)</legend><div class="atd-chk">${MEMB.length ? MEMB.map(u => `<label class="chk"><input type="checkbox" class="se-r" value="${u.user_id}" ${s?.responsaveis?.includes(u.user_id) ? 'checked' : ''}> ${esc(String(u.email || '').split('@')[0])} <span class="muted small">${esc(u.papel)}</span></label>`).join('') : '<span class="muted small">Lista de usuários indisponível.</span>'}</div></fieldset>
    <div class="atd-chk" style="margin-top:8px"><label class="chk"><input type="checkbox" id="se-a" ${s?.ativo === false ? '' : 'checked'}> Ativo</label></div>`,
    foot: '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="se-ok">Salvar</button>' });
  $('#se-ok', m.el).onclick = async () => {
    const p = { nome: $('#se-n', m.el).value.trim(), quando: $('#se-q', m.el).value, prazo_min: $('#se-p', m.el).value || null, ordem: +$('#se-o', m.el).value || 0, ativo: $('#se-a', m.el).checked, responsaveis: $$('.se-r:checked', m.el).map(z => z.value) };
    if (p.nome.length < 2) return toast('Informe o nome do setor', true);
    try { await q(sb.rpc('atd_setor_salvar', { p_empresa: state.empresa.id, p_id: s?.id || null, p })); m.close(); render(root); } catch (err) { fail(err); }
  };
}
