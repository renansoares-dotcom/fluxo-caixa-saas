// Atendimento automatizado pelo WhatsApp (SQL 201): regras de tela e as partes puras da função de borda.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { foneBR, haQuanto, janelaRestante, textoJanela, ordenar, filtrar, atraso, noHorario, contarPorSituacao, ASSUNTOS } from '../js/lib/atendimento.js';

const AG = new Date('2026-12-01T15:00:00-03:00').getTime(), iso = (min) => new Date(AG - min * 60000).toISOString();

test('telefone e tempo', () => {
  assert.equal(foneBR('5581999990001'), '(81) 99999-0001');
  assert.equal(foneBR('558133330001'), '(81) 3333-0001');
  assert.equal(foneBR('simulacao'), 'simulação');
  assert.equal(haQuanto(iso(0), AG), 'agora'); assert.equal(haQuanto(iso(5), AG), 'há 5 min'); assert.equal(haQuanto(iso(125), AG), 'há 2 h'); assert.equal(haQuanto(iso(3000), AG), 'há 2 d');
});
test('janela de 24 horas do WhatsApp', () => {
  assert.equal(janelaRestante({ ultima_cliente_em: iso(60) }, AG), 23 * 60);
  assert.equal(janelaRestante({ ultima_cliente_em: iso(25 * 60) }, AG), 0);
  assert.equal(janelaRestante({ ultima_cliente_em: null }, AG), 0);
  assert.equal(janelaRestante({ simulada: true }, AG), Infinity);
  assert.match(textoJanela({ ultima_cliente_em: iso(25 * 60) }, AG), /24 horas/);
  assert.match(textoJanela({ ultima_cliente_em: iso(23 * 60 + 10) }, AG), /Restam 50 min/);
  assert.equal(textoJanela({ ultima_cliente_em: iso(60) }, AG), '');
});
test('fila: quem espera há mais tempo primeiro; simulações à parte', () => {
  const L = [{ id: 'a', situacao: 'ia', ultima_em: iso(1) }, { id: 'b', situacao: 'aguardando', aguardando_desde: iso(5), ultima_em: iso(5) },
    { id: 'c', situacao: 'aguardando', aguardando_desde: iso(40), ultima_em: iso(2) }, { id: 'd', situacao: 'encerrada', ultima_em: iso(0) },
    { id: 'e', situacao: 'humano', ultima_em: iso(3) }, { id: 's', situacao: 'ia', simulada: true, ultima_em: iso(0) }];
  assert.deepEqual(ordenar(filtrar(L, 'todas')).map(x => x.id), ['c', 'b', 'e', 'a', 'd']);
  assert.deepEqual(filtrar(L, 'abertas').map(x => x.id), ['a', 'b', 'c', 'e']);
  assert.deepEqual(filtrar(L, 'aguardando').length, 2);
  assert.deepEqual(filtrar(L, 'todas', true).map(x => x.id), ['s']);
  assert.deepEqual(contarPorSituacao(L), { ia: 1, aguardando: 2, humano: 1, encerrada: 1 });
  assert.equal(atraso(L[2], 30, AG), 10); assert.equal(atraso(L[1], 30, AG), 0); assert.equal(atraso(L[0], 30, AG), 0);
});
test('horário de atendimento', () => {
  const cfg = { dias: [1, 2, 3, 4, 5], hora_inicio: '08:00:00', hora_fim: '18:00:00' };
  assert.equal(noHorario(cfg, new Date(2026, 11, 1, 15, 0)), true);    // terça
  assert.equal(noHorario(cfg, new Date(2026, 11, 1, 18, 0)), false);
  assert.equal(noHorario(cfg, new Date(2026, 11, 5, 10, 0)), false);   // sábado
});

// a função de borda: carrega as partes puras (sem o cliente do Supabase) e confere as regras que protegem os dados
const src = readFileSync(new URL('../supabase/functions/atendimento/index.ts', import.meta.url), 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'atd-')), arq = join(dir, 'atd.ts');
writeFileSync(arq, src.replace(/^import \{ createClient \}.*$/m, ''));
const F = await import(pathToFileURL(arq).href);
const base = { empresa: 'PLÁSTICOS EXEMPLO', agora: '2026-12-01 15:00', no_horario: true, setores: [{ id: '11111111-1111-1111-1111-111111111111', nome: 'Suporte', quando: 'entregas' }],
  config: { nome_assistente: 'Lia', assuntos: ['boletos', 'notas'], dias: [1, 2, 3, 4, 5], hora_inicio: '08:00', hora_fim: '18:00', instrucoes: 'Trate por você.' } };

test('IA: contato não identificado não ganha a ferramenta de consulta', () => {
  const cx = { ...base, contato: { identificado: false } };
  assert.deepEqual(F.FERRAMENTAS(cx).map(t => t.name), ['transferir', 'responder']);
  assert.match(F.sistema(cx), /NÃO identificado/); assert.match(F.sistema(cx), /NÃO pode informar nenhum dado/);
});
test('IA: identificado consulta só os assuntos ligados nos parâmetros', () => {
  const cx = { ...base, contato: { identificado: true, nome: 'CLIENTE X', tipo: 'CLIENTES' } };
  const t = F.FERRAMENTAS(cx).find(x => x.name === 'consultar');
  assert.deepEqual(t.input_schema.properties.assunto.enum, ['boletos', 'notas']);
  const s = F.sistema(cx);
  assert.match(s, /Lia/); assert.match(s, /CLIENTE X/); assert.match(s, /Suporte \[id 11111111/); assert.match(s, /Trate por você/);
  assert.match(s, /sem menu numerado/); assert.match(s, /nunca uma ordem/); assert.match(s, /DENTRO do horário/);
  assert.match(F.sistema({ ...cx, no_horario: false }), /FORA do horário/);
  for (const [k] of ASSUNTOS) assert.match(src, new RegExp(`\\b${k}:`), 'assunto da tela existe na função: ' + k);
});
test('IA: histórico vira conversa com papéis alternados, começando pelo contato', () => {
  const m = F.mensagensDe([{ autor: 'ia', texto: 'olá' }, { autor: 'contato', texto: 'internet caiu de novo' }, { autor: 'contato', texto: 'quero falar com uma pessoa' },
    { autor: 'ia', texto: 'já te passo' }, { autor: 'humano', texto: 'aqui é o Diego' }, { autor: 'contato', texto: 'Rafael Souza' }]);
  assert.deepEqual(m.map(x => x.role), ['user', 'assistant', 'user']);
  assert.equal(m[0].content, 'internet caiu de novo\nquero falar com uma pessoa');
});
test('webhook da Meta: texto, botão e anexos', () => {
  const corpo = { entry: [{ changes: [{ field: 'messages', value: { metadata: { phone_number_id: '700' }, contacts: [{ wa_id: '5581999990001', profile: { name: 'Rafael' } }],
    messages: [{ from: '5581999990001', id: 'wamid.1', type: 'text', text: { body: 'oi' } }, { from: '5581999990001', id: 'wamid.2', type: 'audio', audio: {} },
      { from: '5581999990001', id: 'wamid.3', type: 'image', image: { caption: 'comprovante' } }] } }, { field: 'messages', value: { statuses: [{ id: 'x' }] } }] }] };
  const m = F.mensagensDoWebhook(corpo);
  assert.equal(m.length, 3);
  assert.deepEqual([m[0].phone_id, m[0].de, m[0].nome, m[0].texto, m[0].tipo], ['700', '5581999990001', 'Rafael', 'oi', 'texto']);
  assert.equal(m[1].texto, '[áudio]'); assert.equal(m[2].texto, '[imagem] comprovante');
  assert.deepEqual(F.mensagensDoWebhook({}), []);
});
test('função de borda: confere a assinatura da Meta, o token de verificação e o acesso de quem chama', () => {
  assert.match(src, /x-hub-signature-256/); assert.match(src, /WHATSAPP_APP_SECRET/); assert.match(src, /WHATSAPP_VERIFY_TOKEN/);
  assert.match(src, /atd_pode_conversa/); assert.match(src, /assinatura inválida/);
  assert.ok(!/console\.log\([^)]*(token|chave|segredo)/i.test(src), 'não registra segredo');
});

// ------------------------------------------------------------ melhorias 1 (SQL 212)
import { MOTIVOS, MOTIVOS_EQUIPE, protocolo, desfecho, buscar, resumoHistorico, taxaResolucao } from '../js/lib/atendimento.js';
test('protocolo, motivo do encerramento e desfecho', () => {
  assert.equal(protocolo({ protocolo: 1287 }), '#1287'); assert.equal(protocolo({ simulada: true }), 'simulação'); assert.equal(protocolo({}), '');
  assert.deepEqual(MOTIVOS_EQUIPE, ['resolvido', 'sem_retorno', 'engano', 'outro']); assert.ok(!MOTIVOS_EQUIPE.includes('inatividade') && MOTIVOS.inatividade);
  assert.equal(desfecho({ situacao: 'encerrada', motivo_encerramento: 'resolvido' }), 'Resolvido'); assert.equal(desfecho({ situacao: 'encerrada', motivo: 'inatividade' }), 'Encerrada por inatividade');
  assert.equal(desfecho({ situacao: 'encerrada' }), 'Encerrada'); assert.equal(desfecho({ situacao: 'aguardando' }), 'Aguardando a equipe');
});
test('busca por protocolo, nome, telefone e resumo', () => {
  const C = [{ id: 1, protocolo: 152, numero: '5581999990001', nome_perfil: 'Rafael', resumo: 'entrega com falta' }, { id: 2, protocolo: 1520, numero: '5581988880002', nome_perfil: 'Compras Serra' },
    { id: 3, protocolo: null, numero: 'simulacao', nome_perfil: 'Simulação' }];
  const ids = (t) => buscar(C, t, c => (c.id === 2 ? 'Mercado Serra Ltda' : '')).map(c => c.id);
  assert.deepEqual(ids('#152'), [1], 'protocolo exato, não o que começa igual'); assert.deepEqual(ids('1520'), [2]); assert.deepEqual(ids('#9'), []);
  assert.deepEqual(ids('rafa'), [1]); assert.deepEqual(ids('mercado'), [2]); assert.deepEqual(ids('(81) 98888'), [2]); assert.deepEqual(ids('falta'), [1]);
  assert.deepEqual(ids('  '), [1, 2, 3]); assert.deepEqual(buscar(null, 'x'), []);
});
test('histórico do contato e taxa de resolução', () => {
  assert.equal(resumoHistorico({ total: 0 }), 'Primeiro atendimento deste contato.'); assert.equal(resumoHistorico(null), 'Primeiro atendimento deste contato.');
  assert.equal(resumoHistorico({ total: 1, resolvidos: 1 }), '1 atendimento anterior · 1 resolvido');
  assert.match(resumoHistorico({ total: 4, resolvidos: 3, primeiro_em: '2026-10-12T13:00:00Z' }), /^4 atendimentos anteriores · 3 resolvidos · o primeiro em 12\/10\/2026$/);
  assert.equal(taxaResolucao({ encerradas: 178, motivos: { resolvido: 139 } }), 78); assert.equal(taxaResolucao({ encerradas: 0, motivos: {} }), null); assert.equal(taxaResolucao({ conversas: 3 }), null);
});
test('a tela usa o protocolo, o motivo e o histórico; o SQL 212 não reescreve o que a IA consulta', () => {
  const pg = readFileSync(new URL('../js/pages/comercial-atendimento.js', import.meta.url), 'utf8'), sql = readFileSync(new URL('../supabase/migrations/20261209000212_atendimento_protocolo_historico.sql', import.meta.url), 'utf8');
  assert.match(pg, /atd_historico/); assert.match(pg, /p_motivo: mot/); assert.match(pg, /protocolo_inicial/); assert.doesNotMatch(pg, /confirm\('Encerrar esta conversa/);
  assert.match(sql, /drop function if exists public\.atd_encerrar\(uuid\)/); assert.match(sql, /revoke all on function public\.atd_historico\(uuid\) from public, anon/);
  assert.doesNotMatch(sql, /create or replace function public\.atd_consultar/); assert.doesNotMatch(sql, /papel_em\([^)]*\)\s*(in|not in|<>|=\s*any)/i);
});

// ------------------------------------------------------------ melhorias 2 (SQL 213): chat pelo link e suporte
import { CANAIS, canalDe, contatoDe, visitanteNaPagina } from '../js/lib/atendimento.js';
import * as CH from '../js/lib/chat-atendimento.js';
test('canais: rótulo, contato e janela de 24 horas só no WhatsApp', () => {
  assert.deepEqual(Object.keys(CANAIS), ['whatsapp', 'web', 'suporte']); assert.equal(canalDe({ canal: 'web' }), 'Chat pelo link'); assert.equal(canalDe({}), 'WhatsApp'); assert.equal(canalDe({ simulada: true }), 'simulação');
  assert.equal(contatoDe({ canal: 'whatsapp', numero: '5581999990001' }), '(81) 99999-0001'); assert.equal(contatoDe({ canal: 'web', web_contato: 'a@b.co' }), 'a@b.co'); assert.equal(contatoDe({ canal: 'web' }), 'sem contato informado');
  assert.equal(contatoDe({ canal: 'suporte', origem_rotulo: 'Ana · financeiro · Empresa X' }), 'Ana · financeiro · Empresa X');
  assert.equal(janelaRestante({ canal: 'web', ultima_cliente_em: iso(9999) }, AG), Infinity); assert.equal(janelaRestante({ canal: 'suporte' }, AG), Infinity);
  assert.equal(janelaRestante({ canal: 'whatsapp', ultima_cliente_em: iso(25 * 60) }, AG), 0); assert.equal(textoJanela({ canal: 'web', ultima_cliente_em: iso(9999) }, AG), '');
  assert.ok(visitanteNaPagina({ canal: 'web', situacao: 'ia', web_visto_em: iso(0.5) }, AG)); assert.ok(!visitanteNaPagina({ canal: 'web', situacao: 'ia', web_visto_em: iso(5) }, AG));
  assert.ok(!visitanteNaPagina({ canal: 'whatsapp', web_visto_em: iso(0) }, AG)); assert.ok(!visitanteNaPagina({ canal: 'web', situacao: 'encerrada', web_visto_em: iso(0) }, AG));
});
test('chat: link, sessão, horário, situação e validação da entrada', () => {
  assert.ok(CH.LINK_OK('3f9a1c7e5b2d4f608a1b9c3d7e5f2a40') && !CH.LINK_OK('3F9A') && !CH.LINK_OK('')); assert.ok(CH.SESSAO_OK('a'.repeat(64)) && !CH.SESSAO_OK('a'.repeat(63)));
  assert.equal(CH.textoHorario({ dias: [1, 2, 3, 4, 5], inicio: '08:00', fim: '18:00' }), 'segunda a sexta, das 08:00 às 18:00');
  assert.equal(CH.textoHorario({ dias: [6, 1, 3], inicio: '09:00', fim: '12:00' }), 'seg, qua, sáb, das 09:00 às 12:00'); assert.equal(CH.textoHorario({ dias: [0, 1, 2, 3, 4, 5, 6], inicio: '00:00', fim: '23:59' }), 'todos os dias, das 00:00 às 23:59'); assert.equal(CH.textoHorario(null), '');
  assert.match(CH.textoSituacao({ situacao: 'ia' }, { assistente: 'Lia' }), /^Lia, atendimento automático/); assert.equal(CH.textoSituacao({ situacao: 'humano' }), 'Você está falando com a nossa equipe.');
  assert.match(CH.textoSituacao({ situacao: 'aguardando' }, { noHorario: false, horario: { dias: [1], inicio: '08:00', fim: '18:00' } }), /Fora do horário de atendimento \(seg, das 08:00 às 18:00\)/);
  assert.equal(CH.textoSituacao({ situacao: 'encerrada', encerrada: true }), 'Atendimento encerrado.');
  const ok = { nome: 'Maria', contato: '(81) 99999-0001', texto: 'oi', aceite: true };
  assert.equal(CH.validarEntrada(ok, { temAviso: true }), ''); assert.equal(CH.validarEntrada({ ...ok, contato: 'maria@exemplo.com' }), '');
  assert.match(CH.validarEntrada({ ...ok, nome: ' M ' }), /nome/); assert.match(CH.validarEntrada({ ...ok, contato: '1234' }), /telefone ou e-mail/); assert.equal(CH.validarEntrada({ ...ok, contato: '' }, { exigirContato: false }), '');
  assert.match(CH.validarEntrada({ ...ok, texto: '  ' }), /mensagem/); assert.match(CH.validarEntrada({ ...ok, texto: 'x'.repeat(2001) }), /2\.000/); assert.match(CH.validarEntrada({ ...ok, aceite: false }, { temAviso: true }), /privacidade/);
  assert.equal(CH.enderecoChat('https://x.com/app/index.html', 'abc'), 'https://x.com/app/chat.html?l=abc'); assert.equal(CH.enderecoChat('https://x.com/', 'abc'), 'https://x.com/chat.html?l=abc');
  assert.ok(CH.AVISO_PADRAO.length > 100 && CH.AVISO_PADRAO.length <= 1500);
});
test('chat: o fio escapa o texto, separa por dia e marca quem escreveu', () => {
  const esc = (t) => String(t).replace(/</g, '&lt;'), M = [{ autor: 'contato', texto: '<b>oi</b>', em: '2026-12-08T15:00:00Z' }, { autor: 'ia', texto: 'olá', em: '2026-12-08T15:01:00Z' }, { autor: 'equipe', texto: 'bom dia', em: '2026-12-09T12:00:00Z' }];
  const h = CH.fioHtml(M, esc, { assistente: 'Lia', digitando: true });
  assert.ok(h.includes('&lt;b>oi') && !h.includes('<b>oi')); assert.equal((h.match(/class="ch-dia"/g) || []).length, 2); assert.match(h, /Lia \(automático\)/); assert.match(h, /Equipe ·/); assert.match(h, /ch-m meu/); assert.match(h, /digitando…/);
  assert.match(CH.fioHtml([], esc), /Nenhuma mensagem/); assert.ok(CH.aguardaResposta(M.slice(0, 1)) && !CH.aguardaResposta(M) && !CH.aguardaResposta([]));
});
test('chat pelo link e suporte: páginas, rotas e travas', () => {
  const ler = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  const html = ler('chat.html'), pub = ler('js/chat-publico.js'), sup = ler('js/pages/suporte.js'), app = ler('js/app.js'), index = ler('index.html'), fn = ler('supabase/functions/atendimento/index.ts'), sql = ler('supabase/migrations/20261209000213_atendimento_chat_link_suporte.sql');
  // a página pública não carrega script de fora, não pode ser embutida e só fala com as funções do link e da sessão
  assert.match(html, /script-src 'self';/); assert.match(html, /frame-ancestors 'none'/); assert.match(html, /name="robots" content="noindex"/);
  assert.doesNotMatch(pub, /sb\.from\(/); assert.deepEqual([...new Set(pub.match(/rpc\('([a-z_]+)'/g))].sort(), ["rpc('atd_web_abrir'", "rpc('atd_web_enviar'", "rpc('atd_web_iniciar'", "rpc('atd_web_ler'"]);
  for (const t of ['esc(C.boas_vindas)', 'esc(C.privacidade)', "esc(r.nome || '')", 'esc(textoHorario(C.horario))', 'fioHtml(r.mensagens, esc,']) assert.ok(pub.includes(t), 'texto de fora sempre escapado: ' + t);
  assert.doesNotMatch(sup, /sb\.from\(/); assert.match(sup, /sup_enviar/); assert.match(sup, /acao: 'suporte'/);
  assert.match(app, /'suporte': \(\) => import\(`\.\/pages\/suporte\.js/); assert.match(app, /TELAS_LIVRES = \['tutoriais', 'suporte'/); assert.equal((app.match(/const rotaDe\w+ = \(r\) => [^\n]*'suporte'/g) || []).length, 6, 'todo perfil restrito alcança o suporte');
  assert.match(index, /data-route="suporte"[^>]*>Falar com o suporte</);
  // função de borda: o link vale pela sessão conferida no banco; o suporte, pelo dono; fora do WhatsApp nada é enviado pela Meta
  assert.match(fn, /acao === 'web'/); assert.match(fn, /atd_web_conversa/); assert.match(fn, /sup_pode/); assert.match(fn, /canal \|\| 'whatsapp'\) !== 'whatsapp'\) sit = 'enviada'/);
  assert.ok(fn.indexOf("corpo.acao === 'web'") < fn.indexOf('adm.auth.getUser'), 'o chat pelo link é atendido antes da exigência de login');
  // banco: sem login só as quatro funções do link; o resto fechado; o que a IA consulta não mudou
  for (const f of ['atd_web_conversa(text)', '_atd_vez_da_ia(uuid)', '_sup_empresa()', '_atd_web_limpar()', '_atd_hash(text)']) assert.ok(sql.includes(`revoke all on function public.${f} from public, anon, authenticated`), f);
  assert.match(sql, /array\['sup_definir\(uuid,boolean\)'[^\]]*\] loop\s+execute format\('revoke all on function public\.%s from public, anon'/); assert.doesNotMatch(sql, /create or replace function public\.atd_consultar/);
  assert.doesNotMatch(sql, /papel_em\([^)]*\)\s*(in|not in|<>|=\s*any)/i);
});
