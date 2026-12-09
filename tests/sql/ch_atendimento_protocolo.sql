-- Atendimento, melhorias 1 (SQL 212): protocolo sequencial por empresa, motivo do encerramento e histórico do contato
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
\set E '''e000000a-0000-0000-0000-000000000000'''
\set EB '''e000000b-0000-0000-0000-000000000000'''
\set ADM '''a0000000-0000-0000-0000-00000000000a'''
\set FIN '''d0000000-0000-0000-0000-00000000000d'''
\set OUT '''b0000000-0000-0000-0000-00000000000b'''
reset role;
create temp table k (n text primary key, v text); grant all on k to authenticated;
create function pg_temp.conv(p text) returns atd_conversas language sql security definer as $$ select c.* from atd_conversas c where c.id = (select v::uuid from k where n = p) $$;
create function pg_temp.receber(p_de text, p_texto text, p_id text) returns uuid language sql security definer as $$ select (public.atd_receber('700000000000001', p_de, 'Contato CH', p_texto, 'texto', p_id) ->> 'conversa')::uuid $$;
grant execute on all functions in schema pg_temp to authenticated;
delete from atd_conversas where empresa_id = 'e000000a-0000-0000-0000-000000000000' and (numero in ('5581966660101', '81966660101', '5581955550202', '5581944440303') or simulada);
delete from favorecidos where id = 'c8000000-0000-0000-0000-0000000000f1';
insert into favorecidos(id, empresa_id, tipo, nome, telefone) values ('c8000000-0000-0000-0000-0000000000f1', :E, 'CLIENTES', 'CLIENTE CH', '(81) 96666-0101');
insert into wa_config(empresa_id, ativo, phone_number_id) values (:E, true, '700000000000001') on conflict (empresa_id) do update set ativo = true, phone_number_id = '700000000000001';
insert into atd_config(empresa_id) values (:E) on conflict (empresa_id) do nothing;
update atd_config set ativo = true, ia_ativa = true, papeis_atender = '{admin,financeiro}', encerrar_horas = 24, protocolo_inicial = 1 where empresa_id = :E;
insert into k select 'base', coalesce(max(protocolo), 0)::text from atd_conversas where empresa_id = :E;

-- 1) protocolo: sequencial por empresa, a simulação não gasta número, o número inicial vale quando é maior
insert into k select 'c1', pg_temp.receber('5581966660101', 'bom dia', 'wamid.ch1')::text;
select pg_temp.ok((pg_temp.conv('c1')).protocolo = (select v::bigint from k where n = 'base') + 1 and (pg_temp.conv('c1')).identificado, 'primeira conversa: próximo protocolo');
select pg_temp.ok(pg_temp.receber('5581966660101', 'tudo bem?', 'wamid.ch2') = (select v::uuid from k where n = 'c1'), 'mensagem seguinte fica na mesma conversa, mesmo protocolo');
insert into k select 'c2', pg_temp.receber('5581955550202', 'oi', 'wamid.ch3')::text;
select pg_temp.ok((pg_temp.conv('c2')).protocolo = (pg_temp.conv('c1')).protocolo + 1, 'outro número: protocolo seguinte');
select pg_temp.entrar(:ADM);
insert into k select 'sim', public.atd_simular(:E, null, 'teste', null)::text;
select pg_temp.ok((pg_temp.conv('sim')).protocolo is null, 'simulação sem protocolo');
select pg_temp.falha($$select public.atd_config_salvar('e000000a-0000-0000-0000-000000000000', '{"protocolo_inicial":0}')$$, 'número inicial fora do limite');
select public.atd_config_salvar(:E, jsonb_build_object('protocolo_inicial', (pg_temp.conv('c2')).protocolo + 1000));
reset role;
insert into k select 'c3', pg_temp.receber('5581944440303', 'olá', 'wamid.ch4')::text;
select pg_temp.ok((pg_temp.conv('c3')).protocolo = (pg_temp.conv('c2')).protocolo + 1000, 'número inicial dos parâmetros');
select pg_temp.ok(not exists (select 1 from atd_conversas where empresa_id = :E and not simulada and protocolo is null)
  and (select count(*) = count(distinct protocolo) from atd_conversas where empresa_id = :E and not simulada), 'toda conversa real tem protocolo, sem repetir');
select pg_temp.falha($$update atd_conversas set protocolo = (select protocolo from atd_conversas where id = (select v::uuid from k where n = 'c1')) where id = (select v::uuid from k where n = 'c2')$$, 'protocolo repetido na empresa');

-- 2) encerrar com motivo
select pg_temp.entrar(:FIN);
select pg_temp.falha($$select public.atd_encerrar((select v::uuid from k where n = 'c1'), 'inatividade')$$, 'inatividade não é motivo de quem atende');
select pg_temp.falha($$select public.atd_encerrar((select v::uuid from k where n = 'c1'), 'qualquer')$$, 'motivo inválido');
select pg_temp.falha($$select public.atd_encerrar((select v::uuid from k where n = 'c1'), 'outro', '  ')$$, 'outro sem descrição');
select public.atd_encerrar((select v::uuid from k where n = 'c1'), 'resolvido', 'Enviada a segunda via');
select pg_temp.ok((pg_temp.conv('c1')).situacao = 'encerrada' and (pg_temp.conv('c1')).motivo_encerramento = 'resolvido' and (pg_temp.conv('c1')).encerramento_obs = 'Enviada a segunda via'
  and (pg_temp.conv('c1')).encerrada_por = :FIN::uuid and (pg_temp.conv('c1')).encerrada_em is not null, 'encerrada como resolvida, com quem encerrou');
select pg_temp.ok(exists (select 1 from atd_mensagens where conversa_id = (select v::uuid from k where n = 'c1') and autor = 'sistema' and texto = 'Conversa encerrada: resolvido. Enviada a segunda via.'), 'registro no fio da conversa');
select public.atd_encerrar((select v::uuid from k where n = 'c1'), 'engano');
select pg_temp.ok((pg_temp.conv('c1')).motivo_encerramento = 'resolvido', 'encerrar de novo não troca o motivo');
select public.atd_encerrar((select v::uuid from k where n = 'c2'));
select pg_temp.ok((pg_temp.conv('c2')).motivo_encerramento = 'resolvido' and (pg_temp.conv('c2')).encerramento_obs is null, 'chamada antiga (só a conversa) continua valendo');
select public.atd_encerrar((select v::uuid from k where n = 'c3'), 'outro', 'Pediu para ligar depois');
select pg_temp.ok((pg_temp.conv('c3')).motivo_encerramento = 'outro', 'outro com descrição');

-- 3) conversa nova do mesmo contato: protocolo novo; parada além do prazo é encerrada por inatividade
reset role;
insert into k select 'c4', pg_temp.receber('5581966660101', 'voltei', 'wamid.ch5')::text;
select pg_temp.ok((pg_temp.conv('c4')).id <> (pg_temp.conv('c1')).id and (pg_temp.conv('c4')).protocolo = (pg_temp.conv('c3')).protocolo + 1, 'conversa nova, protocolo novo');
update atd_conversas set ultima_em = now() - interval '3 days' where id = (select v::uuid from k where n = 'c4');
insert into k select 'c5', pg_temp.receber('5581966660101', 'ainda preciso', 'wamid.ch6')::text;
select pg_temp.ok((pg_temp.conv('c4')).situacao = 'encerrada' and (pg_temp.conv('c4')).motivo_encerramento = 'inatividade' and (pg_temp.conv('c4')).encerrada_por is null
  and (pg_temp.conv('c5')).id <> (pg_temp.conv('c4')).id, 'parada além do prazo: encerrada por inatividade e nova conversa');

-- 4) histórico do contato: mesmo número e mesmo cadastro; não mistura contatos
update atd_conversas set favorecido_id = 'c8000000-0000-0000-0000-0000000000f1', identificado = true where id = (select v::uuid from k where n = 'c3');   -- outro número, mesmo cadastro
select pg_temp.entrar(:FIN);
create temp table h as select public.atd_historico((select v::uuid from k where n = 'c5')) j;
select pg_temp.ok((select (j ->> 'total')::int = 3 and (j ->> 'resolvidos')::int = 1 and jsonb_array_length(j -> 'itens') = 3 from h), 'histórico: 3 atendimentos anteriores, 1 resolvido');
select pg_temp.ok((select j -> 'itens' -> 0 ->> 'id' = (select v from k where n = 'c4') and j -> 'itens' -> 0 ->> 'motivo' = 'inatividade' and (j -> 'itens' -> 0 ->> 'mensagens')::int = 1
  and j -> 'itens' -> 2 ->> 'id' = (select v from k where n = 'c1') and (j -> 'itens' -> 2 ->> 'mensagens')::int = 2 and (j -> 'itens' -> 2 ->> 'protocolo')::bigint = (pg_temp.conv('c1')).protocolo from h), 'do mais novo para o mais antigo, com protocolo, motivo e mensagens');
select pg_temp.ok((select not (j -> 'itens') @> jsonb_build_array(jsonb_build_object('id', (select v from k where n = 'c2'))) from h), 'não traz conversa de outro contato');
select pg_temp.ok((public.atd_historico((select v::uuid from k where n = 'c2')) ->> 'total')::int = 0, 'contato sem atendimento anterior');
select pg_temp.entrar(:ADM);
select pg_temp.ok((public.atd_historico((select v::uuid from k where n = 'sim')) ->> 'total')::int = 0, 'simulação não tem histórico');

-- 5) uso do período conta os motivos
select pg_temp.ok((select (u -> 'motivos' ->> 'resolvido')::int >= 2 and (u -> 'motivos' ->> 'inatividade')::int >= 1 and (u -> 'motivos' ->> 'outro')::int >= 1 and (u ->> 'encerradas')::int >= 4
  from (select public.atd_uso(:E, current_date - 1, current_date + 1) u) t), 'uso: encerramentos por motivo');

-- 6) quem não atende e outra empresa: nada
select pg_temp.entrar('f0000000-0000-0000-0000-00000000000f');
select pg_temp.falha($$select public.atd_historico((select v::uuid from k where n = 'c5'))$$, 'perfil que não atende: histórico');
select pg_temp.falha($$select public.atd_encerrar((select v::uuid from k where n = 'c5'), 'resolvido')$$, 'perfil que não atende: encerrar');
select pg_temp.entrar(:OUT);
select pg_temp.falha($$select public.atd_historico((select v::uuid from k where n = 'c5'))$$, 'outra empresa: histórico');
select pg_temp.falha($$select public.atd_encerrar((select v::uuid from k where n = 'c5'), 'resolvido')$$, 'outra empresa: encerrar');
select pg_temp.falha($$select public.atd_uso('e000000a-0000-0000-0000-000000000000', current_date - 1, current_date)$$, 'outra empresa: uso');
reset role;
select pg_temp.ok((pg_temp.conv('c5')).situacao <> 'encerrada', 'a conversa segue aberta');
-- protocolo é por empresa: a outra empresa começa do próprio número
insert into atd_conversas(empresa_id, numero) values (:EB, '5581933330404');
select pg_temp.ok((select protocolo = 1 from atd_conversas where empresa_id = :EB and numero = '5581933330404'), 'outra empresa: numeração própria');
delete from atd_conversas where empresa_id = :EB and numero = '5581933330404';

update atd_config set ativo = false, protocolo_inicial = 1 where empresa_id = :E;
\o
select 'ch ok';
