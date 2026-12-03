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
\set E '''e000000a-0000-0000-0000-000000000000'''
\set A '''a0000000-0000-0000-0000-00000000000a'''
\set F '''d0000000-0000-0000-0000-00000000000d'''
\set C '''f0000000-0000-0000-0000-00000000000f'''
\set L '''c0000000-0000-0000-0000-00000000000c'''
\set B '''b0000000-0000-0000-0000-00000000000b'''
\set V '''d7000000-0000-0000-0000-0000000000a1'''
reset role;
create temp table td (k text primary key, id uuid); grant all on td to authenticated;
create function pg_temp.dev(p text) returns pv_devolucoes language sql security definer as $$ select d.* from pv_devolucoes d where d.id = (select id from td where k = p) $$;
grant execute on all functions in schema pg_temp to authenticated;
delete from notificacoes where tipo = 'posvenda';
insert into auth.users(id, email) values (:V, 'vend-d7@exemplo.com');
insert into membros(empresa_id, user_id, papel) values (:E, :V, 'vendas');
insert into favorecidos(id, empresa_id, tipo, nome) values ('d7000000-0000-0000-0000-0000000000e1', :E, 'REPRESENTANTES', 'REP D7');
insert into comercial_vendedores(empresa_id, nome, representante_id, user_id) values (:E, 'Rep D7', 'd7000000-0000-0000-0000-0000000000e1', :V);
insert into favorecidos(id, empresa_id, tipo, nome, documento, representante_id) values
  ('d7000000-0000-0000-0000-0000000000f1', :E, 'CLIENTES', 'CLIENTE DA CARTEIRA D7', '77.000.000/0001-01', 'd7000000-0000-0000-0000-0000000000e1'),
  ('d7000000-0000-0000-0000-0000000000f2', :E, 'CLIENTES', 'CLIENTE DE OUTRO D7', '77.000.000/0002-02', null);
insert into nfe_notas(id, empresa_id, chave, numero, emissao, tipo, emissao_propria, situacao, finalidade, dest_doc, favorecido_id, v_nf) values
  ('d7000000-0000-0000-0000-0000000000d1', :E, 'PVD7A', 97701, current_date - 20, 'saida', true, 'autorizada', '1', '77000000000101', null, 1500),
  ('d7000000-0000-0000-0000-0000000000d2', :E, 'PVD7B', 97702, current_date - 10, 'saida', true, 'autorizada', '1', '77000000000202', 'd7000000-0000-0000-0000-0000000000f2', 800),
  ('d7000000-0000-0000-0000-0000000000d3', :E, 'PVD7C', 97703, current_date - 10, 'entrada', false, 'autorizada', '1', '77000000000101', null, 100);
insert into nfe_itens(id, empresa_id, nota_id, n_item, cprod, xprod, ucom, qcom, vuncom, vprod) values
  ('d7000000-0000-0000-0000-000000000011', :E, 'd7000000-0000-0000-0000-0000000000d1', 1, 'BOB-01', 'Bobina PEBD 40 micras', 'KG', 100, 10, 1000),
  ('d7000000-0000-0000-0000-000000000012', :E, 'd7000000-0000-0000-0000-0000000000d1', 2, 'SAC-02', 'Saco 30x40', 'MIL', 5, 100, 500),
  ('d7000000-0000-0000-0000-000000000021', :E, 'd7000000-0000-0000-0000-0000000000d2', 1, 'BOB-01', 'Bobina PEBD 40 micras', 'KG', 80, 10, 800);

-- parâmetros: só administrador ou diretor; o administrador sempre autoriza
select pg_temp.entrar(:F);
select pg_temp.falha($$select pv_config_salvar('e000000a-0000-0000-0000-000000000000', '{"motivos":[{"codigo":"x1","nome":"Teste"}]}')$$, 'financeiro não altera parâmetros');
select pg_temp.entrar(:B);
select pg_temp.falha($$select pv_config_salvar('e000000a-0000-0000-0000-000000000000', '{"motivos":[{"codigo":"x1","nome":"Teste"}]}')$$, 'outra empresa não altera parâmetros');
select pg_temp.entrar(:A);
select pg_temp.falha($$select pv_config_salvar('e000000a-0000-0000-0000-000000000000', '{"motivos":[]}')$$, 'sem motivos');
select pg_temp.falha($$select pv_config_salvar('e000000a-0000-0000-0000-000000000000', '{"motivos":[{"codigo":"A B","nome":"Teste"}]}')$$, 'código inválido');
select pg_temp.falha($$select pv_config_salvar('e000000a-0000-0000-0000-000000000000', '{"motivos":[{"codigo":"aa","nome":"Um"},{"codigo":"aa","nome":"Dois"}]}')$$, 'código repetido');
select pv_config_salvar(:E, '{"motivos":[{"codigo":"qualidade","nome":"Defeito ou qualidade do produto","qualidade":true},{"codigo":"avaria","nome":"Avaria no transporte"}],"prazo_analise_dias":2,"prazo_retorno_dias":10,"autoriza_papeis":["financeiro"],"valor_alcada":"1200"}');
select pg_temp.ok((select autoriza_papeis @> '{admin,financeiro}' and cardinality(autoriza_papeis) = 2 and valor_alcada = 1200 and prazo_analise_dias = 2 and jsonb_array_length(motivos) = 2 from pv_config where empresa_id = :E), 'parâmetros gravados, com o administrador sempre na lista');

-- itens da nota: o vendedor só enxerga a nota do cliente da carteira dele
select pg_temp.entrar(:V);
select pg_temp.ok((select jsonb_array_length(pv_nota_itens('d7000000-0000-0000-0000-0000000000d1') -> 'itens') = 2 and (pv_nota_itens('d7000000-0000-0000-0000-0000000000d1') ->> 'favorecido_id') = 'd7000000-0000-0000-0000-0000000000f1'), 'itens da nota, cliente achado pelo documento');
select pg_temp.falha($$select pv_nota_itens('d7000000-0000-0000-0000-0000000000d2')$$, 'vendedor não vê nota de cliente fora da carteira');
select pg_temp.falha($$select pv_nota_itens('d7000000-0000-0000-0000-0000000000d3')$$, 'nota de entrada não serve');

-- abrir: validações
select pg_temp.falha($$select pv_devolucao_abrir('e000000a-0000-0000-0000-000000000000', '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f2","motivo":"avaria","descricao":"cliente fora da carteira","itens":[{"descricao":"x","quantidade":1}]}')$$, 'vendedor não abre para cliente de outro');
select pg_temp.falha($$select pv_devolucao_abrir('e000000a-0000-0000-0000-000000000000', '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f1","motivo":"inexistente","descricao":"motivo fora da lista","itens":[{"descricao":"x","quantidade":1}]}')$$, 'motivo fora da lista');
select pg_temp.falha($$select pv_devolucao_abrir('e000000a-0000-0000-0000-000000000000', '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f1","motivo":"avaria","descricao":"curta","itens":[{"descricao":"x","quantidade":1}]}')$$, 'descrição curta');
select pg_temp.falha($$select pv_devolucao_abrir('e000000a-0000-0000-0000-000000000000', '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f1","motivo":"avaria","descricao":"sem nenhum item informado","itens":[]}')$$, 'sem itens');
select pg_temp.falha($$select pv_devolucao_abrir('e000000a-0000-0000-0000-000000000000', '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f1","nota_id":"d7000000-0000-0000-0000-0000000000d2","motivo":"avaria","descricao":"nota de outro cliente","itens":[{"nfe_item_id":"d7000000-0000-0000-0000-000000000021","quantidade":1}]}')$$, 'nota de outro cliente');
select pg_temp.falha($$select pv_devolucao_abrir('e000000a-0000-0000-0000-000000000000', '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f1","nota_id":"d7000000-0000-0000-0000-0000000000d1","motivo":"avaria","descricao":"quantidade maior que a nota","itens":[{"nfe_item_id":"d7000000-0000-0000-0000-000000000011","quantidade":101}]}')$$, 'mais do que a nota');
select pg_temp.falha($$select pv_devolucao_abrir('e000000a-0000-0000-0000-000000000000', '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f1","nota_id":"d7000000-0000-0000-0000-0000000000d1","motivo":"avaria","descricao":"item de outra nota aqui","itens":[{"nfe_item_id":"d7000000-0000-0000-0000-000000000021","quantidade":1}]}')$$, 'item de outra nota');
-- abre uma parcial (30 kg da bobina) → R$ 300, dentro da alçada
insert into td select 'd1', pv_devolucao_abrir(:E, '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f1","nota_id":"d7000000-0000-0000-0000-0000000000d1","motivo":"qualidade","descricao":"Bobina com furos em toda a extensão","solicitante":"Sr. Paulo","solucao":"credito","itens":[{"nfe_item_id":"d7000000-0000-0000-0000-000000000011","quantidade":30}]}');
select pg_temp.ok((select numero >= 1 and valor = 300 and not total and situacao = 'solicitada' and motivo_nome = 'Defeito ou qualidade do produto' and nota_numero = 97701 and prazo_analise = (now() at time zone 'America/Recife')::date + 2 and aberta_por = :V from pg_temp.dev('d1')), 'devolução parcial aberta com o valor da nota');
select pg_temp.ok((select (x ->> 'devolvido')::numeric = 30 from jsonb_array_elements(pv_nota_itens('d7000000-0000-0000-0000-0000000000d1') -> 'itens') x where x ->> 'codigo' = 'BOB-01'), 'saldo da nota desconta o que está em devolução');
select pg_temp.falha($$select pv_devolucao_abrir('e000000a-0000-0000-0000-000000000000', '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f1","nota_id":"d7000000-0000-0000-0000-0000000000d1","motivo":"avaria","descricao":"passa do saldo que resta","itens":[{"nfe_item_id":"d7000000-0000-0000-0000-000000000011","quantidade":71}]}')$$, 'não passa do saldo da nota');
reset role;
select pg_temp.ok(exists(select 1 from notificacoes where tipo = 'posvenda' and user_id = :F and titulo like 'Devolução nº % aguardando análise') and exists(select 1 from notificacoes where tipo = 'posvenda' and user_id = :A), 'quem autoriza é avisado');
select pg_temp.ok(exists(select 1 from pv_eventos where devolucao_id = (select id from td where k = 'd1') and texto like 'Devolução nº % aberta: Defeito%nota 97701.'), 'histórico da abertura');

-- analisar: vendedor, compras e outra empresa não; financeiro sim (dentro da alçada)
select pg_temp.entrar(:V);
select pg_temp.falha(format($$select pv_devolucao_analisar(%L, true)$$, (select id from td where k = 'd1')), 'vendedor não autoriza');
select pg_temp.falha(format($$select pv_devolucao_receber(%L, '{}')$$, (select id from td where k = 'd1')), 'vendedor não recebe');
select pg_temp.entrar(:B);
select pg_temp.falha(format($$select pv_devolucao_analisar(%L, true)$$, (select id from td where k = 'd1')), 'outra empresa não autoriza');
select pg_temp.falha(format($$select pv_devolucao_cancelar(%L, 'outra empresa')$$, (select id from td where k = 'd1')), 'outra empresa não cancela');
select pg_temp.falha(format($$select pv_devolucao_comentar(%L, 'outra empresa')$$, (select id from td where k = 'd1')), 'outra empresa não comenta');
select pg_temp.falha($$select pv_cliente_visao('e000000a-0000-0000-0000-000000000000', 'd7000000-0000-0000-0000-0000000000f1')$$, 'outra empresa não vê o cliente');
select pg_temp.ok((select count(*) = 0 from pv_devolucoes), 'outra empresa não lê a tabela');
select pg_temp.entrar(:F);
select pg_temp.falha(format($$select pv_devolucao_receber(%L, '{}')$$, (select id from td where k = 'd1')), 'não recebe antes de autorizar');
select pg_temp.falha(format($$select pv_devolucao_analisar(%L, false, '{}')$$, (select id from td where k = 'd1')), 'recusa sem motivo');
select pv_devolucao_analisar((select id from td where k = 'd1'), true, '{"obs":"ok, material confere com a reclamação"}');
select pg_temp.ok((select situacao = 'autorizada' and analisada_por is not null and prazo_retorno = (now() at time zone 'America/Recife')::date + 10 from pg_temp.dev('d1')), 'autorizada com prazo de retorno');
select pg_temp.falha(format($$select pv_devolucao_analisar(%L, true)$$, (select id from td where k = 'd1')), 'não analisa duas vezes');
select pg_temp.falha(format($$select pv_devolucao_concluir(%L, '{"documento":"crédito 123"}')$$, (select id from td where k = 'd1')), 'não conclui antes de receber');

-- receber: quem opera o estoque (compras); quantidade diferente gera aviso
select pg_temp.entrar(:C);
select pg_temp.falha(format($$select pv_devolucao_receber(%L, %L)$$, (select id from td where k = 'd1'), json_build_object('data', current_date + 3)::text), 'data futura');
select pv_devolucao_receber((select id from td where k = 'd1'), json_build_object('nf_devolucao', 'NF 5521', 'obs', 'faltaram 2 kg', 'itens', (select json_agg(json_build_object('id', id, 'quantidade_recebida', 28)) from pv_devolucao_itens where devolucao_id = (select id from td where k = 'd1')))::jsonb);
select pg_temp.ok((select situacao = 'recebida' and nf_devolucao = 'NF 5521' and recebida_em = (now() at time zone 'America/Recife')::date from pg_temp.dev('d1')), 'recebida');
select pg_temp.falha(format($$select pv_devolucao_concluir(%L, '{"documento":"crédito 123"}')$$, (select id from td where k = 'd1')), 'compras não conclui');
reset role;
select pg_temp.ok(exists(select 1 from notificacoes where tipo = 'posvenda' and user_id = :V and titulo like '%recebida com divergência'), 'quem abriu é avisado da divergência');
-- concluir: financeiro, com a solução e o documento
select pg_temp.entrar(:F);
select pg_temp.falha(format($$select pv_devolucao_concluir(%L, '{"solucao":"a_definir","documento":"crédito 123"}')$$, (select id from td where k = 'd1')), 'sem solução definida');
select pg_temp.falha(format($$select pv_devolucao_concluir(%L, '{}')$$, (select id from td where k = 'd1')), 'sem documento');
select pv_devolucao_concluir((select id from td where k = 'd1'), '{"documento":"Crédito de R$ 280,00 lançado na conta do cliente"}');
select pg_temp.ok((select situacao = 'concluida' and solucao = 'credito' and concluida_em is not null from pg_temp.dev('d1')), 'concluída com crédito');
select pg_temp.falha(format($$select pv_devolucao_cancelar(%L, 'depois de concluída')$$, (select id from td where k = 'd1')), 'concluída não cancela');

-- alçada: devolução de R$ 1.200,00 em diante só administrador ou diretor (aqui o resto da nota: 70 kg + 5 mil = 1.200 → no limite; mais um item avulso passa)
select pg_temp.entrar(:V);
insert into td select 'd2', pv_devolucao_abrir(:E, '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f1","nota_id":"d7000000-0000-0000-0000-0000000000d1","motivo":"avaria","descricao":"Carga tombou no transporte","retorna_mercadoria":false,"solucao":"abatimento","itens":[{"nfe_item_id":"d7000000-0000-0000-0000-000000000011","quantidade":70},{"nfe_item_id":"d7000000-0000-0000-0000-000000000012","quantidade":5},{"descricao":"Frete da devolução","quantidade":1,"valor_unit":"50"}]}');
select pg_temp.ok((select valor = 1250 and not total and not retorna_mercadoria from pg_temp.dev('d2')), 'valor com item avulso');
select pg_temp.entrar(:F);
select pg_temp.falha(format($$select pv_devolucao_analisar(%L, true)$$, (select id from td where k = 'd2')), 'financeiro não autoriza acima da alçada');
select pg_temp.entrar(:A);
select pv_devolucao_analisar((select id from td where k = 'd2'), true, '{"obs":"abatimento aprovado"}');
select pg_temp.ok((select situacao = 'autorizada' and prazo_retorno is null from pg_temp.dev('d2')), 'administrador autoriza acima da alçada; sem retorno, sem prazo');
select pg_temp.entrar(:C);
select pg_temp.falha(format($$select pv_devolucao_receber(%L, '{}')$$, (select id from td where k = 'd2')), 'sem retorno de mercadoria não há recebimento');
select pg_temp.entrar(:F);
select pv_devolucao_concluir((select id from td where k = 'd2'), '{"documento":"Abatimento no boleto 4410"}');
select pg_temp.ok((select situacao = 'concluida' and solucao = 'abatimento' from pg_temp.dev('d2')), 'abatimento concluído sem recebimento');

-- recusar e cancelar liberam o saldo da nota
select pg_temp.entrar(:A);
insert into td select 'd3', pv_devolucao_abrir(:E, '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f2","nota_id":"d7000000-0000-0000-0000-0000000000d2","motivo":"avaria","descricao":"Toda a nota voltou avariada","itens":[{"nfe_item_id":"d7000000-0000-0000-0000-000000000021","quantidade":80}]}');
select pg_temp.ok((select total and valor = 800 from pg_temp.dev('d3')), 'devolução total da nota');
select pv_devolucao_analisar((select id from td where k = 'd3'), false, '{"obs":"fora do prazo de reclamação"}');
select pg_temp.ok((select situacao = 'recusada' from pg_temp.dev('d3')), 'recusada');
insert into td select 'd4', pv_devolucao_abrir(:E, '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f2","nota_id":"d7000000-0000-0000-0000-0000000000d2","motivo":"avaria","descricao":"Nova tentativa depois da recusa","itens":[{"nfe_item_id":"d7000000-0000-0000-0000-000000000021","quantidade":80}]}');
select pg_temp.falha(format($$select pv_devolucao_cancelar(%L, 'x')$$, (select id from td where k = 'd4')), 'cancelar sem motivo');
select pv_devolucao_cancelar((select id from td where k = 'd4'), 'aberta em duplicidade');
select pg_temp.ok((select situacao = 'cancelada' from pg_temp.dev('d4')), 'cancelada');
select pv_devolucao_comentar((select id from td where k = 'd3'), 'Cliente avisado por telefone.');
select pg_temp.ok(exists(select 1 from pv_eventos where devolucao_id = (select id from td where k = 'd3') and tipo = 'comentario'), 'comentário no histórico');

-- visão única do cliente e leitura
select pg_temp.entrar(:V);
select pg_temp.ok((select jsonb_array_length(v -> 'notas') = 1 and jsonb_array_length(v -> 'devolucoes') = 2 and v -> 'cliente' ->> 'nome' = 'CLIENTE DA CARTEIRA D7' and v ? 'reclamacoes' and v ? 'ocorrencias' and v ? 'contatos' and v ? 'atendimentos'
  from (select pv_cliente_visao(:E, 'd7000000-0000-0000-0000-0000000000f1') v) t), 'visão do cliente da carteira');
select pg_temp.falha($$select pv_cliente_visao('e000000a-0000-0000-0000-000000000000', 'd7000000-0000-0000-0000-0000000000f2')$$, 'vendedor não vê cliente de outro');
select pg_temp.ok((select count(*) = 2 from pv_devolucoes), 'vendedor lê só as devoluções da carteira dele');
select pg_temp.entrar(:L);
select pg_temp.ok((select count(*) = 4 from pv_devolucoes) and (select count(*) >= 4 from pv_devolucao_itens), 'leitura enxerga tudo');
select pg_temp.falha($$select pv_devolucao_abrir('e000000a-0000-0000-0000-000000000000', '{"favorecido_id":"d7000000-0000-0000-0000-0000000000f1","motivo":"avaria","descricao":"leitura tentando abrir","itens":[{"descricao":"x","quantidade":1}]}')$$, 'leitura não abre');
select pg_temp.falha($$insert into pv_devolucoes(empresa_id, numero, favorecido_id, motivo, motivo_nome) values ('e000000a-0000-0000-0000-000000000000', 999, 'd7000000-0000-0000-0000-0000000000f1', 'x', 'x')$$, 'tabela só pelas funções');
reset role;
select pg_temp.ok(not has_function_privilege('anon', 'public.pv_devolucao_abrir(uuid,jsonb)', 'execute') and not has_function_privilege('anon', 'public.pv_cliente_visao(uuid,uuid)', 'execute') and not has_table_privilege('anon', 'public.pv_devolucoes', 'select')
  and not has_function_privilege('authenticated', 'public._pv_autoriza(uuid,numeric)', 'execute'), 'anônimo sem acesso; auxiliares fechadas');
select pg_temp.ok(exists(select 1 from auditoria where tabela = 'pv_devolucoes'), 'auditoria registra');
delete from pv_devolucoes where id in (select id from td); delete from pv_config where empresa_id = :E;
delete from nfe_notas where chave like 'PVD7%'; delete from comercial_vendedores where user_id = :V; delete from favorecidos where id::text like 'd7000000-%'; delete from membros where user_id = :V; delete from auth.users where id = :V;
