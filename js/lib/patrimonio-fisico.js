// Patrimônio físico e descarte (SQL 205, 02/12/2026) — regras puras, sem acesso ao banco (tests/patrimonio-fisico.test.js).
// Pedido do Renan: no inventário do almoxarifado, etiquetar equipamentos e máquinas, "principalmente equipamento quebrado
// ou sucateado até acharmos alguma forma de descartes". O bem usa o mesmo cadastro e a mesma plaqueta do Ativo
// Imobilizado; aqui fica só o lado físico: estado, fila de descarte, destino, aprovação e a etiqueta.

export const ESTADOS = { bom: ['Bom', 'pos'], regular: ['Regular', ''], ruim: ['Ruim', 'warn'], quebrado: ['Quebrado', 'neg'], sucata: ['Sucata', 'neg'] };
export const DESTINOS = { a_definir: 'A definir', consertar: 'Consertar', vender: 'Vender', doar: 'Doar', descartar: 'Descartar' };
/** destino de saída → tipo da baixa do imobilizado (af_baixar) */
export const DESTINO_BAIXA = { vender: 'venda', doar: 'doacao', descartar: 'sucata' };
export const CFG0 = { aprovar_destino: true, dias_alerta_descarte: 30, etiqueta_faixa: true, fisico_editar_papeis: ['admin'] };
/** perfis que o administrador pode autorizar a editar e excluir bens no Patrimônio físico (SQL 206). O administrador sempre pode. */
export const PAPEIS_EDITAR = { admin: 'Administrador', diretor: 'Diretor', financeiro: 'Financeiro', compras: 'Compras', producao: 'Produção' };
/** lista de perfis marcada na tela → o que vai para o banco: só perfis válidos, sem repetir e sempre com o administrador */
export const papeisEditar = (marcados = []) => ['admin', ...Object.keys(PAPEIS_EDITAR).filter(k => k !== 'admin' && marcados.includes(k))];
/** quem edita e exclui, por extenso, para a tela e o manual */
export const quemEdita = (cfg = CFG0) => papeisEditar(cfg?.fisico_editar_papeis || []).map(k => PAPEIS_EDITAR[k].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' e $1');
/** só o bem de controle físico é excluído por aqui; o do imobilizado sai pela baixa */
export const podeExcluir = (b) => !!b.controle_fisico;
export const PASSOS = { definir: ['Definir o destino', 'warn'], consertar: ['Aguardando conserto', ''], aprovar: ['Aguardando aprovação', 'warn'], baixar: ['Liberado para a baixa', 'pos'] };

const ativo = (b) => b.situacao !== 'baixado';
/** está na fila de descarte: quebrado ou sucata e ainda não baixado */
export const naFila = (b) => ativo(b) && (b.estado === 'quebrado' || b.estado === 'sucata');
/** dias fora de uso (null se não está na fila ou não tem a data) */
export function diasFora(b, hoje = new Date().toISOString().slice(0, 10)) {
  if (!naFila(b) || !b.fora_uso_desde) return null;
  return Math.max(0, Math.round((Date.parse(hoje) - Date.parse(String(b.fora_uso_desde).slice(0, 10))) / 86400000));
}
/** em que passo da fila o bem está: definir o destino → (consertar) | aprovar → baixar */
export function passo(b, cfg = CFG0) {
  if (!naFila(b)) return null;
  if (!b.destino || b.destino === 'a_definir') return 'definir';
  if (b.destino === 'consertar') return 'consertar';
  return (cfg?.aprovar_destino ?? true) && !b.destino_aprovado_em ? 'aprovar' : 'baixar';
}
/** números do painel */
export function resumo(bens = [], cfg = CFG0, hoje) {
  const r = { ativos: 0, controle: 0, semEstado: 0, fila: 0, definir: 0, consertar: 0, aprovar: 0, baixar: 0, parados: 0, quebrados: 0, sucata: 0 };
  const lim = +(cfg?.dias_alerta_descarte ?? 30);
  for (const b of bens) { if (!ativo(b)) continue; r.ativos++; if (b.controle_fisico) r.controle++; if (!b.estado) r.semEstado++;
    const p = passo(b, cfg); if (!p) continue; r.fila++; r[p]++; if (b.estado === 'sucata') r.sucata++; else r.quebrados++;
    const d = diasFora(b, hoje); if (d != null && d > lim) r.parados++; }
  return r;
}
const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** o que o leitor ou a pessoa digitou → plaqueta (aceita o endereço do QR) */
export function codigoLido(txt) { const s = String(txt || '').trim(), m = s.match(/[?&]pat=([^&#]+)/); return m ? decodeURIComponent(m[1]).toUpperCase() : s; }
/** filtro da lista: 'fila', 'definir', 'aprovar', 'baixar', 'consertar', 'ativos', 'sem_estado', 'baixados', 'todos' */
export function filtrar(bens = [], { filtro = 'fila', busca = '', cfg = CFG0 } = {}) {
  const t = semAcento(codigoLido(busca));
  return bens.filter(b => {
    const p = passo(b, cfg);
    const ok = filtro === 'todos' ? true : filtro === 'baixados' ? !ativo(b) : filtro === 'ativos' ? ativo(b) : filtro === 'sem_estado' ? ativo(b) && !b.estado : filtro === 'fila' ? !!p : p === filtro;
    return ok && (!t || semAcento(`${b.plaqueta} ${b.numero} ${b.descricao} ${b.marca || ''} ${b.modelo || ''} ${b.serie || ''} ${b.local || ''} ${b.responsavel || ''}`).includes(t));
  });
}
/** fila na ordem de quem está parado há mais tempo */
export const ordenarFila = (L, hoje) => [...L].sort((a, b) => (diasFora(b, hoje) ?? -1) - (diasFora(a, hoje) ?? -1) || a.numero - b.numero);
/** faixa de aviso impressa na etiqueta do bem fora de uso */
export const faixaEtiqueta = (b) => b.estado === 'sucata' ? 'SUCATA — AGUARDANDO DESCARTE' : b.estado === 'quebrado' ? 'QUEBRADO — NÃO USAR' : '';
export const locais = (bens = []) => [...new Set(bens.map(b => (b.local || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

/** linhas de detalhe da etiqueta, na ordem de importância (as últimas são as primeiras a ficar de fora na etiqueta pequena) */
export function detalhesEtiqueta(b, dateBR = (d) => d) {
  const L = [], mm = [b.marca, b.modelo].filter(Boolean).join(' ');
  if (b.estado && ESTADOS[b.estado]) L.push(['Estado', ESTADOS[b.estado][0] + (naFila(b) && b.fora_uso_desde ? ` desde ${dateBR(b.fora_uso_desde)}` : '')]);
  if (b.local) L.push(['Local', b.local]);
  if (mm) L.push(['Marca / modelo', mm]);
  if (b.serie) L.push(['Série', b.serie]);
  if (b.responsavel) L.push(['Responsável', b.responsavel]);
  if (naFila(b)) L.push(['Destino', DESTINOS[b.destino] || 'A definir']);
  if (b.classe && !b.controle_fisico) L.push(['Classe', b.classe]);
  const dt = b.controle_fisico ? b.criado_em : b.data_aquisicao; if (dt) L.push([b.controle_fisico ? 'Etiquetado em' : 'Aquisição', dateBR(dt)]);
  const obs = (naFila(b) && b.destino_obs) || b.observacao; if (obs) L.push(['Obs.', obs]);
  return L;
}
/** etiqueta patrimonial no MESMO tamanho das etiquetas de mercadoria (Estoque › Parâmetros › Etiquetas; padrão 100 × 70 mm),
 *  uma por página, para a impressora de etiquetas. o.cfg = { largura_mm, altura_mm }; o.qr(b) devolve o SVG do QR;
 *  o.faixa liga a faixa de aviso do bem quebrado ou sucateado. As medidas escalam com o tamanho da etiqueta. */
export function etiquetasHTML(lista, o) {
  const { esc, dateBR, empresa = '', qr = () => '', faixa = true, cfg = {} } = o;
  const W = +cfg.largura_mm || 100, H = +cfg.altura_mm || 70, u = Math.min(H / 70, W / 100), mm = (v) => (v * u).toFixed(2) + 'mm';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Etiquetas patrimoniais (${lista.length})</title><style>
    @page{size:${W}mm ${H}mm;margin:0} *{box-sizing:border-box} html,body{margin:0;padding:0} body{font-family:Arial,Helvetica,sans-serif;color:#000}
    .e{width:${W}mm;height:${H}mm;padding:${mm(3)};display:flex;flex-direction:column;overflow:hidden;position:relative;page-break-after:always;break-after:page}
    .e:last-child{page-break-after:auto;break-after:auto} .e.fx{padding-bottom:${mm(9.5)}}
    .emp{font-size:${mm(2.6)};font-weight:700;text-transform:uppercase;letter-spacing:.2mm;border-bottom:.25mm solid #000;padding-bottom:${mm(0.8)};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .c{display:flex;gap:${mm(3)};margin-top:${mm(1.5)};flex:1;min-height:0} .q{flex:0 0 ${mm(27)};width:${mm(27)}} .q svg{display:block;width:100%;height:auto}
    .i{flex:1;min-width:0;overflow:hidden} .p{font-family:"Courier New",monospace;font-size:${mm(6.4)};font-weight:700;line-height:1;white-space:nowrap}
    .d{font-size:${mm(4.3)};font-weight:700;line-height:1.1;margin:${mm(1)} 0 ${mm(0.8)};max-height:${mm(9.6)};overflow:hidden}
    .l{font-size:${mm(3.3)};line-height:1.22;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .l b{font-weight:700} .l.o{white-space:normal}
    .fx-t{position:absolute;left:0;right:0;bottom:0;height:${mm(7.5)};background:#000;color:#fff;font-size:${mm(3.5)};font-weight:700;letter-spacing:.3mm;display:flex;align-items:center;justify-content:center;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .barra{position:fixed;top:6px;right:6px;font-family:system-ui,sans-serif} .barra button{padding:8px 14px;font-size:13px;cursor:pointer}
    @media screen{body{background:#ddd;padding:12px} .e{background:#fff;margin:0 auto 10px;box-shadow:0 1px 4px rgba(0,0,0,.3)}} @media print{.barra{display:none}}</style></head><body>
    <div class="barra"><button onclick="print()">Imprimir</button></div>
    ${lista.map(b => { const f = faixa ? faixaEtiqueta(b) : '';
      return `<div class="e${f ? ' fx' : ''}"><div class="emp">${esc(empresa)} · Patrimônio</div><div class="c"><div class="q">${qr(b)}</div>
      <div class="i"><div class="p">${esc(b.plaqueta)}</div><div class="d">${esc(b.descricao)}</div>
      ${detalhesEtiqueta(b, dateBR).map(([r, v]) => `<div class="l${r === 'Obs.' ? ' o' : ''}">${esc(r)}: <b>${esc(v)}</b></div>`).join('')}</div></div>${f ? `<div class="fx-t">${f}</div>` : ''}</div>`; }).join('')}
    <script>window.onload=()=>setTimeout(()=>print(),400)</script></body></html>`;
}

const tab = (cab, linhas, vazio = 'Sem registros.') => `<table><thead><tr>${cab.map(([t, n]) => `<th${n ? ' class="n"' : ''}>${t}</th>`).join('')}</tr></thead><tbody>${linhas.length ? linhas.join('') : `<tr><td colspan="${cab.length}">${vazio}</td></tr>`}</tbody></table>`;
/** relatório da fila de descarte (corpo, para abrirRelatorio): resumo, a fila por passo e os bens parados além do prazo */
export function relatorioFila(bens, cfg, hoje, o) {
  const { esc, dateBR } = o, F = ordenarFila(bens.filter(naFila), hoje), r = resumo(bens, cfg, hoje), lim = +(cfg?.dias_alerta_descarte ?? 30);
  let n = 0; const h = (t) => `<h2>${++n}. ${t}</h2>`, out = [];
  out.push(h('Resumo'), `<p>Bens na fila de descarte: <b>${r.fila}</b> (${r.quebrados} quebrado(s) e ${r.sucata} sucata). Sem destino definido: ${r.definir}; aguardando conserto: ${r.consertar}; aguardando aprovação do destino: ${r.aprovar}; liberados para a baixa: ${r.baixar}. Parados há mais de ${lim} dias: <b>${r.parados}</b>.</p>`);
  const lin = (b) => { const d = diasFora(b, hoje);
    return `<tr><td>${esc(b.plaqueta)}</td><td>${esc(b.descricao)}${b.marca || b.modelo ? ` (${esc([b.marca, b.modelo].filter(Boolean).join(' '))})` : ''}</td><td>${esc(ESTADOS[b.estado]?.[0] || '—')}</td><td>${esc(b.local || '—')}</td>
      <td>${dateBR(b.fora_uso_desde) || '—'}</td><td class="n">${d ?? '—'}</td><td>${esc(DESTINOS[b.destino] || 'A definir')}</td><td>${esc(b.destino_obs || '—')}</td><td>${b.destino_aprovado_em ? `${esc(b.destino_aprovado_por || '')} em ${dateBR(b.destino_aprovado_em)}` : '—'}</td></tr>`; };
  const cab = [['Plaqueta', 0], ['Bem', 0], ['Estado', 0], ['Local', 0], ['Fora de uso desde', 0], ['Dias', 1], ['Destino', 0], ['Observação', 0], ['Aprovação', 0]];
  for (const [k, t] of [['aprovar', 'Aguardando aprovação do destino'], ['definir', 'Sem destino definido'], ['baixar', 'Liberados para a baixa'], ['consertar', 'Aguardando conserto']]) {
    const L = F.filter(b => passo(b, cfg) === k); if (L.length) out.push(h(`${t} (${L.length})`), tab(cab, L.map(lin))); }
  if (!F.length) out.push(h('Fila de descarte'), '<p>Nenhum bem quebrado ou sucateado aguardando destino.</p>');
  return out.join('\n');
}
