// Rastreamento da frota (SQL 211): leitura do que o fornecedor do rastreador envia, sem depender de um fornecedor.
// Entra qualquer JSON (objeto, lista, lista dentro de "posicoes"/"positions"/"data"...) ou os parâmetros de uma chamada GET;
// sai a lista no formato padrão da plataforma: { dispositivo, lat, lng, velocidade (km/h), direcao, ignicao, odometro_km, em (ISO) }.
// Este arquivo é copiado, sem mudar uma letra, para supabase/functions/rastreamento/normalizar.js (o teste confere).

const NOMES = {
  dispositivo: ['dispositivo', 'identificador', 'imei', 'uniqueid', 'unique_id', 'deviceid', 'device_id', 'device', 'trackerid', 'tracker_id', 'tracker', 'serial', 'esn', 'ident', 'id', 'placa', 'plate'],
  lat: ['lat', 'latitude', 'y'], lng: ['lng', 'lon', 'long', 'longitude', 'x'],
  velocidade: ['velocidade', 'velocidade_kmh', 'speed_kmh', 'speedkmh', 'kmh', 'speed', 'vel'],
  nos: ['speed_knots', 'speedknots', 'knots'], mph: ['speed_mph', 'speedmph', 'mph'],
  direcao: ['direcao', 'course', 'heading', 'bearing', 'angle', 'azimuth', 'rumo'],
  ignicao: ['ignicao', 'ignition', 'ign', 'acc', 'engine', 'motor'],
  odometro: ['odometro_km', 'odometro', 'odometer_km', 'odometer', 'mileage', 'hodometro', 'km'], metros: ['totaldistance', 'total_distance', 'odometer_m', 'distance_m'],
  em: ['em', 'datahora', 'data_hora', 'devicetime', 'device_time', 'fixtime', 'fix_time', 'gpstime', 'gps_time', 'timestamp', 'datetime', 'date_time', 'time', 'data', 'date', 'dt', 'ts'],
};
const LISTAS = ['posicoes', 'positions', 'position_list', 'data', 'items', 'records', 'eventos', 'events', 'locations', 'pontos', 'result', 'results'];
const DENTRO = ['position', 'posicao', 'location', 'localizacao', 'gps', 'coordinates', 'coords', 'attributes', 'atributos', 'device', 'dispositivo', 'vehicle', 'veiculo', 'tracker'];

const chave = (k) => String(k).toLowerCase().replace(/[\s-]/g, '_');
/** primeiro campo do objeto cujo nome (sem diferença de maiúsculas) está na lista; só valores simples */
function campo(o, nomes) {
  if (!o || typeof o !== 'object') return undefined;
  const m = {}; for (const k of Object.keys(o)) { const v = o[k]; if (v !== null && v !== '' && typeof v !== 'object') { const c = chave(k); if (!(c in m)) m[c] = v; const s = c.replace(/_/g, ''); if (!(s in m)) m[s] = v; } }
  for (const n of nomes) if (n in m) return m[n];
  return undefined;
}
/** procura o campo no objeto e, se não achar, nos objetos de dentro (position, device, attributes...) */
function achar(o, nomes, fundo = 2) {
  const v = campo(o, nomes); if (v !== undefined || fundo <= 0 || !o || typeof o !== 'object') return v;
  for (const k of Object.keys(o)) { if (DENTRO.includes(chave(k)) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) { const r = achar(o[k], nomes, fundo - 1); if (r !== undefined) return r; } }
  return undefined;
}
/** número com ponto ou vírgula; devolve null quando não é número */
export function numero(v) {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v).trim().replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(',', '.');
  const n = Number(s); return Number.isFinite(n) && /^-?\d*\.?\d+(e-?\d+)?$/i.test(s) ? n : null;
}
/** ligado/desligado em vários jeitos de escrever; null quando não dá para saber */
export function ligado(v) {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v === 'boolean') return v;
  const s = String(v).trim().toLowerCase();
  if (['1', 'true', 't', 'on', 'sim', 's', 'yes', 'y', 'ligada', 'ligado', 'acc on'].includes(s)) return true;
  if (['0', 'false', 'f', 'off', 'nao', 'não', 'n', 'no', 'desligada', 'desligado', 'acc off'].includes(s)) return false;
  return null;
}
/** hora em ISO: aceita ISO, "dd/mm/aaaa hh:mm[:ss]", segundos ou milissegundos desde 1970; null quando não entende */
export function quando(v) {
  if (v === undefined || v === null || v === '') return null;
  let d = null; const s = String(v).trim();
  if (typeof v === 'number' || /^\d{9,13}(\.\d+)?$/.test(s)) { const n = Number(s); d = new Date(n < 1e11 ? n * 1000 : n); }
  else { const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (br) d = new Date(`${br[3]}-${br[2]}-${br[1]}T${br[4]}:${br[5]}:${br[6] || '00'}-03:00`);   // sem fuso, vale o horário de Brasília
    else if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(s)) d = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(s) ? s.replace(' ', 'T') : s.replace(' ', 'T') + '-03:00'); }
  return d && !isNaN(d.getTime()) ? d.toISOString() : null;
}

/** uma posição no formato padrão, ou null quando falta o aparelho ou a coordenada */
export function posicao(o) {
  if (!o || typeof o !== 'object') return null;
  let lat = numero(achar(o, NOMES.lat)), lng = numero(achar(o, NOMES.lng));
  if (lat === null || lng === null) { const c = o.coordinates || o.coords || o.location?.coordinates;   // GeoJSON: [longitude, latitude]
    if (Array.isArray(c) && c.length >= 2) { lng = numero(c[0]); lat = numero(c[1]); } }
  const disp = achar(o, NOMES.dispositivo);
  if (lat === null || lng === null || disp === undefined) return null;
  let vel = numero(achar(o, NOMES.velocidade));
  const nos = numero(achar(o, NOMES.nos)), mph = numero(achar(o, NOMES.mph));
  if (nos !== null) vel = nos * 1.852; else if (mph !== null) vel = mph * 1.609344;
  let odo = numero(achar(o, NOMES.odometro)); const m = numero(achar(o, NOMES.metros)); if (odo === null && m !== null) odo = m / 1000;
  const dir = numero(achar(o, NOMES.direcao));
  return { dispositivo: String(disp).trim(), lat: +lat.toFixed(6), lng: +lng.toFixed(6), velocidade: vel === null ? null : +Math.max(0, vel).toFixed(1),
    direcao: dir === null ? null : ((Math.round(dir) % 360) + 360) % 360, ignicao: ligado(achar(o, NOMES.ignicao)), odometro_km: odo === null ? null : +odo.toFixed(1), em: quando(achar(o, NOMES.em)) };
}

/** tudo o que chegou → lista de posições no formato padrão. opcoes.nos: a velocidade do campo "speed" vem em nós (padrão Traccar) */
export function normalizar(corpo, opcoes = {}) {
  let itens = corpo;
  if (typeof corpo === 'string') { try { itens = JSON.parse(corpo); } catch { return []; } }
  if (itens && !Array.isArray(itens) && typeof itens === 'object') {
    const lista = Object.keys(itens).find(k => LISTAS.includes(chave(k)) && Array.isArray(itens[k]));
    itens = lista ? itens[lista] : [itens];
  }
  if (!Array.isArray(itens)) return [];
  const traccar = opcoes.nos ?? itens.some(i => i && typeof i === 'object' && i.position && i.device && 'uniqueId' in i.device);   // o encaminhamento do Traccar manda nós
  return itens.map(posicao).filter(Boolean).map(p => (traccar && p.velocidade !== null ? { ...p, velocidade: +(p.velocidade * 1.852).toFixed(1) } : p));
}

/** exemplo que a tela mostra ao fornecedor */
export const EXEMPLO = [{ dispositivo: '860000000000001', lat: -8.283, lng: -35.976, velocidade: 54, ignicao: true, odometro_km: 48210.5, em: '2026-12-04T14:30:00-03:00' }];
