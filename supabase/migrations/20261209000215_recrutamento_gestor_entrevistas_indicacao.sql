-- SQL 215 — Recrutamento e seleção, etapa 2 (09/12/2026): avaliação do gestor do setor, entrevistas e indicação por colaborador.
-- Renan (especificação de 09/12): "o RH na primeira etapa e o gestor do setor na segunda"; "indicação por colaborador: sem prêmio";
-- "ao abrir vaga, mostrar primeiro os inscritos anteriores aderentes" (isto é feito na tela, com o banco de talentos que já existe).
-- O que entra:
--   • roteiro de avaliação por vaga (critérios com nota de 1 a 5) e a avaliação do gestor: notas, recomendação e parecer;
--   • o gestor só enxerga os candidatos das vagas dele que o RH colocou em uma etapa marcada como "do gestor", sem contato nem pretensão;
--   • entrevistas: data, hora, modo, local, entrevistador, situação, com aviso ao candidato pelo mesmo modelo recrutamento_aviso;
--   • indicação: cada colaborador tem um link; a inscrição feita por ele registra quem indicou. Sem prêmio.
-- Nada do SQL 214 é reescrito: as funções novas ficam ao lado das antigas. Migração aditiva e reexecutável.

-- ------------------------------------------------------------ colunas novas
alter table public.recr_vagas add column if not exists roteiro jsonb not null default '[]'::jsonb;   -- [{id, texto}] critérios que o gestor pontua
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'recr_etapas' and column_name = 'gestor') then
    alter table public.recr_etapas add column gestor boolean not null default false;   -- nesta etapa o gestor do setor avalia
    update public.recr_etapas set gestor = true where nome = 'Avaliação do gestor' and tipo = 'andamento';
  end if;
end $$;
create or replace function public._recr_etapa_gestor_padrao() returns trigger language plpgsql as $$
begin if new.nome = 'Avaliação do gestor' and new.tipo = 'andamento' then new.gestor := true; end if; return new; end $$;
drop trigger if exists recr_etapa_gestor_padrao on public.recr_etapas;
create trigger recr_etapa_gestor_padrao before insert on public.recr_etapas for each row execute function public._recr_etapa_gestor_padrao();

create table if not exists public.recr_indicadores (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  colaborador_id uuid references public.rh_colaboradores(id) on delete set null,
  nome text not null check (length(nome) between 2 and 100),
  codigo text not null check (codigo ~ '^[0-9a-f]{10}$'),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(), criado_por uuid default auth.uid()
);
create unique index if not exists recr_ind_codigo on public.recr_indicadores(codigo);
create unique index if not exists recr_ind_colab on public.recr_indicadores(empresa_id, colaborador_id) where colaborador_id is not null;
create index if not exists recr_ind_emp on public.recr_indicadores(empresa_id, nome);
alter table public.recr_candidaturas add column if not exists indicador_id uuid references public.recr_indicadores(id) on delete set null;
alter table public.recr_candidatos add column if not exists indicador_id uuid references public.recr_indicadores(id) on delete set null;
create index if not exists recr_cdt_ind on public.recr_candidaturas(indicador_id) where indicador_id is not null;

create table if not exists public.recr_avaliacoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  candidatura_id uuid not null references public.recr_candidaturas(id) on delete cascade,
  avaliador uuid not null, avaliador_nome text,
  papel text not null check (papel in ('gestor', 'rh')),
  notas jsonb not null default '[]'::jsonb,                     -- [{id, texto, nota}]
  media numeric(3,1) check (media is null or media between 1 and 5),
  recomendacao text not null check (recomendacao in ('avancar', 'duvida', 'nao_avancar')),
  parecer text not null check (length(parecer) between 5 and 2000),
  criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now(),
  unique (candidatura_id, avaliador)
);
create index if not exists recr_aval_emp on public.recr_avaliacoes(empresa_id);

create table if not exists public.recr_entrevistas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  candidatura_id uuid not null references public.recr_candidaturas(id) on delete cascade,
  quando timestamptz not null,
  duracao int not null default 60 check (duracao between 15 and 480),
  modo text not null default 'presencial' check (modo in ('presencial', 'video', 'telefone')),
  local text check (local is null or length(local) <= 300),
  entrevistador uuid, entrevistador_nome text,
  situacao text not null default 'agendada' check (situacao in ('agendada', 'realizada', 'faltou', 'cancelada')),
  obs text check (obs is null or length(obs) <= 600),
  avisado boolean not null default false,
  criado_em timestamptz not null default now(), criado_por uuid default auth.uid(), atualizado_em timestamptz not null default now()
);
create index if not exists recr_ent_emp on public.recr_entrevistas(empresa_id, quando);
create index if not exists recr_ent_cdt on public.recr_entrevistas(candidatura_id);

do $$ declare t text; begin
  foreach t in array array['recr_indicadores', 'recr_avaliacoes', 'recr_entrevistas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
  end loop;
end $$;

insert into public.notif_tipos(codigo, grupo, nome, descricao, urgente, ordem)
values ('recrutamento', 'RH', 'Recrutamento: candidato para avaliar ou entrevista marcada', 'Avisa o gestor quando um candidato chega para a avaliação dele e o entrevistador quando uma entrevista é marcada.', false, 59)
on conflict (codigo) do nothing;

-- ------------------------------------------------------------ o gestor do setor
-- é gestor desta candidatura: gestor da vaga, membro da empresa, e o candidato está em uma etapa "do gestor"
create or replace function public.recr_gestor_de(p_candidatura uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select v.gestor is not null and v.gestor = auth.uid() and e.gestor and public._mfa_ok(c.empresa_id)
      and exists (select 1 from membros m where m.empresa_id = c.empresa_id and m.user_id = auth.uid())
    from recr_candidaturas c join recr_vagas v on v.id = c.vaga_id join recr_etapas e on e.id = c.etapa_id where c.id = p_candidatura), false) $$;
-- tem alguma vaga em que é o gestor (decide se o menu "Avaliar candidatos" aparece)
create or replace function public.recr_gestor_tem(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(auth.uid() is not null and exists (select 1 from membros m where m.empresa_id = p_empresa and m.user_id = auth.uid())
    and (exists (select 1 from recr_vagas v where v.empresa_id = p_empresa and v.gestor = auth.uid() and v.situacao <> 'encerrada')
      or exists (select 1 from recr_entrevistas n where n.empresa_id = p_empresa and n.entrevistador = auth.uid() and n.situacao = 'agendada')), false) $$;

create or replace function public._recr_entrevista_json(n public.recr_entrevistas) returns jsonb language sql stable as $$
  select jsonb_build_object('id', n.id, 'candidatura_id', n.candidatura_id, 'quando', n.quando, 'duracao', n.duracao, 'modo', n.modo, 'local', n.local,
    'entrevistador', n.entrevistador, 'entrevistador_nome', n.entrevistador_nome, 'situacao', n.situacao, 'obs', n.obs, 'avisado', n.avisado) $$;

-- a fila do gestor: quem espera a avaliação dele e as entrevistas em que ele participa
create or replace function public.recr_gestor_fila(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.recr_gestor_tem(p_empresa) or not public._mfa_ok(p_empresa) then return jsonb_build_object('candidatos', '[]'::jsonb, 'entrevistas', '[]'::jsonb); end if;
  return jsonb_build_object(
    'candidatos', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'numero', c.numero, 'vaga_id', v.id, 'vaga', v.titulo, 'vaga_numero', v.numero, 'nome', p.nome,
        'escolaridade', p.escolaridade, 'nota_ia', c.nota_ia, 'obrigatorios_faltando', c.obrigatorios_faltando, 'eliminatorias', c.eliminatorias, 'nota_rh', c.nota_rh, 'etapa', e.nome,
        'desde', c.atualizado_em, 'avaliada', a.id is not null, 'media', a.media, 'recomendacao', a.recomendacao) order by (a.id is not null), v.numero, c.nota_ia desc nulls last, c.numero)
      from recr_candidaturas c join recr_vagas v on v.id = c.vaga_id join recr_etapas e on e.id = c.etapa_id join recr_candidatos p on p.id = c.candidato_id
        left join recr_avaliacoes a on a.candidatura_id = c.id and a.avaliador = auth.uid()
      where c.empresa_id = p_empresa and v.gestor = auth.uid() and e.gestor), '[]'::jsonb),
    'entrevistas', coalesce((select jsonb_agg(public._recr_entrevista_json(n) || jsonb_build_object('candidato', p.nome, 'vaga', v.titulo, 'numero', c.numero) order by n.quando)
      from recr_entrevistas n join recr_candidaturas c on c.id = n.candidatura_id join recr_vagas v on v.id = c.vaga_id join recr_candidatos p on p.id = c.candidato_id
      where n.empresa_id = p_empresa and n.situacao = 'agendada' and n.quando >= now() - interval '1 day' and (n.entrevistador = auth.uid() or v.gestor = auth.uid())), '[]'::jsonb));
end $$;

-- a ficha que o gestor vê: sem telefone, e-mail e pretensão (o contato com o candidato é do RH)
create or replace function public.recr_gestor_candidatura(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c recr_candidaturas; p recr_candidatos; v recr_vagas;
begin
  if not public.recr_gestor_de(p_id) then raise exception 'Candidatura não encontrada ou sem acesso.'; end if;
  select * into c from recr_candidaturas where id = p_id;
  select * into p from recr_candidatos where id = c.candidato_id;
  select * into v from recr_vagas where id = c.vaga_id;
  return jsonb_build_object('id', c.id, 'numero', c.numero, 'respostas', c.respostas, 'eliminatorias', c.eliminatorias, 'ia', c.ia, 'nota_ia', c.nota_ia,
    'obrigatorios_faltando', c.obrigatorios_faltando, 'ia_em', c.ia_em, 'nota_rh', c.nota_rh, 'parecer', c.parecer, 'criado_em', c.criado_em,
    'candidato', public._recr_ficha(p) - 'email' - 'telefone' - 'whatsapp_ok' - 'pretensao' - 'origem' - 'banco_talentos',
    'vaga', jsonb_build_object('id', v.id, 'numero', v.numero, 'titulo', v.titulo, 'setor', v.setor, 'requisitos', v.requisitos, 'perguntas', v.perguntas, 'roteiro', v.roteiro),
    'minha', (select jsonb_build_object('notas', a.notas, 'media', a.media, 'recomendacao', a.recomendacao, 'parecer', a.parecer, 'em', a.atualizado_em) from recr_avaliacoes a where a.candidatura_id = c.id and a.avaliador = auth.uid()),
    'entrevistas', coalesce((select jsonb_agg(public._recr_entrevista_json(n) order by n.quando) from recr_entrevistas n where n.candidatura_id = c.id and n.situacao <> 'cancelada'), '[]'::jsonb));
end $$;

-- o roteiro da vaga: os critérios que o gestor pontua
create or replace function public.recr_vaga_roteiro(p_vaga uuid, p_roteiro jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v recr_vagas; r jsonb; saida jsonb := '[]'::jsonb; n int := 0;
begin
  select * into v from recr_vagas where id = p_vaga;
  if v.id is null or not public.recr_edita(v.empresa_id) then raise exception 'Vaga não encontrada ou sem permissão.'; end if;
  if jsonb_typeof(coalesce(p_roteiro, '[]'::jsonb)) <> 'array' then raise exception 'Roteiro inválido.'; end if;
  for r in select * from jsonb_array_elements(coalesce(p_roteiro, '[]'::jsonb)) loop
    if nullif(btrim(coalesce(r ->> 'texto', '')), '') is null then continue; end if;
    n := n + 1; if n > 10 then raise exception 'O roteiro aceita até 10 critérios.'; end if;
    saida := saida || jsonb_build_object('id', coalesce(nullif(left(regexp_replace(coalesce(r ->> 'id', ''), '[^a-z0-9]', '', 'g'), 20), ''), 'c' || n), 'texto', left(btrim(r ->> 'texto'), 120));
  end loop;
  if (select count(distinct x ->> 'id') from jsonb_array_elements(saida) x) <> jsonb_array_length(saida) then raise exception 'Há critérios repetidos no roteiro.'; end if;
  update recr_vagas set roteiro = saida, atualizado_em = now() where id = v.id;
end $$;

-- marca a etapa em que o gestor avalia (administrador)
create or replace function public.recr_etapa_gestor(p_etapa uuid, p_gestor boolean) returns void
language plpgsql security definer set search_path = public as $$
declare e recr_etapas;
begin
  select * into e from recr_etapas where id = p_etapa;
  if e.id is null or not coalesce(public.is_admin(e.empresa_id) and public._mfa_ok(e.empresa_id), false) then raise exception 'Só o administrador muda as etapas do recrutamento.'; end if;
  if coalesce(p_gestor, false) and e.tipo <> 'andamento' then raise exception 'Só uma etapa em andamento pode ser do gestor.'; end if;
  update recr_etapas set gestor = coalesce(p_gestor, false) where id = e.id;
end $$;

-- a avaliação: o gestor (nas candidaturas dele) ou alguém do RH (em uma entrevista, por exemplo)
create or replace function public.recr_avaliar(p_candidatura uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c recr_candidaturas; v recr_vagas; v_papel text; r jsonb; v_notas jsonb := '[]'::jsonb; soma numeric := 0; n int := 0; nt int; med numeric; rec text := p ->> 'recomendacao'; par text := btrim(coalesce(p ->> 'parecer', ''));
begin
  select * into c from recr_candidaturas where id = p_candidatura;
  if c.id is null then raise exception 'Candidatura não encontrada ou sem acesso.'; end if;
  if public.recr_gestor_de(c.id) then v_papel := 'gestor'; elsif public.recr_edita(c.empresa_id) then v_papel := 'rh'; else raise exception 'Candidatura não encontrada ou sem acesso.'; end if;
  if rec is null or rec not in ('avancar', 'duvida', 'nao_avancar') then raise exception 'Escolha a recomendação.'; end if;
  if length(par) < 5 then raise exception 'Escreva o parecer: o que pesou a favor e contra.'; end if;
  select * into v from recr_vagas where id = c.vaga_id;
  for r in select * from jsonb_array_elements(v.roteiro) loop
    nt := nullif(p -> 'notas' ->> (r ->> 'id'), '')::int;
    if nt is null or nt not between 1 and 5 then raise exception 'Dê a nota de 1 a 5 em: %', r ->> 'texto'; end if;
    v_notas := v_notas || jsonb_build_object('id', r ->> 'id', 'texto', r ->> 'texto', 'nota', nt); soma := soma + nt; n := n + 1;
  end loop;
  if n = 0 then                                               -- vaga sem roteiro: uma nota geral
    nt := nullif(p ->> 'nota_geral', '')::int;
    if nt is null or nt not between 1 and 5 then raise exception 'Dê a nota geral de 1 a 5.'; end if;
    v_notas := jsonb_build_array(jsonb_build_object('id', 'geral', 'texto', 'Nota geral', 'nota', nt)); soma := nt; n := 1;
  end if;
  med := round(soma / n, 1);
  insert into recr_avaliacoes(empresa_id, candidatura_id, avaliador, avaliador_nome, papel, notas, media, recomendacao, parecer)
  values (c.empresa_id, c.id, auth.uid(), public._recr_nome(), v_papel, v_notas, med, rec, left(par, 2000))
  on conflict (candidatura_id, avaliador) do update set notas = excluded.notas, media = excluded.media, recomendacao = excluded.recomendacao, parecer = excluded.parecer,
    papel = excluded.papel, avaliador_nome = excluded.avaliador_nome, atualizado_em = now();
  update recr_candidaturas set atualizado_em = now() where id = c.id;
  return jsonb_build_object('media', med, 'papel', v_papel);
exception when invalid_text_representation then raise exception 'Nota inválida.';
end $$;

-- avisa o gestor quando o candidato chega a uma etapa dele
create or replace function public._recr_avisar_gestor() returns trigger language plpgsql security definer set search_path = public as $$
declare v recr_vagas; e recr_etapas;
begin
  if new.etapa_id is not distinct from old.etapa_id then return new; end if;
  select * into e from recr_etapas where id = new.etapa_id;
  if not coalesce(e.gestor, false) then return new; end if;
  select * into v from recr_vagas where id = new.vaga_id;
  if v.gestor is null or v.gestor is not distinct from auth.uid() then return new; end if;
  begin
    perform public._notificar_u(new.empresa_id, array[v.gestor], 'recrutamento', 'Candidato para a sua avaliação', 'Vaga nº ' || v.numero || ' · ' || v.titulo || ': candidatura nº ' || new.numero || ' aguarda a sua avaliação.', '#/avaliar-candidatos', new.id, false);
  exception when others then null;                             -- o aviso nunca impede a mudança de etapa
  end;
  return new;
end $$;
drop trigger if exists recr_avisar_gestor on public.recr_candidaturas;
create trigger recr_avisar_gestor after update of etapa_id on public.recr_candidaturas for each row execute function public._recr_avisar_gestor();

-- ------------------------------------------------------------ entrevistas
create or replace function public._recr_aviso_candidato(p_candidatura uuid, p_msg text) returns boolean
language plpgsql security definer set search_path = public as $$
declare c recr_candidaturas; cfg recr_config; p recr_candidatos; v recr_vagas; campos jsonb; avisou boolean := false;
begin
  select * into c from recr_candidaturas where id = p_candidatura;
  select * into cfg from recr_config where empresa_id = c.empresa_id;
  select * into p from recr_candidatos where id = c.candidato_id;
  select * into v from recr_vagas where id = c.vaga_id;
  campos := jsonb_build_object('candidato', split_part(p.nome, ' ', 1), 'vaga', v.titulo, 'mensagem', p_msg);
  if coalesce(cfg.avisar_email, true) and p.email is not null then perform public._email_enfileirar(c.empresa_id, 'recrutamento_aviso', p.email, campos, c.id); avisou := true; end if;
  if coalesce(cfg.avisar_whatsapp, false) and p.whatsapp_ok and p.telefone is not null then
    perform public._wa_enfileirar(c.empresa_id, 'recrutamento_aviso', p.telefone, campos || jsonb_build_object('mensagem', regexp_replace(p_msg, '\s+', ' ', 'g')), c.id); avisou := true;
  end if;
  return avisou;
end $$;
create or replace function public._recr_quando_texto(p timestamptz) returns text language sql stable as $$
  select to_char(p at time zone 'America/Recife', 'DD/MM/YYYY') || ' às ' || to_char(p at time zone 'America/Recife', 'HH24:MI') $$;

create or replace function public.recr_entrevista_salvar(p_candidatura uuid, p_id uuid, p jsonb, p_avisar boolean default true) returns uuid
language plpgsql security definer set search_path = public as $$
declare c recr_candidaturas; v recr_vagas; n recr_entrevistas; q timestamptz; ent uuid := nullif(p ->> 'entrevistador', '')::uuid; ent_nome text; v_modo text := coalesce(nullif(p ->> 'modo', ''), 'presencial');
  lugar text := nullif(btrim(coalesce(p ->> 'local', '')), ''); dur int := coalesce(nullif(p ->> 'duracao', '')::int, 60); nova boolean := p_id is null; mudou boolean; msg text; id_ uuid := p_id;
begin
  select * into c from recr_candidaturas where id = p_candidatura;
  if c.id is null or not public.recr_edita(c.empresa_id) then raise exception 'Candidatura não encontrada ou sem permissão.'; end if;
  begin q := (p ->> 'quando')::timestamptz; exception when others then q := null; end;
  if q is null then raise exception 'Informe a data e a hora da entrevista.'; end if;
  if v_modo not in ('presencial', 'video', 'telefone') then raise exception 'Modo de entrevista inválido.'; end if;
  if dur not between 15 and 480 then raise exception 'A duração vai de 15 minutos a 8 horas.'; end if;
  if ent is not null then
    select coalesce(nullif(btrim(m.nome), ''), split_part(u.email, '@', 1)) into ent_nome from membros m left join auth.users u on u.id = m.user_id where m.empresa_id = c.empresa_id and m.user_id = ent;
    if ent_nome is null then raise exception 'O entrevistador precisa ser um usuário desta empresa.'; end if;
  end if;
  select * into v from recr_vagas where id = c.vaga_id;
  if nova then
    if q < now() - interval '5 minutes' then raise exception 'A entrevista precisa ser marcada para uma data futura.'; end if;
    insert into recr_entrevistas(empresa_id, candidatura_id, quando, duracao, modo, local, entrevistador, entrevistador_nome, obs)
    values (c.empresa_id, c.id, q, dur, v_modo, left(lugar, 300), ent, ent_nome, left(nullif(btrim(coalesce(p ->> 'obs', '')), ''), 600)) returning id into id_;
    mudou := true;
  else
    select * into n from recr_entrevistas where id = p_id and candidatura_id = c.id;
    if n.id is null then raise exception 'Entrevista não encontrada.'; end if;
    if n.situacao <> 'agendada' then raise exception 'Só uma entrevista agendada pode ser alterada.'; end if;
    mudou := n.quando is distinct from q or n.modo is distinct from v_modo or n.local is distinct from lugar;
    if n.quando is distinct from q and q < now() - interval '5 minutes' then raise exception 'A entrevista precisa ser marcada para uma data futura.'; end if;
    update recr_entrevistas set quando = q, duracao = dur, modo = v_modo, local = left(lugar, 300), entrevistador = ent, entrevistador_nome = ent_nome,
      obs = left(nullif(btrim(coalesce(p ->> 'obs', '')), ''), 600), atualizado_em = now() where id = n.id;
  end if;
  if coalesce(p_avisar, true) and mudou then
    msg := case when nova then 'A sua entrevista para a vaga ' else 'A sua entrevista foi remarcada. Vaga ' end || v.titulo || ': ' || public._recr_quando_texto(q)
      || case v_modo when 'video' then ', por vídeo' when 'telefone' then ', por telefone' else ', presencial' end || '.'
      || case when lugar is not null then case v_modo when 'video' then ' Endereço da chamada: ' when 'telefone' then ' ' else ' Local: ' end || lugar || '.' else '' end;
    update recr_entrevistas set avisado = public._recr_aviso_candidato(c.id, msg) or avisado where id = id_;
  end if;
  if ent is not null and ent is distinct from auth.uid() and (nova or n.entrevistador is distinct from ent or mudou) then
    begin
      perform public._notificar_u(c.empresa_id, array[ent], 'recrutamento', 'Entrevista marcada', 'Vaga nº ' || v.numero || ' · ' || v.titulo || ', candidatura nº ' || c.numero || ': ' || public._recr_quando_texto(q) || '.', '#/avaliar-candidatos', c.id, false);
    exception when others then null;
    end;
  end if;
  update recr_candidaturas set atualizado_em = now() where id = c.id;
  return id_;
end $$;

-- o resultado da entrevista: quem é do RH, ou o próprio entrevistador
create or replace function public.recr_entrevista_situacao(p_id uuid, p_situacao text, p_obs text default null, p_avisar boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare n recr_entrevistas; v recr_vagas; c recr_candidaturas; rh boolean;
begin
  select * into n from recr_entrevistas where id = p_id;
  if n.id is null then raise exception 'Entrevista não encontrada ou sem permissão.'; end if;
  rh := public.recr_edita(n.empresa_id);
  if not rh and not coalesce(n.entrevistador = auth.uid() and public._mfa_ok(n.empresa_id) and exists (select 1 from membros m where m.empresa_id = n.empresa_id and m.user_id = auth.uid()), false) then
    raise exception 'Entrevista não encontrada ou sem permissão.'; end if;
  if p_situacao is null or p_situacao not in ('agendada', 'realizada', 'faltou', 'cancelada') then raise exception 'Situação inválida.'; end if;
  if p_situacao in ('cancelada', 'agendada') and not rh then raise exception 'Só o RH cancela ou reabre uma entrevista.'; end if;
  update recr_entrevistas set situacao = p_situacao, obs = coalesce(left(nullif(btrim(coalesce(p_obs, '')), ''), 600), obs), atualizado_em = now() where id = n.id;
  if p_situacao = 'cancelada' and n.situacao = 'agendada' and coalesce(p_avisar, false) then
    select * into c from recr_candidaturas where id = n.candidatura_id; select * into v from recr_vagas where id = c.vaga_id;
    perform public._recr_aviso_candidato(c.id, 'A entrevista de ' || public._recr_quando_texto(n.quando) || ' para a vaga ' || v.titulo || ' foi cancelada. Vamos entrar em contato para remarcar.');
  end if;
end $$;

create or replace function public.recr_agenda(p_empresa uuid, p_de date default null, p_ate date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.recr_ve(p_empresa) then raise exception 'Sem acesso ao recrutamento desta empresa.'; end if;
  return coalesce((select jsonb_agg(public._recr_entrevista_json(n) || jsonb_build_object('candidato', p.nome, 'telefone', p.telefone, 'vaga', v.titulo, 'vaga_id', v.id, 'vaga_numero', v.numero, 'numero', c.numero) order by n.quando)
    from recr_entrevistas n join recr_candidaturas c on c.id = n.candidatura_id join recr_vagas v on v.id = c.vaga_id join recr_candidatos p on p.id = c.candidato_id
    where n.empresa_id = p_empresa and (n.quando at time zone 'America/Recife')::date >= coalesce(p_de, current_date - 7) and (n.quando at time zone 'America/Recife')::date <= coalesce(p_ate, current_date + 60)), '[]'::jsonb);
end $$;

-- o que a etapa 2 acrescenta à ficha (RH) e à lista de uma vaga
create or replace function public.recr_extras(p_candidatura uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c recr_candidaturas;
begin
  select * into c from recr_candidaturas where id = p_candidatura;
  if c.id is null or not public.recr_ve(c.empresa_id) then raise exception 'Candidatura não encontrada ou sem acesso.'; end if;
  return jsonb_build_object(
    'avaliacoes', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'por', a.avaliador_nome, 'papel', a.papel, 'notas', a.notas, 'media', a.media, 'recomendacao', a.recomendacao, 'parecer', a.parecer,
        'em', a.atualizado_em, 'minha', a.avaliador = auth.uid()) order by a.atualizado_em desc) from recr_avaliacoes a where a.candidatura_id = c.id), '[]'::jsonb),
    'entrevistas', coalesce((select jsonb_agg(public._recr_entrevista_json(n) order by n.quando desc) from recr_entrevistas n where n.candidatura_id = c.id), '[]'::jsonb),
    'indicador', (select i.nome from recr_indicadores i where i.id = c.indicador_id));
end $$;
create or replace function public.recr_vaga_extras(p_vaga uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v recr_vagas;
begin
  select * into v from recr_vagas where id = p_vaga;
  if v.id is null or not public.recr_ve(v.empresa_id) then raise exception 'Vaga não encontrada ou sem acesso.'; end if;
  return coalesce((select jsonb_object_agg(c.id, jsonb_strip_nulls(jsonb_build_object(
      'indicador', (select i.nome from recr_indicadores i where i.id = c.indicador_id),
      'gestor', (select jsonb_build_object('media', a.media, 'recomendacao', a.recomendacao, 'por', a.avaliador_nome) from recr_avaliacoes a where a.candidatura_id = c.id and a.papel = 'gestor' order by a.atualizado_em desc limit 1),
      'entrevista', (select min(n.quando) from recr_entrevistas n where n.candidatura_id = c.id and n.situacao = 'agendada' and n.quando >= now() - interval '2 hours'))))
    from recr_candidaturas c where c.vaga_id = v.id and (c.indicador_id is not null or exists (select 1 from recr_avaliacoes a where a.candidatura_id = c.id and a.papel = 'gestor')
      or exists (select 1 from recr_entrevistas n where n.candidatura_id = c.id and n.situacao = 'agendada'))), '{}'::jsonb);
end $$;

-- ------------------------------------------------------------ indicação por colaborador (sem prêmio)
create or replace function public._recr_codigo_ind() returns text language sql volatile as $$ select left(replace(gen_random_uuid()::text, '-', ''), 10) $$;

create or replace function public.recr_indicador_salvar(p_empresa uuid, p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid := p_id; col uuid := nullif(p ->> 'colaborador_id', '')::uuid; nm text := btrim(coalesce(p ->> 'nome', ''));
begin
  if not public.recr_edita(p_empresa) then raise exception 'Sem permissão no recrutamento desta empresa.'; end if;
  if col is not null then
    select k.nome into nm from rh_colaboradores k where k.id = col and k.empresa_id = p_empresa;
    if nm is null then raise exception 'Colaborador não encontrado.'; end if;
  end if;
  if length(coalesce(nm, '')) < 2 then raise exception 'Informe o nome de quem indica.'; end if;
  if v is null then
    insert into recr_indicadores(empresa_id, colaborador_id, nome, codigo, ativo) values (p_empresa, col, left(nm, 100), public._recr_codigo_ind(), coalesce((p ->> 'ativo')::boolean, true)) returning id into v;
  else
    update recr_indicadores set nome = left(nm, 100), ativo = coalesce((p ->> 'ativo')::boolean, ativo) where id = v and empresa_id = p_empresa;
    if not found then raise exception 'Indicador não encontrado.'; end if;
  end if;
  return v;
exception when unique_violation then raise exception 'Este colaborador já tem link de indicação.';
end $$;

-- cria o link de todos os colaboradores ativos que ainda não têm
create or replace function public.recr_indicadores_gerar(p_empresa uuid) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.recr_edita(p_empresa) then raise exception 'Sem permissão no recrutamento desta empresa.'; end if;
  insert into recr_indicadores(empresa_id, colaborador_id, nome, codigo)
  select p_empresa, k.id, left(k.nome, 100), public._recr_codigo_ind() from rh_colaboradores k
   where k.empresa_id = p_empresa and k.situacao = 'ativo' and length(btrim(k.nome)) >= 2 and not exists (select 1 from recr_indicadores i where i.empresa_id = p_empresa and i.colaborador_id = k.id);
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.recr_indicadores_lista(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.recr_ve(p_empresa) then raise exception 'Sem acesso ao recrutamento desta empresa.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'nome', i.nome, 'codigo', i.codigo, 'ativo', i.ativo, 'colaborador_id', i.colaborador_id,
      'setor', (select k.setor from rh_colaboradores k where k.id = i.colaborador_id),
      'candidatos', (select count(*) from recr_candidaturas c where c.indicador_id = i.id),
      'em_andamento', (select count(*) from recr_candidaturas c join recr_etapas e on e.id = c.etapa_id where c.indicador_id = i.id and e.tipo in ('inicio', 'andamento')),
      'contratados', (select count(*) from recr_candidaturas c join recr_etapas e on e.id = c.etapa_id where c.indicador_id = i.id and e.tipo = 'contratado'))
    order by (select count(*) from recr_candidaturas c where c.indicador_id = i.id) desc, i.nome) from recr_indicadores i where i.empresa_id = p_empresa), '[]'::jsonb);
end $$;

-- página pública: a mesma inscrição, registrando quem indicou. O código inválido é ignorado em silêncio (a inscrição vale do mesmo jeito).
create or replace function public.recr_pub_inscrever_ind(p_link text, p_numero int, p jsonb, p_respostas jsonb, p_aceite boolean, p_banco boolean, p_origem text, p_indicacao text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cfg recr_config := public._recr_pub_cfg(p_link); ind recr_indicadores; r jsonb; e recr_envios;
begin
  if cfg.empresa_id is not null and coalesce(p_indicacao, '') ~ '^[0-9a-f]{10}$' then
    select * into ind from recr_indicadores where empresa_id = cfg.empresa_id and codigo = p_indicacao and ativo;
  end if;
  r := public.recr_pub_inscrever(p_link, p_numero, p, p_respostas, p_aceite, p_banco, case when ind.id is not null then 'indicacao' else p_origem end);
  if ind.id is not null then
    select * into e from recr_envios where resumo = public._atd_hash(r ->> 'envio');
    update recr_candidaturas set indicador_id = ind.id where id = e.candidatura_id and indicador_id is null;
    update recr_candidatos set indicador_id = ind.id where id = e.candidato_id and indicador_id is null;
  end if;
  return r;
end $$;

-- ------------------------------------------------------------ currículo: o gestor abre o dos candidatos que estão com ele
create or replace function public._recr_arquivo_pode(p_name text, p_editar boolean) returns boolean language sql stable security definer set search_path = public as $$
  select case when p_editar then public.recr_edita(public._uuid_ou_nulo(split_part(p_name, '/', 1)))
    else coalesce(public.recr_ve(public._uuid_ou_nulo(split_part(p_name, '/', 1))), false)
      or coalesce((select bool_or(public.recr_gestor_de(c.id)) from recr_candidaturas c
          where c.candidato_id = public._uuid_ou_nulo(split_part(p_name, '/', 2)) and c.empresa_id = public._uuid_ou_nulo(split_part(p_name, '/', 1))), false) end $$;

-- ------------------------------------------------------------ permissões
do $$ declare f text; begin
  foreach f in array array['_recr_etapa_gestor_padrao()', '_recr_entrevista_json(public.recr_entrevistas)', '_recr_avisar_gestor()', '_recr_aviso_candidato(uuid,text)', '_recr_quando_texto(timestamptz)',
    '_recr_codigo_ind()', '_recr_arquivo_pode(text,boolean)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['recr_gestor_de(uuid)', 'recr_gestor_tem(uuid)', 'recr_gestor_fila(uuid)', 'recr_gestor_candidatura(uuid)', 'recr_vaga_roteiro(uuid,jsonb)', 'recr_etapa_gestor(uuid,boolean)',
    'recr_avaliar(uuid,jsonb)', 'recr_entrevista_salvar(uuid,uuid,jsonb,boolean)', 'recr_entrevista_situacao(uuid,text,text,boolean)', 'recr_agenda(uuid,date,date)', 'recr_extras(uuid)',
    'recr_vaga_extras(uuid)', 'recr_indicador_salvar(uuid,uuid,jsonb)', 'recr_indicadores_gerar(uuid)', 'recr_indicadores_lista(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  execute 'revoke all on function public.recr_pub_inscrever_ind(text,int,jsonb,jsonb,boolean,boolean,text,text) from public';
  execute 'grant execute on function public.recr_pub_inscrever_ind(text,int,jsonb,jsonb,boolean,boolean,text,text) to anon, authenticated';
  execute 'grant execute on function public._recr_arquivo_pode(text,boolean) to authenticated';
end $$;
