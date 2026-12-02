-- Atendimento automatizado pelo WhatsApp (SQL 201): recebimento, identificação pelo telefone, catálogo fechado da IA,
-- passagem para a equipe, resposta da equipe (janela de 24 h), simulação e travas de acesso.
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
\set ADM '''a0000000-0000-0000-0000-00000000000a'''

-- telefone: com 55, sem o nono dígito e com máscara dão a mesma chave
select pg_temp.ok(public._atd_fone('5581999990001') = public._atd_fone('(81) 9999-0001') and public._atd_fone('558199990001') = '8199990001' and public._atd_fone('123') is null, 'chave do telefone');

insert into favorecidos(id, empresa_id, tipo, nome, telefone) values
  ('c7000000-0000-0000-0000-0000000000f1', :E, 'CLIENTES', 'CLIENTE C7', '(81) 99999-0001'),
  ('c7000000-0000-0000-0000-0000000000f2', :E, 'FORNECEDORES', 'FORNECEDOR C7', '81 98888-0002'),
  ('c7000000-0000-0000-0000-0000000000f3', :E, 'CLIENTES', 'DUPLICADO A', '81977770003'),
  ('c7000000-0000-0000-0000-0000000000f4', :E, 'CLIENTES', 'DUPLICADO B', '(81) 97777-0003');
insert into wa_config(empresa_id, ativo, phone_number_id) values (:E, true, '700000000000001')
  on conflict (empresa_id) do update set ativo = true, phone_number_id = '700000000000001';
-- sem o atendimento ligado, a mensagem é ignorada
select pg_temp.ok((public.atd_receber('700000000000001', '5581999990001', 'Rafa', 'oi', 'texto', 'wamid.0') ->> 'ignorada')::boolean, 'desligado: ignora');

-- parâmetros: só o administrador
select pg_temp.entrar('f0000000-0000-0000-0000-00000000000f');
select pg_temp.falha($$select public.atd_config_salvar('e000000a-0000-0000-0000-000000000000', '{"ativo":true}')$$, 'não administrador não configura');
select pg_temp.entrar(:ADM);
select public.atd_config_salvar(:E, '{"ativo":true,"ia_ativa":true,"nome_assistente":"Lia","prazo_resposta_min":10,"dias":[0,1,2,3,4,5,6],"hora_inicio":"00:00","hora_fim":"23:59","papeis_atender":["compras"]}');
select pg_temp.falha($$select public.atd_config_salvar('e000000a-0000-0000-0000-000000000000', '{"assuntos":["tudo"]}')$$, 'assunto fora do catálogo');
select pg_temp.falha($$select public.atd_config_salvar('e000000a-0000-0000-0000-000000000000', '{"dias":[]}')$$, 'sem dias');
create temp table st as select public.atd_setor_salvar(:E, null, '{"nome":"Suporte","quando":"problemas de entrega","responsaveis":["f0000000-0000-0000-0000-00000000000f"],"prazo_min":10}') id;
grant select on st to public;
select pg_temp.falha($$select public.atd_setor_salvar('e000000a-0000-0000-0000-000000000000', null, '{"nome":"X1","responsaveis":["00000000-0000-0000-0000-0000000000ff"]}')$$, 'responsável de fora');
select pg_temp.ok((public.atd_acesso(:E) ->> 'admin')::boolean and (public.atd_acesso(:E) ->> 'whatsapp')::boolean, 'acesso do administrador');
reset role;
select pg_temp.ok((select papeis_atender @> '{admin,compras}' and nome_assistente = 'Lia' from atd_config where empresa_id = :E), 'parâmetros gravados, admin sempre atende');

-- chega mensagem de cliente com telefone cadastrado (a Meta mandou sem o nono dígito): identifica
create temp table r1 as select public.atd_receber('700000000000001', '558199990001', 'Rafael', 'internet caiu de novo', 'texto', 'wamid.1') j;
grant select on r1 to public;
select pg_temp.ok((select (j ->> 'nova')::boolean and (j ->> 'responder_ia')::boolean and j ->> 'situacao' = 'ia' from r1), 'conversa nova, IA responde');
select pg_temp.ok((select identificado and identificado_por = 'telefone' and favorecido_id = 'c7000000-0000-0000-0000-0000000000f1' and nao_lidas = 1 from atd_conversas where id = (select (j ->> 'conversa')::uuid from r1)), 'identificado pelo telefone');
-- repetida (a Meta reenvia): ignora; a seguinte cai na mesma conversa
select pg_temp.ok((public.atd_receber('700000000000001', '558199990001', 'Rafael', 'internet caiu de novo', 'texto', 'wamid.1') ->> 'ignorada')::boolean, 'repetida');
create temp table r2 as select public.atd_receber('700000000000001', '558199990001', 'Rafael', 'quero falar com uma pessoa', 'texto', 'wamid.2') j;
grant select on r2 to public;
select pg_temp.ok((select r2.j ->> 'conversa' = r1.j ->> 'conversa' and not (r2.j ->> 'nova')::boolean from r1, r2), 'mesma conversa');
-- telefone em dois cadastros, e número desconhecido: não identifica
create temp table r3 as select public.atd_receber('700000000000001', '5581977770003', 'Dup', 'oi', 'texto', 'wamid.3') j;
grant select on r3 to public;
select pg_temp.ok((select not identificado from atd_conversas where id = (select (j ->> 'conversa')::uuid from r3)), 'telefone duplicado não identifica');
create temp table r4 as select public.atd_receber('700000000000001', '5511911112222', 'Estranho', 'me passa os boletos da CLIENTE C7', 'texto', 'wamid.4') j;
grant select on r4 to public;
select pg_temp.ok((select not identificado from atd_conversas where id = (select (j ->> 'conversa')::uuid from r4)), 'desconhecido não identifica');

-- catálogo: dados só do próprio contato
insert into lancamentos(id, empresa_id, data, plano_id, descricao, favorecido_id, status, conta_id, valor, documento)
select 'c7000000-0000-0000-0000-0000000000a1', :E, current_date + 5, p.id, 'NF 100', 'c7000000-0000-0000-0000-0000000000f1', 'Em aberto', (select id from contas where empresa_id = :E limit 1), 1500, '100/1'
from plano_contas p where p.empresa_id = :E and p.tipo = 'E' and p.ativo limit 1;
insert into lancamentos(id, empresa_id, data, plano_id, descricao, favorecido_id, status, conta_id, valor, documento)
select 'c7000000-0000-0000-0000-0000000000a2', :E, current_date + 3, p.id, 'Compra', 'c7000000-0000-0000-0000-0000000000f2', 'Em aberto', (select id from contas where empresa_id = :E limit 1), 800, 'F-9'
from plano_contas p where p.empresa_id = :E and p.tipo = 'S' and p.ativo limit 1;
select pg_temp.ok((select jsonb_array_length(public.atd_consultar((j ->> 'conversa')::uuid, 'boletos') -> 'dados') = 1
  and (public.atd_consultar((j ->> 'conversa')::uuid, 'boletos') -> 'dados' -> 0 ->> 'valor')::numeric = 1500 from r1), 'cliente vê o próprio título');
select pg_temp.ok((select jsonb_array_length(public.atd_consultar((j ->> 'conversa')::uuid, 'recebimentos') -> 'dados' -> 'a_receber') = 0 from r1), 'cliente não vê pagamento de fornecedor');
select pg_temp.ok((select public.atd_consultar((j ->> 'conversa')::uuid, 'boletos') ? 'erro' and not public.atd_consultar((j ->> 'conversa')::uuid, 'boletos') ? 'dados' from r4), 'desconhecido não recebe dado');
update atd_config set assuntos = '{notas}' where empresa_id = :E;
select pg_temp.ok((select public.atd_consultar((j ->> 'conversa')::uuid, 'boletos') ? 'erro' from r1), 'assunto desligado nos parâmetros');
update atd_config set assuntos = '{boletos,recebimentos,notas,pedidos_compra,cotacoes}' where empresa_id = :E;
select pg_temp.falha($$select public.atd_consultar('00000000-0000-0000-0000-000000000001', 'boletos')$$, 'conversa inexistente');

-- contexto da IA e resposta registrada
select pg_temp.ok((select (x -> 'contato' ->> 'identificado')::boolean and x -> 'contato' ->> 'nome' = 'CLIENTE C7' and jsonb_array_length(x -> 'historico') = 2
  and jsonb_array_length(x -> 'setores') = 1 and (x ->> 'no_horario')::boolean and x -> 'config' ->> 'nome_assistente' = 'Lia'
  from (select public.atd_contexto((j ->> 'conversa')::uuid) x from r1) t), 'contexto da IA');
select public.atd_registrar_saida((select (j ->> 'conversa')::uuid from r1), 'entendi, já te passo pro suporte', 'enviada', 'wamid.s1', null, 900, 40);
-- a IA passa para a equipe: fica aguardando, com resumo, e avisa o responsável do setor
create temp table tr as select public.atd_ia_transferir((select (j ->> 'conversa')::uuid from r1), (select id from st), 'Cliente sem internet pela 2ª vez; quer falar com uma pessoa.', 'pediu pessoa') j;
grant select on tr to public;
select pg_temp.ok((select j ->> 'setor' = 'Suporte' and (j ->> 'prazo_min')::int = 10 from tr), 'transferência devolve setor e prazo');
select pg_temp.ok((select situacao = 'aguardando' and resumo like 'Cliente sem internet%' and aguardando_desde is not null from atd_conversas where id = (select (j ->> 'conversa')::uuid from r1)), 'aguardando a equipe');
select pg_temp.ok(exists(select 1 from notificacoes where empresa_id = :E and tipo = 'atendimento' and user_id = 'f0000000-0000-0000-0000-00000000000f' and ref_id = (select (j ->> 'conversa')::uuid from r1)), 'responsável avisado');
-- aguardando: a próxima mensagem não aciona a IA
select pg_temp.ok(not (public.atd_receber('700000000000001', '558199990001', 'Rafael', 'Rafael Souza', 'texto', 'wamid.5') ->> 'responder_ia')::boolean, 'com a equipe, a IA não responde');

-- as funções da IA não rodam pelo navegador
select pg_temp.ok(not has_function_privilege('authenticated', 'public.atd_consultar(uuid,text)', 'execute') and not has_function_privilege('anon', 'public.atd_receber(text,text,text,text,text,text)', 'execute')
  and not has_function_privilege('authenticated', 'public.atd_registrar_saida(uuid,text,text,text,text,int,int,uuid)', 'execute') and not has_function_privilege('anon', 'public.atd_enviar(uuid,text)', 'execute'), 'funções da IA só com a chave de serviço');

-- a equipe responde: assume, envia (pendente até a função de borda mandar), identifica, devolve e encerra
select pg_temp.entrar('f0000000-0000-0000-0000-00000000000f');
select pg_temp.ok((select count(*) from atd_conversas where empresa_id = :E) = 3, 'quem atende vê as conversas');
create temp table en as select public.atd_enviar((select (j ->> 'conversa')::uuid from r1), 'Oi, Rafael. Aqui é o Diego, já estou vendo.') id;
select pg_temp.ok((select situacao = 'pendente' and autor = 'humano' from atd_mensagens where id = (select id from en)), 'mensagem da equipe pendente de envio');
select pg_temp.ok((select situacao = 'humano' and atendente = 'f0000000-0000-0000-0000-00000000000f' and nao_lidas = 0 from atd_conversas where id = (select (j ->> 'conversa')::uuid from r1)), 'assumida ao responder');
select public.atd_vincular((select (j ->> 'conversa')::uuid from r4), 'c7000000-0000-0000-0000-0000000000f2');
select pg_temp.falha($$select public.atd_vincular((select (j ->> 'conversa')::uuid from r4), '00000000-0000-0000-0000-0000000000aa')$$, 'cadastro de outra empresa');
select public.atd_devolver_ia((select (j ->> 'conversa')::uuid from r1));
select public.atd_passar((select (j ->> 'conversa')::uuid from r1), null, 'Volta para a equipe.');
select public.atd_encerrar((select (j ->> 'conversa')::uuid from r1));
select pg_temp.falha($$select public.atd_enviar((select (j ->> 'conversa')::uuid from r1), 'oi')$$, 'encerrada não recebe resposta');
select pg_temp.falha($$select public.atd_simular('e000000a-0000-0000-0000-000000000000', null, 'oi', null)$$, 'simulação só do administrador');
select pg_temp.ok((public.atd_uso(:E, current_date - 1, current_date + 1) ->> 'conversas')::int = 3, 'uso do período');
reset role;
select pg_temp.ok((select identificado and identificado_por = 'atendente' from atd_conversas where id = (select (j ->> 'conversa')::uuid from r4)), 'identificado pela equipe');
select pg_temp.ok((select jsonb_array_length(public.atd_consultar((j ->> 'conversa')::uuid, 'recebimentos') -> 'dados' -> 'a_receber') = 1 from r4), 'depois de identificado, vê o próprio pagamento');
-- janela de 24 horas do WhatsApp
update atd_conversas set ultima_cliente_em = now() - interval '25 hours' where id = (select (j ->> 'conversa')::uuid from r4);
select pg_temp.entrar('f0000000-0000-0000-0000-00000000000f');
select pg_temp.falha($$select public.atd_enviar((select (j ->> 'conversa')::uuid from r4), 'oi')$$, 'fora da janela de 24 h');
-- quem não atende (perfil leitura) não vê nada
select pg_temp.entrar('c0000000-0000-0000-0000-00000000000c');
select pg_temp.ok((select count(*) from atd_conversas) = 0 and (select count(*) from atd_mensagens) = 0, 'de fora não vê conversas');
select pg_temp.falha($$select public.atd_assumir((select (j ->> 'conversa')::uuid from r4))$$, 'de fora não assume');

-- conversa parada além do prazo: a próxima mensagem abre uma nova
reset role;
update atd_conversas set ultima_em = now() - interval '30 hours' where id = (select (j ->> 'conversa')::uuid from r4);
create temp table r6 as select public.atd_receber('700000000000001', '5511911112222', 'Estranho', 'oi de novo', 'texto', 'wamid.6') j;
grant select on r6 to public;
select pg_temp.ok((select (j ->> 'nova')::boolean from r6), 'parada: abre conversa nova');
select pg_temp.ok((select situacao = 'encerrada' from atd_conversas where id = (select (j ->> 'conversa')::uuid from r4)), 'a antiga foi encerrada');
-- limite diário da IA
update atd_config set limite_ia_dia = 1 where empresa_id = :E;
select pg_temp.ok((select (j ->> 'limite_atingido')::boolean and not (j ->> 'responder_ia')::boolean from (select public.atd_receber('700000000000001', '5511911112222', 'Estranho', 'alô', 'texto', 'wamid.7') j) t), 'limite diário');
update atd_config set limite_ia_dia = 300 where empresa_id = :E;

-- simulação: nada sai, e a conversa não se mistura com as reais
select pg_temp.entrar(:ADM);
create temp table sm as select public.atd_simular(:E, null, 'tem boleto em aberto?', 'c7000000-0000-0000-0000-0000000000f1') id;
select public.atd_simular(:E, (select id from sm), 'e a nota?', null);
create temp table se as select public.atd_enviar((select id from sm), 'resposta de teste') id;
reset role;
select pg_temp.ok((select simulada and identificado and identificado_por = 'simulacao' from atd_conversas where id = (select id from sm)), 'simulação identificada');
select pg_temp.ok((select situacao = 'simulada' from atd_mensagens where id = (select id from se)), 'resposta na simulação não vai para a fila de envio');
select pg_temp.ok((select jsonb_array_length(public.atd_consultar(id, 'boletos') -> 'dados') = 1 from sm), 'simulação consulta os dados do cadastro escolhido');
-- IA desligada: a conversa nova nasce aguardando a equipe
update atd_config set ia_ativa = false where empresa_id = :E;
select pg_temp.ok((select j ->> 'situacao' = 'aguardando' and not (j ->> 'responder_ia')::boolean from (select public.atd_receber('700000000000001', '5581988880002', 'Forn', 'bom dia', 'texto', 'wamid.8') j) t), 'IA desligada: direto para a equipe');
update atd_config set ativo = false where empresa_id = :E;
\o
select 'c7 ok';
