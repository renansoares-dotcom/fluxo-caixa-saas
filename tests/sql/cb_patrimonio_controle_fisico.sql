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
-- Patrimônio (SQL 205): controle físico, estado do bem, fila de descarte e aprovação do destino
\set E '''e000000a-0000-0000-0000-000000000000'''
\set A '''a0000000-0000-0000-0000-00000000000a'''
\set F '''d0000000-0000-0000-0000-00000000000d'''
\set C '''f0000000-0000-0000-0000-00000000000f'''
\set L '''c0000000-0000-0000-0000-00000000000c'''
\set B '''b0000000-0000-0000-0000-00000000000b'''
reset role;
create temp table tb (k text primary key, id uuid); grant all on tb to authenticated;
delete from notificacoes where tipo = 'patrimonio';
create function pg_temp.bem(p text) returns af_bens language sql security definer as $$ select b.* from af_bens b where b.id = (select id from tb where k = p) $$;   -- quem opera o estoque não lê a tabela
grant execute on all functions in schema pg_temp to authenticated;

-- quem opera o estoque (compras) cadastra o achado; leitura e outra empresa não
select pg_temp.entrar(:L);
select pg_temp.falha($$select af_achado_cadastrar('e000000a-0000-0000-0000-000000000000', '{"descricao":"Furadeira de bancada"}')$$, 'leitura não cadastra');
select pg_temp.entrar(:B);
select pg_temp.falha($$select af_achado_cadastrar('e000000a-0000-0000-0000-000000000000', '{"descricao":"Furadeira de bancada"}')$$, 'outra empresa não cadastra');
select pg_temp.entrar(:C);
select pg_temp.falha($$select af_achado_cadastrar('e000000a-0000-0000-0000-000000000000', '{"descricao":"ab"}')$$, 'descrição curta');
select pg_temp.falha($$select af_achado_cadastrar('e000000a-0000-0000-0000-000000000000', '{"descricao":"Furadeira","estado":"novo"}')$$, 'estado inválido');
insert into tb select 'b1', (af_achado_cadastrar(:E, '{"descricao":"  Furadeira de bancada  ","marca":"Motomil","local":"Almoxarifado - estante 3","estado":"bom"}') ->> 'id')::uuid;
insert into tb select 'b2', (af_achado_cadastrar(:E, '{"descricao":"Motor elétrico 5 cv queimado","local":"Almoxarifado - fundo","estado":"sucata","observacao":"sem placa de identificação"}') ->> 'id')::uuid;
reset role;
select pg_temp.ok((select controle_fisico and valor_aquisicao = 0 and estado = 'bom' and situacao = 'em_uso' and destino is null and fora_uso_desde is null and descricao = 'Furadeira de bancada' and plaqueta ~ '^[A-Z]+-[0-9]{6}$' from pg_temp.bem('b1')), 'achado em bom estado: em uso, com plaqueta');
select pg_temp.ok((select controle_fisico and estado = 'sucata' and situacao = 'ocioso' and destino = 'a_definir' and fora_uso_desde = (now() at time zone 'America/Recife')::date from pg_temp.bem('b2')), 'achado sucata: entra na fila de descarte');
select pg_temp.ok((select count(*) = 1 from af_classes where empresa_id = :E and codigo = 'CF' and not deprecia), 'classe de controle físico criada uma vez');
select pg_temp.ok(exists(select 1 from af_movimentos where bem_id = (select id from tb where k = 'b2') and tipo = 'estado'), 'histórico do estado');
select pg_temp.falha($$update af_bens set valor_aquisicao = 100 where controle_fisico$$, 'bem de controle físico não tem valor');

-- fora da depreciação: o cálculo do mês não enxerga o bem de controle físico, nem na baixa
select pg_temp.entrar(:A);
select pg_temp.ok(not exists(select 1 from jsonb_array_elements(af_calcular(:E, (select coalesce(max(competencia) + interval '1 month', date_trunc('month', current_date)) from af_calculos where empresa_id = :E)::date, false) -> 'itens') x
  where (x ->> 'bem_id')::uuid in (select id from tb)), 'controle físico fora do cálculo');

-- estado e destino: compras muda; mudar o destino pede aprovação e avisa o administrador
select pg_temp.entrar(:C);
select af_bem_estado((select id from tb where k = 'b1'), '{"estado":"quebrado","obs":"motor travado"}');
select pg_temp.ok((select estado = 'quebrado' and situacao = 'ocioso' and destino = 'a_definir' and destino_obs = 'motor travado' and fora_uso_desde is not null from pg_temp.bem('b1')), 'quebrou: sai de uso e entra na fila');
select af_bem_estado((select id from tb where k = 'b1'), '{"estado":"quebrado","destino":"consertar"}');
select pg_temp.ok((select destino = 'consertar' and destino_obs = 'motor travado' from pg_temp.bem('b1')), 'destino consertar, observação mantida');
select pg_temp.falha(format($$select af_bem_estado(%L, '{"estado":"sucata","destino":"jogar"}')$$, (select id from tb where k = 'b2')), 'destino inválido');
select pg_temp.falha(format($$select af_bem_estado(%L, '{"destino":"vender"}')$$, (select id from tb where k = 'b2')), 'sem estado');
select af_bem_estado((select id from tb where k = 'b2'), '{"estado":"sucata","destino":"vender","obs":"vender como sucata de cobre"}');
reset role;
select pg_temp.ok(exists(select 1 from notificacoes where tipo = 'patrimonio' and user_id = :A and titulo = 'Destino de bem aguardando aprovação'), 'administrador avisado do destino');
-- compras e financeiro não aprovam; baixa barrada sem aprovação
select pg_temp.entrar(:C);
select pg_temp.falha(format($$select af_destino_aprovar(%L, true)$$, (select id from tb where k = 'b2')), 'compras não aprova');
select pg_temp.entrar(:F);
select pg_temp.falha(format($$select af_destino_aprovar(%L, true)$$, (select id from tb where k = 'b2')), 'financeiro não aprova');
select pg_temp.falha(format($$select af_baixar(%L, current_date, 'venda', 50, 'vendido como sucata')$$, (select id from tb where k = 'b2')), 'baixa sem aprovação do destino');
-- administrador devolve (com motivo) e depois aprova
select pg_temp.entrar(:A);
select pg_temp.falha(format($$select af_destino_aprovar(%L, true)$$, (select id from tb where k = 'b1')), 'conserto não pede aprovação');
select pg_temp.falha(format($$select af_destino_aprovar(%L, false, 'não')$$, (select id from tb where k = 'b2')), 'devolução sem motivo');
select af_destino_aprovar((select id from tb where k = 'b2'), false, 'cotar com dois sucateiros antes');
select pg_temp.ok((select destino = 'a_definir' and destino_aprovado_em is null from pg_temp.bem('b2')), 'devolvido: volta para a definir');
select pg_temp.entrar(:C);
select af_bem_estado((select id from tb where k = 'b2'), '{"estado":"sucata","destino":"vender"}');
select pg_temp.entrar(:A);
select af_destino_aprovar((select id from tb where k = 'b2'), true, 'ok');
select pg_temp.ok((select destino_aprovado_em is not null and destino_aprovado_por is not null from pg_temp.bem('b2')), 'destino aprovado');
-- trocar o destino derruba a aprovação; reaprovado, o financeiro baixa
select pg_temp.entrar(:C);
select af_bem_estado((select id from tb where k = 'b2'), '{"estado":"sucata","destino":"descartar"}');
select pg_temp.ok((select destino = 'descartar' and destino_aprovado_em is null from pg_temp.bem('b2')), 'novo destino derruba a aprovação');
select af_bem_estado((select id from tb where k = 'b2'), '{"estado":"sucata","destino":"descartar","obs":"mesmo destino"}');
select pg_temp.entrar(:A);
select af_destino_aprovar((select id from tb where k = 'b2'), true);
select pg_temp.entrar(:C);
select af_bem_estado((select id from tb where k = 'b2'), '{"estado":"sucata","destino":"descartar","obs":"só a observação"}');
select pg_temp.ok((select destino_aprovado_em is not null from pg_temp.bem('b2')), 'mesmo destino mantém a aprovação');
select pg_temp.entrar(:F);
select af_baixar((select id from tb where k = 'b2'), current_date, 'sucata', 0, 'descartado conforme aprovação');
select pg_temp.ok((select situacao = 'baixado' and baixa_tipo = 'sucata' from pg_temp.bem('b2')), 'baixado depois de aprovado');
select pg_temp.falha(format($$select af_bem_estado(%L, '{"estado":"bom"}')$$, (select id from tb where k = 'b2')), 'bem baixado não muda de estado');
-- consertado: volta para bom e sai da fila; a situação é decidida por quem usa
select pg_temp.entrar(:C);
select af_bem_estado((select id from tb where k = 'b1'), '{"estado":"bom"}');
select pg_temp.ok((select estado = 'bom' and destino is null and destino_obs is null and fora_uso_desde is null and destino_aprovado_em is null and situacao = 'ocioso' from pg_temp.bem('b1')), 'consertado sai da fila');
-- parâmetro desligado: a baixa não espera aprovação
reset role;
update af_parametros set aprovar_destino = false where empresa_id = :E;
select pg_temp.entrar(:C);
select af_bem_estado((select id from tb where k = 'b1'), '{"estado":"sucata","destino":"doar"}');
select pg_temp.entrar(:F);
select af_baixar((select id from tb where k = 'b1'), current_date, 'doacao', 0, 'doado');
reset role;
update af_parametros set aprovar_destino = true where empresa_id = :E;
-- a foto: quem opera o estoque anexa; leitura não
select pg_temp.entrar(:C);
insert into af_anexos(empresa_id, bem_id, caminho, nome, tipo) values (:E, (select id from tb where k = 'b1'), :E || '/x/foto.jpg', 'foto.jpg', 'foto');
select pg_temp.entrar(:L);
select pg_temp.falha(format($$insert into af_anexos(empresa_id, bem_id, caminho, nome, tipo) values ('e000000a-0000-0000-0000-000000000000', %L, 'x', 'y.jpg', 'foto')$$, (select id from tb where k = 'b1')), 'leitura não anexa');
reset role;
select pg_temp.ok(not has_function_privilege('anon', 'public.af_achado_cadastrar(uuid,jsonb)', 'execute') and not has_function_privilege('anon', 'public.af_bem_estado(uuid,jsonb)', 'execute') and not has_function_privilege('anon', 'public.af_destino_aprovar(uuid,boolean,text)', 'execute'), 'anônimo não executa');
delete from af_bens where id in (select id from tb);
-- lista física: quem opera o estoque enxerga os bens sem valor; outra empresa não
reset role;
select pg_temp.entrar(:C);
insert into tb select 'b3', (af_achado_cadastrar(:E, '{"descricao":"Balança antiga","estado":"quebrado"}') ->> 'id')::uuid;
select pg_temp.ok((select count(*) = 0 from af_bens), 'compras não lê a tabela de bens (tem valores)');
select pg_temp.ok((select jsonb_array_length(af_fisico_lista(:E) -> 'bens') >= 1 and (af_fisico_lista(:E) ->> 'opera')::boolean and not (af_fisico_lista(:E) ->> 'aprova')::boolean and not (af_fisico_lista(:E) ->> 'baixa')::boolean), 'compras enxerga a lista física');
select pg_temp.ok(not exists(select 1 from jsonb_array_elements(af_fisico_lista(:E) -> 'bens') x where x ? 'valor_aquisicao' or x ? 'nf_numero'), 'lista física não traz valor nem nota');
select pg_temp.ok((af_fisico_lista(:E) -> 'parametros' ->> 'dias_alerta_descarte')::int = 30, 'parâmetros na lista');
select pg_temp.entrar(:A);
select pg_temp.ok((af_fisico_lista(:E) ->> 'aprova')::boolean and (af_fisico_lista(:E) ->> 'baixa')::boolean, 'administrador aprova e baixa');
select pg_temp.entrar(:B);
select pg_temp.falha($$select af_fisico_lista('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa não lista');
reset role;
select pg_temp.ok(not has_function_privilege('anon', 'public.af_fisico_lista(uuid)', 'execute'), 'anônimo não lista');
delete from af_bens where id in (select id from tb);
