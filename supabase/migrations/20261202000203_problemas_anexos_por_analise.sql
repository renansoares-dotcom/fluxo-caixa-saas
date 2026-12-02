-- Análise de Problemas: documentos anexados em cada análise (SQL 203) — 02/12/2026.
-- Pedido do Renan: "preciso que cada análise possa anexar documentos". Os anexos já existiam no problema e na ação
-- (SQL 173); agora cada ferramenta (Pareto, Ishikawa, 5 Porquês, 5W2H) e a verificação da eficácia guarda os seus,
-- com uma descrição curta. Aditivo: duas colunas, a função de anexar ganha dois parâmetros opcionais (a chamada
-- antiga, com seis, continua valendo) e uma função nova para mudar o anexo de lugar.

alter table public.prob_anexos add column if not exists etapa text;
alter table public.prob_anexos add column if not exists descricao text;
do $$ begin
  alter table public.prob_anexos add constraint prob_anexos_etapa_chk check ((etapa is null or etapa in ('pareto', 'ishikawa', 'porques', '5w2h', 'eficacia')) and (descricao is null or length(descricao) <= 200));
exception when duplicate_object then null; end $$;
create index if not exists prob_anexos_etapa on public.prob_anexos(problema_id, etapa);

create or replace function public._prob_etapa_nome(p text) returns text language sql immutable as $$
  select case p when 'pareto' then 'Pareto' when 'ishikawa' then 'Ishikawa' when 'porques' then '5 Porquês' when '5w2h' then '5W2H' when 'eficacia' then 'Eficácia' end $$;
revoke all on function public._prob_etapa_nome(text) from public, anon, authenticated;

-- a versão de seis parâmetros sai para não ficar ambígua com a nova (os dois novos são opcionais: a tela antiga segue funcionando)
drop function if exists public.prob_anexar(uuid, uuid, text, text, text, bigint);
create or replace function public.prob_anexar(p_problema uuid, p_acao uuid, p_caminho text, p_nome text, p_tipo text default null, p_tamanho bigint default null, p_etapa text default null, p_descricao text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare x prob_problemas; v_id uuid; e text := nullif(btrim(p_etapa), ''); d text := nullif(btrim(p_descricao), '');
begin
  select * into x from prob_problemas where id = p_problema;
  if x.id is null or not public.prob_pode(x.empresa_id) then raise exception 'Problema não encontrado ou sem permissão.'; end if;
  if x.situacao = 'cancelado' then raise exception 'Problema cancelado não recebe anexo.'; end if;
  if p_caminho is null or p_caminho not like x.empresa_id::text || '/' || x.id::text || '/%' or p_caminho like '%..%' then raise exception 'Caminho do arquivo inválido.'; end if;
  if coalesce(length(trim(p_nome)), 0) = 0 then raise exception 'Informe o nome do arquivo.'; end if;
  if p_acao is not null and not exists (select 1 from prob_acoes where id = p_acao and problema_id = p_problema) then raise exception 'A ação não é deste problema.'; end if;
  if e is not null and public._prob_etapa_nome(e) is null then raise exception 'Análise inválida para o anexo.'; end if;
  if p_acao is not null then e := '5w2h'; end if;   -- a evidência de uma ação pertence ao plano de ação
  if (select count(*) from prob_anexos where problema_id = p_problema) >= 40 then raise exception 'Limite de 40 anexos por problema.'; end if;
  insert into prob_anexos(empresa_id, problema_id, acao_id, caminho, nome, tipo, tamanho, criado_por_nome, etapa, descricao)
  values (x.empresa_id, p_problema, p_acao, p_caminho, left(trim(p_nome), 200), p_tipo, p_tamanho, public._prob_nome(x.empresa_id, auth.uid()), e, left(d, 200)) returning id into v_id;
  perform public._prob_log(p_problema, 'Anexo incluído: ' || left(trim(p_nome), 120) || case when p_acao is not null then ' (ação ' || (select numero from prob_acoes where id = p_acao) || ')'
    when e is not null then ' (' || public._prob_etapa_nome(e) || ')' else '' end || '.');
  return v_id;
end $$;

-- muda o anexo de lugar (do problema para uma análise, ou entre análises) e ajusta a descrição. Quem enviou ou quem conduz.
create or replace function public.prob_anexo_classificar(p_id uuid, p_etapa text, p_descricao text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a prob_anexos; x prob_problemas; e text := nullif(btrim(p_etapa), ''); d text := nullif(btrim(p_descricao), '');
begin
  select * into a from prob_anexos where id = p_id;
  select * into x from prob_problemas where id = a.problema_id;
  if a.id is null or not public.prob_pode(a.empresa_id) then raise exception 'Anexo não encontrado ou sem permissão.'; end if;
  if not (a.criado_por = auth.uid() or public._prob_conduz(x)) then raise exception 'Só quem enviou o anexo ou quem conduz o problema altera.'; end if;
  if x.situacao in ('encerrado', 'cancelado') then raise exception 'Problema encerrado ou cancelado: os anexos ficam preservados.'; end if;
  if e is not null and public._prob_etapa_nome(e) is null then raise exception 'Análise inválida para o anexo.'; end if;
  if a.acao_id is not null and e is distinct from '5w2h' then raise exception 'Este anexo é a evidência de uma ação e fica no plano de ação (5W2H).'; end if;
  update prob_anexos set etapa = e, descricao = left(d, 200) where id = p_id;
  if e is distinct from a.etapa then perform public._prob_log(a.problema_id, 'Anexo "' || left(a.nome, 120) || '" ligado a: ' || coalesce(public._prob_etapa_nome(e), 'problema') || '.'); end if;
end $$;

-- os anexos de ação que já existiam passam a aparecer no 5W2H
update public.prob_anexos set etapa = '5w2h' where acao_id is not null and etapa is null;

revoke all on function public.prob_anexar(uuid, uuid, text, text, text, bigint, text, text), public.prob_anexo_classificar(uuid, text, text) from public, anon;
grant execute on function public.prob_anexar(uuid, uuid, text, text, text, bigint, text, text), public.prob_anexo_classificar(uuid, text, text) to authenticated;
