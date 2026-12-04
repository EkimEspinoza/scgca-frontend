begin;

create or replace function public.procesar_lote_mov_spp(p_lote_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $function$
declare
  v_resultado jsonb;
begin
  if coalesce(private.is_admin(), false) is not true then
    raise exception 'Solo un usuario ADMIN puede procesar Mov. Servicios.'
      using errcode = '42501';
  end if;

  if p_lote_id is null then
    raise exception 'El identificador del lote es obligatorio.' using errcode = '22023';
  end if;

  with base as materialized (
    select p.*,
      count(*) over (partition by
        p.cod_cuenta, p.cod_centrocosto, p.ruc_proveedor, p.fecha, p.nro_asiento,
        p.modulo, p.glosa, p.debitomn, p.creditomn, p.debitome, p.creditome,
        p.cod_empresa, p.documento, p.etapa_costo, p.cuenta_pk, p.cod_cc_pk,
        p.nro_asiento_pk, p.estado_asiento_spp, p.observacion
      ) as duplicados_en_lote,
      hash_record(row(
        p.cod_cuenta, p.cod_centrocosto, p.ruc_proveedor, p.fecha, p.nro_asiento,
        p.modulo, p.glosa, p.debitomn, p.creditomn, p.debitome, p.creditome,
        p.cod_empresa, p.documento, p.etapa_costo, p.cuenta_pk, p.cod_cc_pk,
        p.nro_asiento_pk, p.estado_asiento_spp, p.observacion
      )) as firma
    from public.mov_spp_proceso p
    where p.lote_id = p_lote_id
  ), contexto as materialized (
    select b.*,
      (e.id_empresa is not null) as empresa_existe,
      (cuenta.encontrada is not null) as cuenta_existe,
      (b.ruc_proveedor is null or proveedor.encontrado is not null) as proveedor_existe,
      centro.tipo_cc,
      centro.estado as centro_estado,
      exists (
        select 1
        from public."Dim_Campana" c
        where c.id_empresa = b.cod_empresa
          and c.cod_cc_pk = b.cod_cc_pk
          and c.fecha_inicio <= b.fecha
          and c.fecha_fin >= b.fecha
      ) as campana_cubre_fecha
    from base b
    left join public."Dim_Empresa" e on e.id_empresa = b.cod_empresa
    left join lateral (
      select 1 as encontrada
      from public."Dim_Cuenta" c
      where c."CUENTA_PK" = b.cuenta_pk
        and c."CUENTA" = b.cod_cuenta
        and c."Id_Empresa" = b.cod_empresa
      limit 1
    ) cuenta on true
    left join lateral (
      select 1 as encontrado
      from public."Dim_Proveedor" p
      where p."RUC" = b.ruc_proveedor
      limit 1
    ) proveedor on true
    left join lateral (
      select t.des_tip_cc as tipo_cc, cc.estado
      from public.dim_centro_costo cc
      left join public."Dim_TipoCC" t on t.id_tip_cc = cc.id_tip_cc
      where cc.cod_cc_pk = b.cod_cc_pk
        and cc.id_empresa = b.cod_empresa
        and cc.cod_cc = b.cod_centrocosto
      limit 1
    ) centro on true
  ), errores_base as materialized (
    select c.*,
      array_remove(array[
        case when not c.empresa_existe then 'EMPRESA_NO_EXISTE' end,
        case when not c.cuenta_existe then 'CUENTA_NO_EXISTE' end,
        case when not c.proveedor_existe then 'PROVEEDOR_NO_EXISTE' end,
        case when c.tipo_cc is null then 'CENTRO_COSTO_NO_EXISTE' end,
        case when c.tipo_cc is not null
          and upper(coalesce(c.tipo_cc, '')) not in (
            'ADMINISTRATIVO PROVINCIA', 'ADMINISTRATIVO LIMA', 'GENÉRICO', 'GENERICO',
            'MAQUINARIAS Y EQUIPOS', 'POZOS Y RESERVORIO'
          ) and not c.campana_cubre_fecha
          then 'CAMPANA_NO_REGISTRADA_PARA_LA_FECHA' end,
        case when c.tipo_cc is not null
          and upper(coalesce(c.tipo_cc, '')) in (
            'ADMINISTRATIVO PROVINCIA', 'ADMINISTRATIVO LIMA', 'GENÉRICO', 'GENERICO'
          ) and not coalesce(c.centro_estado, false)
          then 'CENTRO_COSTO_INACTIVO' end
      ], null::text) as errores
    from contexto c
  ), validacion as materialized (
    select eb.*,
      case when eb.duplicados_en_lote > 1
          or exists (
            select 1 from public.mov_spp m
            where hash_record(row(
              m.cod_cuenta, m.cod_centrocosto, m.ruc_proveedor, m.fecha, m.nro_asiento,
              m.modulo, m.glosa, m.debitomn, m.creditomn, m.debitome, m.creditome,
              m.cod_empresa, m.documento, m.etapa_costo, m.cuenta_pk, m.cod_cc_pk,
              m.nro_asiento_pk, m.estado_asiento_spp, m.observacion
            )) = eb.firma
              and row(m.cod_cuenta, m.cod_centrocosto, m.ruc_proveedor, m.fecha, m.nro_asiento,
                      m.modulo, m.glosa, m.debitomn, m.creditomn, m.debitome, m.creditome,
                      m.cod_empresa, m.documento, m.etapa_costo, m.cuenta_pk, m.cod_cc_pk,
                      m.nro_asiento_pk, m.estado_asiento_spp, m.observacion)
                is not distinct from
                  row(eb.cod_cuenta, eb.cod_centrocosto, eb.ruc_proveedor, eb.fecha, eb.nro_asiento,
                      eb.modulo, eb.glosa, eb.debitomn, eb.creditomn, eb.debitome, eb.creditome,
                      eb.cod_empresa, eb.documento, eb.etapa_costo, eb.cuenta_pk, eb.cod_cc_pk,
                      eb.nro_asiento_pk, eb.estado_asiento_spp, eb.observacion)
          ) or exists (
            select 1 from public.mov_spp_pendiente m
            where hash_record(row(
              m.cod_cuenta, m.cod_centrocosto, m.ruc_proveedor, m.fecha, m.nro_asiento,
              m.modulo, m.glosa, m.debitomn, m.creditomn, m.debitome, m.creditome,
              m.cod_empresa, m.documento, m.etapa_costo, m.cuenta_pk, m.cod_cc_pk,
              m.nro_asiento_pk, m.estado_asiento_spp, m.observacion
            )) = eb.firma
              and row(m.cod_cuenta, m.cod_centrocosto, m.ruc_proveedor, m.fecha, m.nro_asiento,
                      m.modulo, m.glosa, m.debitomn, m.creditomn, m.debitome, m.creditome,
                      m.cod_empresa, m.documento, m.etapa_costo, m.cuenta_pk, m.cod_cc_pk,
                      m.nro_asiento_pk, m.estado_asiento_spp, m.observacion)
                is not distinct from
                  row(eb.cod_cuenta, eb.cod_centrocosto, eb.ruc_proveedor, eb.fecha, eb.nro_asiento,
                      eb.modulo, eb.glosa, eb.debitomn, eb.creditomn, eb.debitome, eb.creditome,
                      eb.cod_empresa, eb.documento, eb.etapa_costo, eb.cuenta_pk, eb.cod_cc_pk,
                      eb.nro_asiento_pk, eb.estado_asiento_spp, eb.observacion)
          ) then true else false end as es_duplicado
    from errores_base eb
  ), filas_pendientes as (
    insert into public.mov_spp_pendiente (
      cod_cuenta, cod_centrocosto, ruc_proveedor, fecha, nro_asiento, modulo, glosa,
      debitomn, creditomn, debitome, creditome, cod_empresa, documento, etapa_costo,
      cuenta_pk, cod_cc_pk, nro_asiento_pk, estado_asiento_spp, observacion, estado,
      estado_validacion, errores_validacion
    )
    select v.cod_cuenta, v.cod_centrocosto, v.ruc_proveedor, v.fecha, v.nro_asiento,
      v.modulo, v.glosa, v.debitomn, v.creditomn, v.debitome, v.creditome,
      v.cod_empresa, v.documento, v.etapa_costo, v.cuenta_pk, v.cod_cc_pk,
      v.nro_asiento_pk, v.estado_asiento_spp, v.observacion, v.estado,
      'OBSERVADO', to_jsonb(case when v.es_duplicado
        then array_append(v.errores, 'REGISTRO_DUPLICADO') else v.errores end)
    from validacion v
    where cardinality(v.errores) > 0 or v.es_duplicado
    returning 1
  ), filas_procesadas as (
    insert into public.mov_spp (
      cod_cuenta, cod_centrocosto, ruc_proveedor, fecha, nro_asiento, modulo, glosa,
      debitomn, creditomn, debitome, creditome, cod_empresa, documento, etapa_costo,
      cuenta_pk, cod_cc_pk, nro_asiento_pk, estado_asiento_spp, observacion, estado
    )
    select v.cod_cuenta, v.cod_centrocosto, v.ruc_proveedor, v.fecha, v.nro_asiento,
      v.modulo, v.glosa, v.debitomn, v.creditomn, v.debitome, v.creditome,
      v.cod_empresa, v.documento, v.etapa_costo, v.cuenta_pk, v.cod_cc_pk,
      v.nro_asiento_pk, v.estado_asiento_spp, v.observacion, v.estado
    from validacion v
    where cardinality(v.errores) = 0 and not v.es_duplicado
    returning 1
  ), filas_eliminadas as (
    delete from public.mov_spp_proceso p
    where p.lote_id = p_lote_id
    returning 1
  )
  select jsonb_build_object(
    'lote_id', p_lote_id,
    'registros', (select count(*) from base),
    'procesados', (select count(*) from filas_procesadas),
    'pendientes', (select count(*) from filas_pendientes),
    'limpiados', (select count(*) from filas_eliminadas)
  ) into v_resultado;

  return v_resultado;
end;
$function$;

revoke all on function public.procesar_lote_mov_spp(uuid) from public, anon;
grant execute on function public.procesar_lote_mov_spp(uuid) to authenticated;

-- Los movimientos de maquinaria y pozos/reservorios no requieren campaña.
-- Si esa era su única observación, promoverlos a procesados.
insert into public.mov_spp (
  cod_cuenta, cod_centrocosto, ruc_proveedor, fecha, nro_asiento, modulo, glosa,
  debitomn, creditomn, debitome, creditome, cod_empresa, documento, etapa_costo,
  cuenta_pk, cod_cc_pk, nro_asiento_pk, estado_asiento_spp, observacion, estado,
  created_at, updated_at
)
select p.cod_cuenta, p.cod_centrocosto, p.ruc_proveedor, p.fecha, p.nro_asiento,
  p.modulo, p.glosa, p.debitomn, p.creditomn, p.debitome, p.creditome,
  p.cod_empresa, p.documento, p.etapa_costo, p.cuenta_pk, p.cod_cc_pk,
  p.nro_asiento_pk, p.estado_asiento_spp, p.observacion, p.estado,
  p.created_at, p.updated_at
from public.mov_spp_pendiente p
join public.dim_centro_costo cc
  on cc.cod_cc_pk = p.cod_cc_pk
  and cc.id_empresa = p.cod_empresa
  and cc.cod_cc = p.cod_centrocosto
where cc.id_tip_cc in (3, 13)
  and p.errores_validacion = '["CAMPANA_NO_REGISTRADA_PARA_LA_FECHA"]'::jsonb;

delete from public.mov_spp_pendiente p
using public.dim_centro_costo cc
where cc.cod_cc_pk = p.cod_cc_pk
  and cc.id_empresa = p.cod_empresa
  and cc.cod_cc = p.cod_centrocosto
  and cc.id_tip_cc in (3, 13)
  and p.errores_validacion = '["CAMPANA_NO_REGISTRADA_PARA_LA_FECHA"]'::jsonb;

-- Conservar otras observaciones y retirar solo el motivo de campaña.
update public.mov_spp_pendiente p
set errores_validacion = coalesce((
      select jsonb_agg(error_item)
      from jsonb_array_elements(coalesce(p.errores_validacion, '[]'::jsonb)) error_item
      where error_item <> '"CAMPANA_NO_REGISTRADA_PARA_LA_FECHA"'::jsonb
    ), '[]'::jsonb)
from public.dim_centro_costo cc
where cc.cod_cc_pk = p.cod_cc_pk
  and cc.id_empresa = p.cod_empresa
  and cc.cod_cc = p.cod_centrocosto
  and cc.id_tip_cc in (3, 13)
  and p.errores_validacion @> '["CAMPANA_NO_REGISTRADA_PARA_LA_FECHA"]'::jsonb;

commit;
