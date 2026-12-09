-- Recrutamento e seleção, etapa 1 (SQL 214): parâmetros, etapas, vagas, página pública, inscrição, funil, avisos, IA, banco de talentos e guarda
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
\set RH '''d0000000-0000-0000-0000-00000000000d'''
\set LEI '''c0000000-0000-0000-0000-00000000000c'''
\set CMP '''f0000000-0000-0000-0000-00000000000f'''
\set OUT '''b0000000-0000-0000-0000-00000000000b'''
reset role;
create temp table k (n text primary key, v text); grant all on k to authenticated, anon;
create function pg_temp.cdt(p text) returns recr_candidaturas language sql security definer as $$ select c.* from recr_candidaturas c where c.id = (select v::uuid from k where n = p) $$;
create function pg_temp.cand(p text) returns recr_candidatos language sql security definer as $$ select c.* from recr_candidatos c where c.id = (select v::uuid from k where n = p) $$;
create function pg_temp.etapa(p text) returns uuid language sql security definer as $$ select id from recr_etapas where empresa_id = 'e000000a-0000-0000-0000-000000000000' and (tipo = p or nome = p) limit 1 $$;
create function pg_temp.cfg() returns recr_config language sql security definer as $$ select g.* from recr_config g where g.empresa_id = 'e000000a-0000-0000-0000-000000000000' $$;
create function pg_temp.visitante() returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', '', false); perform set_config('request.jwt.claims', '{"role":"anon"}', false); set role anon; end $$;
create function pg_temp.fila_email(p uuid) returns int language sql security definer as $$ select count(*)::int from email_fila where ref_id = p and codigo = 'recrutamento_aviso' $$;
create function pg_temp.fila_wa(p uuid) returns int language sql security definer as $$ select count(*)::int from wa_fila where ref_id = p and codigo = 'recrutamento_aviso' $$;
grant execute on all functions in schema pg_temp to authenticated, anon;
delete from recr_candidatos where empresa_id = :E; delete from recr_vagas where empresa_id = :E; delete from recr_etapas where empresa_id = :E; delete from recr_config where empresa_id = :E;
update membros set areas = '{fin,rh}' where empresa_id = :E and user_id = :RH;       -- financeiro com a área RH: edita
update membros set areas = '{rh}' where empresa_id = :E and user_id = :LEI;          -- leitura com a área RH: só consulta

-- 1) acesso: o mesmo do RH
select pg_temp.entrar(:CMP);
select pg_temp.ok(not public.recr_ve(:E) and not public.recr_edita(:E), 'quem não tem a área RH não acessa');
select pg_temp.falha($$select public.recr_configurar('e000000a-0000-0000-0000-000000000000')$$, 'sem RH: parâmetros');
select pg_temp.falha($$select public.recr_vagas_lista('e000000a-0000-0000-0000-000000000000')$$, 'sem RH: vagas');
select pg_temp.entrar(:LEI);
select pg_temp.ok(public.recr_ve(:E) and not public.recr_edita(:E), 'leitura com RH: só consulta');
select pg_temp.ok(jsonb_array_length(public.recr_configurar(:E) -> 'etapas') = 8 and not (public.recr_configurar(:E) ->> 'edita')::boolean, 'parâmetros e as 8 etapas iniciais');
select pg_temp.falha($$select public.recr_vaga_salvar('e000000a-0000-0000-0000-000000000000', null, '{"titulo":"Operador"}')$$, 'leitura não cadastra vaga');
select pg_temp.falha($$select * from recr_vagas$$, 'vagas não são lidas direto'); select pg_temp.falha($$select * from recr_candidatos$$, 'fichas não são lidas direto'); select pg_temp.falha($$select * from recr_config$$, 'parâmetros não são lidos direto');

-- 2) parâmetros: só o administrador; não liga sem endereço e sem aviso de privacidade
select pg_temp.entrar(:RH);
select pg_temp.falha($$select public.recr_config_salvar('e000000a-0000-0000-0000-000000000000', '{"guardar_dias":90}')$$, 'RH que não é administrador não muda parâmetros');
select pg_temp.falha($$select public.recr_link_gerar('e000000a-0000-0000-0000-000000000000')$$, 'RH não gera o endereço');
select pg_temp.entrar(:ADM);
select pg_temp.falha($$select public.recr_config_salvar('e000000a-0000-0000-0000-000000000000', '{"ativo":true}')$$, 'ligar sem endereço');
insert into k select 'link', public.recr_link_gerar(:E);
select pg_temp.falha($$select public.recr_config_salvar('e000000a-0000-0000-0000-000000000000', '{"ativo":true}')$$, 'ligar sem aviso de privacidade');
select pg_temp.falha($$select public.recr_config_salvar('e000000a-0000-0000-0000-000000000000', '{"guardar_dias":5}')$$, 'prazo de guarda fora da faixa');
select public.recr_config_salvar(:E, '{"ativo":true,"titulo":"Trabalhe na Exemplo","apresentacao":"Indústria de embalagens.","privacidade":"Usamos os seus dados só neste processo seletivo.","limite_hora":4,"guardar_dias":180,"avisar_email":true,"avisar_whatsapp":true,"limite_ia_dia":2}');
select pg_temp.ok((pg_temp.cfg()).ativo and (pg_temp.cfg()).limite_hora = 4 and (pg_temp.cfg()).guardar_dias = 180, 'parâmetros salvos');
-- etapas: cria, renomeia, não desativa as fixas
insert into k select 'et_teste', public.recr_etapa_salvar(:E, null, '{"nome":"Teste prático","ordem":35,"aviso":"Você fará um teste prático para a vaga {{vaga}}."}')::text;
select pg_temp.falha($$select public.recr_etapa_salvar('e000000a-0000-0000-0000-000000000000', null, '{"nome":"Entrevista"}')$$, 'etapa com nome repetido');
select pg_temp.falha($$select public.recr_etapa_salvar('e000000a-0000-0000-0000-000000000000', pg_temp.etapa('reprovado'), '{"nome":"Não aprovado","ativo":false}')$$, 'etapa de desfecho não desativa');

-- 3) vagas: requisitos e perguntas arrumados; não abre sem requisito
select pg_temp.entrar(:RH);
insert into k select 'vaga', public.recr_vaga_salvar(:E, null, '{"titulo":"Operador de extrusora","setor":"Produção","local":"Fábrica","contrato":"clt","turno":"Revezamento","quantidade":2,"descricao":"Operar a linha.","salario":"A combinar"}')::text;
select pg_temp.falha($$select public.recr_vaga_situacao((select v::uuid from k where n = 'vaga'), 'aberta')$$, 'abrir sem requisito');
select public.recr_vaga_salvar(:E, (select v::uuid from k where n = 'vaga'), '{"titulo":"Operador de extrusora","setor":"Produção","contrato":"clt","quantidade":2,"salario":"A combinar",
  "requisitos":[{"id":"r1","texto":"Experiência com extrusão de plásticos","tipo":"obrigatorio","peso":5},{"id":"r2","texto":"Ensino médio completo","tipo":"obrigatorio","peso":3},{"id":"r3","texto":"Curso de NR-12","tipo":"desejavel","peso":2},{"texto":"x"}],
  "perguntas":[{"id":"p1","texto":"Tem disponibilidade para trabalhar em turnos de revezamento?","tipo":"sim_nao","eliminatoria":true,"esperada":"sim"},{"id":"p2","texto":"Como você vem para a fábrica?","tipo":"opcao","opcoes":["Transporte próprio","Ônibus","Outro"]},{"id":"p3","texto":"Conte uma situação de parada de máquina que você resolveu.","tipo":"texto","eliminatoria":true,"esperada":"x"}]}');
select public.recr_vaga_situacao((select v::uuid from k where n = 'vaga'), 'aberta');
reset role;
select pg_temp.ok((select numero = 1 and situacao = 'aberta' and jsonb_array_length(requisitos) = 3 and jsonb_array_length(perguntas) = 3 and not (perguntas -> 2 ->> 'eliminatoria')::boolean
  and (perguntas -> 0 ->> 'eliminatoria')::boolean from recr_vagas where id = (select v::uuid from k where n = 'vaga')), 'vaga número 1 aberta; requisito curto descartado; pergunta de texto não é eliminatória');
select pg_temp.entrar(:RH);
insert into k select 'vaga2', public.recr_vaga_salvar(:E, null, '{"titulo":"Auxiliar administrativo","requisitos":[{"texto":"Pacote Office","tipo":"obrigatorio","peso":3}]}')::text;   -- fica em rascunho

-- 4) página pública: só o que está aberto; sem resposta esperada; tabelas fechadas
select pg_temp.visitante();
select pg_temp.ok(public.recr_pub_abrir('x') ->> 'erro' = 'indisponivel' and public.recr_pub_abrir(repeat('0', 32)) ->> 'erro' = 'indisponivel', 'link errado');
create temp table pa as select public.recr_pub_abrir((select v from k where n = 'link')) j;
select pg_temp.ok((select jsonb_array_length(j -> 'vagas') = 1 and j -> 'vagas' -> 0 ->> 'titulo' = 'Operador de extrusora' and j ->> 'titulo' = 'Trabalhe na Exemplo' and not (j::text like '%limite%') from pa), 'abre com as vagas abertas (o rascunho não aparece)');
create temp table pv as select public.recr_pub_vaga((select v from k where n = 'link'), 1) j;
select pg_temp.ok((select jsonb_array_length(j -> 'perguntas') = 3 and not (j::text like '%esperada%') and not (j::text like '%eliminatoria%') and not (j::text like '%peso%') and j ->> 'salario' = 'A combinar' from pv), 'vaga: perguntas sem a resposta esperada, requisitos sem o peso');
select pg_temp.ok(public.recr_pub_vaga((select v from k where n = 'link'), 2) ->> 'erro' = 'vaga', 'vaga em rascunho não abre');
select pg_temp.falha($$select * from recr_vagas$$, 'visitante: vagas'); select pg_temp.falha($$select * from recr_candidatos$$, 'visitante: fichas'); select pg_temp.falha($$select * from recr_candidaturas$$, 'visitante: candidaturas'); select pg_temp.falha($$select * from recr_envios$$, 'visitante: envios'); select pg_temp.falha($$insert into recr_candidatos(empresa_id, nome, telefone) values ('e000000a-0000-0000-0000-000000000000', 'Direto Na Tabela', '81900000000')$$, 'visitante não grava direto');
select pg_temp.falha($$select public.recr_vagas_lista('e000000a-0000-0000-0000-000000000000')$$, 'visitante não usa as funções da equipe');
select pg_temp.falha($$select public.recr_ia_contexto(gen_random_uuid())$$, 'visitante não usa as funções da borda');
select pg_temp.falha($$select public.recr_envio_conferir(repeat('a', 64))$$, 'visitante não confere envio');

-- 5) inscrição: validações, ficha padronizada, eliminatória marcada (não reprova), aviso na fila
select pg_temp.falha($$select public.recr_pub_inscrever((select v from k where n = 'link'), 1, '{"nome":"Maria Souza","telefone":"(81) 99999-0001"}', '{"p1":"sim","p2":"Ônibus","p3":"ok"}', false, false)$$, 'sem aceitar o aviso de privacidade');
select pg_temp.falha($$select public.recr_pub_inscrever((select v from k where n = 'link'), 1, '{"nome":"Maria","telefone":"(81) 99999-0001"}', '{"p1":"sim","p2":"Ônibus","p3":"ok"}', true, false)$$, 'nome incompleto');
select pg_temp.falha($$select public.recr_pub_inscrever((select v from k where n = 'link'), 1, '{"nome":"Maria Souza"}', '{"p1":"sim","p2":"Ônibus","p3":"ok"}', true, false)$$, 'sem contato');
select pg_temp.falha($$select public.recr_pub_inscrever((select v from k where n = 'link'), 1, '{"nome":"Maria Souza","telefone":"(81) 99999-0001"}', '{"p1":"sim","p2":"Carona"}', true, false)$$, 'pergunta sem resposta válida');
select pg_temp.falha($$select public.recr_pub_inscrever((select v from k where n = 'link'), 1, '{"nome":"Maria Souza","telefone":"(81) 99999-0001","escolaridade":"doutorado"}', '{"p1":"sim","p2":"Ônibus","p3":"ok"}', true, false)$$, 'escolaridade fora da lista');
select pg_temp.falha($$select public.recr_pub_inscrever((select v from k where n = 'link'), 2, '{"nome":"Maria Souza","telefone":"(81) 99999-0001"}', '{}', true, false)$$, 'vaga que não está aberta');
select pg_temp.falha($$select public.recr_pub_inscrever((select v from k where n = 'link'), null, '{"nome":"Maria Souza","telefone":"(81) 99999-0001"}', '{}', true, false)$$, 'cadastro sem vaga exige o banco de talentos');
reset role;
select pg_temp.ok((select count(*) from recr_candidatos where empresa_id = :E) = 0, 'inscrição recusada não deixa ficha');
select pg_temp.visitante();
create temp table i1 as select public.recr_pub_inscrever((select v from k where n = 'link'), 1,
  '{"nome":"  maria   SOUZA ","email":"Maria@Exemplo.com","telefone":"(81) 99999-0001","whatsapp_ok":true,"cidade":"Bezerros","uf":"pe","escolaridade":"medio","curso":"","turnos":["noite","revezamento"],"inicio":"imediato","pretensao":"2500,50","cnh":"B","cursos":"NR-12","resumo":"Seis anos em extrusão.",
    "experiencias":[{"empresa":"Plásticos Alfa","cargo":"Operadora de extrusora","inicio":"2019-03","fim":"2025-08","atividades":"Operação e setup"},{"empresa":"x"}],"data_nascimento":"1990-01-01","sexo":"F"}',
  '{"p1":"sim","p2":"Ônibus","p3":"Troquei a matriz e ajustei a temperatura."}', true, true, 'WhatsApp!') j;
insert into k select 'env1', j ->> 'envio' from i1;
select pg_temp.ok((select (j ->> 'numero')::int = 1 and (j ->> 'envio') ~ '^[0-9a-f]{64}$' and j ->> 'vaga' = 'Operador de extrusora' from i1), 'inscrição: número e chave de envio');
reset role;
insert into k select 'c1', id::text from recr_candidaturas where empresa_id = :E and numero = 1;
insert into k select 'p1', (pg_temp.cdt('c1')).candidato_id::text;
select pg_temp.ok((pg_temp.cand('p1')).nome = 'maria SOUZA' and (pg_temp.cand('p1')).email = 'maria@exemplo.com' and (pg_temp.cand('p1')).telefone = '81999990001' and (pg_temp.cand('p1')).uf = 'PE'
  and (pg_temp.cand('p1')).pretensao = 2500.50 and (pg_temp.cand('p1')).turnos @> '{noite,revezamento}' and jsonb_array_length((pg_temp.cand('p1')).experiencias) = 1 and (pg_temp.cand('p1')).banco_talentos
  and (pg_temp.cand('p1')).whatsapp_ok and (pg_temp.cand('p1')).aceite_em is not null and (pg_temp.cand('p1')).origem = 'whatsapp'
  and not (to_jsonb(pg_temp.cand('p1')) ? 'data_nascimento') and not (to_jsonb(pg_temp.cand('p1'))::text like '%1990%'), 'ficha padronizada; campos fora da ficha são ignorados');
select pg_temp.ok((pg_temp.cdt('c1')).etapa_id = pg_temp.etapa('inicio') and (pg_temp.cdt('c1')).eliminatorias = 0 and (pg_temp.cdt('c1')).origem = 'whatsapp' and (pg_temp.cdt('c1')).respostas ->> 'p2' = 'Ônibus', 'candidatura na etapa inicial');
select pg_temp.ok(pg_temp.fila_email((select v::uuid from k where n = 'c1')) = 1 and pg_temp.fila_wa((select v::uuid from k where n = 'c1')) = 1
  and (select campos ->> 'mensagem' like '%Operador de extrusora%' and campos ->> 'candidato' = 'maria' from email_fila where ref_id = (select v::uuid from k where n = 'c1')), 'aviso de inscrição na fila do e-mail e do WhatsApp');
-- a mesma pessoa de novo: atualiza a ficha e as respostas, não duplica nem reenvia o aviso
select pg_temp.visitante();
select public.recr_pub_inscrever((select v from k where n = 'link'), 1, '{"nome":"Maria Souza","email":"maria@exemplo.com","telefone":"81999990001","escolaridade":"tecnico"}', '{"p1":"nao","p2":"Outro","p3":"Outra resposta"}', true, true);
reset role;
select pg_temp.ok((select count(*) from recr_candidatos where empresa_id = :E) = 1 and (select count(*) from recr_candidaturas where empresa_id = :E) = 1 and (pg_temp.cand('p1')).escolaridade = 'tecnico'
  and (pg_temp.cdt('c1')).eliminatorias = 1 and (pg_temp.cdt('c1')).etapa_id = pg_temp.etapa('inicio') and pg_temp.fila_email((select v::uuid from k where n = 'c1')) = 1, 'reinscrição atualiza; eliminatória só marca, não muda a etapa');
-- outro candidato, sem e-mail; e um cadastro sem vaga (banco de talentos)
select pg_temp.visitante();
select public.recr_pub_inscrever((select v from k where n = 'link'), 1, '{"nome":"João Lima","telefone":"81988880002","escolaridade":"fundamental"}', '{"p1":"sim","p2":"Transporte próprio","p3":"Nunca operei."}', true, false);
select pg_temp.ok((public.recr_pub_inscrever((select v from k where n = 'link'), null, '{"nome":"Ana Reis","email":"ana@exemplo.com","escolaridade":"superior","curso":"Administração"}', '{}', true, true) ->> 'numero') is null, 'cadastro sem vaga: só a ficha');
select pg_temp.falha($$select public.recr_pub_inscrever((select v from k where n = 'link'), 1, '{"nome":"Quinta Pessoa","telefone":"81977770005"}', '{"p1":"sim","p2":"Ônibus","p3":"ok"}', true, false)$$, 'limite de inscrições por hora');
reset role;
insert into k select 'c2', id::text from recr_candidaturas where empresa_id = :E and numero = 2;
select pg_temp.ok((select count(*) from recr_candidatos where empresa_id = :E) = 3 and (select count(*) from recr_candidaturas where empresa_id = :E) = 2, '3 fichas, 2 candidaturas');
update recr_config set limite_hora = 60 where empresa_id = :E;

-- 6) envio do currículo e triagem automática: chave de uso único
select pg_temp.ok(public.recr_envio_conferir(repeat('a', 64)) is null and (public.recr_envio_conferir((select v from k where n = 'env1')) ->> 'candidato') = (select v from k where n = 'p1'), 'conferir a chave de envio');
select pg_temp.ok(not public.recr_envio_concluir((select v from k where n = 'env1'), 'outra-empresa/outro/arquivo.pdf', 'cv.pdf', 1000), 'arquivo fora da pasta do candidato é recusado');
select pg_temp.ok(public.recr_envio_concluir((select v from k where n = 'env1'), :E::text || '/' || (select v from k where n = 'p1') || '/1.pdf', E'meu <cv>\n.pdf', 1000)
  and (pg_temp.cand('p1')).curriculo_path like '%/1.pdf' and (pg_temp.cand('p1')).curriculo_nome = 'meu cv.pdf', 'currículo registrado, com o nome limpo');
select pg_temp.ok(public.recr_envio_conferir((select v from k where n = 'env1')) is null and not public.recr_envio_concluir((select v from k where n = 'env1'), 'x', 'x', 1), 'a chave de envio vale uma vez');
select pg_temp.ok(public.recr_envio_triar((select v from k where n = 'env1')) = (select v::uuid from k where n = 'c1') and public.recr_envio_triar((select v from k where n = 'env1')) is null, 'triagem automática: uma vez por inscrição');

-- 7) IA: contexto sem nome nem contato; nota calculada pelos pesos; obrigatórios faltando; erro registrado
create temp table cx as select public.recr_ia_contexto((select v::uuid from k where n = 'c1')) j;
select pg_temp.ok((select not (j::text ilike '%maria%') and not (j::text like '%81999990001%') and not (j::text ilike '%exemplo.com%') and not (j::text ilike '%bezerros%') and not (j::text like '%2500%')
  and jsonb_array_length(j -> 'vaga' -> 'requisitos') = 3 and jsonb_array_length(j -> 'respostas') = 3 and (j ->> 'dentro_do_limite')::boolean and j ->> 'curriculo_path' is not null from cx), 'contexto da IA sem nome, contato, cidade e pretensão');
select public.recr_ia_gravar((select v::uuid from k where n = 'c1'), '{"resumo":"Seis anos em extrusão.","nota":100,"aderencia":[{"requisito":"r1","atende":"sim","evidencia":"Operadora de extrusora de 2019 a 2025"},{"requisito":"r2","atende":"parcial","evidencia":"Técnico"},{"requisito":"rX","atende":"sim","evidencia":"inventado"}],"pontos_fortes":["Experiência direta"],"pontos_atencao":[],"usou_curriculo":true}', 1200);
select pg_temp.ok((pg_temp.cdt('c1')).nota_ia = 65.0 and (pg_temp.cdt('c1')).obrigatorios_faltando = 0 and jsonb_array_length((pg_temp.cdt('c1')).ia -> 'aderencia') = 3
  and (pg_temp.cdt('c1')).ia -> 'aderencia' -> 2 ->> 'atende' = 'sem_informacao' and (pg_temp.cdt('c1')).etapa_id = pg_temp.etapa('inicio'), 'nota pelos pesos (5 + 1,5 de 10 = 65); requisito sem avaliação fica sem informação; a IA não muda a etapa');
select public.recr_ia_gravar((select v::uuid from k where n = 'c2'), '{"aderencia":[{"requisito":"r1","atende":"nao","evidencia":"Nunca operou"},{"requisito":"r2","atende":"talvez"}]}', 800);
select pg_temp.ok((pg_temp.cdt('c2')).nota_ia = 0 and (pg_temp.cdt('c2')).obrigatorios_faltando = 2, 'candidato sem os obrigatórios: nota 0 e 2 faltando');
select pg_temp.ok(not (public.recr_ia_contexto((select v::uuid from k where n = 'c2')) ->> 'dentro_do_limite')::boolean, 'limite diário da IA atingido');
select public.recr_ia_gravar((select v::uuid from k where n = 'c2'), null, null, 'IA fora do ar');
select pg_temp.ok((pg_temp.cdt('c2')).ia_erro = 'IA fora do ar' and (pg_temp.cdt('c2')).nota_ia = 0, 'erro da IA registrado sem apagar a avaliação anterior');

-- 8) equipe: lista ordenada pela aderência, ficha, parecer, mover com registro e aviso
select pg_temp.entrar(:LEI);
create temp table li as select public.recr_candidaturas_lista((select v::uuid from k where n = 'vaga')) j;
select pg_temp.ok((select jsonb_array_length(j) = 2 and j -> 0 ->> 'id' = (select v from k where n = 'c1') and (j -> 0 ->> 'tem_curriculo')::boolean and (j -> 0 ->> 'eliminatorias')::int = 1 from li), 'lista do mais aderente para o menos');
select pg_temp.ok((select j -> 'candidato' ->> 'email' = 'maria@exemplo.com' and jsonb_array_length(j -> 'historico') = 1 and j -> 'vaga' -> 'requisitos' -> 0 ->> 'peso' = '5' from (select public.recr_candidatura((select v::uuid from k where n = 'c1')) j) t), 'ficha completa para a equipe');
select pg_temp.falha($$select public.recr_mover((select v::uuid from k where n = 'c1'), pg_temp.etapa('Entrevista'))$$, 'leitura não move');
select pg_temp.falha($$select public.recr_parecer((select v::uuid from k where n = 'c1'), 5, 'ótima')$$, 'leitura não dá parecer');
select pg_temp.ok(not public.recr_pode_candidatura((select v::uuid from k where n = 'c1')), 'leitura não pede a triagem');
select pg_temp.entrar(:RH);
select pg_temp.ok(public.recr_pode_candidatura((select v::uuid from k where n = 'c1')), 'RH pede a triagem');
select pg_temp.falha($$select public.recr_parecer((select v::uuid from k where n = 'c1'), 6, 'x')$$, 'nota fora de 1 a 5');
select public.recr_parecer((select v::uuid from k where n = 'c1'), 4, 'Boa experiência; confirmar a disponibilidade de turno.');
select public.recr_mover((select v::uuid from k where n = 'c1'), pg_temp.etapa('Entrevista'), 'Agendar para quinta');
select public.recr_mover((select v::uuid from k where n = 'c1'), pg_temp.etapa('Entrevista'), 'de novo');
select pg_temp.falha($$select public.recr_mover((select v::uuid from k where n = 'c2'), pg_temp.etapa('reprovado'))$$, 'não aprovar exige o motivo');
select public.recr_mover((select v::uuid from k where n = 'c2'), pg_temp.etapa('reprovado'), 'Sem experiência na função', false);
reset role;
select pg_temp.ok((pg_temp.cdt('c1')).etapa_id = pg_temp.etapa('Entrevista') and (pg_temp.cdt('c1')).nota_rh = 4 and (pg_temp.cdt('c1')).parecer_por = :RH::uuid
  and (select count(*) from recr_historico where candidatura_id = (select v::uuid from k where n = 'c1')) = 2 and pg_temp.fila_email((select v::uuid from k where n = 'c1')) = 2, 'movida uma vez, com registro e aviso');
select pg_temp.ok((select por = :RH::uuid and obs = 'Sem experiência na função' and not avisado from recr_historico where candidatura_id = (select v::uuid from k where n = 'c2') order by id desc limit 1)
  and pg_temp.fila_email((select v::uuid from k where n = 'c2')) = 0 and pg_temp.fila_wa((select v::uuid from k where n = 'c2')) = 0, 'não aprovado: quem decidiu fica registrado; sem aviso quando a equipe desmarca (e este candidato não tem e-mail nem aceitou WhatsApp)');

-- 9) cadastro manual e banco de talentos
select pg_temp.entrar(:RH);
create temp table m1 as select public.recr_candidato_manual(:E, (select v::uuid from k where n = 'vaga'), '{"nome":"Pedro Alves","telefone":"81966660004","escolaridade":"medio","origem":"portaria","banco_talentos":true}', '{"p1":"sim","p2":"Ônibus","p3":"Entregou o currículo na portaria."}') j;
select pg_temp.falha($$select public.recr_candidato_manual('e000000a-0000-0000-0000-000000000000', (select v::uuid from k where n = 'vaga'), '{"nome":"Pedro Alves","telefone":"81966660004"}', '{"p1":"sim","p2":"Ônibus","p3":"x"}')$$, 'mesmo candidato na mesma vaga');
select pg_temp.ok((select jsonb_array_length(public.recr_banco(:E)) = 3 and jsonb_array_length(public.recr_banco(:E, 'administração')) = 1 and jsonb_array_length(public.recr_banco(:E, 'pedro')) = 1), 'banco de talentos: só quem autorizou, com busca');
select public.recr_vaga_situacao((select v::uuid from k where n = 'vaga2'), 'aberta');
insert into k select 'c5', public.recr_banco_incluir((select id from (select (x ->> 'id')::uuid id from jsonb_array_elements(public.recr_banco(:E, 'administração')) x) t), (select v::uuid from k where n = 'vaga2'))::text;
select pg_temp.falha($$select public.recr_banco_incluir((select candidato_id from (select (x ->> 'candidato_id')::uuid candidato_id from jsonb_array_elements(public.recr_candidaturas_lista((select v::uuid from k where n = 'vaga'))) x where x ->> 'nome' = 'João Lima') t), (select v::uuid from k where n = 'vaga2'))$$, 'quem não autorizou o banco de talentos não é reaproveitado');
reset role;
select pg_temp.ok((pg_temp.cdt('c5')).origem = 'banco' and (pg_temp.cdt('c5')).numero = 4 and pg_temp.fila_email((select v::uuid from k where n = 'c5')) = 0
  and (select origem = 'portaria' from recr_candidaturas where id = (select (j ->> 'candidatura')::uuid from m1)), 'banco de talentos e cadastro manual entram sem aviso, com a origem');
select pg_temp.entrar(:RH);
select pg_temp.ok((select (x ->> 'candidatos')::int = 3 and (x ->> 'novos')::int = 1 and (x ->> 'em_andamento')::int = 1 from jsonb_array_elements(public.recr_vagas_lista(:E)) x where x ->> 'numero' = '1'), 'vagas com a contagem por fase');

-- 10) exclusão a pedido e prazo de guarda (contratado não é apagado)
select public.recr_mover((select v::uuid from k where n = 'c1'), pg_temp.etapa('contratado'));
select pg_temp.falha($$select public.recr_candidato_excluir((select v::uuid from k where n = 'p1'))$$, 'contratado não é excluído');
select public.recr_candidato_excluir((select (j ->> 'candidato')::uuid from m1));
reset role;
select pg_temp.ok((select count(*) from recr_candidatos where empresa_id = :E) = 3 and not exists (select 1 from recr_candidaturas where id = (select (j ->> 'candidatura')::uuid from m1)), 'exclusão a pedido leva a ficha e as candidaturas');
update recr_candidatos set atualizado_em = now() - interval '400 days' where empresa_id = :E;
update recr_candidaturas set atualizado_em = now() - interval '400 days' where empresa_id = :E;
select pg_temp.ok(jsonb_array_length(public.recr_limpeza_lista()) = 2 and not (public.recr_limpeza_lista()::text like '%' || (select v from k where n = 'p1') || '%'), 'limpeza: fichas paradas além do prazo, menos a contratada');
select pg_temp.ok(public.recr_limpeza_apagar(array(select (x ->> 'id')::uuid from jsonb_array_elements(public.recr_limpeza_lista()) x) || (select v::uuid from k where n = 'p1')) = 2, 'apaga só as vencidas, mesmo se a contratada vier na lista');
select pg_temp.ok((select count(*) from recr_candidatos where empresa_id = :E) = 1, 'a ficha da contratada fica');

-- 11) vaga encerrada e página desligada
select pg_temp.entrar(:RH);
select public.recr_vaga_situacao((select v::uuid from k where n = 'vaga'), 'encerrada', 'Vagas preenchidas');
select pg_temp.visitante();
select pg_temp.falha($$select public.recr_pub_inscrever((select v from k where n = 'link'), 1, '{"nome":"Outra Pessoa","telefone":"81955550006"}', '{"p1":"sim","p2":"Ônibus","p3":"ok"}', true, false)$$, 'vaga encerrada não recebe inscrição');
select pg_temp.entrar(:ADM);
select public.recr_config_salvar(:E, '{"ativo":false}');
select pg_temp.visitante();
select pg_temp.ok(public.recr_pub_abrir((select v from k where n = 'link')) ->> 'erro' = 'indisponivel', 'página desligada');

-- 12) outra empresa: nada
select pg_temp.entrar(:OUT);
select pg_temp.ok(not public.recr_ve(:E) and not public.recr_edita(:E) and not public.recr_pode_candidatura((select v::uuid from k where n = 'c1')), 'outra empresa: sem acesso');
select pg_temp.falha($$select public.recr_configurar('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: parâmetros');
select pg_temp.falha($$select public.recr_config_salvar('e000000a-0000-0000-0000-000000000000', '{"ativo":true}')$$, 'outra empresa: salvar');
select pg_temp.falha($$select public.recr_link_gerar('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: endereço');
select pg_temp.falha($$select public.recr_vaga_salvar('e000000a-0000-0000-0000-000000000000', null, '{"titulo":"Vaga indevida"}')$$, 'outra empresa: vaga');
select pg_temp.falha($$select public.recr_vaga_situacao((select v::uuid from k where n = 'vaga2'), 'encerrada')$$, 'outra empresa: situação da vaga');
select pg_temp.falha($$select public.recr_candidaturas_lista((select v::uuid from k where n = 'vaga'))$$, 'outra empresa: candidatos');
select pg_temp.falha($$select public.recr_candidatura((select v::uuid from k where n = 'c1'))$$, 'outra empresa: ficha');
select pg_temp.falha($$select public.recr_mover((select v::uuid from k where n = 'c1'), pg_temp.etapa('reprovado'), 'x')$$, 'outra empresa: mover');
select pg_temp.falha($$select public.recr_parecer((select v::uuid from k where n = 'c1'), 1, 'x')$$, 'outra empresa: parecer');
select pg_temp.falha($$select public.recr_banco('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: banco');
select pg_temp.falha($$select public.recr_candidato_excluir((select v::uuid from k where n = 'p1'))$$, 'outra empresa: excluir');
select pg_temp.falha($$select public.recr_candidato_manual('e000000a-0000-0000-0000-000000000000', null, '{"nome":"Intruso Silva","telefone":"81900000000"}')$$, 'outra empresa: cadastro manual');
select pg_temp.falha($$select public.recr_curriculo_registrar((select v::uuid from k where n = 'p1'), null, null, null)$$, 'outra empresa: currículo');
select pg_temp.ok(not public._recr_arquivo_pode('e000000a-0000-0000-0000-000000000000/x/1.pdf', false) and not public._recr_arquivo_pode('lixo', true), 'outra empresa: arquivos');

reset role;
delete from email_fila where codigo = 'recrutamento_aviso'; delete from wa_fila where codigo = 'recrutamento_aviso';
delete from recr_candidatos where empresa_id = :E; delete from recr_vagas where empresa_id = :E; delete from recr_etapas where empresa_id = :E; delete from recr_config where empresa_id = :E;
update membros set areas = null where empresa_id = :E and user_id in (:RH, :LEI);
\o
select 'cj ok';
