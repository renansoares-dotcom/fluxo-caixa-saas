-- Recrutamento e seleção, etapa 1 (SQL 214) — 09/12/2026.
-- Pedido do Renan: "Vamos desenvolver uma área para recrutamento de funcionários". Decisões dele (09/12): módulo vendável, com a IPLAMM de
-- teste; o candidato chega por um link (depois, pelo site institucional, no mesmo endereço); preencher o formulário é o principal e o
-- currículo é opcional ("até para comparar melhor o banco de dados do RH"); IA na triagem aprovada; o RH avalia primeiro e o gestor do
-- setor em uma segunda etapa; indicação sem prêmio; o candidato só recebe avisos, por e-mail e por WhatsApp.
-- Esta etapa: vagas (requisitos com peso e perguntas eliminatórias), página pública de vagas, inscrição com ficha padronizada, funil com
-- etapas parametrizadas, triagem com IA, banco de talentos, avisos ao candidato e prazo de guarda.
--   • A IA só mede a aderência aos requisitos da vaga, com a justificativa. Ela ordena, NÃO reprova: quem muda a etapa é sempre uma pessoa,
--     e fica registrado quem foi. A nota é calculada aqui no banco, pelos pesos dos requisitos, não pela IA.
--   • A ficha não tem data de nascimento, sexo, estado civil, foto nem endereço completo. Nome e contato não vão para a IA.
--   • O visitante só enxerga as vagas abertas e só grava a própria inscrição; as perguntas eliminatórias não mostram a resposta esperada.
-- Quem usa: quem tem acesso ao RH (administrador ou área "rh"), com as mesmas regras de ve_rh/edita_rh. Aditivo e reexecutável.

-- ------------------------------------------------------------ tabelas
create table if not exists public.recr_config (
  empresa_id uuid primary key references public.empresas(id) on delete cascade,
  ativo boolean not null default false,                         -- página pública de vagas ligada
  link text check (link is null or link ~ '^[0-9a-f]{32}$'),
  titulo text check (titulo is null or length(titulo) <= 80),
  apresentacao text check (apresentacao is null or length(apresentacao) <= 1500),     -- a empresa, para o candidato
  privacidade text check (privacidade is null or length(privacidade) <= 2000),
  espontanea boolean not null default true,                     -- aceita cadastro sem vaga ("Trabalhe conosco"), direto no banco de talentos
  triagem_cega boolean not null default false,                  -- na lista de candidatos, esconde nome e contato até a pessoa abrir a ficha
  ia_ativa boolean not null default true,
  modelo text not null default 'claude-sonnet-5-5' check (modelo ~ '^claude-[a-z0-9.-]+$'),
  limite_ia_dia int not null default 100 check (limite_ia_dia between 0 and 10000),
  limite_hora int not null default 60 check (limite_hora between 1 and 2000),          -- inscrições por hora, somando todas as vagas
  guardar_dias int not null default 365 check (guardar_dias between 30 and 3650),      -- sem movimento por este prazo, a ficha é apagada
  avisar_email boolean not null default true,
  avisar_whatsapp boolean not null default false,
  atualizado_em timestamptz not null default now(), atualizado_por uuid default auth.uid(),
  constraint recr_cfg_liga check (not ativo or (link is not null and nullif(btrim(privacidade), '') is not null))
);
create unique index if not exists recr_cfg_link on public.recr_config(link) where link is not null;

create table if not exists public.recr_etapas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null check (length(nome) between 2 and 40),
  tipo text not null default 'andamento' check (tipo in ('inicio', 'andamento', 'contratado', 'reprovado', 'desistente')),
  ordem int not null default 0,
  aviso text check (aviso is null or length(aviso) <= 600),      -- texto enviado ao candidato quando entra na etapa (vazio = não avisa)
  ativo boolean not null default true,
  unique (empresa_id, nome)
);
create unique index if not exists recr_etapas_fixas on public.recr_etapas(empresa_id, tipo) where tipo <> 'andamento';

create table if not exists public.recr_vagas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  numero int,
  titulo text not null check (length(titulo) between 3 and 100),
  setor text check (setor is null or length(setor) <= 60),
  local text check (local is null or length(local) <= 80),
  contrato text not null default 'clt' check (contrato in ('clt', 'temporario', 'estagio', 'aprendiz', 'pj')),
  turno text check (turno is null or length(turno) <= 60),
  quantidade int not null default 1 check (quantidade between 1 and 500),
  descricao text check (descricao is null or length(descricao) <= 3000),
  atividades text check (atividades is null or length(atividades) <= 3000),
  beneficios text check (beneficios is null or length(beneficios) <= 1500),
  salario text check (salario is null or length(salario) <= 80),                     -- texto livre mostrado ao candidato; vazio = não mostra
  requisitos jsonb not null default '[]'::jsonb,                -- [{id, texto, tipo: obrigatorio|desejavel, peso: 1..5}]
  perguntas jsonb not null default '[]'::jsonb,                 -- [{id, texto, tipo: sim_nao|opcao|texto, opcoes: [], eliminatoria, esperada}]
  situacao text not null default 'rascunho' check (situacao in ('rascunho', 'aberta', 'pausada', 'encerrada')),
  prazo date, gestor uuid,
  aberta_em timestamptz, encerrada_em timestamptz, motivo_encerramento text check (motivo_encerramento is null or length(motivo_encerramento) <= 300),
  criado_em timestamptz not null default now(), criado_por uuid default auth.uid(), atualizado_em timestamptz not null default now()
);
create unique index if not exists recr_vagas_numero on public.recr_vagas(empresa_id, numero) where numero is not null;
create index if not exists recr_vagas_emp on public.recr_vagas(empresa_id, situacao);

create table if not exists public.recr_candidatos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null check (length(nome) between 3 and 100),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefone text check (telefone is null or telefone ~ '^\d{10,13}$'),                -- só dígitos
  whatsapp_ok boolean not null default false,                   -- aceitou receber avisos por WhatsApp
  cidade text check (cidade is null or length(cidade) <= 80), uf text check (uf is null or uf ~ '^[A-Z]{2}$'),
  escolaridade text check (escolaridade is null or escolaridade in ('fundamental_incompleto', 'fundamental', 'medio_incompleto', 'medio', 'tecnico', 'superior_incompleto', 'superior', 'pos')),
  curso text check (curso is null or length(curso) <= 120),
  experiencias jsonb not null default '[]'::jsonb,              -- [{empresa, cargo, inicio: AAAA-MM, fim: AAAA-MM|null, atividades}]
  turnos text[] not null default '{}' check (turnos <@ array['manha', 'tarde', 'noite', 'revezamento', 'fim_de_semana']),
  inicio text check (inicio is null or inicio in ('imediato', '15_dias', '30_dias', 'a_combinar')),
  pretensao numeric(12,2) check (pretensao is null or pretensao between 0 and 1000000),
  cnh text check (cnh is null or cnh in ('nenhuma', 'A', 'B', 'AB', 'C', 'D', 'E')),
  cursos text check (cursos is null or length(cursos) <= 600),
  resumo text check (resumo is null or length(resumo) <= 1500),
  curriculo_path text, curriculo_nome text check (curriculo_nome is null or length(curriculo_nome) <= 160), curriculo_bytes int,
  banco_talentos boolean not null default false,                -- aceitou ficar no banco de talentos para outras vagas
  aceite_em timestamptz,                                        -- aceitou o aviso de privacidade
  origem text not null default 'link' check (origem ~ '^[a-z0-9_-]{2,30}$'),
  criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now(),
  constraint recr_cand_contato check (email is not null or telefone is not null)
);
create index if not exists recr_cand_emp on public.recr_candidatos(empresa_id, atualizado_em desc);
create unique index if not exists recr_cand_email on public.recr_candidatos(empresa_id, lower(email)) where email is not null;
create index if not exists recr_cand_fone on public.recr_candidatos(empresa_id, telefone) where telefone is not null;

create table if not exists public.recr_candidaturas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  vaga_id uuid not null references public.recr_vagas(id) on delete cascade,
  candidato_id uuid not null references public.recr_candidatos(id) on delete cascade,
  numero int,
  etapa_id uuid not null references public.recr_etapas(id),
  respostas jsonb not null default '{}'::jsonb,                 -- {id da pergunta: resposta}
  eliminatorias int not null default 0,                         -- quantas perguntas eliminatórias não tiveram a resposta esperada (sinal, não reprovação)
  ia jsonb, nota_ia numeric(5,1), obrigatorios_faltando int, ia_em timestamptz, ia_erro text, ia_tokens int,
  triagem_pedida_em timestamptz,
  nota_rh smallint check (nota_rh is null or nota_rh between 1 and 5),
  parecer text check (parecer is null or length(parecer) <= 2000), parecer_por uuid, parecer_em timestamptz,
  origem text not null default 'link' check (origem ~ '^[a-z0-9_-]{2,30}$'),
  criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now(),
  unique (vaga_id, candidato_id)
);
create unique index if not exists recr_cdt_numero on public.recr_candidaturas(empresa_id, numero) where numero is not null;
create index if not exists recr_cdt_vaga on public.recr_candidaturas(vaga_id, etapa_id);
create index if not exists recr_cdt_ia_dia on public.recr_candidaturas(empresa_id, ia_em) where ia_em is not null;

create table if not exists public.recr_historico (
  id bigserial primary key,
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  candidatura_id uuid not null references public.recr_candidaturas(id) on delete cascade,
  de_etapa uuid, para_etapa uuid not null, por uuid, por_nome text, obs text check (obs is null or length(obs) <= 600),
  avisado boolean not null default false, em timestamptz not null default now()
);
create index if not exists recr_hist_cdt on public.recr_historico(candidatura_id, em);

-- envio do currículo pela página pública: uma chave de uso curto, guardada só em resumo
create table if not exists public.recr_envios (
  resumo text primary key,
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  candidato_id uuid not null references public.recr_candidatos(id) on delete cascade,
  candidatura_id uuid references public.recr_candidaturas(id) on delete cascade,
  usado_em timestamptz, triado_em timestamptz, expira_em timestamptz not null default now() + interval '30 minutes'
);

-- ------------------------------------------------------------ acesso: o mesmo do RH
create or replace function public.recr_ve(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public._mfa_ok(p_empresa), false) and coalesce(public.ve_rh(p_empresa), false) $$;
create or replace function public.recr_edita(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public._mfa_ok(p_empresa), false) and coalesce(public.edita_rh(p_empresa), false) $$;
revoke all on function public.recr_ve(uuid), public.recr_edita(uuid) from public, anon;
grant execute on function public.recr_ve(uuid), public.recr_edita(uuid) to authenticated;

do $$ declare t text; begin
  foreach t in array array['recr_config', 'recr_etapas', 'recr_vagas', 'recr_candidatos', 'recr_candidaturas', 'recr_historico', 'recr_envios'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('comment on table public.%I is %L', t, 'Sem política de linha de propósito: leitura e gravação só pelas funções recr_*.');
  end loop;
  drop trigger if exists zz_auditoria on public.recr_config;
  create trigger zz_auditoria after insert or update or delete on public.recr_config for each row execute function public._auditar();
  drop trigger if exists zz_auditoria on public.recr_vagas;
  create trigger zz_auditoria after insert or update or delete on public.recr_vagas for each row execute function public._auditar();
end $$;

-- numeração por empresa: vagas e candidaturas
create or replace function public._recr_numero() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.numero is not null then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended('recr:' || tg_table_name || ':' || new.empresa_id::text, 0));
  if tg_table_name = 'recr_vagas' then select coalesce(max(numero), 0) + 1 into new.numero from recr_vagas where empresa_id = new.empresa_id;
  else select coalesce(max(numero), 0) + 1 into new.numero from recr_candidaturas where empresa_id = new.empresa_id; end if;
  return new;
end $$;
revoke all on function public._recr_numero() from public, anon, authenticated;
drop trigger if exists recr_numero on public.recr_vagas;
create trigger recr_numero before insert on public.recr_vagas for each row execute function public._recr_numero();
drop trigger if exists recr_numero on public.recr_candidaturas;
create trigger recr_numero before insert on public.recr_candidaturas for each row execute function public._recr_numero();

-- ------------------------------------------------------------ avisos ao candidato: um modelo de e-mail e um de WhatsApp
do $$ declare d text; n text;
begin
  d := pg_get_functiondef('public.email_padrao()'::regprocedure);
  if position('recrutamento_aviso' in d) = 0 then
    n := replace(d, E'  values\n  (''portal_convite'',', E'  values\n  (''recrutamento_aviso'', ''Recrutamento: aviso ao candidato'', ''Sua candidatura — {{vaga}} — {{empresa}}'',\n'
      || E'   E''Olá, {{candidato}}.\\n\\n{{mensagem}}\\n\\nEsta é uma mensagem automática sobre o processo seletivo da {{empresa}}.'', null, ''empresa, candidato, vaga, mensagem''),\n  (''portal_convite'',');
    if n = d then raise exception 'email_padrao: início da lista de modelos não encontrado'; end if;
    execute n;
  end if;
  d := pg_get_functiondef('public.wa_padrao()'::regprocedure);
  if position('recrutamento_aviso' in d) = 0 then
    n := replace(d, E'  values\n  (''arte_aprovacao'',', E'  values\n  (''recrutamento_aviso'', ''Recrutamento: aviso ao candidato'', ''recrutamento_aviso'', array[''candidato'', ''empresa'', ''vaga'', ''mensagem''], null,\n'
      || E'   ''Olá, {{1}}! Aqui é da {{2}}, sobre a vaga {{3}}. {{4}} Esta é uma mensagem automática.''),\n  (''arte_aprovacao'',');
    if n = d then raise exception 'wa_padrao: início da lista de modelos não encontrado'; end if;
    execute n;
  end if;
end $$;

create or replace function public._recr_nome() returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim((select m.nome from membros m where m.user_id = auth.uid() and nullif(btrim(m.nome), '') is not null limit 1)), ''), split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), 'equipe') $$;

-- muda a etapa, registra quem mudou e avisa o candidato quando a etapa tem texto de aviso
create or replace function public._recr_mover(p_candidatura uuid, p_etapa uuid, p_obs text, p_avisar boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare c recr_candidaturas; e recr_etapas; cfg recr_config; p recr_candidatos; v recr_vagas; msg text; campos jsonb; avisou boolean := false;
begin
  select * into c from recr_candidaturas where id = p_candidatura for update;
  select * into e from recr_etapas where id = p_etapa and empresa_id = c.empresa_id;
  if c.id is null or e.id is null then raise exception 'Candidatura ou etapa não encontrada.'; end if;
  if c.etapa_id = e.id and exists (select 1 from recr_historico where candidatura_id = c.id) then return; end if;
  select * into cfg from recr_config where empresa_id = c.empresa_id;
  select * into p from recr_candidatos where id = c.candidato_id;
  select * into v from recr_vagas where id = c.vaga_id;
  if coalesce(p_avisar, true) and nullif(btrim(e.aviso), '') is not null then
    msg := replace(replace(replace(e.aviso, '{{vaga}}', v.titulo), '{{candidato}}', split_part(p.nome, ' ', 1)), '{{empresa}}', (select nome from empresas where id = c.empresa_id));
    campos := jsonb_build_object('candidato', split_part(p.nome, ' ', 1), 'vaga', v.titulo, 'mensagem', msg);
    if coalesce(cfg.avisar_email, true) and p.email is not null then perform public._email_enfileirar(c.empresa_id, 'recrutamento_aviso', p.email, campos, c.id); avisou := true; end if;
    if coalesce(cfg.avisar_whatsapp, false) and p.whatsapp_ok and p.telefone is not null then
      perform public._wa_enfileirar(c.empresa_id, 'recrutamento_aviso', p.telefone, campos || jsonb_build_object('mensagem', regexp_replace(msg, '\s+', ' ', 'g')), c.id); avisou := true;
    end if;
  end if;
  insert into recr_historico(empresa_id, candidatura_id, de_etapa, para_etapa, por, por_nome, obs, avisado)
  values (c.empresa_id, c.id, case when c.etapa_id <> e.id then c.etapa_id end, e.id, auth.uid(), case when auth.uid() is not null then public._recr_nome() else 'inscrição pelo link' end, left(nullif(btrim(coalesce(p_obs, '')), ''), 600), avisou);
  update recr_candidaturas set etapa_id = e.id, atualizado_em = now() where id = c.id;
  update recr_candidatos set atualizado_em = now() where id = c.candidato_id;
end $$;
revoke all on function public._recr_nome(), public._recr_mover(uuid, uuid, text, boolean) from public, anon, authenticated;

-- ------------------------------------------------------------ parâmetros e etapas
create or replace function public._recr_cfg(p_empresa uuid) returns public.recr_config language plpgsql security definer set search_path = public as $$
declare c recr_config;
begin
  select * into c from recr_config where empresa_id = p_empresa;
  if c.empresa_id is null then
    insert into recr_config(empresa_id) values (p_empresa) on conflict (empresa_id) do nothing;
    select * into c from recr_config where empresa_id = p_empresa;
  end if;
  if not exists (select 1 from recr_etapas where empresa_id = p_empresa) then
    insert into recr_etapas(empresa_id, nome, tipo, ordem, aviso) values
      (p_empresa, 'Inscrito', 'inicio', 10, 'Recebemos a sua candidatura para a vaga {{vaga}}. Vamos analisar e avisamos sobre os próximos passos.'),
      (p_empresa, 'Em triagem', 'andamento', 20, null),
      (p_empresa, 'Entrevista', 'andamento', 30, 'Você foi selecionado(a) para a próxima etapa da vaga {{vaga}}. Vamos entrar em contato para combinar a entrevista.'),
      (p_empresa, 'Avaliação do gestor', 'andamento', 40, null),
      (p_empresa, 'Proposta', 'andamento', 50, null),
      (p_empresa, 'Contratado', 'contratado', 90, null),
      (p_empresa, 'Não aprovado', 'reprovado', 95, 'Agradecemos o seu interesse na vaga {{vaga}}. Neste processo seguimos com outros candidatos. Desejamos sucesso na sua busca.'),
      (p_empresa, 'Desistiu', 'desistente', 99, null)
    on conflict do nothing;
  end if;
  return c;
end $$;
revoke all on function public._recr_cfg(uuid) from public, anon, authenticated;

create or replace function public.recr_configurar(p_empresa uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c recr_config;
begin
  if not public.recr_ve(p_empresa) then raise exception 'Sem acesso ao recrutamento desta empresa.'; end if;
  c := public._recr_cfg(p_empresa);
  return to_jsonb(c) || jsonb_build_object('edita', public.recr_edita(p_empresa), 'admin', coalesce(public.is_admin(p_empresa), false),
    'email_ligado', exists (select 1 from email_config e where e.empresa_id = p_empresa and e.ativo),
    'whatsapp_ligado', exists (select 1 from wa_config w where w.empresa_id = p_empresa and w.ativo and w.phone_number_id is not null),
    'etapas', coalesce((select jsonb_agg(to_jsonb(e) order by e.ordem, e.nome) from recr_etapas e where e.empresa_id = p_empresa), '[]'::jsonb));
end $$;

create or replace function public.recr_config_salvar(p_empresa uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_admin(p_empresa) and public._mfa_ok(p_empresa), false) then raise exception 'Só o administrador muda os parâmetros do recrutamento.'; end if;
  perform public._recr_cfg(p_empresa);
  update recr_config set
    ativo = coalesce((p ->> 'ativo')::boolean, ativo),
    titulo = case when p ? 'titulo' then nullif(btrim(p ->> 'titulo'), '') else titulo end,
    apresentacao = case when p ? 'apresentacao' then nullif(btrim(p ->> 'apresentacao'), '') else apresentacao end,
    privacidade = case when p ? 'privacidade' then nullif(btrim(p ->> 'privacidade'), '') else privacidade end,
    espontanea = coalesce((p ->> 'espontanea')::boolean, espontanea), triagem_cega = coalesce((p ->> 'triagem_cega')::boolean, triagem_cega),
    ia_ativa = coalesce((p ->> 'ia_ativa')::boolean, ia_ativa), modelo = coalesce(nullif(p ->> 'modelo', ''), modelo),
    limite_ia_dia = coalesce(nullif(p ->> 'limite_ia_dia', '')::int, limite_ia_dia), limite_hora = coalesce(nullif(p ->> 'limite_hora', '')::int, limite_hora),
    guardar_dias = coalesce(nullif(p ->> 'guardar_dias', '')::int, guardar_dias),
    avisar_email = coalesce((p ->> 'avisar_email')::boolean, avisar_email), avisar_whatsapp = coalesce((p ->> 'avisar_whatsapp')::boolean, avisar_whatsapp),
    atualizado_em = now(), atualizado_por = auth.uid()
  where empresa_id = p_empresa;
exception when check_violation then
  raise exception 'Parâmetro fora do permitido. Para ligar a página de vagas é preciso gerar o endereço e escrever o aviso de privacidade.';
end $$;

create or replace function public.recr_link_gerar(p_empresa uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v text := replace(gen_random_uuid()::text, '-', '');
begin
  if not coalesce(public.is_admin(p_empresa) and public._mfa_ok(p_empresa), false) then raise exception 'Só o administrador gera o endereço da página de vagas.'; end if;
  perform public._recr_cfg(p_empresa);
  update recr_config set link = v, atualizado_em = now(), atualizado_por = auth.uid() where empresa_id = p_empresa;
  return v;
end $$;

create or replace function public.recr_etapa_salvar(p_empresa uuid, p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid := p_id; e recr_etapas;
begin
  if not coalesce(public.is_admin(p_empresa) and public._mfa_ok(p_empresa), false) then raise exception 'Só o administrador muda as etapas do recrutamento.'; end if;
  perform public._recr_cfg(p_empresa);
  if v is null then
    insert into recr_etapas(empresa_id, nome, tipo, ordem, aviso, ativo)
    values (p_empresa, btrim(p ->> 'nome'), 'andamento', coalesce(nullif(p ->> 'ordem', '')::int, 60), nullif(btrim(coalesce(p ->> 'aviso', '')), ''), coalesce((p ->> 'ativo')::boolean, true)) returning id into v;
  else
    select * into e from recr_etapas where id = v and empresa_id = p_empresa;
    if e.id is null then raise exception 'Etapa não encontrada.'; end if;
    if e.tipo <> 'andamento' and not coalesce((p ->> 'ativo')::boolean, true) then raise exception 'As etapas de início e de desfecho não podem ser desativadas.'; end if;
    if not coalesce((p ->> 'ativo')::boolean, true) and exists (select 1 from recr_candidaturas where etapa_id = v) then raise exception 'Há candidatos nesta etapa. Mova-os antes de desativar.'; end if;
    update recr_etapas set nome = btrim(p ->> 'nome'), ordem = coalesce(nullif(p ->> 'ordem', '')::int, ordem), aviso = nullif(btrim(coalesce(p ->> 'aviso', '')), ''), ativo = coalesce((p ->> 'ativo')::boolean, ativo) where id = v;
  end if;
  return v;
exception when unique_violation then raise exception 'Já existe uma etapa com este nome.';
end $$;

-- ------------------------------------------------------------ vagas
-- confere e arruma os requisitos e as perguntas vindos da tela
create or replace function public._recr_requisitos(p jsonb) returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', coalesce(nullif(left(x ->> 'id', 12), ''), 'r' || o), 'texto', left(btrim(x ->> 'texto'), 200),
           'tipo', case when x ->> 'tipo' = 'desejavel' then 'desejavel' else 'obrigatorio' end,
           'peso', greatest(1, least(5, coalesce(nullif(x ->> 'peso', '')::int, 3)))) order by o), '[]'::jsonb)
    from jsonb_array_elements(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) with ordinality t(x, o)
   where length(btrim(coalesce(x ->> 'texto', ''))) >= 3 and o <= 20 $$;
create or replace function public._recr_perguntas(p jsonb) returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', coalesce(nullif(left(x ->> 'id', 12), ''), 'p' || o), 'texto', left(btrim(x ->> 'texto'), 200),
           'tipo', case when x ->> 'tipo' in ('sim_nao', 'opcao', 'texto') then x ->> 'tipo' else 'texto' end,
           'opcoes', case when x ->> 'tipo' = 'opcao' then coalesce((select jsonb_agg(left(btrim(op), 80)) from jsonb_array_elements_text(case when jsonb_typeof(x -> 'opcoes') = 'array' then x -> 'opcoes' else '[]'::jsonb end) op where btrim(op) <> ''), '[]'::jsonb) else '[]'::jsonb end,
           'eliminatoria', coalesce((x ->> 'eliminatoria')::boolean, false) and x ->> 'tipo' in ('sim_nao', 'opcao') and nullif(btrim(coalesce(x ->> 'esperada', '')), '') is not null,
           'esperada', case when x ->> 'tipo' in ('sim_nao', 'opcao') then nullif(left(btrim(coalesce(x ->> 'esperada', '')), 80), '') end) order by o), '[]'::jsonb)
    from jsonb_array_elements(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) with ordinality t(x, o)
   where length(btrim(coalesce(x ->> 'texto', ''))) >= 3 and o <= 15 $$;
revoke all on function public._recr_requisitos(jsonb), public._recr_perguntas(jsonb) from public, anon, authenticated;

create or replace function public.recr_vaga_salvar(p_empresa uuid, p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid := p_id; t text := btrim(coalesce(p ->> 'titulo', ''));
begin
  if not public.recr_edita(p_empresa) then raise exception 'Sem permissão para cadastrar vagas.'; end if;
  perform public._recr_cfg(p_empresa);
  if length(t) < 3 then raise exception 'Informe o título da vaga.'; end if;
  if p ->> 'contrato' is not null and p ->> 'contrato' not in ('clt', 'temporario', 'estagio', 'aprendiz', 'pj') then raise exception 'Tipo de contrato inválido.'; end if;
  if nullif(p ->> 'gestor', '') is not null and not exists (select 1 from membros where empresa_id = p_empresa and user_id = (p ->> 'gestor')::uuid) then raise exception 'O gestor escolhido não é usuário desta empresa.'; end if;
  if v is null then
    insert into recr_vagas(empresa_id, titulo) values (p_empresa, t) returning id into v;
  elsif not exists (select 1 from recr_vagas where id = v and empresa_id = p_empresa) then raise exception 'Vaga não encontrada.';
  end if;
  update recr_vagas set titulo = t, setor = nullif(btrim(coalesce(p ->> 'setor', '')), ''), local = nullif(btrim(coalesce(p ->> 'local', '')), ''),
    contrato = coalesce(nullif(p ->> 'contrato', ''), contrato), turno = nullif(btrim(coalesce(p ->> 'turno', '')), ''),
    quantidade = coalesce(nullif(p ->> 'quantidade', '')::int, quantidade), descricao = nullif(btrim(coalesce(p ->> 'descricao', '')), ''),
    atividades = nullif(btrim(coalesce(p ->> 'atividades', '')), ''), beneficios = nullif(btrim(coalesce(p ->> 'beneficios', '')), ''),
    salario = nullif(btrim(coalesce(p ->> 'salario', '')), ''), prazo = nullif(p ->> 'prazo', '')::date, gestor = nullif(p ->> 'gestor', '')::uuid,
    requisitos = case when p ? 'requisitos' then public._recr_requisitos(p -> 'requisitos') else requisitos end,
    perguntas = case when p ? 'perguntas' then public._recr_perguntas(p -> 'perguntas') else perguntas end, atualizado_em = now()
  where id = v;
  return v;
exception when check_violation then raise exception 'Algum campo da vaga passou do tamanho ou do limite permitido.';
end $$;

create or replace function public.recr_vaga_situacao(p_vaga uuid, p_situacao text, p_motivo text default null) returns void
language plpgsql security definer set search_path = public as $$
declare v recr_vagas;
begin
  select * into v from recr_vagas where id = p_vaga;
  if v.id is null or not public.recr_edita(v.empresa_id) then raise exception 'Vaga não encontrada ou sem permissão.'; end if;
  if p_situacao not in ('rascunho', 'aberta', 'pausada', 'encerrada') then raise exception 'Situação inválida.'; end if;
  if p_situacao = 'aberta' and jsonb_array_length(v.requisitos) = 0 then raise exception 'Cadastre ao menos um requisito antes de abrir a vaga: é por eles que os candidatos são comparados.'; end if;
  if p_situacao = 'rascunho' and exists (select 1 from recr_candidaturas where vaga_id = v.id) then raise exception 'A vaga já tem candidatos: pause ou encerre.'; end if;
  update recr_vagas set situacao = p_situacao, aberta_em = case when p_situacao = 'aberta' then coalesce(aberta_em, now()) else aberta_em end,
    encerrada_em = case when p_situacao = 'encerrada' then now() end, motivo_encerramento = case when p_situacao = 'encerrada' then left(nullif(btrim(coalesce(p_motivo, '')), ''), 300) end, atualizado_em = now()
  where id = v.id;
end $$;

create or replace function public.recr_vagas_lista(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.recr_ve(p_empresa) then raise exception 'Sem acesso ao recrutamento desta empresa.'; end if;
  return coalesce((select jsonb_agg(to_jsonb(v) || jsonb_build_object(
      'candidatos', (select count(*) from recr_candidaturas c where c.vaga_id = v.id),
      'novos', (select count(*) from recr_candidaturas c join recr_etapas e on e.id = c.etapa_id where c.vaga_id = v.id and e.tipo = 'inicio'),
      'em_andamento', (select count(*) from recr_candidaturas c join recr_etapas e on e.id = c.etapa_id where c.vaga_id = v.id and e.tipo = 'andamento'),
      'contratados', (select count(*) from recr_candidaturas c join recr_etapas e on e.id = c.etapa_id where c.vaga_id = v.id and e.tipo = 'contratado'),
      'gestor_nome', (select coalesce(nullif(btrim(m.nome), ''), split_part(u.email, '@', 1)) from membros m left join auth.users u on u.id = m.user_id where m.empresa_id = v.empresa_id and m.user_id = v.gestor limit 1))
    order by (v.situacao = 'aberta') desc, v.numero desc) from recr_vagas v where v.empresa_id = p_empresa), '[]'::jsonb);
end $$;

-- ------------------------------------------------------------ candidatos (equipe)
create or replace function public._recr_ficha(p public.recr_candidatos) returns jsonb language sql stable as $$
  select jsonb_build_object('id', p.id, 'nome', p.nome, 'email', p.email, 'telefone', p.telefone, 'whatsapp_ok', p.whatsapp_ok, 'cidade', p.cidade, 'uf', p.uf,
    'escolaridade', p.escolaridade, 'curso', p.curso, 'experiencias', p.experiencias, 'turnos', to_jsonb(p.turnos), 'inicio', p.inicio, 'pretensao', p.pretensao, 'cnh', p.cnh,
    'cursos', p.cursos, 'resumo', p.resumo, 'curriculo_path', p.curriculo_path, 'curriculo_nome', p.curriculo_nome, 'banco_talentos', p.banco_talentos, 'origem', p.origem,
    'criado_em', p.criado_em, 'atualizado_em', p.atualizado_em) $$;
revoke all on function public._recr_ficha(public.recr_candidatos) from public, anon, authenticated;

-- os candidatos de uma vaga, do mais aderente para o menos (dentro de cada etapa quem ordena é a tela)
create or replace function public.recr_candidaturas_lista(p_vaga uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v recr_vagas;
begin
  select * into v from recr_vagas where id = p_vaga;
  if v.id is null or not public.recr_ve(v.empresa_id) then raise exception 'Vaga não encontrada ou sem acesso.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'numero', c.numero, 'etapa_id', c.etapa_id, 'candidato_id', c.candidato_id, 'nome', p.nome, 'cidade', p.cidade, 'uf', p.uf,
      'escolaridade', p.escolaridade, 'pretensao', p.pretensao, 'turnos', to_jsonb(p.turnos), 'tem_curriculo', p.curriculo_path is not null,
      'eliminatorias', c.eliminatorias, 'nota_ia', c.nota_ia, 'obrigatorios_faltando', c.obrigatorios_faltando, 'ia_em', c.ia_em, 'ia_erro', c.ia_erro,
      'nota_rh', c.nota_rh, 'origem', c.origem, 'criado_em', c.criado_em, 'atualizado_em', c.atualizado_em) order by c.nota_ia desc nulls last, c.criado_em)
    from recr_candidaturas c join recr_candidatos p on p.id = c.candidato_id where c.vaga_id = v.id), '[]'::jsonb);
end $$;

create or replace function public.recr_candidatura(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c recr_candidaturas; p recr_candidatos; v recr_vagas;
begin
  select * into c from recr_candidaturas where id = p_id;
  if c.id is null or not public.recr_ve(c.empresa_id) then raise exception 'Candidatura não encontrada ou sem acesso.'; end if;
  select * into p from recr_candidatos where id = c.candidato_id;
  select * into v from recr_vagas where id = c.vaga_id;
  return jsonb_build_object('id', c.id, 'numero', c.numero, 'etapa_id', c.etapa_id, 'respostas', c.respostas, 'eliminatorias', c.eliminatorias, 'ia', c.ia, 'nota_ia', c.nota_ia,
    'obrigatorios_faltando', c.obrigatorios_faltando, 'ia_em', c.ia_em, 'ia_erro', c.ia_erro, 'nota_rh', c.nota_rh, 'parecer', c.parecer, 'parecer_em', c.parecer_em, 'origem', c.origem, 'criado_em', c.criado_em,
    'parecer_por', (select coalesce(nullif(btrim(m.nome), ''), split_part(u.email, '@', 1)) from membros m left join auth.users u on u.id = m.user_id where m.empresa_id = c.empresa_id and m.user_id = c.parecer_por limit 1),
    'candidato', public._recr_ficha(p),
    'vaga', jsonb_build_object('id', v.id, 'numero', v.numero, 'titulo', v.titulo, 'requisitos', v.requisitos, 'perguntas', v.perguntas, 'situacao', v.situacao),
    'outras', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'vaga', ov.titulo, 'numero', ov.numero, 'etapa', oe.nome, 'tipo', oe.tipo, 'em', o.criado_em) order by o.criado_em desc)
      from recr_candidaturas o join recr_vagas ov on ov.id = o.vaga_id join recr_etapas oe on oe.id = o.etapa_id where o.candidato_id = c.candidato_id and o.id <> c.id), '[]'::jsonb),
    'historico', coalesce((select jsonb_agg(jsonb_build_object('em', h.em, 'de', (select nome from recr_etapas where id = h.de_etapa), 'para', (select nome from recr_etapas where id = h.para_etapa),
        'por', h.por_nome, 'obs', h.obs, 'avisado', h.avisado) order by h.em, h.id) from recr_historico h where h.candidatura_id = c.id), '[]'::jsonb));
end $$;

create or replace function public.recr_mover(p_candidatura uuid, p_etapa uuid, p_obs text default null, p_avisar boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare c recr_candidaturas; e recr_etapas;
begin
  select * into c from recr_candidaturas where id = p_candidatura;
  if c.id is null or not public.recr_edita(c.empresa_id) then raise exception 'Candidatura não encontrada ou sem permissão.'; end if;
  select * into e from recr_etapas where id = p_etapa and empresa_id = c.empresa_id and ativo;
  if e.id is null then raise exception 'Etapa não encontrada.'; end if;
  if e.tipo = 'reprovado' and nullif(btrim(coalesce(p_obs, '')), '') is null then raise exception 'Registre o motivo da não aprovação (fica só para a empresa; o candidato recebe o texto do aviso).'; end if;
  perform public._recr_mover(c.id, e.id, p_obs, p_avisar);
end $$;

create or replace function public.recr_parecer(p_candidatura uuid, p_nota int, p_parecer text) returns void
language plpgsql security definer set search_path = public as $$
declare c recr_candidaturas;
begin
  select * into c from recr_candidaturas where id = p_candidatura;
  if c.id is null or not public.recr_edita(c.empresa_id) then raise exception 'Candidatura não encontrada ou sem permissão.'; end if;
  if p_nota is not null and p_nota not between 1 and 5 then raise exception 'A nota vai de 1 a 5.'; end if;
  update recr_candidaturas set nota_rh = p_nota, parecer = left(nullif(btrim(coalesce(p_parecer, '')), ''), 2000), parecer_por = auth.uid(), parecer_em = now(), atualizado_em = now() where id = c.id;
end $$;

-- grava a ficha (página pública e cadastro manual usam a mesma conferência)
create or replace function public._recr_candidato_gravar(p_empresa uuid, p jsonb, p_origem text, p_aceite boolean, p_banco boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid; v_nome text := left(btrim(regexp_replace(coalesce(p ->> 'nome', ''), '\s+', ' ', 'g')), 100); v_email text := lower(nullif(btrim(coalesce(p ->> 'email', '')), ''));
  v_fone text := nullif(regexp_replace(coalesce(p ->> 'telefone', ''), '\D', '', 'g'), ''); exps jsonb; orig text := coalesce(nullif(left(regexp_replace(lower(coalesce(p_origem, '')), '[^a-z0-9_-]', '', 'g'), 30), ''), 'link');
begin
  if length(v_nome) < 3 or position(' ' in v_nome) = 0 then raise exception 'Informe o nome completo.'; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'E-mail inválido.'; end if;
  if v_fone is not null and v_fone !~ '^\d{10,13}$' then raise exception 'Telefone inválido: informe com o DDD.'; end if;
  if v_email is null and v_fone is null then raise exception 'Informe um telefone ou um e-mail.'; end if;
  if length(orig) < 2 then orig := 'link'; end if;
  exps := coalesce((select jsonb_agg(jsonb_build_object('empresa', left(btrim(x ->> 'empresa'), 100), 'cargo', left(btrim(coalesce(x ->> 'cargo', '')), 100),
            'inicio', case when x ->> 'inicio' ~ '^\d{4}-\d{2}$' then x ->> 'inicio' end, 'fim', case when x ->> 'fim' ~ '^\d{4}-\d{2}$' then x ->> 'fim' end,
            'atividades', left(btrim(coalesce(x ->> 'atividades', '')), 500)) order by o)
          from jsonb_array_elements(case when jsonb_typeof(p -> 'experiencias') = 'array' then p -> 'experiencias' else '[]'::jsonb end) with ordinality t(x, o)
         where length(btrim(coalesce(x ->> 'empresa', ''))) >= 2 and o <= 6), '[]'::jsonb);
  -- a mesma pessoa (mesmo e-mail; sem e-mail, mesmo telefone) atualiza a própria ficha em vez de criar outra
  select c.id into v from recr_candidatos c where c.empresa_id = p_empresa and ((v_email is not null and lower(c.email) = v_email) or (v_email is null and c.email is null and c.telefone = v_fone))
   order by c.atualizado_em desc limit 1 for update;
  if v is null then
    insert into recr_candidatos(empresa_id, nome, email, telefone, origem) values (p_empresa, v_nome, v_email, v_fone, orig) returning id into v;
  end if;
  update recr_candidatos c set nome = v_nome, telefone = coalesce(v_fone, c.telefone), whatsapp_ok = coalesce((p ->> 'whatsapp_ok')::boolean, false) and v_fone is not null,
    cidade = nullif(left(btrim(coalesce(p ->> 'cidade', '')), 80), ''), uf = case when upper(coalesce(p ->> 'uf', '')) ~ '^[A-Z]{2}$' then upper(p ->> 'uf') end,
    escolaridade = nullif(p ->> 'escolaridade', ''), curso = nullif(left(btrim(coalesce(p ->> 'curso', '')), 120), ''), experiencias = exps,
    turnos = coalesce(array(select distinct t from jsonb_array_elements_text(case when jsonb_typeof(p -> 'turnos') = 'array' then p -> 'turnos' else '[]'::jsonb end) t), '{}'),
    inicio = nullif(p ->> 'inicio', ''), pretensao = nullif(replace(p ->> 'pretensao', ',', '.'), '')::numeric, cnh = nullif(p ->> 'cnh', ''),
    cursos = nullif(left(btrim(coalesce(p ->> 'cursos', '')), 600), ''), resumo = nullif(left(btrim(coalesce(p ->> 'resumo', '')), 1500), ''),
    banco_talentos = coalesce(p_banco, false), aceite_em = case when coalesce(p_aceite, false) then now() else c.aceite_em end, atualizado_em = now()
  where c.id = v;
  return v;
exception when check_violation or invalid_text_representation then raise exception 'Algum campo da ficha tem valor inválido. Confira a escolaridade, os turnos, a habilitação e a pretensão.';
end $$;
revoke all on function public._recr_candidato_gravar(uuid, jsonb, text, boolean, boolean) from public, anon, authenticated;

-- confere as respostas da vaga e conta as eliminatórias que não bateram
create or replace function public._recr_respostas(v public.recr_vagas, p jsonb, out respostas jsonb, out eliminatorias int) language plpgsql immutable as $$
declare q jsonb; r text;
begin
  respostas := '{}'::jsonb; eliminatorias := 0;
  for q in select * from jsonb_array_elements(v.perguntas) loop
    r := left(btrim(coalesce(p ->> (q ->> 'id'), '')), case when q ->> 'tipo' = 'texto' then 600 else 80 end);
    if q ->> 'tipo' = 'sim_nao' and r not in ('sim', 'nao') then r := ''; end if;
    if q ->> 'tipo' = 'opcao' and not (q -> 'opcoes') ? r then r := ''; end if;
    if r = '' then raise exception 'Responda: %', q ->> 'texto'; end if;
    respostas := respostas || jsonb_build_object(q ->> 'id', r);
    if (q ->> 'eliminatoria')::boolean and r is distinct from (q ->> 'esperada') then eliminatorias := eliminatorias + 1; end if;
  end loop;
end $$;
revoke all on function public._recr_respostas(public.recr_vagas, jsonb) from public, anon, authenticated;

-- cadastro manual pelo RH (currículo entregue em mãos, indicação): mesma ficha, sem passar pela página pública
create or replace function public.recr_candidato_manual(p_empresa uuid, p_vaga uuid, p jsonb, p_respostas jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v recr_vagas; cand uuid; c uuid; r record; ini uuid;
begin
  if not public.recr_edita(p_empresa) then raise exception 'Sem permissão para cadastrar candidatos.'; end if;
  perform public._recr_cfg(p_empresa);
  cand := public._recr_candidato_gravar(p_empresa, p, coalesce(nullif(p ->> 'origem', ''), 'manual'), false, coalesce((p ->> 'banco_talentos')::boolean, false));
  if p_vaga is null then return jsonb_build_object('candidato', cand, 'candidatura', null); end if;
  select * into v from recr_vagas where id = p_vaga and empresa_id = p_empresa;
  if v.id is null or v.situacao = 'encerrada' then raise exception 'Vaga não encontrada ou encerrada.'; end if;
  if exists (select 1 from recr_candidaturas where vaga_id = v.id and candidato_id = cand) then raise exception 'Este candidato já está nesta vaga.'; end if;
  select * into r from public._recr_respostas(v, coalesce(p_respostas, '{}'::jsonb));
  select id into ini from recr_etapas where empresa_id = p_empresa and tipo = 'inicio';
  insert into recr_candidaturas(empresa_id, vaga_id, candidato_id, etapa_id, respostas, eliminatorias, origem)
  values (p_empresa, v.id, cand, ini, r.respostas, r.eliminatorias, coalesce(nullif(regexp_replace(lower(coalesce(p ->> 'origem', '')), '[^a-z0-9_-]', '', 'g'), ''), 'manual')) returning id into c;
  perform public._recr_mover(c, ini, 'Cadastrado pela equipe.', false);
  return jsonb_build_object('candidato', cand, 'candidatura', c);
end $$;

-- banco de talentos: quem aceitou ficar para outras vagas
create or replace function public.recr_banco(p_empresa uuid, p_busca text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare t text := '%' || lower(btrim(coalesce(p_busca, ''))) || '%';
begin
  if not public.recr_ve(p_empresa) then raise exception 'Sem acesso ao recrutamento desta empresa.'; end if;
  return coalesce((select jsonb_agg(x order by x ->> 'atualizado_em' desc) from (
    select public._recr_ficha(p) || jsonb_build_object('candidaturas', (select count(*) from recr_candidaturas c where c.candidato_id = p.id),
        'ultima_vaga', (select v.titulo from recr_candidaturas c join recr_vagas v on v.id = c.vaga_id where c.candidato_id = p.id order by c.criado_em desc limit 1)) x
      from recr_candidatos p
     where p.empresa_id = p_empresa and p.banco_talentos
       and (t = '%%' or lower(p.nome) like t or lower(coalesce(p.cidade, '')) like t or lower(coalesce(p.curso, '')) like t or lower(coalesce(p.cursos, '')) like t
            or lower(coalesce(p.resumo, '')) like t or lower(p.experiencias::text) like t)
     order by p.atualizado_em desc limit 300) s), '[]'::jsonb);
end $$;

-- aproveita alguém do banco de talentos em uma vaga (as perguntas da vaga ficam sem resposta até o contato com a pessoa)
create or replace function public.recr_banco_incluir(p_candidato uuid, p_vaga uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare p recr_candidatos; v recr_vagas; c uuid; ini uuid;
begin
  select * into p from recr_candidatos where id = p_candidato;
  if p.id is null or not public.recr_edita(p.empresa_id) then raise exception 'Candidato não encontrado ou sem permissão.'; end if;
  if not p.banco_talentos then raise exception 'Este candidato não autorizou o uso da ficha em outras vagas.'; end if;
  select * into v from recr_vagas where id = p_vaga and empresa_id = p.empresa_id;
  if v.id is null or v.situacao = 'encerrada' then raise exception 'Vaga não encontrada ou encerrada.'; end if;
  if exists (select 1 from recr_candidaturas where vaga_id = v.id and candidato_id = p.id) then raise exception 'Este candidato já está nesta vaga.'; end if;
  select id into ini from recr_etapas where empresa_id = p.empresa_id and tipo = 'inicio';
  insert into recr_candidaturas(empresa_id, vaga_id, candidato_id, etapa_id, origem) values (p.empresa_id, v.id, p.id, ini, 'banco') returning id into c;
  perform public._recr_mover(c, ini, 'Incluído a partir do banco de talentos.', false);
  return c;
end $$;

-- exclusão a pedido do candidato (LGPD): devolve o arquivo a apagar; a tela apaga o arquivo antes de chamar
create or replace function public.recr_candidato_excluir(p_candidato uuid) returns void
language plpgsql security definer set search_path = public as $$
declare p recr_candidatos;
begin
  select * into p from recr_candidatos where id = p_candidato;
  if p.id is null or not public.recr_edita(p.empresa_id) then raise exception 'Candidato não encontrado ou sem permissão.'; end if;
  if exists (select 1 from recr_candidaturas c join recr_etapas e on e.id = c.etapa_id where c.candidato_id = p.id and e.tipo = 'contratado') then
    raise exception 'Este candidato foi contratado: a ficha faz parte do registro da contratação.';
  end if;
  delete from recr_candidatos where id = p.id;
end $$;

-- ------------------------------------------------------------ arquivos: recrutamento/<empresa>/<candidato>/<arquivo>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recrutamento', 'recrutamento', false, 5242880, array['application/pdf', 'image/png', 'image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create or replace function public._recr_arquivo_pode(p_name text, p_editar boolean) returns boolean language sql stable security definer set search_path = public as $$
  select case when p_editar then public.recr_edita(public._uuid_ou_nulo(split_part(p_name, '/', 1))) else public.recr_ve(public._uuid_ou_nulo(split_part(p_name, '/', 1))) end $$;
revoke all on function public._recr_arquivo_pode(text, boolean) from public, anon;
grant execute on function public._recr_arquivo_pode(text, boolean) to authenticated;
drop policy if exists recr_arq_sel on storage.objects;
drop policy if exists recr_arq_ins on storage.objects;
drop policy if exists recr_arq_del on storage.objects;
create policy recr_arq_sel on storage.objects for select to authenticated using (bucket_id = 'recrutamento' and public._recr_arquivo_pode(name, false));
create policy recr_arq_ins on storage.objects for insert to authenticated with check (bucket_id = 'recrutamento' and public._recr_arquivo_pode(name, true));
create policy recr_arq_del on storage.objects for delete to authenticated using (bucket_id = 'recrutamento' and public._recr_arquivo_pode(name, true));

-- a equipe anexa o currículo de um candidato (cadastro manual): a tela envia o arquivo e registra aqui
create or replace function public.recr_curriculo_registrar(p_candidato uuid, p_path text, p_nome text, p_bytes int) returns void
language plpgsql security definer set search_path = public as $$
declare p recr_candidatos;
begin
  select * into p from recr_candidatos where id = p_candidato;
  if p.id is null or not public.recr_edita(p.empresa_id) then raise exception 'Candidato não encontrado ou sem permissão.'; end if;
  if p_path is not null and p_path not like p.empresa_id::text || '/' || p.id::text || '/%' then raise exception 'Arquivo fora da pasta do candidato.'; end if;
  update recr_candidatos set curriculo_path = p_path, curriculo_nome = left(p_nome, 160), curriculo_bytes = p_bytes, atualizado_em = now() where id = p.id;
end $$;

-- ------------------------------------------------------------ página pública (sem login)
create or replace function public._recr_pub_cfg(p_link text) returns public.recr_config language sql stable security definer set search_path = public as $$
  select c.* from recr_config c where coalesce(p_link, '') ~ '^[0-9a-f]{32}$' and c.link = p_link and c.ativo $$;
revoke all on function public._recr_pub_cfg(text) from public, anon, authenticated;

-- a página: a empresa e as vagas abertas
create or replace function public.recr_pub_abrir(p_link text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare cfg recr_config := public._recr_pub_cfg(p_link);
begin
  if cfg.empresa_id is null then return jsonb_build_object('erro', 'indisponivel'); end if;
  return jsonb_build_object('empresa', (select nome from empresas where id = cfg.empresa_id), 'titulo', coalesce(cfg.titulo, 'Trabalhe conosco'), 'apresentacao', cfg.apresentacao,
    'privacidade', cfg.privacidade, 'espontanea', cfg.espontanea,
    'vagas', coalesce((select jsonb_agg(jsonb_build_object('numero', v.numero, 'titulo', v.titulo, 'setor', v.setor, 'local', v.local, 'contrato', v.contrato, 'turno', v.turno,
        'quantidade', v.quantidade, 'prazo', v.prazo) order by v.aberta_em desc)
      from recr_vagas v where v.empresa_id = cfg.empresa_id and v.situacao = 'aberta' and (v.prazo is null or v.prazo >= current_date)), '[]'::jsonb));
end $$;

-- uma vaga: o que o candidato precisa saber e as perguntas (sem a resposta esperada nem a marca de eliminatória)
create or replace function public.recr_pub_vaga(p_link text, p_numero int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare cfg recr_config := public._recr_pub_cfg(p_link); v recr_vagas;
begin
  if cfg.empresa_id is null then return jsonb_build_object('erro', 'indisponivel'); end if;
  select * into v from recr_vagas where empresa_id = cfg.empresa_id and numero = p_numero and situacao = 'aberta' and (prazo is null or prazo >= current_date);
  if v.id is null then return jsonb_build_object('erro', 'vaga'); end if;
  return jsonb_build_object('numero', v.numero, 'titulo', v.titulo, 'setor', v.setor, 'local', v.local, 'contrato', v.contrato, 'turno', v.turno, 'quantidade', v.quantidade, 'prazo', v.prazo,
    'descricao', v.descricao, 'atividades', v.atividades, 'beneficios', v.beneficios, 'salario', v.salario,
    'requisitos', coalesce((select jsonb_agg(jsonb_build_object('texto', r ->> 'texto', 'tipo', r ->> 'tipo')) from jsonb_array_elements(v.requisitos) r), '[]'::jsonb),
    'perguntas', coalesce((select jsonb_agg(jsonb_build_object('id', q ->> 'id', 'texto', q ->> 'texto', 'tipo', q ->> 'tipo', 'opcoes', q -> 'opcoes')) from jsonb_array_elements(v.perguntas) q), '[]'::jsonb));
end $$;

-- a inscrição: grava a ficha e a candidatura; devolve o número e uma chave curta para enviar o currículo
create or replace function public.recr_pub_inscrever(p_link text, p_numero int, p jsonb, p_respostas jsonb, p_aceite boolean, p_banco boolean, p_origem text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cfg recr_config := public._recr_pub_cfg(p_link); v recr_vagas; cand uuid; c uuid; r record; ini uuid; k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); num int;
  orig text := coalesce(nullif(left(regexp_replace(lower(coalesce(p_origem, '')), '[^a-z0-9_-]', '', 'g'), 30), ''), 'link');
begin
  if cfg.empresa_id is null then raise exception 'Página de vagas indisponível.'; end if;
  if not coalesce(p_aceite, false) then raise exception 'É preciso aceitar o aviso de privacidade para se inscrever.'; end if;
  if jsonb_typeof(p) is distinct from 'object' or pg_column_size(p) > 30000 then raise exception 'Ficha inválida.'; end if;
  if length(orig) < 2 then orig := 'link'; end if;
  perform pg_advisory_xact_lock(hashtextextended('recr_pub:' || cfg.empresa_id::text, 0));
  if (select count(*) from recr_envios where empresa_id = cfg.empresa_id and expira_em > now() - interval '30 minutes') >= cfg.limite_hora then   -- as inscrições da última hora
    raise exception 'Muitas inscrições agora. Tente de novo em alguns minutos.';
  end if;
  if p_numero is null then
    if not cfg.espontanea then raise exception 'Escolha uma vaga para se inscrever.'; end if;
    if not coalesce(p_banco, false) then raise exception 'Para o cadastro sem vaga é preciso autorizar o banco de talentos.'; end if;
  else
    select * into v from recr_vagas where empresa_id = cfg.empresa_id and numero = p_numero and situacao = 'aberta' and (prazo is null or prazo >= current_date);
    if v.id is null then raise exception 'Esta vaga não está mais recebendo inscrições.'; end if;
    select * into r from public._recr_respostas(v, coalesce(p_respostas, '{}'::jsonb));   -- confere antes de gravar a ficha
  end if;
  cand := public._recr_candidato_gravar(cfg.empresa_id, p, orig, true, coalesce(p_banco, false));
  if v.id is not null then
    select id, numero into c, num from recr_candidaturas where vaga_id = v.id and candidato_id = cand;
    if c is null then
      select id into ini from recr_etapas where empresa_id = cfg.empresa_id and tipo = 'inicio';
      insert into recr_candidaturas(empresa_id, vaga_id, candidato_id, etapa_id, respostas, eliminatorias, origem)
      values (cfg.empresa_id, v.id, cand, ini, r.respostas, r.eliminatorias, orig) returning id, numero into c, num;
      perform public._recr_mover(c, ini, null, true);
    else                                                       -- já inscrito nesta vaga: atualiza as respostas, não duplica nem reenvia o aviso
      update recr_candidaturas set respostas = r.respostas, eliminatorias = r.eliminatorias, atualizado_em = now() where id = c;
    end if;
  end if;
  insert into recr_envios(resumo, empresa_id, candidato_id, candidatura_id) values (public._atd_hash(k), cfg.empresa_id, cand, c);
  return jsonb_build_object('numero', num, 'envio', k, 'vaga', v.titulo);
end $$;
do $$ declare f text; begin
  foreach f in array array['recr_pub_abrir(text)', 'recr_pub_vaga(text,int)', 'recr_pub_inscrever(text,int,jsonb,jsonb,boolean,boolean,text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- ------------------------------------------------------------ função de borda (chave de serviço)
-- envio do currículo: confere a chave e devolve onde gravar
create or replace function public.recr_envio_conferir(p_envio text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('empresa', e.empresa_id, 'candidato', e.candidato_id, 'candidatura', e.candidatura_id, 'anterior', (select curriculo_path from recr_candidatos where id = e.candidato_id))
    from recr_envios e where coalesce(p_envio, '') ~ '^[0-9a-f]{64}$' and e.resumo = public._atd_hash(p_envio) and e.usado_em is null and e.expira_em > now() $$;
create or replace function public.recr_envio_concluir(p_envio text, p_path text, p_nome text, p_bytes int) returns boolean
language plpgsql security definer set search_path = public as $$
declare e recr_envios;
begin
  select * into e from recr_envios where resumo = public._atd_hash(coalesce(p_envio, '')) and usado_em is null and expira_em > now() for update;
  if e.resumo is null or p_path not like e.empresa_id::text || '/' || e.candidato_id::text || '/%' then return false; end if;
  update recr_envios set usado_em = now() where resumo = e.resumo;
  update recr_candidatos set curriculo_path = p_path, curriculo_nome = left(regexp_replace(coalesce(p_nome, 'curriculo'), '[^[:alnum:] ._()-]', '', 'g'), 160), curriculo_bytes = p_bytes, atualizado_em = now() where id = e.candidato_id;
  return true;
end $$;
-- a triagem automática depois da inscrição: uma vez por inscrição, dentro do limite diário
create or replace function public.recr_envio_triar(p_envio text) returns uuid
language plpgsql security definer set search_path = public as $$
declare e recr_envios; cfg recr_config;
begin
  select * into e from recr_envios where coalesce(p_envio, '') ~ '^[0-9a-f]{64}$' and resumo = public._atd_hash(p_envio) and triado_em is null and expira_em > now() for update;
  if e.resumo is null or e.candidatura_id is null then return null; end if;
  update recr_envios set triado_em = now() where resumo = e.resumo;
  select * into cfg from recr_config where empresa_id = e.empresa_id;
  if not cfg.ia_ativa or (select count(*) from recr_candidaturas where empresa_id = e.empresa_id and ia_em >= now() - interval '24 hours') >= cfg.limite_ia_dia then return null; end if;
  update recr_candidaturas set triagem_pedida_em = now() where id = e.candidatura_id;
  return e.candidatura_id;
end $$;

-- o que a IA recebe: a vaga e a ficha SEM nome, contato e cidade; as respostas com o texto das perguntas
create or replace function public.recr_ia_contexto(p_candidatura uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c recr_candidaturas; p recr_candidatos; v recr_vagas; cfg recr_config;
begin
  select * into c from recr_candidaturas where id = p_candidatura;
  if c.id is null then return null; end if;
  select * into p from recr_candidatos where id = c.candidato_id;
  select * into v from recr_vagas where id = c.vaga_id;
  select * into cfg from recr_config where empresa_id = c.empresa_id;
  return jsonb_build_object('ia_ativa', cfg.ia_ativa, 'modelo', cfg.modelo,
    'dentro_do_limite', (select count(*) from recr_candidaturas x where x.empresa_id = c.empresa_id and x.ia_em >= now() - interval '24 hours') < cfg.limite_ia_dia,
    'curriculo_path', p.curriculo_path,
    'vaga', jsonb_build_object('titulo', v.titulo, 'setor', v.setor, 'contrato', v.contrato, 'turno', v.turno, 'descricao', v.descricao, 'atividades', v.atividades, 'requisitos', v.requisitos),
    'ficha', jsonb_build_object('escolaridade', p.escolaridade, 'curso', p.curso, 'experiencias', p.experiencias, 'turnos_disponiveis', to_jsonb(p.turnos), 'inicio', p.inicio, 'habilitacao', p.cnh,
      'cursos_e_certificados', p.cursos, 'apresentacao', p.resumo),
    'respostas', coalesce((select jsonb_agg(jsonb_build_object('pergunta', q ->> 'texto', 'resposta', c.respostas ->> (q ->> 'id'))) from jsonb_array_elements(v.perguntas) q where c.respostas ? (q ->> 'id')), '[]'::jsonb));
end $$;

-- grava a avaliação da IA; a nota sai daqui, pelos pesos dos requisitos (sim = 1, parcial = 0,5)
create or replace function public.recr_ia_gravar(p_candidatura uuid, p jsonb, p_tokens int, p_erro text default null) returns void
language plpgsql security definer set search_path = public as $$
declare c recr_candidaturas; v recr_vagas; ad jsonb; soma numeric := 0; total numeric := 0; falta int := 0; r jsonb; a text;
begin
  select * into c from recr_candidaturas where id = p_candidatura for update;
  if c.id is null then return; end if;
  if p_erro is not null then update recr_candidaturas set ia_erro = left(p_erro, 300), ia_em = now() where id = c.id; return; end if;
  select * into v from recr_vagas where id = c.vaga_id;
  ad := '[]'::jsonb;
  for r in select * from jsonb_array_elements(v.requisitos) loop
    select x ->> 'atende', x into a from jsonb_array_elements(case when jsonb_typeof(p -> 'aderencia') = 'array' then p -> 'aderencia' else '[]'::jsonb end) x where x ->> 'requisito' = r ->> 'id' limit 1;
    if a is null or a not in ('sim', 'parcial', 'nao', 'sem_informacao') then a := 'sem_informacao'; end if;
    total := total + (r ->> 'peso')::numeric;
    soma := soma + (r ->> 'peso')::numeric * case a when 'sim' then 1 when 'parcial' then 0.5 else 0 end;
    if r ->> 'tipo' = 'obrigatorio' and a in ('nao', 'sem_informacao') then falta := falta + 1; end if;
    ad := ad || jsonb_build_object('requisito', r ->> 'id', 'texto', r ->> 'texto', 'tipo', r ->> 'tipo', 'peso', (r ->> 'peso')::int, 'atende', a,
      'evidencia', left(coalesce((select x ->> 'evidencia' from jsonb_array_elements(case when jsonb_typeof(p -> 'aderencia') = 'array' then p -> 'aderencia' else '[]'::jsonb end) x where x ->> 'requisito' = r ->> 'id' limit 1), ''), 400));
  end loop;
  update recr_candidaturas set ia = jsonb_build_object('resumo', left(coalesce(p ->> 'resumo', ''), 900), 'aderencia', ad,
      'pontos_fortes', coalesce((select jsonb_agg(left(t, 200)) from (select t from jsonb_array_elements_text(case when jsonb_typeof(p -> 'pontos_fortes') = 'array' then p -> 'pontos_fortes' else '[]'::jsonb end) t limit 5) s), '[]'::jsonb),
      'pontos_atencao', coalesce((select jsonb_agg(left(t, 200)) from (select t from jsonb_array_elements_text(case when jsonb_typeof(p -> 'pontos_atencao') = 'array' then p -> 'pontos_atencao' else '[]'::jsonb end) t limit 5) s), '[]'::jsonb),
      'usou_curriculo', coalesce((p ->> 'usou_curriculo')::boolean, false)),
    nota_ia = case when total > 0 then round(soma * 100 / total, 1) end, obrigatorios_faltando = falta, ia_em = now(), ia_erro = null, ia_tokens = p_tokens where id = c.id;
end $$;

-- usuário logado: pode pedir a triagem desta candidatura?
create or replace function public.recr_pode_candidatura(p_candidatura uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select public.recr_edita(c.empresa_id) from recr_candidaturas c where c.id = p_candidatura), false) $$;
revoke all on function public.recr_pode_candidatura(uuid) from public, anon;
grant execute on function public.recr_pode_candidatura(uuid) to authenticated;

-- prazo de guarda: fichas sem movimento além do prazo (menos quem foi contratado). A função de borda apaga os arquivos e depois as fichas.
create or replace function public.recr_limpeza_lista() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'path', p.curriculo_path)), '[]'::jsonb)
    from (select p.id, p.curriculo_path from recr_candidatos p join recr_config g on g.empresa_id = p.empresa_id
           where p.atualizado_em < now() - make_interval(days => g.guardar_dias)
             and not exists (select 1 from recr_candidaturas c join recr_etapas e on e.id = c.etapa_id where c.candidato_id = p.id and (e.tipo = 'contratado' or c.atualizado_em >= now() - make_interval(days => g.guardar_dias)))
           limit 500) p $$;
create or replace function public.recr_limpeza_apagar(p_ids uuid[]) returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from recr_candidatos p using recr_config g
   where p.id = any(p_ids) and g.empresa_id = p.empresa_id and p.atualizado_em < now() - make_interval(days => g.guardar_dias)
     and not exists (select 1 from recr_candidaturas c join recr_etapas e on e.id = c.etapa_id where c.candidato_id = p.id and e.tipo = 'contratado');
  get diagnostics n = row_count;
  delete from recr_envios where expira_em < now() - interval '2 days';
  return n;
end $$;

do $$ declare f text; begin
  foreach f in array array['recr_envio_conferir(text)', 'recr_envio_concluir(text,text,text,int)', 'recr_envio_triar(text)', 'recr_ia_contexto(uuid)', 'recr_ia_gravar(uuid,jsonb,int,text)',
      'recr_limpeza_lista()', 'recr_limpeza_apagar(uuid[])'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function public.%s to service_role', f); end if;
  end loop;
  foreach f in array array['recr_configurar(uuid)', 'recr_config_salvar(uuid,jsonb)', 'recr_link_gerar(uuid)', 'recr_etapa_salvar(uuid,uuid,jsonb)', 'recr_vaga_salvar(uuid,uuid,jsonb)',
      'recr_vaga_situacao(uuid,text,text)', 'recr_vagas_lista(uuid)', 'recr_candidaturas_lista(uuid)', 'recr_candidatura(uuid)', 'recr_mover(uuid,uuid,text,boolean)', 'recr_parecer(uuid,int,text)',
      'recr_candidato_manual(uuid,uuid,jsonb,jsonb)', 'recr_banco(uuid,text)', 'recr_banco_incluir(uuid,uuid)', 'recr_candidato_excluir(uuid)', 'recr_curriculo_registrar(uuid,text,text,int)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- limpeza diária pelo prazo de guarda: chama a função de borda, que apaga os arquivos e as fichas
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') or not exists (select 1 from pg_extension where extname = 'pg_net') then
    raise notice 'pg_cron/pg_net indisponíveis: a limpeza do recrutamento não foi agendada.'; return;
  end if;
  perform cron.unschedule(jobid) from cron.job where jobname = 'recrutamento-limpar';
  perform cron.schedule('recrutamento-limpar', '53 6 * * *', $job$
    select net.http_post(
      url := 'https://ceyzvhcpgokysgmpdalt.supabase.co/functions/v1/recrutamento',
      headers := jsonb_build_object('Content-Type', 'application/json',
        'x-cron-chave', coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'notificar_cron'), '')),
      body := '{"acao":"limpeza"}'::jsonb)
    where exists (select 1 from public.recr_candidatos) and exists (select 1 from vault.decrypted_secrets where name = 'notificar_cron');
  $job$);
exception when others then raise notice 'agendamento da limpeza do recrutamento não criado: %', sqlerrm;
end $$;
