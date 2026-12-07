// Rastreamento da frota (SQL 211): regras da tela, sem acesso ao banco. A situação de cada veículo vem calculada do banco (rast_frota).
export const CFG0 = { ativo: false, fornecedor: '', consulta_papeis: ['admin', 'diretor', 'financeiro'], parado_min: 5, sem_sinal_min: 30, velocidade_max: 90, atualizar_seg: 30, guardar_dias: 90,
  base_lat: null, base_lng: null, base_raio_m: 300, tem_chave: false, admin: false };
export const PAPEIS = [['admin', 'Administrador'], ['diretor', 'Diretoria'], ['financeiro', 'Financeiro'], ['leitura', 'Somente leitura'], ['compras', 'Compras'], ['vendas', 'Vendas'], ['producao', 'Produção'], ['portaria', 'Portaria']];
// situação → [rótulo, classe do selo, cor no mapa]
export const ESTADOS = {
  movendo: ['Em movimento', 'pos', '#1e8e3e'], parado: ['Parado', 'info', '#1a73e8'], desligado: ['Desligado', '', '#5f6368'],
  sem_sinal: ['Sem sinal', 'neg', '#d93025'], sem_posicao: ['Aguardando a 1ª posição', 'warn', '#b06000'], sem_rastreador: ['Sem rastreador', '', '#9aa0a6'],
};
export const ORDEM = ['movendo', 'parado', 'desligado', 'sem_sinal', 'sem_posicao', 'sem_rastreador'];
export const estado = (v) => ESTADOS[v?.estado] || ESTADOS.sem_rastreador;
export const temPosicao = (v) => v && v.lat !== null && v.lat !== undefined && v.lng !== null && v.lng !== undefined;

/** "há 3 min", "há 2 h 10 min", "há 4 dias" entre duas horas */
export function ha(desde, agora = new Date()) {
  if (!desde) return '—';
  const s = Math.max(0, (new Date(agora) - new Date(desde)) / 1000);
  if (s < 60) return 'agora'; const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`; const h = Math.floor(m / 60);
  if (h < 24) return `há ${h} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`; const d = Math.floor(h / 24);
  return `há ${d} dia${d > 1 ? 's' : ''}`;
}
export function duracao(seg) {
  const m = Math.round(Math.max(0, seg) / 60); if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') + ' min' : ''}`;
}
/** linha de detalhe do veículo na lista */
export function detalhe(v, agora = new Date()) {
  switch (v?.estado) {
    case 'movendo': return `${v.velocidade !== null && v.velocidade !== undefined ? Math.round(v.velocidade) + ' km/h' : 'em deslocamento'}${v.excesso ? ' · acima do limite' : ''} · posição ${ha(v.posicao_em, agora)}`;
    case 'parado': return `parado ${ha(v.parado_desde || v.posicao_em, agora)}${v.na_base ? ' · na empresa' : ''}`;
    case 'desligado': return `ignição desligada ${ha(v.parado_desde || v.posicao_em, agora)}${v.na_base ? ' · na empresa' : ''}`;
    case 'sem_sinal': return `última posição ${ha(v.posicao_em, agora)}`;
    case 'sem_posicao': return 'rastreador cadastrado, nenhuma posição recebida';
    default: return 'cadastre o rastreador deste veículo';
  }
}
/** números do alto da tela */
export function resumo(veiculos = []) {
  const r = { total: veiculos.length, rastreados: 0, movendo: 0, parado: 0, desligado: 0, sem_sinal: 0, sem_posicao: 0, sem_rastreador: 0, excesso: 0, na_base: 0, fora: 0 };
  for (const v of veiculos) {
    if (r[v.estado] !== undefined) r[v.estado]++;
    if (v.dispositivo_id) r.rastreados++;
    if (v.excesso) r.excesso++;
    if (v.na_base === true) r.na_base++; else if (v.na_base === false && v.estado !== 'sem_sinal') r.fora++;
  }
  return r;
}
/** filtro por situação e busca por código, placa, motorista ou apelido; ordena por situação e código */
export function filtrar(veiculos = [], { estado: e = 'todos', busca = '' } = {}) {
  const t = busca.trim().toLowerCase();
  return veiculos.filter(v => (e === 'todos' || v.estado === e || (e === 'excesso' && v.excesso) || (e === 'fora' && v.na_base === false))
    && (!t || [v.codigo, v.placa, v.motorista, v.apelido, v.identificador].some(x => String(x || '').toLowerCase().includes(t))))
    .sort((a, b) => ORDEM.indexOf(a.estado) - ORDEM.indexOf(b.estado) || String(a.codigo).localeCompare(String(b.codigo)));
}
/** distância em km entre dois pontos (haversine) */
export function distanciaKm(aLat, aLng, bLat, bLng) {
  const r = (x) => x * Math.PI / 180, dLat = r(bLat - aLat), dLng = r(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
/**
 * resumo do trajeto: pontos = [[lat, lng, segundos, velocidade, ignição], ...] em ordem de hora.
 * Saltos impossíveis (mais de 200 km/h entre dois pontos) não entram na distância; parada = ficou a menos de 80 m por paradoMin ou mais.
 */
export function trajeto(pontos = [], paradoMin = 5) {
  const r = { pontos: pontos.length, km: 0, velMax: 0, inicio: null, fim: null, segMovendo: 0, paradas: [], linha: [] };
  if (!pontos.length) return r;
  r.inicio = pontos[0][2]; r.fim = pontos[pontos.length - 1][2];
  let ancora = pontos[0], ultimoNaAncora = pontos[0];
  const fecha = () => { const seg = ultimoNaAncora[2] - ancora[2]; if (seg >= paradoMin * 60) r.paradas.push({ lat: ancora[0], lng: ancora[1], de: ancora[2], ate: ultimoNaAncora[2], seg }); };
  r.linha.push([pontos[0][0], pontos[0][1]]);
  let a = pontos[0];   // último ponto aceito
  for (let i = 1; i < pontos.length; i++) {
    const b = pontos[i], km = distanciaKm(a[0], a[1], b[0], b[1]), seg = b[2] - a[2];
    if (seg > 0 && km / (seg / 3600) > 200) continue;   // salto de GPS
    a = b; r.linha.push([b[0], b[1]]);
    if (km * 1000 > 15) { r.km += km; r.segMovendo += Math.max(0, seg); }
    if (b[3] !== null && b[3] !== undefined && b[3] > r.velMax) r.velMax = b[3];
    if (distanciaKm(ancora[0], ancora[1], b[0], b[1]) * 1000 <= 80) ultimoNaAncora = b; else { fecha(); ancora = b; ultimoNaAncora = b; }
  }
  fecha();
  r.km = +r.km.toFixed(1); r.segParado = r.paradas.reduce((s, p) => s + p.seg, 0);
  return r;
}
/** coordenada digitada ("-8,283000" ou "-8.283") → número dentro do limite, ou null */
export function coordenada(v, limite) {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const n = Number(String(v).trim().replace(',', '.'));
  return Number.isFinite(n) && Math.abs(n) <= limite ? +n.toFixed(6) : null;
}
export const identificadorValido = (v) => /^[A-Za-z0-9._:-]{3,64}$/.test(String(v || '').trim());
/** caixa que enquadra os pontos no mapa: [[latMin, lngMin], [latMax, lngMax]] ou null */
export function enquadre(pontos = []) {
  const p = pontos.filter(x => x && x[0] !== null && x[1] !== null && Number.isFinite(+x[0]) && Number.isFinite(+x[1])); if (!p.length) return null;
  const la = p.map(x => +x[0]), lo = p.map(x => +x[1]);
  return [[Math.min(...la), Math.min(...lo)], [Math.max(...la), Math.max(...lo)]];
}
/** endereço que o fornecedor do rastreador chama */
export const endereco = (urlSupabase, empresaId) => `${String(urlSupabase || '').replace(/\/+$/, '')}/functions/v1/rastreamento?e=${empresaId}`;
/** comando de teste para o técnico do fornecedor (a chave entra no lugar de SUA_CHAVE) */
export const comandoTeste = (url, identificador = '860000000000001') =>
  `curl -X POST "${url}" -H "x-chave: SUA_CHAVE" -H "Content-Type: application/json" -d '{"dispositivo":"${identificador}","lat":-8.283,"lng":-35.976,"velocidade":40,"ignicao":true}'`;
/** validação dos parâmetros antes de salvar; devolve a mensagem do primeiro problema ou '' */
export function validarParametros(p) {
  const faixa = (v, a, b) => Number.isInteger(+v) && +v >= a && +v <= b;
  if (!faixa(p.parado_min, 1, 240)) return 'Tempo para considerar parado: de 1 a 240 minutos.';
  if (!faixa(p.sem_sinal_min, 2, 1440)) return 'Tempo para considerar sem sinal: de 2 a 1.440 minutos.';
  if (+p.sem_sinal_min <= +p.parado_min) return 'O tempo de sem sinal precisa ser maior que o de parado.';
  if (!faixa(p.velocidade_max, 20, 200)) return 'Limite de velocidade: de 20 a 200 km/h.';
  if (!faixa(p.atualizar_seg, 10, 600)) return 'Atualização da tela: de 10 a 600 segundos.';
  if (!faixa(p.guardar_dias, 7, 730)) return 'Guarda do histórico: de 7 a 730 dias.';
  if (!faixa(p.base_raio_m, 50, 5000)) return 'Raio da empresa: de 50 a 5.000 metros.';
  if ((p.base_lat === null) !== (p.base_lng === null)) return 'Informe a latitude e a longitude da empresa juntas.';
  return '';
}
