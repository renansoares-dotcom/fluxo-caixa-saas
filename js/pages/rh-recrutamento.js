// RH › Recrutamento (RHT009) — SQL 214, 09/12/2026. Etapa 1.
// Renan: "Vamos desenvolver uma área para recrutamento de funcionários". Decisões dele: módulo vendável (IPLAMM de teste); o candidato
// chega por um link; preencher a ficha é o principal e o currículo é opcional; IA na triagem; RH primeiro, gestor do setor depois;
// o candidato só recebe avisos (e-mail e WhatsApp). Dores: hoje, filtrar o melhor perfil; a que vem, encontrar o colaborador.
// Aqui a equipe cadastra as vagas (requisitos com peso e perguntas), divulga pelos links, acompanha o funil, lê a ficha padronizada,
// vê a aderência medida pela IA e decide. A IA ordena, não reprova: quem muda a etapa é sempre uma pessoa.
import { sb, state, q } from '../lib/data.js';
import { $, $$, esc, toast, fail, modal, dateBR, money } from '../lib/ui.js';
import { MODELOS } from '../lib/atendimento.js';
import { qrSvg } from '../lib/crachas.js';
import * as R from '../lib/recrutamento.js';

export const title = 'Recrutamento';
const ui = { aba: 'vagas', vaga: null, busca: '' };
let CFG = null, VAGAS = [], MEMB = [];
const rpc = (f, a) => q(sb.rpc(f, a));
const selo = (par) => `<span class="badge ${par[1] || ''}">${esc(par[0])}</span>`;
const hora = (s) => (s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
const base = () => location.origin + location.pathname;
const ABAS = [['vagas', 'Vagas'], ['candidatos', 'Candidatos'], ['entrevistas', 'Entrevistas'], ['banco', 'Banco de talentos'], ['indicacoes', 'Indicações'], ['parametros', 'Parâmetros']];

export async function render(root) {
  const p = new URLSearchParams(location.hash.split('?')[1] || '');
  if (p.get('aba') && ABAS.some(a => a[0] === p.get('aba'))) ui.aba = p.get('aba');
  root.innerHTML = '<div class="loading">Carregando…</div>';
  try { [CFG, VAGAS] = await Promise.all([rpc('recr_configurar', { p_empresa: state.empresa.id }), rpc('recr_vagas_lista', { p_empresa: state.empresa.id })]); }
  catch (e) { console.error(e); root.innerHTML = `<div class="card"><div class="empty">${/recr_/.test(e.message || '') && !/Sem acesso/.test(e.message || '') ? 'Esta tela precisa do SQL 214.' : 'Não foi possível abrir o recrutamento. ' + esc(e.message || '')}</div></div>`; return; }
  if (p.get('vaga') && VAGAS.some(v => v.id === p.get('vaga'))) ui.vaga = p.get('vaga');
  if (!VAGAS.some(v => v.id === ui.vaga)) ui.vaga = (VAGAS.find(v => v.situacao === 'aberta') || VAGAS[0])?.id || null;
  pintar(root);
}

function pintar(root) {
  const abas = ABAS.filter(([k]) => k !== 'parametros' || CFG.admin), ab = VAGAS.filter(v => v.situacao === 'aberta');
  if (!abas.some(a => a[0] === ui.aba)) ui.aba = 'vagas';
  const soma = (k) => ab.reduce((s, v) => s + (+v[k] || 0), 0);
  const kpi = (r, v, s) => `<div class="kpi"><div class="k-label">${r}</div><div class="k-value">${v}</div><div class="k-sub">${s}</div></div>`;
  root.innerHTML = `<style>
    .rc-g{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px 10px}.rc-g label{display:flex;flex-direction:column;gap:4px;font-size:13px}.rc-g .c2{grid-column:span 2}.rc-g .c3{grid-column:span 3}.rc-g .c4{grid-column:span 4}.rc-g .c6{grid-column:span 6}
    @media(max-width:760px){.rc-g label{grid-column:span 6!important}}
    .rc-lin{display:grid;gap:6px;align-items:center;margin-top:6px}.rc-req{grid-template-columns:1fr 130px 80px 34px}.rc-per{grid-template-columns:1fr 130px 1fr 110px 34px}
    @media(max-width:760px){.rc-req,.rc-per{grid-template-columns:1fr 1fr}}
    .rc-et{margin-top:12px}.rc-et h3{margin:0 0 6px;font-size:14px}.rc-c{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:9px 12px;border-bottom:1px solid var(--border);cursor:pointer;flex-wrap:wrap}.rc-c:hover{background:var(--primary-soft)}
    .rc-cod{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:8px 10px;white-space:pre-wrap;word-break:break-all;user-select:all}
    .rc-sec{margin:14px 0 6px;font-size:14px}.rc-fx{display:flex;gap:16px;flex-wrap:wrap;font-size:13px}.rc-fx b{display:block;font-size:14px}.rc-chk{display:flex;gap:14px;flex-wrap:wrap}.rc-chk label{flex-direction:row!important;align-items:center;gap:6px}
    .rc-qr svg{width:150px;height:150px}
  </style>
  <div class="mm-topo"><div><h2 style="margin:0">Recrutamento e seleção</h2><div class="muted small">Vagas, candidatos com ficha padronizada e triagem apoiada por IA. A IA mede a aderência aos requisitos; quem decide é a equipe.</div></div>
    <div>${selo(CFG.ativo ? ['Página de vagas ligada', 'pago'] : ['Página de vagas desligada', 'negoc'])}</div></div>
  <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${kpi('Vagas abertas', ab.length, `${VAGAS.filter(v => v.situacao === 'rascunho').length} em rascunho`)}
    ${kpi('Novos inscritos', soma('novos'), 'aguardando a triagem')}${kpi('Em andamento', soma('em_andamento'), 'nas etapas do processo')}${kpi('Contratados', VAGAS.reduce((s, v) => s + (+v.contratados || 0), 0), 'em todas as vagas')}</div>
  <div class="card toolbar" style="margin-top:12px"><div class="chips" id="rc-abas">${abas.map(([a, t]) => `<span class="chip ${ui.aba === a ? 'on' : ''}" data-a="${a}">${t}</span>`).join('')}</div></div>
  <div id="rc-corpo" style="margin-top:12px"></div>`;
  $('#rc-abas', root).onclick = (ev) => { const a = ev.target.closest('[data-a]')?.dataset.a; if (a && a !== ui.aba) { ui.aba = a; pintar(root); } };
  ({ vagas: tabVagas, candidatos: tabCandidatos, entrevistas: tabEntrevistas, banco: tabBanco, indicacoes: tabIndicacoes, parametros: tabParametros })[ui.aba]($('#rc-corpo', root), root);
}
const recarregar = (root) => render(root);

// ------------------------------------------------------------ vagas
function tabVagas(c, root) {
  c.innerHTML = `<div class="card"><div class="toolbar"><h3 style="margin:0">Vagas</h3><span class="spacer"></span>${CFG.edita ? '<button class="btn" id="rc-nova">+ Vaga</button>' : ''}</div>
    <div class="table-wrap" style="margin-top:8px"><table><thead><tr><th>Nº</th><th>Vaga</th><th>Setor</th><th>Situação</th><th class="num">Novos</th><th class="num">Em andamento</th><th class="num">Contratados</th><th>Prazo</th><th></th></tr></thead><tbody>
    ${VAGAS.map(v => `<tr><td>${v.numero}</td><td><b>${esc(v.titulo)}</b>${v.quantidade > 1 ? ` <span class="muted small">${v.quantidade} vagas</span>` : ''}${v.gestor_nome ? `<div class="small muted">Gestor: ${esc(v.gestor_nome)}</div>` : ''}</td><td>${esc(v.setor || '—')}</td>
      <td>${selo(R.SITUACOES_VAGA[v.situacao])}</td><td class="num">${v.novos}</td><td class="num">${v.em_andamento}</td><td class="num">${v.contratados}</td><td>${v.prazo ? dateBR(v.prazo) : '—'}</td>
      <td style="white-space:nowrap"><button class="btn ghost" data-cand="${v.id}">Candidatos (${v.candidatos})</button>${CFG.edita ? ` <button class="btn ghost" data-ed="${v.id}">Editar</button> <button class="btn ghost" data-div="${v.id}" ${v.situacao === 'aberta' ? '' : 'disabled title="Abra a vaga para divulgar"'}>Divulgar</button> <button class="btn ghost" data-sit="${v.id}">Situação</button>` : ''}</td></tr>`).join('')
      || `<tr><td colspan="9" class="empty">Nenhuma vaga cadastrada.${CFG.edita ? ' Clique em <b>+ Vaga</b> para começar.' : ''}</td></tr>`}</tbody></table></div></div>`;
  $('#rc-nova', c) && ($('#rc-nova', c).onclick = () => editarVaga(root, null));
  $$('[data-cand]', c).forEach(b => { b.onclick = () => { ui.vaga = b.dataset.cand; ui.aba = 'candidatos'; pintar(root); }; });
  $$('[data-ed]', c).forEach(b => { b.onclick = () => editarVaga(root, VAGAS.find(v => v.id === b.dataset.ed)); });
  $$('[data-div]', c).forEach(b => { b.onclick = () => divulgar(VAGAS.find(v => v.id === b.dataset.div)); });
  $$('[data-sit]', c).forEach(b => { b.onclick = () => situacaoVaga(root, VAGAS.find(v => v.id === b.dataset.sit)); });
}

async function editarVaga(root, v) {
  if (!MEMB.length) { try { MEMB = await rpc('listar_membros', { p_empresa: state.empresa.id }); } catch { MEMB = []; } }
  const reqLin = (r = {}) => `<div class="rc-lin rc-req" data-req="${esc(r.id || '')}"><input data-k="texto" maxlength="200" placeholder="Ex.: experiência com extrusão de plásticos" value="${esc(r.texto || '')}">
      <select data-k="tipo"><option value="obrigatorio" ${r.tipo !== 'desejavel' ? 'selected' : ''}>Obrigatório</option><option value="desejavel" ${r.tipo === 'desejavel' ? 'selected' : ''}>Desejável</option></select>
      <select data-k="peso" title="Quanto este requisito pesa na aderência">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${(r.peso || 3) === n ? 'selected' : ''}>Peso ${n}</option>`).join('')}</select><button class="btn ghost" data-x type="button" title="Remover">×</button></div>`;
  const perLin = (p = {}) => `<div class="rc-lin rc-per" data-per="${esc(p.id || '')}"><input data-k="texto" maxlength="200" placeholder="Ex.: tem disponibilidade para revezamento de turno?" value="${esc(p.texto || '')}">
      <select data-k="tipo"><option value="sim_nao" ${p.tipo === 'sim_nao' ? 'selected' : ''}>Sim ou não</option><option value="opcao" ${p.tipo === 'opcao' ? 'selected' : ''}>Opções</option><option value="texto" ${!p.tipo || p.tipo === 'texto' ? 'selected' : ''}>Texto livre</option></select>
      <input data-k="opcoes" maxlength="400" placeholder="Opções, separadas por ponto e vírgula" value="${esc((p.opcoes || []).join('; '))}">
      <input data-k="esperada" maxlength="80" placeholder="Resposta esperada" title="Preenchida, a pergunta vira eliminatória: quem responder diferente aparece sinalizado para a equipe. O candidato não vê." value="${esc(p.eliminatoria ? p.esperada || '' : '')}"><button class="btn ghost" data-x type="button" title="Remover">×</button></div>`;
  const rotLin = (r = {}) => `<div class="rc-lin" style="grid-template-columns:1fr 34px" data-rot="${esc(r.id || '')}"><input data-k="texto" maxlength="120" placeholder="Ex.: conhecimento técnico para a função" value="${esc(r.texto || '')}"><button class="btn ghost" data-x type="button" title="Remover">×</button></div>`;
  modal({ title: v ? `Vaga nº ${v.numero}` : 'Nova vaga', wide: true,
    body: `<div class="rc-g"><label class="c4">Título da vaga *<input id="v-titulo" maxlength="100" value="${esc(v?.titulo || '')}" placeholder="Ex.: Operador de extrusora"></label>
        <label class="c2">Quantidade<input id="v-quantidade" type="number" min="1" max="500" value="${v?.quantidade || 1}"></label>
        <label class="c2">Setor<input id="v-setor" maxlength="60" value="${esc(v?.setor || '')}"></label><label class="c2">Local de trabalho<input id="v-local" maxlength="80" value="${esc(v?.local || '')}"></label>
        <label class="c2">Contrato<select id="v-contrato">${R.CONTRATOS.map(([k, t]) => `<option value="${k}" ${(v?.contrato || 'clt') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="c2">Turno<input id="v-turno" maxlength="60" value="${esc(v?.turno || '')}" placeholder="Ex.: revezamento 6x2"></label>
        <label class="c2" title="Texto mostrado ao candidato. Em branco, a remuneração não aparece na página.">Remuneração (texto ao candidato)<input id="v-salario" maxlength="80" value="${esc(v?.salario || '')}" placeholder="Ex.: a combinar"></label>
        <label class="c2">Inscrições até<input id="v-prazo" type="date" value="${v?.prazo || ''}"></label>
        <label class="c6">Sobre a vaga<textarea id="v-descricao" rows="2" maxlength="3000">${esc(v?.descricao || '')}</textarea></label>
        <label class="c3">Atividades<textarea id="v-atividades" rows="3" maxlength="3000">${esc(v?.atividades || '')}</textarea></label>
        <label class="c3">Benefícios<textarea id="v-beneficios" rows="3" maxlength="1500">${esc(v?.beneficios || '')}</textarea></label>
        <label class="c3" title="Quem vai avaliar os finalistas na segunda etapa">Gestor do setor<select id="v-gestor"><option value="">—</option>${MEMB.map(m => `<option value="${m.user_id}" ${v?.gestor === m.user_id ? 'selected' : ''}>${esc(m.nome || String(m.email || '').split('@')[0])}</option>`).join('')}</select></label></div>
      <h3 class="rc-sec">Requisitos</h3><p class="small muted" style="margin:0">É por eles que os candidatos são comparados. Escreva um por linha, de forma que dê para conferir na ficha. Não use idade, sexo, estado civil, aparência ou local de moradia como requisito.</p>
      <div id="v-reqs">${(v?.requisitos?.length ? v.requisitos : [{}, {}]).map(reqLin).join('')}</div><div style="margin-top:6px"><button class="btn ghost" id="v-mreq" type="button">+ Requisito</button></div>
      <h3 class="rc-sec">Perguntas ao candidato</h3><p class="small muted" style="margin:0">Aparecem na ficha desta vaga. Com a resposta esperada preenchida, quem responder diferente fica sinalizado para a equipe (não é reprovado sozinho).</p>
      <div id="v-pers">${(v?.perguntas || []).map(perLin).join('')}</div><div style="margin-top:6px"><button class="btn ghost" id="v-mper" type="button">+ Pergunta</button></div>
      <h3 class="rc-sec">Roteiro de avaliação do gestor</h3><p class="small muted" style="margin:0">Os critérios que o gestor do setor pontua de 1 a 5 ao avaliar os finalistas. Sem critérios, ele dá uma nota geral.</p>
      <div id="v-rots">${(v ? v.roteiro || [] : R.ROTEIRO_PADRAO.map(texto => ({ texto }))).map(rotLin).join('')}</div><div style="margin-top:6px"><button class="btn ghost" id="v-mrot" type="button">+ Critério</button></div>`,
    foot: '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="v-ok">Salvar</button>',
    onMount: (m, fechar) => {
      m.addEventListener('click', (ev) => { if (ev.target.closest('[data-x]')) ev.target.closest('.rc-lin').remove(); });
      $('#v-mreq', m).onclick = () => { if ($$('[data-req]', m).length >= 20) return toast('Até 20 requisitos.', true); $('#v-reqs', m).insertAdjacentHTML('beforeend', reqLin()); };
      $('#v-mper', m).onclick = () => { if ($$('[data-per]', m).length >= 15) return toast('Até 15 perguntas.', true); $('#v-pers', m).insertAdjacentHTML('beforeend', perLin()); };
      $('#v-mrot', m).onclick = () => { if ($$('[data-rot]', m).length >= 10) return toast('Até 10 critérios.', true); $('#v-rots', m).insertAdjacentHTML('beforeend', rotLin()); };
      $('#v-ok', m).onclick = async () => {
        const g = (id) => $('#v-' + id, m).value.trim(), lin = (el) => Object.fromEntries($$('[data-k]', el).map(i => [i.dataset.k, i.value.trim()]));
        const p = { titulo: g('titulo'), quantidade: +g('quantidade'), setor: g('setor'), local: g('local'), contrato: g('contrato'), turno: g('turno'), salario: g('salario'), prazo: g('prazo'), descricao: g('descricao'),
          atividades: g('atividades'), beneficios: g('beneficios'), gestor: g('gestor'),
          requisitos: $$('[data-req]', m).map((el, i) => ({ id: el.dataset.req || 'r' + Date.now().toString(36) + i, ...lin(el) })).filter(r => r.texto).map(r => ({ ...r, peso: +r.peso })),
          perguntas: $$('[data-per]', m).map((el, i) => { const l = lin(el); return { id: el.dataset.per || 'p' + Date.now().toString(36) + i, texto: l.texto, tipo: l.tipo, opcoes: l.tipo === 'opcao' ? l.opcoes.split(';').map(o => o.trim()).filter(Boolean) : [],
            eliminatoria: !!l.esperada && l.tipo !== 'texto', esperada: l.tipo === 'sim_nao' ? (/^s/i.test(l.esperada) ? 'sim' : /^n/i.test(l.esperada) ? 'nao' : '') : l.esperada }; }).filter(x => x.texto) };
        const erro = R.validarVaga(p); if (erro) return toast(erro, true);
        const roteiro = $$('[data-rot]', m).map((el, i) => ({ id: el.dataset.rot || 'c' + Date.now().toString(36) + i, texto: $('[data-k]', el).value.trim() })).filter(r => r.texto);
        try { const id = await rpc('recr_vaga_salvar', { p_empresa: state.empresa.id, p_id: v?.id || null, p }); await rpc('recr_vaga_roteiro', { p_vaga: id || v.id, p_roteiro: roteiro }); fechar(); toast('Vaga salva.'); await recarregar(root); } catch (e) { fail(e); }
      };
    } });
}

function situacaoVaga(root, v) {
  modal({ title: `Situação da vaga nº ${v.numero}`, narrow: true,
    body: `<p class="small muted" style="margin-top:0">${esc(v.titulo)} · hoje: ${R.SITUACOES_VAGA[v.situacao][0].toLowerCase()}</p>
      <div class="rc-g"><label class="c6">Nova situação<select id="s-sit">${[['aberta', 'Aberta: aparece na página e recebe inscrições'], ['pausada', 'Pausada: sai da página, mantém os candidatos'], ['encerrada', 'Encerrada: processo concluído'], ['rascunho', 'Rascunho']].filter(([k]) => k !== v.situacao).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
      <label class="c6">Motivo do encerramento (opcional)<input id="s-mot" maxlength="300" placeholder="Ex.: vagas preenchidas"></label></div>`,
    foot: '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="s-ok">Confirmar</button>',
    onMount: (m, fechar) => { $('#s-ok', m).onclick = async () => {
      const s = $('#s-sit', m).value;
      if (s === 'aberta' && !CFG.ativo) toast('A vaga fica aberta, mas a página de vagas está desligada nos Parâmetros.', true);
      try { await rpc('recr_vaga_situacao', { p_vaga: v.id, p_situacao: s, p_motivo: $('#s-mot', m).value }); fechar(); await recarregar(root); } catch (e) { fail(e); }
    }; } });
}

async function divulgar(v) {
  if (!CFG.link) return toast('Gere o endereço da página de vagas nos Parâmetros antes de divulgar.', true);
  const url = (o) => R.enderecoVagas(base(), CFG.link, { vaga: v.numero, origem: o });
  let qr = ''; try { qr = await qrSvg(url('cartaz')); } catch { /* sem o desenho, fica o endereço */ }
  modal({ title: `Divulgar a vaga nº ${v.numero}`, wide: true,
    body: `${CFG.ativo ? '' : '<p class="small neg" style="margin-top:0">A página de vagas está desligada nos Parâmetros: os links abaixo só funcionam depois de ligar.</p>'}
      <p class="small muted" style="margin-top:0">Use o link do canal em que você vai publicar. A plataforma registra de onde veio cada candidato.</p>
      <div class="table-wrap"><table><thead><tr><th>Canal</th><th>Link</th><th></th></tr></thead><tbody>${R.CANAIS.map(([k, t]) => `<tr><td>${t}</td><td><span class="rc-cod" style="display:block">${esc(url(k))}</span></td><td><button class="btn ghost" data-cp="${k}">Copiar</button></td></tr>`).join('')}</tbody></table></div>
      <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:12px"><div style="flex:1;min-width:280px"><h3 class="rc-sec" style="margin-top:0">Texto do anúncio</h3><div class="rc-cod" id="d-an">${esc(R.anuncio(v, state.empresa.nome || '', url('link')))}</div>
        <div style="margin-top:6px"><button class="btn ghost" id="d-cpa">Copiar o texto</button></div></div>
        ${qr ? `<div class="rc-qr"><h3 class="rc-sec" style="margin-top:0">QR code para cartaz</h3>${qr}<div class="small muted">Abre a vaga com a origem "cartaz".</div></div>` : ''}</div>`,
    foot: '<button class="btn" data-close>Fechar</button>',
    onMount: (m) => {
      const copiar = async (t) => { try { await navigator.clipboard.writeText(t); toast('Copiado.'); } catch { toast('Selecione o texto e copie.', true); } };
      $$('[data-cp]', m).forEach(b => { b.onclick = () => copiar(url(b.dataset.cp)); });
      $('#d-cpa', m).onclick = () => copiar($('#d-an', m).textContent);
    } });
}

// ------------------------------------------------------------ candidatos de uma vaga
async function tabCandidatos(c, root) {
  if (!VAGAS.length) { c.innerHTML = '<div class="card"><div class="empty">Cadastre uma vaga para receber candidatos.</div></div>'; return; }
  const v = VAGAS.find(x => x.id === ui.vaga);
  c.innerHTML = `<div class="card toolbar"><label class="small">Vaga <select id="rc-vaga">${VAGAS.map(x => `<option value="${x.id}" ${x.id === ui.vaga ? 'selected' : ''}>nº ${x.numero} · ${esc(x.titulo)} (${R.SITUACOES_VAGA[x.situacao][0].toLowerCase()})</option>`).join('')}</select></label>
      <span class="spacer"></span>${CFG.edita ? '<button class="btn ghost" id="rc-sug" title="Quem já se inscreveu antes e tem a ver com esta vaga">Sugestões do banco</button> <button class="btn" id="rc-manual">+ Candidato</button>' : ''}</div><div id="rc-fun" style="margin-top:12px"><div class="loading">Carregando…</div></div>`;
  $('#rc-vaga', c).onchange = (ev) => { ui.vaga = ev.target.value; tabCandidatos(c, root); };
  $('#rc-manual', c) && ($('#rc-manual', c).onclick = () => candidatoManual(root, v));
  let L, X = {}; try { [L, X] = await Promise.all([rpc('recr_candidaturas_lista', { p_vaga: v.id }), rpc('recr_vaga_extras', { p_vaga: v.id }).catch(() => ({}))]); } catch (e) { return fail(e); }
  X = X || {};
  const F = R.funil(CFG.etapas, L), og = R.porOrigem(L, CFG.etapas), f = $('#rc-fun', c); if (!f) return;
  f.innerHTML = `${L.length ? `<div class="card"><div class="rc-fx">${og.map(o => `<div><span class="muted small">${esc(o.rotulo)}</span><b>${o.candidatos}${o.contratados ? ` <span class="pos small">· ${o.contratados} contratado${o.contratados > 1 ? 's' : ''}</span>` : ''}</b></div>`).join('')}</div>
      <p class="small muted" style="margin:8px 0 0">De onde vieram os ${L.length} candidato(s) desta vaga.${CFG.triagem_cega ? ' Triagem às cegas ligada: o nome aparece ao abrir a ficha.' : ''}</p></div>` : ''}
    ${F.filter(e => e.itens.length || e.tipo === 'inicio').map(e => `<div class="card rc-et" style="padding:12px 0 0"><h3 style="padding:0 12px">${esc(e.nome)} <span class="muted small">${e.itens.length}</span></h3>
      ${e.itens.map(x => { const al = R.alertas(x), ex = X[x.id] || {}; return `<div class="rc-c" data-c="${x.id}"><div><b>${esc(R.nomeNaLista(x, CFG.triagem_cega))}</b> <span class="muted small">nº ${x.numero} · ${esc(R.rotulo(R.ESCOLARIDADES, x.escolaridade))}${x.cidade && !CFG.triagem_cega ? ' · ' + esc(x.cidade) : ''} · ${esc(R.ORIGENS[x.origem] || x.origem)}${x.tem_curriculo ? ' · com currículo' : ''}${ex.indicador ? ' · indicado por ' + esc(ex.indicador) : ''}</span>
          ${al.length ? `<div class="small neg">${esc(al.join(' · '))}</div>` : ''}${ex.entrevista ? `<div class="small">Entrevista: ${esc(R.quandoBR(ex.entrevista))}</div>` : ''}</div>
          <div>${selo(R.seloNota(x))}${x.nota_rh ? ` <span class="badge">RH: ${x.nota_rh}/5</span>` : ''}${ex.gestor ? ' ' + selo(R.seloGestor(ex.gestor)) : ''}</div></div>`; }).join('') || '<div class="empty" style="padding:14px">Ninguém nesta etapa.</div>'}</div>`).join('')}`;
  $$('[data-c]', f).forEach(el => { el.onclick = () => abrirCandidatura(root, el.dataset.c); });
  $('#rc-sug', c) && ($('#rc-sug', c).onclick = () => sugestoes(root, v, L.map(x => x.candidato_id)));
}

async function abrirCandidatura(root, id) {
  let D, EX; try { [D, EX] = await Promise.all([rpc('recr_candidatura', { p_id: id }), rpc('recr_extras', { p_candidatura: id }).catch(() => null)]); } catch (e) { return fail(e); }
  EX = EX || { avaliacoes: [], entrevistas: [], indicador: null };
  const p = D.candidato, ia = D.ia, meses = R.mesesExperiencia(p.experiencias), et = CFG.etapas.find(e => e.id === D.etapa_id);
  const campo = (r, x) => `<div><span class="muted small">${r}</span><b>${x || '—'}</b></div>`;
  const resp = (D.vaga.perguntas || []).map(qq => { const r = D.respostas[qq.id]; const fora = qq.eliminatoria && r !== undefined && r !== qq.esperada;
    return `<tr><td class="wrap">${esc(qq.texto)}</td><td class="wrap">${esc(r === 'sim' ? 'Sim' : r === 'nao' ? 'Não' : r ?? '—')}${fora ? ' <span class="badge vencido">fora do esperado</span>' : ''}</td></tr>`; }).join('');
  const m = modal({ title: `${p.nome} · candidatura nº ${D.numero}`, wide: true,
    body: `<div class="small muted">Vaga nº ${D.vaga.numero} · ${esc(D.vaga.titulo)} · etapa: <b>${esc(et?.nome || '—')}</b> · inscrito em ${hora(D.criado_em)} · origem: ${esc(R.ORIGENS[D.origem] || D.origem)}${EX.indicador ? ' · indicado por <b>' + esc(EX.indicador) + '</b>' : ''}</div>
      <h3 class="rc-sec">Aderência aos requisitos ${selo(R.seloNota(D))}</h3>
      ${ia ? `<p style="margin:0 0 8px">${esc(ia.resumo || '')}</p>
        <div class="table-wrap"><table><thead><tr><th>Requisito</th><th>Tipo</th><th class="num">Peso</th><th>Avaliação</th><th>Em que se baseia</th></tr></thead><tbody>${(ia.aderencia || []).map(a => `<tr><td class="wrap">${esc(a.texto)}</td><td>${a.tipo === 'desejavel' ? 'Desejável' : 'Obrigatório'}</td><td class="num">${a.peso}</td><td>${selo(R.ATENDE[a.atende] || R.ATENDE.sem_informacao)}</td><td class="wrap small">${esc(a.evidencia || '')}</td></tr>`).join('')}</tbody></table></div>
        ${(ia.pontos_fortes || []).length ? `<p class="small" style="margin:8px 0 0"><b>Pontos a favor:</b> ${ia.pontos_fortes.map(esc).join(' · ')}</p>` : ''}
        ${(ia.pontos_atencao || []).length ? `<p class="small" style="margin:4px 0 0"><b>Confirmar na entrevista:</b> ${ia.pontos_atencao.map(esc).join(' · ')}</p>` : ''}
        <p class="small muted" style="margin:6px 0 0">Análise feita por IA em ${hora(D.ia_em)}${ia.usou_curriculo ? ', com a ficha e o currículo' : ', só com a ficha'}. A nota é a soma dos pesos dos requisitos atendidos. É apoio à triagem: a decisão é da equipe.</p>`
        : `<p class="small muted" style="margin:0">${D.ia_erro ? 'A IA não conseguiu analisar: ' + esc(D.ia_erro) : CFG.ia_ativa ? 'Ainda sem análise da IA.' : 'A triagem com IA está desligada nos Parâmetros.'}</p>`}
      ${CFG.edita && CFG.ia_ativa ? `<div style="margin-top:8px"><button class="btn ghost" id="c-ia">${ia ? 'Analisar de novo com a IA' : 'Analisar com a IA'}</button></div>` : ''}
      <h3 class="rc-sec">Ficha</h3>
      <div class="rc-fx">${campo('Telefone', esc(R.foneBR(p.telefone)) + (p.whatsapp_ok ? ' <span class="muted small">(aceita WhatsApp)</span>' : ''))}${campo('E-mail', esc(p.email))}${campo('Cidade', esc([p.cidade, p.uf].filter(Boolean).join(' / ')))}
        ${campo('Escolaridade', esc(R.rotulo(R.ESCOLARIDADES, p.escolaridade)) + (p.curso ? ' · ' + esc(p.curso) : ''))}${campo('Experiência informada', R.tempoTexto(meses))}${campo('Turnos', esc((p.turnos || []).map(t => R.rotulo(R.TURNOS, t)).join(', ')))}
        ${campo('Pode começar', esc(R.rotulo(R.INICIOS, p.inicio)))}${campo('CNH', esc(R.rotulo(R.CNHS, p.cnh)))}${campo('Pretensão', p.pretensao !== null && p.pretensao !== undefined ? money(p.pretensao) : '')}</div>
      ${p.cursos ? `<p class="small" style="margin:8px 0 0"><b>Cursos e certificados:</b> ${esc(p.cursos)}</p>` : ''}${p.resumo ? `<p class="small" style="margin:4px 0 0"><b>Sobre o candidato:</b> ${esc(p.resumo)}</p>` : ''}
      ${(p.experiencias || []).length ? `<div class="table-wrap" style="margin-top:8px"><table><thead><tr><th>Empresa</th><th>Cargo</th><th>Período</th><th>Atividades</th></tr></thead><tbody>${p.experiencias.map(e => `<tr><td>${esc(e.empresa)}</td><td>${esc(e.cargo || '')}</td><td style="white-space:nowrap">${esc(R.periodo(e))}</td><td class="wrap small">${esc(e.atividades || '')}</td></tr>`).join('')}</tbody></table></div>` : ''}
      <div style="margin-top:8px">${p.curriculo_path ? `<button class="btn ghost" id="c-cv">Abrir o currículo (${esc(p.curriculo_nome || 'arquivo')})</button>` : '<span class="small muted">Sem currículo em arquivo.</span>'}</div>
      ${resp ? `<h3 class="rc-sec">Perguntas da vaga</h3><div class="table-wrap"><table><tbody>${resp}</tbody></table></div>` : ''}
      ${CFG.edita ? `<h3 class="rc-sec">Parecer da equipe</h3><div class="rc-g"><label class="c2">Nota<select id="c-nota"><option value="">—</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${D.nota_rh === n ? 'selected' : ''}>${n} de 5</option>`).join('')}</select></label>
          <label class="c4">Parecer<textarea id="c-par" rows="2" maxlength="2000" placeholder="O que pesou a favor e contra, com fatos da ficha e da entrevista">${esc(D.parecer || '')}</textarea></label></div>
          <div style="margin-top:6px"><button class="btn ghost" id="c-salvar">Salvar o parecer</button>${D.parecer_por ? ` <span class="small muted">Último parecer: ${esc(D.parecer_por)}, ${hora(D.parecer_em)}</span>` : ''}</div>
        <h3 class="rc-sec">Mudar de etapa</h3><div class="rc-g"><label class="c2">Etapa<select id="c-et">${CFG.etapas.filter(e => e.ativo && e.id !== D.etapa_id).map(e => `<option value="${e.id}" data-t="${e.tipo}" data-a="${e.aviso ? 1 : ''}">${esc(e.nome)}</option>`).join('')}</select></label>
          <label class="c4">Observação interna <span class="muted small" id="c-obs-r">(opcional)</span><input id="c-obs" maxlength="600"></label>
          <label class="c6" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="c-av" checked> <span id="c-av-t">Avisar o candidato</span></label></div>
          <div style="margin-top:6px"><button class="btn" id="c-mover">Mover</button></div>` : (D.parecer ? `<h3 class="rc-sec">Parecer da equipe</h3><p style="margin:0">${D.nota_rh ? `<b>${D.nota_rh} de 5.</b> ` : ''}${esc(D.parecer)}</p>` : '')}
      <h3 class="rc-sec">Entrevistas</h3>${EX.entrevistas.length ? `<div class="table-wrap"><table><tbody>${EX.entrevistas.map(n => `<tr><td style="white-space:nowrap">${esc(R.quandoBR(n.quando, { ano: true }))}</td><td>${esc(R.rotulo(R.MODOS, n.modo))}${n.local ? `<div class="small muted wrap">${esc(n.local)}</div>` : ''}</td>
          <td>${esc(n.entrevistador_nome || '—')}</td><td>${selo(R.SITUACOES_ENTREVISTA[n.situacao])}${n.avisado ? ' <span class="small muted">avisado</span>' : ''}${n.obs ? `<div class="small muted wrap">${esc(n.obs)}</div>` : ''}</td>
          <td style="white-space:nowrap">${CFG.edita && n.situacao === 'agendada' ? `<button class="btn ghost" data-en="${n.id}">Alterar</button> <button class="btn ghost" data-er="${n.id}">Resultado</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small muted" style="margin:0">Nenhuma entrevista marcada.</p>'}
      ${CFG.edita ? '<div style="margin-top:6px"><button class="btn ghost" id="c-ent">Marcar entrevista</button></div>' : ''}
      ${EX.avaliacoes.length ? `<h3 class="rc-sec">Avaliações</h3>${EX.avaliacoes.map(a => `<div style="border:1px solid var(--border);border-radius:8px;padding:8px 10px;margin-top:6px"><div><b>${esc(a.por || '—')}</b> <span class="muted small">${a.papel === 'gestor' ? 'gestor do setor' : 'RH'} · ${hora(a.em)}</span> ${selo(R.RECOMENDACOES[a.recomendacao])} <span class="badge">Média ${R.notaBR(a.media)}</span></div>
          <div class="small" style="margin-top:4px">${(a.notas || []).map(n => `${esc(n.texto)}: <b>${n.nota}</b>`).join(' · ')}</div><p style="margin:4px 0 0">${esc(a.parecer)}</p></div>`).join('')}` : ''}
      <h3 class="rc-sec">Histórico</h3><div class="table-wrap"><table><tbody>${D.historico.map(h => `<tr><td style="white-space:nowrap">${hora(h.em)}</td><td>${h.de ? esc(h.de) + ' → ' : ''}<b>${esc(h.para)}</b></td><td>${esc(h.por || '')}</td><td class="wrap small">${esc(h.obs || '')}${h.avisado ? ' <span class="muted">(candidato avisado)</span>' : ''}</td></tr>`).join('')}</tbody></table></div>
      ${D.outras.length ? `<p class="small muted" style="margin:8px 0 0">Outras candidaturas desta pessoa: ${D.outras.map(o => `nº ${o.numero} ${esc(o.vaga)} (${esc(o.etapa)})`).join(' · ')}</p>` : ''}`,
    foot: `${CFG.edita ? '<button class="btn ghost" id="c-exc" style="margin-right:auto" title="Exclusão a pedido do candidato (LGPD)">Excluir a ficha</button>' : ''}<button class="btn" data-close>Fechar</button>` });
  const el = m.el, de = (s) => $(s, el);
  de('#c-cv') && (de('#c-cv').onclick = async () => { try { const { data, error } = await sb.storage.from('recrutamento').createSignedUrl(p.curriculo_path, 120); if (error) throw error; window.open(data.signedUrl, '_blank', 'noopener'); } catch (e) { fail(e); } });
  de('#c-ia') && (de('#c-ia').onclick = async () => { const b = de('#c-ia'); b.disabled = true; b.textContent = 'Analisando…';
    try { const { data, error } = await sb.functions.invoke('recrutamento', { body: { acao: 'triagem', candidatura: D.id } });
      if (error || data?.erro) throw new Error(data?.erro || error.message); if (data?.pulada) { toast(data.pulada, true); b.disabled = false; b.textContent = 'Analisar com a IA'; return; }
      m.close(); await recarregar(root); abrirCandidatura(root, D.id); } catch (e) { fail(e); b.disabled = false; b.textContent = 'Analisar com a IA'; } });
  de('#c-salvar') && (de('#c-salvar').onclick = async () => { try { await rpc('recr_parecer', { p_candidatura: D.id, p_nota: +de('#c-nota').value || null, p_parecer: de('#c-par').value }); toast('Parecer salvo.'); } catch (e) { fail(e); } });
  if (de('#c-et')) {
    const ajusta = () => { const o = de('#c-et').selectedOptions[0]; if (!o) return; de('#c-obs-r').textContent = o.dataset.t === 'reprovado' ? '(obrigatória: o motivo fica só para a empresa)' : '(opcional)';
      de('#c-av').disabled = !o.dataset.a; de('#c-av').checked = !!o.dataset.a; de('#c-av-t').textContent = o.dataset.a ? 'Avisar o candidato com o texto desta etapa' : 'Esta etapa não tem texto de aviso'; };
    de('#c-et').onchange = ajusta; ajusta();
    de('#c-mover').onclick = async () => { const o = de('#c-et').selectedOptions[0]; if (!o) return;
      if (o.dataset.t === 'reprovado' && !de('#c-obs').value.trim()) return toast('Registre o motivo da não aprovação.', true);
      try { await rpc('recr_mover', { p_candidatura: D.id, p_etapa: o.value, p_obs: de('#c-obs').value, p_avisar: de('#c-av').checked }); m.close(); toast('Etapa atualizada.'); await recarregar(root); } catch (e) { fail(e); } };
  }
  de('#c-exc') && (de('#c-exc').onclick = () => excluirFicha(root, p, m));
  const reabrir = async () => { m.close(); await recarregar(root); abrirCandidatura(root, D.id); };
  de('#c-ent') && (de('#c-ent').onclick = () => entrevista(D, null, reabrir));
  $$('[data-en]', el).forEach(b => { b.onclick = () => entrevista(D, EX.entrevistas.find(n => n.id === b.dataset.en), reabrir); });
  $$('[data-er]', el).forEach(b => { b.onclick = () => resultadoEntrevista(EX.entrevistas.find(n => n.id === b.dataset.er), reabrir); });
}

async function excluirFicha(root, p, m) {
  if (!confirm(`Excluir a ficha de ${p.nome}, com o currículo e todas as candidaturas? Não há como desfazer. Use quando o candidato pedir a exclusão dos dados.`)) return;
  try { if (p.curriculo_path) await sb.storage.from('recrutamento').remove([p.curriculo_path]); await rpc('recr_candidato_excluir', { p_candidato: p.id }); m?.close(); toast('Ficha excluída.'); await recarregar(root); } catch (e) { fail(e); }
}

// a mesma ficha da página pública, preenchida pela equipe (currículo entregue em mãos, indicação)
function fichaHtml(pergs = []) {
  const op = (L) => L.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
  return `<div class="rc-g"><label class="c3">Nome completo *<input id="m-nome" maxlength="100"></label><label class="c3">Origem<select id="m-origem"><option value="manual">Cadastro pela equipe</option><option value="portaria">Portaria</option><option value="indicacao">Indicação</option></select></label>
      <label class="c2">Telefone com DDD<input id="m-telefone" maxlength="20"></label><label class="c2">E-mail<input id="m-email" maxlength="120"></label><label class="c2">Cidade<input id="m-cidade" maxlength="80"></label>
      <label class="c2">Escolaridade *<select id="m-escolaridade"><option value="">Escolha</option>${op(R.ESCOLARIDADES)}</select></label><label class="c2">Curso<input id="m-curso" maxlength="120"></label><label class="c2">Pretensão<input id="m-pretensao" maxlength="12"></label>
      <label class="c2">Pode começar<select id="m-inicio"><option value="">—</option>${op(R.INICIOS)}</select></label><label class="c2">CNH<select id="m-cnh"><option value="">—</option>${op(R.CNHS)}</select></label>
      <label class="c2">Currículo (PDF ou foto)<input type="file" id="m-arq" accept="application/pdf,image/png,image/jpeg"></label>
      <div class="c6" style="grid-column:span 6"><div class="small">Turnos *</div><div class="rc-chk">${R.TURNOS.map(([v, t]) => `<label><input type="checkbox" class="m-turno" value="${v}"> ${t}</label>`).join('')}</div></div>
      <label class="c3">Última empresa<input id="m-e-empresa" maxlength="100"></label><label class="c3">Cargo<input id="m-e-cargo" maxlength="100"></label>
      <label class="c2">Entrada<input type="month" id="m-e-inicio"></label><label class="c2">Saída<input type="month" id="m-e-fim"></label><label class="c2">Outros cursos<input id="m-cursos" maxlength="600"></label>
      <label class="c6">Resumo<textarea id="m-resumo" rows="2" maxlength="1500"></textarea></label>
      ${pergs.map(x => `<label class="c6">${esc(x.texto)}${x.tipo === 'sim_nao' ? `<select data-p="${esc(x.id)}"><option value="">Escolha</option><option value="sim">Sim</option><option value="nao">Não</option></select>` : x.tipo === 'opcao' ? `<select data-p="${esc(x.id)}"><option value="">Escolha</option>${x.opcoes.map(o => `<option>${esc(o)}</option>`).join('')}</select>` : `<input data-p="${esc(x.id)}" maxlength="600">`}</label>`).join('')}
      <label class="c6" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="m-banco"> O candidato autorizou guardar a ficha no banco de talentos</label></div>
    <p class="small muted" style="margin:8px 0 0">No cadastro pela equipe, informe ao candidato como os dados serão usados. Ele não recebe o aviso de inscrição.</p>`;
}
function candidatoManual(root, v) {
  modal({ title: `Novo candidato · ${v.titulo}`, wide: true, body: fichaHtml(v.perguntas || []), foot: '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="m-ok">Cadastrar</button>',
    onMount: (m, fechar) => { $('#m-ok', m).onclick = async () => {
      const g = (id) => $('#m-' + id, m).value.trim(), arq = $('#m-arq', m).files[0] || null;
      const f = { nome: g('nome'), telefone: g('telefone'), email: g('email'), cidade: g('cidade'), escolaridade: g('escolaridade'), curso: g('curso'), pretensao: g('pretensao'), inicio: g('inicio'), cnh: g('cnh'), cursos: g('cursos'), resumo: g('resumo'),
        turnos: $$('.m-turno:checked', m).map(i => i.value), experiencias: g('e-empresa') ? [{ empresa: g('e-empresa'), cargo: g('e-cargo'), inicio: g('e-inicio'), fim: g('e-fim') }] : [], origem: g('origem'), banco_talentos: $('#m-banco', m).checked };
      const respostas = Object.fromEntries($$('[data-p]', m).map(i => [i.dataset.p, i.value.trim()]));
      const erro = R.validarFicha(f, { perguntas: v.perguntas || [], respostas, aceite: true, banco: true }) || R.validarArquivo(arq); if (erro) return toast(erro, true);
      $('#m-ok', m).disabled = true;
      try {
        const r = await rpc('recr_candidato_manual', { p_empresa: state.empresa.id, p_vaga: v.id, p: { ...f, telefone: R.soTelefone(f.telefone) }, p_respostas: respostas });
        if (arq) { const path = `${state.empresa.id}/${r.candidato}/${Date.now()}.${arq.type === 'application/pdf' ? 'pdf' : arq.type === 'image/png' ? 'png' : 'jpg'}`;
          const { error } = await sb.storage.from('recrutamento').upload(path, arq, { contentType: arq.type }); if (error) throw error;
          await rpc('recr_curriculo_registrar', { p_candidato: r.candidato, p_path: path, p_nome: arq.name, p_bytes: arq.size }); }
        if (CFG.ia_ativa && r.candidatura) sb.functions.invoke('recrutamento', { body: { acao: 'triagem', candidatura: r.candidatura } }).catch(() => {});
        fechar(); toast('Candidato cadastrado.'); await recarregar(root);
      } catch (e) { fail(e); $('#m-ok', m).disabled = false; }
    }; } });
}

// ------------------------------------------------------------ entrevistas (SQL 215)
function entrevista(D, n, depois) {
  const carregar = MEMB.length ? Promise.resolve() : rpc('listar_membros', { p_empresa: state.empresa.id }).then(x => { MEMB = x || []; }).catch(() => {});
  carregar.then(() => modal({ title: n ? 'Alterar a entrevista' : 'Marcar entrevista', narrow: true,
    body: `<p class="small muted" style="margin-top:0">${esc(D.candidato?.nome || D.candidato_nome || '')} · ${esc(D.vaga?.titulo || D.vaga || '')}</p>
      <div class="rc-g"><label class="c4">Data e hora *<input type="datetime-local" id="n-quando" value="${R.paraCampoData(n?.quando)}"></label><label class="c2">Duração (min)<input type="number" id="n-dur" min="15" max="480" step="15" value="${n?.duracao || 60}"></label>
        <label class="c3">Como<select id="n-modo">${R.MODOS.map(([k, t]) => `<option value="${k}" ${(n?.modo || 'presencial') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="c3">Entrevistador<select id="n-ent"><option value="">—</option>${MEMB.map(u => `<option value="${u.user_id}" ${(n ? n.entrevistador : VAGAS.find(x => x.id === D.vaga?.id)?.gestor) === u.user_id ? 'selected' : ''}>${esc(u.nome || String(u.email || '').split('@')[0])}</option>`).join('')}</select></label>
        <label class="c6"><span id="n-local-r">Local</span><input id="n-local" maxlength="300" value="${esc(n?.local || '')}"></label>
        <label class="c6">Observação interna<input id="n-obs" maxlength="600" value="${esc(n?.obs || '')}"></label>
        <label class="c6" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="n-av" checked> Avisar o candidato com a data, a hora e o local</label></div>
      <p class="small muted" style="margin:6px 0 0">O entrevistador recebe um aviso na plataforma. Alterar só a observação não avisa o candidato de novo.</p>`,
    foot: '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="n-ok">Salvar</button>',
    onMount: (m, fechar) => {
      const rot = () => { $('#n-local-r', m).textContent = { presencial: 'Local', video: 'Endereço da chamada (https://)', telefone: 'Quem liga e para qual número' }[$('#n-modo', m).value]; };
      $('#n-modo', m).onchange = rot; rot();
      $('#n-ok', m).onclick = async () => {
        const e = { quando: R.doCampoData($('#n-quando', m).value), duracao: +$('#n-dur', m).value, modo: $('#n-modo', m).value, local: $('#n-local', m).value.trim(), entrevistador: $('#n-ent', m).value, obs: $('#n-obs', m).value.trim() };
        const mudouData = !n || new Date(n.quando).getTime() !== new Date(e.quando).getTime(), erro = R.validarEntrevista(e, mudouData ? new Date() : new Date(0)); if (erro) return toast(erro, true);
        try { await rpc('recr_entrevista_salvar', { p_candidatura: D.id, p_id: n?.id || null, p: e, p_avisar: $('#n-av', m).checked }); fechar(); toast(n ? 'Entrevista alterada.' : 'Entrevista marcada.'); depois && depois(); } catch (er) { fail(er); }
      };
    } }));
}
function resultadoEntrevista(n, depois) {
  modal({ title: 'Resultado da entrevista', narrow: true,
    body: `<p class="small muted" style="margin-top:0">${esc(R.quandoBR(n.quando, { ano: true }))}</p>
      <div class="rc-g"><label class="c6">O que aconteceu<select id="r-sit"><option value="realizada">Realizada</option><option value="faltou">O candidato não compareceu</option>${CFG.edita ? '<option value="cancelada">Cancelada pela empresa</option>' : ''}</select></label>
        <label class="c6">Observação<input id="r-obs" maxlength="600" value="${esc(n.obs || '')}"></label>
        <label class="c6" id="r-av-l" style="flex-direction:row;align-items:center;gap:8px" hidden><input type="checkbox" id="r-av" checked> Avisar o candidato do cancelamento</label></div>`,
    foot: '<button class="btn ghost" data-close>Voltar</button><button class="btn" id="r-ok">Registrar</button>',
    onMount: (m, fechar) => { $('#r-sit', m).onchange = () => { $('#r-av-l', m).hidden = $('#r-sit', m).value !== 'cancelada'; };
      $('#r-ok', m).onclick = async () => { const s = $('#r-sit', m).value;
        try { await rpc('recr_entrevista_situacao', { p_id: n.id, p_situacao: s, p_obs: $('#r-obs', m).value, p_avisar: s === 'cancelada' && $('#r-av', m).checked }); fechar(); toast('Registrado.'); depois && depois(); } catch (er) { fail(er); } }; } });
}
async function tabEntrevistas(c, root) {
  c.innerHTML = '<div class="card"><div class="loading">Carregando…</div></div>';
  let L; try { L = await rpc('recr_agenda', { p_empresa: state.empresa.id, p_de: null, p_ate: null }); } catch (e) { return fail(e); }
  const dias = R.porDia(L), ag = L.filter(n => n.situacao === 'agendada').length;
  const diaBR = (k) => new Date(k + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
  c.innerHTML = `<div class="card"><div class="toolbar"><h3 style="margin:0">Agenda de entrevistas</h3><span class="spacer"></span><span class="small muted">${ag} agendada(s) · dos últimos 7 dias aos próximos 60</span></div>
    <p class="small muted" style="margin:6px 0 0">Para marcar, abra a ficha do candidato na aba Candidatos.</p>
    ${dias.map(d => `<h3 class="rc-sec" style="text-transform:capitalize">${esc(diaBR(d.dia))}</h3><div class="table-wrap"><table><tbody>${d.itens.map(n => `<tr><td style="white-space:nowrap"><b>${new Date(n.quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</b> <span class="muted small">${n.duracao} min</span></td>
        <td><b>${esc(n.candidato)}</b><div class="small muted">nº ${n.numero} · ${esc(n.vaga)}${n.telefone ? ' · ' + esc(R.foneBR(n.telefone)) : ''}</div></td><td>${esc(R.rotulo(R.MODOS, n.modo))}${n.local ? `<div class="small muted wrap">${esc(n.local)}</div>` : ''}</td>
        <td>${esc(n.entrevistador_nome || '—')}</td><td>${selo(R.SITUACOES_ENTREVISTA[n.situacao])}</td>
        <td style="white-space:nowrap"><button class="btn ghost" data-ab="${n.candidatura_id}" data-vg="${n.vaga_id}">Ficha</button>${CFG.edita && n.situacao === 'agendada' ? ` <button class="btn ghost" data-er="${n.id}">Resultado</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`).join('')
      || '<div class="empty">Nenhuma entrevista no período.</div>'}</div>`;
  $$('[data-ab]', c).forEach(b => { b.onclick = () => { ui.vaga = b.dataset.vg; abrirCandidatura(root, b.dataset.ab); }; });
  $$('[data-er]', c).forEach(b => { b.onclick = () => resultadoEntrevista(L.find(n => n.id === b.dataset.er), () => tabEntrevistas(c, root)); });
}

// ------------------------------------------------------------ sugestões do banco para a vaga (busca por palavras, sem IA)
async function sugestoes(root, v, jaNaVaga) {
  let B; try { B = await rpc('recr_banco', { p_empresa: state.empresa.id, p_busca: null }); } catch (e) { return fail(e); }
  const S = R.sugerirDoBanco(v, B, jaNaVaga);
  modal({ title: `Sugestões do banco de talentos · ${v.titulo}`, wide: true,
    body: `<p class="small muted" style="margin-top:0">Pessoas que já se inscreveram antes, autorizaram guardar a ficha e têm palavras da vaga na experiência ou nos cursos. É uma busca simples por palavras: confira a ficha antes de incluir.</p>
      <div class="table-wrap"><table><thead><tr><th>Nome</th><th>Experiência</th><th>Em comum com a vaga</th><th>Última vaga</th><th></th></tr></thead><tbody>${S.map(p => `<tr><td><b>${esc(p.nome)}</b><div class="small muted">${esc(R.rotulo(R.ESCOLARIDADES, p.escolaridade))}</div></td>
        <td>${R.tempoTexto(R.mesesExperiencia(p.experiencias))}${p.experiencias?.[0] ? `<div class="small muted">${esc(p.experiencias[0].cargo || p.experiencias[0].empresa)}</div>` : ''}</td><td class="small wrap">${esc(p.achou.join(', '))}</td>
        <td class="small">${esc(p.ultima_vaga || 'cadastro sem vaga')}</td><td>${CFG.edita ? `<button class="btn ghost" data-si="${p.id}">Incluir nesta vaga</button>` : ''}</td></tr>`).join('')
        || '<tr><td colspan="5" class="empty">Ninguém do banco de talentos combina com as palavras desta vaga.</td></tr>'}</tbody></table></div>`,
    foot: '<button class="btn" data-close>Fechar</button>',
    onMount: (m) => { $$('[data-si]', m).forEach(b => { b.onclick = async () => { b.disabled = true;
      try { const id = await rpc('recr_banco_incluir', { p_candidato: b.dataset.si, p_vaga: v.id }); if (CFG.ia_ativa) sb.functions.invoke('recrutamento', { body: { acao: 'triagem', candidatura: id } }).catch(() => {});
        b.textContent = 'Incluído'; toast('Incluído na vaga, na etapa inicial.'); tabCandidatos($('#rc-corpo', root), root); } catch (e) { fail(e); b.disabled = false; } }; }); } });
}

// ------------------------------------------------------------ indicações (SQL 215): cada colaborador tem um link; sem prêmio
async function tabIndicacoes(c, root) {
  c.innerHTML = '<div class="card"><div class="loading">Carregando…</div></div>';
  let L; try { L = await rpc('recr_indicadores_lista', { p_empresa: state.empresa.id }); } catch (e) { return fail(e); }
  const url = (i) => (CFG.link ? R.enderecoVagas(base(), CFG.link, { indicacao: i.codigo }) : ''), tot = (k) => L.reduce((s, i) => s + (+i[k] || 0), 0);
  c.innerHTML = `<div class="card"><div class="toolbar"><h3 style="margin:0">Indicações de colaboradores</h3><span class="spacer"></span>
      ${CFG.edita ? '<button class="btn ghost" id="i-gerar" title="Cria o link de cada colaborador ativo do cadastro do RH que ainda não tem">Gerar para todos os colaboradores</button> <button class="btn" id="i-novo">+ Quem indica</button>' : ''}</div>
    <p class="small muted" style="margin:6px 0 0">Cada pessoa tem um link próprio da página de vagas. Quem se inscreve por ele fica registrado como indicado. ${tot('candidatos')} indicado(s), ${tot('contratados')} contratado(s). Não há prêmio configurado.</p>
    ${CFG.link ? '' : '<p class="small neg" style="margin:6px 0 0">Gere o endereço da página de vagas nos Parâmetros para os links funcionarem.</p>'}
    <div class="table-wrap" style="margin-top:8px"><table><thead><tr><th>Quem indica</th><th>Setor</th><th class="num">Indicados</th><th class="num">Em andamento</th><th class="num">Contratados</th><th>Link</th><th></th></tr></thead><tbody>
      ${L.map(i => `<tr class="${i.ativo ? '' : 'muted'}"><td><b>${esc(i.nome)}</b>${i.ativo ? '' : ' (inativo)'}${i.colaborador_id ? '' : '<div class="small muted">fora do cadastro do RH</div>'}</td><td>${esc(i.setor || '—')}</td>
        <td class="num">${i.candidatos}</td><td class="num">${i.em_andamento}</td><td class="num">${i.contratados}</td><td class="small" style="font-family:ui-monospace,Menlo,Consolas,monospace">…&i=${esc(i.codigo)}</td>
        <td style="white-space:nowrap">${url(i) && i.ativo ? `<button class="btn ghost" data-cp="${i.id}">Copiar o link</button>` : ''}${CFG.edita ? ` <button class="btn ghost" data-at="${i.id}">${i.ativo ? 'Desativar' : 'Reativar'}</button>` : ''}</td></tr>`).join('')
        || '<tr><td colspan="7" class="empty">Ninguém com link de indicação ainda.</td></tr>'}</tbody></table></div></div>`;
  $('#i-gerar', c) && ($('#i-gerar', c).onclick = async () => { try { const n = await rpc('recr_indicadores_gerar', { p_empresa: state.empresa.id }); toast(n ? `${n} link(s) criado(s).` : 'Todos os colaboradores ativos já têm link.'); tabIndicacoes(c, root); } catch (e) { fail(e); } });
  $('#i-novo', c) && ($('#i-novo', c).onclick = () => modal({ title: 'Quem indica', narrow: true,
    body: '<div class="rc-g"><label class="c6">Nome *<input id="i-nome" maxlength="100" placeholder="Para quem não está no cadastro do RH (ex.: um parceiro)"></label></div><p class="small muted" style="margin:6px 0 0">Para os colaboradores do cadastro do RH, use "Gerar para todos os colaboradores".</p>',
    foot: '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="i-ok">Criar o link</button>',
    onMount: (m, fechar) => { $('#i-ok', m).onclick = async () => { const nome = $('#i-nome', m).value.trim(); if (nome.length < 2) return toast('Informe o nome.', true);
      try { await rpc('recr_indicador_salvar', { p_empresa: state.empresa.id, p_id: null, p: { nome } }); fechar(); tabIndicacoes(c, root); } catch (e) { fail(e); } }; } }));
  $$('[data-cp]', c).forEach(b => { b.onclick = async () => { try { await navigator.clipboard.writeText(url(L.find(i => i.id === b.dataset.cp))); toast('Link copiado.'); } catch { toast('Não foi possível copiar.', true); } }; });
  $$('[data-at]', c).forEach(b => { b.onclick = async () => { const i = L.find(x => x.id === b.dataset.at);
    try { await rpc('recr_indicador_salvar', { p_empresa: state.empresa.id, p_id: i.id, p: { nome: i.nome, ativo: !i.ativo } }); tabIndicacoes(c, root); } catch (e) { fail(e); } }; });
}

// ------------------------------------------------------------ banco de talentos
async function tabBanco(c, root) {
  c.innerHTML = `<div class="card toolbar"><input type="search" id="rc-b" placeholder="Buscar por nome, cidade, curso ou experiência" value="${esc(ui.busca)}" style="min-width:280px"><button class="btn ghost" id="rc-bb">Buscar</button>
    <span class="spacer"></span><span class="small muted">Só aparece quem autorizou guardar a ficha para outras vagas.</span></div><div id="rc-bl" style="margin-top:12px"><div class="loading">Carregando…</div></div>`;
  const buscar = async () => {
    ui.busca = $('#rc-b', c).value.trim(); let L; try { L = await rpc('recr_banco', { p_empresa: state.empresa.id, p_busca: ui.busca || null }); } catch (e) { return fail(e); }
    const abertas = VAGAS.filter(v => v.situacao !== 'encerrada'), el = $('#rc-bl', c); if (!el) return;
    el.innerHTML = `<div class="card"><div class="table-wrap"><table><thead><tr><th>Nome</th><th>Escolaridade</th><th>Experiência</th><th>Cidade</th><th>Turnos</th><th>Última vaga</th><th>Atualizada em</th><th></th></tr></thead><tbody>
      ${L.map(p => `<tr><td><b>${esc(p.nome)}</b><div class="small muted">${esc(R.foneBR(p.telefone) || p.email || '')}</div></td><td>${esc(R.rotulo(R.ESCOLARIDADES, p.escolaridade))}${p.curso ? `<div class="small muted">${esc(p.curso)}</div>` : ''}</td>
        <td>${R.tempoTexto(R.mesesExperiencia(p.experiencias))}${p.experiencias?.[0] ? `<div class="small muted">${esc(p.experiencias[0].cargo || p.experiencias[0].empresa)}</div>` : ''}</td><td>${esc([p.cidade, p.uf].filter(Boolean).join(' / ') || '—')}</td>
        <td class="small">${esc((p.turnos || []).map(t => R.rotulo(R.TURNOS, t)).join(', '))}</td><td class="small">${esc(p.ultima_vaga || 'cadastro sem vaga')}</td><td>${dateBR(String(p.atualizado_em).slice(0, 10))}</td>
        <td style="white-space:nowrap">${CFG.edita && abertas.length ? `<button class="btn ghost" data-inc="${p.id}">Incluir em vaga</button>` : ''}${CFG.edita ? ` <button class="btn ghost" data-exc="${p.id}">Excluir</button>` : ''}</td></tr>`).join('')
        || '<tr><td colspan="8" class="empty">Ninguém no banco de talentos com esta busca.</td></tr>'}</tbody></table></div></div>`;
    $$('[data-inc]', el).forEach(b => { b.onclick = () => { const p = L.find(x => x.id === b.dataset.inc);
      modal({ title: `Incluir ${p.nome} em uma vaga`, narrow: true, body: `<div class="rc-g"><label class="c6">Vaga<select id="i-v">${abertas.map(v => `<option value="${v.id}">nº ${v.numero} · ${esc(v.titulo)}</option>`).join('')}</select></label></div>
          <p class="small muted" style="margin:8px 0 0">A pessoa entra na etapa inicial, sem receber aviso. As perguntas da vaga ficam sem resposta até o contato.</p>`,
        foot: '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="i-ok">Incluir</button>',
        onMount: (m, fechar) => { $('#i-ok', m).onclick = async () => { try { const id = await rpc('recr_banco_incluir', { p_candidato: p.id, p_vaga: $('#i-v', m).value });
          if (CFG.ia_ativa) sb.functions.invoke('recrutamento', { body: { acao: 'triagem', candidatura: id } }).catch(() => {});
          fechar(); toast('Incluído na vaga.'); ui.vaga = $('#i-v', m).value; ui.aba = 'candidatos'; await recarregar(root); } catch (e) { fail(e); } }; } }); }; });
    $$('[data-exc]', el).forEach(b => { b.onclick = () => excluirFicha(root, L.find(x => x.id === b.dataset.exc), null); });
  };
  $('#rc-bb', c).onclick = buscar; $('#rc-b', c).onkeydown = (ev) => { if (ev.key === 'Enter') buscar(); };
  buscar();
}

// ------------------------------------------------------------ parâmetros (administrador)
function tabParametros(c, root) {
  const g = CFG, url = g.link ? R.enderecoVagas(base(), g.link) : '';
  c.innerHTML = `<div class="card"><h3 style="margin-top:0">Página de vagas</h3>
      <div class="rc-chk"><label><input type="checkbox" id="p-ativo" ${g.ativo ? 'checked' : ''}> Página pública de vagas ligada</label><label><input type="checkbox" id="p-esp" ${g.espontanea ? 'checked' : ''}> Aceitar ficha sem vaga (banco de talentos)</label></div>
      <div style="margin-top:8px">${url ? `<div class="small muted">Endereço da página (o mesmo vai para o site institucional)</div><div class="rc-cod" id="p-url">${esc(url)}</div>` : '<span class="small muted">O endereço aparece aqui depois de gerar.</span>'}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">${url ? `<button class="btn ghost" id="p-cp">Copiar</button><a class="btn ghost" target="_blank" rel="noopener" href="${esc(url)}">Abrir</a>` : ''}<button class="btn ghost" id="p-gerar">${url ? 'Gerar novo endereço' : 'Gerar o endereço'}</button></div></div>
      <div class="rc-g" style="margin-top:10px"><label class="c3">Título da página<input id="p-titulo" maxlength="80" value="${esc(g.titulo || '')}" placeholder="Trabalhe conosco"></label>
        <label class="c6">Apresentação da empresa ao candidato<textarea id="p-apres" rows="2" maxlength="1500">${esc(g.apresentacao || '')}</textarea></label>
        <label class="c6">Aviso de privacidade (o candidato precisa aceitar)<textarea id="p-priv" rows="4" maxlength="2000">${esc(g.privacidade ?? R.AVISO_PADRAO)}</textarea></label></div>
      <p class="small muted" style="margin:4px 0 0">Revise o aviso com o responsável pela LGPD. A ficha não pede data de nascimento, sexo, estado civil, foto nem endereço completo.</p>
      <h3 class="rc-sec">Triagem</h3>
      <div class="rc-chk"><label><input type="checkbox" id="p-ia" ${g.ia_ativa ? 'checked' : ''}> Triagem apoiada por IA (mede a aderência aos requisitos; não reprova)</label>
        <label title="Na lista, o candidato aparece pelo número. O nome e o contato aparecem ao abrir a ficha."><input type="checkbox" id="p-cega" ${g.triagem_cega ? 'checked' : ''}> Triagem às cegas na lista</label></div>
      <div class="rc-g" style="margin-top:8px"><label class="c2">Modelo da IA<select id="p-modelo">${MODELOS.map(([k, t]) => `<option value="${k}" ${g.modelo === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="c2" title="Protege o custo: passou disso, a análise só roda quando a equipe pedir no dia seguinte.">Triagens com IA por dia (máx.)<input id="p-lia" type="number" min="0" max="10000" value="${g.limite_ia_dia}"></label>
        <label class="c2" title="Inscrições pela página em uma hora, somando todas as vagas. Protege contra abuso.">Inscrições por hora (máx.)<input id="p-lh" type="number" min="1" max="2000" value="${g.limite_hora}"></label>
        <label class="c2" title="Ficha sem movimento por este prazo é apagada sozinha, com o currículo. Quem foi contratado não é apagado.">Guardar as fichas por (dias)<input id="p-gd" type="number" min="30" max="3650" value="${g.guardar_dias}"></label></div>
      <h3 class="rc-sec">Avisos ao candidato</h3>
      <div class="rc-chk"><label><input type="checkbox" id="p-ae" ${g.avisar_email ? 'checked' : ''}> Por e-mail</label><label><input type="checkbox" id="p-aw" ${g.avisar_whatsapp ? 'checked' : ''}> Por WhatsApp (só para quem aceitou na ficha)</label></div>
      <p class="small ${g.email_ligado ? 'muted' : 'neg'}" style="margin:4px 0 0">${g.email_ligado ? 'O e-mail da empresa está ligado.' : 'O e-mail da empresa não está ligado (Central de Integrações): os avisos ficam na fila até ligar.'}</p>
      <p class="small ${g.whatsapp_ligado ? 'muted' : 'neg'}" style="margin:2px 0 0">${g.whatsapp_ligado ? 'O WhatsApp oficial está ligado.' : 'O WhatsApp oficial não está ligado.'} O aviso usa o modelo <code>recrutamento_aviso</code>, que precisa estar aprovado na Meta.</p>
      <div style="margin-top:12px;text-align:right"><button class="btn" id="p-ok">Salvar parâmetros</button></div></div>
    <div class="card" style="margin-top:12px"><div class="toolbar"><h3 style="margin:0">Etapas do processo</h3><span class="spacer"></span><button class="btn ghost" id="p-net">+ Etapa</button></div>
      <p class="small muted">O texto de aviso é enviado ao candidato quando ele entra na etapa. Em branco, a etapa não avisa. Use {{vaga}} e {{candidato}} no texto.</p>
      <div class="table-wrap"><table><thead><tr><th>Ordem</th><th>Etapa</th><th>Tipo</th><th>Aviso ao candidato</th><th></th></tr></thead><tbody>${g.etapas.map(e => `<tr class="${e.ativo ? '' : 'muted'}"><td>${e.ordem}</td><td>${esc(e.nome)}${e.ativo ? '' : ' (inativa)'}${e.gestor ? ' <span class="badge">gestor avalia</span>' : ''}</td>
        <td>${{ inicio: 'Entrada', andamento: 'Em andamento', contratado: 'Contratado', reprovado: 'Não aprovado', desistente: 'Desistência' }[e.tipo]}</td><td class="wrap small">${esc(e.aviso || '—')}</td><td><button class="btn ghost" data-et="${e.id}">Editar</button></td></tr>`).join('')}</tbody></table></div></div>`;
  $('#p-cp', c) && ($('#p-cp', c).onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Endereço copiado.'); } catch { toast('Selecione o endereço e copie.', true); } });
  $('#p-gerar', c).onclick = async () => { if (url && !confirm('Gerar um novo endereço? O atual deixa de funcionar na hora, em todos os lugares onde foi publicado.')) return;
    try { await rpc('recr_link_gerar', { p_empresa: state.empresa.id }); toast('Endereço gerado.'); await recarregar(root); } catch (e) { fail(e); } };
  $('#p-ok', c).onclick = async () => {
    const n = (id) => parseInt($('#p-' + id, c).value, 10), p = { ativo: $('#p-ativo', c).checked, espontanea: $('#p-esp', c).checked, titulo: $('#p-titulo', c).value, apresentacao: $('#p-apres', c).value, privacidade: $('#p-priv', c).value,
      ia_ativa: $('#p-ia', c).checked, triagem_cega: $('#p-cega', c).checked, modelo: $('#p-modelo', c).value, limite_ia_dia: n('lia'), limite_hora: n('lh'), guardar_dias: n('gd'), avisar_email: $('#p-ae', c).checked, avisar_whatsapp: $('#p-aw', c).checked };
    if (p.ativo && !g.link) return toast('Gere o endereço da página antes de ligar.', true);
    if (p.ativo && !p.privacidade.trim()) return toast('Escreva o aviso de privacidade antes de ligar a página.', true);
    if (!(p.limite_ia_dia >= 0 && p.limite_ia_dia <= 10000) || !(p.limite_hora >= 1 && p.limite_hora <= 2000) || !(p.guardar_dias >= 30 && p.guardar_dias <= 3650)) return toast('Confira os limites e o prazo de guarda (30 a 3.650 dias).', true);
    try { await rpc('recr_config_salvar', { p_empresa: state.empresa.id, p }); toast('Parâmetros salvos.'); await recarregar(root); } catch (e) { fail(e); }
  };
  const etapa = (e) => modal({ title: e ? 'Etapa' : 'Nova etapa', narrow: true,
    body: `<div class="rc-g"><label class="c4">Nome *<input id="e-nome" maxlength="40" value="${esc(e?.nome || '')}"></label><label class="c2">Ordem<input id="e-ordem" type="number" value="${e?.ordem ?? 60}"></label>
      <label class="c6">Aviso ao candidato ao entrar nesta etapa<textarea id="e-aviso" rows="3" maxlength="600" placeholder="Em branco: não avisa">${esc(e?.aviso || '')}</textarea></label>
      ${!e || e.tipo === 'andamento' ? `<label class="c6" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="e-ativo" ${e?.ativo === false ? '' : 'checked'}> Ativa</label>
        <label class="c6" style="flex-direction:row;align-items:center;gap:8px" title="Enquanto o candidato está nesta etapa, o gestor da vaga vê a ficha (sem contato nem pretensão) e registra a avaliação dele."><input type="checkbox" id="e-gestor" ${e?.gestor ? 'checked' : ''}> O gestor do setor avalia nesta etapa</label>` : ''}</div>`,
    foot: '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="e-ok">Salvar</button>',
    onMount: (m, fechar) => { $('#e-ok', m).onclick = async () => { const nome = $('#e-nome', m).value.trim(); if (nome.length < 2) return toast('Informe o nome da etapa.', true);
      try { const id = await rpc('recr_etapa_salvar', { p_empresa: state.empresa.id, p_id: e?.id || null, p: { nome, ordem: $('#e-ordem', m).value, aviso: $('#e-aviso', m).value, ativo: $('#e-ativo', m) ? $('#e-ativo', m).checked : true } });
        if ($('#e-gestor', m) && $('#e-gestor', m).checked !== !!e?.gestor) await rpc('recr_etapa_gestor', { p_etapa: id, p_gestor: $('#e-gestor', m).checked });
        fechar(); await recarregar(root); } catch (er) { fail(er); } }; } });
  $('#p-net', c).onclick = () => etapa(null);
  $$('[data-et]', c).forEach(b => { b.onclick = () => etapa(g.etapas.find(x => x.id === b.dataset.et)); });
}
