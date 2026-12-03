-- SQL 208 — Segurança: papel vazio (usuário de outra empresa) passa a ser "não".
--
-- Defeito: funções de permissão comparavam papel_em(empresa) com uma lista. Para quem
-- não pertence à empresa o papel é nulo, a comparação devolve nulo (nem sim, nem não)
-- e o "if not pode(...) then raise" não disparava. Mesmo defeito corrigido no
-- patrimônio (SQL 206), agora nos módulos mais antigos: fechamento contábil, centros
-- de custo, relatórios agendados, integrações, DF-e, fiscal, atendimento e
-- questionário cadastral.
--
-- A correção troca a comparação dentro das próprias funções (sem mudar assinatura,
-- dono, privilégios nem regra de negócio): nulo passa a valer "sem papel".
-- Também fecha as tabelas backup_* que ficaram na área pública.
-- Aditiva e reexecutável.

do $mig$
declare
  r record;
  v_def text;
  v_novo text;
begin
  for r in
    select * from (values
      ('public.cc_pode(uuid)'),
      ('public.cfech_pode(uuid)'),
      ('public.cfech_grava(uuid)'),
      ('public.dfe_pode(uuid)'),
      ('public.fisc_pode(uuid)'),
      ('public.fisc_grava(uuid)'),
      ('public.integ_pode(uuid)'),
      ('public.rel_pode(uuid)'),
      ('public.cc_rateio_aplicar(uuid,date)'),
      ('public.cc_rateio_situacao(uuid,date,boolean)'),
      ('public.af_fisico_lista(uuid)'),
      ('public._atd_pode(uuid)'),
      ('public._cadq_ve(uuid,uuid)')
    ) as t(f)
  loop
    v_def := pg_get_functiondef(r.f::regprocedure);
    v_novo := v_def;
    -- papel in (...)  →  coalesce(papel, '') in (...)
    v_novo := replace(v_novo, 'public.papel_em(p_empresa) in (', 'coalesce(public.papel_em(p_empresa), '''') in (');
    -- papel = any(...)  →  coalesce(papel, '') = any(...)
    v_novo := replace(v_novo, 'public.papel_em(p_empresa) = any(', 'coalesce(public.papel_em(p_empresa), '''') = any(');
    -- papel <> 'vendas' (verdadeiro para qualquer papel que não seja vendas): exige ter papel
    v_novo := replace(v_novo, '(public.papel_em(p_empresa) <> ''vendas'' or', 'public.papel_em(p_empresa) is not null and (public.papel_em(p_empresa) <> ''vendas'' or');
    if v_novo = v_def then
      if v_def like '%coalesce(public.papel_em(p_empresa), '''')%' or v_def like '%public.papel_em(p_empresa) is not null and (%' then
        continue; -- já corrigida (reexecução)
      end if;
      raise exception 'SQL 208: a função % não tem o trecho esperado; nada foi alterado.', r.f;
    end if;
    execute v_novo;
  end loop;
end $mig$;

-- Tabelas backup_* na área pública: proteção por linha ligada e nenhum acesso pela API.
do $bkp$
declare t record;
begin
  for t in select c.oid::regclass as tab from pg_class c
            where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname like 'backup\_%'
  loop
    execute format('alter table %s enable row level security', t.tab);
    execute format('revoke all on %s from anon, authenticated', t.tab);
  end loop;
end $bkp$;
