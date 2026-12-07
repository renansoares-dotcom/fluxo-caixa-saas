// HTML do manual de uso no padrão dos relatórios — o mesmo na tela Tutoriais (Imprimir) e no PDF (tutoriais/gerar-pdf.mjs).
import { lerManual, mdParaHtml, CSS_MANUAL } from './markdown.js';
import { documentoRelatorio, EMPRESA_PADRAO } from './relatorio-base.js';

export const dataBR = (iso) => (iso || '').split('-').reverse().join('/');
export function htmlManual(m, md, logo, { auto = false, barra = false, img } = {}) {
  const { dados, corpo } = lerManual(md);
  const tit = dados.titulo || m.titulo, ver = dados.versao || '1.0';
  // manual é da plataforma: sempre com a marca Indúxis no cabeçalho, nunca a da empresa cliente
  return documentoRelatorio({ empresa: EMPRESA_PADRAO, nome: 'Manual de uso da plataforma', titulo: `Manual — ${tit}`, logo, barra, auto, tituloPagina: `Manual — ${tit}`,
    subtitulo: `${dados.tela || m.area} · versão ${ver} · atualizado em ${dataBR(dados.atualizado)}`,
    corpo: `<div class="manual-corpo">${mdParaHtml(corpo, { img })}</div>`, extraCss: CSS_MANUAL,
    rodape: `Manual de uso — ${tit} · versão ${ver} de ${dataBR(dados.atualizado)}.` });
}
