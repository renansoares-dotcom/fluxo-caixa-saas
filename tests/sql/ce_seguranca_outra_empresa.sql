\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
create or replace function pg_temp.entrar(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p::text, false);
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', 'aal1')::text, false);
  set role authenticated;
end $$;
create or replace function pg_temp.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin if not coalesce(p_cond, false) then raise exception 'FALHOU: %', p_msg; end if; end $$;
create or replace function pg_temp.falha(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin execute p_sql; exception when others then return; end;
  raise exception 'FALHOU (devia dar erro): %', p_msg;
end $$;
-- Pós-venda, etapa 1 (SQL 207): devolução de venda (abrir, autorizar, receber, concluir) e visão única do cliente
-- Segurança (SQL 208): quem não pertence à empresa é barrado. Papel vazio vale "não", nunca "indefinido".
\set E '''e000000a-0000-0000-0000-000000000000'''
\set A '''a0000000-0000-0000-0000-00000000000a'''
\set B '''b0000000-0000-0000-0000-00000000000b'''

-- 1) Trava geral: toda função pública (uuid) -> boolean responde "não" (nunca nulo) ao administrador de OUTRA empresa.
--    Roda como dono, com a identidade do usuário B, para alcançar também as auxiliares sem execução pública.
select set_config('request.jwt.claim.sub', :B, false);
select set_config('request.jwt.claims', json_build_object('sub', :B, 'role', 'authenticated', 'aal', 'aal2')::text, false);
do $$
declare f record; v boolean; v_ruins text := '';
begin
  for f in select p.proname from pg_proc p
            where p.pronamespace = 'public'::regnamespace and p.prorettype = 'boolean'::regtype
              and p.pronargs = 1 and p.proargtypes[0] = 'uuid'::regtype
              and p.proname not in ('_mfa_ok', '_tin_estoque')   -- não são permissão: segundo fator e marca de estoque implantado
  loop
    execute format('select public.%I(%L::uuid)', f.proname, 'e000000a-0000-0000-0000-000000000000') into v;
    if v is distinct from false then v_ruins := v_ruins || f.proname || '=' || coalesce(v::text, 'nulo') || ' '; end if;
  end loop;
  if v_ruins <> '' then raise exception 'FALHOU: permissão não nega outra empresa: %', v_ruins; end if;
end $$;

-- 2) Trava de código: comparação do papel cru só nas funções já revisadas (todas tratam o vazio por fora).
select pg_temp.ok((select string_agg(p.proname, ', ') from pg_proc p
   where p.pronamespace = 'public'::regnamespace
     and p.prosrc ~ 'papel_em\([^)]*\)\s*(not in|in \(|= any|<>|!=)'
     and p.proname not in ('ia_pode', '_comp_usa', '_comp_margem', 'comp_salvar', '_cadq_usa', '_cadq_aplica', '_af_edita', '_cadq_ve')) is null,
  'função nova compara papel_em sem coalesce: revise e trate o papel vazio');

-- 3) Comportamento: o administrador da empresa B não lê nem grava nada da empresa A.
select pg_temp.entrar(:B);
select pg_temp.falha($$select contab_fech_resumo('e000000a-0000-0000-0000-000000000000', '2026-11-01')$$, 'outra empresa: resumo do fechamento contábil');
select pg_temp.falha($$select contab_fech_conferencia('e000000a-0000-0000-0000-000000000000', '2026-11-01')$$, 'outra empresa: conferência do fechamento');
select pg_temp.falha($$select contab_fech_sugestoes('e000000a-0000-0000-0000-000000000000', '2026-11-01')$$, 'outra empresa: sugestões do fechamento');
select pg_temp.falha($$select contab_fech_exportado('e000000a-0000-0000-0000-000000000000', '2026-11-01')$$, 'outra empresa: marcar fechamento exportado');
select pg_temp.falha($$select contab_fech_gerar('e000000a-0000-0000-0000-000000000000', '2026-11-01', '[]'::jsonb)$$, 'outra empresa: gerar fechamento');
select pg_temp.falha($$select contab_fech_desfazer('e000000a-0000-0000-0000-000000000000', '2026-11-01', null)$$, 'outra empresa: desfazer fechamento');
select pg_temp.falha($$select cc_resultado('e000000a-0000-0000-0000-000000000000', '2026-11-01', '2026-11-30')$$, 'outra empresa: resultado por centro de custo');
select pg_temp.falha($$select cc_rateio_calcular('e000000a-0000-0000-0000-000000000000', '2026-11-01')$$, 'outra empresa: calcular rateio');
select pg_temp.falha($$select cc_rateio_aplicar('e000000a-0000-0000-0000-000000000000', '2026-11-01')$$, 'outra empresa: aplicar rateio');
select pg_temp.falha($$select cc_rateio_situacao('e000000a-0000-0000-0000-000000000000', '2026-11-01', true)$$, 'outra empresa: fechar rateio');
select pg_temp.falha($$select integ_painel('e000000a-0000-0000-0000-000000000000', '2026-11-01')$$, 'outra empresa: painel de integrações');
select pg_temp.falha($$select rel_previa('e000000a-0000-0000-0000-000000000000', '[]'::jsonb, '2026-11-01')$$, 'outra empresa: prévia de relatório agendado');
select pg_temp.ok(dfe_resumo('e000000a-0000-0000-0000-000000000000') is null, 'outra empresa: resumo de DF-e vem vazio');

-- 4) Quem é da empresa continua entrando (a correção não fechou a porta de quem tem papel).
select pg_temp.entrar(:A);
select pg_temp.ok(cc_pode(:E) and cfech_pode(:E) and cfech_grava(:E) and dfe_pode(:E) and fisc_pode(:E) and fisc_grava(:E) and integ_pode(:E) and rel_pode(:E), 'administrador da empresa mantém as permissões');
select pg_temp.ok(contab_fech_resumo(:E, '2026-11-01') is not null, 'administrador lê o fechamento da própria empresa');
select pg_temp.ok(cc_resultado(:E, '2026-11-01', '2026-11-30') is not null, 'administrador lê o resultado por centro de custo');
reset role;
