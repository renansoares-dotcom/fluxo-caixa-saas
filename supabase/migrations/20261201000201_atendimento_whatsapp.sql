-- Atendimento automatizado pelo WhatsApp, com IA (SQL 201) — 01/12/2026.
-- Pedido do Renan: "Quero um atendimento automatizado", com o exemplo de uma conversa em que a IA responde como gente,
-- resolve o que pode e passa para uma pessoa com o contexto, em vez do menu "digite 1, 2, 3".
-- Aditivo. A plataforma já ENVIA pelo WhatsApp oficial (SQL 125); aqui ela passa a RECEBER:
--   • atd_conversas / atd_mensagens: cada conversa por número, com a situação (IA atendendo, aguardando pessoa, com pessoa, encerrada);
--   • atd_config / atd_setores: tudo parametrizado por empresa (liga/desliga, nome e tom do atendente, horário, setores e
--     responsáveis, prazo prometido, assuntos que a IA pode consultar, limite diário, perfis que atendem);
--   • a função de borda "atendimento" recebe o webhook da Meta, chama a IA e envia a resposta. A IA só usa as funções
--     daqui: atd_consultar (catálogo fechado, só dados do próprio contato identificado) e atd_transferir.
-- Segurança: a IA nunca altera cadastro nem financeiro; número não identificado não recebe dado nenhum; as funções da IA
-- só rodam com a chave de serviço (a função de borda), nunca pelo navegador nem sem login.

create table if not exists public.atd_config (
  empresa_id uuid primary key references public.empresas(id) on delete cascade,
  ativo boolean not null default false,                       -- recebe e registra as conversas
  ia_ativa boolean not null default true,                     -- a IA responde (desligada: tudo vai direto para a equipe)
  nome_assistente text not null default 'Assistente' check (length(nome_assistente) between 2 and 40),
  modelo text not null default 'claude-sonnet-5-5' check (modelo ~ '^claude-[a-z0-9.-]+$'),
  instrucoes text check (instrucoes is null or length(instrucoes) <= 4000),   -- tom de voz e orientações da empresa
  fuso text not null default 'America/Recife',
  dias int[] not null default '{1,2,3,4,5}',                  -- 0 = domingo … 6 = sábado
  hora_inicio time not null default '08:00', hora_fim time not null default '18:00',
  prazo_resposta_min int not null default 30 check (prazo_resposta_min between 1 and 2880),
  confiar_telefone boolean not null default true,             -- telefone igual ao do cadastro identifica o contato
  assuntos text[] not null default '{boletos,recebimentos,notas,pedidos_compra,cotacoes}',
  limite_ia_dia int not null default 300 check (limite_ia_dia between 0 and 100000),
  encerrar_horas int not null default 24 check (encerrar_horas between 1 and 720),
  papeis_atender text[] not null default '{admin,diretor,financeiro,compras,vendas}',
  atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid(),
  constraint atd_cfg_horas check (hora_fim > hora_inicio),
  constraint atd_cfg_assuntos check (assuntos <@ array['boletos','recebimentos','notas','pedidos_compra','cotacoes'])
);
create table if not exists public.atd_setores (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null check (length(nome) between 2 and 60),
  quando text check (quando is null or length(quando) <= 400),   -- para a IA: que assuntos vão para este setor
  responsaveis uuid[] not null default '{}',
  prazo_min int check (prazo_min is null or prazo_min between 1 and 2880),
  ordem int not null default 0, ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (empresa_id, nome)
);
create table if not exists public.atd_conversas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  numero text not null check (numero ~ '^\d{10,15}$' or numero = 'simulacao'),
  nome_perfil text,                                           -- nome que a pessoa usa no WhatsApp
  favorecido_id uuid references public.favorecidos(id) on delete set null,
  identificado boolean not null default false,                -- só com isso a IA consulta dados do contato
  identificado_por text check (identificado_por is null or identificado_por in ('telefone', 'atendente', 'simulacao')),
  situacao text not null default 'ia' check (situacao in ('ia', 'aguardando', 'humano', 'encerrada')),
  setor_id uuid references public.atd_setores(id) on delete set null,
  atendente uuid, resumo text, motivo_transferencia text,
  nao_lidas int not null default 0,
  simulada boolean not null default false,
  criado_em timestamptz not null default now(), ultima_em timestamptz not null default now(),
  ultima_cliente_em timestamptz, aguardando_desde timestamptz, encerrada_em timestamptz
);
create index if not exists atd_conv_emp on public.atd_conversas(empresa_id, ultima_em desc);
create unique index if not exists atd_conv_aberta on public.atd_conversas(empresa_id, numero) where situacao <> 'encerrada' and not simulada;
create table if not exists public.atd_mensagens (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  conversa_id uuid not null references public.atd_conversas(id) on delete cascade,
  direcao text not null check (direcao in ('entrada', 'saida', 'interna')),
  autor text not null check (autor in ('contato', 'ia', 'humano', 'sistema')),
  user_id uuid, texto text not null check (length(texto) between 1 and 4096),
  tipo text not null default 'texto',
  situacao text not null default 'recebida' check (situacao in ('recebida', 'pendente', 'enviada', 'erro', 'simulada')),
  provedor_id text, erro text, tokens_entrada int, tokens_saida int,
  criado_em timestamptz not null default now()
);
create index if not exists atd_msg_conv on public.atd_mensagens(conversa_id, criado_em);
create unique index if not exists atd_msg_prov on public.atd_mensagens(provedor_id) where provedor_id is not null;
create index if not exists atd_msg_ia_dia on public.atd_mensagens(empresa_id, criado_em) where autor = 'ia';

-- quem atende: administrador ou perfil escolhido nos parâmetros
create or replace function public._atd_pode(p_empresa uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public._mfa_ok(p_empresa) and (public.is_admin(p_empresa)
    or public.papel_em(p_empresa) = any(coalesce((select papeis_atender from atd_config where empresa_id = p_empresa), '{admin,diretor,financeiro,compras,vendas}')));
$$;
revoke all on function public._atd_pode(uuid) from public, anon;
grant execute on function public._atd_pode(uuid) to authenticated;

alter table public.atd_config enable row level security;
alter table public.atd_setores enable row level security;
alter table public.atd_conversas enable row level security;
alter table public.atd_mensagens enable row level security;
drop policy if exists atd_config_sel on public.atd_config; drop policy if exists atd_setores_sel on public.atd_setores;
drop policy if exists atd_conversas_sel on public.atd_conversas; drop policy if exists atd_mensagens_sel on public.atd_mensagens;
create policy atd_config_sel on public.atd_config for select to authenticated using (public._atd_pode(empresa_id));
create policy atd_setores_sel on public.atd_setores for select to authenticated using (public._atd_pode(empresa_id));
create policy atd_conversas_sel on public.atd_conversas for select to authenticated using (public._atd_pode(empresa_id));
create policy atd_mensagens_sel on public.atd_mensagens for select to authenticated using (public._atd_pode(empresa_id));
grant select on public.atd_config, public.atd_setores, public.atd_conversas, public.atd_mensagens to authenticated;   -- gravação só pelas funções abaixo
drop trigger if exists zz_auditoria on public.atd_config;
create trigger zz_auditoria after insert or update or delete on public.atd_config for each row execute function public._auditar();
drop trigger if exists zz_auditoria on public.atd_setores;
create trigger zz_auditoria after insert or update or delete on public.atd_setores for each row execute function public._auditar();

insert into public.notif_tipos(codigo, grupo, nome, descricao, urgente, ordem)
values ('atendimento', 'Comercial', 'Conversa do WhatsApp aguardando atendimento', 'O atendente automático passou uma conversa para a equipe, ou o contato pediu para falar com uma pessoa.', true, 57)
on conflict (codigo) do nothing;

-- telefone → chave de comparação: DDD + 8 últimos dígitos (ignora o 55 e o nono dígito, que a Meta às vezes omite)
create or replace function public._atd_fone(p text) returns text language sql immutable as $$
  select case when length(d) >= 10 then substr(d, 1, 2) || right(d, 8) end
  from (select case when length(x) >= 12 and left(x, 2) = '55' then substr(x, 3) else x end as d
        from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as x) a) b;
$$;
create or replace function public._atd_no_horario(c public.atd_config, p_quando timestamptz default now()) returns boolean
language sql stable as $$
  select extract(dow from p_quando at time zone c.fuso)::int = any(c.dias)
     and (p_quando at time zone c.fuso)::time >= c.hora_inicio and (p_quando at time zone c.fuso)::time < c.hora_fim;
$$;

-- ------------------------------------------------------------ parâmetros (administrador)
create or replace function public.atd_acesso(p_empresa uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pode', public._atd_pode(p_empresa), 'admin', public.is_admin(p_empresa) and public._mfa_ok(p_empresa),
    'configurado', exists(select 1 from atd_config where empresa_id = p_empresa),
    'whatsapp', exists(select 1 from wa_config where empresa_id = p_empresa and ativo and phone_number_id is not null));
$$;
create or replace function public.atd_config_salvar(p_empresa uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.is_admin(p_empresa) and public._mfa_ok(p_empresa)) then raise exception 'Só o administrador muda os parâmetros do atendimento.'; end if;
  insert into atd_config(empresa_id) values (p_empresa) on conflict (empresa_id) do nothing;
  update atd_config set
    ativo = coalesce((p ->> 'ativo')::boolean, ativo), ia_ativa = coalesce((p ->> 'ia_ativa')::boolean, ia_ativa),
    nome_assistente = coalesce(nullif(btrim(p ->> 'nome_assistente'), ''), nome_assistente), modelo = coalesce(nullif(p ->> 'modelo', ''), modelo),
    instrucoes = case when p ? 'instrucoes' then nullif(btrim(p ->> 'instrucoes'), '') else instrucoes end,
    dias = case when p ? 'dias' then array(select jsonb_array_elements_text(p -> 'dias')::int) else dias end,
    hora_inicio = coalesce((p ->> 'hora_inicio')::time, hora_inicio), hora_fim = coalesce((p ->> 'hora_fim')::time, hora_fim),
    prazo_resposta_min = coalesce((p ->> 'prazo_resposta_min')::int, prazo_resposta_min),
    confiar_telefone = coalesce((p ->> 'confiar_telefone')::boolean, confiar_telefone),
    assuntos = case when p ? 'assuntos' then array(select jsonb_array_elements_text(p -> 'assuntos')) else assuntos end,
    limite_ia_dia = coalesce((p ->> 'limite_ia_dia')::int, limite_ia_dia), encerrar_horas = coalesce((p ->> 'encerrar_horas')::int, encerrar_horas),
    papeis_atender = case when p ? 'papeis_atender' then array(select distinct x from unnest(array['admin'] || array(select jsonb_array_elements_text(p -> 'papeis_atender'))) x) else papeis_atender end,
    atualizado_em = now(), atualizado_por = auth.uid()
  where empresa_id = p_empresa;
  if exists(select 1 from atd_config where empresa_id = p_empresa and (dias = '{}' or not dias <@ '{0,1,2,3,4,5,6}')) then raise exception 'Escolha os dias de atendimento.'; end if;
end $$;
create or replace function public.atd_setor_salvar(p_empresa uuid, p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid := p_id; r uuid[];
begin
  if not (public.is_admin(p_empresa) and public._mfa_ok(p_empresa)) then raise exception 'Só o administrador muda os setores do atendimento.'; end if;
  r := coalesce(array(select jsonb_array_elements_text(coalesce(p -> 'responsaveis', '[]'::jsonb))::uuid), '{}');
  if exists(select 1 from unnest(r) x where not exists(select 1 from membros m where m.empresa_id = p_empresa and m.user_id = x)) then raise exception 'Responsável que não é da empresa.'; end if;
  if v is null then
    insert into atd_setores(empresa_id, nome, quando, responsaveis, prazo_min, ordem, ativo)
    values (p_empresa, btrim(p ->> 'nome'), nullif(btrim(p ->> 'quando'), ''), r, (p ->> 'prazo_min')::int, coalesce((p ->> 'ordem')::int, 0), coalesce((p ->> 'ativo')::boolean, true)) returning id into v;
  else
    update atd_setores set nome = btrim(p ->> 'nome'), quando = nullif(btrim(p ->> 'quando'), ''), responsaveis = r, prazo_min = (p ->> 'prazo_min')::int,
      ordem = coalesce((p ->> 'ordem')::int, ordem), ativo = coalesce((p ->> 'ativo')::boolean, ativo) where id = v and empresa_id = p_empresa;
    if not found then raise exception 'Setor não encontrado.'; end if;
  end if;
  return v;
end $$;

-- ------------------------------------------------------------ internas (IA e equipe)
create or replace function public._atd_sistema(p_conversa uuid, p_texto text) returns void
language sql security definer set search_path = public as $$
  insert into atd_mensagens(empresa_id, conversa_id, direcao, autor, user_id, texto, situacao)
  select empresa_id, id, 'interna', 'sistema', auth.uid(), left(p_texto, 4096), 'recebida' from atd_conversas where id = p_conversa;
$$;
-- passa a conversa para a equipe: usada pela IA (chave de serviço) e por quem atende
create or replace function public._atd_transferir(p_conversa uuid, p_setor uuid, p_resumo text, p_motivo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c atd_conversas; cfg atd_config; s atd_setores; quem uuid[]; prazo int;
begin
  select * into c from atd_conversas where id = p_conversa for update;
  if c.id is null or c.situacao = 'encerrada' then raise exception 'Conversa não encontrada ou encerrada.'; end if;
  select * into cfg from atd_config where empresa_id = c.empresa_id;
  select * into s from atd_setores where id = p_setor and empresa_id = c.empresa_id and ativo;
  prazo := coalesce(s.prazo_min, cfg.prazo_resposta_min, 30);
  update atd_conversas set situacao = 'aguardando', setor_id = s.id, atendente = null, resumo = left(nullif(btrim(p_resumo), ''), 1000),
    motivo_transferencia = left(nullif(btrim(p_motivo), ''), 300), aguardando_desde = now(), ultima_em = now() where id = c.id;
  perform public._atd_sistema(c.id, format('Passada para a equipe%s. %s', case when s.id is not null then ' (' || s.nome || ')' else '' end, coalesce('Resumo: ' || nullif(btrim(p_resumo), ''), '')));
  if not c.simulada then
    quem := case when s.id is not null and cardinality(s.responsaveis) > 0 then s.responsaveis
                 else public._usuarios_papel(c.empresa_id, coalesce(cfg.papeis_atender, '{admin}')) end;
    perform public._notificar_u(c.empresa_id, quem, 'atendimento', format('WhatsApp: %s aguarda atendimento', coalesce(c.nome_perfil, c.numero)),
      left(coalesce(nullif(btrim(p_resumo), ''), 'O contato pediu para falar com uma pessoa.'), 300), '#/comercial/atendimento?c=' || c.id, c.id, true);
  end if;
  return jsonb_build_object('setor', s.nome, 'prazo_min', prazo, 'no_horario', case when cfg.empresa_id is null then true else public._atd_no_horario(cfg) end,
    'responsavel', (select split_part(coalesce(nullif(btrim(m.nome), ''), split_part(u.email, '@', 1)), ' ', 1) from membros m left join auth.users u on u.id = m.user_id
                    where s.id is not null and cardinality(s.responsaveis) = 1 and m.empresa_id = c.empresa_id and m.user_id = s.responsaveis[1]));
end $$;

-- ------------------------------------------------------------ chave de serviço: webhook e IA
-- registra a mensagem que chegou; abre a conversa (ou reabre uma nova se a anterior ficou parada) e identifica o contato
create or replace function public.atd_receber(p_phone_id text, p_de text, p_nome text, p_texto text, p_tipo text, p_provedor_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e uuid; cfg atd_config; c atd_conversas; f uuid; nf int; m uuid; nova boolean := false; ia_hoje int;
begin
  select w.empresa_id into e from wa_config w where w.phone_number_id = p_phone_id limit 1;
  select * into cfg from atd_config where empresa_id = e and ativo;
  if cfg.empresa_id is null then return jsonb_build_object('ignorada', true, 'motivo', 'atendimento desligado para este número'); end if;
  if p_provedor_id is not null and exists(select 1 from atd_mensagens where provedor_id = p_provedor_id) then return jsonb_build_object('ignorada', true, 'motivo', 'repetida'); end if;
  if p_de !~ '^\d{10,15}$' then return jsonb_build_object('ignorada', true, 'motivo', 'número inválido'); end if;
  select * into c from atd_conversas where empresa_id = e and numero = p_de and situacao <> 'encerrada' and not simulada for update;
  if c.id is not null and c.ultima_em < now() - make_interval(hours => cfg.encerrar_horas) then
    update atd_conversas set situacao = 'encerrada', encerrada_em = now() where id = c.id;
    perform public._atd_sistema(c.id, 'Encerrada por falta de movimento.');
    c := null;
  end if;
  if c.id is null then
    if cfg.confiar_telefone then
      select count(*), (array_agg(id))[1] into nf, f from favorecidos where empresa_id = e and coalesce(ativo, true) and public._atd_fone(telefone) = public._atd_fone(p_de);
      if nf <> 1 then f := null; end if;                       -- nenhum ou mais de um cadastro com o telefone: não identifica
    end if;
    insert into atd_conversas(empresa_id, numero, nome_perfil, favorecido_id, identificado, identificado_por, situacao, aguardando_desde)
    values (e, p_de, left(nullif(btrim(p_nome), ''), 80), f, f is not null, case when f is not null then 'telefone' end,
            case when cfg.ia_ativa then 'ia' else 'aguardando' end, case when cfg.ia_ativa then null else now() end) returning * into c;
    nova := true;
  end if;
  insert into atd_mensagens(empresa_id, conversa_id, direcao, autor, texto, tipo, situacao, provedor_id)
  values (e, c.id, 'entrada', 'contato', left(coalesce(nullif(btrim(p_texto), ''), '[mensagem sem texto]'), 4096), coalesce(nullif(p_tipo, ''), 'texto'), 'recebida', p_provedor_id) returning id into m;
  update atd_conversas set ultima_em = now(), ultima_cliente_em = now(), nao_lidas = nao_lidas + 1,
    nome_perfil = coalesce(left(nullif(btrim(p_nome), ''), 80), nome_perfil) where id = c.id;
  select count(*) into ia_hoje from atd_mensagens where empresa_id = e and autor = 'ia' and criado_em >= now() - interval '24 hours';
  if nova and not cfg.ia_ativa and not c.simulada then
    perform public._notificar_u(e, public._usuarios_papel(e, cfg.papeis_atender), 'atendimento', format('WhatsApp: nova conversa de %s', coalesce(c.nome_perfil, c.numero)),
      left(coalesce(p_texto, ''), 300), '#/comercial/atendimento?c=' || c.id, c.id, true);
  end if;
  return jsonb_build_object('conversa', c.id, 'empresa', e, 'mensagem', m, 'nova', nova, 'situacao', c.situacao,
    'responder_ia', c.situacao = 'ia' and cfg.ia_ativa and ia_hoje < cfg.limite_ia_dia, 'limite_atingido', c.situacao = 'ia' and cfg.ia_ativa and ia_hoje >= cfg.limite_ia_dia);
end $$;

-- o que a IA precisa saber para responder
create or replace function public.atd_contexto(p_conversa uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c atd_conversas; cfg atd_config; fv favorecidos;
begin
  select * into c from atd_conversas where id = p_conversa;
  if c.id is null then return null; end if;
  select * into cfg from atd_config where empresa_id = c.empresa_id;
  select * into fv from favorecidos where id = c.favorecido_id;
  return jsonb_build_object(
    'conversa', jsonb_build_object('id', c.id, 'situacao', c.situacao, 'numero', c.numero, 'simulada', c.simulada, 'nome_perfil', c.nome_perfil),
    'empresa', (select nome from empresas where id = c.empresa_id),
    'phone_number_id', (select phone_number_id from wa_config where empresa_id = c.empresa_id and ativo),
    'config', jsonb_build_object('ia_ativa', cfg.ia_ativa, 'nome_assistente', cfg.nome_assistente, 'modelo', cfg.modelo, 'instrucoes', cfg.instrucoes,
      'prazo_resposta_min', cfg.prazo_resposta_min, 'assuntos', to_jsonb(cfg.assuntos), 'dias', to_jsonb(cfg.dias),
      'hora_inicio', to_char(cfg.hora_inicio, 'HH24:MI'), 'hora_fim', to_char(cfg.hora_fim, 'HH24:MI'), 'fuso', cfg.fuso),
    'no_horario', public._atd_no_horario(cfg),
    'agora', to_char(now() at time zone cfg.fuso, 'YYYY-MM-DD HH24:MI'),
    'contato', jsonb_build_object('identificado', c.identificado and fv.id is not null, 'nome', fv.nome, 'tipo', fv.tipo),
    'setores', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'nome', s.nome, 'quando', s.quando, 'prazo_min', coalesce(s.prazo_min, cfg.prazo_resposta_min)) order by s.ordem, s.nome)
                         from atd_setores s where s.empresa_id = c.empresa_id and s.ativo), '[]'::jsonb),
    'ultima_entrada', (select id from atd_mensagens where conversa_id = c.id and direcao = 'entrada' order by criado_em desc, id desc limit 1),
    'historico', coalesce((select jsonb_agg(jsonb_build_object('autor', h.autor, 'texto', h.texto) order by h.criado_em, h.id)
                           from (select * from atd_mensagens where conversa_id = c.id and direcao <> 'interna' order by criado_em desc, id desc limit 30) h), '[]'::jsonb));
end $$;

-- catálogo fechado: só dados do PRÓPRIO contato identificado, só os assuntos ligados nos parâmetros
create or replace function public.atd_consultar(p_conversa uuid, p_assunto text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c atd_conversas; cfg atd_config; r jsonb;
begin
  select * into c from atd_conversas where id = p_conversa;
  select * into cfg from atd_config where empresa_id = c.empresa_id;
  if c.id is null then raise exception 'Conversa não encontrada.'; end if;
  if not (c.identificado and c.favorecido_id is not null) then
    return jsonb_build_object('erro', 'Contato não identificado: não informe dado nenhum. Passe para a equipe confirmar quem é.');
  end if;
  if not (p_assunto = any(cfg.assuntos)) then
    return jsonb_build_object('erro', 'Assunto não liberado para o atendente automático. Passe para a equipe.');
  end if;
  if p_assunto = 'boletos' then                               -- o que o contato tem a nos pagar
    select coalesce(jsonb_agg(x order by x ->> 'vencimento'), '[]'::jsonb) into r from (
      select jsonb_build_object('vencimento', l.data, 'documento', l.documento, 'descricao', l.descricao, 'valor', l.valor,
        'vencido', l.data < current_date, 'linha_digitavel', (select b.linha_digitavel from portal_boletos b where b.lancamento_id = l.id limit 1)) x
      from lancamentos l join plano_contas p on p.id = l.plano_id
      where l.empresa_id = c.empresa_id and l.favorecido_id = c.favorecido_id and l.status = 'Em aberto' and p.tipo = 'E'
      order by l.data limit 20) t;
  elsif p_assunto = 'recebimentos' then                       -- o que temos a pagar ao contato, e o que pagamos há pouco
    select jsonb_build_object(
      'a_receber', coalesce((select jsonb_agg(jsonb_build_object('previsto_para', l.data, 'documento', l.documento, 'valor', l.valor,
          'em_conferencia', coalesce(l.pagamento_bloqueado, false)) order by l.data)
        from (select l.* from lancamentos l join plano_contas p on p.id = l.plano_id
              where l.empresa_id = c.empresa_id and l.favorecido_id = c.favorecido_id and l.status = 'Em aberto' and p.tipo = 'S' order by l.data limit 20) l), '[]'::jsonb),
      'pagos_60_dias', coalesce((select jsonb_agg(jsonb_build_object('pago_em', l.data, 'documento', l.documento, 'valor', l.valor) order by l.data desc)
        from (select l.* from lancamentos l join plano_contas p on p.id = l.plano_id
              where l.empresa_id = c.empresa_id and l.favorecido_id = c.favorecido_id and l.status = 'Pago' and p.tipo = 'S' and l.data >= current_date - 60 order by l.data desc limit 20) l), '[]'::jsonb)) into r;
  elsif p_assunto = 'notas' then
    select coalesce(jsonb_agg(jsonb_build_object('numero', n.numero, 'emissao', n.emissao, 'valor', n.v_nf, 'tipo', n.tipo, 'situacao', n.situacao) order by n.emissao desc), '[]'::jsonb) into r
    from (select * from nfe_notas where empresa_id = c.empresa_id and favorecido_id = c.favorecido_id order by emissao desc limit 10) n;
  elsif p_assunto = 'pedidos_compra' then                     -- pedidos que fizemos a este fornecedor
    select coalesce(jsonb_agg(jsonb_build_object('pedido', p.numero, 'data', p.data_pedido, 'entrega_prevista', p.entrega_prevista, 'total', p.total, 'situacao', p.status) order by p.data_pedido desc), '[]'::jsonb) into r
    from (select * from compras_pedidos where empresa_id = c.empresa_id and favorecido_id = c.favorecido_id and status not in ('rascunho', 'aguardando', 'cancelado') order by data_pedido desc limit 10) p;
  else                                                        -- cotacoes: convites enviados a este fornecedor
    select coalesce(jsonb_agg(jsonb_build_object('enviada_em', v.criado_em::date, 'situacao', v.situacao, 'responder_ate', v.expira_em, 'respondida_em', v.respondido_em::date) order by v.criado_em desc), '[]'::jsonb) into r
    from (select * from compras_cotacao_convites where empresa_id = c.empresa_id and favorecido_id = c.favorecido_id order by criado_em desc limit 10) v;
  end if;
  return jsonb_build_object('assunto', p_assunto, 'hoje', current_date, 'dados', r);
end $$;

create or replace function public.atd_ia_transferir(p_conversa uuid, p_setor uuid, p_resumo text, p_motivo text) returns jsonb
language sql security definer set search_path = public as $$ select public._atd_transferir(p_conversa, p_setor, p_resumo, p_motivo); $$;

-- registra o que saiu (IA) ou atualiza o envio de uma mensagem pendente (pessoa)
create or replace function public.atd_registrar_saida(p_conversa uuid, p_texto text, p_situacao text, p_provedor_id text, p_erro text, p_tin int, p_tout int, p_mensagem uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid := p_mensagem;
begin
  if v is not null then
    update atd_mensagens set situacao = p_situacao, provedor_id = p_provedor_id, erro = left(p_erro, 500) where id = v and conversa_id = p_conversa and situacao = 'pendente';
  else
    insert into atd_mensagens(empresa_id, conversa_id, direcao, autor, texto, situacao, provedor_id, erro, tokens_entrada, tokens_saida)
    select empresa_id, id, 'saida', 'ia', left(p_texto, 4096), p_situacao, p_provedor_id, left(p_erro, 500), p_tin, p_tout from atd_conversas where id = p_conversa returning id into v;
    update atd_conversas set ultima_em = now() where id = p_conversa;
  end if;
  return v;
end $$;

do $$ declare f text; begin
  foreach f in array array['atd_receber(text,text,text,text,text,text)', 'atd_contexto(uuid)', 'atd_consultar(uuid,text)', 'atd_ia_transferir(uuid,uuid,text,text)',
    'atd_registrar_saida(uuid,text,text,text,text,int,int,uuid)', '_atd_transferir(uuid,uuid,text,text)', '_atd_sistema(uuid,text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- ------------------------------------------------------------ equipe (usuário logado)
create or replace function public._atd_conv(p_conversa uuid) returns public.atd_conversas
language plpgsql security definer set search_path = public as $$
declare c atd_conversas;
begin
  select * into c from atd_conversas where id = p_conversa for update;
  if c.id is null or not public._atd_pode(c.empresa_id) then raise exception 'Conversa não encontrada ou sem acesso.'; end if;
  return c;
end $$;
revoke all on function public._atd_conv(uuid) from public, anon, authenticated;

create or replace function public.atd_pode_conversa(p_conversa uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pode', public._atd_pode(c.empresa_id), 'admin', public.is_admin(c.empresa_id), 'simulada', c.simulada, 'empresa', c.empresa_id)
  from atd_conversas c where c.id = p_conversa;
$$;
create or replace function public.atd_assumir(p_conversa uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c atd_conversas := public._atd_conv(p_conversa);
begin
  if c.situacao = 'encerrada' then raise exception 'Conversa encerrada.'; end if;
  update atd_conversas set situacao = 'humano', atendente = auth.uid(), nao_lidas = 0 where id = c.id;
  perform public._atd_sistema(c.id, 'Atendimento assumido pela equipe.');
end $$;
create or replace function public.atd_enviar(p_conversa uuid, p_texto text) returns uuid
language plpgsql security definer set search_path = public as $$
declare c atd_conversas := public._atd_conv(p_conversa); v uuid; t text := btrim(coalesce(p_texto, ''));
begin
  if c.situacao = 'encerrada' then raise exception 'Conversa encerrada.'; end if;
  if length(t) < 1 or length(t) > 4096 then raise exception 'Escreva a mensagem (até 4.096 caracteres).'; end if;
  if not c.simulada and (c.ultima_cliente_em is null or c.ultima_cliente_em < now() - interval '24 hours') then
    raise exception 'Passaram mais de 24 horas da última mensagem do contato: o WhatsApp só aceita resposta livre dentro desse prazo.';
  end if;
  if c.situacao <> 'humano' or c.atendente is distinct from auth.uid() then
    update atd_conversas set situacao = 'humano', atendente = auth.uid() where id = c.id;
    if c.situacao <> 'humano' then perform public._atd_sistema(c.id, 'Atendimento assumido pela equipe.'); end if;
  end if;
  insert into atd_mensagens(empresa_id, conversa_id, direcao, autor, user_id, texto, situacao)
  values (c.empresa_id, c.id, 'saida', 'humano', auth.uid(), t, case when c.simulada then 'simulada' else 'pendente' end) returning id into v;
  update atd_conversas set ultima_em = now(), nao_lidas = 0 where id = c.id;
  return v;
end $$;
create or replace function public.atd_devolver_ia(p_conversa uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c atd_conversas := public._atd_conv(p_conversa);
begin
  if c.situacao = 'encerrada' then raise exception 'Conversa encerrada.'; end if;
  if not coalesce((select ia_ativa from atd_config where empresa_id = c.empresa_id), false) then raise exception 'O atendente automático está desligado nos parâmetros.'; end if;
  update atd_conversas set situacao = 'ia', atendente = null, setor_id = null, aguardando_desde = null where id = c.id;
  perform public._atd_sistema(c.id, 'Devolvida ao atendente automático.');
end $$;
create or replace function public.atd_passar(p_conversa uuid, p_setor uuid, p_resumo text) returns void
language plpgsql security definer set search_path = public as $$
declare c atd_conversas := public._atd_conv(p_conversa);
begin perform public._atd_transferir(c.id, p_setor, p_resumo, 'Passada por ' || coalesce((select email from auth.users where id = auth.uid()), 'equipe')); end $$;
create or replace function public.atd_encerrar(p_conversa uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c atd_conversas := public._atd_conv(p_conversa);
begin
  if c.situacao = 'encerrada' then return; end if;
  update atd_conversas set situacao = 'encerrada', encerrada_em = now(), nao_lidas = 0 where id = c.id;
  perform public._atd_sistema(c.id, 'Conversa encerrada.');
end $$;
create or replace function public.atd_ler(p_conversa uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c atd_conversas := public._atd_conv(p_conversa);
begin update atd_conversas set nao_lidas = 0 where id = c.id and nao_lidas <> 0; end $$;
-- a equipe confirma quem é o contato (ou desfaz): só assim a IA passa a consultar os dados dele
create or replace function public.atd_vincular(p_conversa uuid, p_favorecido uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c atd_conversas := public._atd_conv(p_conversa); n text;
begin
  if p_favorecido is null then
    update atd_conversas set favorecido_id = null, identificado = false, identificado_por = null where id = c.id;
    perform public._atd_sistema(c.id, 'Identificação do contato removida.');
    return;
  end if;
  select nome into n from favorecidos where id = p_favorecido and empresa_id = c.empresa_id;
  if n is null then raise exception 'Cadastro não encontrado nesta empresa.'; end if;
  update atd_conversas set favorecido_id = p_favorecido, identificado = true, identificado_por = case when c.simulada then 'simulacao' else 'atendente' end where id = c.id;
  perform public._atd_sistema(c.id, 'Contato identificado pela equipe como ' || n || '.');
end $$;
-- simulação (administrador): testa o atendente sem WhatsApp; nada é enviado para fora
create or replace function public.atd_simular(p_empresa uuid, p_conversa uuid, p_texto text, p_favorecido uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid := p_conversa; cfg atd_config; t text := btrim(coalesce(p_texto, ''));
begin
  if not (public.is_admin(p_empresa) and public._mfa_ok(p_empresa)) then raise exception 'Só o administrador usa a simulação.'; end if;
  select * into cfg from atd_config where empresa_id = p_empresa;
  if cfg.empresa_id is null then raise exception 'Salve os parâmetros do atendimento antes de simular.'; end if;
  if length(t) < 1 or length(t) > 4096 then raise exception 'Escreva a mensagem.'; end if;
  if p_favorecido is not null and not exists(select 1 from favorecidos where id = p_favorecido and empresa_id = p_empresa) then raise exception 'Cadastro não encontrado nesta empresa.'; end if;
  if v is null then
    insert into atd_conversas(empresa_id, numero, nome_perfil, favorecido_id, identificado, identificado_por, situacao, simulada)
    values (p_empresa, 'simulacao', 'Simulação', p_favorecido, p_favorecido is not null, case when p_favorecido is not null then 'simulacao' end, 'ia', true) returning id into v;
  elsif not exists(select 1 from atd_conversas where id = v and empresa_id = p_empresa and simulada and situacao <> 'encerrada') then
    raise exception 'Simulação não encontrada ou encerrada.';
  end if;
  insert into atd_mensagens(empresa_id, conversa_id, direcao, autor, user_id, texto, situacao) values (p_empresa, v, 'entrada', 'contato', auth.uid(), t, 'recebida');
  update atd_conversas set ultima_em = now(), ultima_cliente_em = now() where id = v;
  return v;
end $$;
-- uso do período, para a tela e para o custo
create or replace function public.atd_uso(p_empresa uuid, p_de date, p_ate date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public._atd_pode(p_empresa) then raise exception 'Sem acesso ao atendimento.'; end if;
  return (select jsonb_build_object(
    'conversas', count(*), 'resolvidas_ia', count(*) filter (where c.situacao = 'encerrada' and c.aguardando_desde is null and c.atendente is null),
    'passadas', count(*) filter (where c.aguardando_desde is not null or c.atendente is not null), 'aguardando', count(*) filter (where c.situacao = 'aguardando'),
    'identificadas', count(*) filter (where c.identificado),
    'respostas_ia', (select count(*) from atd_mensagens m where m.empresa_id = p_empresa and m.autor = 'ia' and m.criado_em::date between p_de and p_ate),
    'tokens_entrada', (select coalesce(sum(tokens_entrada), 0) from atd_mensagens m where m.empresa_id = p_empresa and m.criado_em::date between p_de and p_ate),
    'tokens_saida', (select coalesce(sum(tokens_saida), 0) from atd_mensagens m where m.empresa_id = p_empresa and m.criado_em::date between p_de and p_ate))
  from atd_conversas c where c.empresa_id = p_empresa and not c.simulada and c.criado_em::date between p_de and p_ate);
end $$;

do $$ declare f text; begin
  foreach f in array array['atd_acesso(uuid)', 'atd_config_salvar(uuid,jsonb)', 'atd_setor_salvar(uuid,uuid,jsonb)', 'atd_pode_conversa(uuid)', 'atd_assumir(uuid)',
    'atd_enviar(uuid,text)', 'atd_devolver_ia(uuid)', 'atd_passar(uuid,uuid,text)', 'atd_encerrar(uuid)', 'atd_ler(uuid)', 'atd_vincular(uuid,uuid)',
    'atd_simular(uuid,uuid,text,uuid)', 'atd_uso(uuid,date,date)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
