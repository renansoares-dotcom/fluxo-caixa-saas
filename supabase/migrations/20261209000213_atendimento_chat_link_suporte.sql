-- Atendimento, melhorias 2 (SQL 213) — 09/12/2026: chat pelo link fixo da empresa e suporte dentro da plataforma.
-- Decisões do Renan (09/12): o contato chega por um LINK FIXO da empresa (site, assinatura de e-mail, QR code); o atendente automático
-- responde primeiro, igual ao WhatsApp; e o suporte da própria plataforma entra já ("Falar com o suporte", com o usuário identificado).
--   1) canal da conversa: whatsapp, web (link fixo) ou suporte. Tudo cai na mesma fila, com protocolo, histórico e motivo do encerramento;
--   2) link fixo: o administrador gera o endereço e liga nos parâmetros. O visitante informa o nome (e o contato, se o parâmetro exigir),
--      aceita o aviso de privacidade e conversa pelo navegador. Ele começa NÃO identificado: o atendente automático não informa dado nenhum
--      até a equipe confirmar quem é. Limites contra abuso, todos parametrizados; prazo de guarda opcional;
--   3) suporte: a empresa que recebe o suporte é um parâmetro da plataforma, definido por um administrador da plataforma na própria tela.
--      Qualquer usuário logado abre o atendimento, que chega com o nome, o perfil e a empresa de quem pediu.
-- Aditivo e reexecutável. O que a IA pode consultar não muda (atd_consultar segue igual: só contato identificado pela equipe ou pelo telefone).

-- ------------------------------------------------------------ colunas
alter table public.atd_config add column if not exists web_ativo boolean not null default false;
alter table public.atd_config add column if not exists web_link text;
alter table public.atd_config add column if not exists web_titulo text;
alter table public.atd_config add column if not exists web_boas_vindas text;
alter table public.atd_config add column if not exists web_privacidade text;
alter table public.atd_config add column if not exists web_exigir_contato boolean not null default true;
alter table public.atd_config add column if not exists web_limite_hora int not null default 30;
alter table public.atd_config add column if not exists web_limite_msgs_min int not null default 10;
alter table public.atd_config add column if not exists web_guardar_dias int;
alter table public.atd_conversas add column if not exists canal text not null default 'whatsapp';
alter table public.atd_conversas add column if not exists web_sessao text;          -- sha256 da sessão do visitante; a sessão em si só existe no navegador dele
alter table public.atd_conversas add column if not exists web_contato text;         -- telefone ou e-mail que o visitante informou (não identifica ninguém)
alter table public.atd_conversas add column if not exists web_aceite_em timestamptz;
alter table public.atd_conversas add column if not exists web_visto_em timestamptz;
alter table public.atd_conversas add column if not exists origem_user uuid;         -- suporte: quem pediu
alter table public.atd_conversas add column if not exists origem_empresa uuid references public.empresas(id) on delete set null;
alter table public.atd_conversas add column if not exists origem_rotulo text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'atd_cfg_web') then
    alter table public.atd_config add constraint atd_cfg_web check (
      (web_link is null or web_link ~ '^[0-9a-f]{32}$') and (not web_ativo or web_link is not null)
      and (web_titulo is null or length(web_titulo) <= 80) and (web_boas_vindas is null or length(web_boas_vindas) <= 500) and (web_privacidade is null or length(web_privacidade) <= 1500)
      and web_limite_hora between 1 and 1000 and web_limite_msgs_min between 1 and 60 and (web_guardar_dias is null or web_guardar_dias between 30 and 3650));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'atd_conv_canal') then
    alter table public.atd_conversas add constraint atd_conv_canal check (canal in ('whatsapp', 'web', 'suporte')
      and (web_contato is null or length(web_contato) <= 120) and (origem_rotulo is null or length(origem_rotulo) <= 200));
  end if;
  -- o número passa a aceitar os canais sem telefone
  alter table public.atd_conversas drop constraint if exists atd_conversas_numero_check;
  alter table public.atd_conversas drop constraint if exists atd_conv_numero_canal;
  alter table public.atd_conversas add constraint atd_conv_numero_canal check (
    (canal = 'whatsapp' and (numero ~ '^\d{10,15}$' or numero = 'simulacao')) or (canal in ('web', 'suporte') and numero = canal));
end $$;
create unique index if not exists atd_cfg_web_link on public.atd_config(web_link) where web_link is not null;
create unique index if not exists atd_conv_sessao on public.atd_conversas(web_sessao) where web_sessao is not null;
create index if not exists atd_conv_origem on public.atd_conversas(origem_user) where canal = 'suporte';
-- uma conversa aberta por número só vale para o WhatsApp (no link e no suporte o "número" é o nome do canal)
drop index if exists public.atd_conv_aberta;
create unique index atd_conv_aberta on public.atd_conversas(empresa_id, numero) where situacao <> 'encerrada' and not simulada and canal = 'whatsapp';
-- suporte: um atendimento aberto por usuário
create unique index if not exists atd_conv_suporte_aberta on public.atd_conversas(empresa_id, origem_user) where situacao <> 'encerrada' and canal = 'suporte';

insert into public.notif_tipos(codigo, grupo, nome, descricao, urgente, ordem)
values ('suporte', 'Ajuda', 'Resposta do suporte da plataforma', 'O suporte respondeu ao seu atendimento aberto em Ajuda › Falar com o suporte.', false, 58)
on conflict (codigo) do nothing;

create or replace function public._atd_hash(p text) returns text language sql immutable as $$ select encode(sha256(convert_to(coalesce(p, ''), 'UTF8')), 'hex') $$;
revoke all on function public._atd_hash(text) from public, anon, authenticated;

-- ------------------------------------------------------------ ajustes nas funções do SQL 201, sem reescrever o corpo
do $$ declare d text; n text;
begin
  -- parâmetros: campos do chat pelo link
  d := pg_get_functiondef('public.atd_config_salvar(uuid,jsonb)'::regprocedure);
  if position('web_limite_hora' in d) = 0 then
    n := replace(d, 'atualizado_em = now(), atualizado_por = auth.uid()',
      'web_ativo = coalesce((p ->> ''web_ativo'')::boolean, web_ativo), '
      || 'web_titulo = case when p ? ''web_titulo'' then nullif(btrim(p ->> ''web_titulo''), '''') else web_titulo end, '
      || 'web_boas_vindas = case when p ? ''web_boas_vindas'' then nullif(btrim(p ->> ''web_boas_vindas''), '''') else web_boas_vindas end, '
      || 'web_privacidade = case when p ? ''web_privacidade'' then nullif(btrim(p ->> ''web_privacidade''), '''') else web_privacidade end, '
      || 'web_exigir_contato = coalesce((p ->> ''web_exigir_contato'')::boolean, web_exigir_contato), '
      || 'web_limite_hora = coalesce(nullif(p ->> ''web_limite_hora'', '''')::int, web_limite_hora), '
      || 'web_limite_msgs_min = coalesce(nullif(p ->> ''web_limite_msgs_min'', '''')::int, web_limite_msgs_min), '
      || 'web_guardar_dias = case when p ? ''web_guardar_dias'' then nullif(p ->> ''web_guardar_dias'', '''')::int else web_guardar_dias end, '
      || 'atualizado_em = now(), atualizado_por = auth.uid()');
    if n = d then raise exception 'atd_config_salvar: trecho dos parâmetros não encontrado'; end if;
    execute n;
  end if;
  -- contexto da IA: o canal da conversa
  d := pg_get_functiondef('public.atd_contexto(uuid)'::regprocedure);
  if position('''canal'', c.canal' in d) = 0 then
    n := replace(d, '''simulada'', c.simulada,', '''simulada'', c.simulada, ''canal'', c.canal,');
    if n = d then raise exception 'atd_contexto: trecho da conversa não encontrado'; end if;
    execute n;
  end if;
end $$;

-- a equipe responde: no link e no suporte não existe a janela de 24 horas nem fila de envio (a mensagem fica disponível na hora)
create or replace function public.atd_enviar(p_conversa uuid, p_texto text) returns uuid
language plpgsql security definer set search_path = public as $$
declare c atd_conversas := public._atd_conv(p_conversa); v uuid; t text := btrim(coalesce(p_texto, ''));
begin
  if c.situacao = 'encerrada' then raise exception 'Conversa encerrada.'; end if;
  if length(t) < 1 or length(t) > 4096 then raise exception 'Escreva a mensagem (até 4.096 caracteres).'; end if;
  if c.canal = 'whatsapp' and not c.simulada and (c.ultima_cliente_em is null or c.ultima_cliente_em < now() - interval '24 hours') then
    raise exception 'Passaram mais de 24 horas da última mensagem do contato: o WhatsApp só aceita resposta livre dentro desse prazo.';
  end if;
  if c.situacao <> 'humano' or c.atendente is distinct from auth.uid() then
    update atd_conversas set situacao = 'humano', atendente = auth.uid() where id = c.id;
    if c.situacao <> 'humano' then perform public._atd_sistema(c.id, 'Atendimento assumido pela equipe.'); end if;
  end if;
  insert into atd_mensagens(empresa_id, conversa_id, direcao, autor, user_id, texto, situacao)
  values (c.empresa_id, c.id, 'saida', 'humano', auth.uid(), t, case when c.simulada then 'simulada' when c.canal = 'whatsapp' then 'pendente' else 'enviada' end) returning id into v;
  update atd_conversas set ultima_em = now(), nao_lidas = 0 where id = c.id;
  if c.canal = 'suporte' and c.origem_user is not null and c.origem_empresa is not null then   -- avisa quem pediu o suporte, na empresa dele
    perform public._notificar_u(c.origem_empresa, array[c.origem_user], 'suporte', 'O suporte respondeu ao seu atendimento' || coalesce(' #' || c.protocolo, ''), left(t, 300), '#/suporte', c.id, false);
  end if;
  return v;
end $$;
revoke all on function public.atd_enviar(uuid, text) from public, anon;
grant execute on function public.atd_enviar(uuid, text) to authenticated;

-- histórico do contato: cada canal reconhece o "mesmo contato" do seu jeito
create or replace function public.atd_historico(p_conversa uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c atd_conversas;
begin
  select * into c from atd_conversas where id = p_conversa;
  if c.id is null or not coalesce(public._atd_pode(c.empresa_id), false) then raise exception 'Conversa não encontrada ou sem acesso.'; end if;
  if c.simulada then return jsonb_build_object('total', 0, 'resolvidos', 0, 'primeiro_em', null, 'itens', '[]'::jsonb); end if;
  return (
    with h as (select x.* from atd_conversas x
                where x.empresa_id = c.empresa_id and not x.simulada and x.id <> c.id
                  and ((c.canal = 'whatsapp' and x.canal = 'whatsapp' and (x.numero = c.numero or public._atd_fone(x.numero) = public._atd_fone(c.numero)))
                    or (c.favorecido_id is not null and x.favorecido_id = c.favorecido_id)
                    or (c.canal = 'suporte' and x.canal = 'suporte' and x.origem_user = c.origem_user)
                    or (c.canal = 'web' and x.canal = 'web' and nullif(btrim(c.web_contato), '') is not null and lower(btrim(x.web_contato)) = lower(btrim(c.web_contato)))))
    select jsonb_build_object('total', (select count(*) from h), 'resolvidos', (select count(*) from h where motivo_encerramento = 'resolvido'),
      'primeiro_em', (select min(criado_em) from h),
      'itens', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'protocolo', t.protocolo, 'criado_em', t.criado_em, 'encerrada_em', t.encerrada_em, 'situacao', t.situacao,
          'motivo', t.motivo_encerramento, 'obs', t.encerramento_obs, 'resumo', t.resumo, 'numero', t.numero, 'canal', t.canal,
          'setor', (select s.nome from atd_setores s where s.id = t.setor_id),
          'atendente', (select coalesce(nullif(btrim(m.nome), ''), split_part(u.email, '@', 1)) from membros m left join auth.users u on u.id = m.user_id where m.empresa_id = t.empresa_id and m.user_id = t.atendente limit 1),
          'mensagens', (select count(*) from atd_mensagens g where g.conversa_id = t.id and g.direcao <> 'interna')) order by t.criado_em desc)
        from (select * from h order by criado_em desc limit 30) t), '[]'::jsonb)));
end $$;
revoke all on function public.atd_historico(uuid) from public, anon;
grant execute on function public.atd_historico(uuid) to authenticated;

-- o que o canal devolve a quem escreveu: precisa de resposta da IA? passou do limite diário?
create or replace function public._atd_vez_da_ia(p_conversa uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c atd_conversas; cfg atd_config; n int; pendente boolean;
begin
  select * into c from atd_conversas where id = p_conversa;
  select * into cfg from atd_config where empresa_id = c.empresa_id;
  select count(*) into n from atd_mensagens where empresa_id = c.empresa_id and autor = 'ia' and criado_em >= now() - interval '24 hours';
  -- só há o que responder quando a última mensagem trocada é de quem pediu (chamar a função de borda de novo não gera outra resposta)
  select m.autor = 'contato' into pendente from atd_mensagens m where m.conversa_id = c.id and m.direcao <> 'interna' order by m.criado_em desc, m.id desc limit 1;
  pendente := coalesce(pendente, false) and c.situacao = 'ia' and coalesce(cfg.ia_ativa, false);
  return jsonb_build_object('responder_ia', pendente and n < cfg.limite_ia_dia, 'limite_atingido', pendente and n >= cfg.limite_ia_dia);
end $$;
revoke all on function public._atd_vez_da_ia(uuid) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public._atd_vez_da_ia(uuid) to service_role; end if; end $$;   -- a função de borda usa no suporte

-- ------------------------------------------------------------ link fixo (administrador)
create or replace function public.atd_web_link_gerar(p_empresa uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v text := replace(gen_random_uuid()::text, '-', '');
begin
  if not coalesce(public.is_admin(p_empresa) and public._mfa_ok(p_empresa), false) then raise exception 'Só o administrador gera o link do chat.'; end if;
  if not exists (select 1 from atd_config where empresa_id = p_empresa) then raise exception 'Salve os parâmetros do atendimento antes de gerar o link.'; end if;
  update atd_config set web_link = v, atualizado_em = now(), atualizado_por = auth.uid() where empresa_id = p_empresa;
  return v;
end $$;
revoke all on function public.atd_web_link_gerar(uuid) from public, anon;
grant execute on function public.atd_web_link_gerar(uuid) to authenticated;

-- ------------------------------------------------------------ link fixo (página pública, sem login)
-- abre a página: só o que o visitante precisa ver. Link errado ou desligado devolve o mesmo aviso.
create or replace function public.atd_web_abrir(p_link text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare cfg atd_config;
begin
  if coalesce(p_link, '') !~ '^[0-9a-f]{32}$' then return jsonb_build_object('erro', 'indisponivel'); end if;
  select * into cfg from atd_config where web_link = p_link and ativo and web_ativo;
  if cfg.empresa_id is null then return jsonb_build_object('erro', 'indisponivel'); end if;
  return jsonb_build_object('empresa', (select nome from empresas where id = cfg.empresa_id), 'titulo', coalesce(cfg.web_titulo, 'Atendimento'),
    'boas_vindas', cfg.web_boas_vindas, 'privacidade', cfg.web_privacidade, 'exigir_contato', cfg.web_exigir_contato,
    'assistente', case when cfg.ia_ativa then cfg.nome_assistente end, 'no_horario', public._atd_no_horario(cfg),
    'horario', jsonb_build_object('dias', to_jsonb(cfg.dias), 'inicio', to_char(cfg.hora_inicio, 'HH24:MI'), 'fim', to_char(cfg.hora_fim, 'HH24:MI')));
end $$;

-- o visitante começa o atendimento: devolve a sessão (uma vez; o banco guarda só o resumo dela) e o protocolo
create or replace function public.atd_web_iniciar(p_link text, p_nome text, p_contato text, p_texto text, p_aceite boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cfg atd_config; c atd_conversas; v_nome text := left(btrim(regexp_replace(coalesce(p_nome, ''), '[\r\n\t]+', ' ', 'g')), 80);
  v_ct text := left(btrim(regexp_replace(coalesce(p_contato, ''), '[\r\n\t]+', ' ', 'g')), 120); t text := btrim(coalesce(p_texto, ''));
  v_sessao text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if coalesce(p_link, '') !~ '^[0-9a-f]{32}$' then raise exception 'Atendimento indisponível.'; end if;
  select * into cfg from atd_config where web_link = p_link and ativo and web_ativo;
  if cfg.empresa_id is null then raise exception 'Atendimento indisponível.'; end if;
  if length(v_nome) < 2 then raise exception 'Informe o seu nome.'; end if;
  if cfg.web_exigir_contato and v_ct !~ '(\d.*){8,}' and v_ct !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Informe um telefone ou e-mail para retorno.'; end if;
  if length(t) < 1 or length(t) > 2000 then raise exception 'Escreva a sua mensagem (até 2.000 caracteres).'; end if;
  if nullif(btrim(cfg.web_privacidade), '') is not null and not coalesce(p_aceite, false) then raise exception 'É preciso aceitar o aviso de privacidade para continuar.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('atd_web:' || cfg.empresa_id::text, 0));
  if (select count(*) from atd_conversas where empresa_id = cfg.empresa_id and canal = 'web' and criado_em >= now() - interval '1 hour') >= cfg.web_limite_hora then
    raise exception 'Muitos atendimentos abertos agora. Tente de novo em alguns minutos.';
  end if;
  insert into atd_conversas(empresa_id, numero, canal, nome_perfil, web_contato, web_sessao, web_aceite_em, web_visto_em, situacao, aguardando_desde, ultima_cliente_em)
  values (cfg.empresa_id, 'web', 'web', v_nome, nullif(v_ct, ''), public._atd_hash(v_sessao), case when coalesce(p_aceite, false) then now() end, now(),
          case when cfg.ia_ativa then 'ia' else 'aguardando' end, case when cfg.ia_ativa then null else now() end, now()) returning * into c;
  insert into atd_mensagens(empresa_id, conversa_id, direcao, autor, texto, situacao) values (cfg.empresa_id, c.id, 'entrada', 'contato', t, 'recebida');
  update atd_conversas set nao_lidas = 1 where id = c.id;
  if not cfg.ia_ativa then
    perform public._notificar_u(cfg.empresa_id, public._usuarios_papel(cfg.empresa_id, cfg.papeis_atender), 'atendimento', format('Chat pelo link: nova conversa de %s', v_nome),
      left(t, 300), '#/comercial/atendimento?c=' || c.id, c.id, true);
  end if;
  return jsonb_build_object('sessao', v_sessao, 'protocolo', c.protocolo) || public._atd_vez_da_ia(c.id);
end $$;

create or replace function public.atd_web_enviar(p_sessao text, p_texto text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c atd_conversas; cfg atd_config; t text := btrim(coalesce(p_texto, ''));
begin
  if coalesce(p_sessao, '') !~ '^[0-9a-f]{64}$' then raise exception 'Sessão inválida.'; end if;
  select * into c from atd_conversas where web_sessao = public._atd_hash(p_sessao) and canal = 'web' for update;
  if c.id is null then raise exception 'Sessão inválida.'; end if;
  select * into cfg from atd_config where empresa_id = c.empresa_id;
  if c.situacao <> 'encerrada' and c.ultima_em < now() - make_interval(hours => cfg.encerrar_horas) then
    update atd_conversas set situacao = 'encerrada', encerrada_em = now(), motivo_encerramento = 'inatividade' where id = c.id;
    perform public._atd_sistema(c.id, 'Encerrada por falta de movimento.');
    c.situacao := 'encerrada';
  end if;
  if c.situacao = 'encerrada' then return jsonb_build_object('encerrada', true); end if;
  if length(t) < 1 or length(t) > 2000 then raise exception 'Escreva a sua mensagem (até 2.000 caracteres).'; end if;
  if (select count(*) from atd_mensagens where conversa_id = c.id and autor = 'contato' and criado_em >= now() - interval '1 minute') >= cfg.web_limite_msgs_min then
    raise exception 'Muitas mensagens em pouco tempo. Aguarde um instante.';
  end if;
  insert into atd_mensagens(empresa_id, conversa_id, direcao, autor, texto, situacao) values (c.empresa_id, c.id, 'entrada', 'contato', t, 'recebida');
  update atd_conversas set ultima_em = now(), ultima_cliente_em = now(), web_visto_em = now(), nao_lidas = nao_lidas + 1 where id = c.id;
  return jsonb_build_object('encerrada', false) || public._atd_vez_da_ia(c.id);
end $$;

-- o visitante lê: só as mensagens trocadas com ele (nunca as notas internas, o resumo ou quem é o atendente)
create or replace function public.atd_web_ler(p_sessao text, p_desde timestamptz default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c atd_conversas;
begin
  if coalesce(p_sessao, '') !~ '^[0-9a-f]{64}$' then raise exception 'Sessão inválida.'; end if;
  select * into c from atd_conversas where web_sessao = public._atd_hash(p_sessao) and canal = 'web';
  if c.id is null then raise exception 'Sessão inválida.'; end if;
  update atd_conversas set web_visto_em = now() where id = c.id and (web_visto_em is null or web_visto_em < now() - interval '20 seconds');
  return jsonb_build_object('protocolo', c.protocolo, 'situacao', c.situacao, 'encerrada', c.situacao = 'encerrada', 'nome', c.nome_perfil,
    'assistente', (select case when g.ia_ativa then g.nome_assistente end from atd_config g where g.empresa_id = c.empresa_id),
    'mensagens', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'autor', case m.autor when 'humano' then 'equipe' else m.autor end, 'texto', m.texto, 'em', m.criado_em) order by m.criado_em, m.id)
      from (select * from atd_mensagens x where x.conversa_id = c.id and x.direcao <> 'interna' and x.situacao <> 'erro' and (p_desde is null or x.criado_em > p_desde) order by x.criado_em desc, x.id desc limit 200) m), '[]'::jsonb));
end $$;
do $$ declare f text; begin
  foreach f in array array['atd_web_abrir(text)', 'atd_web_iniciar(text,text,text,text,boolean)', 'atd_web_enviar(text,text)', 'atd_web_ler(text,timestamptz)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- função de borda (chave de serviço): a sessão do visitante → a conversa que a IA deve responder
create or replace function public.atd_web_conversa(p_sessao text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('conversa', c.id) || public._atd_vez_da_ia(c.id)
    from atd_conversas c where coalesce(p_sessao, '') ~ '^[0-9a-f]{64}$' and c.web_sessao = public._atd_hash(p_sessao) and c.canal = 'web' and c.situacao <> 'encerrada';
$$;
revoke all on function public.atd_web_conversa(text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.atd_web_conversa(text) to service_role; end if; end $$;

-- prazo de guarda do chat pelo link (opcional): apaga os atendimentos encerrados há mais tempo que o parâmetro
create or replace function public._atd_web_limpar() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from atd_conversas c using atd_config g
   where g.empresa_id = c.empresa_id and g.web_guardar_dias is not null and c.canal = 'web' and c.situacao = 'encerrada'
     and coalesce(c.encerrada_em, c.ultima_em) < now() - make_interval(days => g.web_guardar_dias);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public._atd_web_limpar() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('atendimento-web-limpar') where exists (select 1 from cron.job where jobname = 'atendimento-web-limpar');
    perform cron.schedule('atendimento-web-limpar', '47 6 * * *', 'select public._atd_web_limpar()');   -- 03:47 em Recife, todos os dias
  end if;
end $$;

-- ------------------------------------------------------------ suporte da plataforma
create or replace function public._sup_empresa() returns uuid language sql stable security definer set search_path = public as $$
  select e.id from plataforma_parametros p join empresas e on e.id::text = (p.valor #>> '{}') where p.chave = 'suporte_empresa' $$;
revoke all on function public._sup_empresa() from public, anon, authenticated;

-- administrador da plataforma (e administrador da empresa) define qual empresa recebe o suporte
create or replace function public.sup_definir(p_empresa uuid, p_ligar boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from plataforma_admins where user_id = auth.uid()) or not coalesce(public.is_admin(p_empresa) and public._mfa_ok(p_empresa), false) then
    raise exception 'Só um administrador da plataforma, que também administra esta empresa, define onde chega o suporte.';
  end if;
  if coalesce(p_ligar, false) then
    if not exists (select 1 from atd_config where empresa_id = p_empresa) then raise exception 'Salve os parâmetros do atendimento desta empresa antes.'; end if;
    insert into plataforma_parametros(chave, valor) values ('suporte_empresa', to_jsonb(p_empresa::text))
      on conflict (chave) do update set valor = excluded.valor, atualizado_em = now();
  else
    delete from plataforma_parametros where chave = 'suporte_empresa' and (valor #>> '{}') = p_empresa::text;
  end if;
end $$;

-- o que a tela "Falar com o suporte" precisa saber (qualquer usuário logado)
create or replace function public.sup_situacao(p_empresa uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s uuid := public._sup_empresa(); cfg atd_config; adm boolean := exists (select 1 from plataforma_admins where user_id = auth.uid());
begin
  if auth.uid() is null then raise exception 'Não autenticado.'; end if;
  select * into cfg from atd_config where empresa_id = s and ativo;
  return jsonb_build_object('disponivel', cfg.empresa_id is not null, 'no_horario', case when cfg.empresa_id is not null then public._atd_no_horario(cfg) end,
    'assistente', case when cfg.ia_ativa then cfg.nome_assistente end,
    'horario', case when cfg.empresa_id is not null then jsonb_build_object('dias', to_jsonb(cfg.dias), 'inicio', to_char(cfg.hora_inicio, 'HH24:MI'), 'fim', to_char(cfg.hora_fim, 'HH24:MI')) end,
    'prazo_min', cfg.prazo_resposta_min,
    'admin_plataforma', adm, 'recebe_aqui', case when adm and p_empresa is not null then s is not distinct from p_empresa end);
end $$;

-- o usuário escreve ao suporte: abre o atendimento (um aberto por usuário) ou continua o que está aberto
create or replace function public.sup_enviar(p_empresa uuid, p_texto text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s uuid := public._sup_empresa(); cfg atd_config; c atd_conversas; t text := btrim(coalesce(p_texto, '')); v_papel text := public.papel_em(p_empresa); v_nome text; nova boolean := false;
begin
  if auth.uid() is null or v_papel is null then raise exception 'Sem acesso a esta empresa.'; end if;
  select * into cfg from atd_config where empresa_id = s and ativo;
  if cfg.empresa_id is null then raise exception 'O suporte pela plataforma não está disponível no momento.'; end if;
  if length(t) < 1 or length(t) > 2000 then raise exception 'Escreva a sua mensagem (até 2.000 caracteres).'; end if;
  select * into c from atd_conversas where empresa_id = s and canal = 'suporte' and origem_user = auth.uid() and situacao <> 'encerrada' for update;
  if c.id is not null and (select count(*) from atd_mensagens where conversa_id = c.id and autor = 'contato' and criado_em >= now() - interval '1 minute') >= cfg.web_limite_msgs_min then
    raise exception 'Muitas mensagens em pouco tempo. Aguarde um instante.';
  end if;
  if c.id is null then
    select coalesce(nullif(btrim(m.nome), ''), split_part(coalesce(u.email, ''), '@', 1), 'Usuário') into v_nome
      from membros m left join auth.users u on u.id = m.user_id where m.empresa_id = p_empresa and m.user_id = auth.uid() limit 1;
    insert into atd_conversas(empresa_id, numero, canal, nome_perfil, origem_user, origem_empresa, origem_rotulo, web_contato, situacao, aguardando_desde, ultima_cliente_em)
    values (s, 'suporte', 'suporte', left(v_nome, 80), auth.uid(), p_empresa,
            left(format('%s · %s · %s', v_nome, v_papel, (select nome from empresas where id = p_empresa)), 200), (select left(email, 120) from auth.users where id = auth.uid()),
            case when cfg.ia_ativa then 'ia' else 'aguardando' end, case when cfg.ia_ativa then null else now() end, now()) returning * into c;
    nova := true;
  end if;
  insert into atd_mensagens(empresa_id, conversa_id, direcao, autor, user_id, texto, situacao) values (s, c.id, 'entrada', 'contato', auth.uid(), t, 'recebida');
  update atd_conversas set ultima_em = now(), ultima_cliente_em = now(), nao_lidas = nao_lidas + 1 where id = c.id;
  if nova and not cfg.ia_ativa then
    perform public._notificar_u(s, public._usuarios_papel(s, cfg.papeis_atender), 'atendimento', format('Suporte: nova conversa de %s', c.origem_rotulo), left(t, 300), '#/comercial/atendimento?c=' || c.id, c.id, true);
  end if;
  return jsonb_build_object('conversa', c.id, 'protocolo', c.protocolo, 'nova', nova) || public._atd_vez_da_ia(c.id);
end $$;

-- o usuário lê o próprio atendimento (o aberto ou, sem aberto, o último)
create or replace function public.sup_ler(p_desde timestamptz default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c atd_conversas;
begin
  if auth.uid() is null then raise exception 'Não autenticado.'; end if;
  select * into c from atd_conversas where canal = 'suporte' and origem_user = auth.uid() and empresa_id = public._sup_empresa() order by (situacao <> 'encerrada') desc, criado_em desc limit 1;
  if c.id is null then return jsonb_build_object('conversa', null, 'mensagens', '[]'::jsonb); end if;
  return jsonb_build_object('conversa', c.id, 'protocolo', c.protocolo, 'situacao', c.situacao, 'encerrada', c.situacao = 'encerrada', 'aberta_em', c.criado_em,
    'mensagens', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'autor', case m.autor when 'humano' then 'equipe' else m.autor end, 'texto', m.texto, 'em', m.criado_em) order by m.criado_em, m.id)
      from (select * from atd_mensagens x where x.conversa_id = c.id and x.direcao <> 'interna' and x.situacao <> 'erro' and (p_desde is null or x.criado_em > p_desde) order by x.criado_em desc, x.id desc limit 200) m), '[]'::jsonb));
end $$;

-- função de borda: o usuário logado é o dono deste atendimento de suporte?
create or replace function public.sup_pode(p_conversa uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from atd_conversas c where c.id = p_conversa and c.canal = 'suporte' and c.origem_user = auth.uid() and c.situacao <> 'encerrada') $$;

do $$ declare f text; begin
  foreach f in array array['sup_definir(uuid,boolean)', 'sup_situacao(uuid)', 'sup_enviar(uuid,text)', 'sup_ler(timestamptz)', 'sup_pode(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
