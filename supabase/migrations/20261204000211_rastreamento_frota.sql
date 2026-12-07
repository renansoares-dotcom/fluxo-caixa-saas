-- Rastreamento da frota, etapa 1 (SQL 211) — 04/12/2026.
-- Pedido do Renan: "Eu queria colocar gps em toda a frota, vou verificar qual será escolhido para criarmos uma espécie de API
-- para acompanhar em tempo real. Se quiser criar o ambiente, pode."
-- O ambiente fica pronto antes de o rastreador ser escolhido, sem depender de fornecedor:
--   1) rast_config: parâmetros (ligado, fornecedor, quem consulta, tempos de parado e sem sinal, limite de velocidade,
--      intervalo de atualização da tela, dias de guarda do histórico) e a chave de recepção (só o resumo criptográfico é guardado);
--   2) rast_dispositivos: o rastreador de cada veículo (identificador que o fornecedor envia) e a última posição;
--   3) rast_posicoes: o histórico das posições, com limpeza automática pelo prazo de guarda;
--   4) rast_receber: porta de entrada única das posições (chamada pela função de borda "rastreamento", nunca pelo navegador);
--   5) rast_frota e rast_trajeto: o que a tela consulta; rast_simular: posição de teste para validar antes do rastreador real.
-- Só leitura de posição: nada é gerado no financeiro, no fiscal ou no estoque. Gravação só pelas funções. Aditivo e reexecutável.

create table if not exists public.rast_config (
  empresa_id uuid primary key references public.empresas(id) on delete cascade,
  ativo boolean not null default false,                 -- recepção ligada
  fornecedor text check (fornecedor is null or length(fornecedor) <= 80),
  consulta_papeis text[] not null default '{admin,diretor,financeiro}'
    check (consulta_papeis <@ array['admin', 'diretor', 'financeiro', 'leitura', 'compras', 'vendas', 'producao', 'portaria'] and 'admin' = any(consulta_papeis)),
  parado_min int not null default 5 check (parado_min between 1 and 240),            -- sem andar há tantos minutos = parado
  sem_sinal_min int not null default 30 check (sem_sinal_min between 2 and 1440),      -- sem posição há tantos minutos = sem sinal
  velocidade_max int not null default 90 check (velocidade_max between 20 and 200),    -- km/h; acima disso a tela destaca
  atualizar_seg int not null default 30 check (atualizar_seg between 10 and 600),      -- de quanto em quanto a tela busca
  guardar_dias int not null default 90 check (guardar_dias between 7 and 730),         -- histórico de posições
  base_lat numeric(9,6) check (base_lat is null or base_lat between -90 and 90),       -- a empresa no mapa
  base_lng numeric(9,6) check (base_lng is null or base_lng between -180 and 180),
  base_raio_m int not null default 300 check (base_raio_m between 50 and 5000),        -- dentro desse raio = na empresa
  chave_resumo text,                                    -- sha256 da chave de recepção; a chave em si não é guardada
  chave_final text, chave_gerada_em timestamptz, chave_gerada_por text,
  ultima_recepcao timestamptz, recebidas bigint not null default 0, recusadas bigint not null default 0,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.rast_dispositivos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  veiculo_id uuid not null references public.log_veiculos(id) on delete cascade,
  identificador text not null check (identificador ~ '^[A-Za-z0-9._:-]{3,64}$'),   -- IMEI ou código que o fornecedor envia
  apelido text check (apelido is null or length(apelido) <= 60),
  ativo boolean not null default true,
  instalado_em date,
  observacao text check (observacao is null or length(observacao) <= 300),
  -- última posição (cópia, para a tela não varrer o histórico)
  lat numeric(9,6), lng numeric(9,6), velocidade numeric(6,1), direcao smallint, ignicao boolean, odometro_km numeric(11,1),
  posicao_em timestamptz, recebido_em timestamptz, movendo_desde timestamptz, parado_desde timestamptz, ultimo_movimento timestamptz,
  criado_em timestamptz not null default now(),
  unique (empresa_id, identificador)
);
create unique index if not exists rast_dispositivos_v on public.rast_dispositivos(veiculo_id) where ativo;   -- um rastreador ativo por veículo
create index if not exists rast_dispositivos_e on public.rast_dispositivos(empresa_id);

create table if not exists public.rast_posicoes (
  id bigserial primary key,
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  dispositivo_id uuid not null references public.rast_dispositivos(id) on delete cascade,
  veiculo_id uuid not null references public.log_veiculos(id) on delete cascade,
  lat numeric(9,6) not null check (lat between -90 and 90),
  lng numeric(9,6) not null check (lng between -180 and 180),
  velocidade numeric(6,1) check (velocidade is null or velocidade between 0 and 400),   -- km/h
  direcao smallint check (direcao is null or direcao between 0 and 360),
  ignicao boolean,
  odometro_km numeric(11,1) check (odometro_km is null or odometro_km >= 0),
  em timestamptz not null,                              -- hora da posição no rastreador
  recebido_em timestamptz not null default now(),
  teste boolean not null default false,                 -- posição lançada pelo botão de teste
  unique (dispositivo_id, em)
);
create index if not exists rast_posicoes_v on public.rast_posicoes(veiculo_id, em desc);
create index if not exists rast_posicoes_e on public.rast_posicoes(empresa_id, em);

-- ---------- quem pode ----------
create or replace function public.rast_ve(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public._mfa_ok(p_empresa), false) and coalesce(public.papel_em(p_empresa), '') = any(
    coalesce((select c.consulta_papeis from rast_config c where c.empresa_id = p_empresa), array['admin', 'diretor', 'financeiro'])) $$;
create or replace function public._rast_admin(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public._mfa_ok(p_empresa), false) and coalesce(public.papel_em(p_empresa), '') = 'admin' $$;
create or replace function public._rast_cfg(p_empresa uuid) returns public.rast_config language plpgsql security definer set search_path = public as $$
declare c rast_config;
begin
  select * into c from rast_config where empresa_id = p_empresa;
  if not found then
    insert into rast_config(empresa_id) values (p_empresa) on conflict (empresa_id) do nothing;
    select * into c from rast_config where empresa_id = p_empresa;
  end if;
  return c;
end $$;
create or replace function public._rast_nome() returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim((select m.nome from membros m where m.user_id = auth.uid() and nullif(btrim(m.nome), '') is not null limit 1)), ''), split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), '—') $$;
-- distância em metros entre dois pontos (haversine)
create or replace function public._rast_dist_m(a_lat numeric, a_lng numeric, b_lat numeric, b_lng numeric) returns numeric language sql immutable as $$
  select (2 * 6371000 * asin(sqrt(power(sin(radians((b_lat - a_lat)::float8) / 2), 2) + cos(radians(a_lat::float8)) * cos(radians(b_lat::float8)) * power(sin(radians((b_lng - a_lng)::float8) / 2), 2))))::numeric $$;
revoke all on function public._rast_admin(uuid), public._rast_cfg(uuid), public._rast_nome(), public._rast_dist_m(numeric, numeric, numeric, numeric) from public, anon, authenticated;

alter table public.rast_config enable row level security;
alter table public.rast_dispositivos enable row level security;
alter table public.rast_posicoes enable row level security;
-- as tabelas não são lidas direto pelo navegador: a tela usa as funções (a chave de recepção nunca sai do banco)
do $$ declare t text; begin
  foreach t in array array['rast_config', 'rast_dispositivos', 'rast_posicoes'] loop
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  drop trigger if exists zz_auditoria on public.rast_config;
  create trigger zz_auditoria after insert or update or delete on public.rast_config for each row execute function public._auditar();
end $$;
comment on table public.rast_config is 'Sem política de linha de propósito: leitura e gravação só pelas funções rast_*.';
comment on table public.rast_dispositivos is 'Sem política de linha de propósito: leitura e gravação só pelas funções rast_*.';
comment on table public.rast_posicoes is 'Sem política de linha de propósito: leitura e gravação só pelas funções rast_*.';

-- ---------- parâmetros ----------
create or replace function public.rast_configurar(p_empresa uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c rast_config;
begin
  if not public.rast_ve(p_empresa) then raise exception 'Sem acesso ao rastreamento desta empresa.'; end if;
  c := public._rast_cfg(p_empresa);
  return (to_jsonb(c) - 'chave_resumo') || jsonb_build_object('admin', public._rast_admin(p_empresa), 'tem_chave', c.chave_resumo is not null);
end $$;

create or replace function public.rast_config_salvar(p_empresa uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare lista text[];
begin
  if not public._rast_admin(p_empresa) then raise exception 'Só o administrador altera os parâmetros do rastreamento.'; end if;
  perform public._rast_cfg(p_empresa);
  if p ? 'consulta_papeis' then
    lista := array(select distinct x from jsonb_array_elements_text(p -> 'consulta_papeis') x);
    if not ('admin' = any(lista)) then lista := array_append(lista, 'admin'); end if;
  end if;
  if (p ? 'base_lat') <> (p ? 'base_lng') or (nullif(p ->> 'base_lat', '') is null) <> (nullif(p ->> 'base_lng', '') is null) then raise exception 'Informe a latitude e a longitude da empresa juntas.'; end if;
  update rast_config set
    ativo = coalesce((p ->> 'ativo')::boolean, ativo),
    fornecedor = case when p ? 'fornecedor' then nullif(btrim(p ->> 'fornecedor'), '') else fornecedor end,
    consulta_papeis = coalesce(lista, consulta_papeis),
    parado_min = coalesce(nullif(p ->> 'parado_min', '')::int, parado_min),
    sem_sinal_min = coalesce(nullif(p ->> 'sem_sinal_min', '')::int, sem_sinal_min),
    velocidade_max = coalesce(nullif(p ->> 'velocidade_max', '')::int, velocidade_max),
    atualizar_seg = coalesce(nullif(p ->> 'atualizar_seg', '')::int, atualizar_seg),
    guardar_dias = coalesce(nullif(p ->> 'guardar_dias', '')::int, guardar_dias),
    base_lat = case when p ? 'base_lat' then nullif(p ->> 'base_lat', '')::numeric else base_lat end,
    base_lng = case when p ? 'base_lng' then nullif(p ->> 'base_lng', '')::numeric else base_lng end,
    base_raio_m = coalesce(nullif(p ->> 'base_raio_m', '')::int, base_raio_m),
    atualizado_em = now()
  where empresa_id = p_empresa;
  if (select ativo and chave_resumo is null from rast_config where empresa_id = p_empresa) then raise exception 'Gere a chave de recepção antes de ligar o rastreamento.'; end if;
exception when check_violation then
  raise exception 'Parâmetro fora do permitido: confira os perfis, os tempos e as coordenadas.';
end $$;

-- gera a chave de recepção: é mostrada uma única vez a quem gerou; o banco guarda só o resumo
create or replace function public.rast_chave_gerar(p_empresa uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public._rast_admin(p_empresa) then raise exception 'Só o administrador gera a chave de recepção.'; end if;
  perform public._rast_cfg(p_empresa);
  update rast_config set chave_resumo = encode(sha256(convert_to(v, 'UTF8')), 'hex'), chave_final = right(v, 4), chave_gerada_em = now(), chave_gerada_por = public._rast_nome(), atualizado_em = now()
   where empresa_id = p_empresa;
  return v;
end $$;

-- ---------- rastreadores ----------
create or replace function public.rast_dispositivo_salvar(p_empresa uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; v_veic uuid := nullif(p ->> 'veiculo_id', '')::uuid; v_ident text := btrim(coalesce(p ->> 'identificador', ''));
  v_ativo boolean := coalesce((p ->> 'ativo')::boolean, true);
begin
  if not public._rast_admin(p_empresa) then raise exception 'Só o administrador cadastra rastreadores.'; end if;
  if v_ident !~ '^[A-Za-z0-9._:-]{3,64}$' then raise exception 'Identificador inválido: use de 3 a 64 letras, números, ponto, traço, dois-pontos ou sublinhado (o IMEI ou o código que o fornecedor envia).'; end if;
  if not exists (select 1 from log_veiculos where id = v_veic and empresa_id = p_empresa) then raise exception 'Veículo não encontrado nesta empresa.'; end if;
  if exists (select 1 from rast_dispositivos where empresa_id = p_empresa and identificador = v_ident and id is distinct from v_id) then raise exception 'Já existe um rastreador com este identificador.'; end if;
  if v_ativo and exists (select 1 from rast_dispositivos where veiculo_id = v_veic and ativo and id is distinct from v_id) then raise exception 'Este veículo já tem um rastreador ativo. Desative o anterior primeiro.'; end if;
  if v_id is null then
    insert into rast_dispositivos(empresa_id, veiculo_id, identificador, apelido, ativo, instalado_em, observacao)
      values (p_empresa, v_veic, v_ident, nullif(btrim(coalesce(p ->> 'apelido', '')), ''), v_ativo, nullif(p ->> 'instalado_em', '')::date, nullif(btrim(coalesce(p ->> 'observacao', '')), ''))
      returning id into v_id;
  else
    update rast_dispositivos set veiculo_id = v_veic, identificador = v_ident, apelido = nullif(btrim(coalesce(p ->> 'apelido', '')), ''), ativo = v_ativo,
        instalado_em = nullif(p ->> 'instalado_em', '')::date, observacao = nullif(btrim(coalesce(p ->> 'observacao', '')), '')
     where id = v_id and empresa_id = p_empresa;
    if not found then raise exception 'Rastreador não encontrado.'; end if;
  end if;
  return v_id;
end $$;

-- exclui o rastreador e o histórico dele (lançado errado); para trocar de aparelho, prefira desativar
create or replace function public.rast_dispositivo_excluir(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_emp uuid;
begin
  select empresa_id into v_emp from rast_dispositivos where id = p_id;
  if v_emp is null then raise exception 'Rastreador não encontrado.'; end if;
  if not public._rast_admin(v_emp) then raise exception 'Só o administrador exclui rastreadores.'; end if;
  delete from rast_dispositivos where id = p_id;
end $$;

-- ---------- recepção das posições ----------
-- grava um lote de posições já no formato padrão; devolve quantas entraram e por que as outras ficaram de fora
create or replace function public._rast_gravar(p_empresa uuid, p_posicoes jsonb, p_teste boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x jsonb; d rast_dispositivos; c rast_config; v_lat numeric; v_lng numeric; v_em timestamptz; v_vel numeric; v_ign boolean; v_odo numeric; v_dir int;
  ok int := 0; desconhecidos text[] := '{}'; invalidas int := 0; repetidas int := 0; v_movendo boolean; n int;
begin
  if p_posicoes is null or jsonb_typeof(p_posicoes) <> 'array' then raise exception 'Envie as posições em uma lista.'; end if;
  if jsonb_array_length(p_posicoes) > 500 then raise exception 'No máximo 500 posições por chamada.'; end if;
  c := public._rast_cfg(p_empresa);
  for x in select * from jsonb_array_elements(p_posicoes) loop
    begin
      v_lat := (x ->> 'lat')::numeric; v_lng := (x ->> 'lng')::numeric; v_em := coalesce(nullif(x ->> 'em', '')::timestamptz, now());
      v_vel := nullif(x ->> 'velocidade', '')::numeric; v_ign := (x ->> 'ignicao')::boolean; v_odo := nullif(x ->> 'odometro_km', '')::numeric; v_dir := nullif(x ->> 'direcao', '')::numeric::int;
    exception when others then invalidas := invalidas + 1; continue; end;
    if v_lat is null or v_lng is null or v_lat not between -90 and 90 or v_lng not between -180 and 180 or (v_lat = 0 and v_lng = 0)
       or v_em > now() + interval '10 minutes' or v_em < now() - interval '30 days' or coalesce(v_vel, 0) not between 0 and 400 or coalesce(v_odo, 0) < 0 then
      invalidas := invalidas + 1; continue;
    end if;
    select * into d from rast_dispositivos where empresa_id = p_empresa and identificador = btrim(coalesce(x ->> 'dispositivo', '')) and ativo;
    if not found then
      if cardinality(desconhecidos) < 20 and not (left(coalesce(x ->> 'dispositivo', '?'), 64) = any(desconhecidos)) then desconhecidos := array_append(desconhecidos, left(coalesce(x ->> 'dispositivo', '?'), 64)); end if;
      continue;
    end if;
    insert into rast_posicoes(empresa_id, dispositivo_id, veiculo_id, lat, lng, velocidade, direcao, ignicao, odometro_km, em, teste)
      values (p_empresa, d.id, d.veiculo_id, v_lat, v_lng, v_vel, case when v_dir between 0 and 360 then v_dir end, v_ign, v_odo, v_em, coalesce(p_teste, false))
      on conflict (dispositivo_id, em) do nothing;
    get diagnostics n = row_count;
    if n = 0 then repetidas := repetidas + 1; continue; end if;
    ok := ok + 1;
    -- a última posição do aparelho só anda para a frente (lotes podem chegar fora de ordem)
    if d.posicao_em is null or v_em >= d.posicao_em then
      -- em movimento: velocidade informada acima de 3 km/h ou, sem velocidade, deslocamento de mais de 60 m desde a última posição
      v_movendo := case when v_vel is not null then v_vel > 3 when d.lat is not null then public._rast_dist_m(d.lat, d.lng, v_lat, v_lng) > 60 else false end;
      update rast_dispositivos set lat = v_lat, lng = v_lng, velocidade = v_vel, direcao = case when v_dir between 0 and 360 then v_dir end, ignicao = v_ign,
          odometro_km = coalesce(v_odo, odometro_km), posicao_em = v_em, recebido_em = now(),
          movendo_desde = case when v_movendo then coalesce(movendo_desde, v_em) end,
          ultimo_movimento = case when v_movendo then v_em else ultimo_movimento end,
          parado_desde = case when v_movendo then null else coalesce(parado_desde, v_em) end
       where id = d.id;
    end if;
  end loop;
  update rast_config set ultima_recepcao = case when ok > 0 then now() else ultima_recepcao end, recebidas = recebidas + ok, recusadas = recusadas + invalidas + cardinality(desconhecidos) where empresa_id = p_empresa;
  return jsonb_build_object('gravadas', ok, 'repetidas', repetidas, 'invalidas', invalidas, 'desconhecidos', to_jsonb(desconhecidos));
end $$;
revoke all on function public._rast_gravar(uuid, jsonb, boolean) from public, anon, authenticated;

-- porta de entrada: só a função de borda "rastreamento" chama, com a chave que o fornecedor recebeu
create or replace function public.rast_receber(p_empresa uuid, p_chave text, p_posicoes jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c rast_config;
begin
  select * into c from rast_config where empresa_id = p_empresa;
  if not found or c.chave_resumo is null or coalesce(p_chave, '') = '' or c.chave_resumo <> encode(sha256(convert_to(p_chave, 'UTF8')), 'hex') then
    return jsonb_build_object('erro', 'chave', 'mensagem', 'Chave de recepção inválida.');
  end if;
  if not c.ativo then return jsonb_build_object('erro', 'desligado', 'mensagem', 'O rastreamento está desligado nos parâmetros.'); end if;
  return public._rast_gravar(p_empresa, p_posicoes, false);
end $$;
revoke all on function public.rast_receber(uuid, text, jsonb) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.rast_receber(uuid, text, jsonb) to service_role; end if; end $$;

-- posição de teste: valida o mapa e os alertas antes de o rastreador real estar ligado
create or replace function public.rast_simular(p_dispositivo uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d rast_dispositivos;
begin
  select * into d from rast_dispositivos where id = p_dispositivo;
  if not found then raise exception 'Rastreador não encontrado.'; end if;
  if not public._rast_admin(d.empresa_id) then raise exception 'Só o administrador lança posição de teste.'; end if;
  if not d.ativo then raise exception 'O rastreador está desativado.'; end if;
  return public._rast_gravar(d.empresa_id, jsonb_build_array(p || jsonb_build_object('dispositivo', d.identificador)), true);
end $$;

-- apaga as posições de teste (e recalcula a última posição de cada aparelho)
create or replace function public.rast_limpar_testes(p_empresa uuid) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public._rast_admin(p_empresa) then raise exception 'Só o administrador apaga as posições de teste.'; end if;
  delete from rast_posicoes where empresa_id = p_empresa and teste;
  get diagnostics n = row_count;
  update rast_dispositivos d set lat = u.lat, lng = u.lng, velocidade = u.velocidade, direcao = u.direcao, ignicao = u.ignicao, posicao_em = u.em, recebido_em = u.recebido_em,
      movendo_desde = null, ultimo_movimento = null, parado_desde = u.em
    from (select d2.id, p.lat, p.lng, p.velocidade, p.direcao, p.ignicao, p.em, p.recebido_em
            from rast_dispositivos d2 left join lateral (select * from rast_posicoes x where x.dispositivo_id = d2.id order by x.em desc limit 1) p on true
           where d2.empresa_id = p_empresa) u
   where d.id = u.id;
  return n;
end $$;

-- ---------- consulta ----------
-- a frota agora: cada veículo com o rastreador, a última posição e a situação calculada pelos parâmetros
create or replace function public.rast_frota(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c rast_config;
begin
  if not public.rast_ve(p_empresa) then raise exception 'Sem acesso ao rastreamento desta empresa.'; end if;
  select * into c from rast_config where empresa_id = p_empresa;
  if not found then c.parado_min := 5; c.sem_sinal_min := 30; c.velocidade_max := 90; c.base_raio_m := 300; end if;
  return jsonb_build_object('agora', now(), 'veiculos', coalesce((select jsonb_agg(jsonb_build_object(
      'veiculo_id', v.id, 'codigo', v.codigo, 'placa', v.placa, 'tipo', v.tipo, 'motorista', v.motorista, 'situacao_veiculo', v.situacao,
      'dispositivo_id', d.id, 'identificador', d.identificador, 'apelido', d.apelido,
      'lat', d.lat, 'lng', d.lng, 'velocidade', d.velocidade, 'direcao', d.direcao, 'ignicao', d.ignicao, 'odometro_km', d.odometro_km,
      'posicao_em', d.posicao_em, 'movendo_desde', d.movendo_desde, 'parado_desde', d.parado_desde,
      'na_base', case when d.lat is not null and c.base_lat is not null then public._rast_dist_m(d.lat, d.lng, c.base_lat, c.base_lng) <= c.base_raio_m end,
      'estado', case when d.id is null then 'sem_rastreador' when d.posicao_em is null then 'sem_posicao'
                     when d.posicao_em < now() - make_interval(mins => c.sem_sinal_min) then 'sem_sinal'
                     when d.ignicao is false and d.movendo_desde is null then 'desligado'
                     -- parada curta (semáforo, fila) ainda conta como em movimento: só vira "parado" depois do tempo do parâmetro
                     when d.movendo_desde is not null or d.ultimo_movimento > d.posicao_em - make_interval(mins => c.parado_min) then 'movendo'
                     else 'parado' end,
      'excesso', coalesce(d.velocidade > c.velocidade_max, false) and d.posicao_em >= now() - make_interval(mins => c.sem_sinal_min)) order by v.codigo)
    from log_veiculos v left join rast_dispositivos d on d.veiculo_id = v.id and d.ativo
   where v.empresa_id = p_empresa and v.situacao <> 'inativo'), '[]'::jsonb));
end $$;

-- o caminho de um veículo em um período (até 2 dias por consulta, no máximo 5.000 pontos)
create or replace function public.rast_trajeto(p_veiculo uuid, p_de timestamptz, p_ate timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_emp uuid;
begin
  select empresa_id into v_emp from log_veiculos where id = p_veiculo;
  if v_emp is null or not public.rast_ve(v_emp) then raise exception 'Sem acesso ao rastreamento deste veículo.'; end if;
  if p_de is null or p_ate is null or p_ate <= p_de or p_ate - p_de > interval '49 hours' then raise exception 'Escolha um período de até 2 dias.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_array(t.lat, t.lng, extract(epoch from t.em)::bigint, t.velocidade, t.ignicao) order by t.em)
    from (select lat, lng, em, velocidade, ignicao from rast_posicoes where veiculo_id = p_veiculo and em between p_de and p_ate order by em desc limit 5000) t), '[]'::jsonb);
end $$;

-- lista dos rastreadores e dos veículos para a aba de cadastro
create or replace function public.rast_dispositivos_lista(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.rast_ve(p_empresa) then raise exception 'Sem acesso ao rastreamento desta empresa.'; end if;
  return jsonb_build_object(
    'dispositivos', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'veiculo_id', d.veiculo_id, 'codigo', v.codigo, 'placa', v.placa, 'identificador', d.identificador, 'apelido', d.apelido, 'ativo', d.ativo,
        'instalado_em', d.instalado_em, 'observacao', d.observacao, 'posicao_em', d.posicao_em, 'posicoes', (select count(*) from rast_posicoes p where p.dispositivo_id = d.id)) order by v.codigo, d.criado_em)
      from rast_dispositivos d join log_veiculos v on v.id = d.veiculo_id where d.empresa_id = p_empresa), '[]'::jsonb),
    'veiculos', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'codigo', v.codigo, 'placa', v.placa, 'tipo', v.tipo) order by v.codigo) from log_veiculos v where v.empresa_id = p_empresa and v.situacao <> 'inativo'), '[]'::jsonb));
end $$;

-- ---------- limpeza do histórico pelo prazo de guarda ----------
create or replace function public._rast_limpar() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from rast_posicoes p using rast_config c where c.empresa_id = p.empresa_id and p.em < now() - make_interval(days => c.guardar_dias);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public._rast_limpar() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('rastreamento-limpar') where exists (select 1 from cron.job where jobname = 'rastreamento-limpar');
    perform cron.schedule('rastreamento-limpar', '41 6 * * *', 'select public._rast_limpar()');   -- 03:41 em Recife, todos os dias
  end if;
end $$;

do $$ declare f text; begin
  foreach f in array array['rast_ve(uuid)', 'rast_configurar(uuid)', 'rast_config_salvar(uuid,jsonb)', 'rast_chave_gerar(uuid)', 'rast_dispositivo_salvar(uuid,jsonb)', 'rast_dispositivo_excluir(uuid)',
      'rast_simular(uuid,jsonb)', 'rast_limpar_testes(uuid)', 'rast_frota(uuid)', 'rast_trajeto(uuid,timestamptz,timestamptz)', 'rast_dispositivos_lista(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
