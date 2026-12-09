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
