import { sb, state, q, loadCadastros, anosSelect, temArea, temRH, limparCacheCadastros } from './lib/data.js';
import { $, $$, esc, toast, fail, formData, loading, lerCores, modal } from './lib/ui.js';
// versão: a publicação (pages.yml) troca __VERSAO__ pela data e o commit; na cópia local fica "em teste"
for (const el of document.querySelectorAll('[data-versao]')) if (el.textContent.includes('__')) el.textContent = 'em teste';
import { SUPABASE_URL } from './config.js';
import { iniciarNotificacoes, pararNotificacoes } from './lib/notif.js';
import { iniciarBusca } from './lib/busca.js';
import { iniciarSelectBusca } from './lib/select-busca.js';
import { manualDaRota } from './lib/tutoriais.js';
import { abrirAjuda, fecharAjuda, iniciarTour } from './lib/ajuda-ui.js';
import { verificarAoEntrar, gerenciar as gerenciarMFA } from './lib/mfa.js';
import { iniciarChat, pararChat, setAberta as chatFechado } from './lib/chat.js';
import { alternarMini, fecharMini } from './lib/mini-chat.js';
import { carregarIdentidade } from './lib/identidade.js';
import { esquecerRegimes } from './lib/regime.js';
import { abrirLancamento } from './lib/lanc-form.js';
import { montarMenu, marcarTela, modoPainel, cliqueArea, fecharPainel } from './lib/menu.js';
import { codigoDa } from './lib/telas.js';
import { aplicarPendente } from './lib/relatorio-filtros.js';
import { abrirVariantes } from './lib/relatorio-variantes-ui.js';
import { instalarLeitor } from './lib/leitura-ui.js';
import { iniciarUso, pararUso, telaUso, cargaUso } from './lib/uso.js';
import { exigirTermo } from './lib/lgpd-termo.js';
import { iniciarOffline, guardarEntrada, lerEntrada } from './lib/offline.js';

// cada abertura da plataforma busca as telas atualizadas (evita ficar com uma versão antiga em cache)
const V = Date.now();
const routes = {
  'hoje': () => import(`./pages/hoje.js?v=${V}`),
  'agenda': () => import(`./pages/agenda.js?v=${V}`),
  'decisoes': () => import(`./pages/decisoes.js?v=${V}`),
  'decisao-dia': () => import(`./pages/decisao-dia.js?v=${V}`),
  'executivo': () => import(`./pages/executivo.js?v=${V}`),
  'compras': () => import(`./pages/compras-painel.js?v=${V}`),
  'compras/requisicoes': () => import(`./pages/compras-requisicoes.js?v=${V}`),
  'compras/pedidos': () => import(`./pages/compras-pedidos.js?v=${V}`),
  'compras/recebimentos': () => import(`./pages/compras-recebimentos.js?v=${V}`),
  'compras/importacao': () => import(`./pages/importacao.js?v=${V}`),
  'compras/cadastro-fornecedores': () => import(`./pages/compras-cadastro-fornecedores.js?v=${V}`),
  'rma': () => import(`./pages/rma.js?v=${V}`),
  'problemas': () => import(`./pages/problemas.js?v=${V}`),
  'estoque': () => import(`./pages/estoque.js?v=${V}`),
  'estoque/produtos': () => import(`./pages/produtos.js?v=${V}`),
  'estoque/depara': () => import(`./pages/produtos-depara.js?v=${V}`),
  'estoque/kardex': () => import(`./pages/estoque-kardex.js?v=${V}`),
  'estoque/parametros': () => import(`./pages/estoque-parametros.js?v=${V}`),
  'comercial': () => import(`./pages/comercial.js?v=${V}`),
  'comercial/carteira': () => import(`./pages/comercial-carteira.js?v=${V}`),
  'comercial/funil': () => import(`./pages/comercial-funil.js?v=${V}`),
  'comercial/mapa': () => import(`./pages/comercial-mapa.js?v=${V}`),
  'comercial/comissoes': () => import(`./pages/comercial-comissoes.js?v=${V}`),
  'comercial/competitividade': () => import(`./pages/comercial-competitividade.js?v=${V}`),
  'comercial/cadastro-reforma': () => import(`./pages/comercial-cadastro-reforma.js?v=${V}`),
  'comercial/atendimento': () => import(`./pages/comercial-atendimento.js?v=${V}`),
  'comercial/pos-venda': () => import(`./pages/comercial-pos-venda.js?v=${V}`),
  'comercial/vendedores': () => import(`./pages/comercial-vendedores.js?v=${V}`),
  'aprovacoes': () => import(`./pages/aprovacoes.js?v=${V}`),
  'orcamento-cc': () => import(`./pages/orcamento-cc.js?v=${V}`),
  'config/email': () => import(`./pages/config-email.js?v=${V}`),
  'config/whatsapp': () => import(`./pages/config-whatsapp.js?v=${V}`),
  'fidc-recompras': () => import(`./pages/fidc-recompras.js?v=${V}`),
  'lanc-regras': () => import(`./pages/lanc-regras.js?v=${V}`),
  'lanc-recorrentes': () => import(`./pages/lanc-recorrentes.js?v=${V}`),
  'meus-avisos': () => import(`./pages/meus-avisos.js?v=${V}`),
  'preimpressao': () => import(`./pages/preimpressao.js?v=${V}`),
  'preimpressao/artes': () => import(`./pages/preimpressao-artes.js?v=${V}`),
  'portal-clientes': () => import(`./pages/portal-admin.js?v=${V}`),
  'producao': () => import(`./pages/producao.js?v=${V}`),
  'producao/ordens': () => import(`./pages/producao-ordens.js?v=${V}`),
  'producao/programacao': () => import(`./pages/producao-programacao.js?v=${V}`),
  'producao/sequenciamento': () => import(`./pages/producao-sequenciamento.js?v=${V}`),
  'producao/terminal': () => import(`./pages/producao-terminal.js?v=${V}`),
  'producao/cadastros': () => import(`./pages/producao-cadastros.js?v=${V}`),
  'producao/importar': () => import(`./pages/producao-importar.js?v=${V}`),
  'manutencao': () => import(`./pages/manutencao.js?v=${V}`),
  'manutencao/ordens': () => import(`./pages/manutencao-ordens.js?v=${V}`),
  'manutencao/equipamentos': () => import(`./pages/manutencao-equipamentos.js?v=${V}`),
  'manutencao/celular': () => import(`./pages/manutencao-celular.js?v=${V}`),
  'qualidade': () => import(`./pages/qualidade.js?v=${V}`),
  'qualidade/inspecoes': () => import(`./pages/qualidade-inspecoes.js?v=${V}`),
  'qualidade/nao-conformidades': () => import(`./pages/qualidade-rnc.js?v=${V}`),
  'qualidade/planos': () => import(`./pages/qualidade-planos.js?v=${V}`),
  'tintas': () => import(`./pages/tintas.js?v=${V}`),
  'tintas/ordens': () => import(`./pages/tintas-ordens.js?v=${V}`),
  'tintas/receitas': () => import(`./pages/tintas-receitas.js?v=${V}`),
  'producao/planta': () => import(`./pages/producao-planta.js?v=${V}`),
  'logistica': () => import(`./pages/logistica.js?v=${V}`),
  'logistica/motorista': () => import(`./pages/logistica-motorista.js?v=${V}`),
  'portaria': () => import(`./pages/portaria.js?v=${V}`),
  'logistica/rastreamento': () => import(`./pages/logistica-rastreamento.js?v=${V}`),
  'logistica/frota': () => import(`./pages/logistica-frota.js?v=${V}`),
  'logistica/fretes': () => import(`./pages/logistica-fretes.js?v=${V}`),
  'logistica/gestao-frota': () => import(`./pages/frota.js?v=${V}`),
  'logistica/indicadores': () => import(`./pages/logistica-indicadores.js?v=${V}`),
  'rh/colaboradores': () => import(`./pages/rh-colaboradores.js?v=${V}`),
  'rh/folha': () => import(`./pages/rh-folha.js?v=${V}`),
  'rh/decimo': () => import(`./pages/rh-decimo.js?v=${V}`),
  'rh/ferias': () => import(`./pages/rh-ferias.js?v=${V}`),
  'rh/rescisoes': () => import(`./pages/rh-rescisoes.js?v=${V}`),
  'rh/sst': () => import(`./pages/rh-sst.js?v=${V}`),
  'rh/documentos': () => import(`./pages/rh-documentos.js?v=${V}`),
  'rh/horas': () => import(`./pages/rh-horas.js?v=${V}`),
  'rh/recrutamento': () => import(`./pages/rh-recrutamento.js?v=${V}`),
  'avaliar-candidatos': () => import(`./pages/recrutamento-gestor.js?v=${V}`),
  'portal': () => import(`./pages/portal.js?v=${V}`),
  'dashboard': () => import(`./pages/dashboard.js?v=${V}`),
  'lancamentos': () => import(`./pages/lancamentos.js?v=${V}`),
  'conciliacao': () => import(`./pages/conciliacao.js?v=${V}`),
  'notas': () => import(`./pages/notas.js?v=${V}`),
  'fiscal/apuracao': () => import(`./pages/fiscal-apuracao.js?v=${V}`),
  'fiscal/notas-debito': () => import(`./pages/fiscal-notas-debito.js?v=${V}`),
  'abertos': () => import(`./pages/abertos.js?v=${V}`),
  'cobranca': () => import(`./pages/cobranca.js?v=${V}`),
  'cheques': () => import(`./pages/cheques.js?v=${V}`),
  'creditos': () => import(`./pages/creditos.js?v=${V}`),
  'conta-fornecedor': () => import(`./pages/conta-fornecedor.js?v=${V}`),
  'paraquedas': () => import(`./pages/paraquedas.js?v=${V}`),
  'autorizacao': () => import(`./pages/autorizacao.js?v=${V}`),
  'fluxo-mensal': () => import(`./pages/fluxo-mensal.js?v=${V}`),
  'fluxo-diario': () => import(`./pages/fluxo-diario.js?v=${V}`),
  'necessidade-caixa': () => import(`./pages/necessidade-caixa.js?v=${V}`),
  'dre': () => import(`./pages/dre.js?v=${V}`),
  'contab/balancete': () => import(`./pages/contab-balancete.js?v=${V}`),
  'contab/depara': () => import(`./pages/contab-depara.js?v=${V}`),
  'contab/balanco': () => import(`./pages/contab-balanco.js?v=${V}`),
  'contab/indices': () => import(`./pages/contab-indices.js?v=${V}`),
  'contab/fechamento': () => import(`./pages/contab-fechamento.js?v=${V}`),
  'contab/centros': () => import(`./pages/contab-centros.js?v=${V}`),
  'estoque/implantacao': () => import(`./pages/estoque-implantacao.js?v=${V}`),
  'producao/oee': () => import(`./pages/producao-oee.js?v=${V}`),
  'producao/custos': () => import(`./pages/producao-custos.js?v=${V}`),
  'producao/rastreio': () => import(`./pages/producao-rastreio.js?v=${V}`),
  'manutencao/preventivas': () => import(`./pages/manutencao-preventivas.js?v=${V}`),
  'tintas/previsao': () => import(`./pages/tintas-previsao.js?v=${V}`),
  'recuperadora': () => import(`./pages/rec-painel.js?v=${V}`),
  'recuperadora/entradas': () => import(`./pages/rec-entradas.js?v=${V}`),
  'recuperadora/lotes': () => import(`./pages/rec-lotes.js?v=${V}`),
  'recuperadora/parametros': () => import(`./pages/rec-parametros.js?v=${V}`),
  'recuperadora/processamento': () => import(`./pages/rec-processamento.js?v=${V}`),
  'recuperadora/qualidade': () => import(`./pages/rec-qualidade.js?v=${V}`),
  'recuperadora/rendimento': () => import(`./pages/rec-rendimento.js?v=${V}`),
  'recuperadora/balanco': () => import(`./pages/rec-balanco.js?v=${V}`),
  'recuperadora/ambiental': () => import(`./pages/rec-ambiental.js?v=${V}`),
  'recuperadora/fiscal': () => import(`./pages/rec-fiscal.js?v=${V}`),
  'recuperadora/expedicao': () => import(`./pages/rec-expedicao.js?v=${V}`),
  'estoque/reposicao': () => import(`./pages/estoque-reposicao.js?v=${V}`),
  'estoque/inventario': () => import(`./pages/estoque-inventario.js?v=${V}`),
  'estoque/inventario-geral': () => import(`./pages/estoque-inventario-geral.js?v=${V}`),
  'estoque/recebimento': () => import(`./pages/estoque-recebimento.js?v=${V}`),
  'estoque/enderecos': () => import(`./pages/estoque-enderecos.js?v=${V}`),
  'estoque/patrimonio': () => import(`./pages/estoque-patrimonio.js?v=${V}`),
  'arquivo': () => import(`./pages/arquivo.js?v=${V}`),
  'processos': () => import(`./pages/processos.js?v=${V}`),
  'contab/dre': () => import(`./pages/contab-dre.js?v=${V}`),
  'contab/dfc': () => import(`./pages/contab-dfc.js?v=${V}`),
  'estoque/cadastro-notas': () => import(`./pages/cadastro-notas.js?v=${V}`),
  'contab/imobilizado': () => import(`./pages/imobilizado.js?v=${V}`),
  'contab/imobilizado-parametros': () => import(`./pages/imobilizado-parametros.js?v=${V}`),
  'contab/inventario': () => import(`./pages/inventario-patrimonial.js?v=${V}`),
  'conferencia': () => import(`./pages/conferencia.js?v=${V}`),
  'fechamento': () => import(`./pages/fechamento.js?v=${V}`),
  'tutoriais': () => import(`./pages/tutoriais.js?v=${V}`),
  'suporte': () => import(`./pages/suporte.js?v=${V}`),
  'conversas': () => import(`./pages/conversas.js?v=${V}`),
  'orcamento': () => import(`./pages/orcamento.js?v=${V}`),
  'orcado-realizado': () => import(`./pages/orcado-realizado.js?v=${V}`),
  'controle-orcamento': () => import(`./pages/controle-orcamento.js?v=${V}`),
  'fidc': () => import(`./pages/fidc.js?v=${V}`),
  'fidc-propostas': () => import(`./pages/fidc-propostas.js?v=${V}`),
  'fidc-carteira': () => import(`./pages/fidc-carteira.js?v=${V}`),
  'duplicatas': () => import(`./pages/duplicatas.js?v=${V}`),
  'cadastros/plano': () => import(`./pages/cad-plano.js?v=${V}`),
  'cadastros/contas': () => import(`./pages/cad-contas.js?v=${V}`),
  'cadastros/favorecidos': () => import(`./pages/cad-favorecidos.js?v=${V}`),
  'cadastros/qualidade': () => import(`./pages/cad-qualidade.js?v=${V}`),
  'cadastros/centros': () => import(`./pages/cad-centros.js?v=${V}`),
  'cadastros/empresa': () => import(`./pages/cad-empresa.js?v=${V}`),
  'contratos': () => import(`./pages/contratos.js?v=${V}`),
  'config': () => import(`./pages/config.js?v=${V}`),
  'auditoria': () => import(`./pages/auditoria.js?v=${V}`),
  'uso': () => import(`./pages/uso.js?v=${V}`),
  'lgpd': () => import(`./pages/lgpd.js?v=${V}`),
  'integracoes': () => import(`./pages/integracoes.js?v=${V}`),
  'notas/sefaz': () => import(`./pages/notas-sefaz.js?v=${V}`),
  'notas/emissao': () => import(`./pages/nfe-emissao.js?v=${V}`),
  'diretoria': () => import(`./pages/diretoria.js?v=${V}`),
  'perguntar': () => import(`./pages/perguntar.js?v=${V}`),
  'relatorios': () => import(`./pages/relatorios.js?v=${V}`),
  'relatorios/emitidos': () => import(`./pages/relatorios-emitidos.js?v=${V}`),
  'almoxarifado': () => import(`./pages/almoxarifado.js?v=${V}`),
};

// ---------- Tema ----------
const savedTheme = (() => { try { return localStorage.getItem('fc-theme'); } catch { return null; } })();
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
instalarLeitor();   // leitor de código de barras: leitura em qualquer tela
$('#filtros-btn') && ($('#filtros-btn').onclick = () => { if (state.empresa?.id) abrirVariantes(); });
$('#theme-btn').onclick = () => {
  const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('fc-theme', next); } catch {}
  render();
};

function show(view) {
  for (const id of ['auth-view', 'empresa-view', 'app-view']) $('#' + id).classList.toggle('hidden', id !== view);
}

// ---------- Autenticação ----------
let modoCadastro = false;
$('#auth-toggle').onclick = () => {
  modoCadastro = !modoCadastro;
  $('#auth-submit').textContent = modoCadastro ? 'Criar conta' : 'Entrar';
  $('#auth-toggle').textContent = modoCadastro ? 'Já tenho conta' : 'Não tem conta? Cadastre-se';
};
$('#auth-form').onsubmit = async (e) => {
  e.preventDefault();
  const { email, password } = formData(e.target);
  const msg = $('#auth-msg'); msg.textContent = '';
  try {
    if (modoCadastro) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split('#')[0] } });
      if (error) throw error;
      if (!data.session) msg.textContent = 'Conta criada. Confira seu e-mail para confirmar o cadastro e depois entre.';
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
  } catch (err) { msg.innerHTML = `<span class="neg">${esc(err.message)}</span>`; }
};
// entrada com Google/Microsoft (melhoria 10.2): as formas de entrar vêm de plataforma_login (lida sem login)
async function prepararLoginSocial() {
  let c = null; try { const { data } = await sb.from('plataforma_login').select('*').eq('id', 1).maybeSingle(); c = data; } catch {}
  if (!c) return;
  const box = $('#auth-sociais'), form = $('#auth-form');
  const bt = [c.google && ['google', 'Entrar com Google'], c.microsoft && ['azure', 'Entrar com Microsoft']].filter(Boolean);
  box.innerHTML = bt.map(([p, t]) => `<button class="btn auth-social" type="button" data-prov="${p}">${t}</button>`).join('') + (c.aviso ? `<p class="small muted">${esc(c.aviso)}</p>` : '')
    + (bt.length && c.senha ? '<div class="auth-ou"><span>ou</span></div>' : '') + (!c.senha ? '<button class="btn link" type="button" id="auth-mostrar-senha">Entrar com e-mail e senha</button>' : '');
  box.classList.toggle('hidden', !bt.length && c.senha);
  if (!c.senha) form.classList.add('hidden');
  box.onclick = async (e) => {
    if (e.target.id === 'auth-mostrar-senha') { form.classList.remove('hidden'); e.target.remove(); return; }
    const p = e.target.closest('[data-prov]')?.dataset.prov; if (!p) return;
    const { error } = await sb.auth.signInWithOAuth({ provider: p, options: { redirectTo: location.href.split('#')[0], ...(p === 'azure' ? { scopes: 'email' } : {}) } });
    if (error) $('#auth-msg').innerHTML = `<span class="neg">${esc(/not enabled|provider/i.test(error.message) ? 'Esta forma de entrar ainda não foi ativada no servidor. Use e-mail e senha.' : error.message)}</span>`;
  };
}
prepararLoginSocial();
$('#tour-btn').onclick = (e) => { e.preventDefault(); iniciarTour(true); };
$('#auth-reset').onclick = async () => {
  const email = $('#auth-form [name=email]').value;
  if (!email) return toast('Digite seu e-mail primeiro', true);
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] });
  error ? fail(error) : toast('Enviamos um link de redefinição para seu e-mail');
};
// ---------- Convite (link ?convite=…) ----------
const conviteToken = new URLSearchParams(location.search).get('convite');
async function prepararConvite() {
  if (!conviteToken) return;
  const box = $('#auth-convite');
  try {
    const { data, error } = await sb.rpc('ver_convite', { p_token: conviteToken });
    if (error) throw error;
    const c = data?.[0];
    box.classList.remove('hidden');
    if (!c) { box.innerHTML = '<span class="neg">Este convite não vale mais (já usado, cancelado ou vencido). Peça um novo ao administrador.</span>'; return; }
    box.innerHTML = `Convite para entrar em <strong>${esc(c.empresa)}</strong> como <strong>${esc(c.papel)}</strong>.<br>Crie sua senha abaixo. Se já tem conta, clique em “Já tenho conta” e entre normalmente.`;
    $('#auth-form [name=email]').value = c.email;
    if (!modoCadastro) $('#auth-toggle').click();
  } catch (err) { box.classList.remove('hidden'); box.innerHTML = `<span class="neg">${esc(err.message)}</span>`; }
}
prepararConvite();

// ---------- Nova senha (link "Esqueci minha senha" ou botão "Alterar senha") ----------
function trocarSenha(recuperacao = false) {
  const m = modal({
    title: recuperacao ? 'Crie sua nova senha' : 'Alterar senha',
    body: `<form id="ns-form" class="form">
      ${recuperacao ? '<p class="muted small" style="margin-top:0">Você entrou pelo link de recuperação. Defina a nova senha para usar nos próximos acessos.</p>' : ''}
      <label>Nova senha<input type="password" name="p1" required minlength="6" autocomplete="new-password"></label>
      <label>Repita a nova senha<input type="password" name="p2" required minlength="6" autocomplete="new-password"></label>
      <div id="ns-msg" class="msg"></div>
      <button class="btn primary" type="submit">Salvar nova senha</button></form>`,
    onMount: (el, close) => {
      $('#ns-form', el).onsubmit = async (ev) => {
        ev.preventDefault();
        const { p1, p2 } = formData(ev.target); const msg = $('#ns-msg', el);
        if (p1 !== p2) { msg.innerHTML = '<span class="neg">As duas senhas não são iguais.</span>'; return; }
        const { error } = await sb.auth.updateUser({ password: p1 });
        if (error) { msg.innerHTML = `<span class="neg">${esc(error.message)}</span>`; return; }
        close(); toast('Senha alterada. Use a nova senha no próximo acesso.');
      };
    },
  });
  setTimeout(() => $('#ns-form [name=p1]', m.el)?.focus(), 50);
}
$('#trocar-senha').onclick = () => trocarSenha(false);

const logout = async () => { limparCacheCadastros(); pararUso(); pararNotificacoes(); fecharMini(); pararChat(); await sb.auth.signOut(); location.hash = ''; };
$('#logout').onclick = logout; $('#logout-2').onclick = logout;
$('#mfa-btn') && ($('#mfa-btn').onclick = () => gerenciarMFA());
// balão do topo: no computador abre o mini-chat por cima da tela; no celular vai para a tela Conversas
$('#chat-btn') && ($('#chat-btn').onclick = (e) => { if (matchMedia('(max-width: 900px)').matches || location.hash.startsWith('#/conversas')) return; e.preventDefault(); alternarMini(); });

// ---------- Empresas ----------
async function escolherEmpresa() {
  show('empresa-view');
  const list = $('#empresa-list'); loading(list);
  try {
    let podeCriar = false;
    try { podeCriar = !!(await q(sb.rpc('pode_criar_empresa'))); } catch {}
    $('#empresa-form').classList.toggle('hidden', !podeCriar);
    const rows = await q(sb.from('membros').select('*, empresas(*)').eq('user_id', state.user.id));
    if (!rows.length) list.innerHTML = podeCriar
      ? '<p class="muted">Você ainda não participa de nenhuma empresa. Crie a primeira abaixo, ou peça a um administrador para adicionar seu e-mail.</p>'
      : '<p class="muted">Você ainda não participa de nenhuma empresa. Peça ao administrador um convite para o seu e-mail; depois saia e entre de novo que o acesso aparece aqui.</p>';
    else list.innerHTML = rows.map(r => `<div class="empresa-item" data-id="${r.empresas.id}">
      <div><strong>${esc(r.empresas.nome)}</strong><div class="muted small">${esc(r.empresas.cnpj || '')}</div></div>
      <span class="badge negoc">${esc(r.papel)}</span></div>`).join('');
    $$('.empresa-item', list).forEach(el => el.onclick = () => {
      const r = rows.find(x => x.empresas.id === el.dataset.id);
      entrarEmpresa(r.empresas, r.papel, r.areas);
    });
    if (rows.length === 1 && !sessionStorage.getItem('fc-escolher')) entrarEmpresa(rows[0].empresas, rows[0].papel, rows[0].areas);
  } catch (e) { fail(e); }
}
$('#empresa-form').onsubmit = async (e) => {
  e.preventDefault();
  const { nome, cnpj, regime, vigencia_inicio, cnae, anexo, uf } = formData(e.target);
  try {
    // com o regime: criar_empresa_completa (SQL 078) grava o regime e ajusta as contas de tributos do plano modelo
    const trib = regime ? { regime, vigencia_inicio: vigencia_inicio || null, uf: uf || null, cnae_principal: cnae || null, fonte: 'Informado na criação da empresa',
      simples_atividades: regime === 'simples' && (anexo || cnae) ? [{ cnae: cnae || null, descricao: null, anexo: anexo || null, fator_r: anexo === 'V' }] : [] } : null;
    const id = trib ? await q(sb.rpc('criar_empresa_completa', { p_nome: nome, p_cnpj: cnpj || null, p_ano: vigencia_inicio ? +vigencia_inicio.slice(0, 4) : null, p_trib: trib }))
      : await q(sb.rpc('criar_empresa', { p_nome: nome, p_cnpj: cnpj }));
    const emp = await q(sb.from('empresas').select('*').eq('id', id).single());
    toast('Empresa criada com um plano de contas modelo');
    entrarEmpresa(emp, 'admin');
  } catch (err) { fail(err); }
};
$('#empresa-form [name=regime]').onchange = (e) => { $('#empresa-form .nt-simples').hidden = e.target.value !== 'simples'; };
$('#empresa-switch').onclick = () => { sessionStorage.setItem('fc-escolher', '1'); fecharMini(); pararChat(); state.empresa = null; state.cad = null; escolherEmpresa(); };

// esconde do menu as áreas que o usuário não acessa (Dashboard faz parte do Financeiro)
function aplicarAreas() {
  $$('#nav .nav-area[data-area]').forEach(el => { if (['fin', 'com', 'cmp', 'prd', 'log', 'cpd', 'cont'].includes(el.dataset.area)) el.hidden = !temArea(el.dataset.area); });
  for (const r of ['decisao-dia', 'decisoes', 'executivo']) { const a = $(`#nav a[data-route="${r}"]`); if (a) a.hidden = !temArea('fin'); }
  const pain = $('#nav .nav-area[data-area="pain"]'); if (pain) pain.hidden = !temArea('fin');
  // RH: só administrador ou quem tem a área "rh" marcada (sem marcação não dá acesso — salário é sigiloso)
  const rh = $('#nav .nav-area[data-area="rh"]'); if (rh) rh.hidden = !temRH();
}
// perfil de acesso por tela (melhoria 10.2): só nos papéis de menu completo; esconde o que o perfil não inclui
const TELAS_LIVRES = ['tutoriais', 'suporte', 'meus-avisos', 'conversas', 'portal', 'avaliar-candidatos', 'relatorios/emitidos', 'almoxarifado'];
async function aplicarPerfil(empresa, papel) {
  $$('#nav a[data-perfil-oculto]').forEach(a => { a.hidden = false; delete a.dataset.perfilOculto; });
  $$('#nav .nav-area[data-perfil-oculto]').forEach(a => { a.hidden = false; delete a.dataset.perfilOculto; });
  state.telas = null; state.perfilNome = null;
  if (!['financeiro', 'diretor', 'leitura'].includes(papel)) return;
  let t = null; try { t = await q(sb.rpc('minhas_telas', { p_empresa: empresa })); } catch { return; }
  if (!t) return;
  state.telas = new Set([...(t.telas || []), ...TELAS_LIVRES]); state.perfilNome = t.perfil;
  $$('#nav a[data-route]').forEach(a => { if (!a.hidden && !state.telas.has(a.dataset.route)) { a.hidden = true; a.dataset.perfilOculto = '1'; } });
  $$('#nav .nav-area').forEach(ar => { if (!ar.hidden && ![...ar.querySelectorAll('a[data-route]')].some(a => !a.hidden)) { ar.hidden = true; ar.dataset.perfilOculto = '1'; } });
}
// Recuperadora (SQL 151): módulo ligado por empresa; desligado, só quem configura vê os Parâmetros para ligar
async function aplicarRecuperadora(empresa, papel) {
  const links = $$('#nav a.nav-rec'); if (!links.length) return;
  let modo = 'desligado'; try { modo = (await q(sb.from('rec_config').select('modo').eq('empresa_id', empresa).maybeSingle()))?.modo || 'desligado'; } catch {}
  if (state.empresa?.id !== empresa) return;
  const pcp = ['admin', 'financeiro', 'diretor'].includes(papel);
  links.forEach(a => { const ocultar = modo === 'desligado' && !(pcp && a.dataset.route === 'recuperadora/parametros');
    if (ocultar && !a.hidden) { a.hidden = true; a.dataset.recOculto = '1'; } else if (!ocultar && a.dataset.recOculto) { a.hidden = false; delete a.dataset.recOculto; } });
  const sec = $('#nav .nav-sec-rec'); if (sec) sec.hidden = !links.some(a => !a.hidden);
}
document.addEventListener('rec-config', () => { if (state.empresa) aplicarRecuperadora(state.empresa.id, state.papel).catch(() => {}); });
// RMA da recuperação judicial (SQL 162): função ligada por empresa; desligada, só o administrador vê o link (para poder ativar)
// Portaria (SQL 210): o item só aparece para quem opera, consulta ou autoriza saída (parâmetros da portaria)
// Avaliar candidatos (SQL 215): o menu só aparece para quem é gestor de uma vaga ou tem entrevista marcada
async function aplicarGestorVagas(empresa) {
  const a = $('#nav a[data-route="avaliar-candidatos"]'); if (!a) return;
  let ve = false; try { ve = !!(await q(sb.rpc('recr_gestor_tem', { p_empresa: empresa }))); } catch {}
  if (state.empresa?.id !== empresa) return;
  if (['motorista', 'colaborador', 'portaria'].includes(state.papel)) ve = false;   // papéis de tela única não avaliam
  a.hidden = !ve;
}
async function aplicarPortaria(empresa) {
  const a = $('#nav a[data-route="portaria"]'); if (!a) return;
  let ve = false; try { ve = !!(await q(sb.rpc('port_ve', { p_empresa: empresa }))); } catch {}
  if (state.empresa?.id !== empresa) return;
  if (ve && state.telas && !state.telas.has('portaria')) ve = false;   // perfil de acesso por tela sem a Portaria
  if (ve && a.dataset.portOculto) { a.hidden = false; delete a.dataset.portOculto;
    const ar = a.closest('.nav-area'); if (ar?.dataset.perfilOculto) { ar.hidden = false; delete ar.dataset.perfilOculto; } }
  else if (!ve && !a.hidden) { a.hidden = true; a.dataset.portOculto = '1'; }
}
// Rastreamento da frota (SQL 211): o item só aparece para quem consulta (parâmetros do rastreamento)
async function aplicarRastreamento(empresa) {
  const a = $('#nav a[data-route="logistica/rastreamento"]'); if (!a) return;
  let ve = false; try { ve = !!(await q(sb.rpc('rast_ve', { p_empresa: empresa }))); } catch {}
  if (state.empresa?.id !== empresa) return;
  if (ve && state.telas && !state.telas.has('logistica/rastreamento')) ve = false;   // perfil de acesso por tela sem o Rastreamento
  if (ve && a.dataset.rastOculto) { a.hidden = false; delete a.dataset.rastOculto;
    const ar = a.closest('.nav-area'); if (ar?.dataset.perfilOculto) { ar.hidden = false; delete ar.dataset.perfilOculto; } }
  else if (!ve && !a.hidden) { a.hidden = true; a.dataset.rastOculto = '1'; }
}
document.addEventListener('rast-config', () => { if (state.empresa) aplicarRastreamento(state.empresa.id).catch(() => {}); });
async function aplicarRma(empresa, papel) {
  const a = $('#nav a.nav-rma'); if (!a) return;
  let ativo = false; try { ativo = !!(await q(sb.from('rma_config').select('ativo').eq('empresa_id', empresa).maybeSingle()))?.ativo; } catch {}
  if (state.empresa?.id !== empresa) return;
  const ocultar = !ativo && papel !== 'admin';
  if (ocultar && !a.hidden) { a.hidden = true; a.dataset.rmaOculto = '1'; } else if (!ocultar && a.dataset.rmaOculto) { a.hidden = false; delete a.dataset.rmaOculto; }
}
document.addEventListener('rma-config', () => { if (state.empresa) aplicarRma(state.empresa.id, state.papel).catch(() => {}); });
// primeira tela liberada no menu (para onde vai quem não tem o Financeiro)
function primeiraRota() {
  const a = $$('#nav a[data-route]').find(x => !x.hidden && !x.closest('.nav-area')?.hidden && x.dataset.route !== 'conversas');
  return a?.dataset.route || 'cadastros/plano';
}
const areaDaRota = (route) => ['decisao-dia', 'decisoes', 'executivo'].includes(route) ? 'fin' : $(`#nav a[data-route="${route}"]`)?.closest('.nav-area')?.dataset.area;

// número de aprovações pendentes ao lado de "Minhas aprovações" no menu (a cada 5 minutos)
let apTimer = null;
async function contarAprovacoesMenu() {
  clearInterval(apTimer);
  const conta = async () => { if (!state.empresa) return; const { contarAprovacoes } = await import(`./pages/aprovacoes.js?v=${V}`); const n = await contarAprovacoes();
    document.querySelectorAll('.ap-n').forEach(el => { el.hidden = !n; el.textContent = n > 99 ? '99+' : n; }); };
  conta().catch(() => {}); apTimer = setInterval(() => conta().catch(() => {}), 300000);
}

async function entrarEmpresa(emp, papel, areas) {
  sessionStorage.removeItem('fc-escolher');
  state.empresa = emp; state.papel = papel; state.cad = null; esquecerRegimes();
  state.areas = Array.isArray(areas) && areas.length ? areas : null;
  aplicarAreas();
  iniciarNotificacoes();
  iniciarUso().catch(() => {});
  exigirTermo(sb, 'lgpd_entrar', { p_empresa: emp.id }, { sair: logout }).catch(() => {});   // grava o último acesso e pede o termo (SQL 100)
  contarAprovacoesMenu();
  iniciarChat();
  iniciarBusca();
  iniciarSelectBusca();
  try { localStorage.setItem('fc-empresa', emp.id); } catch {}
  guardarEntrada(state.user.id, emp, papel, areas);
  $('#empresa-switch').textContent = emp.nome + ' ▾';
  $('#user-email').textContent = state.user.email;
  anosSelect($('#ano-global'));
  show('app-view');
  try { await loadCadastros(); } catch (e) { fail(e); }
  carregarIdentidade(emp.id).catch(() => {});
  // papel "compras": só a tela de paraquedas (o banco também não deixa ler o resto)
  document.body.classList.toggle('so-compras', papel === 'compras');
  document.body.classList.toggle('so-vendas', papel === 'vendas');
  document.body.classList.toggle('so-producao', papel === 'producao');
  document.body.classList.toggle('so-motorista', papel === 'motorista');
  document.body.classList.toggle('so-colaborador', papel === 'colaborador');
  document.body.classList.toggle('so-portaria', papel === 'portaria');
  $$('#nav .nav-audit').forEach(el => el.hidden = !['admin', 'diretor'].includes(papel));
  $$('#nav .nav-admin').forEach(el => el.hidden = papel !== 'admin');
  await aplicarPerfil(emp.id, papel);
  aplicarRecuperadora(emp.id, papel).catch(() => {});
  aplicarRma(emp.id, papel).catch(() => {});
  aplicarPortaria(emp.id).catch(() => {});
  aplicarGestorVagas(emp.id).catch(() => {});
  aplicarRastreamento(emp.id).catch(() => {});
  setTimeout(() => iniciarTour().catch(() => {}), 1500);   // tour de boas-vindas (melhoria 10.5): só na primeira vez
  if (papel === 'compras') { if (!rotaDeCompras(location.hash.replace(/^#\//, ''))) location.hash = '#/compras'; else render(); return; }
  if (papel === 'vendas') { if (!rotaDeVendas(location.hash.replace(/^#\//, ''))) location.hash = '#/comercial'; else render(); return; }
  if (papel === 'producao') { if (!rotaDeProducao(location.hash.replace(/^#\//, ''))) location.hash = '#/producao/terminal'; else render(); return; }
  if (papel === 'motorista') { if (!rotaDeMotorista(location.hash.replace(/^#\//, ''))) location.hash = '#/logistica/motorista'; else render(); return; }
  if (papel === 'colaborador') { if (!rotaDeColaborador(location.hash.replace(/^#\//, ''))) location.hash = '#/portal'; else render(); return; }
  if (papel === 'portaria') { if (!rotaDePortaria(location.hash.replace(/^#\//, ''))) location.hash = '#/portaria'; else render(); return; }
  if (!location.hash || location.hash === '#/') location.hash = '#/' + (temArea('fin') ? 'hoje' : primeiraRota()); else render();
}

$('#ano-global').onchange = (e) => { state.ano = +e.target.value; render(); };
// menu: ícones, códigos de tela, busca, favoritos, recentes e modo recolhido (js/lib/menu.js)
montarMenu();
// menu em cascata: um grupo aberto por vez
$$('#nav details').forEach(d => d.addEventListener('toggle', () => { if (d.open && !modoPainel() && !$('#nav').classList.contains('nav-filtrando')) $$('#nav details').forEach(o => { if (o !== d) o.open = false; }); }));
// menu em acordeão também nas áreas: uma área aberta por vez (a da tela atual abre sozinha; a última aberta fica guardada)
function abrirArea(area, guardar = true) {
  $$('#nav .nav-area').forEach(a => a.classList.toggle('aberta', a === area));
  if (guardar && area) { try { localStorage.setItem('nav-area', area.dataset.area); } catch {} }
}
$$('#nav .nav-area-tit').forEach(t => { t.setAttribute('role', 'button'); t.tabIndex = 0;
  const alterna = (e) => { const a = t.closest('.nav-area'); if (cliqueArea(a, e?.type === 'keydown')) return; a.classList.contains('aberta') ? a.classList.remove('aberta') : abrirArea(a); };
  t.addEventListener('click', alterna); t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ' || (e.key === 'ArrowRight' && modoPainel())) { e.preventDefault(); alterna(e); } }); });
if (!modoPainel()) { let g = null; try { g = localStorage.getItem('nav-area'); } catch {} const a = g && $(`#nav .nav-area[data-area="${g}"]`); if (a) abrirArea(a, false); }
// menu lateral no celular: abre por cima do conteúdo, fecha no fundo escuro, no Esc ou ao navegar
const menu = (abrir) => { $('#sidebar').classList.toggle('open', abrir); $('#sidebar-backdrop').hidden = !abrir; document.body.classList.toggle('menu-aberto', abrir); };
$('#menu-btn').onclick = () => menu(!$('#sidebar').classList.contains('open'));
$('#sidebar-backdrop').onclick = () => menu(false);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#sidebar').classList.contains('open')) menu(false); });

// ---------- Roteamento ----------
// perfil compras: Pagamentos Antecipados e o módulo Compras
// perfil vendas (representante): só a área Comercial
// perfil producao (operador no terminal do setor)
const rotaDeMotorista = (r) => ['logistica/motorista', 'portal', 'suporte', 'tutoriais', 'meus-avisos'].includes(r);   // motorista: só o app (melhoria 7.1)
const rotaDeColaborador = (r) => ['portal', 'suporte', 'meus-avisos'].includes(r);   // colaborador: só o Meu Portal (melhoria 8.2)
const rotaDePortaria = (r) => ['portaria', 'logistica/rastreamento', 'portal', 'suporte', 'tutoriais', 'meus-avisos'].includes(r);   // porteiro: só a Portaria (SQL 210)
const rotaDeProducao = (r) => ['avaliar-candidatos', 'portaria', 'logistica/rastreamento', 'portal', 'suporte', 'problemas', 'comercial/pos-venda', 'processos', 'relatorios/emitidos', 'almoxarifado', 'hoje', 'agenda', 'orcamento-cc', 'perguntar', 'producao/terminal', 'producao/ordens', 'producao/rastreio', 'manutencao/celular', 'manutencao/ordens', 'qualidade/inspecoes', 'qualidade/nao-conformidades', 'tintas/ordens', 'tintas/receitas', 'tintas/previsao', 'recuperadora/entradas', 'recuperadora/lotes', 'recuperadora/processamento', 'recuperadora/qualidade', 'preimpressao', 'preimpressao/artes', 'estoque/kardex', 'estoque/inventario', 'estoque/inventario-geral', 'estoque/recebimento', 'estoque/enderecos', 'estoque/patrimonio', 'tutoriais', 'conversas', 'meus-avisos'].includes(r);
const rotaDeVendas = (r) => r === 'comercial' || ['avaliar-candidatos', 'portaria', 'logistica/rastreamento', 'portal', 'suporte', 'problemas', 'processos', 'relatorios/emitidos', 'almoxarifado', 'hoje', 'agenda', 'orcamento-cc', 'perguntar', 'comercial/atendimento', 'comercial/pos-venda', 'comercial/carteira', 'comercial/funil', 'comercial/mapa', 'comercial/comissoes', 'comercial/competitividade', 'comercial/cadastro-reforma', 'preimpressao', 'preimpressao/artes', 'tutoriais', 'conversas', 'meus-avisos'].includes(r);
const rotaDeCompras = (r) => ['avaliar-candidatos', 'portaria', 'logistica/rastreamento', 'portal', 'suporte', 'notas/sefaz', 'problemas', 'processos', 'relatorios/emitidos', 'almoxarifado', 'hoje', 'agenda', 'orcamento-cc', 'perguntar', 'comercial/atendimento', 'comercial/pos-venda', 'paraquedas', 'compras', 'estoque', 'estoque/implantacao', 'estoque/reposicao', 'estoque/inventario', 'estoque/inventario-geral', 'estoque/recebimento', 'estoque/enderecos', 'estoque/patrimonio', 'arquivo', 'estoque/produtos', 'estoque/kardex', 'estoque/parametros', 'qualidade/inspecoes', 'tutoriais', 'conversas', 'meus-avisos'].includes(r) || r.startsWith('compras/');
let renderSeq = 0;
async function render() {
  if (!state.empresa) return;
  if (!state.cad) { try { await loadCadastros(); } catch (e) { fail(e); return; } }
  lerCores();
  chatFechado(null);            // a tela Conversas diz qual conversa está aberta
  let route = location.hash.replace(/^#\//, '').split('?')[0] || 'hoje';
  state.rota = route;   // o modo sem internet guarda as leituras só das telas de chão de fábrica
  // Decisão do Dia virou uma aba da Central de Decisões (melhoria 2.3): os links antigos continuam funcionando
  if (route === 'decisao-dia') { const qs = location.hash.split('?')[1]; history.replaceState(null, '', '#/decisoes?aba=pagamentos' + (qs ? '&' + qs : '')); route = 'decisoes'; }
  // link direto para um registro (cartão das Conversas): #/<tela>?abrir=<id> abre o registro na tela
  { const ab = new URLSearchParams(location.hash.split('?')[1] || '').get('abrir');
    const TIPO = { 'compras/pedidos': 'pedido', 'producao/ordens': 'op', 'fidc-propostas': 'proposta', 'paraquedas': 'pa', 'logistica/fretes': 'frete', 'lancamentos': 'lancamento', 'contab/imobilizado': 'bem', 'manutencao/ordens': 'os', 'manutencao/equipamentos': 'equip', 'qualidade/inspecoes': 'insp', 'qualidade/nao-conformidades': 'rnc', 'tintas/ordens': 'tinta', 'preimpressao/artes': 'arte', 'compras/requisicoes': 'requisicao' };
    if (ab && TIPO[route]) { state.abrir = { tipo: TIPO[route], id: ab }; history.replaceState(null, '', '#/' + route); } }
  if (['compras', 'producao'].includes(state.papel) && route === 'contab/inventario') { const pat = new URLSearchParams(location.hash.split('?')[1] || '').get('pat'); if (pat) { location.hash = '#/estoque/patrimonio?pat=' + encodeURIComponent(pat); return; } }
  if (state.papel === 'compras' && !rotaDeCompras(route)) { location.hash = '#/compras'; return; }
  if (state.papel === 'vendas' && !rotaDeVendas(route)) { location.hash = '#/comercial'; return; }
  if (state.papel === 'producao' && !rotaDeProducao(route)) { location.hash = '#/producao/terminal'; return; }
  if (state.papel === 'motorista' && !rotaDeMotorista(route)) { location.hash = '#/logistica/motorista'; return; }
  if (state.papel === 'colaborador' && !rotaDeColaborador(route)) { location.hash = '#/portal'; return; }
  if (state.papel === 'portaria' && !rotaDePortaria(route)) { location.hash = '#/portaria'; return; }
  if (state.telas && routes[route] && !state.telas.has(route)) { const p = primeiraRota(); if (p !== route && state.telas.has(p)) { location.hash = '#/' + p; return; } }
  { const ar = routes[route] ? areaDaRota(route) : 'fin'; if ((['fin', 'com', 'cmp', 'prd', 'log', 'cpd', 'cont'].includes(ar) && !temArea(ar)) || (ar === 'rh' && !temRH())) { location.hash = '#/' + primeiraRota(); return; } }
  const loader = routes[route] || routes.dashboard;
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.route === route));
  // menu em cascata: abre o grupo da página atual
  if (modoPainel()) fecharPainel();
  else {
    const ativo = $(`#nav a[data-route="${route}"]`)?.closest('details'); if (ativo && !ativo.open) { $$('#nav details').forEach(d => { d.open = d === ativo; }); }
    const ar = $(`#nav a[data-route="${route}"]`)?.closest('.nav-area'); if (ar && !ar.classList.contains('aberta')) abrirArea(ar);
  }
  $('#sidebar').classList.remove('open'); $('#sidebar-backdrop').hidden = true; document.body.classList.remove('menu-aberto');
  const old = $('#page'); const page = old.cloneNode(false); old.replaceWith(page); loading(page);
  const seq = ++renderSeq, t0 = performance.now();   // tempo de abertura da tela (melhoria 1.9)
  try {
    const mod = await loader();
    if (seq !== renderSeq) return;
    // nome oficial da tela = nome do menu (js/lib/menu.js preenche data-nome); fora do menu, o título do módulo
    const nomeTela = $(`#nav a[data-route="${CSS.escape(route)}"]`)?.dataset.nome || mod.title;
    $('#page-title').textContent = nomeTela;
    // código da tela (js/lib/telas.js), como no Iniflex
    { const cod = codigoDa(route), pc = $('#page-cod'); if (pc) { pc.textContent = cod; pc.hidden = !cod; } marcarTela(route); telaUso(route); }
    // botão "?": manual de uso desta tela (Ajuda › Tutoriais)
    { const man = manualDaRota(route), b = $('#ajuda-btn'); if (b) { b.hidden = !man || (man.rh && !temRH()); if (man) { b.href = `#/tutoriais?m=${man.id}`; b.onclick = (e) => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); abrirAjuda(route); }; } } }
    fecharAjuda();
    // trilha: Área › Seção (de onde a página fica no menu)
    { const a = $(`#nav a[data-route="${route}"]`); const area = a?.closest('.nav-area'); const sec = a?.closest('details')?.querySelector('summary')?.textContent;
      const tit = area?.querySelector('.nav-area-tit')?.dataset.nome; const tr = $('#page-trilha');
      tr.textContent = [tit, sec].filter(Boolean).join(' › '); tr.dataset.area = area?.dataset.area || ''; }
    document.title = `${codigoDa(route) ? codigoDa(route) + ' · ' : ''}${nomeTela} · ${state.empresa.nome}`;
    // os cadastros podem ter sido descartados no meio do caminho (sessão renovada, troca de empresa): recarrega antes de desenhar
    if (!state.cad) await loadCadastros();
    if (seq !== renderSeq) return;
    page.innerHTML = '';
    await mod.render(page);
    if (seq === renderSeq) cargaUso(route, performance.now() - t0);
    // padrão de relatórios (SQL 174): filtros pedidos em "Repetir" ou numa variante são recolocados ao abrir a tela
    if (seq === renderSeq && sessionStorage.getItem('relp-repetir')) aplicarPendente(route, toast).catch(() => {});
    if (state.abrir?.tipo === 'lancamento') { const id = state.abrir.id; delete state.abrir; abrirLancamentoPorId(id); }
  } catch (e) {
    // logo depois de uma publicação, o navegador pode juntar um módulo novo com outro ainda antigo ("does not provide an export named...").
    // Recarrega uma vez, buscando tudo de novo no servidor; se repetir em menos de 2 minutos, mostra o erro.
    if (versaoMisturada(e)) { const ult = +sessionStorage.getItem('fc-recarga-versao') || 0;
      if (Date.now() - ult > 120000) { sessionStorage.setItem('fc-recarga-versao', String(Date.now())); page.innerHTML = '<div class="card empty">Atualizando a plataforma para a versão nova…</div>'; location.reload(); return; } }
    fail(e); page.innerHTML = `<div class="card empty">Não foi possível carregar esta tela.<br><span class="small">${esc(e.message || e)}</span>${versaoMisturada(e) ? '<br><span class="small">Tecle Ctrl+F5 para carregar a versão nova.</span>' : ''}</div>`;
  }
}
export const versaoMisturada = (e) => /does not provide an export named|dynamically imported module|Importing a module script failed|error loading dynamically imported/i.test(String(e?.message || e));
async function abrirLancamentoPorId(id) {
  try {
    const l = await q(sb.from('lancamentos').select('*').eq('id', id).maybeSingle());
    if (!l) return toast('Lançamento não encontrado (pode ter sido excluído)', true);
    abrirLancamento(l, () => render());
  } catch (e) { fail(e); }
}
// tabela que rola para o lado: marca a borda onde há mais colunas (.rola-esq / .rola-dir; o CSS esmaece a borda no celular)
function marcarRolagem(w) {
  const max = w.scrollWidth - w.clientWidth;
  w.classList.toggle('rola-esq', max > 2 && w.scrollLeft > 2);
  w.classList.toggle('rola-dir', max > 2 && w.scrollLeft < max - 2);
}
{ let t = null; const todas = () => { clearTimeout(t); t = setTimeout(() => $$('.table-wrap').forEach(marcarRolagem), 120); };
  new MutationObserver(todas).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', todas);
  document.addEventListener('scroll', (e) => { if (e.target?.classList?.contains('table-wrap')) marcarRolagem(e.target); }, true); }
window.addEventListener('hashchange', render);
iniciarOffline(V);   // modo sem internet: service worker, selo no topo e envio da fila quando o sinal voltar
export const rerender = render;

// ---------- Inicialização ----------
if (SUPABASE_URL.includes('SEU-PROJETO')) {
  show('auth-view');
  $('#auth-msg').innerHTML = '<span class="neg">Configure SUPABASE_URL e SUPABASE_ANON_KEY em js/config.js.</span>';
}
let authIniciado = false;
sb.auth.onAuthStateChange((ev, session) => {
  // entrou pelo link de "Esqueci minha senha": pede a nova senha
  if (ev === 'PASSWORD_RECOVERY') setTimeout(() => trocarSenha(true), 300);
  const u = session?.user || null;
  if (authIniciado && u?.id === state.user?.id) return;
  authIniciado = true;
  state.user = u;
  if (!u) { state.empresa = null; state.cad = null; show('auth-view'); return; }
  setTimeout(boot, 0);
});
async function boot() {
  // verificação em duas etapas: código do autenticador (se a conta tem) e ativação obrigatória (se a empresa exige para o perfil)
  try { if (!await verificarAoEntrar(logout)) return; } catch (e) { console.warn('MFA', e); }
  // convites pendentes para o e-mail da pessoa: entra na empresa com o papel definido pelo administrador
  try {
    const n = await q(sb.rpc('aceitar_convites'));
    if (n) { toast(n === 1 ? 'Convite aceito: acesso liberado' : `${n} convites aceitos`); try { localStorage.removeItem('fc-empresa'); } catch {} }
  } catch {}
  if (conviteToken) history.replaceState(null, '', location.pathname + location.hash);
  const last = (() => { try { return localStorage.getItem('fc-empresa'); } catch { return null; } })();
  if (last && !sessionStorage.getItem('fc-escolher')) {
    try {
      const r = await q(sb.from('membros').select('*, empresas(*)').eq('user_id', state.user.id).eq('empresa_id', last).maybeSingle());
      if (r) return entrarEmpresa(r.empresas, r.papel, r.areas);
    } catch {}
  }
  // sem internet: entra com a última empresa e o último perfil guardados neste aparelho (modo sem internet, melhoria 1.5)
  if (navigator.onLine === false) { const g = lerEntrada(state.user.id); if (g?.emp) return entrarEmpresa(g.emp, g.papel, g.areas); }
  escolherEmpresa();
}
