// Utilidades de interface: formatação, DOM, modal, toast, export
import { numeroBR } from './relatorio-padrao.js';
export const MESES = ['JANEIRO','FEVEREIRO','MARÇO','ABRIL','MAIO','JUNHO','JULHO','AGOSTO','SETEMBRO','OUTUBRO','NOVEMBRO','DEZEMBRO'];
export const MESES_CURTO = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

const nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
export const money = (v) => (v == null || isNaN(v)) ? '–' : nf.format(+v);
export const money0 = (v) => (v == null || isNaN(v)) ? '–' : nf0.format(+v);
export const pct = (v, d = 1) => (v == null || !isFinite(v)) ? '–' : (v * 100).toFixed(d).replace('.', ',') + '%';
export const cls = (v) => (+v < 0 ? 'neg' : (+v > 0 ? 'pos' : ''));
export const dateBR = (s) => s ? s.slice(0, 10).split('-').reverse().join('/') : '';
export const today = () => new Date().toISOString().slice(0, 10);
export const parseNum = (s) => {
  if (typeof s === 'number') return s;
  if (!s) return 0;
  s = String(s).trim().replace(/\s/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s); return isNaN(n) ? 0 : n;
};

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

export function options(list, { value = 'id', label = 'nome', selected = null, empty = null } = {}) {
  let out = empty != null ? `<option value="">${esc(empty)}</option>` : '';
  for (const it of list) {
    const v = typeof value === 'function' ? value(it) : it[value];
    const l = typeof label === 'function' ? label(it) : it[label];
    out += `<option value="${esc(v)}" ${String(v) === String(selected ?? '') ? 'selected' : ''}>${esc(l)}</option>`;
  }
  return out;
}

// ganchos do registro de uso (js/lib/uso.js): formulário fechado e erro mostrado
export const ganchos = { form: null, erro: null };
export function toast(msg, err = false) {
  if (err) try { ganchos.erro?.(msg); } catch {}
  const el = h(`<div class="toast ${err ? 'err' : ''}">${esc(msg)}</div>`);
  $('#toast-root').appendChild(el);
  setTimeout(() => el.remove(), err ? 6000 : 3000);
}
// tela que não carregou: mensagem para quem usa (o detalhe técnico vai para o console)
export const erroTela = (oQue = 'esta tela') => `<div class="card"><div class="empty">Não foi possível carregar ${oQue}. Recarregue a página; se continuar, avise o administrador da plataforma.</div></div>`;
export function fail(e) { console.error(e); toast(e?.message || String(e), true); }

export function modal({ title, body, foot = '', wide = false, narrow = false, onMount, fixo = false }) {
  // narrow: modal pequeno (480 px) para cadastro de um ou dois campos (docs/design-system.md › 4)
  const back = h(`<div class="modal-back"><div class="modal${narrow && !wide ? ' estreito' : ''}" style="${wide ? 'max-width:1100px' : ''}">
    <div class="modal-head"><h2 style="margin:0">${esc(title)}</h2>${fixo ? '' : '<button class="btn ghost icon" data-close>✕</button>'}</div>
    <div class="modal-body"></div><div class="modal-foot"></div></div></div>`);
  const b = $('.modal-body', back); typeof body === 'string' ? b.innerHTML = body : b.appendChild(body);
  const f = $('.modal-foot', back); typeof foot === 'string' ? f.innerHTML = foot : f.appendChild(foot);
  if (!foot) f.remove();
  // uso da plataforma: formulário (tem campo e botão principal) fechado pelo ✕ ou fora dele = desistência; fechado pela tela = concluído
  const t0 = Date.now(); let peloUsuario = false;
  const close = () => {
    if (!back.isConnected) return;
    const form = ganchos.form && back.querySelector('.btn.primary') && back.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea');
    back.remove();
    if (form) try { ganchos.form(title, Math.round((Date.now() - t0) / 1000), !peloUsuario); } catch {}
  };
  // fixo: só fecha pelo próprio código (telas obrigatórias, como a verificação em duas etapas)
  if (!fixo) back.addEventListener('click', e => { if (e.target === back || e.target.closest('[data-close]')) { peloUsuario = true; close(); } });
  $('#modal-root').appendChild(back);
  onMount && onMount(back, close);
  return { el: back, close };
}

export function confirmDialog(msg) {
  return new Promise(res => {
    const m = modal({ title: 'Confirmar', body: `<p style="white-space:pre-line">${esc(msg)}</p>`,
      foot: `<button class="btn" data-close>Cancelar</button><button class="btn danger" id="cf-ok">Confirmar</button>` });
    $('#cf-ok', m.el).onclick = () => { m.close(); res(true); };
    m.el.addEventListener('click', e => { if (e.target.closest('[data-close]')) res(false); });
  });
}

export function formData(form) {
  const o = {};
  for (const [k, v] of new FormData(form).entries()) o[k] = v === '' ? null : v;
  return o;
}

export function loading(el, msg = 'Carregando…') { el.innerHTML = `<div class="loading">${esc(msg)}</div>`; }

// Exporta uma <table> (ou matriz) para Excel
/** Exporta para Excel. No padrão dos relatórios (21/11/2026) a planilha leva o mesmo cabeçalho do PDF: empresa, código do
 *  relatório, número da emissão, data, hora, usuário e os filtros da tela. `cabecalho: false` exporta só os dados (modelos de importação). */
export function exportXLSX(tableOrRows, nome = 'relatorio', { cabecalho = true, titulo = '' } = {}) {
  if (!window.XLSX) return toast('Biblioteca de Excel ainda carregando', true);
  const gravar = (linhas) => {
    const wb = XLSX.utils.book_new();
    // tabela da tela: coluna numérica (classe num/n/r) vira número de verdade ("8.300,000" = 8300); as demais ficam como texto (código "01", CFOP "5.101")
    const ws = XLSX.utils.aoa_to_sheet(Array.isArray(tableOrRows) ? tableOrRows : tabelaParaLinhas(tableOrRows));
    if (linhas?.length) { linhas.desloca(ws, linhas.length); XLSX.utils.sheet_add_aoa(ws, linhas, { origin: 'A1' }); }
    XLSX.utils.book_append_sheet(wb, ws, 'Dados');
    XLSX.writeFile(wb, `${nome}.xlsx`);
  };
  if (!cabecalho) return gravar(null);
  import('./relatorio-excel.js').then(m => m.cabecalhoPlanilha(titulo)).then(gravar, () => gravar(null));
}

function tabelaParaLinhas(tb) {
  return [...tb.rows].map(tr => { const l = [];
    for (const c of tr.cells) { const t = (c.innerText ?? c.textContent ?? '').replace(/\s+/g, ' ').trim(); const n = c.tagName === 'TD' && /(^|\s)(num|n|r)(\s|$)/.test(c.className) ? numeroBR(t) : null;
      l.push(n ?? t); for (let i = 1; i < (c.colSpan || 1); i++) l.push(''); }
    return l; });
}

export function debounce(fn, ms = 300) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

// Paleta dos gráficos (padrão da plataforma). Os valores vêm das variáveis --c1..--c8 do CSS,
// que mudam entre o tema claro e o escuro; a ordem é fixa (nunca reciclar cores).
export const CORES = ['#0a8ed3', '#eb6834', '#4a3aa7', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#e34948'];
// Papéis fixos: a mesma grandeza tem sempre a mesma cor em todos os gráficos.
export const COR = {};
export function lerCores() {
  const css = getComputedStyle(document.documentElement);
  CORES.forEach((c, i) => { const v = css.getPropertyValue(`--c${i + 1}`).trim(); if (/^#[0-9a-f]{6}$/i.test(v)) CORES[i] = v; });
  Object.assign(COR, { entrada: CORES[0], saida: CORES[1], saldo: CORES[2], resultado: CORES[3], destaque: CORES[4] });
  return CORES;
}
lerCores();
export function chart(canvas, cfg) {
  if (!window.Chart) return null;
  const css = getComputedStyle(document.documentElement);
  Chart.defaults.color = css.getPropertyValue('--muted').trim();
  Chart.defaults.borderColor = css.getPropertyValue('--border').trim();
  Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.elements.bar.borderRadius = 4;
  Chart.defaults.elements.line.borderWidth = 2;
  if (canvas._chart) canvas._chart.destroy();
  canvas._chart = new Chart(canvas, cfg);
  return canvas._chart;
}
export const moneyTick = (v) => {
  const a = Math.abs(v);
  return a >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + ' mi' : a >= 1e3 ? (v / 1e3).toFixed(0) + ' mil' : v;
};

// Logo da empresa em PNG (para PDFs). Renderiza o SVG de assets/ num canvas; resultado em cache.
let _logo, _logoUrl = null;
/** logo dos relatórios: o da identidade da empresa (URL local) ou o padrão de assets/ */
export function definirLogo(url) { if (url !== _logoUrl) { _logoUrl = url; _logo = null; } }
export function logoPNG(alturaPx = 160) {
  return _logo ||= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const h = alturaPx, w = Math.round(img.naturalWidth / img.naturalHeight * h) || h * 2;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve({ data: c.toDataURL('image/png'), ratio: w / h });
    };
    img.onerror = () => resolve(null);
    setTimeout(() => resolve(null), 4000);
    img.src = _logoUrl || new URL('../../assets/induxis-logo.svg', import.meta.url).href;
  });
}
