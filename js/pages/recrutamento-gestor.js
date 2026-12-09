// Avaliar candidatos (RHT010) — SQL 215, 09/12/2026. Recrutamento, etapa 2.
// Renan: "interessante se além do RH o gestor do setor em uma segunda etapa". O gestor da vaga não precisa da área RH: ele só enxerga os
// candidatos das vagas dele que o RH colocou em uma etapa marcada como "do gestor", sem telefone, e-mail nem pretensão, e registra a
// avaliação pelo roteiro da vaga (notas de 1 a 5), a recomendação e o parecer. Quem muda a etapa continua sendo o RH.
import { sb, state, q } from '../lib/data.js';
import { $, $$, esc, toast, fail, modal } from '../lib/ui.js';
import * as R from '../lib/recrutamento.js';

export const title = 'Avaliar candidatos';
const rpc = (f, a) => q(sb.rpc(f, a));
const selo = (par) => (par ? `<span class="badge ${par[1] || ''}">${esc(par[0])}</span>` : '');

export async function render(root) {
  root.innerHTML = '<div class="loading">Carregando…</div>';
  let F; try { F = await rpc('recr_gestor_fila', { p_empresa: state.empresa.id }); }
  catch (e) { console.error(e); root.innerHTML = `<div class="card"><div class="empty">${/recr_gestor_fila/.test(e.message || '') ? 'Esta tela precisa do SQL 215.' : 'Não foi possível abrir as avaliações. ' + esc(e.message || '')}</div></div>`; return; }
  const pend = F.candidatos.filter(c => !c.avaliada), feitas = F.candidatos.filter(c => c.avaliada);
  const linha = (c) => `<div class="ag-c" data-c="${c.id}"><div><b>${esc(c.nome)}</b> <span class="muted small">nº ${c.numero} · ${esc(R.rotulo(R.ESCOLARIDADES, c.escolaridade))}</span>
      <div class="small muted">Vaga nº ${c.vaga_numero} · ${esc(c.vaga)}</div></div>
      <div>${selo(R.seloNota(c))}${c.nota_rh ? ` <span class="badge">RH: ${c.nota_rh}/5</span>` : ''}${c.avaliada ? ` ${selo(R.RECOMENDACOES[c.recomendacao])} <span class="badge">Sua média ${R.notaBR(c.media)}</span>` : ' <span class="badge negoc">Aguardando você</span>'}</div></div>`;
  root.innerHTML = `<style>.ag-c{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--border);cursor:pointer;flex-wrap:wrap}.ag-c:hover{background:var(--primary-soft)}
      .ag-g{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px 10px}.ag-g label{display:flex;flex-direction:column;gap:4px;font-size:13px}.ag-g .c2{grid-column:span 2}.ag-g .c6{grid-column:span 6}
      @media(max-width:760px){.ag-g label{grid-column:span 6!important}}.ag-sec{margin:14px 0 6px;font-size:14px}.ag-fx{display:flex;gap:16px;flex-wrap:wrap;font-size:13px}.ag-fx b{display:block;font-size:14px}
      .ag-n{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);flex-wrap:wrap}.ag-n select{min-width:150px}</style>
    <div class="mm-topo"><div><h2 style="margin:0">Avaliar candidatos</h2><div class="muted small">Os finalistas das vagas em que você é o gestor. O RH envia, você avalia pelo roteiro da vaga, e o RH segue com o processo.</div></div></div>
    <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="kpi"><div class="k-label">Aguardando você</div><div class="k-value">${pend.length}</div><div class="k-sub">candidato(s) para avaliar</div></div>
      <div class="kpi"><div class="k-label">Já avaliados</div><div class="k-value">${feitas.length}</div><div class="k-sub">ainda nesta etapa</div></div>
      <div class="kpi"><div class="k-label">Entrevistas</div><div class="k-value">${F.entrevistas.length}</div><div class="k-sub">marcadas com você</div></div></div>
    ${F.entrevistas.length ? `<div class="card" style="margin-top:12px"><h3 style="margin-top:0">Próximas entrevistas</h3><div class="table-wrap"><table><tbody>${F.entrevistas.map(n => `<tr><td style="white-space:nowrap"><b>${esc(R.quandoBR(n.quando))}</b> <span class="muted small">${n.duracao} min</span></td>
        <td><b>${esc(n.candidato)}</b><div class="small muted">nº ${n.numero} · ${esc(n.vaga)}</div></td><td>${esc(R.rotulo(R.MODOS, n.modo))}${n.local ? `<div class="small muted wrap">${esc(n.local)}</div>` : ''}</td>
        <td>${n.entrevistador === state.user?.id ? `<button class="btn ghost" data-er="${n.id}">Registrar o resultado</button>` : `<span class="small muted">${esc(n.entrevistador_nome || '')}</span>`}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
    <div class="card" style="margin-top:12px;padding:12px 0 0"><h3 style="margin:0 0 6px;padding:0 12px">Para avaliar <span class="muted small">${pend.length}</span></h3>${pend.map(linha).join('') || '<div class="empty" style="padding:14px">Nenhum candidato aguardando a sua avaliação.</div>'}</div>
    ${feitas.length ? `<div class="card" style="margin-top:12px;padding:12px 0 0"><h3 style="margin:0 0 6px;padding:0 12px">Avaliados <span class="muted small">${feitas.length}</span></h3>${feitas.map(linha).join('')}</div>` : ''}`;
  $$('[data-c]', root).forEach(el => { el.onclick = () => abrir(root, el.dataset.c); });
  $$('[data-er]', root).forEach(b => { b.onclick = () => resultado(root, F.entrevistas.find(n => n.id === b.dataset.er)); });
}

function resultado(root, n) {
  modal({ title: 'Resultado da entrevista', narrow: true,
    body: `<p class="small muted" style="margin-top:0">${esc(n.candidato)} · ${esc(R.quandoBR(n.quando, { ano: true }))}</p>
      <div class="ag-g"><label class="c6">O que aconteceu<select id="r-sit"><option value="realizada">Realizada</option><option value="faltou">O candidato não compareceu</option></select></label>
        <label class="c6">Observação<input id="r-obs" maxlength="600"></label></div><p class="small muted" style="margin:6px 0 0">Para cancelar ou remarcar, fale com o RH.</p>`,
    foot: '<button class="btn ghost" data-close>Voltar</button><button class="btn" id="r-ok">Registrar</button>',
    onMount: (m, fechar) => { $('#r-ok', m).onclick = async () => {
      try { await rpc('recr_entrevista_situacao', { p_id: n.id, p_situacao: $('#r-sit', m).value, p_obs: $('#r-obs', m).value, p_avisar: false }); fechar(); toast('Registrado.'); render(root); } catch (e) { fail(e); } }; } });
}

async function abrir(root, id) {
  let D; try { D = await rpc('recr_gestor_candidatura', { p_id: id }); } catch (e) { return fail(e); }
  const p = D.candidato, ia = D.ia, rot = D.vaga.roteiro || [], minha = D.minha, nota = (rid) => (minha?.notas || []).find(n => n.id === rid)?.nota;
  const campo = (r, x) => `<div><span class="muted small">${r}</span><b>${x || '—'}</b></div>`;
  const ops = (v) => `<option value="">Nota</option>${[[1, '1 · Muito abaixo'], [2, '2 · Abaixo'], [3, '3 · Atende'], [4, '4 · Acima'], [5, '5 · Muito acima']].map(([n, t]) => `<option value="${n}" ${+v === n ? 'selected' : ''}>${t}</option>`).join('')}`;
  const resp = (D.vaga.perguntas || []).map(qq => { const r = D.respostas?.[qq.id]; return `<tr><td class="wrap">${esc(qq.texto)}</td><td class="wrap">${esc(r === 'sim' ? 'Sim' : r === 'nao' ? 'Não' : r ?? '—')}</td></tr>`; }).join('');
  const m = modal({ title: `${p.nome} · candidatura nº ${D.numero}`, wide: true,
    body: `<div class="small muted">Vaga nº ${D.vaga.numero} · ${esc(D.vaga.titulo)}${D.vaga.setor ? ' · ' + esc(D.vaga.setor) : ''}</div>
      <h3 class="ag-sec">Aderência aos requisitos ${selo(R.seloNota(D))}</h3>
      ${ia ? `<p style="margin:0 0 8px">${esc(ia.resumo || '')}</p><div class="table-wrap"><table><thead><tr><th>Requisito</th><th>Avaliação</th><th>Em que se baseia</th></tr></thead><tbody>${(ia.aderencia || []).map(a => `<tr><td class="wrap">${esc(a.texto)}</td><td>${selo(R.ATENDE[a.atende] || R.ATENDE.sem_informacao)}</td><td class="wrap small">${esc(a.evidencia || '')}</td></tr>`).join('')}</tbody></table></div>
        ${(ia.pontos_atencao || []).length ? `<p class="small" style="margin:8px 0 0"><b>Confirmar na entrevista:</b> ${ia.pontos_atencao.map(esc).join(' · ')}</p>` : ''}
        <p class="small muted" style="margin:6px 0 0">Análise feita por IA, como apoio. A sua avaliação é independente dela.</p>` : '<p class="small muted" style="margin:0">Sem análise da IA para esta candidatura.</p>'}
      ${D.parecer ? `<h3 class="ag-sec">Parecer do RH</h3><p style="margin:0">${D.nota_rh ? `<b>${D.nota_rh} de 5.</b> ` : ''}${esc(D.parecer)}</p>` : ''}
      <h3 class="ag-sec">Ficha</h3>
      <div class="ag-fx">${campo('Cidade', esc([p.cidade, p.uf].filter(Boolean).join(' / ')))}${campo('Escolaridade', esc(R.rotulo(R.ESCOLARIDADES, p.escolaridade)) + (p.curso ? ' · ' + esc(p.curso) : ''))}${campo('Experiência informada', R.tempoTexto(R.mesesExperiencia(p.experiencias)))}
        ${campo('Turnos', esc((p.turnos || []).map(t => R.rotulo(R.TURNOS, t)).join(', ')))}${campo('Pode começar', esc(R.rotulo(R.INICIOS, p.inicio)))}${campo('CNH', esc(R.rotulo(R.CNHS, p.cnh)))}</div>
      ${p.cursos ? `<p class="small" style="margin:8px 0 0"><b>Cursos e certificados:</b> ${esc(p.cursos)}</p>` : ''}${p.resumo ? `<p class="small" style="margin:4px 0 0"><b>Sobre o candidato:</b> ${esc(p.resumo)}</p>` : ''}
      ${(p.experiencias || []).length ? `<div class="table-wrap" style="margin-top:8px"><table><thead><tr><th>Empresa</th><th>Cargo</th><th>Período</th><th>Atividades</th></tr></thead><tbody>${p.experiencias.map(e => `<tr><td>${esc(e.empresa)}</td><td>${esc(e.cargo || '')}</td><td style="white-space:nowrap">${esc(R.periodo(e))}</td><td class="wrap small">${esc(e.atividades || '')}</td></tr>`).join('')}</tbody></table></div>` : ''}
      <div style="margin-top:8px">${p.curriculo_path ? `<button class="btn ghost" id="g-cv">Abrir o currículo (${esc(p.curriculo_nome || 'arquivo')})</button>` : '<span class="small muted">Sem currículo em arquivo.</span>'}</div>
      ${resp ? `<h3 class="ag-sec">Perguntas da vaga</h3><div class="table-wrap"><table><tbody>${resp}</tbody></table></div>` : ''}
      ${(D.entrevistas || []).length ? `<h3 class="ag-sec">Entrevistas</h3><p class="small" style="margin:0">${D.entrevistas.map(n => `${esc(R.quandoBR(n.quando, { ano: true }))} · ${esc(R.rotulo(R.MODOS, n.modo))} · ${R.SITUACOES_ENTREVISTA[n.situacao][0].toLowerCase()}`).join('<br>')}</p>` : ''}
      <h3 class="ag-sec">A sua avaliação${minha ? ` <span class="muted small">registrada, média ${R.notaBR(minha.media)}</span>` : ''}</h3>
      ${rot.length ? rot.map(r => `<div class="ag-n"><span>${esc(r.texto)}</span><select data-n="${esc(r.id)}">${ops(nota(r.id))}</select></div>`).join('') : `<div class="ag-n"><span>Nota geral</span><select id="g-geral">${ops(nota('geral'))}</select></div>`}
      <div class="ag-g" style="margin-top:10px"><label class="c2">Recomendação *<select id="g-rec"><option value="">Escolha</option>${Object.entries(R.RECOMENDACOES).map(([k, [t]]) => `<option value="${k}" ${minha?.recomendacao === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="c6" style="grid-column:span 4">Parecer *<textarea id="g-par" rows="3" maxlength="2000" placeholder="O que pesou a favor e contra, com fatos da entrevista e da ficha">${esc(minha?.parecer || '')}</textarea></label></div>
      <p class="small muted" style="margin:6px 0 0">Avalie pelo que a função exige. Idade, sexo, estado civil, filhos, religião, aparência e local de moradia não são critério. A sua avaliação fica registrada com o seu nome.</p>`,
    foot: `<button class="btn ghost" data-close>Fechar</button><button class="btn" id="g-ok">${minha ? 'Atualizar a avaliação' : 'Registrar a avaliação'}</button>` });
  const el = m.el;
  $('#g-cv', el) && ($('#g-cv', el).onclick = async () => { try { const { data, error } = await sb.storage.from('recrutamento').createSignedUrl(p.curriculo_path, 120); if (error) throw error; window.open(data.signedUrl, '_blank', 'noopener'); } catch (e) { fail(e); } });
  $('#g-ok', el).onclick = async () => {
    const a = { notas: Object.fromEntries($$('[data-n]', el).map(s => [s.dataset.n, s.value])), nota_geral: $('#g-geral', el)?.value || '', recomendacao: $('#g-rec', el).value, parecer: $('#g-par', el).value.trim() };
    const erro = R.validarAvaliacao(a, rot); if (erro) return toast(erro, true);
    try { await rpc('recr_avaliar', { p_candidatura: D.id, p: a }); m.close(); toast('Avaliação registrada. O RH já pode ver.'); render(root); } catch (e) { fail(e); }
  };
}
