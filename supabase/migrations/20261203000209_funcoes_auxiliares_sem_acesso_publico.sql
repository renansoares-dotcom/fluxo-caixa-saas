-- SQL 209 — Segurança: funções auxiliares e de gatilho deixam de ser chamáveis sem login.
--
-- O SQL 191 fechou as funções privilegiadas (security definer). Restavam 41 funções comuns
-- (formatadores, cálculos de data, Pix, catálogos e gatilhos) que o papel anon ainda podia
-- chamar. Nenhuma expõe dado por si, mas não há motivo para ficarem ao alcance de quem não
-- fez login. Continuam abertas só as páginas públicas de propósito: cotação pelo link,
-- questionário cadastral pelo link, convite, convite do portal, crachá e "posso criar empresa".
--
--   * funções comuns: seguem para quem fez login e para o servidor;
--   * funções de gatilho: perdem o acesso direto (o gatilho continua disparando).
-- Aditivo e reexecutável: nada é apagado.

do $$
declare r record;
  v_publicas text[] := array['cotacao_link_abrir', 'cotacao_link_recusar', 'cotacao_link_responder', 'cadq_link_abrir', 'cadq_link_responder',
                             'portal_ver_convite', 'ver_convite', 'cracha_verificar', 'pode_criar_empresa'];
  v_servidor boolean := exists (select 1 from pg_roles where rolname = 'service_role');
begin
  for r in select p.oid::regprocedure f, p.prorettype = 'trigger'::regtype as gatilho
             from pg_proc p
            where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
              and has_function_privilege('anon', p.oid, 'execute') and p.proname <> all(v_publicas)
              and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')   -- funções de extensão ficam como estão
  loop
    execute format('revoke execute on function %s from public, anon', r.f);
    if not r.gatilho then
      execute format('grant execute on function %s to authenticated', r.f);
      if v_servidor then execute format('grant execute on function %s to service_role', r.f); end if;
    end if;
  end loop;
end $$;
