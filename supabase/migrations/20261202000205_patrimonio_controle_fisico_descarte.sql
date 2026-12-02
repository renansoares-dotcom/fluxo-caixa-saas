-- Patrimônio: controle físico, estado do bem e fila de descarte (SQL 205) — 02/12/2026.
-- Pedido do Renan: no inventário do almoxarifado, "registrar com uma etiqueta os equipamentos, máquinas e afins,
-- principalmente equipamento quebrado ou sucateado até acharmos alguma forma de descartes". Decisão dele: usar o mesmo
-- cadastro do Ativo Imobilizado (uma plaqueta só, um inventário só), com o item sem valor fora da depreciação.
--   1) af_bens.controle_fisico: bem só de controle físico (achado sem nota e sem valor). Fica fora de af_calcular
--      (depreciação, lançamentos e pendências) e tem valor zero;
--   2) af_bens.estado (bom, regular, ruim, quebrado, sucata). Quebrado e sucata formam a FILA DE DESCARTE, com a data
--      em que saiu de uso e o destino (a definir, consertar, vender, doar, descartar);
--   3) o destino de saída (vender, doar, descartar) é aprovado por administrador ou diretor; só então o bem é baixado
--      (parâmetro aprovar_destino). O conserto não pede aprovação;
--   4) cadastro rápido de achado (af_achado_cadastrar), também para quem opera o estoque, com a foto.
-- Aditivo. af_calcular e af_baixar são regravadas com uma condição a mais cada; o resto é igual ao SQL 084.

alter table public.af_bens add column if not exists controle_fisico boolean not null default false;
alter table public.af_bens add column if not exists estado text;
alter table public.af_bens add column if not exists fora_uso_desde date;
alter table public.af_bens add column if not exists destino text;
alter table public.af_bens add column if not exists destino_obs text;
alter table public.af_bens add column if not exists destino_aprovado_por text;
alter table public.af_bens add column if not exists destino_aprovado_em timestamptz;
do $$ begin
  alter table public.af_bens add constraint af_bens_estado_chk check (
    (estado is null or estado in ('bom', 'regular', 'ruim', 'quebrado', 'sucata'))
    and (destino is null or destino in ('a_definir', 'consertar', 'vender', 'doar', 'descartar'))
    and (not controle_fisico or valor_aquisicao = 0)
    and (destino_obs is null or length(destino_obs) <= 500));
exception when duplicate_object then null; end $$;
create index if not exists af_bens_fila on public.af_bens(empresa_id, estado) where estado in ('quebrado', 'sucata');

alter table public.af_parametros add column if not exists aprovar_destino boolean not null default true;
alter table public.af_parametros add column if not exists dias_alerta_descarte int not null default 30 check (dias_alerta_descarte between 1 and 3650);
alter table public.af_parametros add column if not exists etiqueta_faixa boolean not null default true;

alter table public.af_movimentos drop constraint if exists af_movimentos_tipo_check;
alter table public.af_movimentos add constraint af_movimentos_tipo_check check (tipo in ('aquisicao', 'transferencia', 'revisao', 'situacao', 'baixa', 'reativacao', 'inventario', 'estado', 'destino'));

-- quem etiqueta e muda o estado: quem edita o financeiro ou quem opera o estoque (almoxarifado)
create or replace function public._af_opera(p_empresa uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.pode_editar(p_empresa) or public.pode_estoque(p_empresa) $$;
revoke all on function public._af_opera(uuid) from public, anon;
grant execute on function public._af_opera(uuid) to authenticated;

-- a foto do achado também é enviada por quem opera o estoque
drop policy if exists patrimonio_arq_ins on storage.objects;
create policy patrimonio_arq_ins on storage.objects for insert to authenticated with check (bucket_id = 'patrimonio' and public._af_opera(public._uuid_ou_nulo((storage.foldername(name))[1])));
drop policy if exists af_anexos_ins on public.af_anexos;
create policy af_anexos_ins on public.af_anexos for insert to authenticated with check (public._af_opera(empresa_id));

-- quem opera o estoque não lê af_bens (a tabela tem os valores): enxerga as fotos e a lista física, sem valor
drop policy if exists patrimonio_arq_sel on storage.objects;
create policy patrimonio_arq_sel on storage.objects for select to authenticated using (bucket_id = 'patrimonio'
  and (public.is_membro(public._uuid_ou_nulo((storage.foldername(name))[1])) or public._af_opera(public._uuid_ou_nulo((storage.foldername(name))[1]))));
drop policy if exists af_anexos_sel on public.af_anexos;
create policy af_anexos_sel on public.af_anexos for select to authenticated using (public.is_membro(empresa_id) or public._af_opera(empresa_id));

-- lista física dos bens (sem custo, depreciação nem nota): plaqueta, descrição, onde está, estado e destino
create or replace function public.af_fisico_lista(p_empresa uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.is_membro(p_empresa) or public._af_opera(p_empresa)) then raise exception 'Sem acesso ao patrimônio.'; end if;
  return jsonb_build_object(
    'parametros', (select jsonb_build_object('aprovar_destino', aprovar_destino, 'dias_alerta_descarte', dias_alerta_descarte, 'etiqueta_faixa', etiqueta_faixa) from af_parametros where empresa_id = p_empresa),
    'opera', public._af_opera(p_empresa), 'aprova', public.papel_em(p_empresa) in ('admin', 'diretor'), 'baixa', public.pode_editar(p_empresa),
    'bens', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'numero', b.numero, 'plaqueta', b.plaqueta, 'descricao', b.descricao, 'classe', k.nome, 'marca', b.marca, 'modelo', b.modelo, 'serie', b.serie,
        'local', b.local, 'responsavel', b.responsavel, 'centro_custo_id', b.centro_custo_id, 'situacao', b.situacao, 'controle_fisico', b.controle_fisico, 'estado', b.estado, 'fora_uso_desde', b.fora_uso_desde,
        'destino', b.destino, 'destino_obs', b.destino_obs, 'destino_aprovado_por', b.destino_aprovado_por, 'destino_aprovado_em', b.destino_aprovado_em, 'observacao', b.observacao,
        'data_aquisicao', b.data_aquisicao, 'baixa_data', b.baixa_data, 'baixa_tipo', b.baixa_tipo, 'criado_em', b.criado_em,
        'fotos', (select count(*) from af_anexos a where a.bem_id = b.id and a.tipo = 'foto')) order by b.numero), '[]'::jsonb)
      from af_bens b join af_classes k on k.id = b.classe_id where b.empresa_id = p_empresa));
end $$;
revoke all on function public.af_fisico_lista(uuid) from public, anon;
grant execute on function public.af_fisico_lista(uuid) to authenticated;

-- o bem de controle físico não entra na depreciação nem na contabilidade
create or replace function public.af_calcular(p_empresa uuid, p_competencia date, p_gravar boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  c date := date_trunc('month', p_competencia)::date;
  fim date := (date_trunc('month', p_competencia) + interval '1 month - 1 day')::date;
  dias numeric := extract(day from (date_trunc('month', p_competencia) + interval '1 month - 1 day'));
  pr af_parametros; v_calc uuid; v_lanc uuid; v_ant date; v_pend jsonb; r record; v_res jsonb;
begin
  if not public.pode_editar(p_empresa) then raise exception 'Sem permissão.'; end if;
  select * into pr from af_parametros where empresa_id = p_empresa;
  if pr.empresa_id is null then insert into af_parametros(empresa_id) values (p_empresa) returning * into pr; end if;
  if exists (select 1 from af_calculos where empresa_id = p_empresa and competencia = c and situacao = 'fechado') then
    raise exception 'O mês % está fechado. Reabra para calcular de novo.', to_char(c, 'MM/YYYY'); end if;
  -- meses em sequência: depois do primeiro cálculo, o mês anterior tem de estar calculado
  select max(competencia) into v_ant from af_calculos where empresa_id = p_empresa and competencia < c;
  if v_ant is not null and v_ant <> (c - interval '1 month')::date then
    raise exception 'Calcule antes %: os meses vão em sequência.', to_char(v_ant + interval '1 month', 'MM/YYYY'); end if;
  if exists (select 1 from af_calculos where empresa_id = p_empresa and competencia > c and situacao = 'fechado') then
    raise exception 'Há mês posterior fechado. Reabra-o antes de recalcular %.', to_char(c, 'MM/YYYY'); end if;

  if to_regclass('pg_temp._af') is not null then drop table pg_temp._af; end if;
  create temp table _af on commit drop as
  with b as (
    select b.*, k.deprecia, k.conta_ativo_id, k.conta_deprec_id, k.conta_despesa_id, k.codigo as classe_cod, k.nome as classe_nome,
           coalesce(b.data_inicio_uso, b.data_aquisicao) as inicio,
           date_trunc('month', coalesce(b.data_inicio_uso, b.data_aquisicao))::date as mes_ini,
           coalesce((select sum(d.valor) from af_depreciacoes d where d.bem_id = b.id and d.competencia < c), 0) + b.deprec_inicial as acum_ant,
           coalesce((select sum(d.valor_fiscal) from af_depreciacoes d where d.bem_id = b.id and d.competencia < c), 0) + b.deprec_inicial as acumf_ant,
           coalesce((select sum(d.meses) from af_depreciacoes d where d.bem_id = b.id and d.competencia < c), 0) + b.meses_iniciais as usados
      from af_bens b join af_classes k on k.id = b.classe_id
     where b.empresa_id = p_empresa
       and not b.controle_fisico                       -- SQL 205: bem só de controle físico fica fora da depreciação e da contabilidade
       and (b.baixa_data is null or b.baixa_data >= c)
       and (b.data_corte is null or b.data_corte < c)
  ), f as (
    select b.*,
      case
        when not b.deprecia then 0::numeric
        when pr.regra_inicio = 'mes_seguinte' and c <= b.mes_ini then 0
        when c < b.mes_ini then 0
        when b.baixa_data between c and fim and pr.regra_inicio = 'mes_seguinte' then 0
        when pr.regra_inicio = 'pro_rata_dia' then
          round((extract(day from least(coalesce(b.baixa_data, fim), fim)) - (case when c = b.mes_ini then extract(day from b.inicio) else 1 end) + 1) / dias, 4)
        else 1
      end as fr
    from b
  )
  select f.*,
    greatest(0, least(f.valor_aquisicao - f.valor_residual - f.acum_ant,
      case when f.fr <= 0 then 0
           when f.vida_util_meses - f.usados <= f.fr then f.valor_aquisicao - f.valor_residual - f.acum_ant
           else round((f.valor_aquisicao - f.valor_residual - f.acum_ant) / (f.vida_util_meses - f.usados) * f.fr, 2) end)) as quota,
    greatest(0, least(f.valor_aquisicao - f.acumf_ant, case when f.fr <= 0 then 0 else round(f.valor_aquisicao * f.taxa_fiscal / 1200 * f.fr, 2) end)) as quota_fiscal
  from f;

  select coalesce(jsonb_agg(x order by x ->> 'motivo'), '[]'::jsonb) into v_pend from (
    select jsonb_build_object('motivo', 'Classe sem contas contábeis de depreciação', 'classe', classe_cod || ' ' || classe_nome, 'qtd', count(*), 'valor', sum(quota)) x
      from _af where quota > 0 and (conta_deprec_id is null or conta_despesa_id is null) group by classe_cod, classe_nome
    union all
    select jsonb_build_object('motivo', 'Baixa sem conta do bem, da depreciação acumulada ou do custo da baixa', 'classe', classe_cod || ' ' || classe_nome, 'qtd', count(*), 'valor', sum(valor_aquisicao))
      from _af where baixa_data between c and fim and (conta_ativo_id is null or conta_deprec_id is null or pr.conta_custo_baixa_id is null) group by classe_cod, classe_nome
  ) t;

  v_res := jsonb_build_object(
    'competencia', c, 'qtd', (select count(*) from _af where quota > 0), 'total', (select coalesce(sum(quota), 0) from _af),
    'total_fiscal', (select coalesce(sum(quota_fiscal), 0) from _af), 'baixas', (select count(*) from _af where baixa_data between c and fim),
    'pendencias', v_pend,
    'classes', (select coalesce(jsonb_agg(jsonb_build_object('classe', classe_cod || ' ' || classe_nome, 'qtd', qtd, 'valor', v, 'fiscal', vf) order by classe_cod), '[]'::jsonb)
                  from (select classe_cod, classe_nome, count(*) qtd, sum(quota) v, sum(quota_fiscal) vf from _af where quota > 0 or quota_fiscal > 0 group by classe_cod, classe_nome) s),
    'itens', (select coalesce(jsonb_agg(jsonb_build_object('bem_id', id, 'plaqueta', plaqueta, 'meses', fr, 'valor', quota, 'fiscal', quota_fiscal, 'acumulada', acum_ant + quota) order by numero), '[]'::jsonb)
                from _af where quota > 0 or quota_fiscal > 0));
  if not p_gravar then return v_res; end if;

  -- grava (refaz o mês)
  delete from contab_lancamentos where empresa_id = p_empresa and origem = 'depreciacao'
     and origem_id in (select id from af_calculos where empresa_id = p_empresa and competencia = c);
  delete from af_calculos where empresa_id = p_empresa and competencia = c;
  insert into af_calculos(empresa_id, competencia, qtd, total, total_fiscal, baixas, pendencias)
  values (p_empresa, c, (v_res ->> 'qtd')::int, (v_res ->> 'total')::numeric, (v_res ->> 'total_fiscal')::numeric, (v_res ->> 'baixas')::int, v_pend)
  returning id into v_calc;
  insert into af_depreciacoes(empresa_id, calculo_id, bem_id, competencia, meses, valor, acumulada, valor_fiscal, centro_custo_id)
  select p_empresa, v_calc, id, c, fr, quota, acum_ant + quota, quota_fiscal, centro_custo_id from _af where quota > 0 or quota_fiscal > 0;

  if pr.gerar_contabil then
    -- depreciação do mês: D despesa / C depreciação acumulada, por conta
    if exists (select 1 from _af where quota > 0 and conta_deprec_id is not null and conta_despesa_id is not null) then
      insert into contab_lancamentos(empresa_id, data, historico, origem, origem_id)
      values (p_empresa, fim, 'Depreciação do imobilizado ' || to_char(c, 'MM/YYYY'), 'depreciacao', v_calc) returning id into v_lanc;
      insert into contab_partidas(lancamento_id, conta_id, debito, credito)
      select v_lanc, conta_despesa_id, sum(quota), 0 from _af where quota > 0 and conta_deprec_id is not null and conta_despesa_id is not null group by conta_despesa_id
      union all
      select v_lanc, conta_deprec_id, 0, sum(quota) from _af where quota > 0 and conta_deprec_id is not null and conta_despesa_id is not null group by conta_deprec_id;
    end if;
    -- baixas do mês: C bem (custo) / D depreciação acumulada / D custo do bem baixado (valor contábil líquido)
    for r in select * from _af where baixa_data between c and fim and conta_ativo_id is not null and conta_deprec_id is not null and pr.conta_custo_baixa_id is not null loop
      insert into contab_lancamentos(empresa_id, data, historico, origem, origem_id)
      values (p_empresa, r.baixa_data, left('Baixa do bem ' || r.plaqueta || ' ' || r.descricao || ' (' || r.baixa_tipo || ')', 300), 'depreciacao', v_calc) returning id into v_lanc;
      insert into contab_partidas(lancamento_id, conta_id, debito, credito)
      select v_lanc, conta, d, cr from (values
        (r.conta_ativo_id, 0::numeric, r.valor_aquisicao),
        (r.conta_deprec_id, r.acum_ant + r.quota, 0::numeric),
        (pr.conta_custo_baixa_id, r.valor_aquisicao - r.acum_ant - r.quota, 0::numeric)) as x(conta, d, cr)
       where d + cr > 0;
    end loop;
  end if;
  return v_res || jsonb_build_object('calculo_id', v_calc, 'gravado', true);
end $$;


create or replace function public.af_baixar(p_bem uuid, p_data date, p_tipo text, p_valor numeric, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare b af_bens;
begin
  select * into b from af_bens where id = p_bem;
  if b.id is null or not public.pode_editar(b.empresa_id) then raise exception 'Sem permissão.'; end if;
  if b.situacao = 'baixado' then raise exception 'O bem já está baixado.'; end if;
  if p_data < coalesce(b.data_inicio_uso, b.data_aquisicao) then raise exception 'A baixa não pode ser antes da aquisição.'; end if;
  if coalesce(trim(p_motivo), '') = '' then raise exception 'Informe o motivo da baixa.'; end if;
  -- SQL 205: bem na fila de descarte só sai depois de o destino ser aprovado (quando o parâmetro exige)
  if b.estado in ('quebrado', 'sucata') and b.destino_aprovado_em is null
     and coalesce((select aprovar_destino from af_parametros where empresa_id = b.empresa_id), true) then
    raise exception 'O bem % está na fila de descarte: o destino precisa ser aprovado por administrador ou diretor antes da baixa.', b.plaqueta; end if;
  if exists (select 1 from af_calculos where empresa_id = b.empresa_id and competencia >= date_trunc('month', p_data)::date and situacao = 'fechado') then
    raise exception 'O mês da baixa (ou um posterior) já está fechado.'; end if;
  if exists (select 1 from af_depreciacoes where bem_id = b.id and competencia > date_trunc('month', p_data)::date) then
    raise exception 'Há depreciação calculada depois da data da baixa. Recalcule a partir do mês da baixa depois de baixar (ou escolha outra data).'; end if;
  perform set_config('af.baixa', 'on', true);
  update af_bens set situacao = 'baixado', baixa_data = p_data, baixa_tipo = p_tipo, baixa_valor = p_valor, baixa_motivo = p_motivo where id = b.id;
  perform set_config('af.baixa', 'off', true);
  insert into af_movimentos(empresa_id, bem_id, tipo, data, de, para, observacao)
  values (b.empresa_id, b.id, 'baixa', p_data, jsonb_build_object('situacao', b.situacao), jsonb_build_object('tipo', p_tipo, 'valor', p_valor), p_motivo);
end $$;

-- cadastro rápido do achado: descrição, local e estado. Sai com a plaqueta pronta para a etiqueta.
create or replace function public.af_achado_cadastrar(p_empresa uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_classe uuid; b af_bens; hoje date := (now() at time zone 'America/Recife')::date;
  d text := btrim(coalesce(p ->> 'descricao', '')); e text := coalesce(nullif(p ->> 'estado', ''), 'bom'); fora boolean;
  cc uuid := nullif(p ->> 'centro_custo_id', '')::uuid;
begin
  if not public._af_opera(p_empresa) then raise exception 'Sem permissão para cadastrar bens.'; end if;
  if length(d) < 3 then raise exception 'Descreva o bem (ao menos 3 letras).'; end if;
  if e not in ('bom', 'regular', 'ruim', 'quebrado', 'sucata') then raise exception 'Estado inválido.'; end if;
  if cc is not null and not exists (select 1 from centros_custo where id = cc and empresa_id = p_empresa) then raise exception 'Centro de custo de outra empresa.'; end if;
  fora := e in ('quebrado', 'sucata');
  select id into v_classe from af_classes where empresa_id = p_empresa and codigo = 'CF';
  if v_classe is null then
    insert into af_classes(empresa_id, codigo, nome, deprecia, taxa_fiscal, vida_util_meses)
    values (p_empresa, 'CF', 'Controle físico (sem valor contábil)', false, 0, 120) returning id into v_classe;
  end if;
  insert into af_bens(empresa_id, numero, plaqueta, descricao, classe_id, marca, modelo, serie, centro_custo_id, local, responsavel, data_aquisicao, valor_aquisicao, vida_util_meses, taxa_fiscal,
                      situacao, observacao, controle_fisico, estado, fora_uso_desde, destino)
  values (p_empresa, 0, '', left(d, 200), v_classe, nullif(btrim(p ->> 'marca'), ''), nullif(btrim(p ->> 'modelo'), ''), nullif(btrim(p ->> 'serie'), ''), cc,
          nullif(btrim(p ->> 'local'), ''), nullif(btrim(p ->> 'responsavel'), ''), hoje, 0, 120, 0,
          case when fora then 'ocioso' else 'em_uso' end, nullif(btrim(p ->> 'observacao'), ''), true, e, case when fora then hoje end, case when fora then 'a_definir' end)
  returning * into b;
  insert into af_movimentos(empresa_id, bem_id, tipo, para, observacao) values (p_empresa, b.id, 'estado', jsonb_build_object('estado', e, 'achado', true), 'Cadastro rápido (controle físico)');
  return jsonb_build_object('id', b.id, 'numero', b.numero, 'plaqueta', b.plaqueta);
end $$;

-- muda o estado do bem e, na fila de descarte, o destino proposto. Mudar o destino derruba a aprovação anterior.
create or replace function public.af_bem_estado(p_bem uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare b af_bens; hoje date := (now() at time zone 'America/Recife')::date;
  e text := nullif(p ->> 'estado', ''); dst text := nullif(p ->> 'destino', ''); obs text := nullif(btrim(p ->> 'obs'), ''); fora boolean;
begin
  select * into b from af_bens where id = p_bem for update;
  if b.id is null or not public._af_opera(b.empresa_id) then raise exception 'Bem não encontrado ou sem permissão.'; end if;
  if b.situacao = 'baixado' then raise exception 'O bem % já está baixado.', b.plaqueta; end if;
  if e is null or e not in ('bom', 'regular', 'ruim', 'quebrado', 'sucata') then raise exception 'Informe o estado do bem.'; end if;
  fora := e in ('quebrado', 'sucata');
  if fora then dst := coalesce(dst, b.destino, 'a_definir'); else dst := null; end if;
  if dst is not null and dst not in ('a_definir', 'consertar', 'vender', 'doar', 'descartar') then raise exception 'Destino inválido.'; end if;
  update af_bens set estado = e, destino = dst, destino_obs = case when fora then coalesce(left(obs, 500), destino_obs) end,
         fora_uso_desde = case when fora then coalesce(fora_uso_desde, hoje) end,
         situacao = case when fora and situacao = 'em_uso' then 'ocioso' else situacao end,
         destino_aprovado_por = case when fora and dst is not distinct from b.destino then destino_aprovado_por end,
         destino_aprovado_em = case when fora and dst is not distinct from b.destino then destino_aprovado_em end
   where id = b.id;
  if e is distinct from b.estado then
    insert into af_movimentos(empresa_id, bem_id, tipo, de, para, observacao) values (b.empresa_id, b.id, 'estado', jsonb_build_object('estado', b.estado), jsonb_build_object('estado', e), obs); end if;
  if dst is distinct from b.destino then
    insert into af_movimentos(empresa_id, bem_id, tipo, de, para, observacao) values (b.empresa_id, b.id, 'destino', jsonb_build_object('destino', b.destino), jsonb_build_object('destino', dst), obs);
    if dst in ('vender', 'doar', 'descartar') and coalesce((select aprovar_destino from af_parametros where empresa_id = b.empresa_id), true) then
      perform public._notificar_u(b.empresa_id, public._usuarios_papel(b.empresa_id, array['admin', 'diretor']), 'patrimonio', 'Destino de bem aguardando aprovação',
        b.plaqueta || ' ' || left(b.descricao, 80) || ': ' || case dst when 'vender' then 'vender' when 'doar' then 'doar' else 'descartar' end, '#/contab/imobilizado?aba=fila', b.id, false);
    end if;
  end if;
end $$;

-- administrador ou diretor aprova (ou devolve) o destino de saída de um bem da fila de descarte
create or replace function public.af_destino_aprovar(p_bem uuid, p_aprovar boolean, p_obs text default null) returns void
language plpgsql security definer set search_path = public as $$
declare b af_bens; quem text;
begin
  select * into b from af_bens where id = p_bem for update;
  if b.id is null or public.papel_em(b.empresa_id) not in ('admin', 'diretor') or not public._mfa_ok(b.empresa_id) then raise exception 'Só administrador ou diretor aprova o destino de um bem.'; end if;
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

revoke all on function public.af_achado_cadastrar(uuid, jsonb), public.af_bem_estado(uuid, jsonb), public.af_destino_aprovar(uuid, boolean, text) from public, anon;
grant execute on function public.af_achado_cadastrar(uuid, jsonb), public.af_bem_estado(uuid, jsonb), public.af_destino_aprovar(uuid, boolean, text) to authenticated;
