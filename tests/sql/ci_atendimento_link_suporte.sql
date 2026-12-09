-- Atendimento, melhorias 2 (SQL 213): chat pelo link fixo da empresa (página pública) e suporte dentro da plataforma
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
\set E '''e000000a-0000-0000-0000-000000000000'''
\set EB '''e000000b-0000-0000-0000-000000000000'''
\set ADM '''a0000000-0000-0000-0000-00000000000a'''
\set FIN '''d0000000-0000-0000-0000-00000000000d'''
\set OUT '''b0000000-0000-0000-0000-00000000000b'''
reset role;
create temp table k (n text primary key, v text); grant all on k to authenticated, anon;
create function pg_temp.conv(p text) returns atd_conversas language sql security definer as $$ select c.* from atd_conversas c where c.id = (select v::uuid from k where n = p) $$;
create function pg_temp.da_sessao(p text) returns atd_conversas language sql security definer as $$ select c.* from atd_conversas c where c.web_sessao = encode(sha256(convert_to((select v from k where n = p), 'UTF8')), 'hex') $$;
create function pg_temp.cfg() returns atd_config language sql security definer as $$ select g.* from atd_config g where g.empresa_id = 'e000000a-0000-0000-0000-000000000000' $$;
create function pg_temp.visitante() returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', '', false); perform set_config('request.jwt.claims', '{"role":"anon"}', false); set role anon; end $$;
grant execute on all functions in schema pg_temp to authenticated, anon;
delete from atd_conversas where empresa_id = :E and canal in ('web', 'suporte');
delete from plataforma_parametros where chave = 'suporte_empresa';
insert into atd_config(empresa_id) values (:E) on conflict (empresa_id) do nothing;
update atd_config set ativo = true, ia_ativa = true, papeis_atender = '{admin,financeiro}', encerrar_horas = 24, web_ativo = false, web_link = null, web_privacidade = null, web_exigir_contato = true,
  web_limite_hora = 30, web_limite_msgs_min = 10, web_guardar_dias = null, limite_ia_dia = 300 where empresa_id = :E;

-- 1) link: só o administrador gera; não liga sem link; parâmetros dentro dos limites
select pg_temp.entrar(:FIN);
select pg_temp.falha($$select public.atd_web_link_gerar('e000000a-0000-0000-0000-000000000000')$$, 'financeiro não gera o link');
select pg_temp.entrar(:ADM);
select pg_temp.falha($$select public.atd_config_salvar('e000000a-0000-0000-0000-000000000000', '{"web_ativo":true}')$$, 'ligar o chat sem link');
insert into k select 'link', public.atd_web_link_gerar(:E);
select pg_temp.ok((select v ~ '^[0-9a-f]{32}$' from k where n = 'link') and (pg_temp.cfg()).web_link = (select v from k where n = 'link'), 'link gerado');
select pg_temp.falha($$select public.atd_config_salvar('e000000a-0000-0000-0000-000000000000', '{"web_limite_hora":0}')$$, 'limite por hora fora da faixa');
select pg_temp.falha($$select public.atd_config_salvar('e000000a-0000-0000-0000-000000000000', '{"web_guardar_dias":5}')$$, 'prazo de guarda fora da faixa');
select public.atd_config_salvar(:E, '{"web_ativo":true,"web_titulo":"Fale com a gente","web_boas_vindas":"Olá! Como podemos ajudar?","web_privacidade":"Usamos o seu nome e contato só para este atendimento.","web_exigir_contato":true,"web_limite_hora":3,"web_limite_msgs_min":3,"web_guardar_dias":"90"}');
select pg_temp.ok((pg_temp.cfg()).web_ativo and (pg_temp.cfg()).web_titulo = 'Fale com a gente' and (pg_temp.cfg()).web_limite_hora = 3 and (pg_temp.cfg()).web_guardar_dias = 90, 'parâmetros do chat salvos');

-- 2) página pública (sem login): abre só com o link certo e ligado; não expõe nada além do necessário
select pg_temp.visitante();
select pg_temp.ok(public.atd_web_abrir('x') ->> 'erro' = 'indisponivel' and public.atd_web_abrir(repeat('0', 32)) ->> 'erro' = 'indisponivel', 'link errado: indisponível');
create temp table ab as select public.atd_web_abrir((select v from k where n = 'link')) j;
select pg_temp.ok((select j ->> 'titulo' = 'Fale com a gente' and j ->> 'assistente' is not null and (j ->> 'exigir_contato')::boolean and j ? 'no_horario'
  and not (j ? 'empresa_id') and not (j ? 'web_link') and not (j ? 'instrucoes') from ab), 'abrir: só o que o visitante precisa');
select pg_temp.ok((select count(*) from atd_conversas) = 0 and (select count(*) from atd_config) = 0 and (select count(*) from atd_mensagens) = 0, 'visitante não lê as tabelas');
select pg_temp.falha($$select public.atd_web_conversa(repeat('a', 64))$$, 'visitante não chama a função da borda');
select pg_temp.falha($$select public.atd_historico(gen_random_uuid())$$, 'visitante não chama função de quem atende');
select pg_temp.falha($$select public.atd_web_iniciar((select v from k where n = 'link'), 'A', '81999990000', 'oi', true)$$, 'nome curto');
select pg_temp.falha($$select public.atd_web_iniciar((select v from k where n = 'link'), 'Maria', 'sem contato', 'oi', true)$$, 'contato obrigatório');
select pg_temp.falha($$select public.atd_web_iniciar((select v from k where n = 'link'), 'Maria', 'maria@exemplo.com', 'oi', false)$$, 'sem aceitar o aviso de privacidade');
select pg_temp.falha($$select public.atd_web_iniciar((select v from k where n = 'link'), 'Maria', 'maria@exemplo.com', '   ', true)$$, 'mensagem vazia');
select pg_temp.falha($$select public.atd_web_iniciar(repeat('0', 32), 'Maria', 'maria@exemplo.com', 'oi', true)$$, 'link errado');
create temp table i1 as select public.atd_web_iniciar((select v from k where n = 'link'), E'  Maria\nSilva ', 'maria@exemplo.com', 'Quero a segunda via do boleto', true) j;
insert into k select 's1', j ->> 'sessao' from i1;
select pg_temp.ok((select (j ->> 'sessao') ~ '^[0-9a-f]{64}$' and (j ->> 'protocolo')::bigint > 0 and (j ->> 'responder_ia')::boolean and not (j ? 'conversa') from i1), 'iniciar: sessão, protocolo e vez da IA');
reset role;
select pg_temp.ok((pg_temp.da_sessao('s1')).canal = 'web' and (pg_temp.da_sessao('s1')).numero = 'web' and (pg_temp.da_sessao('s1')).nome_perfil = 'Maria Silva' and not (pg_temp.da_sessao('s1')).identificado
  and (pg_temp.da_sessao('s1')).favorecido_id is null and (pg_temp.da_sessao('s1')).situacao = 'ia' and (pg_temp.da_sessao('s1')).web_aceite_em is not null
  and (pg_temp.da_sessao('s1')).web_sessao <> (select v from k where n = 's1') and (pg_temp.da_sessao('s1')).protocolo is not null, 'conversa do link: não identificada, sessão guardada só em resumo');
insert into k select 'c1', (pg_temp.da_sessao('s1')).id::text;
-- a IA não informa dado nenhum a visitante não identificado
select pg_temp.ok(public.atd_consultar((select v::uuid from k where n = 'c1'), 'boletos') ? 'erro', 'IA não consulta dado de visitante não identificado');
select pg_temp.ok(public.atd_contexto((select v::uuid from k where n = 'c1')) -> 'conversa' ->> 'canal' = 'web' and not (public.atd_contexto((select v::uuid from k where n = 'c1')) -> 'contato' ->> 'identificado')::boolean, 'contexto da IA traz o canal');
select pg_temp.ok((public.atd_web_conversa((select v from k where n = 's1')) ->> 'conversa') = (select v from k where n = 'c1') and public.atd_web_conversa(repeat('a', 64)) is null, 'borda: sessão → conversa');
select public.atd_registrar_saida((select v::uuid from k where n = 'c1'), 'Oi, Maria! Vou passar para a equipe confirmar o seu cadastro.', 'enviada', null, null, 10, 5);
select pg_temp.ok(not (public.atd_web_conversa((select v from k where n = 's1')) ->> 'responder_ia')::boolean, 'já respondida: chamar de novo não pede outra resposta da IA');
select public.atd_ia_transferir((select v::uuid from k where n = 'c1'), null, 'Maria Silva pede a segunda via de um boleto. Não identificada.', 'contato não identificado');

-- 3) visitante lê e escreve com a sessão; sessão errada não abre nada; limite de mensagens por minuto
select pg_temp.visitante();
create temp table l1 as select public.atd_web_ler((select v from k where n = 's1')) j;
select pg_temp.ok((select jsonb_array_length(j -> 'mensagens') = 2 and j -> 'mensagens' -> 0 ->> 'autor' = 'contato' and j -> 'mensagens' -> 1 ->> 'autor' = 'ia' and j ->> 'situacao' = 'aguardando'
  and not (j ? 'resumo') and not (j::text like '%Passada para a equipe%') and not (j::text like '%não identificada%') from l1), 'ler: só as mensagens trocadas, sem nota interna nem resumo');
select pg_temp.falha($$select public.atd_web_ler(repeat('b', 64))$$, 'sessão errada: ler');
select pg_temp.falha($$select public.atd_web_enviar(repeat('b', 64), 'oi')$$, 'sessão errada: enviar');
select pg_temp.falha($$select public.atd_web_enviar('curta', 'oi')$$, 'sessão malformada');
select pg_temp.ok(not (public.atd_web_enviar((select v from k where n = 's1'), 'É o boleto de dezembro') ->> 'responder_ia')::boolean, 'aguardando a equipe: a IA não responde');
select public.atd_web_enviar((select v from k where n = 's1'), 'Obrigada');
select pg_temp.falha($$select public.atd_web_enviar((select v from k where n = 's1'), 'terceira no mesmo minuto')$$, 'limite de mensagens por minuto');
select pg_temp.ok(jsonb_array_length(public.atd_web_ler((select v from k where n = 's1'), now() + interval '1 minute') -> 'mensagens') = 0, 'ler só as novas');

-- 4) equipe responde: sem janela de 24 horas, mensagem disponível na hora; histórico não mistura visitantes
select pg_temp.entrar(:FIN);
reset role; update atd_conversas set ultima_cliente_em = now() - interval '3 days' where id = (select v::uuid from k where n = 'c1'); select pg_temp.entrar(:FIN);
insert into k select 'm1', public.atd_enviar((select v::uuid from k where n = 'c1'), 'Olá, Maria. Qual o CNPJ da empresa?')::text;
reset role;
select pg_temp.ok((select situacao = 'enviada' from atd_mensagens where id = (select v::uuid from k where n = 'm1')) and (pg_temp.conv('c1')).situacao = 'humano', 'resposta da equipe no link: enviada na hora, fora da regra de 24 horas');
select pg_temp.visitante();
select pg_temp.ok((select j -> 'mensagens' -> -1 ->> 'autor' = 'equipe' and j -> 'mensagens' -> -1 ->> 'texto' like 'Olá, Maria%' from (select public.atd_web_ler((select v from k where n = 's1')) j) t), 'visitante recebe a resposta da equipe');
insert into k select 's2', public.atd_web_iniciar((select v from k where n = 'link'), 'João Outro', '(81) 98888-7777', 'Bom dia', true) ->> 'sessao';
select pg_temp.ok(jsonb_array_length(public.atd_web_ler((select v from k where n = 's2')) -> 'mensagens') = 1, 'cada sessão vê só a própria conversa');
insert into k select 's3', public.atd_web_iniciar((select v from k where n = 'link'), 'Maria Silva', 'MARIA@exemplo.com', 'Voltei', true) ->> 'sessao';
select pg_temp.falha($$select public.atd_web_iniciar((select v from k where n = 'link'), 'Quarto', 'q@exemplo.com', 'oi', true)$$, 'limite de atendimentos novos por hora');
select pg_temp.entrar(:FIN);
select pg_temp.ok((public.atd_historico((pg_temp.da_sessao('s3')).id) ->> 'total')::int = 1 and public.atd_historico((pg_temp.da_sessao('s3')).id) -> 'itens' -> 0 ->> 'canal' = 'web'
  and (public.atd_historico((pg_temp.da_sessao('s2')).id) ->> 'total')::int = 0, 'histórico do link: pelo mesmo contato informado, sem misturar visitantes');
-- encerrada: o visitante é avisado e não escreve mais; chat desligado: a página fecha
select public.atd_encerrar((select v::uuid from k where n = 'c1'), 'resolvido', 'Segunda via enviada por e-mail');
select pg_temp.visitante();
select pg_temp.ok((public.atd_web_ler((select v from k where n = 's1')) ->> 'encerrada')::boolean and (public.atd_web_enviar((select v from k where n = 's1'), 'ainda aí?') ->> 'encerrada')::boolean, 'encerrada: avisa e não grava');
select pg_temp.entrar(:ADM);
select public.atd_config_salvar(:E, '{"web_ativo":false}');
select pg_temp.visitante();
select pg_temp.ok(public.atd_web_abrir((select v from k where n = 'link')) ->> 'erro' = 'indisponivel', 'chat desligado: página indisponível');
select pg_temp.falha($$select public.atd_web_iniciar((select v from k where n = 'link'), 'Maria', 'maria@exemplo.com', 'oi', true)$$, 'chat desligado: não inicia');
-- link novo invalida o antigo
select pg_temp.entrar(:ADM);
select public.atd_config_salvar(:E, '{"web_ativo":true}');
insert into k select 'link2', public.atd_web_link_gerar(:E);
select pg_temp.visitante();
select pg_temp.ok(public.atd_web_abrir((select v from k where n = 'link')) ->> 'erro' = 'indisponivel' and public.atd_web_abrir((select v from k where n = 'link2')) ->> 'titulo' is not null, 'link novo invalida o anterior');
-- prazo de guarda: só o chat pelo link, só encerrado, só além do prazo
reset role;
update atd_conversas set encerrada_em = now() - interval '120 days' where id = (select v::uuid from k where n = 'c1');
select pg_temp.ok(public._atd_web_limpar() = 1 and pg_temp.conv('c1') is null and (pg_temp.da_sessao('s2')).id is not null, 'limpeza pelo prazo de guarda');

-- 5) suporte da plataforma: quem define, quem usa, o que chega à equipe
delete from plataforma_admins where user_id in (:ADM, :FIN);
select pg_temp.entrar(:OUT);
select pg_temp.ok(not (public.sup_situacao(:EB) ->> 'disponivel')::boolean and not (public.sup_situacao(:EB) ->> 'admin_plataforma')::boolean, 'suporte ainda não definido');
select pg_temp.falha($$select public.sup_enviar('e000000b-0000-0000-0000-000000000000', 'preciso de ajuda')$$, 'suporte indisponível');
select pg_temp.entrar(:ADM);
select pg_temp.falha($$select public.sup_definir('e000000a-0000-0000-0000-000000000000', true)$$, 'administrador da empresa que não é da plataforma não define');
reset role; insert into plataforma_admins(user_id) values (:ADM), (:OUT) on conflict do nothing;
select pg_temp.entrar(:OUT);
select pg_temp.falha($$select public.sup_definir('e000000a-0000-0000-0000-000000000000', true)$$, 'administrador da plataforma que não administra a empresa não define');
select pg_temp.entrar(:ADM);
select public.sup_definir(:E, true);
select pg_temp.ok((public.sup_situacao(:E) ->> 'recebe_aqui')::boolean and (public.sup_situacao(:E) ->> 'disponivel')::boolean, 'suporte definido nesta empresa');
reset role; delete from plataforma_admins where user_id = :OUT;
select pg_temp.entrar(:OUT);
select pg_temp.ok((public.sup_situacao(:EB) ->> 'disponivel')::boolean and public.sup_situacao(:EB) ->> 'recebe_aqui' is null, 'usuário de outra empresa vê o suporte disponível');
select pg_temp.falha($$select public.sup_enviar('e000000a-0000-0000-0000-000000000000', 'oi')$$, 'não pede suporte em nome de empresa de que não participa');
create temp table s1 as select public.sup_enviar(:EB, 'Não consigo importar o extrato') j;
select pg_temp.ok((select (j ->> 'nova')::boolean and (j ->> 'responder_ia')::boolean and (j ->> 'protocolo')::bigint > 0 from s1), 'suporte: atendimento aberto');
select pg_temp.ok((select (public.sup_enviar(:EB, 'O erro aparece ao gravar') ->> 'conversa') = j ->> 'conversa' from s1), 'segunda mensagem continua no mesmo atendimento');
select pg_temp.ok(public.sup_pode((select (j ->> 'conversa')::uuid from s1)), 'dono do atendimento');
select pg_temp.ok((select jsonb_array_length(public.sup_ler() -> 'mensagens') = 2 and public.sup_ler() ->> 'conversa' = j ->> 'conversa' from s1), 'usuário lê o próprio atendimento');
select pg_temp.ok((select count(*) from atd_mensagens where empresa_id = 'e000000a-0000-0000-0000-000000000000') = 0 and (select count(*) from atd_conversas where empresa_id = 'e000000a-0000-0000-0000-000000000000') = 0, 'quem pede suporte não lê as conversas da empresa de suporte');
select pg_temp.falha($$select public.atd_historico((select (j ->> 'conversa')::uuid from s1))$$, 'quem pede suporte não usa as funções de quem atende');
reset role;
insert into k select 'cs', j ->> 'conversa' from s1;
select pg_temp.ok((pg_temp.conv('cs')).empresa_id = :E::uuid and (pg_temp.conv('cs')).canal = 'suporte' and (pg_temp.conv('cs')).origem_user = :OUT::uuid and (pg_temp.conv('cs')).origem_empresa = :EB::uuid
  and (pg_temp.conv('cs')).origem_rotulo like '% · admin · %' and not (pg_temp.conv('cs')).identificado, 'chega à empresa de suporte com quem pediu, o perfil e a empresa');
-- outro usuário não vê nem responde por ele
select pg_temp.entrar(:FIN);
select pg_temp.ok(not public.sup_pode((select v::uuid from k where n = 'cs')) and public.sup_ler() ->> 'conversa' is null, 'outro usuário: não é dono nem lê');
-- a equipe de suporte responde: quem pediu recebe o aviso na própria empresa
select public.atd_enviar((select v::uuid from k where n = 'cs'), 'Olá! O relatório precisa trazer o banco. Exporte um por banco.');
reset role;
select pg_temp.ok(exists (select 1 from notificacoes where user_id = :OUT and empresa_id = :EB and tipo = 'suporte' and link = '#/suporte' and ref_id = (select v::uuid from k where n = 'cs')), 'aviso da resposta do suporte');
select pg_temp.entrar(:OUT);
select pg_temp.ok(public.sup_ler() -> 'mensagens' -> -1 ->> 'autor' = 'equipe', 'usuário recebe a resposta');
-- encerrado: o próximo pedido abre outro atendimento; o histórico do suporte junta os do mesmo usuário
select pg_temp.entrar(:FIN);
select public.atd_encerrar((select v::uuid from k where n = 'cs'), 'resolvido');
select pg_temp.entrar(:OUT);
select pg_temp.ok((public.sup_ler() ->> 'encerrada')::boolean and not public.sup_pode((select v::uuid from k where n = 'cs')), 'encerrado: fica para leitura');
insert into k select 'cs2', public.sup_enviar(:EB, 'Outra dúvida') ->> 'conversa';
select pg_temp.ok((select v from k where n = 'cs2') <> (select v from k where n = 'cs') and public.sup_ler() ->> 'conversa' = (select v from k where n = 'cs2'), 'novo atendimento de suporte');
select pg_temp.entrar(:FIN);
select pg_temp.ok((public.atd_historico((select v::uuid from k where n = 'cs2')) ->> 'total')::int = 1, 'histórico do suporte: mesmo usuário');
-- desligar o suporte
select pg_temp.entrar(:ADM);
select public.sup_definir(:E, false);
select pg_temp.entrar(:OUT);
select pg_temp.ok(not (public.sup_situacao(:EB) ->> 'disponivel')::boolean, 'suporte desligado');

-- 6) o WhatsApp segue igual: uma conversa aberta por número, e a regra de 24 horas vale
reset role;
select pg_temp.falha($$insert into atd_conversas(empresa_id, numero, canal) values ('e000000a-0000-0000-0000-000000000000', 'web', 'whatsapp')$$, 'número e canal coerentes');
select pg_temp.falha($$insert into atd_conversas(empresa_id, numero, canal) values ('e000000a-0000-0000-0000-000000000000', '5581999990001', 'web')$$, 'canal web não leva telefone');

delete from atd_conversas where empresa_id = :E and canal in ('web', 'suporte');
delete from plataforma_admins where user_id in (:ADM, :OUT); delete from plataforma_parametros where chave = 'suporte_empresa';
update atd_config set ativo = false, web_ativo = false, web_link = null, web_privacidade = null, web_limite_hora = 30, web_limite_msgs_min = 10, web_guardar_dias = null where empresa_id = :E;
\o
select 'ci ok';
