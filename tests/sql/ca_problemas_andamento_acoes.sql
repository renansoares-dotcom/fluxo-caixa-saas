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
-- Análise de Problemas (SQL 204): diário de andamento das ações
\set A '''a0000000-0000-0000-0000-00000000000a'''
\set F '''d0000000-0000-0000-0000-00000000000d'''
\set C '''f0000000-0000-0000-0000-00000000000f'''
\set L '''c0000000-0000-0000-0000-00000000000c'''
\set B '''b0000000-0000-0000-0000-00000000000b'''
reset role;
create temp table ta (k text primary key, id uuid); grant all on ta to authenticated;
delete from notificacoes where tipo = 'problema';
select pg_temp.entrar(:C);
insert into ta select 'p', prob_abrir(:E, '{"titulo":"Problema com diário de ações","area":"Fiscal"}');
insert into ta select 'a', prob_acao_salvar((select id from ta where k = 'p'), null, format('{"o_que":"Compensar no próximo CT-e","prazo":"2027-01-10","responsavel_id":"%s"}', :F)::jsonb);
select pg_temp.ok((select situacao from prob_acoes where id = (select id from ta where k = 'a')) = 'pendente', 'ação nasce pendente');
-- validações
select pg_temp.falha(format($$select prob_acao_andamento(%L, '{"texto":"ab"}')$$, (select id from ta where k = 'a')), 'texto curto');
select pg_temp.falha(format($$select prob_acao_andamento(%L, %L)$$, (select id from ta where k = 'a'), json_build_object('texto', 'Liguei para a transportadora', 'data', current_date + 2)::text), 'data futura');
select pg_temp.falha(format($$select prob_acao_andamento(%L, %L)$$, (select id from ta where k = 'a'), json_build_object('texto', 'Liguei para a transportadora', 'data', current_date - 30)::text), 'antes da abertura do problema');
-- registra: a ação pendente passa para em andamento, o problema para em ação, o diário anota e o responsável é avisado
insert into ta select 'n1', prob_acao_andamento((select id from ta where k = 'a'), '{"texto":"  Liguei para a transportadora, que aceitou compensar.  "}');
reset role;
select pg_temp.ok((select texto = 'Liguei para a transportadora, que aceitou compensar.' and data = (now() at time zone 'America/Recife')::date and autor is not null and autor_id = :C from prob_andamentos where id = (select id from ta where k = 'n1')), 'andamento gravado com a data de hoje');
select pg_temp.ok((select situacao from prob_acoes where id = (select id from ta where k = 'a')) = 'em_andamento', 'ação passou para em andamento');
select pg_temp.ok((select situacao from prob_problemas where id = (select id from ta where k = 'p')) = 'em_acao', 'problema em ação');
select pg_temp.ok(exists(select 1 from prob_diario where problema_id = (select id from ta where k = 'p') and texto like 'Ação 1, andamento de %: Liguei para a transportadora%'), 'diário do problema anota');
select pg_temp.ok(exists(select 1 from notificacoes where user_id = :F and titulo like 'Andamento na ação 1 do problema nº %'), 'responsável pela ação avisado');
select pg_temp.ok(exists(select 1 from auditoria where tabela = 'prob_andamentos'), 'auditoria registra');
-- outro participante também registra; leitura e outra empresa não
select pg_temp.entrar(:F);
insert into ta select 'n2', prob_acao_andamento((select id from ta where k = 'a'), '{"texto":"CT-e emitido com abatimento."}');
select pg_temp.falha(format($$select prob_andamento_excluir(%L)$$, (select id from ta where k = 'n1')), 'quem não escreveu nem conduz não exclui');
select pg_temp.entrar(:L);
select pg_temp.falha(format($$select prob_acao_andamento(%L, '{"texto":"leitura tentando"}')$$, (select id from ta where k = 'a')), 'leitura não registra');
select pg_temp.ok((select count(*) = 2 from prob_andamentos where acao_id = (select id from ta where k = 'a')), 'leitura enxerga os registros');
select pg_temp.falha($$insert into prob_andamentos(empresa_id, problema_id, acao_id, data, texto) select empresa_id, problema_id, id, current_date, 'direto na tabela' from prob_acoes limit 1$$, 'tabela só pelas funções');
select pg_temp.entrar(:B);
select pg_temp.falha(format($$select prob_acao_andamento(%L, '{"texto":"outra empresa"}')$$, (select id from ta where k = 'a')), 'outra empresa não registra');
select pg_temp.ok((select count(*) = 0 from prob_andamentos where acao_id = (select id from ta where k = 'a')), 'outra empresa não enxerga');
-- quem escreveu exclui o seu; quem conduz exclui qualquer um
select pg_temp.entrar(:F);
select prob_andamento_excluir((select id from ta where k = 'n2'));
select pg_temp.entrar(:C);
select pg_temp.ok((select count(*) = 1 from prob_andamentos where acao_id = (select id from ta where k = 'a')), 'registro excluído por quem escreveu');
-- ação concluída ainda aceita andamento; cancelada não; problema cancelado preserva
select prob_acao_situacao((select id from ta where k = 'a'), 'concluida', '{"evidencia":"feito"}');
insert into ta select 'n3', prob_acao_andamento((select id from ta where k = 'a'), '{"texto":"Última parcela compensada."}');
select pg_temp.ok((select situacao from prob_acoes where id = (select id from ta where k = 'a')) = 'concluida', 'ação concluída continua concluída');
insert into ta select 'a2', prob_acao_salvar((select id from ta where k = 'p'), null, '{"o_que":"Ação a cancelar","prazo":"2027-01-10","responsavel_nome":"Terceiro"}');
select prob_acao_situacao((select id from ta where k = 'a2'), 'cancelada', '{"evidencia":"não será feita"}');
select pg_temp.falha(format($$select prob_acao_andamento(%L, '{"texto":"em ação cancelada"}')$$, (select id from ta where k = 'a2')), 'ação cancelada não recebe andamento');
select prob_cancelar((select id from ta where k = 'p'), 'fim do teste');
select pg_temp.falha(format($$select prob_acao_andamento(%L, '{"texto":"problema cancelado"}')$$, (select id from ta where k = 'a')), 'problema cancelado não recebe');
select pg_temp.falha(format($$select prob_andamento_excluir(%L)$$, (select id from ta where k = 'n1')), 'problema cancelado preserva o andamento');
reset role;
select pg_temp.ok(not has_function_privilege('anon', 'public.prob_acao_andamento(uuid,jsonb)', 'execute') and not has_function_privilege('anon', 'public.prob_andamento_excluir(uuid)', 'execute') and not has_table_privilege('anon', 'public.prob_andamentos', 'select'), 'anônimo sem acesso');
delete from prob_problemas where id = (select id from ta where k = 'p');
select pg_temp.ok((select count(*) = 0 from prob_andamentos where problema_id = (select id from ta where k = 'p')), 'andamento some com o problema');
