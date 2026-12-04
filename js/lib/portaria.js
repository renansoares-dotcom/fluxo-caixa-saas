// Portaria, etapa 1 (SQL 210, 04/12/2026) — regras puras, sem acesso ao banco (tests/portaria.test.js).
// Veículos e pessoas (entrada e saída), documentos e encomendas (protocolo e baixa) e saída de material.

export const CFG0 = { opera_papeis: ['admin', 'portaria'], consulta_papeis: ['admin', 'diretor', 'financeiro'], autoriza_papeis: ['admin', 'diretor', 'financeiro'], cancela_papeis: ['admin'],
  setores: ['Administrativo', 'Financeiro', 'Compras', 'Comercial', 'Produção', 'Almoxarifado', 'Expedição', 'Manutenção', 'Qualidade', 'RH', 'Diretoria'],
  tipos_documento: ['Correspondência', 'Nota fiscal', 'Boleto', 'Encomenda', 'Documento', 'Outro'],
  exigir_documento: true, exigir_destino: true, saida_exige_autorizacao: true, avisar_destinatario: true,
  retroativo_horas: 12, horas_alerta_permanencia: 12, dias_alerta_protocolo: 3 };

export const CATEGORIAS = { descarga: 'Descarga (fornecedor)', carga: 'Carga (expedição)', visitante: 'Visitante', prestador: 'Prestador de serviço',
  colaborador: 'Colaborador', proprio: 'Veículo da empresa', outro: 'Outro' };
export const CAT_VEICULO = ['descarga', 'carga', 'visitante', 'prestador', 'colaborador', 'proprio', 'outro'];
export const CAT_PESSOA = ['visitante', 'prestador', 'colaborador', 'outro'];
export const SIT_ACESSO = { dentro: ['Dentro', 'warn'], fora: ['Fora (a retornar)', 'info'], encerrado: ['Encerrado', 'pos'], cancelado: ['Cancelado', 'neg'] };
export const SIT_PROTOCOLO = { aguardando: ['Aguardando retirada', 'warn'], entregue: ['Entregue', 'pos'], devolvido: ['Devolvido ao remetente', 'info'], cancelado: ['Cancelado', 'neg'] };
export const SIT_SAIDA = { autorizada: ['Autorizada, a sair', 'warn'], saiu: ['Saiu', 'pos'], retornou: ['Retornou', 'pos'], cancelada: ['Cancelada', 'neg'] };
// perfis que cada parâmetro aceita (o banco confere de novo)
export const PAPEIS = { admin: 'Administrador', diretor: 'Diretor', financeiro: 'Financeiro', leitura: 'Leitura', compras: 'Compras', vendas: 'Vendas', producao: 'Produção', portaria: 'Portaria' };
export const PAPEIS_DE = { opera_papeis: ['admin', 'diretor', 'financeiro', 'compras', 'producao', 'portaria'], consulta_papeis: ['admin', 'diretor', 'financeiro', 'leitura', 'compras', 'vendas', 'producao'],
  autoriza_papeis: ['admin', 'diretor', 'financeiro', 'compras', 'vendas', 'producao'], cancela_papeis: ['admin', 'diretor', 'financeiro', 'portaria'] };

/** placa só com letras e números, em maiúsculas (ABC-1d23 → ABC1D23) */
export const placa = (t) => String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const placaValida = (t) => /^[A-Z0-9]{5,8}$/.test(placa(t));
/** placa para ler: ABC1D23 → ABC-1D23 (só nas de 7 posições, padrão brasileiro) */
export const placaFmt = (t) => { const p = placa(t); return p.length === 7 ? p.slice(0, 3) + '-' + p.slice(3) : p; };

const ms = (s) => (s ? new Date(s).getTime() : NaN);
/** veículo próprio: abre com a saída e fecha com o retorno */
export const ehProprio = (a) => a?.categoria === 'proprio';
/** quando o registro abriu (entrada; no veículo próprio, a saída) e quando fechou */
export const abertura = (a) => (ehProprio(a) ? a.saida_em : a.entrada_em);
export const fechamento = (a) => (a.situacao !== 'encerrado' ? null : ehProprio(a) ? a.entrada_em : a.saida_em);
/** minutos entre a abertura e o fechamento (ou até agora, se ainda em aberto) */
export function minutos(a, agora = Date.now()) {
  const i = ms(abertura(a)); if (isNaN(i)) return null;
  const f = a.situacao === 'encerrado' ? ms(fechamento(a)) : a.situacao === 'cancelado' ? NaN : +agora;
  return isNaN(f) ? null : Math.max(0, Math.round((f - i) / 60000));
}
export function duracao(min) {
  if (min == null) return '';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  if (h < 24) return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
  const d = Math.floor(h / 24), hh = h % 24;
  return hh ? `${d} d ${hh} h` : `${d} d`;
}
/** dentro há mais tempo que o limite dos parâmetros */
export const permanenciaLonga = (a, cfg = CFG0, agora = Date.now()) => a.situacao === 'dentro' && (minutos(a, agora) ?? 0) > (cfg.horas_alerta_permanencia || 12) * 60;
export const diasParado = (p, agora = Date.now()) => (p.situacao === 'aguardando' ? Math.floor((+agora - ms(p.recebido_em)) / 86400000) : 0);
export const protocoloParado = (p, cfg = CFG0, agora = Date.now()) => diasParado(p, agora) >= (cfg.dias_alerta_protocolo || 3);
/** saída que volta: aguardando retorno e, se a previsão passou, atrasada */
export const aguardaRetorno = (s) => s.situacao === 'saiu' && !!s.retorna;
export const retornoAtrasado = (s, hoje) => aguardaRetorno(s) && !!s.previsao_retorno && s.previsao_retorno < hoje;
/** quantas pessoas o registro representa (motorista ou visitante + acompanhantes) */
export const pessoasDe = (a) => (a.tipo === 'pessoa' ? 1 : 0) + (+a.acompanhantes || 0);

/** números do topo da tela, a partir das listas carregadas */
export function resumo({ acessos = [], protocolos = [], saidas = [] }, cfg = CFG0, agora = Date.now(), hoje = new Date(agora).toISOString().slice(0, 10)) {
  const dentro = acessos.filter(a => a.situacao === 'dentro');
  return { veiculosDentro: dentro.filter(a => a.tipo === 'veiculo').length, pessoasDentro: dentro.reduce((s, a) => s + pessoasDe(a), 0),
    propriosFora: acessos.filter(a => a.situacao === 'fora').length, permanenciaLonga: dentro.filter(a => permanenciaLonga(a, cfg, agora)).length,
    protocolosAguardando: protocolos.filter(p => p.situacao === 'aguardando').length, protocolosParados: protocolos.filter(p => protocoloParado(p, cfg, agora)).length,
    saidasAutorizadas: saidas.filter(s => s.situacao === 'autorizada').length, retornosPendentes: saidas.filter(aguardaRetorno).length,
    retornosAtrasados: saidas.filter(s => retornoAtrasado(s, hoje)).length };
}

const sem = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const casa = (busca, campos) => { const b = sem(busca).trim(); return !b || campos.some(c => sem(c).includes(b)) || campos.some(c => placa(c) && placa(c).includes(placa(busca)) && placa(busca).length >= 3); };
export function filtrarAcessos(L, { sit = 'todos', tipo = 'todos', busca = '' } = {}) {
  return L.filter(a => (sit === 'todos' || (sit === 'abertos' ? ['dentro', 'fora'].includes(a.situacao) : a.situacao === sit)) && (tipo === 'todos' || a.tipo === tipo || a.categoria === tipo)
    && casa(busca, [a.numero, a.placa, a.pessoa_nome, a.pessoa_documento, a.empresa_origem, a.destino_setor, a.destino_nome, a.documento_ref, a.motivo]));
}
export function filtrarProtocolos(L, { sit = 'todos', busca = '' } = {}) {
  return L.filter(p => (sit === 'todos' || p.situacao === sit) && casa(busca, [p.numero, p.tipo, p.remetente, p.entregador, p.referencia, p.destino_setor, p.destino_nome, p.baixa_para, p.descricao]));
}
export function filtrarSaidas(L, { sit = 'todos', busca = '' } = {}) {
  return L.filter(s => (sit === 'todos' || (sit === 'retorno' ? aguardaRetorno(s) : s.situacao === sit)) && casa(busca, [s.numero, s.nota_numero, s.descricao, s.destino, s.portador_nome, s.placa, s.motivo, s.autorizada_por_nome]));
}

/** confere o cadastro antes de enviar (o banco confere de novo); devolve a mensagem do primeiro problema ou '' */
export function validarAcesso(f, cfg = CFG0) {
  const proprio = f.categoria === 'proprio';
  if (!['veiculo', 'pessoa'].includes(f.tipo)) return 'Escolha veículo ou pessoa.';
  if (f.tipo === 'pessoa' && !CAT_PESSOA.includes(f.categoria)) return 'Categoria inválida para pessoa a pé.';
  if (f.tipo === 'veiculo' && !placaValida(f.placa)) return 'Informe a placa do veículo.';
  if (String(f.pessoa_nome || '').trim().length < 2) return f.tipo === 'veiculo' ? 'Informe o nome de quem dirige.' : 'Informe o nome de quem entra.';
  if (cfg.exigir_documento && !proprio && f.categoria !== 'colaborador' && !String(f.pessoa_documento || '').trim()) return 'Informe o documento de quem entra.';
  if (cfg.exigir_destino && !proprio && !String(f.destino_setor || '').trim() && !String(f.destino_nome || '').trim() && !f.destino_user) return 'Informe o setor ou a pessoa procurada.';
  return '';
}
export function validarProtocolo(f, cfg = CFG0) {
  if (!(cfg.tipos_documento || []).includes(f.tipo)) return 'Escolha o tipo do documento.';
  if (String(f.remetente || '').trim().length < 2) return 'Informe de quem veio.';
  if (!String(f.destino_setor || '').trim() && !String(f.destino_nome || '').trim() && !f.destino_user) return 'Informe para qual setor ou pessoa é.';
  return '';
}
export function validarSaida(f, cfg = CFG0, { autorizacao = false } = {}) {
  if (!String(f.portador_nome || '').trim()) return 'Informe quem está levando o material.';
  if (autorizacao) return '';
  if (!String(f.nota_numero || '').replace(/\D/g, '') && cfg.saida_exige_autorizacao) return 'Sem nota fiscal, o material só sai com autorização registrada.';
  if (String(f.descricao || '').trim().length < 2) return 'Descreva o material que está saindo.';
  if (f.placa && !placaValida(f.placa)) return 'Placa inválida.';
  return '';
}

/** lista em texto (um por linha) ⇄ lista dos parâmetros, sem repetidos nem vazios */
export const listaTexto = (L) => (L || []).join('\n');
export function listaDoTexto(t, max = 40) {
  const L = [...new Set(String(t || '').split('\n').map(x => x.trim()).filter(Boolean))];
  if (!L.length) throw new Error('Informe pelo menos um item.');
  if (L.length > max) throw new Error(`No máximo ${max} itens.`);
  if (L.some(x => x.length > 40)) throw new Error('Cada item pode ter até 40 letras.');
  return L;
}

// ---------- relatórios (corpo em HTML, no padrão da plataforma) ----------
const hora = (s) => (s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
export function livroHTML(L, { esc, agora = Date.now() }) {
  const linhas = L.map(a => `<tr><td class="c">${a.numero}</td><td>${a.tipo === 'veiculo' ? esc(placaFmt(a.placa)) : 'a pé'}</td><td>${esc(CATEGORIAS[a.categoria] || a.categoria)}</td>
    <td>${esc(a.pessoa_nome)}${a.pessoa_documento ? ` <span style="color:#555">(${esc(a.pessoa_documento)})</span>` : ''}${a.acompanhantes ? ` +${a.acompanhantes}` : ''}</td><td>${esc(a.empresa_origem || '')}</td>
    <td>${esc([a.destino_setor, a.destino_nome].filter(Boolean).join(' · '))}</td><td class="c">${hora(abertura(a))}</td><td class="c">${a.situacao === 'encerrado' ? hora(fechamento(a)) : esc(SIT_ACESSO[a.situacao][0])}</td>
    <td class="c">${duracao(minutos(a, agora))}</td><td>${esc(a.aberto_por_nome || '')}</td></tr>`).join('');
  const v = L.filter(a => a.tipo === 'veiculo' && a.situacao !== 'cancelado').length, p = L.filter(a => a.situacao !== 'cancelado').reduce((s, a) => s + pessoasDe(a), 0);
  return `<table><thead><tr><th class="c">Nº</th><th>Placa</th><th>Categoria</th><th>Motorista ou visitante</th><th>Empresa</th><th>Destino</th><th class="c">Abertura</th><th class="c">Fechamento</th><th class="c">Tempo</th><th>Porteiro</th></tr></thead>
    <tbody>${linhas || '<tr><td colspan="10" class="c">Nenhum registro no período.</td></tr>'}</tbody></table>
    <p>${L.length} registro(s): ${v} veículo(s) e ${p} pessoa(s) a pé ou acompanhante(s). No veículo da empresa, a abertura é a saída e o fechamento é o retorno.</p>`;
}
export function protocolosHTML(L, { esc }) {
  return `<table><thead><tr><th class="c">Nº</th><th class="c">Recebido</th><th>Tipo</th><th>Remetente</th><th>Referência</th><th class="c">Vol.</th><th>Para</th><th>Situação</th><th>Retirado por</th><th class="c">Baixa</th></tr></thead>
    <tbody>${L.map(p => `<tr><td class="c">${p.numero}</td><td class="c">${hora(p.recebido_em)}</td><td>${esc(p.tipo)}</td><td>${esc(p.remetente)}${p.entregador ? ` <span style="color:#555">(${esc(p.entregador)})</span>` : ''}</td><td>${esc(p.referencia || '')}</td>
      <td class="c">${p.volumes}</td><td>${esc([p.destino_setor, p.destino_nome].filter(Boolean).join(' · '))}</td><td>${esc(SIT_PROTOCOLO[p.situacao][0])}</td><td>${esc(p.baixa_para || '')}</td><td class="c">${p.baixa_em ? hora(p.baixa_em) : ''}</td></tr>`).join('')
      || '<tr><td colspan="10" class="c">Nenhum protocolo no período.</td></tr>'}</tbody></table><p>${L.length} protocolo(s), ${L.filter(p => p.situacao === 'aguardando').length} aguardando retirada.</p>`;
}
export function saidasHTML(L, { esc, dateBR }) {
  return `<table><thead><tr><th class="c">Nº</th><th>Documento</th><th>Material</th><th>Quantidade</th><th>Destino</th><th>Portador</th><th>Placa</th><th>Autorizado por</th><th class="c">Saída</th><th>Retorno</th></tr></thead>
    <tbody>${L.map(s => `<tr><td class="c">${s.numero}</td><td>${s.origem === 'nota' ? 'NF ' + esc(s.nota_numero) + (s.nota_id ? '' : ' (não localizada)') : 'Autorização'}</td><td>${esc(s.descricao)}</td><td>${esc(s.quantidade || '')}</td><td>${esc(s.destino || '')}</td>
      <td>${esc(s.portador_nome || '')}${s.portador_documento ? ` <span style="color:#555">(${esc(s.portador_documento)})</span>` : ''}</td><td>${esc(placaFmt(s.placa))}</td><td>${esc(s.autorizada_por_nome || '')}</td>
      <td class="c">${s.saiu_em ? hora(s.saiu_em) : esc(SIT_SAIDA[s.situacao][0])}</td><td>${!s.retorna ? 'não retorna' : s.situacao === 'retornou' ? hora(s.retornou_em) : s.situacao === 'cancelada' ? '' : 'previsto ' + (dateBR(s.previsao_retorno) || 'sem data')}</td></tr>`).join('')
      || '<tr><td colspan="10" class="c">Nenhuma saída no período.</td></tr>'}</tbody></table><p>${L.length} registro(s), ${L.filter(aguardaRetorno).length} aguardando retorno.</p>`;
}
