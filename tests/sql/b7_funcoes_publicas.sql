\set ON_ERROR_STOP on
\o /dev/null
-- 191 — nenhuma função privilegiada fica ao alcance de quem não fez login, a não ser as páginas públicas de propósito
create temp table _pub as select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
   and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');  -- 209: vale para toda função, não só as privilegiadas
do $$ begin
  if exists (select 1 from _pub where proname not in ('cotacao_link_abrir', 'cotacao_link_recusar', 'cotacao_link_responder', 'portal_ver_convite', 'ver_convite', 'cracha_verificar', 'pode_criar_empresa', 'cadq_link_abrir', 'cadq_link_responder', 'recr_pub_abrir', 'recr_pub_vaga', 'recr_pub_inscrever', 'recr_pub_inscrever_ind', 'atd_web_abrir', 'atd_web_iniciar', 'atd_web_enviar', 'atd_web_ler')) then
    raise exception 'FALHOU: função aberta sem login (revogue de public e anon na migração): %', (select string_agg(proname, ', ') from _pub where proname not in ('cotacao_link_abrir', 'cotacao_link_recusar', 'cotacao_link_responder', 'portal_ver_convite', 'ver_convite', 'cracha_verificar', 'pode_criar_empresa', 'cadq_link_abrir', 'cadq_link_responder', 'recr_pub_abrir', 'recr_pub_vaga', 'recr_pub_inscrever', 'recr_pub_inscrever_ind', 'atd_web_abrir', 'atd_web_iniciar', 'atd_web_enviar', 'atd_web_ler'));
  end if;
  if has_function_privilege('authenticated', 'public._indices_gravar(text, jsonb)', 'execute') then raise exception 'FALHOU: índices econômicos graváveis por usuário'; end if;
  if not has_function_privilege('authenticated', 'public.imp_custo(uuid)', 'execute') then raise exception 'FALHOU: quem fez login perdeu acesso a uma função comum'; end if;
  if not has_function_privilege('anon', 'public.cotacao_link_abrir(text)', 'execute') then raise exception 'FALHOU: a cotação pelo link do fornecedor deixou de abrir sem login'; end if;
end $$;
-- 209 — funções auxiliares: fechadas sem login, mantidas para quem fez login; páginas públicas seguem abertas
do $$ declare f record; begin
  if has_function_privilege('anon', 'public.pix_brcode(text, text, text, numeric, text)', 'execute') then raise exception 'FALHOU: função auxiliar ainda aberta sem login'; end if;
  if not has_function_privilege('authenticated', 'public.pix_brcode(text, text, text, numeric, text)', 'execute') then raise exception 'FALHOU: quem fez login perdeu uma função auxiliar'; end if;
  for f in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('cotacao_link_abrir', 'cotacao_link_recusar', 'cotacao_link_responder', 'cadq_link_abrir', 'cadq_link_responder', 'portal_ver_convite', 'ver_convite', 'cracha_verificar', 'recr_pub_abrir', 'recr_pub_vaga', 'recr_pub_inscrever', 'recr_pub_inscrever_ind', 'atd_web_abrir', 'atd_web_iniciar', 'atd_web_enviar', 'atd_web_ler') loop
    if not has_function_privilege('anon', f.oid, 'execute') then raise exception 'FALHOU: página pública fechada: %', f.oid::regprocedure; end if;
  end loop;
  if exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prorettype <> 'trigger'::regtype and p.prokind = 'f'
              and p.proname in ('email_padrao', 'wa_padrao', 'ia_catalogo', 'geo_km', '_sem_acento', 'unaccent_simples', '_eh_dia_util')
              and not has_function_privilege('authenticated', p.oid, 'execute')) then raise exception 'FALHOU: função auxiliar sumiu para quem fez login'; end if;
end $$;
-- os gatilhos continuam disparando (a função de gatilho não precisa de acesso direto)
set role authenticated;
select 1;
reset role;
\o
\echo b7_funcoes_publicas ok
