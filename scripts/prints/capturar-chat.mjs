// Figuras da página pública do chat pelo link (chat.html), que fica fora da plataforma: a entrada e a conversa.
// Uso: PLAYWRIGHT=... node scripts/prints/capturar-chat.mjs   (com scripts/prints/montar.sh no ar). Grava tutoriais/img/atendimento-9.jpg e -10.jpg.
const pw = process.env.PLAYWRIGHT ? await import(process.env.PLAYWRIGHT) : await import('playwright'); const { chromium } = pw.default?.chromium ? pw.default : pw;
const OUT = new URL('../../tutoriais/img/', import.meta.url).pathname, URL_CHAT = 'http://localhost:8840/chat.html?l=3f9a1c7e5b2d4f608a1b9c3d7e5f2a40';
const b = await chromium.launch({ args: ['--lang=pt-BR'] }); const p = await b.newPage({ viewport: { width: 520, height: 900 }, locale: 'pt-BR' });
await p.clock.setFixedTime(new Date((process.env.DATA_FIXA || '2026-11-10') + 'T12:00:00-03:00'));
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(URL_CHAT); await p.waitForSelector('#cw-ok', { timeout: 8000 });
await p.fill('#cw-n', 'Camila Duarte'); await p.fill('#cw-c', 'camila@padariaexemplo.com.br'); await p.fill('#cw-t', 'Boa tarde! Vocês fazem sacola personalizada em pedido pequeno?'); await p.check('#cw-a');
await p.screenshot({ path: OUT + 'atendimento-9.jpg', type: 'jpeg', quality: 80 }); console.log('atendimento-9.jpg  O que o visitante vê ao abrir o link');
await p.click('#cw-ok'); await p.waitForSelector('#cw-txt', { timeout: 8000 }); await p.waitForTimeout(500);
await p.screenshot({ path: OUT + 'atendimento-10.jpg', type: 'jpeg', quality: 80 }); console.log('atendimento-10.jpg  A conversa do visitante, com o protocolo');
await b.close();
