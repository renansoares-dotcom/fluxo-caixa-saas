-- Patrimônio físico: editar e excluir bem, só para quem o parâmetro autoriza (SQL 206) — 02/12/2026.
-- Pedido do Renan: "preciso que tenha a opção de editar ou excluir autorizado apenas para o adm (precisa ter parâmetro)".
--   1) af_parametros.fisico_editar_papeis: perfis que editam e excluem no Patrimônio físico. Padrão: só administrador.
--      Só o administrador muda este parâmetro;
--   2) af_fisico_editar: corrige os dados físicos (descrição, marca, modelo, série, local, responsável, observação);
--   3) af_fisico_excluir: apaga o bem de CONTROLE FÍSICO, com motivo. O bem do imobilizado não é excluído por aqui
--      (tem valor, depreciação e contabilidade): sai pela baixa.
-- Aditivo. af_fisico_lista é regravada só para informar quem edita.
-- Traz também uma CORREÇÃO de segurança do SQL 205 em af_destino_aprovar (ver o fim do arquivo).

alter table public.af_parametros add column if not exists fisico_editar_papeis text[] not null default '{admin}';
do $$ begin
  alter table public.af_parametros add constraint af_parametros_fisico_papeis_chk check (fisico_editar_papeis <@ array['admin', 'diretor', 'financeiro', 'compras', 'producao'] and 'admin' = any(fisico_editar_papeis));
exception when duplicate_object then null; end $$;

create or replace function public._af_edita(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public._mfa_ok(p_empresa) and public.papel_em(p_empresa) = any(coalesce((select fisico_editar_papeis from af_parametros where empresa_id = p_empresa), array['admin'])), false) $$;   -- quem não é da empresa não tem perfil: falso, nunca nulo
revoke all on function public._af_edita(uuid) from public, anon;
grant execute on function public._af_edita(uuid) to authenticated;

-- quem pode editar e excluir é decisão do administrador: financeiro grava os outros parâmetros, mas não este
create or replace function public._af_param_papeis() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;   -- migração e manutenção
  if (tg_op = 'INSERT' and new.fisico_editar_papeis is distinct from array['admin'])
     or (tg_op = 'UPDATE' and new.fisico_editar_papeis is distinct from old.fisico_editar_papeis) then
    if public.papel_em(new.empresa_id) is distinct from 'admin' then raise exception 'Só o administrador define quem edita e exclui bens no Patrimônio físico.'; end if;
  end if;
  return new;
end $$;
revoke all on function public._af_param_papeis() from public, anon, authenticated;
drop trigger if exists af_parametros_papeis on public.af_parametros;
create trigger af_parametros_papeis before insert or update on public.af_parametros for each row execute function public._af_param_papeis();

create or replace function public.af_fisico_editar(p_bem uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare b af_bens; d text := btrim(coalesce(p ->> 'descricao', ''));
begin
  select * into b from af_bens where id = p_bem for update;
  if b.id is null or not public._af_edita(b.empresa_id) then raise exception 'Bem não encontrado ou sem permissão para editar.'; end if;
  if b.situacao = 'baixado' then raise exception 'O bem % já está baixado e não é mais editado.', b.plaqueta; end if;
  if length(d) < 3 then raise exception 'Descreva o bem (ao menos 3 letras).'; end if;
  update af_bens set descricao = left(d, 200), marca = nullif(btrim(p ->> 'marca'), ''), modelo = nullif(btrim(p ->> 'modelo'), ''), serie = nullif(btrim(p ->> 'serie'), ''),
         local = nullif(btrim(p ->> 'local'), ''), responsavel = nullif(btrim(p ->> 'responsavel'), ''), observacao = nullif(left(btrim(p ->> 'observacao'), 500), '')
   where id = b.id;
end $$;

-- exclui o bem de controle físico. Devolve os caminhos das fotos para a tela apagar os arquivos.
create or replace function public.af_fisico_excluir(p_bem uuid, p_motivo text) returns text[]
language plpgsql security definer set search_path = public as $$
declare b af_bens; cam text[]; m text := btrim(coalesce(p_motivo, ''));
begin
  select * into b from af_bens where id = p_bem for update;
  if b.id is null or not public._af_edita(b.empresa_id) then raise exception 'Bem não encontrado ou sem permissão para excluir.'; end if;
  if not b.controle_fisico then raise exception 'O bem % está no imobilizado (tem valor e depreciação): não é excluído por aqui. Use a baixa.', b.plaqueta; end if;
  if length(m) < 5 then raise exception 'Informe o motivo da exclusão.'; end if;
  if exists (select 1 from af_bens where pai_id = b.id) then raise exception 'O bem % é o principal de outros bens. Desvincule-os antes.', b.plaqueta; end if;
  select coalesce(array_agg(caminho), '{}') into cam from af_anexos where bem_id = b.id;
  -- o motivo fica na trilha de auditoria (a alteração e a exclusão são registradas pelo gatilho zz_auditoria)
  update af_bens set observacao = left('[Excluído por ' || coalesce(auth.jwt() ->> 'email', '?') || ': ' || m || '] ' || coalesce(observacao, ''), 2000) where id = b.id;
  delete from af_bens where id = b.id;
  return cam;
end $$;

create or replace function public.af_fisico_lista(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.is_membro(p_empresa) or public._af_opera(p_empresa)) then raise exception 'Sem acesso ao patrimônio.'; end if;
  return jsonb_build_object(
    'parametros', (select jsonb_build_object('aprovar_destino', aprovar_destino, 'dias_alerta_descarte', dias_alerta_descarte, 'etiqueta_faixa', etiqueta_faixa, 'fisico_editar_papeis', fisico_editar_papeis) from af_parametros where empresa_id = p_empresa),
    'opera', public._af_opera(p_empresa), 'edita', public._af_edita(p_empresa), 'aprova', public.papel_em(p_empresa) in ('admin', 'diretor'), 'baixa', public.pode_editar(p_empresa),
    'bens', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'numero', b.numero, 'plaqueta', b.plaqueta, 'descricao', b.descricao, 'classe', k.nome, 'marca', b.marca, 'modelo', b.modelo, 'serie', b.serie,
        'local', b.local, 'responsavel', b.responsavel, 'centro_custo_id', b.centro_custo_id, 'situacao', b.situacao, 'controle_fisico', b.controle_fisico, 'estado', b.estado, 'fora_uso_desde', b.fora_uso_desde,
        'destino', b.destino, 'destino_obs', b.destino_obs, 'destino_aprovado_por', b.destino_aprovado_por, 'destino_aprovado_em', b.destino_aprovado_em, 'observacao', b.observacao,
        'data_aquisicao', b.data_aquisicao, 'baixa_data', b.baixa_data, 'baixa_tipo', b.baixa_tipo, 'criado_em', b.criado_em,
        'fotos', (select count(*) from af_anexos a where a.bem_id = b.id and a.tipo = 'foto')) order by b.numero), '[]'::jsonb)
      from af_bens b join af_classes k on k.id = b.classe_id where b.empresa_id = p_empresa));
end $$;


-- CORREÇÃO do SQL 205: quem não é da empresa não tem perfil (nulo) e a comparação nula deixava passar a aprovação do destino.
-- Agora o perfil nulo é tratado como sem permissão.
create or replace function public.af_destino_aprovar(p_bem uuid, p_aprovar boolean, p_obs text default null) returns void
language plpgsql security definer set search_path = public as $$
declare b af_bens; quem text;
begin
  select * into b from af_bens where id = p_bem for update;
  if b.id is null or coalesce(public.papel_em(b.empresa_id), '') not in ('admin', 'diretor') or not coalesce(public._mfa_ok(b.empresa_id), false) then raise exception 'Só administrador ou diretor aprova o destino de um bem.'; end if;
  if b.situacao = 'baixado' then raise exception 'O bem % já está baixado.', b.plaqueta; end if;
  if b.destino is null or b.destino not in ('vender', 'doar', 'descartar') then raise exception 'Só há o que aprovar quando o destino é vender, doar ou descartar.'; end if;
  if not p_aprovar and coalesce(length(btrim(p_obs)), 0) < 5 then raise exception 'Informe o motivo da devolução.'; end if;
  quem := coalesce(auth.jwt() ->> 'email', auth.uid()::text);
  if p_aprovar then
    update af_bens set destino_aprovado_por = quem, destino_aprovado_em = now() where id = b.id;
    insert into af_movimentos(empresa_id, bem_id, tipo, para, observacao) values (b.empresa_id, b.id, 'destino', jsonb_build_object('destino', b.destino, 'aprovado', true), nullif(btrim(p_obs), ''));
  else
    update af_bens set destino = 'a_definir', destino_aprovado_por = null, destino_aprovado_em = null where id = b.id;
    insert into af_movimentos(empresa_id, bem_id, tipo, de, para, observacao) values (b.empresa_id, b.id, 'destino', jsonb_build_object('destino', b.destino), jsonb_build_object('destino', 'a_definir', 'devolvido', true), btrim(p_obs));
  end if;
end $$;

revoke all on function public.af_fisico_editar(uuid, jsonb), public.af_fisico_excluir(uuid, text) from public, anon;
grant execute on function public.af_fisico_editar(uuid, jsonb), public.af_fisico_excluir(uuid, text) to authenticated;
