-- Análise de Problemas: modelos do Ishikawa por área e tipo de ação com compensação (SQL 202) — 02/12/2026.
-- Pedido do Renan: "vamos analisar os modelos de resolução / vi que os parâmetros estão ligados a produção". Exemplo dele:
-- o problema nº 12 é financeiro/fiscal (CT-e faturado a maior, sem como cancelar; a solução é emitir o próximo com valor
-- menor para compensar). Aditivo:
--   1) prob_config.categorias_por_area: categorias do Ishikawa próprias de cada área (a área sem modelo usa as gerais).
--      Já vem com o modelo administrativo para Financeiro, Fiscal, Comercial, Compras e RH;
--   2) prob_acoes.tipo (corretiva, preventiva, compensação) e, na compensação, o valor a compensar, o valor já
--      compensado e o documento que compensa — para o relatório mostrar quanto ainda falta.

alter table public.prob_config add column if not exists categorias_por_area jsonb not null default
  '{"Financeiro": ["Processo", "Pessoas", "Sistema", "Informação e documentos", "Regras e políticas", "Terceiros"],
    "Fiscal": ["Processo", "Pessoas", "Sistema", "Informação e documentos", "Regras e políticas", "Terceiros"],
    "Comercial": ["Processo", "Pessoas", "Sistema", "Informação e documentos", "Regras e políticas", "Terceiros"],
    "Compras": ["Processo", "Pessoas", "Sistema", "Informação e documentos", "Regras e políticas", "Terceiros"],
    "RH": ["Processo", "Pessoas", "Sistema", "Informação e documentos", "Regras e políticas", "Terceiros"]}'::jsonb;

alter table public.prob_acoes add column if not exists tipo text not null default 'corretiva';
alter table public.prob_acoes add column if not exists valor_compensar numeric(14,2);
alter table public.prob_acoes add column if not exists valor_compensado numeric(14,2);
alter table public.prob_acoes add column if not exists doc_compensacao text;
do $$ begin
  alter table public.prob_acoes add constraint prob_acoes_tipo_chk check (tipo in ('corretiva', 'preventiva', 'compensacao')
    and (valor_compensar is null or valor_compensar > 0) and (valor_compensado is null or valor_compensado >= 0)
    and (tipo = 'compensacao' or (valor_compensar is null and valor_compensado is null)) and (doc_compensacao is null or length(doc_compensacao) <= 200));
exception when duplicate_object then null; end $$;

-- os modelos por área entram nos parâmetros (administrador ou diretor): { "Área": ["categoria", …] }, de 3 a 10 por área
create or replace function public.prob_modelos_salvar(p_empresa uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare k text; v jsonb;
begin
  if not public.prob_gerencia(p_empresa) then raise exception 'Só administrador ou diretor altera os parâmetros.'; end if;
  if p is null or jsonb_typeof(p) <> 'object' then raise exception 'Modelos inválidos.'; end if;
  if (select count(*) from jsonb_object_keys(p)) > 30 then raise exception 'Até 30 áreas com modelo próprio.'; end if;
  for k, v in select * from jsonb_each(p) loop
    if length(btrim(k)) < 1 or jsonb_typeof(v) <> 'array' or jsonb_array_length(v) not between 3 and 10 then raise exception 'A área "%" precisa de 3 a 10 categorias.', k; end if;
    if exists(select 1 from jsonb_array_elements(v) x where jsonb_typeof(x) <> 'string' or length(btrim(x #>> '{}')) not between 1 and 40) then raise exception 'Categoria inválida na área "%".', k; end if;
  end loop;
  insert into prob_config(empresa_id) values (p_empresa) on conflict (empresa_id) do nothing;
  update prob_config set categorias_por_area = p, atualizado_em = now() where empresa_id = p_empresa;
end $$;

-- tipo da ação e os dados da compensação. Vale enquanto o problema não está encerrado nem cancelado:
-- o valor compensado e o documento costumam ser informados na conclusão da ação.
create or replace function public.prob_acao_tipo(p_acao uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a prob_acoes; x prob_problemas; t text := coalesce(nullif(p ->> 'tipo', ''), 'corretiva');
  vc numeric := nullif(p ->> 'valor_compensar', '')::numeric; vf numeric := nullif(p ->> 'valor_compensado', '')::numeric; d text := nullif(btrim(p ->> 'doc_compensacao'), '');
begin
  select * into a from prob_acoes where id = p_acao for update;
  select * into x from prob_problemas where id = a.problema_id;
  if a.id is null or not public.prob_pode(x.empresa_id) then raise exception 'Ação não encontrada ou sem permissão.'; end if;
  if x.situacao in ('encerrado', 'cancelado') then raise exception 'Problema encerrado ou cancelado não é alterado. Reabra antes.'; end if;
  if t not in ('corretiva', 'preventiva', 'compensacao') then raise exception 'Tipo de ação inválido.'; end if;
  if t = 'compensacao' then
    if coalesce(vc, 0) <= 0 then raise exception 'Informe o valor a compensar.'; end if;
    if vf is not null and vf < 0 then raise exception 'O valor compensado não pode ser negativo.'; end if;
  else vc := null; vf := null; d := null;
  end if;
  update prob_acoes set tipo = t, valor_compensar = vc, valor_compensado = vf, doc_compensacao = left(d, 200), atualizado_em = now() where id = a.id;
  if t is distinct from a.tipo or vc is distinct from a.valor_compensar or vf is distinct from a.valor_compensado then
    perform public._prob_log(a.problema_id, 'Ação ' || a.numero || ': ' || case t when 'compensacao' then 'compensação de R$ ' || translate(to_char(vc, 'FM999,999,990.00'), ',.', '.,')
      || coalesce(' (compensado R$ ' || translate(to_char(vf, 'FM999,999,990.00'), ',.', '.,') || coalesce(', ' || d, '') || ')', '') when 'preventiva' then 'marcada como preventiva' else 'marcada como corretiva' end || '.');
  end if;
end $$;

do $$ declare f text; begin
  foreach f in array array['prob_modelos_salvar(uuid,jsonb)', 'prob_acao_tipo(uuid,jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
