-- Análise de Problemas: diário de andamento das ações (SQL 204) — 02/12/2026.
-- Pedido do Renan: "como eu faço para detalhar as ações que vou fazendo, tipo um diário de ações". O diário que existia
-- é do problema inteiro, sempre com a data do momento e fora do relatório. Agora cada ação do 5W2H guarda os seus
-- registros de andamento: a data em que a coisa foi feita, o que foi feito e quem registrou. Aditivo: uma tabela e
-- duas funções.

create table if not exists public.prob_andamentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  problema_id uuid not null references public.prob_problemas(id) on delete cascade,
  acao_id uuid not null references public.prob_acoes(id) on delete cascade,
  data date not null,
  texto text not null check (length(texto) between 3 and 2000),
  autor text, autor_id uuid default auth.uid(),
  criado_em timestamptz not null default now()
);
create index if not exists prob_andamentos_a on public.prob_andamentos(acao_id, data, criado_em);
create index if not exists prob_andamentos_e on public.prob_andamentos(empresa_id, problema_id);
alter table public.prob_andamentos enable row level security;
drop policy if exists prob_andamentos_sel on public.prob_andamentos;
create policy prob_andamentos_sel on public.prob_andamentos for select to authenticated using (public.prob_ve(empresa_id));
revoke all on public.prob_andamentos from anon;
revoke insert, update, delete, truncate on public.prob_andamentos from authenticated;
grant select on public.prob_andamentos to authenticated;
drop trigger if exists zz_auditoria on public.prob_andamentos;
create trigger zz_auditoria after insert or update or delete on public.prob_andamentos for each row execute function public._auditar();

-- registra o andamento de uma ação. Quem participa da Análise registra; a data não pode ser futura nem anterior à
-- abertura do problema. A ação pendente passa para "em andamento" (quem registra andamento começou a ação).
create or replace function public.prob_acao_andamento(p_acao uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare a prob_acoes; x prob_problemas; v_id uuid; hoje date := (now() at time zone 'America/Recife')::date;
  d date := coalesce(nullif(p ->> 'data', '')::date, hoje); t text := btrim(coalesce(p ->> 'texto', '')); eu text;
begin
  select * into a from prob_acoes where id = p_acao for update;
  select * into x from prob_problemas where id = a.problema_id for update;
  if a.id is null or not public.prob_pode(a.empresa_id) then raise exception 'Ação não encontrada ou sem permissão.'; end if;
  if x.situacao in ('encerrado', 'cancelado') then raise exception 'Problema encerrado ou cancelado. Reabra antes.'; end if;
  if a.situacao = 'cancelada' then raise exception 'Ação cancelada não recebe andamento. Reabra a ação antes.'; end if;
  if length(t) < 3 then raise exception 'Descreva o que foi feito.'; end if;
  if length(t) > 2000 then raise exception 'O registro tem até 2.000 letras. Divida em mais de um.'; end if;
  if d > hoje then raise exception 'A data do andamento não pode ser futura.'; end if;
  if d < (x.aberto_em at time zone 'America/Recife')::date then raise exception 'A data do andamento não pode ser anterior à abertura do problema (%).', to_char((x.aberto_em at time zone 'America/Recife')::date, 'DD/MM/YYYY'); end if;
  if (select count(*) from prob_andamentos where acao_id = a.id) >= 200 then raise exception 'Limite de 200 registros de andamento por ação.'; end if;
  eu := public._prob_nome(a.empresa_id, auth.uid());
  insert into prob_andamentos(empresa_id, problema_id, acao_id, data, texto, autor) values (a.empresa_id, a.problema_id, a.id, d, t, eu) returning id into v_id;
  perform public._prob_log(a.problema_id, 'Ação ' || a.numero || ', andamento de ' || to_char(d, 'DD/MM/YYYY') || ': ' || left(t, 300) || case when length(t) > 300 then '…' else '' end);
  if a.situacao = 'pendente' then
    update prob_acoes set situacao = 'em_andamento', atualizado_em = now() where id = a.id;
    perform public._prob_log(a.problema_id, 'Ação ' || a.numero || ': em andamento.');
    if x.situacao in ('aberto', 'em_analise') then update prob_problemas set situacao = 'em_acao', atualizado_em = now() where id = x.id; end if;
  end if;
  perform public._notificar_u(a.empresa_id, array[x.responsavel_id, a.responsavel_id], 'problema', 'Andamento na ação ' || a.numero || ' do problema nº ' || x.numero, left(t, 140), '#/problemas?id=' || x.id || '&aba=5w2h', x.id, false);
  return v_id;
end $$;

-- exclui um registro de andamento: quem escreveu ou quem conduz o problema, com o problema aberto
create or replace function public.prob_andamento_excluir(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r prob_andamentos; x prob_problemas; a prob_acoes;
begin
  select * into r from prob_andamentos where id = p_id;
  select * into x from prob_problemas where id = r.problema_id;
  select * into a from prob_acoes where id = r.acao_id;
  if r.id is null or not public.prob_pode(r.empresa_id) then raise exception 'Registro não encontrado ou sem permissão.'; end if;
  if not (r.autor_id = auth.uid() or public._prob_conduz(x)) then raise exception 'Só quem escreveu o registro ou quem conduz o problema exclui.'; end if;
  if x.situacao in ('encerrado', 'cancelado') then raise exception 'Problema encerrado ou cancelado: o andamento fica preservado.'; end if;
  delete from prob_andamentos where id = p_id;
  perform public._prob_log(r.problema_id, 'Ação ' || a.numero || ': andamento de ' || to_char(r.data, 'DD/MM/YYYY') || ' excluído.');
end $$;

revoke all on function public.prob_acao_andamento(uuid, jsonb), public.prob_andamento_excluir(uuid) from public, anon;
grant execute on function public.prob_acao_andamento(uuid, jsonb), public.prob_andamento_excluir(uuid) to authenticated;
