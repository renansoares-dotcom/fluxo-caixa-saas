\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
create or replace function pg_temp.entrar(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p::text, false);
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', 'aal1', 'email', 'u@t.com')::text, false);
  set role authenticated;
end $$;
create or replace function pg_temp.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin if not coalesce(p_cond, false) then raise exception 'FALHOU: %', p_msg; end if; end $$;
create or replace function pg_temp.falha(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin execute p_sql; exception when others then return; end;
  raise exception 'FALHOU (devia dar erro): %', p_msg;
end $$;
\set E '''e000000a-0000-0000-0000-000000000000'''
-- Análise de Problemas (SQL 203): documentos anexados em cada análise (Pareto, Ishikawa, 5 Porquês, 5W2H e Eficácia)
\set A '''a0000000-0000-0000-0000-00000000000a'''
\set F '''d0000000-0000-0000-0000-00000000000d'''
\set C '''f0000000-0000-0000-0000-00000000000f'''
\set L '''c0000000-0000-0000-0000-00000000000c'''
reset role;
create temp table t9 (k text primary key, id uuid); grant all on t9 to authenticated;
select pg_temp.entrar(:C);
insert into t9 select 'p', prob_abrir(:E, '{"titulo":"Problema com documentos por análise","area":"Fiscal"}');
insert into t9 select 'a', prob_acao_salvar((select id from t9 where k = 'p'), null, '{"o_que":"Ação com evidência","prazo":"2027-01-10","responsavel_nome":"Terceiro"}');
create temp table tc as select :E::text || '/' || (select id from t9 where k = 'p') || '/' as pasta; grant select on tc to authenticated;
-- a chamada antiga (seis parâmetros) continua valendo e o anexo fica no problema
insert into t9 select 'x0', prob_anexar((select id from t9 where k = 'p'), null, (select pasta from tc) || '0-geral.pdf', 'geral.pdf', 'application/pdf', 1000);
select pg_temp.ok((select etapa is null and descricao is null from prob_anexos where id = (select id from t9 where k = 'x0')), 'sem análise: anexo do problema');
-- anexo em uma análise, com descrição
insert into t9 select 'x1', prob_anexar((select id from t9 where k = 'p'), null, (select pasta from tc) || '1-cte.pdf', 'CT-e 4780.pdf', 'application/pdf', 2000, 'ishikawa', '  CT-e emitido a maior ');
select pg_temp.ok((select etapa = 'ishikawa' and descricao = 'CT-e emitido a maior' from prob_anexos where id = (select id from t9 where k = 'x1')), 'anexo no Ishikawa com descrição');
select pg_temp.ok(exists(select 1 from prob_diario where problema_id = (select id from t9 where k = 'p') and texto = 'Anexo incluído: CT-e 4780.pdf (Ishikawa).'), 'diário cita a análise');
select pg_temp.falha(format($$select prob_anexar(%L, null, %L, 'x.pdf', null, null, 'inventada')$$, (select id from t9 where k = 'p'), (select pasta from tc) || '9-x.pdf'), 'análise inválida');
-- evidência de ação sempre fica no 5W2H, mesmo que venha outra análise
insert into t9 select 'x2', prob_anexar((select id from t9 where k = 'p'), (select id from t9 where k = 'a'), (select pasta from tc) || '2-ev.jpg', 'evidencia.jpg', 'image/jpeg', 3000, 'pareto');
select pg_temp.ok((select etapa = '5w2h' and acao_id is not null from prob_anexos where id = (select id from t9 where k = 'x2')), 'evidência de ação fica no 5W2H');
-- classificar: muda de análise e de descrição; a evidência de ação não sai do 5W2H
select prob_anexo_classificar((select id from t9 where k = 'x0'), 'eficacia', 'Conferência de dezembro');
select pg_temp.ok((select etapa = 'eficacia' and descricao = 'Conferência de dezembro' from prob_anexos where id = (select id from t9 where k = 'x0')), 'anexo do problema foi para a Eficácia');
select prob_anexo_classificar((select id from t9 where k = 'x0'), null);
select pg_temp.ok((select etapa is null and descricao is null from prob_anexos where id = (select id from t9 where k = 'x0')), 'volta para o problema');
select pg_temp.falha(format($$select prob_anexo_classificar(%L, 'ishikawa')$$, (select id from t9 where k = 'x2')), 'evidência de ação não muda de análise');
select pg_temp.falha(format($$select prob_anexo_classificar(%L, 'outra')$$, (select id from t9 where k = 'x0')), 'análise inválida ao classificar');
-- outro usuário que não conduz não reclassifica; leitura não anexa nem altera
select pg_temp.entrar(:F);
select pg_temp.falha(format($$select prob_anexo_classificar(%L, 'pareto')$$, (select id from t9 where k = 'x1')), 'quem não enviou nem conduz não altera');
select pg_temp.entrar(:L);
select pg_temp.falha(format($$select prob_anexar(%L, null, %L, 'y.pdf', null, null, 'pareto')$$, (select id from t9 where k = 'p'), (select pasta from tc) || '8-y.pdf'), 'leitura não anexa');
select pg_temp.ok((select count(*) = 3 from prob_anexos where problema_id = (select id from t9 where k = 'p')), 'leitura enxerga os três');
-- administrador conduz: pode reclassificar; problema cancelado preserva
select pg_temp.entrar(:A);
select prob_anexo_classificar((select id from t9 where k = 'x1'), 'porques', 'mudou');
select prob_cancelar((select id from t9 where k = 'p'), 'fim do teste');
select pg_temp.falha(format($$select prob_anexo_classificar(%L, 'pareto')$$, (select id from t9 where k = 'x1')), 'problema cancelado preserva os anexos');
reset role;
select pg_temp.ok((select count(*) = 1 from pg_proc where proname = 'prob_anexar'), 'uma só prob_anexar (sem ambiguidade)');
select pg_temp.ok(not has_function_privilege('anon', 'public.prob_anexar(uuid,uuid,text,text,text,bigint,text,text)', 'execute') and not has_function_privilege('anon', 'public.prob_anexo_classificar(uuid,text,text)', 'execute'), 'anônimo não executa');
select pg_temp.falha($$update prob_anexos set etapa = 'x' where problema_id = (select id from t9 where k = 'p')$$, 'trava da tabela');
delete from prob_problemas where id = (select id from t9 where k = 'p');
