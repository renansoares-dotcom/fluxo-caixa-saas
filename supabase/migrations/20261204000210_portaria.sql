-- Portaria, etapa 1 (SQL 210) — 04/12/2026.
-- Pedido do Renan: "Precisaremos de uma ferramenta para a portaria. Registro de carros que entram e saem, documentos recebidos..."
-- Escolhas dele: registrar veículos, visitantes e prestadores, documentos e encomendas e saída de material; uso em
-- computador na guarita; cada porteiro com login próprio em um perfil novo ("portaria") que só enxerga a portaria.
--   1) perfil "portaria" (não é membro pleno: não lê financeiro, cadastros nem relatórios);
--   2) port_config: tudo o que é regra fica em parâmetro (quem opera, quem consulta, quem autoriza saída, quem cancela,
--      setores, tipos de documento, o que é obrigatório, prazos dos alertas);
--   3) port_acessos: veículos e pessoas, com entrada e saída (veículo próprio: saída e retorno, com quilometragem);
--   4) port_protocolos: documentos e encomendas recebidos, com a baixa na retirada;
--   5) port_saidas: saída de material por nota fiscal ou por autorização, com o retorno quando o material volta;
--   6) aviso ao destinatário (visitante, veículo, documento) e à portaria (autorização de saída).
-- A portaria REGISTRA. Nada é gerado no financeiro, no estoque ou no fiscal. Gravação só pelas funções.
-- Aditivo e reexecutável.

alter type public.papel_membro add value if not exists 'portaria';

-- o porteiro não é membro "pleno" (mesma regra de motorista e colaborador)
do $mig$
declare r record; v_def text; v_novo text;
begin
  for r in select * from (values ('public.is_membro(uuid)'), ('public.minhas_empresas()'), ('public.prob_ve(uuid)')) t(f) loop
    v_def := pg_get_functiondef(r.f::regprocedure);
    if v_def like '%''colaborador'', ''portaria'')%' then continue; end if;
    v_novo := replace(v_def, '''motorista'', ''colaborador'')', '''motorista'', ''colaborador'', ''portaria'')');
    if v_novo = v_def then raise exception 'SQL 210: a função % não tem o trecho esperado; nada foi alterado.', r.f; end if;
    execute v_novo;
  end loop;
end $mig$;

-- ---------- tabelas ----------
create table if not exists public.port_config (
  empresa_id uuid primary key references public.empresas(id) on delete cascade,
  opera_papeis text[] not null default '{admin,portaria}'
    check (opera_papeis <@ array['admin', 'diretor', 'financeiro', 'compras', 'producao', 'portaria'] and 'admin' = any(opera_papeis)),
  consulta_papeis text[] not null default '{admin,diretor,financeiro}'
    check (consulta_papeis <@ array['admin', 'diretor', 'financeiro', 'leitura', 'compras', 'vendas', 'producao'] and 'admin' = any(consulta_papeis)),
  autoriza_papeis text[] not null default '{admin,diretor,financeiro}'
    check (autoriza_papeis <@ array['admin', 'diretor', 'financeiro', 'compras', 'vendas', 'producao'] and 'admin' = any(autoriza_papeis)),
  cancela_papeis text[] not null default '{admin}'
    check (cancela_papeis <@ array['admin', 'diretor', 'financeiro', 'portaria'] and 'admin' = any(cancela_papeis)),
  setores text[] not null default '{Administrativo,Financeiro,Compras,Comercial,Produção,Almoxarifado,Expedição,Manutenção,Qualidade,RH,Diretoria}'
    check (cardinality(setores) between 1 and 40),
  tipos_documento text[] not null default '{Correspondência,Nota fiscal,Boleto,Encomenda,Documento,Outro}'
    check (cardinality(tipos_documento) between 1 and 30),
  exigir_documento boolean not null default true,      -- documento de quem entra (motorista, visitante, prestador)
  exigir_destino boolean not null default true,        -- setor ou pessoa procurada
  saida_exige_autorizacao boolean not null default true,   -- material sem nota fiscal só sai com autorização registrada
  avisar_destinatario boolean not null default true,
  retroativo_horas int not null default 12 check (retroativo_horas between 0 and 72),          -- até quantas horas atrás o porteiro pode lançar
  horas_alerta_permanencia int not null default 12 check (horas_alerta_permanencia between 1 and 240),
  dias_alerta_protocolo int not null default 3 check (dias_alerta_protocolo between 1 and 60),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.port_acessos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  numero int not null,
  tipo text not null check (tipo in ('veiculo', 'pessoa')),
  categoria text not null check (categoria in ('descarga', 'carga', 'visitante', 'prestador', 'colaborador', 'proprio', 'outro')),
  placa text check (placa is null or placa ~ '^[A-Z0-9]{5,8}$'),
  veiculo text check (veiculo is null or length(veiculo) <= 80),                 -- modelo, cor
  pessoa_nome text not null check (length(btrim(pessoa_nome)) between 2 and 120),   -- motorista ou visitante
  pessoa_documento text check (pessoa_documento is null or length(pessoa_documento) <= 30),
  empresa_origem text check (empresa_origem is null or length(empresa_origem) <= 120),
  acompanhantes int not null default 0 check (acompanhantes between 0 and 60),
  destino_setor text, destino_nome text check (destino_nome is null or length(destino_nome) <= 120),
  destino_user uuid,
  motivo text check (motivo is null or length(motivo) <= 300),
  documento_ref text check (documento_ref is null or length(documento_ref) <= 60),   -- nota fiscal, pedido, ordem de serviço
  cracha text check (cracha is null or length(cracha) <= 20),                        -- crachá de visitante entregue
  entrada_em timestamptz, saida_em timestamptz,
  km_saida numeric(10,1) check (km_saida is null or km_saida >= 0),
  km_retorno numeric(10,1) check (km_retorno is null or km_retorno >= 0),
  situacao text not null check (situacao in ('dentro', 'fora', 'encerrado', 'cancelado')),   -- "fora": veículo próprio que saiu e não voltou
  aberto_por uuid default auth.uid(), aberto_por_nome text, fechado_por_nome text,
  fechamento_obs text check (fechamento_obs is null or length(fechamento_obs) <= 500),
  cancelado_motivo text, cancelado_por_nome text,
  criado_em timestamptz not null default now(),
  unique (empresa_id, numero),
  check (tipo = 'pessoa' or placa is not null),
  check (categoria <> 'proprio' or tipo = 'veiculo')
);
create index if not exists port_acessos_e on public.port_acessos(empresa_id, situacao);
create index if not exists port_acessos_p on public.port_acessos(empresa_id, placa) where placa is not null;
create index if not exists port_acessos_d on public.port_acessos(empresa_id, criado_em desc);

create table if not exists public.port_protocolos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  numero int not null,
  tipo text not null,
  remetente text not null check (length(btrim(remetente)) between 2 and 120),
  entregador text check (entregador is null or length(entregador) <= 120),      -- Correios, transportadora, motoboy
  referencia text check (referencia is null or length(referencia) <= 80),       -- nº da nota, AR, código de rastreio
  volumes int not null default 1 check (volumes between 1 and 999),
  descricao text check (descricao is null or length(descricao) <= 500),
  destino_setor text, destino_nome text check (destino_nome is null or length(destino_nome) <= 120),
  destino_user uuid,
  recebido_em timestamptz not null default now(), recebido_por uuid default auth.uid(), recebido_por_nome text,
  situacao text not null default 'aguardando' check (situacao in ('aguardando', 'entregue', 'devolvido', 'cancelado')),
  baixa_em timestamptz, baixa_para text check (baixa_para is null or length(baixa_para) <= 120), baixa_por_nome text,
  baixa_obs text check (baixa_obs is null or length(baixa_obs) <= 500),
  cancelado_motivo text, cancelado_por_nome text,
  unique (empresa_id, numero)
);
create index if not exists port_protocolos_e on public.port_protocolos(empresa_id, situacao);
create index if not exists port_protocolos_d on public.port_protocolos(empresa_id, recebido_em desc);

create table if not exists public.port_saidas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  numero int not null,
  origem text not null check (origem in ('nota', 'autorizacao')),
  nota_numero text check (nota_numero is null or length(nota_numero) <= 20),
  nota_id uuid references public.nfe_notas(id) on delete set null,     -- nota de saída encontrada na plataforma (conferência)
  descricao text not null check (length(btrim(descricao)) between 2 and 500),   -- o material
  quantidade text check (quantidade is null or length(quantidade) <= 60),
  destino text check (destino is null or length(destino) <= 160),
  motivo text check (motivo is null or length(motivo) <= 300),
  portador_nome text check (portador_nome is null or length(portador_nome) <= 120),
  portador_documento text check (portador_documento is null or length(portador_documento) <= 30),
  placa text check (placa is null or placa ~ '^[A-Z0-9]{5,8}$'),
  retorna boolean not null default false, previsao_retorno date,
  autorizada_por uuid, autorizada_por_nome text, autorizada_em timestamptz,
  situacao text not null check (situacao in ('autorizada', 'saiu', 'retornou', 'cancelada')),
  saiu_em timestamptz, liberada_por_nome text,
  retornou_em timestamptz, retorno_por_nome text, retorno_obs text check (retorno_obs is null or length(retorno_obs) <= 500),
  cancelado_motivo text, cancelado_por_nome text,
  criado_em timestamptz not null default now(),
  unique (empresa_id, numero)
);
create index if not exists port_saidas_e on public.port_saidas(empresa_id, situacao);
create index if not exists port_saidas_d on public.port_saidas(empresa_id, criado_em desc);
create index if not exists port_saidas_n on public.port_saidas(nota_id) where nota_id is not null;

-- ---------- quem pode ----------
-- o padrão dos parâmetros vem da tabela: garante a linha da empresa antes de ler
create or replace function public._port_cfg(p_empresa uuid) returns public.port_config language plpgsql security definer set search_path = public as $$
declare c port_config;
begin
  select * into c from port_config where empresa_id = p_empresa;
  if not found then
    insert into port_config(empresa_id) values (p_empresa) on conflict (empresa_id) do nothing;
    select * into c from port_config where empresa_id = p_empresa;
  end if;
  return c;
end $$;
-- perfil na lista do parâmetro; o perfil nulo de quem não é da empresa nunca passa
create or replace function public._port_tem(p_empresa uuid, p_lista text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public._mfa_ok(p_empresa), false) and coalesce(public.papel_em(p_empresa), '') = any(coalesce(
    (select case p_lista when 'opera' then c.opera_papeis when 'consulta' then c.consulta_papeis when 'autoriza' then c.autoriza_papeis when 'cancela' then c.cancela_papeis end
       from port_config c where c.empresa_id = p_empresa),
    case p_lista when 'opera' then array['admin', 'portaria'] when 'cancela' then array['admin'] else array['admin', 'diretor', 'financeiro'] end)) $$;
create or replace function public.port_opera(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public._port_tem(p_empresa, 'opera') $$;
create or replace function public.port_autoriza(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public._port_tem(p_empresa, 'autoriza') $$;
create or replace function public.port_cancela(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public._port_tem(p_empresa, 'cancela') $$;
-- enxerga a portaria: quem opera, quem consulta e quem autoriza saída
create or replace function public.port_ve(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public._port_tem(p_empresa, 'opera') or public._port_tem(p_empresa, 'consulta') or public._port_tem(p_empresa, 'autoriza') $$;
create or replace function public._port_nome() returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim((select m.nome from membros m where m.user_id = auth.uid() and nullif(btrim(m.nome), '') is not null limit 1)), ''), split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), '—') $$;
create or replace function public._port_placa(p text) returns text language sql immutable as $$
  select nullif(upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')), '') $$;
-- hora informada pelo porteiro: nunca no futuro, e para trás só até o limite do parâmetro
create or replace function public._port_quando(p_empresa uuid, p text) returns timestamptz language plpgsql security definer set search_path = public as $$
declare q timestamptz := nullif(p, '')::timestamptz; h int := (public._port_cfg(p_empresa)).retroativo_horas;
begin
  if q is null then return now(); end if;
  if q > now() + interval '5 minutes' then raise exception 'A hora informada está no futuro.'; end if;
  if q < now() - make_interval(hours => h) then raise exception 'A portaria lança no máximo % hora(s) para trás (parâmetro).', h; end if;
  return least(q, now());
end $$;
-- destinatário: precisa ser pessoa da empresa
create or replace function public._port_dest(p_empresa uuid, p_user uuid) returns uuid language sql stable security definer set search_path = public as $$
  select m.user_id from membros m where m.empresa_id = p_empresa and m.user_id = p_user limit 1 $$;
create or replace function public._port_numero(p_empresa uuid, p_tabela text) returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtext(p_tabela || p_empresa::text));
  execute format('select coalesce(max(numero), 0) + 1 from public.%I where empresa_id = $1', p_tabela) into n using p_empresa;
  return n;
end $$;
revoke all on function public._port_cfg(uuid), public._port_tem(uuid, text), public._port_nome(), public._port_placa(text), public._port_quando(uuid, text),
  public._port_dest(uuid, uuid), public._port_numero(uuid, text) from public, anon, authenticated;

alter table public.port_config enable row level security;
alter table public.port_acessos enable row level security;
alter table public.port_protocolos enable row level security;
alter table public.port_saidas enable row level security;
drop policy if exists port_config_sel on public.port_config;
create policy port_config_sel on public.port_config for select to authenticated using (public.port_ve(empresa_id));
drop policy if exists port_acessos_sel on public.port_acessos;
create policy port_acessos_sel on public.port_acessos for select to authenticated using (public.port_ve(empresa_id));
drop policy if exists port_protocolos_sel on public.port_protocolos;
create policy port_protocolos_sel on public.port_protocolos for select to authenticated using (public.port_ve(empresa_id));
drop policy if exists port_saidas_sel on public.port_saidas;
create policy port_saidas_sel on public.port_saidas for select to authenticated using (public.port_ve(empresa_id));
do $$ declare t text; begin
  foreach t in array array['port_config', 'port_acessos', 'port_protocolos', 'port_saidas'] loop
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke insert, update, delete, truncate on public.%I from authenticated', t);   -- gravação só pelas funções
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop trigger if exists zz_auditoria on public.%I', t);
    execute format('create trigger zz_auditoria after insert or update or delete on public.%I for each row execute function public._auditar()', t);
  end loop;
end $$;

insert into public.notif_tipos(codigo, grupo, nome, descricao, urgente, ordem)
values ('portaria', 'Portaria', 'Aviso da portaria', 'Chegou visitante, veículo, documento ou encomenda para você, ou há saída de material autorizada para a portaria liberar.', false, 76)
on conflict (codigo) do nothing;

-- ---------- parâmetros ----------
create or replace function public.port_config_salvar(p_empresa uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare c port_config; s text[]; t text[];
  lista text[]; k text;
begin
  if coalesce(public.papel_em(p_empresa), '') <> 'admin' or not coalesce(public._mfa_ok(p_empresa), false) then raise exception 'Só o administrador altera os parâmetros da portaria.'; end if;
  c := public._port_cfg(p_empresa);
  s := case when p ? 'setores' then array(select distinct btrim(x) from jsonb_array_elements_text(p -> 'setores') x where btrim(x) <> '' order by 1) else c.setores end;
  t := case when p ? 'tipos_documento' then array(select btrim(x) from jsonb_array_elements_text(p -> 'tipos_documento') with ordinality o(x, i) where btrim(x) <> '' group by btrim(x) order by min(i)) else c.tipos_documento end;
  if cardinality(s) not between 1 and 40 or exists (select 1 from unnest(s) x where length(x) > 40) then raise exception 'Informe de 1 a 40 setores, com até 40 letras cada.'; end if;
  if cardinality(t) not between 1 and 30 or exists (select 1 from unnest(t) x where length(x) > 40) then raise exception 'Informe de 1 a 30 tipos de documento, com até 40 letras cada.'; end if;
  foreach k in array array['opera_papeis', 'consulta_papeis', 'autoriza_papeis', 'cancela_papeis'] loop
    if p ? k then
      lista := array(select distinct x from jsonb_array_elements_text(p -> k) x);
      if not ('admin' = any(lista)) then lista := array_append(lista, 'admin'); end if;   -- o administrador nunca fica de fora
      p := jsonb_set(p, array[k], to_jsonb(lista));
    end if;
  end loop;
  update port_config set
    opera_papeis = case when p ? 'opera_papeis' then array(select jsonb_array_elements_text(p -> 'opera_papeis')) else opera_papeis end,
    consulta_papeis = case when p ? 'consulta_papeis' then array(select jsonb_array_elements_text(p -> 'consulta_papeis')) else consulta_papeis end,
    autoriza_papeis = case when p ? 'autoriza_papeis' then array(select jsonb_array_elements_text(p -> 'autoriza_papeis')) else autoriza_papeis end,
    cancela_papeis = case when p ? 'cancela_papeis' then array(select jsonb_array_elements_text(p -> 'cancela_papeis')) else cancela_papeis end,
    setores = s, tipos_documento = t,
    exigir_documento = coalesce((p ->> 'exigir_documento')::boolean, exigir_documento),
    exigir_destino = coalesce((p ->> 'exigir_destino')::boolean, exigir_destino),
    saida_exige_autorizacao = coalesce((p ->> 'saida_exige_autorizacao')::boolean, saida_exige_autorizacao),
    avisar_destinatario = coalesce((p ->> 'avisar_destinatario')::boolean, avisar_destinatario),
    retroativo_horas = coalesce(nullif(p ->> 'retroativo_horas', '')::int, retroativo_horas),
    horas_alerta_permanencia = coalesce(nullif(p ->> 'horas_alerta_permanencia', '')::int, horas_alerta_permanencia),
    dias_alerta_protocolo = coalesce(nullif(p ->> 'dias_alerta_protocolo', '')::int, dias_alerta_protocolo),
    atualizado_em = now()
  where empresa_id = p_empresa;
exception when check_violation then
  raise exception 'Parâmetro fora do permitido: confira os perfis escolhidos e os prazos.';
end $$;

-- pessoas da empresa para o campo "para quem" (o porteiro não lê o cadastro de usuários)
create or replace function public.port_destinatarios(p_empresa uuid) returns table(user_id uuid, nome text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.port_ve(p_empresa) then raise exception 'Sem acesso à portaria desta empresa.'; end if;
  return query
    select m.user_id, coalesce(nullif(btrim(m.nome), ''), split_part(u.email, '@', 1))::text
      from membros m join auth.users u on u.id = m.user_id
     where m.empresa_id = p_empresa and m.papel::text not in ('motorista', 'colaborador', 'portaria')
     order by 2;
end $$;

-- última passagem da placa ou do documento: preenche o cadastro sozinho
create or replace function public.port_sugerir(p_empresa uuid, p_placa text default null, p_documento text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_placa text := public._port_placa(p_placa); v_doc text := nullif(btrim(coalesce(p_documento, '')), ''); a port_acessos;
begin
  if not public.port_opera(p_empresa) then raise exception 'Sem permissão para operar a portaria.'; end if;
  if v_placa is null and v_doc is null then return null; end if;
  select * into a from port_acessos where empresa_id = p_empresa and situacao <> 'cancelado'
     and ((v_placa is not null and placa = v_placa) or (v_placa is null and pessoa_documento = v_doc))
   order by criado_em desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object('placa', a.placa, 'veiculo', a.veiculo, 'pessoa_nome', a.pessoa_nome, 'pessoa_documento', a.pessoa_documento, 'empresa_origem', a.empresa_origem,
    'categoria', a.categoria, 'destino_setor', a.destino_setor, 'situacao', a.situacao, 'numero', a.numero, 'quando', a.criado_em,
    'vezes', (select count(*) from port_acessos x where x.empresa_id = p_empresa and x.situacao <> 'cancelado'
               and ((v_placa is not null and x.placa = v_placa) or (v_placa is null and x.pessoa_documento = v_doc))));
end $$;

-- ---------- veículos e pessoas ----------
-- abre o registro: entrada (ou, no veículo próprio, a saída)
create or replace function public.port_acesso_abrir(p_empresa uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare c port_config; v_tipo text := coalesce(p ->> 'tipo', 'veiculo'); v_cat text := coalesce(p ->> 'categoria', 'visitante');
  v_placa text := public._port_placa(p ->> 'placa'); v_nome text := btrim(coalesce(p ->> 'pessoa_nome', '')); v_doc text := nullif(btrim(coalesce(p ->> 'pessoa_documento', '')), '');
  v_setor text := nullif(btrim(coalesce(p ->> 'destino_setor', '')), ''); v_dnome text := nullif(btrim(coalesce(p ->> 'destino_nome', '')), '');
  v_duser uuid; v_q timestamptz; v_id uuid; v_num int; v_proprio boolean; v_km numeric := nullif(p ->> 'km', '')::numeric; ja int;
begin
  if not public.port_opera(p_empresa) then raise exception 'Sem permissão para operar a portaria.'; end if;
  c := public._port_cfg(p_empresa);
  if v_tipo not in ('veiculo', 'pessoa') then raise exception 'Tipo inválido.'; end if;
  if v_cat not in ('descarga', 'carga', 'visitante', 'prestador', 'colaborador', 'proprio', 'outro') then raise exception 'Categoria inválida.'; end if;
  v_proprio := v_cat = 'proprio';
  if v_proprio and v_tipo <> 'veiculo' then raise exception 'Veículo próprio é sempre um veículo.'; end if;
  if v_tipo = 'pessoa' and v_cat in ('descarga', 'carga') then raise exception 'Carga e descarga são de veículo.'; end if;
  if v_tipo = 'veiculo' and (v_placa is null or v_placa !~ '^[A-Z0-9]{5,8}$') then raise exception 'Informe a placa do veículo.'; end if;
  if length(v_nome) < 2 then raise exception 'Informe o nome de quem %.', case when v_tipo = 'veiculo' then 'dirige' else 'entra' end; end if;
  if c.exigir_documento and v_doc is null and not v_proprio and v_cat <> 'colaborador' then raise exception 'Informe o documento de quem entra (parâmetro da portaria).'; end if;
  if c.exigir_destino and v_setor is null and v_dnome is null and not v_proprio then raise exception 'Informe o setor ou a pessoa procurada.'; end if;
  if v_setor is not null and not (v_setor = any(c.setores)) then raise exception 'Setor fora da lista dos parâmetros.'; end if;
  if p ->> 'destino_user' is not null then
    v_duser := public._port_dest(p_empresa, (p ->> 'destino_user')::uuid);
    if v_duser is null then raise exception 'A pessoa procurada não é usuária desta empresa.'; end if;
  end if;
  if v_tipo = 'veiculo' then
    select numero into ja from port_acessos where empresa_id = p_empresa and placa = v_placa and situacao in ('dentro', 'fora') limit 1;
    if ja is not null then raise exception 'A placa % já tem o registro nº % em aberto. Encerre-o antes de abrir outro.', v_placa, ja; end if;
  end if;
  v_q := public._port_quando(p_empresa, p ->> 'quando');
  v_num := public._port_numero(p_empresa, 'port_acessos');
  insert into port_acessos(empresa_id, numero, tipo, categoria, placa, veiculo, pessoa_nome, pessoa_documento, empresa_origem, acompanhantes,
      destino_setor, destino_nome, destino_user, motivo, documento_ref, cracha, entrada_em, saida_em, km_saida, situacao, aberto_por_nome)
    values (p_empresa, v_num, v_tipo, v_cat, case when v_tipo = 'veiculo' then v_placa end, nullif(btrim(coalesce(p ->> 'veiculo', '')), ''), v_nome, v_doc,
      nullif(btrim(coalesce(p ->> 'empresa_origem', '')), ''), coalesce(nullif(p ->> 'acompanhantes', '')::int, 0), v_setor,
      coalesce(v_dnome, (select d.nome from public.port_destinatarios(p_empresa) d where d.user_id = v_duser)), v_duser,
      nullif(btrim(coalesce(p ->> 'motivo', '')), ''), nullif(btrim(coalesce(p ->> 'documento_ref', '')), ''), nullif(btrim(coalesce(p ->> 'cracha', '')), ''),
      case when v_proprio then null else v_q end, case when v_proprio then v_q end, case when v_proprio then v_km end,
      case when v_proprio then 'fora' else 'dentro' end, public._port_nome())
    returning id into v_id;
  if c.avisar_destinatario and v_duser is not null and not v_proprio then
    perform public._notificar_u(p_empresa, array[v_duser], 'portaria', case when v_tipo = 'veiculo' then 'Veículo na portaria para você' else 'Visitante na portaria para você' end,
      left(v_nome || coalesce(' · ' || nullif(btrim(coalesce(p ->> 'empresa_origem', '')), ''), '') || coalesce(' · placa ' || case when v_tipo = 'veiculo' then v_placa end, ''), 140), null, v_id, false);
  end if;
  return v_id;
end $$;

-- fecha o registro: saída (ou, no veículo próprio, o retorno)
create or replace function public.port_acesso_fechar(p_id uuid, p jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a port_acessos; v_q timestamptz; v_km numeric := nullif(p ->> 'km', '')::numeric;
begin
  select * into a from port_acessos where id = p_id for update;
  if not found then raise exception 'Registro não encontrado.'; end if;
  if not public.port_opera(a.empresa_id) then raise exception 'Sem permissão para operar a portaria.'; end if;
  if a.situacao not in ('dentro', 'fora') then raise exception 'Este registro já está encerrado.'; end if;
  v_q := public._port_quando(a.empresa_id, p ->> 'quando');
  if v_q < coalesce(a.entrada_em, a.saida_em) then raise exception 'A hora não pode ser anterior à abertura do registro.'; end if;
  if a.situacao = 'fora' and v_km is not null and a.km_saida is not null and v_km < a.km_saida then raise exception 'A quilometragem do retorno é menor que a da saída (%).', a.km_saida; end if;
  update port_acessos set situacao = 'encerrado', fechado_por_nome = public._port_nome(), fechamento_obs = nullif(btrim(coalesce(p ->> 'obs', '')), ''),
      saida_em = case when a.situacao = 'dentro' then v_q else saida_em end,
      entrada_em = case when a.situacao = 'fora' then v_q else entrada_em end,
      km_retorno = case when a.situacao = 'fora' then v_km else km_retorno end
   where id = p_id;
end $$;

-- ---------- documentos e encomendas ----------
create or replace function public.port_protocolo_receber(p_empresa uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare c port_config; v_tipo text := btrim(coalesce(p ->> 'tipo', '')); v_rem text := btrim(coalesce(p ->> 'remetente', ''));
  v_setor text := nullif(btrim(coalesce(p ->> 'destino_setor', '')), ''); v_dnome text := nullif(btrim(coalesce(p ->> 'destino_nome', '')), ''); v_duser uuid; v_id uuid; v_num int;
begin
  if not public.port_opera(p_empresa) then raise exception 'Sem permissão para operar a portaria.'; end if;
  c := public._port_cfg(p_empresa);
  if not (v_tipo = any(c.tipos_documento)) then raise exception 'Tipo de documento fora da lista dos parâmetros.'; end if;
  if length(v_rem) < 2 then raise exception 'Informe de quem veio (remetente).'; end if;
  if v_setor is null and v_dnome is null and p ->> 'destino_user' is null then raise exception 'Informe para qual setor ou pessoa é.'; end if;
  if v_setor is not null and not (v_setor = any(c.setores)) then raise exception 'Setor fora da lista dos parâmetros.'; end if;
  if p ->> 'destino_user' is not null then
    v_duser := public._port_dest(p_empresa, (p ->> 'destino_user')::uuid);
    if v_duser is null then raise exception 'O destinatário não é usuário desta empresa.'; end if;
  end if;
  v_num := public._port_numero(p_empresa, 'port_protocolos');
  insert into port_protocolos(empresa_id, numero, tipo, remetente, entregador, referencia, volumes, descricao, destino_setor, destino_nome, destino_user, recebido_em, recebido_por_nome)
    values (p_empresa, v_num, v_tipo, v_rem, nullif(btrim(coalesce(p ->> 'entregador', '')), ''), nullif(btrim(coalesce(p ->> 'referencia', '')), ''),
      coalesce(nullif(p ->> 'volumes', '')::int, 1), nullif(btrim(coalesce(p ->> 'descricao', '')), ''), v_setor,
      coalesce(v_dnome, (select d.nome from public.port_destinatarios(p_empresa) d where d.user_id = v_duser)), v_duser,
      public._port_quando(p_empresa, p ->> 'quando'), public._port_nome())
    returning id into v_id;
  if c.avisar_destinatario and v_duser is not null then
    perform public._notificar_u(p_empresa, array[v_duser], 'portaria', v_tipo || ' na portaria para você',
      left('Protocolo nº ' || v_num || ' · de ' || v_rem || '. Retire na portaria.', 140), null, v_id, false);
  end if;
  return v_id;
end $$;

-- baixa do protocolo: entregue a alguém ou devolvido ao remetente
create or replace function public.port_protocolo_baixar(p_id uuid, p_para text, p_devolvido boolean default false, p_obs text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r port_protocolos; v_para text := nullif(btrim(coalesce(p_para, '')), '');
begin
  select * into r from port_protocolos where id = p_id for update;
  if not found then raise exception 'Protocolo não encontrado.'; end if;
  if not public.port_opera(r.empresa_id) then raise exception 'Sem permissão para operar a portaria.'; end if;
  if r.situacao <> 'aguardando' then raise exception 'Este protocolo já teve baixa.'; end if;
  if not coalesce(p_devolvido, false) and v_para is null then raise exception 'Informe quem retirou.'; end if;
  if coalesce(p_devolvido, false) and nullif(btrim(coalesce(p_obs, '')), '') is null then raise exception 'Informe o motivo da devolução ao remetente.'; end if;
  update port_protocolos set situacao = case when coalesce(p_devolvido, false) then 'devolvido' else 'entregue' end, baixa_em = now(), baixa_para = v_para,
      baixa_por_nome = public._port_nome(), baixa_obs = nullif(btrim(coalesce(p_obs, '')), '')
   where id = p_id;
end $$;

-- ---------- saída de material ----------
-- o escritório autoriza antes; a portaria confere na hora de sair
create or replace function public.port_saida_autorizar(p_empresa uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare c port_config; v_desc text := btrim(coalesce(p ->> 'descricao', '')); v_id uuid; v_num int; v_ret boolean := coalesce((p ->> 'retorna')::boolean, false);
begin
  if not public.port_autoriza(p_empresa) then raise exception 'Seu perfil não autoriza saída de material (parâmetro da portaria).'; end if;
  c := public._port_cfg(p_empresa);
  if length(v_desc) < 2 then raise exception 'Descreva o material que vai sair.'; end if;
  if nullif(btrim(coalesce(p ->> 'motivo', '')), '') is null then raise exception 'Informe o motivo da saída.'; end if;
  v_num := public._port_numero(p_empresa, 'port_saidas');
  insert into port_saidas(empresa_id, numero, origem, descricao, quantidade, destino, motivo, portador_nome, retorna, previsao_retorno,
      autorizada_por, autorizada_por_nome, autorizada_em, situacao)
    values (p_empresa, v_num, 'autorizacao', v_desc, nullif(btrim(coalesce(p ->> 'quantidade', '')), ''), nullif(btrim(coalesce(p ->> 'destino', '')), ''),
      btrim(p ->> 'motivo'), nullif(btrim(coalesce(p ->> 'portador_nome', '')), ''), v_ret, case when v_ret then nullif(p ->> 'previsao_retorno', '')::date end,
      auth.uid(), public._port_nome(), now(), 'autorizada')
    returning id into v_id;
  perform public._notificar_u(p_empresa, public._usuarios_papel(p_empresa, c.opera_papeis), 'portaria', 'Saída de material nº ' || v_num || ' autorizada',
    left(v_desc || coalesce(' · ' || nullif(btrim(coalesce(p ->> 'portador_nome', '')), ''), ''), 140), '#/portaria?aba=saidas', v_id, false);
  return v_id;
end $$;

-- a portaria libera: uma autorização já registrada (p.id) ou uma saída com nota fiscal
create or replace function public.port_saida_liberar(p_empresa uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare c port_config; s port_saidas; v_id uuid := nullif(p ->> 'id', '')::uuid; v_nfnum text := nullif(regexp_replace(coalesce(p ->> 'nota_numero', ''), '\D', '', 'g'), '');
  v_port text := nullif(btrim(coalesce(p ->> 'portador_nome', '')), ''); v_doc text := nullif(btrim(coalesce(p ->> 'portador_documento', '')), '');
  v_placa text := public._port_placa(p ->> 'placa'); v_desc text := btrim(coalesce(p ->> 'descricao', '')); v_nota uuid; v_num int; v_q timestamptz;
  v_ret boolean := coalesce((p ->> 'retorna')::boolean, false);
begin
  if not public.port_opera(p_empresa) then raise exception 'Sem permissão para operar a portaria.'; end if;
  c := public._port_cfg(p_empresa);
  if v_port is null then raise exception 'Informe quem está levando o material.'; end if;
  if v_placa is not null and v_placa !~ '^[A-Z0-9]{5,8}$' then raise exception 'Placa inválida.'; end if;
  v_q := public._port_quando(p_empresa, p ->> 'quando');
  if v_id is not null then
    select * into s from port_saidas where id = v_id and empresa_id = p_empresa for update;
    if not found then raise exception 'Autorização não encontrada.'; end if;
    if s.situacao <> 'autorizada' then raise exception 'Esta autorização já foi usada ou cancelada.'; end if;
    update port_saidas set situacao = 'saiu', saiu_em = v_q, liberada_por_nome = public._port_nome(), portador_nome = v_port, portador_documento = v_doc, placa = v_placa
     where id = v_id;
    return v_id;
  end if;
  if v_nfnum is null and c.saida_exige_autorizacao then raise exception 'Sem nota fiscal, o material só sai com autorização registrada (parâmetro da portaria).'; end if;
  if length(v_desc) < 2 then raise exception 'Descreva o material que está saindo.'; end if;
  if v_nfnum is not null then
    select n.id into v_nota from nfe_notas n where n.empresa_id = p_empresa and n.tipo = 'saida' and n.numero::text = v_nfnum order by n.emissao desc limit 1;
  end if;
  v_num := public._port_numero(p_empresa, 'port_saidas');
  insert into port_saidas(empresa_id, numero, origem, nota_numero, nota_id, descricao, quantidade, destino, motivo, portador_nome, portador_documento, placa,
      retorna, previsao_retorno, autorizada_por_nome, situacao, saiu_em, liberada_por_nome)
    values (p_empresa, v_num, case when v_nfnum is not null then 'nota' else 'autorizacao' end, v_nfnum, v_nota, v_desc, nullif(btrim(coalesce(p ->> 'quantidade', '')), ''),
      nullif(btrim(coalesce(p ->> 'destino', '')), ''), nullif(btrim(coalesce(p ->> 'motivo', '')), ''), v_port, v_doc, v_placa,
      v_ret, case when v_ret then nullif(p ->> 'previsao_retorno', '')::date end, nullif(btrim(coalesce(p ->> 'autorizado_por', '')), ''), 'saiu', v_q, public._port_nome())
    returning id into v_id;
  return v_id;
end $$;

create or replace function public.port_saida_retorno(p_id uuid, p_obs text default null) returns void
language plpgsql security definer set search_path = public as $$
declare s port_saidas;
begin
  select * into s from port_saidas where id = p_id for update;
  if not found then raise exception 'Saída não encontrada.'; end if;
  if not public.port_opera(s.empresa_id) then raise exception 'Sem permissão para operar a portaria.'; end if;
  if s.situacao <> 'saiu' or not s.retorna then raise exception 'Esta saída não está aguardando retorno.'; end if;
  update port_saidas set situacao = 'retornou', retornou_em = now(), retorno_por_nome = public._port_nome(), retorno_obs = nullif(btrim(coalesce(p_obs, '')), '') where id = p_id;
  if s.autorizada_por is not null then
    perform public._notificar_u(s.empresa_id, array[s.autorizada_por], 'portaria', 'Material da saída nº ' || s.numero || ' retornou', left(s.descricao, 140), '#/portaria?aba=saidas', s.id, false);
  end if;
end $$;

-- ---------- cancelar (lançamento errado): quem o parâmetro permitir, sempre com motivo ----------
-- a autorização de saída ainda não usada também pode ser cancelada por quem autoriza
create or replace function public.port_cancelar(p_tipo text, p_id uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare v_emp uuid; v_sit text; v_mot text := nullif(btrim(coalesce(p_motivo, '')), '');
begin
  if p_tipo not in ('acesso', 'protocolo', 'saida') then raise exception 'Tipo inválido.'; end if;
  if v_mot is null or length(v_mot) < 5 then raise exception 'Informe o motivo do cancelamento (pelo menos 5 letras).'; end if;
  if p_tipo = 'acesso' then select empresa_id, situacao into v_emp, v_sit from port_acessos where id = p_id for update;
  elsif p_tipo = 'protocolo' then select empresa_id, situacao into v_emp, v_sit from port_protocolos where id = p_id for update;
  else select empresa_id, situacao into v_emp, v_sit from port_saidas where id = p_id for update; end if;
  if v_emp is null then raise exception 'Registro não encontrado.'; end if;
  if not (public.port_cancela(v_emp) or (p_tipo = 'saida' and v_sit = 'autorizada' and public.port_autoriza(v_emp))) then
    raise exception 'Seu perfil não cancela registros da portaria (parâmetro).'; end if;
  if v_sit in ('cancelado', 'cancelada') then raise exception 'Este registro já está cancelado.'; end if;
  if p_tipo = 'acesso' then update port_acessos set situacao = 'cancelado', cancelado_motivo = left(v_mot, 300), cancelado_por_nome = public._port_nome() where id = p_id;
  elsif p_tipo = 'protocolo' then update port_protocolos set situacao = 'cancelado', cancelado_motivo = left(v_mot, 300), cancelado_por_nome = public._port_nome() where id = p_id;
  else update port_saidas set situacao = 'cancelada', cancelado_motivo = left(v_mot, 300), cancelado_por_nome = public._port_nome() where id = p_id; end if;
end $$;

-- ---------- painel ----------
create or replace function public.port_painel(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c port_config; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not public.port_ve(p_empresa) then raise exception 'Sem acesso à portaria desta empresa.'; end if;
  select * into c from port_config where empresa_id = p_empresa;
  if not found then c.horas_alerta_permanencia := 12; c.dias_alerta_protocolo := 3; end if;
  return jsonb_build_object(
    'veiculos_dentro', (select count(*) from port_acessos where empresa_id = p_empresa and situacao = 'dentro' and tipo = 'veiculo'),
    'pessoas_dentro', (select coalesce(sum(case when tipo = 'pessoa' then 1 else 0 end + acompanhantes), 0) from port_acessos where empresa_id = p_empresa and situacao = 'dentro'),
    'proprios_fora', (select count(*) from port_acessos where empresa_id = p_empresa and situacao = 'fora'),
    'protocolos_aguardando', (select count(*) from port_protocolos where empresa_id = p_empresa and situacao = 'aguardando'),
    'saidas_autorizadas', (select count(*) from port_saidas where empresa_id = p_empresa and situacao = 'autorizada'),
    'retornos_pendentes', (select count(*) from port_saidas where empresa_id = p_empresa and situacao = 'saiu' and retorna),
    'retornos_atrasados', (select count(*) from port_saidas where empresa_id = p_empresa and situacao = 'saiu' and retorna and previsao_retorno < hoje),
    'permanencia_longa', (select count(*) from port_acessos where empresa_id = p_empresa and situacao = 'dentro' and entrada_em < now() - make_interval(hours => c.horas_alerta_permanencia)),
    'protocolos_parados', (select count(*) from port_protocolos where empresa_id = p_empresa and situacao = 'aguardando' and recebido_em < now() - make_interval(days => c.dias_alerta_protocolo)),
    'movimentos_hoje', (select count(*) from port_acessos where empresa_id = p_empresa and situacao <> 'cancelado' and (criado_em at time zone 'America/Sao_Paulo')::date = hoje),
    'horas_alerta', c.horas_alerta_permanencia, 'dias_alerta', c.dias_alerta_protocolo);
end $$;

-- parâmetros para a tela (cria a linha da empresa na primeira vez)
create or replace function public.port_configurar(p_empresa uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c port_config;
begin
  if not public.port_ve(p_empresa) then raise exception 'Sem acesso à portaria desta empresa.'; end if;
  c := public._port_cfg(p_empresa);
  return to_jsonb(c) || jsonb_build_object('opera', public.port_opera(p_empresa), 'autoriza', public.port_autoriza(p_empresa), 'cancela', public.port_cancela(p_empresa),
    'admin', coalesce(public.papel_em(p_empresa), '') = 'admin');
end $$;

do $$ declare f text; begin
  foreach f in array array['port_opera(uuid)', 'port_autoriza(uuid)', 'port_cancela(uuid)', 'port_ve(uuid)', 'port_config_salvar(uuid,jsonb)', 'port_configurar(uuid)',
      'port_destinatarios(uuid)', 'port_sugerir(uuid,text,text)', 'port_acesso_abrir(uuid,jsonb)', 'port_acesso_fechar(uuid,jsonb)', 'port_protocolo_receber(uuid,jsonb)',
      'port_protocolo_baixar(uuid,text,boolean,text)', 'port_saida_autorizar(uuid,jsonb)', 'port_saida_liberar(uuid,jsonb)', 'port_saida_retorno(uuid,text)',
      'port_cancelar(text,uuid,text)', 'port_painel(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
