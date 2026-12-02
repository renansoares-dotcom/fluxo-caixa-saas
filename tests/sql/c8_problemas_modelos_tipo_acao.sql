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
-- Análise de Problemas (SQL 202): modelos do Ishikawa por área e tipo de ação com compensação
\set A '''a0000000-0000-0000-0000-00000000000a'''
\set C '''f0000000-0000-0000-0000-00000000000f'''
\set L '''c0000000-0000-0000-0000-00000000000c'''
\set B '''b0000000-0000-0000-0000-00000000000b'''
reset role;
create temp table t8 (k text primary key, id uuid); grant all on t8 to authenticated;

-- padrão: a coluna nasce com o modelo administrativo das áreas de escritório
select pg_temp.entrar(:A);
select prob_config_salvar(:E, '{"dias_aviso": 2}');
select pg_temp.ok((select categorias_por_area -> 'Fiscal' ->> 0 from prob_config where empresa_id = :E) = 'Processo', 'modelo administrativo padrão no Fiscal');
select pg_temp.ok((select categorias_por_area ? 'Produção' from prob_config where empresa_id = :E) = false, 'Produção fica nas categorias gerais');

-- só administrador ou diretor grava os modelos; de 3 a 10 categorias por área
select pg_temp.entrar(:C);
select pg_temp.falha($$select prob_modelos_salvar('e000000a-0000-0000-0000-000000000000', '{"Fiscal":["a","b","c"]}')$$, 'compras não altera parâmetros');
select pg_temp.entrar(:B);
select pg_temp.falha($$select prob_modelos_salvar('e000000a-0000-0000-0000-000000000000', '{"Fiscal":["a","b","c"]}')$$, 'usuário de outra empresa');
select pg_temp.entrar(:A);
select pg_temp.falha($$select prob_modelos_salvar('e000000a-0000-0000-0000-000000000000', '{"Fiscal":["a","b"]}')$$, 'menos de 3 categorias');
select pg_temp.falha($$select prob_modelos_salvar('e000000a-0000-0000-0000-000000000000', '{"Fiscal":["a","b",3]}')$$, 'categoria que não é texto');
select pg_temp.falha($$select prob_modelos_salvar('e000000a-0000-0000-0000-000000000000', '["a","b","c"]')$$, 'precisa ser objeto');
insert into t8 select 'cat' || ordinality, null from prob_config, jsonb_array_elements(categorias) with ordinality where empresa_id = :E;
select prob_modelos_salvar(:E, '{"Fiscal":["Processo","Sistema","Terceiros"],"Logística":["Rota","Veículo","Motorista","Cliente"]}');
select pg_temp.ok((select jsonb_array_length(categorias_por_area -> 'Logística') from prob_config where empresa_id = :E) = 4 and (select categorias_por_area ? 'Financeiro' from prob_config where empresa_id = :E) = false, 'modelos gravados por inteiro');
select pg_temp.ok((select jsonb_array_length(categorias) from prob_config where empresa_id = :E) = (select count(*) from t8 where k like 'cat%'), 'as categorias gerais não mudam');

-- ação nasce corretiva; compensação exige valor; trocar de tipo limpa os valores
select pg_temp.entrar(:C);
insert into t8 select 'p', prob_abrir(:E, '{"titulo":"CT-e emitido a maior","area":"Fiscal"}');
insert into t8 select 'a', prob_acao_salvar((select id from t8 where k = 'p'), null, '{"o_que":"Compensar no próximo CT-e","prazo":"2027-01-10","responsavel_nome":"Transportadora"}');
select pg_temp.ok((select tipo from prob_acoes where id = (select id from t8 where k = 'a')) = 'corretiva', 'ação nasce corretiva');
select pg_temp.falha($$select prob_acao_tipo((select id from t8 where k = 'a'), '{"tipo":"compensacao"}')$$, 'compensação sem valor');
select pg_temp.falha($$select prob_acao_tipo((select id from t8 where k = 'a'), '{"tipo":"compensacao","valor_compensar":"0"}')$$, 'valor zero');
select pg_temp.falha($$select prob_acao_tipo((select id from t8 where k = 'a'), '{"tipo":"outra"}')$$, 'tipo inválido');
select pg_temp.falha($$select prob_acao_tipo((select id from t8 where k = 'a'), '{"tipo":"compensacao","valor_compensar":"100","valor_compensado":"-1"}')$$, 'compensado negativo');
select prob_acao_tipo((select id from t8 where k = 'a'), '{"tipo":"compensacao","valor_compensar":"1250.00","valor_compensado":"","doc_compensacao":""}');
select pg_temp.ok((select tipo = 'compensacao' and valor_compensar = 1250 and valor_compensado is null and doc_compensacao is null from prob_acoes where id = (select id from t8 where k = 'a')), 'compensação gravada');
select pg_temp.ok(exists(select 1 from prob_diario where problema_id = (select id from t8 where k = 'p') and texto like 'Ação 1: compensação de R$ 1.250,00%'), 'diário registra a compensação');
-- depois de concluída, o valor compensado ainda pode ser lançado (a compensação sai em mais de um documento)
select prob_acao_situacao((select id from t8 where k = 'a'), 'concluida', '{"evidencia":"combinado com a transportadora"}');
select prob_acao_tipo((select id from t8 where k = 'a'), '{"tipo":"compensacao","valor_compensar":"1250","valor_compensado":"500","doc_compensacao":"CT-e 4821"}');
select pg_temp.ok((select valor_compensado = 500 and doc_compensacao = 'CT-e 4821' from prob_acoes where id = (select id from t8 where k = 'a')), 'compensado lançado depois de concluída');
select prob_acao_tipo((select id from t8 where k = 'a'), '{"tipo":"preventiva","valor_compensar":"1250","valor_compensado":"500","doc_compensacao":"x"}');
select pg_temp.ok((select tipo = 'preventiva' and valor_compensar is null and valor_compensado is null and doc_compensacao is null from prob_acoes where id = (select id from t8 where k = 'a')), 'fora da compensação os valores somem');
-- leitura e outra empresa não alteram; problema cancelado não aceita
select pg_temp.entrar(:L);
select pg_temp.falha($$select prob_acao_tipo((select id from t8 where k = 'a'), '{"tipo":"corretiva"}')$$, 'leitura não altera');
select pg_temp.entrar(:B);
select pg_temp.falha($$select prob_acao_tipo((select id from t8 where k = 'a'), '{"tipo":"corretiva"}')$$, 'outra empresa não altera');
select pg_temp.entrar(:C);
select prob_cancelar((select id from t8 where k = 'p'), 'teste encerrado');
select pg_temp.falha($$select prob_acao_tipo((select id from t8 where k = 'a'), '{"tipo":"corretiva"}')$$, 'problema cancelado não é alterado');
-- a tabela não aceita valor de compensação em ação de outro tipo
reset role;
select pg_temp.falha($$update prob_acoes set valor_compensar = 10 where id = (select id from t8 where k = 'a')$$, 'trava da tabela');
-- as funções novas não são públicas
select pg_temp.ok(not has_function_privilege('anon', 'public.prob_modelos_salvar(uuid,jsonb)', 'execute') and not has_function_privilege('anon', 'public.prob_acao_tipo(uuid,jsonb)', 'execute'), 'anônimo não executa');
delete from prob_problemas where id = (select id from t8 where k = 'p'); update prob_config set categorias_por_area = default where empresa_id = :E;
