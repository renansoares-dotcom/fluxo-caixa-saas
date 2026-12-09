-- Atendimento, melhorias 1 (SQL 212) — 09/12/2026.
-- Renan mandou a tela do suporte do fornecedor do ERP como referência ("achei bem bacana. O que podemos melhorar na nossa") e aprovou a etapa 1:
--   1) número de protocolo em cada conversa (sequencial por empresa; o número inicial é parâmetro);
--   2) histórico do contato: os atendimentos anteriores do mesmo número ou do mesmo cadastro, ao lado da conversa;
--   3) motivo do encerramento (resolvido, sem retorno do contato, inatividade, engano, outro), para medir o que foi resolvido e o que foi abandonado.
-- Aditivo e reexecutável. Nada muda no que a IA pode consultar nem no envio pelo WhatsApp.

alter table public.atd_config add column if not exists protocolo_inicial int not null default 1 check (protocolo_inicial between 1 and 900000000);
alter table public.atd_conversas add column if not exists protocolo bigint;
alter table public.atd_conversas add column if not exists motivo_encerramento text;
alter table public.atd_conversas add column if not exists encerramento_obs text;
alter table public.atd_conversas add column if not exists encerrada_por uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'atd_conv_motivo') then
    alter table public.atd_conversas add constraint atd_conv_motivo check (motivo_encerramento is null or motivo_encerramento in ('resolvido', 'sem_retorno', 'inatividade', 'engano', 'outro'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'atd_conv_obs') then
    alter table public.atd_conversas add constraint atd_conv_obs check (encerramento_obs is null or length(encerramento_obs) <= 300);
  end if;
end $$;

-- conversas que já existem: protocolo pela ordem de abertura; motivo só onde o registro permite saber
with n as (select id, row_number() over (partition by empresa_id order by criado_em, id)
                  + coalesce((select max(x.protocolo) from atd_conversas x where x.empresa_id = c.empresa_id), 0) as p
           from atd_conversas c where not simulada and protocolo is null)
update public.atd_conversas c set protocolo = n.p from n where n.id = c.id;
update public.atd_conversas c set motivo_encerramento = 'inatividade'
 where situacao = 'encerrada' and motivo_encerramento is null
   and exists (select 1 from atd_mensagens m where m.conversa_id = c.id and m.autor = 'sistema' and m.texto = 'Encerrada por falta de movimento.');
create unique index if not exists atd_conv_protocolo on public.atd_conversas(empresa_id, protocolo) where protocolo is not null;
create index if not exists atd_conv_fav on public.atd_conversas(empresa_id, favorecido_id) where favorecido_id is not null;
create index if not exists atd_conv_numero on public.atd_conversas(empresa_id, numero);

-- protocolo: o próximo da empresa, nunca abaixo do número inicial dos parâmetros. A simulação não gasta número.
create or replace function public._atd_protocolo() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.simulada or new.protocolo is not null then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended('atd_protocolo:' || new.empresa_id::text, 0));
  select greatest(coalesce(max(c.protocolo), 0) + 1, coalesce((select g.protocolo_inicial from atd_config g where g.empresa_id = new.empresa_id), 1))
    into new.protocolo from atd_conversas c where c.empresa_id = new.empresa_id;
  return new;
end $$;
revoke all on function public._atd_protocolo() from public, anon, authenticated;
drop trigger if exists atd_protocolo on public.atd_conversas;
create trigger atd_protocolo before insert on public.atd_conversas for each row execute function public._atd_protocolo();

-- ajuste de duas funções do SQL 201, sem reescrever o corpo: o encerramento por falta de movimento grava o motivo
-- e os parâmetros aceitam o número inicial do protocolo
do $$ declare d text; n text;
begin
  d := pg_get_functiondef('public.atd_receber(text,text,text,text,text,text)'::regprocedure);
  if position('motivo_encerramento = ''inatividade''' in d) = 0 then
    n := replace(d, 'update atd_conversas set situacao = ''encerrada'', encerrada_em = now() where id = c.id;',
                    'update atd_conversas set situacao = ''encerrada'', encerrada_em = now(), motivo_encerramento = ''inatividade'' where id = c.id;');
    if n = d then raise exception 'atd_receber: trecho do encerramento por inatividade não encontrado'; end if;
    execute n;
  end if;
  d := pg_get_functiondef('public.atd_config_salvar(uuid,jsonb)'::regprocedure);
  if position('protocolo_inicial' in d) = 0 then
    n := replace(d, 'atualizado_em = now(), atualizado_por = auth.uid()',
                    'protocolo_inicial = coalesce(nullif(p ->> ''protocolo_inicial'', '''')::int, protocolo_inicial), atualizado_em = now(), atualizado_por = auth.uid()');
    if n = d then raise exception 'atd_config_salvar: trecho dos parâmetros não encontrado'; end if;
    execute n;
  end if;
end $$;

-- encerrar com motivo (o padrão "resolvido" mantém a chamada antiga, só com a conversa, funcionando)
drop function if exists public.atd_encerrar(uuid);
create or replace function public.atd_encerrar(p_conversa uuid, p_motivo text default 'resolvido', p_obs text default null) returns void
language plpgsql security definer set search_path = public as $$
declare c atd_conversas := public._atd_conv(p_conversa); m text := coalesce(nullif(btrim(p_motivo), ''), 'resolvido'); o text := left(nullif(btrim(coalesce(p_obs, '')), ''), 300);
  rot text;
begin
  if c.situacao = 'encerrada' then return; end if;
  if m not in ('resolvido', 'sem_retorno', 'engano', 'outro') then raise exception 'Motivo de encerramento inválido.'; end if;
  if m = 'outro' and o is null then raise exception 'Descreva o motivo do encerramento.'; end if;
  rot := case m when 'resolvido' then 'resolvido' when 'sem_retorno' then 'contato não respondeu' when 'engano' then 'engano ou fora do assunto' else 'outro motivo' end;
  update atd_conversas set situacao = 'encerrada', encerrada_em = now(), nao_lidas = 0, motivo_encerramento = m, encerramento_obs = o, encerrada_por = auth.uid() where id = c.id;
  perform public._atd_sistema(c.id, 'Conversa encerrada: ' || rot || coalesce('. ' || o, '') || '.');
end $$;
revoke all on function public.atd_encerrar(uuid, text, text) from public, anon;
grant execute on function public.atd_encerrar(uuid, text, text) to authenticated;

-- histórico do contato: os outros atendimentos do mesmo número ou do mesmo cadastro (até 30, do mais novo para o mais antigo)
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
                  and (x.numero = c.numero or public._atd_fone(x.numero) = public._atd_fone(c.numero) or (c.favorecido_id is not null and x.favorecido_id = c.favorecido_id)))
    select jsonb_build_object('total', (select count(*) from h), 'resolvidos', (select count(*) from h where motivo_encerramento = 'resolvido'),
      'primeiro_em', (select min(criado_em) from h),
      'itens', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'protocolo', t.protocolo, 'criado_em', t.criado_em, 'encerrada_em', t.encerrada_em, 'situacao', t.situacao,
          'motivo', t.motivo_encerramento, 'obs', t.encerramento_obs, 'resumo', t.resumo, 'numero', t.numero,
          'setor', (select s.nome from atd_setores s where s.id = t.setor_id),
          'atendente', (select coalesce(nullif(btrim(m.nome), ''), split_part(u.email, '@', 1)) from membros m left join auth.users u on u.id = m.user_id where m.empresa_id = t.empresa_id and m.user_id = t.atendente limit 1),
          'mensagens', (select count(*) from atd_mensagens g where g.conversa_id = t.id and g.direcao <> 'interna')) order by t.criado_em desc)
        from (select * from h order by criado_em desc limit 30) t), '[]'::jsonb)));
end $$;
revoke all on function public.atd_historico(uuid) from public, anon;
grant execute on function public.atd_historico(uuid) to authenticated;

-- uso do período: passa a contar os encerramentos por motivo
create or replace function public.atd_uso(p_empresa uuid, p_de date, p_ate date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public._atd_pode(p_empresa), false) then raise exception 'Sem acesso ao atendimento.'; end if;
  return (select jsonb_build_object(
    'conversas', count(*), 'resolvidas_ia', count(*) filter (where c.situacao = 'encerrada' and c.aguardando_desde is null and c.atendente is null),
    'passadas', count(*) filter (where c.aguardando_desde is not null or c.atendente is not null), 'aguardando', count(*) filter (where c.situacao = 'aguardando'),
    'identificadas', count(*) filter (where c.identificado),
    'encerradas', count(*) filter (where c.situacao = 'encerrada'),
    'motivos', jsonb_build_object('resolvido', count(*) filter (where c.motivo_encerramento = 'resolvido'), 'sem_retorno', count(*) filter (where c.motivo_encerramento = 'sem_retorno'),
      'inatividade', count(*) filter (where c.motivo_encerramento = 'inatividade'), 'engano', count(*) filter (where c.motivo_encerramento = 'engano'),
      'outro', count(*) filter (where c.motivo_encerramento = 'outro'), 'sem_motivo', count(*) filter (where c.situacao = 'encerrada' and c.motivo_encerramento is null)),
    'respostas_ia', (select count(*) from atd_mensagens m where m.empresa_id = p_empresa and m.autor = 'ia' and m.criado_em::date between p_de and p_ate),
    'tokens_entrada', (select coalesce(sum(tokens_entrada), 0) from atd_mensagens m where m.empresa_id = p_empresa and m.criado_em::date between p_de and p_ate),
    'tokens_saida', (select coalesce(sum(tokens_saida), 0) from atd_mensagens m where m.empresa_id = p_empresa and m.criado_em::date between p_de and p_ate))
  from atd_conversas c where c.empresa_id = p_empresa and not c.simulada and c.criado_em::date between p_de and p_ate);
end $$;
revoke all on function public.atd_uso(uuid, date, date) from public, anon;
grant execute on function public.atd_uso(uuid, date, date) to authenticated;
