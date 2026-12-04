drop function if exists public.resumen_mensual_mov_spp(bigint, date, date);

create or replace function public.resumen_mensual_mov_spp(
  p_id_empresa bigint,
  p_fecha_desde date,
  p_fecha_hasta date,
  p_id_tipo_cuenta smallint,
  p_estado smallint
)
returns table (
  id_empresa bigint,
  periodo date,
  id_tipo_cuenta smallint,
  tipo_cuenta text,
  debitomn numeric,
  creditomn numeric,
  debitome numeric,
  creditome numeric
)
language sql
stable
security invoker
set search_path = pg_catalog, public
as $$
  select
    movimiento.cod_empresa as id_empresa,
    date_trunc('month', movimiento.fecha)::date as periodo,
    tipo."Id_Tipo_Cuenta" as id_tipo_cuenta,
    tipo."DESCRIPCION_TIPO_CUENTA"::text as tipo_cuenta,
    coalesce(sum(movimiento.debitomn), 0)::numeric as debitomn,
    coalesce(sum(movimiento.creditomn), 0)::numeric as creditomn,
    coalesce(sum(movimiento.debitome), 0)::numeric as debitome,
    coalesce(sum(movimiento.creditome), 0)::numeric as creditome
  from public.mov_spp as movimiento
  join public."Dim_Cuenta" as cuenta
    on cuenta."CUENTA_PK" = movimiento.cuenta_pk
   and cuenta."Id_Empresa" = movimiento.cod_empresa
  join public."Dim_Cuenta_Comparativo" as comparativo
    on comparativo."Id_Cuenta_Comparativo" = cuenta."Id_Cuenta_Comparativo"
  join public."Dim_TipoCuenta" as tipo
    on tipo."Id_Tipo_Cuenta" = comparativo."Id_Tipo_Cuenta"
  where (p_id_empresa is null or movimiento.cod_empresa = p_id_empresa)
    and (p_fecha_desde is null or movimiento.fecha >= p_fecha_desde)
    and (p_fecha_hasta is null or movimiento.fecha <= p_fecha_hasta)
    and (p_id_tipo_cuenta is null or tipo."Id_Tipo_Cuenta" = p_id_tipo_cuenta)
    and (p_estado is null or movimiento.estado = p_estado)
  group by
    movimiento.cod_empresa,
    date_trunc('month', movimiento.fecha),
    tipo."Id_Tipo_Cuenta",
    tipo."DESCRIPCION_TIPO_CUENTA"
  order by
    movimiento.cod_empresa,
    date_trunc('month', movimiento.fecha),
    tipo."Id_Tipo_Cuenta"
$$;

comment on function public.resumen_mensual_mov_spp(bigint, date, date, smallint, smallint)
  is 'Resume los débitos y créditos de Mov. Servicios por empresa, mes y tipo de cuenta, con filtros opcionales por estado; respeta RLS del usuario invocador.';

revoke all on function public.resumen_mensual_mov_spp(bigint, date, date, smallint, smallint) from public, anon;
grant execute on function public.resumen_mensual_mov_spp(bigint, date, date, smallint, smallint) to authenticated;
