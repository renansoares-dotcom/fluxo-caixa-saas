// Figuras da página pública de vagas (vagas.html), que fica fora da plataforma: a lista, a ficha e a confirmação.
// Uso: PLAYWRIGHT=... node scripts/prints/capturar-vagas.mjs   (com scripts/prints/montar.sh no ar). Grava tutoriais/img/recrutamento-13.jpg a -15.jpg.
const pw = process.env.PLAYWRIGHT ? await import(process.env.PLAYWRIGHT) : await import('playwright'); const { chromium } = pw.default?.chromium ? pw.default : pw;
const OUT = new URL('../../tutoriais/img/', import.meta.url).pathname, URL_V = 'http://localhost:8840/vagas.html?l=7b2e9c4a1d6f4e30a5c8b1d3e7f9a2c6&o=whatsapp';
const b = await chromium.launch({ args: ['--lang=pt-BR'] }); const p = await b.newPage({ viewport: { width: 520, height: 900 }, locale: 'pt-BR' });
await p.clock.setFixedTime(new Date((process.env.DATA_FIXA || '2026-11-10') + 'T12:00:00-03:00'));
p.on('pageerror', e => console.log('ERR', e.message));
const foto = async (n, leg) => { await p.screenshot({ path: OUT + `recrutamento-${n}.jpg`, type: 'jpeg', quality: 80 }); console.log(`recrutamento-${n}.jpg  ${leg}`); };
await p.goto(URL_V); await p.waitForSelector('[data-v]', { timeout: 8000 }); await foto(13, 'Página de vagas');
await p.click('[data-v="7"]'); await p.waitForSelector('#vg-ins', { timeout: 8000 }); await p.click('#vg-ins'); await p.waitForSelector('#f-nome');
await p.fill('#f-nome', 'Camila Duarte Rocha'); await p.fill('#f-telefone', '(81) 99999-0147'); await p.fill('#f-email', 'camila.rocha@exemplo.com.br'); await p.fill('#f-cidade', 'Bezerros'); await p.selectOption('#f-uf', 'PE'); await p.check('#f-wa');
await p.selectOption('#f-escolaridade', 'medio'); await p.fill('#f-cursos', 'NR-12; operador de empilhadeira');
await foto(14, 'A ficha de candidatura');
await p.check('.f-turno[value="revezamento"]'); for (const s of await p.$$('select[data-p]')) await s.selectOption({ index: 1 }); for (const t of await p.$$('textarea[data-p]')) await t.fill('Ajudei a identificar uma resistência queimada e a retomar a linha.');
await p.check('#f-aceite'); await p.click('#f-ok'); await p.waitForSelector('.vg-ok', { timeout: 8000 }); await p.waitForTimeout(300);
await p.setViewportSize({ width: 520, height: 420 }); await foto(15, 'A confirmação');
await b.close();
