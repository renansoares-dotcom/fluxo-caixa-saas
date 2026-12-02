// Patrimônio físico e descarte (SQL 205, 02/12/2026) — regras puras, sem acesso ao banco (tests/patrimonio-fisico.test.js).
// Pedido do Renan: no inventário do almoxarifado, etiquetar equipamentos e máquinas, "principalmente equipamento quebrado
// ou sucateado até acharmos alguma forma de descartes". O bem usa o mesmo cadastro e a mesma plaqueta do Ativo
// Imobilizado; aqui fica só o lado físico: estado, fila de descarte, destino, aprovação e a etiqueta.

export const ESTADOS = { bom: ['Bom', 'pos'], regular: ['Regular', ''], ruim: ['Ruim', 'warn'], quebrado: ['Quebrado', 'neg'], sucata: ['Sucata', 'neg'] };
export const DESTINOS = { a_definir: 'A definir', consertar: 'Consertar', vender: 'Vender', doar: 'Doar', descartar: 'Descartar' };
/** destino de saída → tipo da baixa do imobilizado (af_baixar) */
export const DESTINO_BAIXA = { vender: 'venda', doar: 'doacao', descartar: 'sucata' };
export const CFG0 = { aprovar_destino: true, dias_alerta_descarte: 30, etiqueta_faixa: true };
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

/** folha de etiquetas (A4, 3 colunas de 66 × 34 mm). o.qr(b) devolve o SVG do QR; o.faixa liga a faixa de aviso. */
export function etiquetasHTML(lista, o) {
  const { esc, dateBR, empresa = '', qr = () => '', faixa = true } = o;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Etiquetas patrimoniais</title><style>
    @page{size:A4;margin:8mm 6mm} body{font-family:Arial,sans-serif;margin:0} .g{display:grid;grid-template-columns:repeat(3,66mm);grid-auto-rows:34mm;gap:0 0}
    .e{box-sizing:border-box;border:1px dashed #bbb;padding:2.5mm 3mm;display:grid;grid-template-columns:24mm 1fr;gap:2.5mm;align-items:center;overflow:hidden;break-inside:avoid;position:relative}
    .e svg{width:24mm;height:24mm} .emp{font-size:7pt;font-weight:700;text-transform:uppercase;letter-spacing:.3px} .p{font-family:monospace;font-size:13pt;font-weight:700;margin:1mm 0}
    .d{font-size:7.5pt;line-height:1.2;max-height:3.6em;overflow:hidden} .s{font-size:6.5pt;color:#444;margin-top:1mm}
    .e.fx{padding-bottom:6.5mm} .e.fx svg{width:21mm;height:21mm} .e.fx .d{max-height:2.4em}
    .fx-t{position:absolute;left:0;right:0;bottom:0;height:5mm;background:#000;color:#fff;font-size:7pt;font-weight:700;letter-spacing:.4px;display:flex;align-items:center;justify-content:center;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body><div class="g">
    ${lista.map(b => { const f = faixa ? faixaEtiqueta(b) : '';
      return `<div class="e${f ? ' fx' : ''}"><div>${qr(b)}</div><div><div class="emp">${esc(empresa)} · Patrimônio</div><div class="p">${esc(b.plaqueta)}</div>
      <div class="d">${esc(b.descricao)}</div><div class="s">${esc([b.serie && 'S/N ' + b.serie, b.controle_fisico ? '' : dateBR(b.data_aquisicao)].filter(Boolean).join(' · '))}</div></div>${f ? `<div class="fx-t">${f}</div>` : ''}</div>`; }).join('')}
    </div><script>window.onload=()=>window.print()</script></body></html>`;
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
