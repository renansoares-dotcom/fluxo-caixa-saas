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
-- Rastreamento da frota, etapa 1 (SQL 211): parâmetros, chave de recepção, rastreadores, recepção, situação da frota, trajeto, limpeza
\set E '''e000000a-0000-0000-0000-000000000000'''
\set A '''a0000000-0000-0000-0000-00000000000a'''
\set F '''d0000000-0000-0000-0000-00000000000d'''
\set C '''f0000000-0000-0000-0000-00000000000f'''
\set B '''b0000000-0000-0000-0000-00000000000b'''
\set V1 '''d2110000-0000-0000-0000-0000000000a1'''
\set V2 '''d2110000-0000-0000-0000-0000000000a2'''
reset role;
create temp table tk (k text primary key, v text); grant all on tk to authenticated;
create function pg_temp.disp(p text) returns rast_dispositivos language sql security definer as $$ select d.* from rast_dispositivos d where d.id = (select v::uuid from tk where k = p) $$;
create function pg_temp.cfg() returns rast_config language sql security definer as $$ select c.* from rast_config c where c.empresa_id = 'e000000a-0000-0000-0000-000000000000' $$;
create function pg_temp.npos() returns int language sql security definer as $$ select count(*)::int from rast_posicoes where empresa_id = 'e000000a-0000-0000-0000-000000000000' $$;
-- a função de borda chama como serviço: aqui o dono faz esse papel
create function pg_temp.receber(p_chave text, p jsonb) returns jsonb language sql security definer as $$ select public.rast_receber('e000000a-0000-0000-0000-000000000000', p_chave, p) $$;
create function pg_temp.veic(p_id uuid, p_k text) returns jsonb language sql as $$ select x from jsonb_array_elements(public.rast_frota('e000000a-0000-0000-0000-000000000000') -> 'veiculos') x where x ->> 'veiculo_id' = p_id::text $$;
grant execute on all functions in schema pg_temp to authenticated;
insert into log_veiculos(id, empresa_id, codigo, placa, tipo, carga_kg) values (:V1, :E, 'RAST-01', 'RST1A11', 'truck', 8000), (:V2, :E, 'RAST-02', 'RST2B22', 'vuc', 3000);
insert into log_veiculos(id, empresa_id, codigo, placa, tipo, carga_kg) values ('d2110000-0000-0000-0000-0000000000b1', 'e000000b-0000-0000-0000-000000000000', 'RAST-B', 'RSB0B00', 'truck', 8000);

-- 1) acesso: administrador, financeiro e diretor consultam (padrão); compras não; só o administrador configura
select pg_temp.entrar(:C);
select pg_temp.ok(not public.rast_ve(:E), 'compras não consulta no padrão');
select pg_temp.falha($$select public.rast_frota('e000000a-0000-0000-0000-000000000000')$$, 'compras: frota');
select pg_temp.entrar(:F);
select pg_temp.ok(public.rast_ve(:E) and not (public.rast_configurar(:E) ->> 'admin')::boolean and not (public.rast_configurar(:E) ? 'chave_resumo'), 'financeiro consulta; o resumo da chave não sai do banco');
select pg_temp.falha($$select public.rast_config_salvar('e000000a-0000-0000-0000-000000000000', '{"parado_min":3}')$$, 'financeiro não altera parâmetros');
select pg_temp.falha($$select public.rast_chave_gerar('e000000a-0000-0000-0000-000000000000')$$, 'financeiro não gera chave');
select pg_temp.falha($$select public.rast_dispositivo_salvar('e000000a-0000-0000-0000-000000000000', '{"veiculo_id":"d2110000-0000-0000-0000-0000000000a1","identificador":"860001"}')$$, 'financeiro não cadastra rastreador');
select pg_temp.falha($$select * from rast_posicoes$$, 'tabela não é lida direto');
select pg_temp.falha($$select * from rast_config$$, 'parâmetros não são lidos direto');
select pg_temp.falha($$select public.rast_receber('e000000a-0000-0000-0000-000000000000', 'x', '[]')$$, 'usuário logado não chama a porta de recepção');

-- 2) parâmetros e chave: não liga sem chave; a chave aparece uma vez; o banco guarda só o resumo
select pg_temp.entrar(:A);
select pg_temp.falha($$select public.rast_config_salvar('e000000a-0000-0000-0000-000000000000', '{"ativo":true}')$$, 'ligar sem chave');
select pg_temp.falha($$select public.rast_config_salvar('e000000a-0000-0000-0000-000000000000', '{"sem_sinal_min":1}')$$, 'parâmetro fora do limite');
select pg_temp.falha($$select public.rast_config_salvar('e000000a-0000-0000-0000-000000000000', '{"base_lat":"-8.28","base_lng":""}')$$, 'latitude sem longitude');
insert into tk select 'chave', public.rast_chave_gerar(:E);
select pg_temp.ok(length((select v from tk where k = 'chave')) = 64 and (pg_temp.cfg()).chave_resumo <> (select v from tk where k = 'chave') and length((pg_temp.cfg()).chave_resumo) = 64
  and (pg_temp.cfg()).chave_final = right((select v from tk where k = 'chave'), 4) and (public.rast_configurar(:E) ->> 'tem_chave')::boolean, 'chave gerada, guardado só o resumo');
select public.rast_config_salvar(:E, '{"ativo":true,"fornecedor":"Rastreador Exemplo","consulta_papeis":["financeiro","compras"],"parado_min":5,"sem_sinal_min":30,"velocidade_max":80,"atualizar_seg":20,"guardar_dias":30,"base_lat":"-8.283000","base_lng":"-35.976000","base_raio_m":300}');
select pg_temp.ok((pg_temp.cfg()).ativo and 'admin' = any((pg_temp.cfg()).consulta_papeis) and 'compras' = any((pg_temp.cfg()).consulta_papeis) and (pg_temp.cfg()).velocidade_max = 80 and (pg_temp.cfg()).base_lat = -8.283, 'parâmetros salvos, administrador mantido');

-- 3) rastreadores: identificador único, um ativo por veículo, veículo da própria empresa
select pg_temp.falha($$select public.rast_dispositivo_salvar('e000000a-0000-0000-0000-000000000000', '{"veiculo_id":"d2110000-0000-0000-0000-0000000000a1","identificador":"a b"}')$$, 'identificador inválido');
select pg_temp.falha($$select public.rast_dispositivo_salvar('e000000a-0000-0000-0000-000000000000', '{"veiculo_id":"d2110000-0000-0000-0000-0000000000b1","identificador":"860009"}')$$, 'veículo de outra empresa');
insert into tk select 'd1', public.rast_dispositivo_salvar(:E, '{"veiculo_id":"d2110000-0000-0000-0000-0000000000a1","identificador":"860001","apelido":"Truck 01"}')::text;
insert into tk select 'd2', public.rast_dispositivo_salvar(:E, '{"veiculo_id":"d2110000-0000-0000-0000-0000000000a2","identificador":"860002"}')::text;
select pg_temp.falha($$select public.rast_dispositivo_salvar('e000000a-0000-0000-0000-000000000000', '{"veiculo_id":"d2110000-0000-0000-0000-0000000000a2","identificador":"860001"}')$$, 'identificador repetido');
select pg_temp.falha($$select public.rast_dispositivo_salvar('e000000a-0000-0000-0000-000000000000', '{"veiculo_id":"d2110000-0000-0000-0000-0000000000a1","identificador":"860003"}')$$, 'segundo rastreador ativo no mesmo veículo');
select pg_temp.ok(jsonb_array_length(public.rast_dispositivos_lista(:E) -> 'dispositivos') = 2 and jsonb_array_length(public.rast_dispositivos_lista(:E) -> 'veiculos') >= 2, 'lista de rastreadores');
select pg_temp.ok(pg_temp.veic(:V1, '') ->> 'estado' = 'sem_posicao', 'rastreador sem posição ainda');

-- 4) recepção: chave errada, desligado, formato, aparelho desconhecido, inválidas e repetidas
reset role;
select pg_temp.ok(pg_temp.receber('chave-errada', '[{"dispositivo":"860001","lat":-8.2,"lng":-35.9}]') ->> 'erro' = 'chave' and pg_temp.receber(null, '[]') ->> 'erro' = 'chave' and pg_temp.npos() = 0, 'chave errada não grava');
select pg_temp.ok((public.rast_receber('e000000b-0000-0000-0000-000000000000', (select v from tk where k = 'chave'), '[{"dispositivo":"860001","lat":-8.2,"lng":-35.9}]')) ->> 'erro' = 'chave', 'a chave de uma empresa não vale em outra');
insert into tk select 'r1', pg_temp.receber((select v from tk where k = 'chave'), jsonb_build_array(
  jsonb_build_object('dispositivo', '860001', 'lat', -8.2830, 'lng', -35.9760, 'velocidade', 0, 'ignicao', true, 'odometro_km', 1000, 'em', now() - interval '20 minutes'),
  jsonb_build_object('dispositivo', '860001', 'lat', -8.2900, 'lng', -35.9900, 'velocidade', 95, 'ignicao', true, 'odometro_km', 1002, 'direcao', 180, 'em', now() - interval '2 minutes'),
  jsonb_build_object('dispositivo', '860001', 'lat', -8.2850, 'lng', -35.9800, 'velocidade', 40, 'ignicao', true, 'em', now() - interval '10 minutes'),
  jsonb_build_object('dispositivo', '860001', 'lat', -8.2850, 'lng', -35.9800, 'velocidade', 40, 'ignicao', true, 'em', now() - interval '10 minutes'),
  jsonb_build_object('dispositivo', '999999', 'lat', -8.2, 'lng', -35.9),
  jsonb_build_object('dispositivo', '860001', 'lat', 0, 'lng', 0),
  jsonb_build_object('dispositivo', '860001', 'lat', -95, 'lng', -35.9),
  jsonb_build_object('dispositivo', '860001', 'lat', -8.2, 'lng', -35.9, 'em', now() + interval '2 hours'),
  jsonb_build_object('dispositivo', '860001', 'lat', 'abc', 'lng', -35.9)))::text;
select pg_temp.ok((select v::jsonb from tk where k = 'r1') = '{"gravadas":3,"repetidas":1,"invalidas":4,"desconhecidos":["999999"]}'::jsonb and pg_temp.npos() = 3, 'lote: 3 gravadas, 1 repetida, 4 inválidas, 1 aparelho desconhecido');
-- a última posição é a mais recente, mesmo com o lote fora de ordem
select pg_temp.ok((pg_temp.disp('d1')).lat = -8.29 and (pg_temp.disp('d1')).velocidade = 95 and (pg_temp.disp('d1')).odometro_km = 1002 and (pg_temp.disp('d1')).movendo_desde is not null and (pg_temp.disp('d1')).parado_desde is null, 'última posição do aparelho');
select pg_temp.ok((pg_temp.cfg()).recebidas = 3 and (pg_temp.cfg()).ultima_recepcao is not null, 'contadores da recepção');
select pg_temp.falha($$select pg_temp.receber((select v from tk where k = 'chave'), '{"dispositivo":"860001"}')$$, 'recepção fora de lista');

-- 5) situação da frota pelos parâmetros
select pg_temp.entrar(:F);
select pg_temp.ok(pg_temp.veic(:V1, '') ->> 'estado' = 'movendo' and (pg_temp.veic(:V1, '') ->> 'excesso')::boolean and not (pg_temp.veic(:V1, '') ->> 'na_base')::boolean, 'em movimento, acima do limite, fora da empresa');
select pg_temp.ok(pg_temp.veic(:V2, '') ->> 'estado' = 'sem_posicao', 'o outro veículo segue sem posição');
select pg_temp.ok(jsonb_array_length(public.rast_trajeto(:V1, now() - interval '1 hour', now())) = 3 and (public.rast_trajeto(:V1, now() - interval '1 hour', now()) -> 0 ->> 0)::numeric = -8.283, 'trajeto em ordem de hora');
select pg_temp.falha($$select public.rast_trajeto('d2110000-0000-0000-0000-0000000000a1', now() - interval '5 days', now())$$, 'trajeto de mais de 2 dias');
select pg_temp.falha($$select public.rast_trajeto('d2110000-0000-0000-0000-0000000000b1', now() - interval '1 hour', now())$$, 'trajeto de veículo de outra empresa');
reset role;
-- parou na empresa: parada curta ainda é "em movimento"; depois do tempo do parâmetro vira "parado"; com a ignição desligada, "desligado"
select pg_temp.receber((select v from tk where k = 'chave'), jsonb_build_array(jsonb_build_object('dispositivo', '860001', 'lat', -8.2831, 'lng', -35.9761, 'velocidade', 0, 'ignicao', true, 'em', now() - interval '1 minute')));
select pg_temp.entrar(:F);
select pg_temp.ok(pg_temp.veic(:V1, '') ->> 'estado' = 'movendo' and (pg_temp.veic(:V1, '') ->> 'na_base')::boolean and not (pg_temp.veic(:V1, '') ->> 'excesso')::boolean, 'parada curta na empresa');
reset role;
update rast_dispositivos set ultimo_movimento = now() - interval '20 minutes', parado_desde = now() - interval '20 minutes' where id = (select v::uuid from tk where k = 'd1');
select pg_temp.entrar(:F);
select pg_temp.ok(pg_temp.veic(:V1, '') ->> 'estado' = 'parado', 'parado depois do tempo do parâmetro');
reset role;
select pg_temp.receber((select v from tk where k = 'chave'), jsonb_build_array(jsonb_build_object('dispositivo', '860001', 'lat', -8.2831, 'lng', -35.9761, 'velocidade', 0, 'ignicao', false, 'em', now())));
select pg_temp.entrar(:F);
select pg_temp.ok(pg_temp.veic(:V1, '') ->> 'estado' = 'desligado', 'ignição desligada');
reset role;
update rast_dispositivos set posicao_em = now() - interval '3 hours' where id = (select v::uuid from tk where k = 'd1');
select pg_temp.entrar(:F);
select pg_temp.ok(pg_temp.veic(:V1, '') ->> 'estado' = 'sem_sinal', 'sem sinal depois do tempo do parâmetro');

-- 6) desligado nos parâmetros: a porta recusa; posição de teste entra só pelo administrador e é apagável
select pg_temp.entrar(:A);
select public.rast_config_salvar(:E, '{"ativo":false}');
reset role;
select pg_temp.ok(pg_temp.receber((select v from tk where k = 'chave'), '[{"dispositivo":"860002","lat":-8.2,"lng":-35.9}]') ->> 'erro' = 'desligado', 'recepção desligada');
select pg_temp.entrar(:F);
select pg_temp.falha($$select public.rast_simular((select v::uuid from tk where k = 'd2'), '{"lat":-8.3,"lng":-35.95,"velocidade":30}')$$, 'financeiro não lança teste');
select pg_temp.entrar(:A);
select pg_temp.ok((public.rast_simular((select v::uuid from tk where k = 'd2'), '{"lat":-8.3,"lng":-35.95,"velocidade":30,"ignicao":true}') ->> 'gravadas')::int = 1 and pg_temp.veic(:V2, '') ->> 'estado' = 'movendo', 'posição de teste');
select pg_temp.ok(public.rast_limpar_testes(:E) = 1 and pg_temp.veic(:V2, '') ->> 'estado' = 'sem_posicao' and pg_temp.npos() = 5, 'testes apagados, o resto fica');
-- chave nova invalida a antiga
insert into tk select 'chave2', public.rast_chave_gerar(:E);
select public.rast_config_salvar(:E, '{"ativo":true}');
reset role;
select pg_temp.ok(pg_temp.receber((select v from tk where k = 'chave'), '[{"dispositivo":"860002","lat":-8.2,"lng":-35.9}]') ->> 'erro' = 'chave'
  and (pg_temp.receber((select v from tk where k = 'chave2'), '[{"dispositivo":"860002","lat":-8.2,"lng":-35.9}]') ->> 'gravadas')::int = 1, 'chave nova invalida a antiga');

-- 7) limpeza pelo prazo de guarda e exclusão do rastreador
update rast_posicoes set em = now() - interval '45 days' where id = (select min(id) from rast_posicoes where empresa_id = :E);
select pg_temp.ok(public._rast_limpar() = 1 and pg_temp.npos() = 5, 'limpeza pelo prazo de guarda (30 dias)');
select pg_temp.entrar(:F);
select pg_temp.falha($$select public.rast_dispositivo_excluir((select v::uuid from tk where k = 'd2'))$$, 'financeiro não exclui');
select pg_temp.entrar(:A);
select public.rast_dispositivo_salvar(:E, jsonb_build_object('id', (select v from tk where k = 'd1'), 'veiculo_id', 'd2110000-0000-0000-0000-0000000000a1', 'identificador', '860001', 'ativo', false));
select pg_temp.ok(pg_temp.veic(:V1, '') ->> 'estado' = 'sem_rastreador', 'rastreador desativado: veículo sem rastreador');
select public.rast_dispositivo_excluir((select v::uuid from tk where k = 'd2'));
select pg_temp.ok(pg_temp.npos() = 4, 'excluir o rastreador leva o histórico dele');

-- 8) outra empresa: nada consulta, nada altera
select pg_temp.entrar(:B);
select pg_temp.ok(not public.rast_ve(:E), 'outra empresa: sem acesso');
select pg_temp.falha($$select public.rast_frota('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: frota');
select pg_temp.falha($$select public.rast_configurar('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: parâmetros');
select pg_temp.falha($$select public.rast_dispositivos_lista('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: rastreadores');
select pg_temp.falha($$select public.rast_trajeto('d2110000-0000-0000-0000-0000000000a1', now() - interval '1 hour', now())$$, 'outra empresa: trajeto');
select pg_temp.falha($$select public.rast_config_salvar('e000000a-0000-0000-0000-000000000000', '{"ativo":false}')$$, 'outra empresa: salvar');
select pg_temp.falha($$select public.rast_chave_gerar('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: gerar chave');
select pg_temp.falha($$select public.rast_dispositivo_salvar('e000000a-0000-0000-0000-000000000000', '{"veiculo_id":"d2110000-0000-0000-0000-0000000000a2","identificador":"860077"}')$$, 'outra empresa: cadastrar');
select pg_temp.falha($$select public.rast_simular((select v::uuid from tk where k = 'd1'), '{"lat":-8.3,"lng":-35.95}')$$, 'outra empresa: teste');
select pg_temp.falha($$select public.rast_limpar_testes('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: limpar testes');
select pg_temp.falha($$select public.rast_dispositivo_excluir((select v::uuid from tk where k = 'd1'))$$, 'outra empresa: excluir');

reset role;
delete from rast_dispositivos where empresa_id = :E; delete from rast_config where empresa_id = :E;
delete from log_veiculos where id in (:V1, :V2, 'd2110000-0000-0000-0000-0000000000b1');
