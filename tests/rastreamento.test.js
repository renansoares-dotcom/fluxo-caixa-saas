// Rastreamento da frota, etapa 1 (SQL 211): leitura do que o fornecedor envia, regras da tela e cadastro da tela
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as RT from '../js/lib/rastreamento.js';
import * as F from '../js/lib/rastreamento-formato.js';
const ler = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('formato: o padrão da plataforma passa direto', () => {
  const [p] = F.normalizar(F.EXEMPLO);
  assert.deepEqual(p, { dispositivo: '860000000000001', lat: -8.283, lng: -35.976, velocidade: 54, direcao: null, ignicao: true, odometro_km: 48210.5, em: '2026-12-04T17:30:00.000Z' });
});
test('formato: nomes em inglês, vírgula decimal, lista dentro de "positions" e hora em vários jeitos', () => {
  const r = F.normalizar({ positions: [{ IMEI: '860001', Latitude: '-8,2830', Longitude: '-35,9760', Speed: '40,5', Heading: 370, ACC: 'on', Timestamp: 1796405400 },
    { imei: '860002', lat: -8.3, lon: -35.9, datahora: '04/12/2026 14:30', ignicao: 'nao' }, { imei: '860003' }, 'lixo', null] });
  assert.equal(r.length, 2);
  assert.deepEqual([r[0].dispositivo, r[0].lat, r[0].lng, r[0].velocidade, r[0].direcao, r[0].ignicao], ['860001', -8.283, -35.976, 40.5, 10, true]);
  assert.equal(r[0].em, new Date(1796405400 * 1000).toISOString());
  assert.equal(r[1].em, '2026-12-04T17:30:00.000Z', 'hora sem fuso vale o horário de Brasília'); assert.equal(r[1].ignicao, false);
});
test('formato: encaminhamento do Traccar (nós, metros, objetos de dentro) e GeoJSON', () => {
  const [t] = F.normalizar({ device: { uniqueId: '860001', name: 'Truck' }, position: { latitude: -8.28, longitude: -35.97, speed: 10, course: 90, deviceTime: '2026-12-04T17:00:00.000+00:00', attributes: { ignition: true, totalDistance: 48210500 } } });
  assert.deepEqual(t, { dispositivo: '860001', lat: -8.28, lng: -35.97, velocidade: 18.5, direcao: 90, ignicao: true, odometro_km: 48210.5, em: '2026-12-04T17:00:00.000Z' });
  assert.equal(F.normalizar({ imei: 'A1B', lat: 1, lng: 2, speed: 10 }, { nos: true })[0].velocidade, 18.5);
  assert.equal(F.normalizar({ imei: 'A1B', lat: 1, lng: 2, speed_mph: 10 })[0].velocidade, 16.1);
  assert.deepEqual(F.normalizar({ id: 'A1B', coordinates: [-35.97, -8.28] }).map(p => [p.lat, p.lng]), [[-8.28, -35.97]]);
});
test('formato: parâmetros de uma chamada GET, texto e entradas sem serventia', () => {
  assert.equal(F.normalizar({ id: '860001', lat: '-8.283', lon: '-35.976', speed: '12', timestamp: '1796405400000' })[0].em, new Date(1796405400000).toISOString());
  assert.equal(F.normalizar('[{"imei":"1234","lat":1.5,"lng":2.5}]').length, 1);
  for (const x of ['{', '', null, undefined, 42, { lat: 1, lng: 2 }, { imei: 'x', lat: 'a', lng: 2 }]) assert.deepEqual(F.normalizar(x), []);
  assert.equal(F.numero('1.234,5'), 1234.5); assert.equal(F.numero('abc'), null); assert.equal(F.ligado('Ligada'), true); assert.equal(F.ligado('talvez'), null);
  assert.equal(F.quando('ontem'), null); assert.equal(F.quando('2026-12-04 14:30:00'), '2026-12-04T17:30:00.000Z');
});
test('a função de borda usa a mesma leitura da tela, letra por letra', () => {
  assert.equal(ler('supabase/functions/rastreamento/normalizar.js'), ler('js/lib/rastreamento-formato.js'));
  const fn = ler('supabase/functions/rastreamento/index.ts');
  assert.match(fn, /rast_receber/); assert.match(fn, /x-chave/); assert.doesNotMatch(fn, /console\.log\([^)]*chave/);
  assert.doesNotMatch(fn, /Deno\.env\.get\('(?!SUPABASE_URL|SUPABASE_SERVICE_ROLE_KEY)/, 'sem segredo próprio');
});

const AG = new Date('2026-12-04T15:00:00Z'), antes = (min) => new Date(AG - min * 60000).toISOString();
const V = [
  { veiculo_id: 'a', codigo: 'TRK-01', placa: 'QWE1A23', motorista: 'Cícero', dispositivo_id: 'd1', estado: 'movendo', velocidade: 96, excesso: true, na_base: false, lat: -8.29, lng: -35.99, posicao_em: antes(1) },
  { veiculo_id: 'b', codigo: 'TRK-02', placa: 'RTY4B56', dispositivo_id: 'd2', estado: 'parado', velocidade: 0, na_base: true, lat: -8.283, lng: -35.976, posicao_em: antes(2), parado_desde: antes(95) },
  { veiculo_id: 'c', codigo: 'VUC-01', placa: 'UIO7C89', dispositivo_id: 'd3', estado: 'desligado', na_base: true, lat: -8.283, lng: -35.976, posicao_em: antes(3), parado_desde: antes(3000) },
  { veiculo_id: 'd', codigo: 'VUC-02', placa: 'PAS0D12', dispositivo_id: 'd4', estado: 'sem_sinal', na_base: false, lat: -8.1, lng: -35.5, posicao_em: antes(400) },
  { veiculo_id: 'e', codigo: 'CAR-01', placa: 'DFG3E45', dispositivo_id: 'd5', estado: 'sem_posicao', lat: null, lng: null },
  { veiculo_id: 'f', codigo: 'CAR-02', placa: 'HJK6F78', dispositivo_id: null, estado: 'sem_rastreador', lat: null, lng: null },
];
test('resumo, detalhe e tempo decorrido', () => {
  assert.deepEqual(RT.resumo(V), { total: 6, rastreados: 5, movendo: 1, parado: 1, desligado: 1, sem_sinal: 1, sem_posicao: 1, sem_rastreador: 1, excesso: 1, na_base: 2, fora: 1 });
  assert.equal(RT.detalhe(V[0], AG), '96 km/h · acima do limite · posição há 1 min');
  assert.equal(RT.detalhe(V[1], AG), 'parado há 1 h 35 min · na empresa'); assert.equal(RT.detalhe(V[2], AG), 'ignição desligada há 2 dias · na empresa');
  assert.equal(RT.detalhe(V[3], AG), 'última posição há 6 h 40 min'); assert.match(RT.detalhe(V[5], AG), /cadastre o rastreador/);
  assert.equal(RT.ha(antes(0.2), AG), 'agora'); assert.equal(RT.ha(null), '—'); assert.equal(RT.duracao(125 * 60), '2 h 05 min'); assert.equal(RT.duracao(300), '5 min');
  assert.equal(RT.estado(V[0])[0], 'Em movimento'); assert.equal(RT.estado({})[0], 'Sem rastreador'); assert.ok(RT.temPosicao(V[0]) && !RT.temPosicao(V[4]));
});
test('filtro e ordem da lista', () => {
  assert.deepEqual(RT.filtrar(V).map(v => v.veiculo_id), ['a', 'b', 'c', 'd', 'e', 'f']);
  assert.deepEqual(RT.filtrar(V, { estado: 'excesso' }).map(v => v.veiculo_id), ['a']); assert.deepEqual(RT.filtrar(V, { estado: 'fora' }).map(v => v.veiculo_id), ['a', 'd']);
  assert.deepEqual(RT.filtrar(V, { busca: 'vuc' }).map(v => v.veiculo_id), ['c', 'd']); assert.deepEqual(RT.filtrar(V, { busca: 'cícero' }).map(v => v.veiculo_id), ['a']);
});
test('trajeto: distância, paradas e salto de GPS', () => {
  const t0 = 1796400000, p = (lat, lng, min, vel) => [lat, lng, t0 + min * 60, vel, true];
  const t = RT.trajeto([p(-8.283, -35.976, 0, 0), p(-8.283, -35.9761, 4, 0), p(-8.283, -35.976, 12, 0), p(-8.30, -35.99, 22, 60), p(10, 10, 23, 0), p(-8.32, -36.0, 32, 72), p(-8.3201, -36.0, 50, 0)], 5);
  assert.equal(t.pontos, 7); assert.equal(t.linha.length, 6, 'o salto impossível não entra na linha'); assert.equal(t.velMax, 72);
  assert.ok(t.km > 4 && t.km < 8, 'distância plausível: ' + t.km);
  assert.equal(t.paradas.length, 2); assert.equal(t.paradas[0].seg, 12 * 60); assert.equal(t.paradas[1].seg, 18 * 60); assert.equal(t.segParado, 30 * 60);
  assert.deepEqual(RT.trajeto([]), { pontos: 0, km: 0, velMax: 0, inicio: null, fim: null, segMovendo: 0, paradas: [], linha: [] });
  assert.ok(Math.abs(RT.distanciaKm(-8.283, -35.976, -8.0476, -34.877) - 123.8) < 2, 'Bezerros a Recife em linha reta');
});
test('coordenada, identificador, enquadre, endereço e parâmetros', () => {
  assert.equal(RT.coordenada('-8,283000', 90), -8.283); assert.equal(RT.coordenada('95', 90), null); assert.equal(RT.coordenada('', 90), null); assert.equal(RT.coordenada('abc', 180), null);
  assert.ok(RT.identificadorValido('860000000000001') && RT.identificadorValido('AB:12-c.d_e')); assert.ok(!RT.identificadorValido('a b') && !RT.identificadorValido('ab'));
  assert.deepEqual(RT.enquadre([[-8.3, -36], [-8.2, -35.9], [null, 1]]), [[-8.3, -36], [-8.2, -35.9]]); assert.equal(RT.enquadre([]), null);
  const url = RT.endereco('https://x.supabase.co/', 'e1'); assert.equal(url, 'https://x.supabase.co/functions/v1/rastreamento?e=e1');
  assert.match(RT.comandoTeste(url), /x-chave: SUA_CHAVE/); assert.doesNotMatch(RT.comandoTeste(url), /[0-9a-f]{64}/);
  const ok = { ...RT.CFG0 }; assert.equal(RT.validarParametros(ok), '');
  assert.match(RT.validarParametros({ ...ok, sem_sinal_min: 4 }), /maior que o de parado/); assert.match(RT.validarParametros({ ...ok, velocidade_max: 300 }), /20 a 200/);
  assert.match(RT.validarParametros({ ...ok, base_lat: -8.2 }), /juntas/); assert.match(RT.validarParametros({ ...ok, guardar_dias: 3 }), /7 a 730/);
  assert.ok(RT.CFG0.consulta_papeis.includes('admin') && !RT.CFG0.ativo);
});
test('a tela está cadastrada: rota, código, menu, mapa local e manual', () => {
  const app = ler('js/app.js'), index = ler('index.html'), telas = ler('js/lib/telas.js'), tut = ler('js/lib/tutoriais.js'), pagina = ler('js/pages/logistica-rastreamento.js');
  assert.match(app, /'logistica\/rastreamento': \(\) => import\(`\.\/pages\/logistica-rastreamento\.js/); assert.match(telas, /'logistica\/rastreamento': 'LOG008'/);
  assert.match(index, /data-route="logistica\/rastreamento"[^>]*hidden data-rast-oculto="1">Rastreamento</); assert.match(app, /rast_ve/); assert.match(pagina, /export const title = 'Rastreamento'/);
  assert.match(index, /img-src[^;]*https:\/\/tile\.openstreetmap\.org/); assert.match(pagina, /vendor\/leaflet-1\.9\.4\.js/); assert.ok(ler('vendor/leaflet-1.9.4.js').length > 100000);
  assert.match(tut, /id: 'rastreamento'[^}]*rotas: \['logistica\/rastreamento'\]/); assert.ok(ler('tutoriais/rastreamento.md').includes('LOG008'));
  // a tela não lê as tabelas direto (a chave de recepção não sai do banco) e a chave gerada não vai para o console nem para o armazenamento do navegador
  assert.doesNotMatch(pagina, /sb\.from\('rast_/); assert.doesNotMatch(pagina, /localStorage|console\.log/);
  const sql = ler('supabase/migrations/20261204000211_rastreamento_frota.sql');
  assert.match(sql, /revoke all on function public\.rast_receber\(uuid, text, jsonb\) from public, anon, authenticated/); assert.doesNotMatch(sql, /papel_em\([^)]*\)\s*(in|not in|<>|=\s*any)/i);
});
