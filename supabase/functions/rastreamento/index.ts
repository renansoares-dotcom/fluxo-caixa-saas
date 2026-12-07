// Rastreamento da frota (SQL 211): porta de entrada das posições que o fornecedor do rastreador envia.
// Não depende de fornecedor: aceita JSON, formulário ou parâmetros na própria chamada, em vários jeitos de escrever
// (a leitura fica em normalizar.js, cópia de js/lib/rastreamento-formato.js; mudou lá, mude aqui).
// Endereço: /functions/v1/rastreamento?e=<empresa>   A chave vem em x-chave, em Authorization: Bearer ou em &k=.
// &nos=1 quando a velocidade do fornecedor vem em nós. Sem segredo próprio: a chave é conferida no banco (rast_receber),
// que guarda só o resumo dela. Só grava posição; nada é gerado em outro lugar da plataforma.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { normalizar } from './normalizar.js';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-chave',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMITE = 1024 * 1024;   // 1 MB por chamada
const RESERVADOS = ['e', 'k', 'nos', 'chave', 'key', 'token'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST' && req.method !== 'GET') return json({ erro: 'metodo', mensagem: 'Use POST (ou GET com os dados no endereço).' }, 405);
  try {
    const url = new URL(req.url), par = url.searchParams;
    const empresa = par.get('e') || '';
    if (!UUID.test(empresa)) return json({ erro: 'empresa', mensagem: 'Informe a empresa no endereço (?e=...).' }, 400);
    const chave = (req.headers.get('x-chave') || par.get('k') || (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')).trim();
    if (!chave || chave.length > 200) return json({ erro: 'chave', mensagem: 'Chave de recepção inválida.' }, 401);

    let corpo: unknown = null;
    if (req.method === 'POST') {
      const texto = await req.text();
      if (texto.length > LIMITE) return json({ erro: 'tamanho', mensagem: 'Envie no máximo 1 MB por chamada.' }, 413);
      const tipo = (req.headers.get('content-type') || '').toLowerCase();
      // JSON é reconhecido pelo conteúdo: há rastreador que envia JSON com o tipo de formulário
      const pareceJson = /^\s*[\[{]/.test(texto);
      if (!pareceJson && tipo.includes('application/x-www-form-urlencoded')) corpo = Object.fromEntries(new URLSearchParams(texto));
      else if (texto.trim()) { try { corpo = JSON.parse(texto); } catch { return json({ erro: 'formato', mensagem: 'O corpo não é um JSON válido.' }, 400); } }
    }
    if (corpo === null) {   // dados no endereço (rastreadores que só fazem GET ou POST sem corpo)
      const o: Record<string, string> = {};
      for (const [k, v] of par) if (!RESERVADOS.includes(k.toLowerCase())) o[k] = v;
      corpo = o;
    }
    const nos = par.get('nos');
    const posicoes = normalizar(corpo, nos === null ? {} : { nos: nos === '1' || nos === 'true' });
    if (!posicoes.length) return json({ erro: 'formato', mensagem: 'Nenhuma posição reconhecida: envie o identificador do aparelho, a latitude e a longitude.' }, 400);
    if (posicoes.length > 500) return json({ erro: 'tamanho', mensagem: 'Envie no máximo 500 posições por chamada.' }, 413);

    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data, error } = await sb.rpc('rast_receber', { p_empresa: empresa, p_chave: chave, p_posicoes: posicoes });
    if (error) { console.error('rast_receber', error.message); return json({ erro: 'interno', mensagem: 'Não foi possível gravar agora. Tente de novo.' }, 500); }
    if (data?.erro === 'chave') return json(data, 401);
    if (data?.erro === 'desligado') return json(data, 403);
    return json({ ok: true, ...data });
  } catch (e) {
    console.error(e);
    return json({ erro: 'interno', mensagem: 'Não foi possível gravar agora. Tente de novo.' }, 500);
  }
});
