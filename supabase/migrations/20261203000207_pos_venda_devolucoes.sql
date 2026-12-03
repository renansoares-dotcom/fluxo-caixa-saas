-- Pós-venda, etapa 1: devolução de venda e visão única do cliente (SQL 207) — 03/12/2026.
-- Pedido do Renan: "O que a plataforma tem sobre pós venda?" → "Eu gostaria sim" (montar o módulo juntando o que existe e
-- construindo o que falta, começando pela devolução de venda com a visão única do cliente).
--   1) pv_config: motivos de devolução, prazos, quem autoriza e o valor acima do qual só administrador ou diretor autoriza;
--   2) pv_devolucoes + pv_devolucao_itens + pv_eventos: o pedido de devolução ligado à nota de venda, com o fluxo
--      solicitada → autorizada | recusada → recebida → concluída (ou cancelada) e o histórico;
--   3) pv_cliente_visao: tudo do cliente em uma chamada (notas, entregas e ocorrências, reclamações, devoluções,
--      contatos e atendimentos pelo WhatsApp).
-- A plataforma REGISTRA e acompanha a devolução. Nada é gerado: não emite nota, não lança no financeiro nem no estoque.
-- Aditivo.

create table if not exists public.pv_config (
  empresa_id uuid primary key references public.empresas(id) on delete cascade,
  motivos jsonb not null default '[{"codigo":"qualidade","nome":"Defeito ou qualidade do produto","qualidade":true},
    {"codigo":"especificacao","nome":"Fora da especificação pedida","qualidade":true},
    {"codigo":"avaria","nome":"Avaria no transporte","qualidade":false},
    {"codigo":"quantidade","nome":"Quantidade errada","qualidade":false},
    {"codigo":"pedido","nome":"Erro de pedido ou de faturamento","qualidade":false},
    {"codigo":"atraso","nome":"Atraso na entrega","qualidade":false},
    {"codigo":"comercial","nome":"Acordo comercial","qualidade":false},
    {"codigo":"outro","nome":"Outro","qualidade":false}]'::jsonb,
  prazo_analise_dias int not null default 3 check (prazo_analise_dias between 1 and 90),
  prazo_retorno_dias int not null default 15 check (prazo_retorno_dias between 1 and 365),
  autoriza_papeis text[] not null default '{admin,diretor,financeiro}'
    check (autoriza_papeis <@ array['admin', 'diretor', 'financeiro', 'vendas'] and 'admin' = any(autoriza_papeis)),
  valor_alcada numeric(14,2) check (valor_alcada is null or valor_alcada > 0),   -- acima disso, só administrador ou diretor autoriza
  exigir_descricao boolean not null default true,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.pv_devolucoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  numero int not null,
  favorecido_id uuid not null references public.favorecidos(id) on delete restrict,
  cliente_nome text,                                    -- nome do cliente na abertura: quem recebe a mercadoria (estoque) não lê a carteira
  nota_id uuid references public.nfe_notas(id) on delete set null,
  nota_numero int, nota_emissao date,
  motivo text not null, motivo_nome text not null,
  descricao text check (descricao is null or length(descricao) <= 2000),
  solicitante text check (solicitante is null or length(solicitante) <= 120),
  solucao text not null default 'a_definir' check (solucao in ('a_definir', 'credito', 'reposicao', 'reembolso', 'abatimento')),
  retorna_mercadoria boolean not null default true,     -- falso: abatimento ou crédito sem o material voltar
  total boolean not null default false,                 -- devolução de toda a nota
  valor numeric(14,2) not null default 0,
  situacao text not null default 'solicitada' check (situacao in ('solicitada', 'autorizada', 'recusada', 'recebida', 'concluida', 'cancelada')),
  prazo_analise date, prazo_retorno date,
  rnc_id uuid references public.qual_rnc(id) on delete set null,
  aberta_por uuid default auth.uid(), aberta_por_nome text, aberta_em timestamptz not null default now(),
  analisada_por text, analisada_em timestamptz, analise_obs text check (analise_obs is null or length(analise_obs) <= 1000),
  nf_devolucao text check (nf_devolucao is null or length(nf_devolucao) <= 60),
  recebida_em date, recebida_por text, recebimento_obs text check (recebimento_obs is null or length(recebimento_obs) <= 1000),
  conclusao_doc text check (conclusao_doc is null or length(conclusao_doc) <= 200),
  conclusao_obs text check (conclusao_obs is null or length(conclusao_obs) <= 1000),
  concluida_por text, concluida_em timestamptz,
  cancelada_motivo text,
  atualizado_em timestamptz not null default now(),
  unique (empresa_id, numero)
);
create index if not exists pv_devolucoes_e on public.pv_devolucoes(empresa_id, situacao);
create index if not exists pv_devolucoes_f on public.pv_devolucoes(favorecido_id);
create index if not exists pv_devolucoes_n on public.pv_devolucoes(nota_id);

create table if not exists public.pv_devolucao_itens (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  devolucao_id uuid not null references public.pv_devolucoes(id) on delete cascade,
  nfe_item_id uuid references public.nfe_itens(id) on delete set null,
  codigo text, descricao text not null, unidade text,
  quantidade numeric(16,4) not null check (quantidade > 0),
  valor_unit numeric(18,6) not null default 0 check (valor_unit >= 0),
  valor numeric(14,2) not null default 0,
  quantidade_recebida numeric(16,4) check (quantidade_recebida is null or quantidade_recebida >= 0)
);
create index if not exists pv_devolucao_itens_d on public.pv_devolucao_itens(devolucao_id);
create index if not exists pv_devolucao_itens_i on public.pv_devolucao_itens(nfe_item_id);

create table if not exists public.pv_eventos (
  id bigserial primary key,
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  devolucao_id uuid not null references public.pv_devolucoes(id) on delete cascade,
  tipo text not null default 'sistema' check (tipo in ('sistema', 'comentario')),
  texto text not null check (length(texto) between 1 and 2000),
  autor text, criado_em timestamptz not null default now()
);
create index if not exists pv_eventos_d on public.pv_eventos(devolucao_id, criado_em);

-- ---------- permissões ----------
-- leitura: equipe interna enxerga tudo; o vendedor, só os clientes da carteira dele
alter table public.pv_config enable row level security;
alter table public.pv_devolucoes enable row level security;
alter table public.pv_devolucao_itens enable row level security;
alter table public.pv_eventos enable row level security;
drop policy if exists pv_config_sel on public.pv_config;
create policy pv_config_sel on public.pv_config for select to authenticated using (public.comercial_interno(empresa_id) or public.comercial_pode_editar(empresa_id) or public.pode_estoque(empresa_id));
drop policy if exists pv_devolucoes_sel on public.pv_devolucoes;
create policy pv_devolucoes_sel on public.pv_devolucoes for select to authenticated using (public.comercial_ve_cliente(empresa_id, favorecido_id) or public.pode_estoque(empresa_id));
drop policy if exists pv_devolucao_itens_sel on public.pv_devolucao_itens;
create policy pv_devolucao_itens_sel on public.pv_devolucao_itens for select to authenticated
  using (exists (select 1 from public.pv_devolucoes d where d.id = devolucao_id and (public.comercial_ve_cliente(d.empresa_id, d.favorecido_id) or public.pode_estoque(d.empresa_id))));
drop policy if exists pv_eventos_sel on public.pv_eventos;
create policy pv_eventos_sel on public.pv_eventos for select to authenticated
  using (exists (select 1 from public.pv_devolucoes d where d.id = devolucao_id and (public.comercial_ve_cliente(d.empresa_id, d.favorecido_id) or public.pode_estoque(d.empresa_id))));
do $$ declare t text; begin
  foreach t in array array['pv_config', 'pv_devolucoes', 'pv_devolucao_itens', 'pv_eventos'] loop
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke insert, update, delete, truncate on public.%I from authenticated', t);   -- gravação só pelas funções
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;
drop trigger if exists zz_auditoria on public.pv_devolucoes;
create trigger zz_auditoria after insert or update or delete on public.pv_devolucoes for each row execute function public._auditar();
drop trigger if exists zz_auditoria on public.pv_config;
create trigger zz_auditoria after insert or update or delete on public.pv_config for each row execute function public._auditar();

-- o padrão dos motivos vem da tabela: garante a linha da empresa antes de ler
create or replace function public._pv_cfg_garante(p_empresa uuid) returns public.pv_config language plpgsql security definer set search_path = public as $$
declare c pv_config;
begin
  insert into pv_config(empresa_id) values (p_empresa) on conflict (empresa_id) do nothing;
  select * into c from pv_config where empresa_id = p_empresa;
  return c;
end $$;

create or replace function public._pv_nome() returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim((select m.nome from membros m where m.user_id = auth.uid() and nullif(btrim(m.nome), '') is not null limit 1)), ''), split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), '—') $$;
create or replace function public._pv_log(p_dev uuid, p_texto text, p_tipo text default 'sistema') returns void language sql security definer set search_path = public as $$
  insert into pv_eventos(empresa_id, devolucao_id, tipo, texto, autor) select empresa_id, id, p_tipo, left(p_texto, 2000), public._pv_nome() from pv_devolucoes where id = p_dev $$;
-- cliente da nota: o vínculo gravado ou, na falta, o cliente com o mesmo documento do destinatário
create or replace function public._pv_nota_cliente(n public.nfe_notas) returns uuid language sql stable security definer set search_path = public as $$
  select coalesce(n.favorecido_id, (select f.id from favorecidos f where f.empresa_id = n.empresa_id and f.tipo in ('CLIENTES', 'TERCEIROS - CLIENTES')
    and regexp_replace(coalesce(f.documento, ''), '\D', '', 'g') = n.dest_doc limit 1)) $$;
-- quem autoriza: perfil na lista dos parâmetros (o perfil nulo de quem não é da empresa nunca passa)
create or replace function public._pv_autoriza(p_empresa uuid, p_valor numeric default 0) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public._mfa_ok(p_empresa), false) and coalesce(public.papel_em(p_empresa), '') = any(
    case when (select valor_alcada from pv_config where empresa_id = p_empresa) is not null and coalesce(p_valor, 0) > (select valor_alcada from pv_config where empresa_id = p_empresa)
         then array['admin', 'diretor'] else coalesce((select autoriza_papeis from pv_config where empresa_id = p_empresa), array['admin', 'diretor', 'financeiro']) end) $$;
revoke all on function public._pv_cfg_garante(uuid), public._pv_nome(), public._pv_log(uuid, text, text), public._pv_nota_cliente(public.nfe_notas), public._pv_autoriza(uuid, numeric) from public, anon, authenticated;

-- ---------- parâmetros ----------
create or replace function public.pv_config_salvar(p_empresa uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare m jsonb := p -> 'motivos'; x jsonb; pap text[]; alc numeric := nullif(p ->> 'valor_alcada', '')::numeric;
begin
  if coalesce(public.papel_em(p_empresa), '') not in ('admin', 'diretor') or not coalesce(public._mfa_ok(p_empresa), false) then raise exception 'Só administrador ou diretor altera os parâmetros do pós-venda.'; end if;
  if m is null or jsonb_typeof(m) <> 'array' or jsonb_array_length(m) not between 1 and 30 then raise exception 'Informe de 1 a 30 motivos de devolução.'; end if;
  for x in select * from jsonb_array_elements(m) loop
    if coalesce(x ->> 'codigo', '') !~ '^[a-z0-9_]{2,30}$' or length(btrim(coalesce(x ->> 'nome', ''))) not between 2 and 80 then raise exception 'Motivo inválido: código (letras minúsculas, números e _) e nome são obrigatórios.'; end if;
  end loop;
  if (select count(distinct y ->> 'codigo') from jsonb_array_elements(m) y) <> jsonb_array_length(m) then raise exception 'Há motivos com o mesmo código.'; end if;
  select coalesce(array_agg(distinct v), '{}') into pap from jsonb_array_elements_text(coalesce(p -> 'autoriza_papeis', '[]'::jsonb)) v where v in ('admin', 'diretor', 'financeiro', 'vendas');
  if not ('admin' = any(pap)) then pap := array_prepend('admin', pap); end if;
  if alc is not null and alc <= 0 then alc := null; end if;
  perform public._pv_cfg_garante(p_empresa);
  update pv_config set motivos = (select jsonb_agg(jsonb_build_object('codigo', y ->> 'codigo', 'nome', btrim(y ->> 'nome'), 'qualidade', coalesce((y ->> 'qualidade')::boolean, false))) from jsonb_array_elements(m) y),
    prazo_analise_dias = least(90, greatest(1, coalesce((p ->> 'prazo_analise_dias')::int, 3))), prazo_retorno_dias = least(365, greatest(1, coalesce((p ->> 'prazo_retorno_dias')::int, 15))),
    autoriza_papeis = pap, valor_alcada = alc, exigir_descricao = coalesce((p ->> 'exigir_descricao')::boolean, true), atualizado_em = now()
   where empresa_id = p_empresa;
end $$;

-- ---------- itens da nota, com o que já foi pedido em outras devoluções ----------
create or replace function public.pv_nota_itens(p_nota uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare n nfe_notas; fav uuid;
begin
  select * into n from nfe_notas where id = p_nota;
  fav := public._pv_nota_cliente(n);
  if n.id is null or fav is null or not public.comercial_ve_cliente(n.empresa_id, fav) then raise exception 'Nota não encontrada ou fora da sua carteira.'; end if;
  if n.tipo <> 'saida' or not n.emissao_propria or n.situacao <> 'autorizada' then raise exception 'A devolução parte de uma nota de venda autorizada.'; end if;
  return jsonb_build_object('nota_id', n.id, 'numero', n.numero, 'emissao', n.emissao, 'valor', n.v_nf, 'favorecido_id', fav,
    'itens', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'n_item', i.n_item, 'codigo', i.cprod, 'descricao', i.xprod, 'unidade', i.ucom, 'quantidade', i.qcom, 'valor_unit', i.vuncom, 'valor', i.vprod,
        'devolvido', (select coalesce(sum(di.quantidade), 0) from pv_devolucao_itens di join pv_devolucoes d on d.id = di.devolucao_id where di.nfe_item_id = i.id and d.situacao not in ('recusada', 'cancelada'))) order by i.n_item), '[]'::jsonb)
      from nfe_itens i where i.nota_id = n.id));
end $$;

-- ---------- abrir o pedido de devolução ----------
create or replace function public.pv_devolucao_abrir(p_empresa uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare c pv_config; n nfe_notas; fav uuid := nullif(p ->> 'favorecido_id', '')::uuid; v_id uuid; v_num int; x jsonb; it nfe_itens; mot jsonb;
  hoje date := (now() at time zone 'America/Recife')::date; q numeric; ja numeric; vu numeric; tot numeric := 0; n_it int := 0; cheia boolean := true;
  sol text := coalesce(nullif(p ->> 'solucao', ''), 'a_definir'); descr text := nullif(btrim(p ->> 'descricao'), ''); ret boolean := coalesce((p ->> 'retorna_mercadoria')::boolean, true);
begin
  if not public.comercial_pode_editar(p_empresa) or not coalesce(public._mfa_ok(p_empresa), false) then raise exception 'Sem permissão para abrir devolução.'; end if;
  if fav is null or not exists (select 1 from favorecidos where id = fav and empresa_id = p_empresa) or not public.comercial_ve_cliente(p_empresa, fav) then raise exception 'Cliente não encontrado ou fora da sua carteira.'; end if;
  c := public._pv_cfg_garante(p_empresa);
  select y into mot from jsonb_array_elements(c.motivos) y where y ->> 'codigo' = p ->> 'motivo';
  if mot is null then raise exception 'Escolha o motivo da devolução.'; end if;
  if sol not in ('a_definir', 'credito', 'reposicao', 'reembolso', 'abatimento') then raise exception 'Solução inválida.'; end if;
  if c.exigir_descricao and coalesce(length(descr), 0) < 10 then raise exception 'Descreva o que aconteceu (ao menos 10 letras).'; end if;
  if jsonb_typeof(p -> 'itens') is distinct from 'array' or jsonb_array_length(p -> 'itens') = 0 then raise exception 'Informe ao menos um item devolvido.'; end if;
  if jsonb_array_length(p -> 'itens') > 200 then raise exception 'Até 200 itens por devolução.'; end if;
  if nullif(p ->> 'nota_id', '') is not null then
    select * into n from nfe_notas where id = (p ->> 'nota_id')::uuid and empresa_id = p_empresa;
    if n.id is null or n.tipo <> 'saida' or not n.emissao_propria or n.situacao <> 'autorizada' then raise exception 'A nota informada não é uma venda autorizada desta empresa.'; end if;
    if public._pv_nota_cliente(n) is distinct from fav then raise exception 'A nota % não é deste cliente.', n.numero; end if;
  end if;
  perform pg_advisory_xact_lock(hashtext('pv_devolucoes:' || p_empresa::text));
  select coalesce(max(numero), 0) + 1 into v_num from pv_devolucoes where empresa_id = p_empresa;
  insert into pv_devolucoes(empresa_id, numero, favorecido_id, cliente_nome, nota_id, nota_numero, nota_emissao, motivo, motivo_nome, descricao, solicitante, solucao, retorna_mercadoria,
                            prazo_analise, aberta_por_nome)
  values (p_empresa, v_num, fav, (select left(coalesce(nullif(btrim(nome_fantasia), ''), nome), 160) from favorecidos where id = fav), n.id, n.numero, n.emissao, mot ->> 'codigo', mot ->> 'nome', left(descr, 2000), nullif(left(btrim(p ->> 'solicitante'), 120), ''), sol, ret,
          hoje + c.prazo_analise_dias, public._pv_nome())
  returning id into v_id;
  for x in select * from jsonb_array_elements(p -> 'itens') loop
    q := nullif(x ->> 'quantidade', '')::numeric;
    if q is null or q <= 0 then raise exception 'Quantidade inválida em um dos itens.'; end if;
    if nullif(x ->> 'nfe_item_id', '') is not null then
      if n.id is null then raise exception 'Item de nota informado sem a nota.'; end if;
      select * into it from nfe_itens where id = (x ->> 'nfe_item_id')::uuid and nota_id = n.id;
      if it.id is null then raise exception 'Um dos itens não pertence à nota %.', n.numero; end if;
      select coalesce(sum(di.quantidade), 0) into ja from pv_devolucao_itens di join pv_devolucoes d on d.id = di.devolucao_id where di.nfe_item_id = it.id and d.situacao not in ('recusada', 'cancelada');
      if q + ja > it.qcom + 0.0001 then raise exception 'O item "%" tem % % na nota e % já em devolução: não cabe devolver %.', left(it.xprod, 60), trim(to_char(it.qcom, 'FM999999990.####')), coalesce(it.ucom, ''), trim(to_char(ja, 'FM999999990.####')), trim(to_char(q, 'FM999999990.####')); end if;
      if q + ja < it.qcom - 0.0001 then cheia := false; end if;
      insert into pv_devolucao_itens(empresa_id, devolucao_id, nfe_item_id, codigo, descricao, unidade, quantidade, valor_unit, valor)
      values (p_empresa, v_id, it.id, it.cprod, it.xprod, it.ucom, q, coalesce(it.vuncom, 0), round(q * coalesce(it.vuncom, 0), 2));
      tot := tot + round(q * coalesce(it.vuncom, 0), 2);
    else
      vu := coalesce(nullif(x ->> 'valor_unit', '')::numeric, 0);
      if length(btrim(coalesce(x ->> 'descricao', ''))) < 2 or vu < 0 then raise exception 'Item sem nota precisa de descrição e de valor unitário válido.'; end if;
      insert into pv_devolucao_itens(empresa_id, devolucao_id, codigo, descricao, unidade, quantidade, valor_unit, valor)
      values (p_empresa, v_id, nullif(btrim(x ->> 'codigo'), ''), left(btrim(x ->> 'descricao'), 200), nullif(btrim(x ->> 'unidade'), ''), q, vu, round(q * vu, 2));
      tot := tot + round(q * vu, 2); cheia := false;
    end if;
    n_it := n_it + 1;
  end loop;
  if n.id is not null and n_it < (select count(*) from nfe_itens where nota_id = n.id) then cheia := false; end if;
  update pv_devolucoes set valor = tot, total = (n.id is not null and cheia) where id = v_id;
  perform public._pv_log(v_id, 'Devolução nº ' || v_num || ' aberta: ' || (mot ->> 'nome') || coalesce(', nota ' || n.numero, '') || '.');
  perform public._notificar_u(p_empresa, public._usuarios_papel(p_empresa, c.autoriza_papeis), 'posvenda', 'Devolução nº ' || v_num || ' aguardando análise',
    (select left(coalesce(nome_fantasia, nome), 60) from favorecidos where id = fav) || ': ' || (mot ->> 'nome'), '#/comercial/pos-venda?id=' || v_id, v_id, false);
  return v_id;
end $$;

-- ---------- analisar: autorizar ou recusar ----------
create or replace function public.pv_devolucao_analisar(p_id uuid, p_autorizar boolean, p jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare d pv_devolucoes; c pv_config; obs text := nullif(btrim(p ->> 'obs'), ''); sol text := nullif(p ->> 'solucao', ''); hoje date := (now() at time zone 'America/Recife')::date;
begin
  select * into d from pv_devolucoes where id = p_id for update;
  if d.id is null or not public._pv_autoriza(d.empresa_id, d.valor) then
    raise exception 'Devolução não encontrada ou sem alçada para analisar%.', case when d.id is not null and (select valor_alcada from pv_config where empresa_id = d.empresa_id) is not null
      and d.valor > (select valor_alcada from pv_config where empresa_id = d.empresa_id) then ' (acima do valor de alçada: só administrador ou diretor)' else '' end; end if;
  if d.situacao <> 'solicitada' then raise exception 'A devolução nº % já foi analisada.', d.numero; end if;
  if not p_autorizar and coalesce(length(obs), 0) < 5 then raise exception 'Informe o motivo da recusa.'; end if;
  if sol is not null and sol not in ('a_definir', 'credito', 'reposicao', 'reembolso', 'abatimento') then raise exception 'Solução inválida.'; end if;
  c := public._pv_cfg_garante(d.empresa_id);
  update pv_devolucoes set situacao = case when p_autorizar then 'autorizada' else 'recusada' end, analisada_por = public._pv_nome(), analisada_em = now(), analise_obs = left(obs, 1000),
         solucao = coalesce(sol, solucao), retorna_mercadoria = coalesce((p ->> 'retorna_mercadoria')::boolean, retorna_mercadoria),
         prazo_retorno = case when p_autorizar and coalesce((p ->> 'retorna_mercadoria')::boolean, retorna_mercadoria) then hoje + c.prazo_retorno_dias end, atualizado_em = now()
   where id = d.id;
  perform public._pv_log(d.id, case when p_autorizar then 'Devolução autorizada' else 'Devolução recusada' end || coalesce(': ' || obs, '') || '.');
  perform public._notificar_u(d.empresa_id, array[d.aberta_por], 'posvenda', 'Devolução nº ' || d.numero || case when p_autorizar then ' autorizada' else ' recusada' end, left(coalesce(obs, d.motivo_nome), 140), '#/comercial/pos-venda?id=' || d.id, d.id, false);
end $$;

-- ---------- receber a mercadoria devolvida (conferência física) ----------
create or replace function public.pv_devolucao_receber(p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare d pv_devolucoes; x jsonb; dt date := coalesce(nullif(p ->> 'data', '')::date, (now() at time zone 'America/Recife')::date); q numeric; dif int := 0;
begin
  select * into d from pv_devolucoes where id = p_id for update;
  if d.id is null or not (public.pode_editar(d.empresa_id) or public.pode_estoque(d.empresa_id)) then raise exception 'Devolução não encontrada ou sem permissão para receber.'; end if;
  if d.situacao <> 'autorizada' then raise exception 'Só a devolução autorizada pode ser recebida (a nº % está %).', d.numero, d.situacao; end if;
  if not d.retorna_mercadoria then raise exception 'Esta devolução não prevê retorno de mercadoria: conclua direto.'; end if;
  if dt > (now() at time zone 'America/Recife')::date then raise exception 'A data do recebimento não pode ser futura.'; end if;
  if dt < (d.aberta_em at time zone 'America/Recife')::date then raise exception 'A data do recebimento não pode ser anterior à abertura da devolução.'; end if;
  for x in select * from jsonb_array_elements(coalesce(p -> 'itens', '[]'::jsonb)) loop
    q := nullif(x ->> 'quantidade_recebida', '')::numeric;
    if q is null or q < 0 then raise exception 'Quantidade recebida inválida.'; end if;
    update pv_devolucao_itens set quantidade_recebida = q where id = (x ->> 'id')::uuid and devolucao_id = d.id;
    if not found then raise exception 'Item que não é desta devolução.'; end if;
  end loop;
  update pv_devolucao_itens set quantidade_recebida = quantidade where devolucao_id = d.id and quantidade_recebida is null;
  select count(*) into dif from pv_devolucao_itens where devolucao_id = d.id and quantidade_recebida is distinct from quantidade;
  update pv_devolucoes set situacao = 'recebida', recebida_em = dt, recebida_por = public._pv_nome(), nf_devolucao = nullif(left(btrim(p ->> 'nf_devolucao'), 60), ''),
         recebimento_obs = nullif(left(btrim(p ->> 'obs'), 1000), ''), atualizado_em = now() where id = d.id;
  perform public._pv_log(d.id, 'Mercadoria recebida em ' || to_char(dt, 'DD/MM/YYYY') || coalesce(', NF de devolução ' || nullif(btrim(p ->> 'nf_devolucao'), ''), '')
    || case when dif > 0 then ' — ' || dif || ' item(ns) com quantidade diferente da pedida' else '' end || '.');
  if dif > 0 then perform public._notificar_u(d.empresa_id, array[d.aberta_por], 'posvenda', 'Devolução nº ' || d.numero || ': recebida com divergência', dif || ' item(ns) com quantidade diferente da pedida', '#/comercial/pos-venda?id=' || d.id, d.id, false); end if;
end $$;

-- ---------- concluir: registra a solução dada ao cliente ----------
create or replace function public.pv_devolucao_concluir(p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare d pv_devolucoes; sol text := nullif(p ->> 'solucao', ''); doc text := nullif(btrim(p ->> 'documento'), '');
begin
  select * into d from pv_devolucoes where id = p_id for update;
  if d.id is null or not public.pode_editar(d.empresa_id) then raise exception 'Devolução não encontrada ou sem permissão para concluir (administrador ou financeiro).'; end if;
  if not (d.situacao = 'recebida' or (d.situacao = 'autorizada' and not d.retorna_mercadoria)) then
    raise exception 'A devolução nº % ainda não pode ser concluída: %.', d.numero, case when d.situacao = 'autorizada' then 'falta receber a mercadoria' else 'está ' || d.situacao end; end if;
  sol := coalesce(sol, d.solucao);
  if sol not in ('credito', 'reposicao', 'reembolso', 'abatimento') then raise exception 'Informe a solução dada ao cliente (crédito, reposição, reembolso ou abatimento).'; end if;
  if coalesce(length(doc), 0) < 3 then raise exception 'Informe o documento que comprova a solução (nota de reposição, crédito lançado, comprovante).'; end if;
  update pv_devolucoes set situacao = 'concluida', solucao = sol, conclusao_doc = left(doc, 200), conclusao_obs = nullif(left(btrim(p ->> 'obs'), 1000), ''),
         concluida_por = public._pv_nome(), concluida_em = now(), atualizado_em = now() where id = d.id;
  perform public._pv_log(d.id, 'Devolução concluída: ' || case sol when 'credito' then 'crédito para o cliente' when 'reposicao' then 'reposição do material' when 'reembolso' then 'reembolso' else 'abatimento' end || ' (' || doc || ').');
  perform public._notificar_u(d.empresa_id, array[d.aberta_por], 'posvenda', 'Devolução nº ' || d.numero || ' concluída', left(doc, 140), '#/comercial/pos-venda?id=' || d.id, d.id, false);
end $$;

-- ---------- cancelar (antes de a mercadoria voltar) e comentar ----------
create or replace function public.pv_devolucao_cancelar(p_id uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare d pv_devolucoes;
begin
  select * into d from pv_devolucoes where id = p_id for update;
  if d.id is null or not (public.comercial_pode_editar(d.empresa_id) and public.comercial_ve_cliente(d.empresa_id, d.favorecido_id))
     or not (d.aberta_por = auth.uid() or public._pv_autoriza(d.empresa_id, 0)) then raise exception 'Devolução não encontrada ou sem permissão para cancelar (quem abriu ou quem autoriza).'; end if;
  if d.situacao not in ('solicitada', 'autorizada') then raise exception 'A devolução nº % não pode mais ser cancelada (está %).', d.numero, d.situacao; end if;
  if coalesce(length(btrim(p_motivo)), 0) < 5 then raise exception 'Informe o motivo do cancelamento.'; end if;
  update pv_devolucoes set situacao = 'cancelada', cancelada_motivo = left(btrim(p_motivo), 500), atualizado_em = now() where id = d.id;
  perform public._pv_log(d.id, 'Devolução cancelada: ' || btrim(p_motivo) || '.');
end $$;

create or replace function public.pv_devolucao_comentar(p_id uuid, p_texto text) returns void
language plpgsql security definer set search_path = public as $$
declare d pv_devolucoes;
begin
  select * into d from pv_devolucoes where id = p_id;
  if d.id is null or not ((public.comercial_pode_editar(d.empresa_id) and public.comercial_ve_cliente(d.empresa_id, d.favorecido_id)) or public.pode_estoque(d.empresa_id)) then raise exception 'Devolução não encontrada ou sem permissão.'; end if;
  if coalesce(length(btrim(p_texto)), 0) < 2 then raise exception 'Escreva o comentário.'; end if;
  perform public._pv_log(d.id, btrim(p_texto), 'comentario');
end $$;

-- liga (ou desliga) a não conformidade da Qualidade que trata a causa da devolução
create or replace function public.pv_devolucao_rnc(p_id uuid, p_rnc uuid) returns void
language plpgsql security definer set search_path = public as $$
declare d pv_devolucoes; r qual_rnc;
begin
  select * into d from pv_devolucoes where id = p_id for update;
  if d.id is null or not (public.comercial_pode_editar(d.empresa_id) and public.comercial_ve_cliente(d.empresa_id, d.favorecido_id)) then raise exception 'Devolução não encontrada ou sem permissão.'; end if;
  if p_rnc is not null then
    select * into r from qual_rnc where id = p_rnc and empresa_id = d.empresa_id;
    if r.id is null then raise exception 'Não conformidade não encontrada nesta empresa.'; end if;
  end if;
  update pv_devolucoes set rnc_id = p_rnc, atualizado_em = now() where id = d.id;
  perform public._pv_log(d.id, case when p_rnc is null then 'Não conformidade desvinculada.' else 'Ligada à não conformidade nº ' || r.numero || '.' end);
end $$;

-- ---------- visão única do cliente ----------
create or replace function public.pv_cliente_visao(p_empresa uuid, p_fav uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f favorecidos; doc text; de date := (now() at time zone 'America/Recife')::date - 365;
begin
  select * into f from favorecidos where id = p_fav and empresa_id = p_empresa;
  if f.id is null or not public.comercial_ve_cliente(p_empresa, p_fav) then raise exception 'Cliente não encontrado ou fora da sua carteira.'; end if;
  doc := regexp_replace(coalesce(f.documento, ''), '\D', '', 'g');
  return jsonb_build_object(
    'cliente', jsonb_build_object('id', f.id, 'nome', f.nome, 'nome_fantasia', f.nome_fantasia, 'documento', f.documento, 'municipio', f.municipio, 'uf', f.uf, 'telefone', f.telefone, 'email', f.email, 'ativo', f.ativo),
    'notas', (select coalesce(jsonb_agg(x order by x ->> 'emissao' desc), '[]'::jsonb) from (
        select jsonb_build_object('id', n.id, 'numero', n.numero, 'emissao', n.emissao, 'valor', n.v_nf,
          'entrega', (select jsonb_build_object('situacao', cn.situacao, 'entregue_em', cn.entregue_em, 'recebedor', cn.recebedor_nome, 'canhoto', cn.canhoto_path is not null) from log_carga_notas cn where cn.nota_id = n.id order by cn.entregue_em desc nulls last limit 1)) x
        from nfe_notas n where n.empresa_id = p_empresa and n.tipo = 'saida' and n.emissao_propria and n.situacao = 'autorizada' and coalesce(n.finalidade, '1') = '1'
          and n.emissao >= de and (n.favorecido_id = p_fav or (n.favorecido_id is null and doc <> '' and n.dest_doc = doc))
        order by n.emissao desc limit 60) t),
    'ocorrencias', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'tipo', o.tipo, 'descricao', o.descricao, 'nao_entregue', o.nao_entregue, 'criado_em', o.criado_em, 'resolvida_em', o.resolvida_em, 'resolucao', o.resolucao, 'nota', n.numero) order by o.criado_em desc), '[]'::jsonb)
      from log_ocorrencias o join log_carga_notas cn on cn.id = o.carga_nota_id join nfe_notas n on n.id = cn.nota_id
      where o.empresa_id = p_empresa and o.criado_em >= de and (n.favorecido_id = p_fav or (n.favorecido_id is null and doc <> '' and n.dest_doc = doc))),
    'reclamacoes', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'numero', r.numero, 'descricao', left(r.descricao, 300), 'gravidade', r.gravidade, 'situacao', r.situacao, 'aberta_em', r.aberta_em, 'encerrada_em', r.encerrada_em,
        'prazo_resposta', r.prazo_resposta, 'respondida_em', r.respondida_em, 'cliente_aceite', r.cliente_aceite, 'custo', r.custo, 'origem', r.origem) order by r.aberta_em desc), '[]'::jsonb)
      from qual_rnc r where r.empresa_id = p_empresa and r.favorecido_id = p_fav and r.origem = 'cliente'),
    'devolucoes', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'numero', d.numero, 'motivo_nome', d.motivo_nome, 'situacao', d.situacao, 'valor', d.valor, 'aberta_em', d.aberta_em, 'nota_numero', d.nota_numero, 'solucao', d.solucao, 'concluida_em', d.concluida_em) order by d.aberta_em desc), '[]'::jsonb)
      from pv_devolucoes d where d.empresa_id = p_empresa and d.favorecido_id = p_fav),
    'contatos', (select coalesce(jsonb_agg(x order by x ->> 'data' desc), '[]'::jsonb) from (select jsonb_build_object('id', i.id, 'tipo', i.tipo, 'data', i.data, 'resumo', left(i.resumo, 300), 'proximo_contato', i.proximo_contato, 'proximo_assunto', i.proximo_assunto, 'concluido', i.concluido) x
        from comercial_interacoes i where i.empresa_id = p_empresa and i.favorecido_id = p_fav order by i.data desc limit 30) t),
    'atendimentos', (select coalesce(jsonb_agg(x order by x ->> 'ultima_em' desc), '[]'::jsonb) from (select jsonb_build_object('id', a.id, 'situacao', a.situacao, 'resumo', left(a.resumo, 300), 'criado_em', a.criado_em, 'ultima_em', a.ultima_em, 'motivo_transferencia', a.motivo_transferencia) x
        from atd_conversas a where a.empresa_id = p_empresa and a.favorecido_id = p_fav and not a.simulada order by a.ultima_em desc nulls last limit 20) t));
end $$;

do $$ declare f text; begin
  foreach f in array array['pv_config_salvar(uuid,jsonb)', 'pv_nota_itens(uuid)', 'pv_devolucao_abrir(uuid,jsonb)', 'pv_devolucao_analisar(uuid,boolean,jsonb)', 'pv_devolucao_receber(uuid,jsonb)',
      'pv_devolucao_concluir(uuid,jsonb)', 'pv_devolucao_cancelar(uuid,text)', 'pv_devolucao_comentar(uuid,text)', 'pv_devolucao_rnc(uuid,uuid)', 'pv_cliente_visao(uuid,uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
