\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
create or replace function pg_temp.entrar(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p::text, false);
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'aal', 'aal1', 'email', 'teste@exemplo.com')::text, false);
  set role authenticated;
end $$;
create or replace function pg_temp.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin if not coalesce(p_cond, false) then raise exception 'FALHOU: %', p_msg; end if; end $$;
create or replace function pg_temp.falha(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin execute p_sql; exception when others then return; end;
  raise exception 'FALHOU (devia dar erro): %', p_msg;
end $$;
-- Patrimônio físico (SQL 206): editar e excluir só para os perfis do parâmetro (padrão: administrador)
\set E '''e000000a-0000-0000-0000-000000000000'''
\set A '''a0000000-0000-0000-0000-00000000000a'''
\set F '''d0000000-0000-0000-0000-00000000000d'''
\set C '''f0000000-0000-0000-0000-00000000000f'''
\set L '''c0000000-0000-0000-0000-00000000000c'''
\set B '''b0000000-0000-0000-0000-00000000000b'''
reset role;
create temp table tc6 (k text primary key, id uuid); grant all on tc6 to authenticated;
create function pg_temp.bem(p text) returns af_bens language sql security definer as $$ select b.* from af_bens b where b.id = (select id from tc6 where k = p) $$;
grant execute on all functions in schema pg_temp to authenticated;
insert into af_parametros(empresa_id) values (:E) on conflict do nothing;
update af_parametros set fisico_editar_papeis = '{admin}' where empresa_id = :E;
select pg_temp.ok((select fisico_editar_papeis = '{admin}' from af_parametros where empresa_id = :E), 'padrão: só o administrador');
select pg_temp.falha($$update af_parametros set fisico_editar_papeis = '{financeiro}'$$, 'o administrador sempre fica na lista');
select pg_temp.falha($$update af_parametros set fisico_editar_papeis = '{admin,leitura}'$$, 'perfil fora da lista permitida');

select pg_temp.entrar(:C);
insert into tc6 select 'b1', (af_achado_cadastrar(:E, '{"descricao":"Monitor","estado":"quebrado"}') ->> 'id')::uuid;
insert into tc6 select 'b2', (af_achado_cadastrar(:E, '{"descricao":"Teclado","estado":"bom"}') ->> 'id')::uuid;
-- quem etiqueta não edita nem exclui; o financeiro também não
select pg_temp.ok(not (af_fisico_lista(:E) ->> 'edita')::boolean, 'compras: lista informa que não edita');
select pg_temp.falha(format($$select af_fisico_editar(%L, '{"descricao":"Monitor LG"}')$$, (select id from tc6 where k = 'b1')), 'compras não edita');
select pg_temp.falha(format($$select af_fisico_excluir(%L, 'cadastro de teste')$$, (select id from tc6 where k = 'b1')), 'compras não exclui');
select pg_temp.entrar(:F);
select pg_temp.falha(format($$select af_fisico_editar(%L, '{"descricao":"Monitor LG"}')$$, (select id from tc6 where k = 'b1')), 'financeiro não edita no padrão');
select pg_temp.falha($$update af_parametros set fisico_editar_papeis = '{admin,financeiro}' where empresa_id = 'e000000a-0000-0000-0000-000000000000'$$, 'financeiro não se autoriza');
update af_parametros set dias_alerta_descarte = 45 where empresa_id = :E;
select pg_temp.ok((select dias_alerta_descarte = 45 from af_parametros where empresa_id = :E), 'financeiro segue gravando os outros parâmetros');
-- administrador edita
select pg_temp.entrar(:A);
select pg_temp.ok((af_fisico_lista(:E) ->> 'edita')::boolean and af_fisico_lista(:E) -> 'parametros' -> 'fisico_editar_papeis' = '["admin"]'::jsonb, 'administrador: lista informa que edita');
select pg_temp.falha(format($$select af_fisico_editar(%L, '{"descricao":"ab"}')$$, (select id from tc6 where k = 'b1')), 'descrição curta');
select af_fisico_editar((select id from tc6 where k = 'b1'), '{"descricao":"  Monitor LG 22 pol  ","marca":"LG","modelo":"22MK400","serie":"","local":"Almoxarifado, estante 1","responsavel":"Almoxarife","observacao":"tela trincada"}');
select pg_temp.ok((select descricao = 'Monitor LG 22 pol' and marca = 'LG' and modelo = '22MK400' and serie is null and local = 'Almoxarifado, estante 1' and observacao = 'tela trincada' and estado = 'quebrado' and destino = 'a_definir' from pg_temp.bem('b1')), 'dados físicos editados; estado e destino intactos');
select pg_temp.ok(exists(select 1 from af_movimentos where bem_id = (select id from tc6 where k = 'b1') and tipo = 'transferencia'), 'mudança de local entra no histórico');
-- excluir: motivo obrigatório; some o bem, o histórico e os anexos; a auditoria guarda o motivo
insert into af_anexos(empresa_id, bem_id, caminho, nome, tipo) values (:E, (select id from tc6 where k = 'b1'), :E || '/b1/foto.jpg', 'foto.jpg', 'foto');
select pg_temp.falha(format($$select af_fisico_excluir(%L, 'x')$$, (select id from tc6 where k = 'b1')), 'exclusão sem motivo');
select pg_temp.ok((select af_fisico_excluir((select id from tc6 where k = 'b1'), 'cadastro de teste')) = array[:E || '/b1/foto.jpg'], 'devolve o caminho da foto');
reset role;
select pg_temp.ok(not exists(select 1 from af_bens where id = (select id from tc6 where k = 'b1')) and not exists(select 1 from af_anexos where bem_id = (select id from tc6 where k = 'b1')) and not exists(select 1 from af_movimentos where bem_id = (select id from tc6 where k = 'b1')), 'bem, anexos e histórico excluídos');
select pg_temp.ok(exists(select 1 from auditoria where tabela = 'af_bens' and registro_id = (select id from tc6 where k = 'b1')::text and acao = 'excluiu' and antes ->> 'observacao' like '[Excluído por %: cadastro de teste]%'), 'auditoria registra a exclusão com o motivo');
-- bem do imobilizado (com valor) não é excluído por aqui, mas os dados físicos podem ser corrigidos
select pg_temp.entrar(:A);
select af_classes_padrao(:E);
with n as (insert into af_bens(empresa_id, numero, plaqueta, descricao, classe_id, data_aquisicao, valor_aquisicao, vida_util_meses) select :E, 0, '', 'Extrusora de teste', id, current_date, 1000, 120 from af_classes where empresa_id = :E and codigo = 'MAQ' returning id)
insert into tc6 select 'b3', id from n;
select pg_temp.falha(format($$select af_fisico_excluir(%L, 'tentativa de excluir')$$, (select id from tc6 where k = 'b3')), 'bem do imobilizado não é excluído por aqui');
select af_fisico_editar((select id from tc6 where k = 'b3'), '{"descricao":"Extrusora de teste","local":"Extrusão"}');
select pg_temp.ok((select local = 'Extrusão' and valor_aquisicao = 1000 from pg_temp.bem('b3')), 'dados físicos do bem do imobilizado corrigidos, valor intacto');
-- bem baixado não é editado
update af_parametros set aprovar_destino = false where empresa_id = :E;
select af_baixar((select id from tc6 where k = 'b2'), current_date, 'sucata', 0, 'descartado');
select pg_temp.falha(format($$select af_fisico_editar(%L, '{"descricao":"Teclado novo"}')$$, (select id from tc6 where k = 'b2')), 'bem baixado não é editado');
-- o administrador libera o financeiro pelo parâmetro; compras continua fora
update af_parametros set fisico_editar_papeis = '{admin,financeiro}', aprovar_destino = true where empresa_id = :E;
select pg_temp.entrar(:F);
select pg_temp.ok((af_fisico_lista(:E) ->> 'edita')::boolean, 'financeiro liberado pelo parâmetro');
select af_fisico_excluir((select id from tc6 where k = 'b2'), 'liberado pelo parâmetro');
select pg_temp.entrar(:C);
select pg_temp.ok(not (af_fisico_lista(:E) ->> 'edita')::boolean, 'compras continua sem editar');
-- outra empresa (administrador lá) não edita, não exclui e não aprova destino aqui
select pg_temp.entrar(:C);
insert into tc6 select 'b4', (af_achado_cadastrar(:E, '{"descricao":"Bomba velha","estado":"sucata"}') ->> 'id')::uuid;
select af_bem_estado((select id from tc6 where k = 'b4'), '{"estado":"sucata","destino":"vender"}');
select pg_temp.entrar(:B);
select pg_temp.falha(format($$select af_fisico_editar(%L, '{"descricao":"outra empresa"}')$$, (select id from tc6 where k = 'b3')), 'outra empresa não edita');
select pg_temp.falha(format($$select af_fisico_excluir(%L, 'outra empresa')$$, (select id from tc6 where k = 'b4')), 'outra empresa não exclui');
select pg_temp.falha(format($$select af_destino_aprovar(%L, true)$$, (select id from tc6 where k = 'b4')), 'outra empresa não aprova o destino');
select pg_temp.falha(format($$select af_bem_estado(%L, '{"estado":"bom"}')$$, (select id from tc6 where k = 'b4')), 'outra empresa não muda o estado');
select pg_temp.falha(format($$select af_baixar(%L, current_date, 'sucata', 0, 'outra empresa')$$, (select id from tc6 where k = 'b4')), 'outra empresa não baixa');
reset role;
select pg_temp.ok((select destino_aprovado_em is null and situacao <> 'baixado' from pg_temp.bem('b4')), 'bem intacto depois das tentativas');
select pg_temp.ok(public._af_edita(:E) is not null, '_af_edita nunca devolve nulo');
reset role;
select pg_temp.ok(not has_function_privilege('anon', 'public.af_fisico_editar(uuid,jsonb)', 'execute') and not has_function_privilege('anon', 'public.af_fisico_excluir(uuid,text)', 'execute'), 'anônimo não executa');
delete from af_bens where id in (select id from tc6);
select pg_temp.entrar(:A);
update af_parametros set fisico_editar_papeis = '{admin}', dias_alerta_descarte = 30 where empresa_id = :E;
reset role;
