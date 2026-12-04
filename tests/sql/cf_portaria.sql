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
-- Portaria, etapa 1 (SQL 210): perfil portaria, veículos e pessoas, protocolos, saída de material, parâmetros
\set E '''e000000a-0000-0000-0000-000000000000'''
\set A '''a0000000-0000-0000-0000-00000000000a'''
\set F '''d0000000-0000-0000-0000-00000000000d'''
\set B '''b0000000-0000-0000-0000-00000000000b'''
\set P '''da100000-0000-0000-0000-0000000000a1'''
reset role;
create temp table tk (k text primary key, id uuid); grant all on tk to authenticated;
create function pg_temp.ac(p text) returns port_acessos language sql security definer as $$ select a.* from port_acessos a where a.id = (select id from tk where k = p) $$;
create function pg_temp.pr(p text) returns port_protocolos language sql security definer as $$ select a.* from port_protocolos a where a.id = (select id from tk where k = p) $$;
create function pg_temp.sa(p text) returns port_saidas language sql security definer as $$ select a.* from port_saidas a where a.id = (select id from tk where k = p) $$;
create function pg_temp.avisos(p uuid) returns int language sql security definer as $$ select count(*)::int from notificacoes where tipo = 'portaria' and user_id = p $$;
grant execute on all functions in schema pg_temp to authenticated;
delete from notificacoes where tipo = 'portaria';
insert into auth.users(id, email) values (:P, 'porteiro-da1@exemplo.com');
insert into membros(empresa_id, user_id, papel, nome) values (:E, :P, 'portaria', 'Porteiro Teste');
insert into nfe_notas(id, empresa_id, chave, numero, emissao, tipo, emissao_propria, situacao, finalidade, dest_doc, v_nf) values
  ('da100000-0000-0000-0000-0000000000d1', :E, 'PORTDA1', 98801, current_date, 'saida', true, 'autorizada', '1', '77000000000101', 900);

-- 1) o porteiro não é membro pleno: não lê o financeiro, e opera a portaria
select pg_temp.entrar(:P);
select pg_temp.ok(not public.is_membro(:E), 'porteiro não é membro pleno');
select pg_temp.ok((select count(*) from lancamentos where empresa_id = :E) = 0, 'porteiro não lê lançamentos');
select pg_temp.ok(public.port_opera(:E) and public.port_ve(:E) and not public.port_autoriza(:E) and not public.port_cancela(:E), 'porteiro opera, não autoriza nem cancela');
select pg_temp.ok((public.port_configurar(:E) ->> 'opera')::boolean and not (public.port_configurar(:E) ->> 'admin')::boolean, 'parâmetros para a tela');
select pg_temp.ok((select count(*) from port_destinatarios(:E) where user_id = :A) = 1 and (select count(*) from port_destinatarios(:E) where user_id = :P) = 0, 'lista de destinatários sem o porteiro');
select pg_temp.falha($$select public.port_config_salvar('e000000a-0000-0000-0000-000000000000', '{"retroativo_horas":1}')$$, 'porteiro não altera parâmetros');

-- 2) veículo: entrada, placa normalizada, aviso ao destinatário, não duplica placa em aberto, saída
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', '{"tipo":"veiculo","categoria":"descarga","pessoa_nome":"José","pessoa_documento":"123","destino_setor":"Almoxarifado"}')$$, 'veículo sem placa');
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', '{"tipo":"veiculo","categoria":"descarga","placa":"abc-1d23","pessoa_nome":"José","destino_setor":"Almoxarifado"}')$$, 'sem documento (parâmetro exige)');
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', '{"tipo":"veiculo","categoria":"descarga","placa":"abc-1d23","pessoa_nome":"José","pessoa_documento":"123"}')$$, 'sem destino (parâmetro exige)');
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', '{"tipo":"veiculo","categoria":"descarga","placa":"abc-1d23","pessoa_nome":"José","pessoa_documento":"123","destino_setor":"Setor Inventado"}')$$, 'setor fora da lista');
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', '{"tipo":"veiculo","categoria":"descarga","placa":"abc-1d23","pessoa_nome":"José","pessoa_documento":"123","destino_setor":"Almoxarifado","destino_user":"b0000000-0000-0000-0000-00000000000b"}')$$, 'destinatário de outra empresa');
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', jsonb_build_object('tipo','veiculo','categoria','descarga','placa','abc1d23','pessoa_nome','José','pessoa_documento','123','destino_setor','Almoxarifado','quando', now() + interval '2 hours'))$$, 'hora no futuro');
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', jsonb_build_object('tipo','veiculo','categoria','descarga','placa','abc1d23','pessoa_nome','José','pessoa_documento','123','destino_setor','Almoxarifado','quando', now() - interval '3 days'))$$, 'hora além do retroativo');
insert into tk select 'v1', public.port_acesso_abrir(:E, jsonb_build_object('tipo', 'veiculo', 'categoria', 'descarga', 'placa', 'abc-1d23', 'veiculo', 'Truck branco', 'pessoa_nome', 'José da Silva',
  'pessoa_documento', '12345678900', 'empresa_origem', 'Transportes Exemplo', 'destino_setor', 'Almoxarifado', 'destino_user', 'a0000000-0000-0000-0000-00000000000a', 'documento_ref', 'NF 123', 'quando', now() - interval '1 hour'));
select pg_temp.ok((pg_temp.ac('v1')).placa = 'ABC1D23' and (pg_temp.ac('v1')).situacao = 'dentro' and (pg_temp.ac('v1')).numero = 1 and (pg_temp.ac('v1')).aberto_por_nome = 'Porteiro Teste'
  and (pg_temp.ac('v1')).destino_nome is not null and (pg_temp.ac('v1')).entrada_em < now() - interval '50 minutes', 'entrada do veículo');
select pg_temp.ok(pg_temp.avisos(:A) = 1, 'aviso ao destinatário');
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', '{"tipo":"veiculo","categoria":"carga","placa":"ABC1D23","pessoa_nome":"Outro","pessoa_documento":"9","destino_setor":"Expedição"}')$$, 'placa já em aberto');
select pg_temp.ok((public.port_sugerir(:E, 'abc1d23') ->> 'pessoa_nome') = 'José da Silva' and (public.port_sugerir(:E, 'abc1d23') ->> 'vezes')::int = 1 and public.port_sugerir(:E, 'zzz9z99') is null, 'sugestão pela placa');
select pg_temp.falha($$select public.port_acesso_fechar((select id from tk where k = 'v1'), jsonb_build_object('quando', now() - interval '2 hours'))$$, 'saída antes da entrada');
select public.port_acesso_fechar((select id from tk where k = 'v1'), '{"obs":"descarregou tudo"}');
select pg_temp.ok((pg_temp.ac('v1')).situacao = 'encerrado' and (pg_temp.ac('v1')).saida_em is not null and (pg_temp.ac('v1')).fechado_por_nome = 'Porteiro Teste', 'saída do veículo');
select pg_temp.falha($$select public.port_acesso_fechar((select id from tk where k = 'v1'))$$, 'fechar duas vezes');

-- 3) visitante a pé e veículo próprio (sai e retorna, com quilometragem)
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', '{"tipo":"pessoa","categoria":"descarga","pessoa_nome":"Ana","pessoa_documento":"1","destino_setor":"RH"}')$$, 'pessoa com categoria de veículo');
insert into tk select 'p1', public.port_acesso_abrir(:E, '{"tipo":"pessoa","categoria":"visitante","pessoa_nome":"Ana Visitante","pessoa_documento":"RG 1","destino_nome":"Sr. Fulano","acompanhantes":2,"cracha":"V-07"}');
select pg_temp.ok((pg_temp.ac('p1')).placa is null and (pg_temp.ac('p1')).situacao = 'dentro' and (pg_temp.ac('p1')).numero = 2, 'visitante a pé');
insert into tk select 'o1', public.port_acesso_abrir(:E, '{"tipo":"veiculo","categoria":"proprio","placa":"QQQ1A11","pessoa_nome":"Motorista da casa","km":1000}');
select pg_temp.ok((pg_temp.ac('o1')).situacao = 'fora' and (pg_temp.ac('o1')).saida_em is not null and (pg_temp.ac('o1')).entrada_em is null and (pg_temp.ac('o1')).km_saida = 1000, 'veículo próprio saiu');
select pg_temp.falha($$select public.port_acesso_fechar((select id from tk where k = 'o1'), '{"km":900}')$$, 'quilometragem do retorno menor');
select public.port_acesso_fechar((select id from tk where k = 'o1'), '{"km":1085.5}');
select pg_temp.ok((pg_temp.ac('o1')).situacao = 'encerrado' and (pg_temp.ac('o1')).entrada_em is not null and (pg_temp.ac('o1')).km_retorno = 1085.5, 'veículo próprio retornou');

-- 4) documentos e encomendas: protocolo, aviso, baixa
select pg_temp.falha($$select public.port_protocolo_receber('e000000a-0000-0000-0000-000000000000', '{"tipo":"Tipo Inventado","remetente":"Correios","destino_setor":"Financeiro"}')$$, 'tipo fora da lista');
select pg_temp.falha($$select public.port_protocolo_receber('e000000a-0000-0000-0000-000000000000', '{"tipo":"Boleto","remetente":"Banco"}')$$, 'protocolo sem destino');
insert into tk select 'd1', public.port_protocolo_receber(:E, '{"tipo":"Encomenda","remetente":"Fornecedor Exemplo","entregador":"Transportadora X","referencia":"AR123","volumes":2,"destino_setor":"Financeiro","destino_user":"d0000000-0000-0000-0000-00000000000d"}');
select pg_temp.ok((pg_temp.pr('d1')).situacao = 'aguardando' and (pg_temp.pr('d1')).numero = 1 and (pg_temp.pr('d1')).volumes = 2 and pg_temp.avisos(:F) = 1, 'protocolo recebido e avisado');
select pg_temp.falha($$select public.port_protocolo_baixar((select id from tk where k = 'd1'), null)$$, 'baixa sem dizer quem retirou');
select pg_temp.falha($$select public.port_protocolo_baixar((select id from tk where k = 'd1'), null, true, null)$$, 'devolução sem motivo');
select public.port_protocolo_baixar((select id from tk where k = 'd1'), 'Maria do Financeiro');
select pg_temp.ok((pg_temp.pr('d1')).situacao = 'entregue' and (pg_temp.pr('d1')).baixa_para = 'Maria do Financeiro' and (pg_temp.pr('d1')).baixa_em is not null, 'protocolo entregue');
select pg_temp.falha($$select public.port_protocolo_baixar((select id from tk where k = 'd1'), 'Outra')$$, 'baixa duas vezes');
insert into tk select 'd2', public.port_protocolo_receber(:E, '{"tipo":"Correspondência","remetente":"Cartório","destino_nome":"Diretoria"}');
select public.port_protocolo_baixar((select id from tk where k = 'd2'), null, true, 'destinatário desconhecido');
select pg_temp.ok((pg_temp.pr('d2')).situacao = 'devolvido', 'protocolo devolvido ao remetente');

-- 5) saída de material: com nota (confere com a nota da plataforma), sem nota só com autorização
select pg_temp.falha($$select public.port_saida_liberar('e000000a-0000-0000-0000-000000000000', '{"descricao":"2 motores","portador_nome":"Carlos"}')$$, 'sem nota e sem autorização');
select pg_temp.falha($$select public.port_saida_liberar('e000000a-0000-0000-0000-000000000000', '{"nota_numero":"98801","descricao":"bobinas"}')$$, 'saída sem portador');
insert into tk select 's1', public.port_saida_liberar(:E, '{"nota_numero":"98.801","descricao":"10 bobinas","portador_nome":"Carlos Motorista","portador_documento":"555","placa":"abc1d23"}');
select pg_temp.ok((pg_temp.sa('s1')).situacao = 'saiu' and (pg_temp.sa('s1')).origem = 'nota' and (pg_temp.sa('s1')).nota_id = 'da100000-0000-0000-0000-0000000000d1' and (pg_temp.sa('s1')).placa = 'ABC1D23', 'saída com nota conferida');
insert into tk select 's2', public.port_saida_liberar(:E, '{"nota_numero":"555000","descricao":"caixas","portador_nome":"Carlos"}');
select pg_temp.ok((pg_temp.sa('s2')).nota_id is null and (pg_temp.sa('s2')).nota_numero = '555000', 'nota não encontrada na plataforma: sai, sem vínculo');
select pg_temp.falha($$select public.port_saida_autorizar('e000000a-0000-0000-0000-000000000000', '{"descricao":"motor","motivo":"conserto"}')$$, 'porteiro não autoriza');
select pg_temp.entrar(:F);
select pg_temp.falha($$select public.port_saida_autorizar('e000000a-0000-0000-0000-000000000000', '{"descricao":"motor"}')$$, 'autorização sem motivo');
insert into tk select 's3', public.port_saida_autorizar(:E, jsonb_build_object('descricao', 'Motor da extrusora 2', 'quantidade', '1 peça', 'destino', 'Oficina Exemplo', 'motivo', 'Conserto', 'retorna', true, 'previsao_retorno', current_date - 1));
select pg_temp.ok((pg_temp.sa('s3')).situacao = 'autorizada' and (pg_temp.sa('s3')).retorna and pg_temp.avisos(:P) = 1, 'autorizada e portaria avisada');
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', '{"tipo":"pessoa","categoria":"visitante","pessoa_nome":"X Y","pessoa_documento":"1","destino_setor":"RH"}')$$, 'financeiro consulta, não opera');
select pg_temp.ok((select count(*) from port_acessos where empresa_id = :E) = 3 and (public.port_painel(:E) ->> 'saidas_autorizadas')::int = 1, 'financeiro consulta a portaria');
select pg_temp.entrar(:P);
select pg_temp.falha($$select public.port_saida_liberar('e000000a-0000-0000-0000-000000000000', jsonb_build_object('id', gen_random_uuid(), 'portador_nome', 'Zé'))$$, 'autorização inexistente');
select public.port_saida_liberar(:E, jsonb_build_object('id', (select id from tk where k = 's3'), 'portador_nome', 'Zé da Oficina', 'portador_documento', '777'));
select pg_temp.ok((pg_temp.sa('s3')).situacao = 'saiu' and (pg_temp.sa('s3')).portador_nome = 'Zé da Oficina', 'autorização liberada');
select pg_temp.falha($$select public.port_saida_liberar('e000000a-0000-0000-0000-000000000000', jsonb_build_object('id', (select id from tk where k = 's3'), 'portador_nome', 'Zé'))$$, 'autorização usada duas vezes');
select pg_temp.ok((public.port_painel(:E) ->> 'retornos_pendentes')::int = 1 and (public.port_painel(:E) ->> 'retornos_atrasados')::int = 1 and (public.port_painel(:E) ->> 'pessoas_dentro')::int = 3
  and (public.port_painel(:E) ->> 'veiculos_dentro')::int = 0 and (public.port_painel(:E) ->> 'protocolos_aguardando')::int = 0, 'painel');
select pg_temp.falha($$select public.port_saida_retorno((select id from tk where k = 's1'))$$, 'retorno de saída que não retorna');
select public.port_saida_retorno((select id from tk where k = 's3'), 'voltou consertado');
select pg_temp.ok((pg_temp.sa('s3')).situacao = 'retornou' and pg_temp.avisos(:F) = 2, 'retorno registrado e quem autorizou avisado');

-- 6) cancelar: só quem o parâmetro permite, com motivo; quem autoriza cancela a própria autorização pendente
select pg_temp.falha($$select public.port_cancelar('acesso', (select id from tk where k = 'p1'), 'lançado errado')$$, 'porteiro não cancela (padrão)');
select pg_temp.entrar(:F);
insert into tk select 's4', public.port_saida_autorizar(:E, '{"descricao":"Palete","motivo":"Empréstimo"}');
select public.port_cancelar('saida', (select id from tk where k = 's4'), 'não vai mais sair');
select pg_temp.ok((pg_temp.sa('s4')).situacao = 'cancelada', 'quem autoriza cancela a autorização pendente');
select pg_temp.falha($$select public.port_cancelar('acesso', (select id from tk where k = 'p1'), 'lançado errado')$$, 'financeiro não cancela acesso (padrão)');
select pg_temp.entrar(:A);
select pg_temp.falha($$select public.port_cancelar('acesso', (select id from tk where k = 'p1'), 'x')$$, 'cancelar sem motivo');
select public.port_cancelar('acesso', (select id from tk where k = 'p1'), 'lançado em duplicidade');
select pg_temp.ok((pg_temp.ac('p1')).situacao = 'cancelado' and (pg_temp.ac('p1')).cancelado_motivo = 'lançado em duplicidade', 'administrador cancela');
select pg_temp.falha($$select public.port_cancelar('acesso', (select id from tk where k = 'p1'), 'de novo, outra vez')$$, 'cancelar duas vezes');

-- 7) parâmetros: só administrador; o administrador nunca fica de fora; mudam a regra na hora
select pg_temp.falha($$select public.port_config_salvar('e000000a-0000-0000-0000-000000000000', '{"opera_papeis":["vendas"]}')$$, 'perfil não permitido para operar');
select pg_temp.falha($$select public.port_config_salvar('e000000a-0000-0000-0000-000000000000', '{"setores":[]}')$$, 'sem setores');
select public.port_config_salvar(:E, '{"opera_papeis":["portaria"],"cancela_papeis":["portaria"],"exigir_documento":false,"saida_exige_autorizacao":false,"setores":["Financeiro","Portão 2"],"tipos_documento":["Boleto","Malote"],"retroativo_horas":2,"horas_alerta_permanencia":1}');
select pg_temp.ok((select 'admin' = any(opera_papeis) and 'admin' = any(cancela_papeis) and setores = '{Financeiro,"Portão 2"}' and tipos_documento = '{Boleto,Malote}' and retroativo_horas = 2 from port_config where empresa_id = :E), 'parâmetros salvos, administrador mantido');
select pg_temp.entrar(:P);
insert into tk select 'p2', public.port_acesso_abrir(:E, '{"tipo":"pessoa","categoria":"prestador","pessoa_nome":"Sem Documento","destino_setor":"Portão 2"}');
select pg_temp.ok((pg_temp.ac('p2')).situacao = 'dentro', 'documento deixou de ser obrigatório');
insert into tk select 's5', public.port_saida_liberar(:E, '{"descricao":"sucata","portador_nome":"Coletor","autorizado_por":"Sr. Gerente"}');
select pg_temp.ok((pg_temp.sa('s5')).origem = 'autorizacao' and (pg_temp.sa('s5')).autorizada_por_nome = 'Sr. Gerente', 'saída sem nota liberada pelo parâmetro');
select public.port_cancelar('acesso', (select id from tk where k = 'p2'), 'teste de cancelamento');
select pg_temp.ok((pg_temp.ac('p2')).situacao = 'cancelado', 'porteiro passou a cancelar pelo parâmetro');
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', jsonb_build_object('tipo','pessoa','categoria','visitante','pessoa_nome','Tarde','destino_setor','Financeiro','quando', now() - interval '3 hours'))$$, 'retroativo reduzido pelo parâmetro');

-- 8) outra empresa: nada lê, nada grava
select pg_temp.entrar(:B);
select pg_temp.ok(not public.port_ve(:E) and not public.port_opera(:E) and not public.port_autoriza(:E) and not public.port_cancela(:E), 'outra empresa: sem permissão');
select pg_temp.ok((select count(*) from port_acessos where empresa_id = :E) = 0 and (select count(*) from port_protocolos where empresa_id = :E) = 0 and (select count(*) from port_saidas where empresa_id = :E) = 0
  and (select count(*) from port_config where empresa_id = :E) = 0, 'outra empresa: não lê');
select pg_temp.falha($$select public.port_painel('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: painel');
select pg_temp.falha($$select public.port_configurar('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: parâmetros');
select pg_temp.falha($$select * from public.port_destinatarios('e000000a-0000-0000-0000-000000000000')$$, 'outra empresa: destinatários');
select pg_temp.falha($$select public.port_sugerir('e000000a-0000-0000-0000-000000000000', 'ABC1D23')$$, 'outra empresa: sugestão');
select pg_temp.falha($$select public.port_acesso_abrir('e000000a-0000-0000-0000-000000000000', '{"tipo":"pessoa","categoria":"visitante","pessoa_nome":"Intruso","destino_setor":"Financeiro"}')$$, 'outra empresa: abrir');
select pg_temp.falha($$select public.port_acesso_fechar((select id from tk where k = 'p2'))$$, 'outra empresa: fechar');
select pg_temp.falha($$select public.port_protocolo_receber('e000000a-0000-0000-0000-000000000000', '{"tipo":"Boleto","remetente":"Banco","destino_setor":"Financeiro"}')$$, 'outra empresa: protocolo');
select pg_temp.falha($$select public.port_saida_autorizar('e000000a-0000-0000-0000-000000000000', '{"descricao":"motor","motivo":"conserto"}')$$, 'outra empresa: autorizar');
select pg_temp.falha($$select public.port_saida_liberar('e000000a-0000-0000-0000-000000000000', '{"descricao":"x y","portador_nome":"Zé"}')$$, 'outra empresa: liberar');
select pg_temp.falha($$select public.port_cancelar('saida', (select id from tk where k = 's5'), 'cancelando de fora')$$, 'outra empresa: cancelar');
select pg_temp.falha($$select public.port_config_salvar('e000000a-0000-0000-0000-000000000000', '{"retroativo_horas":1}')$$, 'outra empresa: salvar parâmetros');
select pg_temp.falha($$insert into port_acessos(empresa_id, numero, tipo, categoria, pessoa_nome, situacao) values ('e000000a-0000-0000-0000-000000000000', 99, 'pessoa', 'visitante', 'Direto', 'dentro')$$, 'gravação direta na tabela');

-- limpeza: devolve os parâmetros ao padrão para os outros testes
reset role;
delete from port_saidas where empresa_id = :E; delete from port_protocolos where empresa_id = :E; delete from port_acessos where empresa_id = :E;
delete from port_config where empresa_id = :E; delete from notificacoes where tipo = 'portaria';
delete from nfe_notas where id = 'da100000-0000-0000-0000-0000000000d1';
delete from membros where user_id = :P; delete from auth.users where id = :P;
