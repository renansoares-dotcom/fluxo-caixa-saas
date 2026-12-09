// Página pública de vagas (Recrutamento, SQL 214): o candidato abre vagas.html?l=<link da empresa>, sem login, vê as vagas abertas,
// preenche a ficha pelo celular e, se quiser, anexa o currículo. Parâmetros do endereço: v = número da vaga, o = canal de origem, i = código de quem indicou.
// Tudo passa por funções do banco que só aceitam o link da empresa (recr_pub_abrir / recr_pub_vaga / recr_pub_inscrever); o currículo vai
// para a função de borda "recrutamento" com a chave de envio devolvida na inscrição. A ficha não pede data de nascimento, sexo,
// estado civil, foto nem endereço completo.
import { createClient } from '../vendor/supabase-2.117.2.esm.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { $, $$, esc, toast } from './lib/ui.js';
import { LINK_OK, ESCOLARIDADES, TURNOS, INICIOS, CNHS, CONTRATOS, rotulo, validarFicha, validarArquivo, soTelefone, emBase64 } from './lib/recrutamento.js';

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const q = async (p) => { const { data, error } = await p; if (error) throw error; return data; };
const par = new URLSearchParams(location.search), link = par.get('l') || '', origem = (par.get('o') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30), indicacao = /^[0-9a-f]{10}$/.test(par.get('i') || '') ? par.get('i') : '';
const main = $('#vg-main');
let C = null;
const UFS = ['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'];
const fora = (t, d) => { main.innerHTML = `<div class="card"><h2 style="margin-top:0">${t}</h2><p>${d}</p></div>`; };
const dataBR = (d) => (d ? d.split('-').reverse().join('/') : '');
const tags = (v) => `<div class="vg-tags">${[v.setor, v.local, rotulo(CONTRATOS, v.contrato), v.turno, v.quantidade > 1 ? `${v.quantidade} vagas` : '', v.prazo ? `até ${dataBR(v.prazo)}` : ''].filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('')}</div>`;
const ir = (v) => { const p = new URLSearchParams(location.search); if (v) p.set('v', v); else p.delete('v'); history.pushState(null, '', '?' + p); rota(); };

async function iniciar() {
  if (!LINK_OK(link)) return fora('Link inválido', 'Confira se o endereço foi copiado inteiro.');
  try { C = await q(sb.rpc('recr_pub_abrir', { p_link: link })); } catch { return fora('Não foi possível abrir', 'Verifique a sua conexão e tente de novo.'); }
  if (C.erro) return fora('Página indisponível', 'Esta página de vagas não está ativa no momento.');
  $('#vg-tit').textContent = C.titulo; $('#vg-emp').textContent = C.empresa || ''; document.title = `${C.titulo} — ${C.empresa}`;
  addEventListener('popstate', rota);
  rota();
}
function rota() {
  const v = new URLSearchParams(location.search).get('v');
  scrollTo(0, 0);
  if (v === 'banco' && C.espontanea) return ficha(null);
  if (/^\d{1,9}$/.test(v || '')) return vaga(+v);
  lista();
}

function lista() {
  main.innerHTML = `${C.apresentacao ? `<div class="card" style="margin-bottom:12px"><p class="vg-txt">${esc(C.apresentacao)}</p></div>` : ''}
    <h2 style="margin-top:4px">Vagas abertas</h2>
    ${C.vagas.length ? C.vagas.map(v => `<a class="vg-vaga" data-v="${v.numero}" href="?${esc(new URLSearchParams({ ...Object.fromEntries(par), v: v.numero }).toString())}"><h3>${esc(v.titulo)}</h3>${tags(v)}</a>`).join('')
      : '<div class="card"><p style="margin:0">No momento não há vagas abertas.</p></div>'}
    ${C.espontanea ? `<div class="card" style="margin-top:14px"><b>Não achou a sua vaga?</b><p class="small muted" style="margin:4px 0 10px">Deixe a sua ficha no nosso banco de talentos. Quando surgir uma vaga com o seu perfil, entramos em contato.</p><button class="btn" id="vg-banco">Cadastrar a minha ficha</button></div>` : ''}`;
  $$('.vg-vaga', main).forEach(a => { a.onclick = (ev) => { ev.preventDefault(); ir(a.dataset.v); }; });
  $('#vg-banco') && ($('#vg-banco').onclick = () => ir('banco'));
}

async function vaga(n) {
  main.innerHTML = '<div class="loading">Carregando…</div>';
  let V; try { V = await q(sb.rpc('recr_pub_vaga', { p_link: link, p_numero: n })); } catch { return fora('Não foi possível abrir', 'Verifique a sua conexão e tente de novo.'); }
  if (V.erro) { main.innerHTML = '<div class="card"><h2 style="margin-top:0">Vaga encerrada</h2><p>Esta vaga não está mais recebendo inscrições.</p><button class="btn" id="vg-v">Ver as vagas abertas</button></div>'; $('#vg-v').onclick = () => ir(null); return; }
  const bloco = (t, x) => (x ? `<h2>${t}</h2><p class="vg-txt">${esc(x)}</p>` : '');
  const ob = V.requisitos.filter(r => r.tipo !== 'desejavel'), de = V.requisitos.filter(r => r.tipo === 'desejavel');
  main.innerHTML = `<a href="#" id="vg-v" class="small">← Todas as vagas</a>
    <div class="card" style="margin-top:8px"><h2 style="margin:0 0 6px;font-size:19px">${esc(V.titulo)}</h2>${tags(V)}
      ${V.salario ? `<p class="small" style="margin:8px 0 0"><b>Remuneração:</b> ${esc(V.salario)}</p>` : ''}
      ${bloco('Sobre a vaga', V.descricao)}${bloco('Atividades', V.atividades)}
      ${ob.length ? `<h2>Requisitos</h2><ul style="margin:0;padding-left:18px">${ob.map(r => `<li>${esc(r.texto)}</li>`).join('')}</ul>` : ''}
      ${de.length ? `<h2>Diferenciais</h2><ul style="margin:0;padding-left:18px">${de.map(r => `<li>${esc(r.texto)}</li>`).join('')}</ul>` : ''}
      ${bloco('Benefícios', V.beneficios)}
      <div style="margin-top:16px"><button class="btn" id="vg-ins">Quero me candidatar</button></div></div>`;
  $('#vg-v').onclick = (ev) => { ev.preventDefault(); ir(null); };
  $('#vg-ins').onclick = () => ficha(V);
}

const opcoes = (L, sel = '') => L.map(([v, t]) => `<option value="${v}" ${sel === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
const expHtml = (i) => `<div class="vg-exp" data-exp="${i}"><div class="vg-g"><label>Empresa<input data-e="empresa" maxlength="100"></label><label>Cargo ou função<input data-e="cargo" maxlength="100"></label>
    <label>Entrada (mês e ano)<input type="month" data-e="inicio"></label><label>Saída (em branco se é o emprego atual)<input type="month" data-e="fim"></label></div>
    <label>O que você fazia<textarea data-e="atividades" rows="2" maxlength="500"></textarea></label></div>`;

function ficha(V) {
  scrollTo(0, 0);
  main.innerHTML = `<a href="#" id="vg-v" class="small">← ${V ? 'Voltar para a vaga' : 'Todas as vagas'}</a>
    <div class="card" style="margin-top:8px"><h2 style="margin:0;font-size:18px">${V ? 'Candidatura: ' + esc(V.titulo) : 'Banco de talentos'}</h2>
      <p class="small muted" style="margin:4px 0 0">Preencha a ficha. Leva poucos minutos e pode ser feita pelo celular. O currículo em arquivo é opcional.</p>
      <h2>Seus dados</h2>
      <label>Nome completo<input id="f-nome" maxlength="100" autocomplete="name"></label>
      <div class="vg-g"><label>Telefone com DDD<input id="f-telefone" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="(81) 99999-0000"></label><label>E-mail<input id="f-email" type="email" maxlength="120" autocomplete="email"></label>
        <label>Cidade<input id="f-cidade" maxlength="80" autocomplete="address-level2"></label><label>Estado<select id="f-uf"><option value="">—</option>${UFS.map(u => `<option>${u}</option>`).join('')}</select></label></div>
      <label class="chk"><input type="checkbox" id="f-wa"> Aceito receber os avisos desta candidatura pelo WhatsApp.</label>
      <h2>Formação</h2>
      <div class="vg-g"><label>Escolaridade<select id="f-escolaridade"><option value="">Escolha</option>${opcoes(ESCOLARIDADES)}</select></label><label>Curso (técnico ou superior, se tiver)<input id="f-curso" maxlength="120"></label></div>
      <label>Outros cursos e certificados<textarea id="f-cursos" rows="2" maxlength="600" placeholder="Ex.: NR-12, operador de empilhadeira, Excel"></textarea></label>
      <h2>Experiência</h2><p class="small muted" style="margin:0">Comece pela mais recente. Se é o seu primeiro emprego, deixe em branco.</p>
      <div id="f-exps">${expHtml(0)}</div><div style="margin-top:8px"><button class="btn ghost" id="f-mais" type="button">+ Outra experiência</button></div>
      <h2>Disponibilidade</h2>
      <div class="small" style="margin-bottom:2px">Turnos em que você pode trabalhar</div>${TURNOS.map(([v, t]) => `<label class="chk"><input type="checkbox" class="f-turno" value="${v}"> ${t}</label>`).join('')}
      <div class="vg-g"><label>Quando pode começar<select id="f-inicio"><option value="">—</option>${opcoes(INICIOS)}</select></label><label>Habilitação (CNH)<select id="f-cnh"><option value="">—</option>${opcoes(CNHS)}</select></label>
        <label>Pretensão salarial (opcional)<input id="f-pretensao" inputmode="decimal" maxlength="12" placeholder="Ex.: 2500,00"></label></div>
      <label>Fale um pouco sobre você (opcional)<textarea id="f-resumo" rows="3" maxlength="1500"></textarea></label>
      ${V && V.perguntas.length ? `<h2>Perguntas da vaga</h2>${V.perguntas.map(p => `<label>${esc(p.texto)}${p.tipo === 'sim_nao' ? `<select data-p="${esc(p.id)}"><option value="">Escolha</option><option value="sim">Sim</option><option value="nao">Não</option></select>`
        : p.tipo === 'opcao' ? `<select data-p="${esc(p.id)}"><option value="">Escolha</option>${p.opcoes.map(o => `<option>${esc(o)}</option>`).join('')}</select>` : `<textarea data-p="${esc(p.id)}" rows="2" maxlength="600"></textarea>`}</label>`).join('')}` : ''}
      <h2>Currículo (opcional)</h2><label>PDF ou foto, até 5 MB<input type="file" id="f-arq" accept="application/pdf,image/png,image/jpeg"></label>
      <div class="vg-aviso"><b>Aviso de privacidade</b>\n${esc(C.privacidade || '')}</div>
      <label class="chk"><input type="checkbox" id="f-aceite"> Li e aceito o aviso de privacidade.</label>
      <label class="chk"><input type="checkbox" id="f-banco" ${V ? '' : 'checked'}> Autorizo a empresa a guardar a minha ficha no banco de talentos e a me procurar para outras vagas.</label>
      <div style="margin-top:16px;text-align:right"><button class="btn" id="f-ok">${V ? 'Enviar a candidatura' : 'Enviar a ficha'}</button></div></div>`;
  $('#vg-v').onclick = (ev) => { ev.preventDefault(); if (V) vaga(V.numero); else ir(null); };
  $('#f-mais').onclick = () => { const n = $$('[data-exp]', main).length; if (n >= 5) return toast('Informe até 5 experiências.', true); $('#f-exps').insertAdjacentHTML('beforeend', expHtml(n)); };
  $('#f-ok').onclick = () => enviar(V);
}

async function enviar(V) {
  const v = (id) => $('#' + id).value.trim();
  const f = { nome: v('f-nome'), email: v('f-email'), telefone: v('f-telefone'), whatsapp_ok: $('#f-wa').checked, cidade: v('f-cidade'), uf: v('f-uf'), escolaridade: v('f-escolaridade'), curso: v('f-curso'), cursos: v('f-cursos'),
    experiencias: $$('[data-exp]', main).map(x => Object.fromEntries($$('[data-e]', x).map(i => [i.dataset.e, i.value.trim()]))).filter(e => e.empresa),
    turnos: $$('.f-turno:checked', main).map(i => i.value), inicio: v('f-inicio'), cnh: v('f-cnh'), pretensao: v('f-pretensao'), resumo: v('f-resumo') };
  const respostas = Object.fromEntries($$('[data-p]', main).map(i => [i.dataset.p, i.value.trim()]));
  const aceite = $('#f-aceite').checked, banco = $('#f-banco').checked, arq = $('#f-arq').files[0] || null;
  const erro = validarFicha(f, { perguntas: V ? V.perguntas : [], respostas, temVaga: !!V, aceite, banco }) || validarArquivo(arq);
  if (erro) return toast(erro, true);
  const b = $('#f-ok'); b.disabled = true; b.textContent = 'Enviando…';
  try {
    const dados = { p_link: link, p_numero: V ? V.numero : null, p: { ...f, telefone: soTelefone(f.telefone) }, p_respostas: respostas, p_aceite: aceite, p_banco: banco, p_origem: origem || null };
    const r = await q(indicacao ? sb.rpc('recr_pub_inscrever_ind', { ...dados, p_indicacao: indicacao }) : sb.rpc('recr_pub_inscrever', dados));   // i = código de quem indicou (SQL 215)
    let semArquivo = '';
    try {   // o currículo e a triagem seguem depois da inscrição: se falharem, a ficha já está gravada
      const corpo = arq ? { acao: 'curriculo', envio: r.envio, nome: arq.name, tipo: arq.type, dados: await emBase64(arq) } : { acao: 'triar', envio: r.envio };
      const { data, error } = await sb.functions.invoke('recrutamento', { body: corpo });
      if (arq && (error || data?.erro)) semArquivo = data?.erro || 'O currículo não pôde ser enviado agora.';
    } catch { if (arq) semArquivo = 'O currículo não pôde ser enviado agora.'; }
    scrollTo(0, 0);
    main.innerHTML = `<div class="vg-ok"><b>${V ? 'Candidatura recebida' : 'Ficha recebida'}${r.numero ? ` · nº ${r.numero}` : ''}</b>
      <p style="margin:6px 0 0">${V ? `Recebemos a sua candidatura para a vaga ${esc(V.titulo)}.` : 'A sua ficha está no nosso banco de talentos.'} Os próximos passos chegam ${f.email ? 'por e-mail' : ''}${f.email && f.whatsapp_ok ? ' e ' : ''}${f.whatsapp_ok ? 'pelo WhatsApp' : ''}${!f.email && !f.whatsapp_ok ? 'pelo contato informado' : ''}.</p></div>
      ${semArquivo ? `<div class="card" style="margin-top:10px"><p style="margin:0" class="small">${esc(semArquivo)} A sua inscrição vale sem o arquivo.</p></div>` : ''}
      <div style="margin-top:14px"><button class="btn ghost" id="vg-v">Ver as vagas abertas</button></div>`;
    $('#vg-v').onclick = () => ir(null);
  } catch (err) { toast(err.message || 'Não foi possível enviar.', true); b.disabled = false; b.textContent = V ? 'Enviar a candidatura' : 'Enviar a ficha'; }
}
iniciar();
