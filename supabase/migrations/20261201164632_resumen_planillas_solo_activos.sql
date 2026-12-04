create or replace function public.resumen_mensual_planillas_mov_spp(
  p_id_empresa bigint,
  p_fecha_desde date,
  p_fecha_hasta date,
  p_estado smallint
)
returns table (
  id_empresa bigint,
  periodo date,
  importe_planillas numeric
)
language sql
stable
security invoker
set search_path = pg_catalog, public
as $$
  select
    movimiento.cod_empresa as id_empresa,
    date_trunc('month', movimiento.fecha)::date as periodo,
    coalesce(sum(coalesce(movimiento.debitomn, 0) - coalesce(movimiento.creditomn, 0)), 0)::numeric as importe_planillas
  from public.mov_spp as movimiento
  join public."Dim_Cuenta" as cuenta
    on cuenta."CUENTA_PK" = movimiento.cuenta_pk
  join public."Dim_Cuenta_Comparativo" as comparativo
    on comparativo."Id_Cuenta_Comparativo" = cuenta."Id_Cuenta_Comparativo"
  join public."Dim_TipoCuenta" as tipo
    on tipo."Id_Tipo_Cuenta" = comparativo."Id_Tipo_Cuenta"
  where upper(btrim(tipo."DESCRIPCION_TIPO_CUENTA")) = 'PLANILLAS'
    and movimiento.estado = 1
    and (p_id_empresa is null or movimiento.cod_empresa = p_id_empresa)
    and (p_fecha_desde is null or movimiento.fecha >= p_fecha_desde)
    and (p_fecha_hasta is null or movimiento.fecha <= p_fecha_hasta)
  group by movimiento.cod_empresa, date_trunc('month', movimiento.fecha)
  order by movimiento.cod_empresa, date_trunc('month', movimiento.fecha)
$$;

comment on function public.resumen_mensual_planillas_mov_spp(bigint, date, date, smallint)
  is 'Resume por empresa y mes el neto de cuentas Planillas activas (Débito S/ menos Crédito S/) de Mov_SPP; respeta RLS del usuario invocador. El parámetro de estado se conserva por compatibilidad y no cambia el filtro activo.';

revoke all on function public.resumen_mensual_planillas_mov_spp(bigint, date, date, smallint) from public, anon;
grant execute on function public.resumen_mensual_planillas_mov_spp(bigint, date, date, smallint) to authenticated;
