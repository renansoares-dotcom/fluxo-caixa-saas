-- Recrutamento e seleção, etapa 2 (SQL 215): roteiro, avaliação do gestor, entrevistas, indicação e o acesso de cada um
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
create function pg_temp.notifs(p uuid) returns int language sql security definer as $$ select count(*)::int from notificacoes where user_id = p and tipo = 'recrutamento' $$;
create function pg_temp.ind(p text) returns recr_indicadores language sql security definer as $$ select i.* from recr_indicadores i where i.id = (select v::uuid from k where n = p) $$;
grant execute on all functions in schema pg_temp to authenticated, anon;
delete from recr_candidatos where empresa_id in (:E, :EB); delete from recr_vagas where empresa_id in (:E, :EB); delete from recr_indicadores where empresa_id in (:E, :EB);
delete from recr_etapas where empresa_id in (:E, :EB); delete from recr_config where empresa_id in (:E, :EB);
delete from notificacoes where tipo = 'recrutamento'; delete from email_fila where codigo = 'recrutamento_aviso'; delete from wa_fila where codigo = 'recrutamento_aviso';
delete from rh_colaboradores where id in ('c2150000-0000-0000-0000-000000000001', 'c2150000-0000-0000-0000-000000000002', 'c2150000-0000-0000-0000-000000000003');
insert into rh_colaboradores(id, empresa_id, nome, setor, situacao) values ('c2150000-0000-0000-0000-000000000001', :E, 'JOSÉ INDICADOR', 'Produção', 'ativo'),
  ('c2150000-0000-0000-0000-000000000002', :E, 'ANA DESLIGADA', 'Produção', 'desligado'), ('c2150000-0000-0000-0000-000000000003', :EB, 'OUTRA EMPRESA', 'Produção', 'ativo');
update membros set areas = '{fin,rh}' where empresa_id = :E and user_id = :RH;
update membros set areas = '{rh}' where empresa_id = :E and user_id = :LEI;

-- preparo: página ligada, vaga com o gestor (um usuário SEM a área RH), dois candidatos
select pg_temp.entrar(:ADM);
insert into k select 'link', public.recr_link_gerar(:E);
select public.recr_config_salvar(:E, '{"ativo":true,"privacidade":"Usamos os seus dados só neste processo seletivo.","avisar_email":true,"avisar_whatsapp":true}');
select pg_temp.entrar(:RH);
insert into k select 'vaga', public.recr_vaga_salvar(:E, null, ('{"titulo":"Operador de extrusora","gestor":"' || :CMP || '","requisitos":[{"id":"r1","texto":"Extrusão","tipo":"obrigatorio","peso":5}]}')::jsonb)::text;
select public.recr_vaga_situacao((select v::uuid from k where n = 'vaga'), 'aberta');

-- 1) roteiro da vaga
select pg_temp.entrar(:LEI);
select pg_temp.falha($$select public.recr_vaga_roteiro((select v::uuid from k where n = 'vaga'), '[{"texto":"Técnica"}]')$$, 'leitura não muda o roteiro');
select pg_temp.entrar(:OUT);
select pg_temp.falha($$select public.recr_vaga_roteiro((select v::uuid from k where n = 'vaga'), '[{"texto":"Técnica"}]')$$, 'outra empresa não muda o roteiro');
select pg_temp.entrar(:RH);
select pg_temp.falha($$select public.recr_vaga_roteiro((select v::uuid from k where n = 'vaga'), '{"a":1}')$$, 'roteiro que não é lista');
select pg_temp.falha($$select public.recr_vaga_roteiro((select v::uuid from k where n = 'vaga'), '[{"texto":"1"},{"texto":"2"},{"texto":"3"},{"texto":"4"},{"texto":"5"},{"texto":"6"},{"texto":"7"},{"texto":"8"},{"texto":"9"},{"texto":"10"},{"texto":"11"}]')$$, 'mais de 10 critérios');
select pg_temp.falha($$select public.recr_vaga_roteiro((select v::uuid from k where n = 'vaga'), '[{"id":"a","texto":"Um"},{"id":"a","texto":"Dois"}]')$$, 'critério repetido');
select public.recr_vaga_roteiro((select v::uuid from k where n = 'vaga'), '[{"id":"tec","texto":"Conhecimento técnico"},{"texto":"  "},{"id":"seg","texto":"Postura de segurança"}]');
select pg_temp.ok((select jsonb_array_length(x -> 'roteiro') = 2 and x -> 'roteiro' -> 1 ->> 'id' = 'seg' from jsonb_array_elements(public.recr_vagas_lista(:E)) x), 'roteiro gravado sem a linha vazia');
-- salvar a vaga de novo não apaga o roteiro
select public.recr_vaga_salvar(:E, (select v::uuid from k where n = 'vaga'), ('{"titulo":"Operador de extrusora","gestor":"' || :CMP || '","requisitos":[{"id":"r1","texto":"Extrusão","tipo":"obrigatorio","peso":5}]}')::jsonb);
select pg_temp.ok((select jsonb_array_length(x -> 'roteiro') = 2 from jsonb_array_elements(public.recr_vagas_lista(:E)) x), 'editar a vaga mantém o roteiro');

-- 2) indicação: links dos colaboradores
select pg_temp.entrar(:LEI);
select pg_temp.falha($$select public.recr_indicadores_gerar('e000000a-0000-0000-0000-000000000000')$$, 'leitura não gera links');
select pg_temp.falha($$select public.recr_indicador_salvar('e000000a-0000-0000-0000-000000000000', null, '{"nome":"Fulano de Tal"}')$$, 'leitura não cria indicador');
select pg_temp.entrar(:RH);
select pg_temp.falha($$select public.recr_indicador_salvar('e000000a-0000-0000-0000-000000000000', null, '{"colaborador_id":"c2150000-0000-0000-0000-000000000003"}')$$, 'colaborador de outra empresa');
select pg_temp.falha($$select public.recr_indicador_salvar('e000000a-0000-0000-0000-000000000000', null, '{"nome":"A"}')$$, 'nome curto');
select pg_temp.ok(public.recr_indicadores_gerar(:E) >= 1, 'gera o link dos colaboradores ativos');
select pg_temp.ok(public.recr_indicadores_gerar(:E) = 0, 'gerar de novo não duplica');
select pg_temp.ok((select count(*) = 1 from jsonb_array_elements(public.recr_indicadores_lista(:E)) x where x ->> 'nome' = 'JOSÉ INDICADOR' and x ->> 'codigo' ~ '^[0-9a-f]{10}$' and x ->> 'setor' = 'Produção'), 'o colaborador ativo ganhou link');
select pg_temp.ok((select count(*) = 0 from jsonb_array_elements(public.recr_indicadores_lista(:E)) x where x ->> 'nome' = 'ANA DESLIGADA'), 'desligado não ganha link');
select pg_temp.falha($$select public.recr_indicador_salvar('e000000a-0000-0000-0000-000000000000', null, '{"colaborador_id":"c2150000-0000-0000-0000-000000000001"}')$$, 'o mesmo colaborador duas vezes');
insert into k select 'ind', (select x ->> 'id' from jsonb_array_elements(public.recr_indicadores_lista(:E)) x where x ->> 'nome' = 'JOSÉ INDICADOR');
insert into k select 'cod', (select x ->> 'codigo' from jsonb_array_elements(public.recr_indicadores_lista(:E)) x where x ->> 'nome' = 'JOSÉ INDICADOR');
insert into k select 'ind2', public.recr_indicador_salvar(:E, null, '{"nome":"Parceiro Externo"}')::text;
select public.recr_indicador_salvar(:E, (select v::uuid from k where n = 'ind2'), '{"nome":"Parceiro Externo","ativo":false}');
insert into k select 'cod2', (pg_temp.ind('ind2')).codigo;
select pg_temp.entrar(:OUT);
select pg_temp.falha($$select public.recr_indicadores_lista('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa não lista indicadores');
select pg_temp.falha($$select public.recr_indicador_salvar('e000000a-0000-0000-0000-000000000000', (select v::uuid from k where n = 'ind'), '{"nome":"Invasor","ativo":false}')$$, 'outra empresa não muda indicador');

-- 3) inscrição com indicação (visitante)
select pg_temp.visitante();
create temp table i1 as select public.recr_pub_inscrever_ind((select v from k where n = 'link'), 1, '{"nome":"Maria Souza","telefone":"(81) 99999-0001","email":"maria@exemplo.com","whatsapp_ok":true,"escolaridade":"medio","turnos":["noite"]}', '{}', true, true, 'whatsapp', (select v from k where n = 'cod')) as r;
create temp table i2 as select public.recr_pub_inscrever_ind((select v from k where n = 'link'), 1, '{"nome":"Pedro Lima","telefone":"(81) 99999-0002","escolaridade":"medio","turnos":["noite"]}', '{}', true, false, 'linkedin', (select v from k where n = 'cod2')) as r;
create temp table i3 as select public.recr_pub_inscrever_ind((select v from k where n = 'link'), 1, '{"nome":"Carla Dias","telefone":"(81) 99999-0003","escolaridade":"medio","turnos":["noite"]}', '{}', true, false, 'cartaz', 'zzzz') as r;
select pg_temp.falha($$select public.recr_pub_inscrever_ind('00000000000000000000000000000000', 1, '{"nome":"Maria Souza","telefone":"(81) 99999-0001"}', '{}', true, true, 'x', (select v from k where n = 'cod'))$$, 'link errado');
select pg_temp.falha($$select count(*) from recr_indicadores$$, 'visitante não lê a tabela de indicadores');
select pg_temp.falha($$select public.recr_indicadores_lista('e000000a-0000-0000-0000-000000000000')$$, 'visitante não lista indicadores');
reset role;
insert into k select 'c1', c.id::text from recr_candidaturas c join recr_candidatos p on p.id = c.candidato_id where p.nome = 'Maria Souza' and c.empresa_id = :E;
insert into k select 'c2', c.id::text from recr_candidaturas c join recr_candidatos p on p.id = c.candidato_id where p.nome = 'Pedro Lima' and c.empresa_id = :E;
insert into k select 'c3', c.id::text from recr_candidaturas c join recr_candidatos p on p.id = c.candidato_id where p.nome = 'Carla Dias' and c.empresa_id = :E;
select pg_temp.ok((pg_temp.cdt('c1')).indicador_id = (select v::uuid from k where n = 'ind') and (pg_temp.cdt('c1')).origem = 'indicacao', 'a indicação fica na candidatura, com a origem');
select pg_temp.ok((pg_temp.cdt('c2')).indicador_id is null and (pg_temp.cdt('c2')).origem = 'linkedin', 'indicador inativo é ignorado e a inscrição vale');
select pg_temp.ok((pg_temp.cdt('c3')).indicador_id is null and (pg_temp.cdt('c3')).origem = 'cartaz', 'código inválido é ignorado e a inscrição vale');
select pg_temp.entrar(:RH);
select pg_temp.ok((select (x ->> 'candidatos')::int = 1 and (x ->> 'em_andamento')::int = 1 and (x ->> 'contratados')::int = 0 from jsonb_array_elements(public.recr_indicadores_lista(:E)) x where x ->> 'nome' = 'JOSÉ INDICADOR'), 'contagem por indicador');
select pg_temp.ok(public.recr_extras((select v::uuid from k where n = 'c1')) ->> 'indicador' = 'JOSÉ INDICADOR', 'a ficha mostra quem indicou');
select pg_temp.ok(public.recr_vaga_extras((select v::uuid from k where n = 'vaga')) -> (select v from k where n = 'c1') ->> 'indicador' = 'JOSÉ INDICADOR', 'a lista da vaga mostra quem indicou');

-- 4) o gestor só vê o que o RH mandou para ele
select pg_temp.entrar(:CMP);
select pg_temp.ok(public.recr_gestor_tem(:E), 'é gestor de uma vaga aberta');
select pg_temp.ok(not public.recr_ve(:E), 'o gestor continua sem a tela do RH');
select pg_temp.ok(jsonb_array_length(public.recr_gestor_fila(:E) -> 'candidatos') = 0, 'fila vazia antes de o RH mandar');
select pg_temp.ok(not public.recr_gestor_de((select v::uuid from k where n = 'c1')), 'candidato ainda na triagem: o gestor não vê');
select pg_temp.falha($$select public.recr_gestor_candidatura((select v::uuid from k where n = 'c1'))$$, 'ficha antes da etapa do gestor');
select pg_temp.falha($$select public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":4,"seg":5},"recomendacao":"avancar","parecer":"Bom candidato."}')$$, 'avaliar antes da etapa do gestor');
select pg_temp.ok(not public._recr_arquivo_pode('e000000a-0000-0000-0000-000000000000/' || (pg_temp.cdt('c1')).candidato_id || '/1.pdf', false), 'currículo antes da etapa do gestor');
select pg_temp.entrar(:RH);
select public.recr_mover((select v::uuid from k where n = 'c1'), pg_temp.etapa('Avaliação do gestor'), null, false);
select pg_temp.ok(pg_temp.notifs(:CMP) = 1, 'o gestor é avisado quando o candidato chega');
select pg_temp.ok(pg_temp.notifs(:RH) = 0, 'quem moveu não recebe aviso');
select pg_temp.entrar(:CMP);
select pg_temp.ok(public.recr_gestor_de((select v::uuid from k where n = 'c1')) and not public.recr_gestor_de((select v::uuid from k where n = 'c2')), 'só o candidato na etapa do gestor');
select pg_temp.ok((select count(*) = 1 and bool_and(x ->> 'nome' = 'Maria Souza' and not (x ->> 'avaliada')::boolean) from jsonb_array_elements(public.recr_gestor_fila(:E) -> 'candidatos') x), 'fila com um candidato');
create temp table g1 as select public.recr_gestor_candidatura((select v::uuid from k where n = 'c1')) as r;
select pg_temp.ok((select r -> 'candidato' ->> 'nome' = 'Maria Souza' and not (r -> 'candidato') ? 'telefone' and not (r -> 'candidato') ? 'email' and not (r -> 'candidato') ? 'pretensao' from g1), 'ficha do gestor sem contato nem pretensão');
select pg_temp.ok((select jsonb_array_length(r -> 'vaga' -> 'roteiro') = 2 and r -> 'minha' is null or r ->> 'minha' is null from g1), 'ficha traz o roteiro');
select pg_temp.ok(public._recr_arquivo_pode('e000000a-0000-0000-0000-000000000000/' || (pg_temp.cdt('c1')).candidato_id || '/1.pdf', false), 'o gestor abre o currículo de quem está com ele');
select pg_temp.ok(not public._recr_arquivo_pode('e000000a-0000-0000-0000-000000000000/' || (pg_temp.cdt('c2')).candidato_id || '/1.pdf', false), 'e não o dos outros');
select pg_temp.ok(not public._recr_arquivo_pode('e000000a-0000-0000-0000-000000000000/' || (pg_temp.cdt('c1')).candidato_id || '/1.pdf', true), 'o gestor não grava nem apaga arquivo');
select pg_temp.falha($$select public.recr_candidatura((select v::uuid from k where n = 'c1'))$$, 'o gestor não abre a ficha completa do RH');
select pg_temp.falha($$select public.recr_mover((select v::uuid from k where n = 'c1'), pg_temp.etapa('contratado'), null, false)$$, 'o gestor não muda a etapa');
select pg_temp.falha($$select public.recr_extras((select v::uuid from k where n = 'c1'))$$, 'o gestor não lê os extras do RH');
select pg_temp.falha($$select count(*) from recr_avaliacoes$$, 'ninguém lê a tabela direto');

-- 5) a avaliação
select pg_temp.falha($$select public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":4},"recomendacao":"avancar","parecer":"Bom candidato."}')$$, 'falta a nota de um critério');
select pg_temp.falha($$select public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":4,"seg":6},"recomendacao":"avancar","parecer":"Bom candidato."}')$$, 'nota fora da faixa');
select pg_temp.falha($$select public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":4,"seg":"x"},"recomendacao":"avancar","parecer":"Bom candidato."}')$$, 'nota que não é número');
select pg_temp.falha($$select public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":4,"seg":5},"recomendacao":"contratar","parecer":"Bom candidato."}')$$, 'recomendação fora da lista');
select pg_temp.falha($$select public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":4,"seg":5},"recomendacao":"avancar","parecer":"ok"}')$$, 'parecer curto');
select pg_temp.ok((public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":4,"seg":5},"recomendacao":"avancar","parecer":"Domina a máquina e respeita os procedimentos."}') ->> 'media')::numeric = 4.5, 'média dos critérios');
select public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":3,"seg":5},"recomendacao":"duvida","parecer":"Revendo: faltou prática em troca de matriz."}');
select pg_temp.ok((select (x ->> 'avaliada')::boolean and (x ->> 'media')::numeric = 4 and x ->> 'recomendacao' = 'duvida' from jsonb_array_elements(public.recr_gestor_fila(:E) -> 'candidatos') x), 'avaliar de novo corrige a mesma avaliação');
select pg_temp.entrar(:OUT);
select pg_temp.ok(not public.recr_gestor_de((select v::uuid from k where n = 'c1')) and not public.recr_gestor_tem(:E), 'outra empresa não é gestor');
select pg_temp.falha($$select public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":4,"seg":5},"recomendacao":"avancar","parecer":"Bom candidato."}')$$, 'outra empresa não avalia');
select pg_temp.falha($$select public.recr_gestor_candidatura((select v::uuid from k where n = 'c1'))$$, 'outra empresa não vê a ficha do gestor');
select pg_temp.ok(jsonb_array_length(public.recr_gestor_fila(:E) -> 'candidatos') = 0, 'outra empresa: fila vazia');
select pg_temp.entrar(:LEI);
select pg_temp.falha($$select public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":4,"seg":5},"recomendacao":"avancar","parecer":"Bom candidato."}')$$, 'leitura do RH não avalia');
select pg_temp.entrar(:RH);
select public.recr_avaliar((select v::uuid from k where n = 'c1'), '{"notas":{"tec":5,"seg":5},"recomendacao":"avancar","parecer":"Entrevista do RH: boa comunicação."}');
create temp table x1 as select public.recr_extras((select v::uuid from k where n = 'c1')) as r;
select pg_temp.ok((select jsonb_array_length(r -> 'avaliacoes') = 2 from x1), 'a ficha do RH mostra as duas avaliações');
select pg_temp.ok((select count(*) = 1 from x1, jsonb_array_elements(r -> 'avaliacoes') a where a ->> 'papel' = 'gestor' and (a ->> 'media')::numeric = 4 and not (a ->> 'minha')::boolean), 'a do gestor, com a média');
select pg_temp.ok((public.recr_vaga_extras((select v::uuid from k where n = 'vaga')) -> (select v from k where n = 'c1') -> 'gestor' ->> 'recomendacao') = 'duvida', 'a lista da vaga mostra a recomendação do gestor');
-- vaga sem roteiro: nota geral
insert into k select 'vaga2', public.recr_vaga_salvar(:E, null, '{"titulo":"Auxiliar","requisitos":[{"id":"r1","texto":"Organização","tipo":"obrigatorio","peso":3}]}')::text;
insert into k select 'c4', (public.recr_candidato_manual(:E, (select v::uuid from k where n = 'vaga2'), '{"nome":"Rui Alves","telefone":"81999990004","escolaridade":"medio","turnos":["manha"]}', '{}') ->> 'candidatura');
select pg_temp.falha($$select public.recr_avaliar((select v::uuid from k where n = 'c4'), '{"recomendacao":"avancar","parecer":"Bom candidato."}')$$, 'sem roteiro: exige a nota geral');
select pg_temp.ok((public.recr_avaliar((select v::uuid from k where n = 'c4'), '{"nota_geral":4,"recomendacao":"avancar","parecer":"Bom candidato."}') ->> 'media')::numeric = 4, 'sem roteiro: nota geral');
-- tirar da etapa do gestor fecha o acesso dele
select public.recr_mover((select v::uuid from k where n = 'c1'), pg_temp.etapa('Proposta'), null, false);
select pg_temp.entrar(:CMP);
select pg_temp.ok(not public.recr_gestor_de((select v::uuid from k where n = 'c1')), 'saiu da etapa do gestor: acesso fechado');
select pg_temp.falha($$select public.recr_gestor_candidatura((select v::uuid from k where n = 'c1'))$$, 'ficha fechada depois da etapa');

-- 6) etapa do gestor: só o administrador marca
select pg_temp.entrar(:RH);
select pg_temp.falha($$select public.recr_etapa_gestor(pg_temp.etapa('Entrevista'), true)$$, 'RH que não é administrador não marca etapa do gestor');
select pg_temp.entrar(:ADM);
select pg_temp.falha($$select public.recr_etapa_gestor(pg_temp.etapa('contratado'), true)$$, 'etapa de desfecho não é do gestor');
select public.recr_etapa_gestor(pg_temp.etapa('Entrevista'), true);
select pg_temp.ok((select count(*) = 2 from jsonb_array_elements(public.recr_configurar(:E) -> 'etapas') x where (x ->> 'gestor')::boolean), 'duas etapas do gestor');
select public.recr_etapa_gestor(pg_temp.etapa('Entrevista'), false);

-- 7) entrevistas
reset role; delete from email_fila where codigo = 'recrutamento_aviso'; delete from wa_fila where codigo = 'recrutamento_aviso';
select pg_temp.entrar(:LEI);
select pg_temp.falha($$select public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), null, jsonb_build_object('quando', now() + interval '2 days'))$$, 'leitura não marca entrevista');
select pg_temp.entrar(:CMP);
select pg_temp.falha($$select public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), null, jsonb_build_object('quando', now() + interval '2 days'))$$, 'o gestor não marca entrevista');
select pg_temp.entrar(:RH);
select pg_temp.falha($$select public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), null, '{}')$$, 'sem data');
select pg_temp.falha($$select public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), null, jsonb_build_object('quando', now() - interval '2 days'))$$, 'data passada');
select pg_temp.falha($$select public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), null, jsonb_build_object('quando', now() + interval '2 days', 'modo', 'carta'))$$, 'modo inválido');
select pg_temp.falha($$select public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), null, jsonb_build_object('quando', now() + interval '2 days', 'duracao', 5))$$, 'duração fora da faixa');
select pg_temp.falha($$select public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), null, jsonb_build_object('quando', now() + interval '2 days', 'entrevistador', 'b0000000-0000-0000-0000-00000000000b'))$$, 'entrevistador de outra empresa');
delete from k where n = 'x'; 
insert into k select 'e1', public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), null, jsonb_build_object('quando', '2030-03-10T14:30:00-03:00', 'modo', 'presencial', 'local', 'Portaria da fábrica', 'entrevistador', :CMP), true)::text;
select pg_temp.ok(pg_temp.fila_email((select v::uuid from k where n = 'c1')) = 1 and pg_temp.fila_wa((select v::uuid from k where n = 'c1')) = 1, 'o candidato é avisado por e-mail e WhatsApp');
select pg_temp.ok(pg_temp.notifs(:CMP) = 2, 'o entrevistador é avisado');
create temp table x2 as select public.recr_extras((select v::uuid from k where n = 'c1')) as r;
select pg_temp.ok((select r -> 'entrevistas' -> 0 ->> 'situacao' = 'agendada' and (r -> 'entrevistas' -> 0 ->> 'avisado')::boolean and r -> 'entrevistas' -> 0 ->> 'local' = 'Portaria da fábrica' from x2), 'entrevista na ficha, com o aviso registrado');
reset role;
select pg_temp.ok((select campos ->> 'mensagem' like '%10/03/2030 às 14:30, presencial. Local: Portaria da fábrica.' from email_fila where ref_id = (select v::uuid from k where n = 'c1') and codigo = 'recrutamento_aviso'), 'texto do aviso com data, hora e local');
select pg_temp.entrar(:RH);
select public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), (select v::uuid from k where n = 'e1'), jsonb_build_object('quando', '2030-03-10T14:30:00-03:00', 'modo', 'presencial', 'local', 'Portaria da fábrica', 'entrevistador', :CMP, 'obs', 'levar documento'), true);
select pg_temp.ok(pg_temp.fila_email((select v::uuid from k where n = 'c1')) = 1, 'mudar só a observação não avisa de novo');
select public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), (select v::uuid from k where n = 'e1'), jsonb_build_object('quando', '2030-03-11T09:00:00-03:00', 'modo', 'video', 'local', 'https://exemplo.com/sala', 'entrevistador', :CMP), true);
select pg_temp.ok(pg_temp.fila_email((select v::uuid from k where n = 'c1')) = 2, 'remarcar avisa de novo');
select pg_temp.ok((select count(*) = 1 from jsonb_array_elements(public.recr_agenda(:E, '2030-03-01', '2030-03-31')) x where x ->> 'candidato' = 'Maria Souza' and x ->> 'modo' = 'video'), 'agenda do período');
select pg_temp.ok(jsonb_array_length(public.recr_agenda(:E, '2030-04-01', '2030-04-30')) = 0, 'fora do período não aparece');
select pg_temp.ok(public.recr_vaga_extras((select v::uuid from k where n = 'vaga')) -> (select v from k where n = 'c1') ? 'entrevista', 'a lista da vaga mostra a próxima entrevista');
select pg_temp.entrar(:CMP);
select pg_temp.ok((select count(*) = 1 from jsonb_array_elements(public.recr_gestor_fila(:E) -> 'entrevistas') x where x ->> 'candidato' = 'Maria Souza'), 'o entrevistador vê a entrevista dele');
select pg_temp.falha($$select public.recr_agenda('e000000a-0000-0000-0000-000000000000')$$, 'o gestor não vê a agenda inteira do RH');
select pg_temp.falha($$select public.recr_entrevista_situacao((select v::uuid from k where n = 'e1'), 'cancelada')$$, 'o entrevistador não cancela');
select pg_temp.falha($$select public.recr_entrevista_situacao((select v::uuid from k where n = 'e1'), 'adiada')$$, 'situação fora da lista');
select public.recr_entrevista_situacao((select v::uuid from k where n = 'e1'), 'realizada', 'Compareceu no horário.');
select pg_temp.entrar(:OUT);
select pg_temp.falha($$select public.recr_entrevista_situacao((select v::uuid from k where n = 'e1'), 'faltou')$$, 'outra empresa não muda a entrevista');
select pg_temp.falha($$select public.recr_agenda('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa não vê a agenda');
select pg_temp.entrar(:RH);
select pg_temp.falha($$select public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), (select v::uuid from k where n = 'e1'), jsonb_build_object('quando', '2030-03-12T09:00:00-03:00'), false)$$, 'entrevista realizada não é alterada');
insert into k select 'e2', public.recr_entrevista_salvar((select v::uuid from k where n = 'c1'), null, jsonb_build_object('quando', '2030-03-20T10:00:00-03:00', 'modo', 'telefone'), false)::text;
select pg_temp.ok(pg_temp.fila_email((select v::uuid from k where n = 'c1')) = 2, 'sem marcar o aviso, não avisa');
select public.recr_entrevista_situacao((select v::uuid from k where n = 'e2'), 'cancelada', 'Vaga suspensa', true);
select pg_temp.ok(pg_temp.fila_email((select v::uuid from k where n = 'c1')) = 3, 'cancelar com aviso avisa o candidato');

-- 8) sem login, só a inscrição com indicação entrou na lista de funções abertas
reset role;
select pg_temp.ok((select count(*) = 0 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname ~ '^_?recr_' and p.proname not in ('recr_pub_abrir', 'recr_pub_vaga', 'recr_pub_inscrever', 'recr_pub_inscrever_ind')
  and has_function_privilege('anon', p.oid, 'execute')), 'nenhuma outra função do recrutamento aberta sem login');
select pg_temp.ok((select count(*) = 0 from information_schema.role_table_grants where table_schema = 'public' and table_name in ('recr_indicadores', 'recr_avaliacoes', 'recr_entrevistas') and grantee in ('anon', 'authenticated')), 'tabelas novas sem permissão direta');
-- excluir a ficha leva junto avaliações e entrevistas
select pg_temp.entrar(:RH);
select public.recr_candidato_excluir((pg_temp.cdt('c1')).candidato_id);
reset role;
select pg_temp.ok((select count(*) = 0 from recr_entrevistas where empresa_id = :E) and (select count(*) = 1 from recr_avaliacoes where empresa_id = :E), 'excluir a ficha apaga as entrevistas e as avaliações dela');

delete from notificacoes where tipo = 'recrutamento'; delete from email_fila where codigo = 'recrutamento_aviso'; delete from wa_fila where codigo = 'recrutamento_aviso';
delete from recr_candidatos where empresa_id = :E; delete from recr_vagas where empresa_id = :E; delete from recr_indicadores where empresa_id = :E; delete from recr_etapas where empresa_id = :E; delete from recr_config where empresa_id = :E;
delete from rh_colaboradores where id in ('c2150000-0000-0000-0000-000000000001', 'c2150000-0000-0000-0000-000000000002', 'c2150000-0000-0000-0000-000000000003');
update membros set areas = null where empresa_id = :E and user_id in (:RH, :LEI);
\o
select 'ck ok';
