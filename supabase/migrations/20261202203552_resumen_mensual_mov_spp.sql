create or replace function public.resumen_mensual_mov_spp(
  p_id_empresa bigint,
  p_fecha_desde date,
  p_fecha_hasta date
)
returns table (
  id_empresa bigint,
  periodo date,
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
    coalesce(sum(movimiento.debitomn), 0)::numeric as debitomn,
    coalesce(sum(movimiento.creditomn), 0)::numeric as creditomn,
    coalesce(sum(movimiento.debitome), 0)::numeric as debitome,
    coalesce(sum(movimiento.creditome), 0)::numeric as creditome
  from public.mov_spp as movimiento
  where movimiento.estado = 1
    and (p_id_empresa is null or movimiento.cod_empresa = p_id_empresa)
    and (p_fecha_desde is null or movimiento.fecha >= p_fecha_desde)
    and (p_fecha_hasta is null or movimiento.fecha <= p_fecha_hasta)
  group by movimiento.cod_empresa, date_trunc('month', movimiento.fecha)
  order by movimiento.cod_empresa, date_trunc('month', movimiento.fecha)
$$;

comment on function public.resumen_mensual_mov_spp(bigint, date, date)
  is 'Resume los débitos y créditos activos de Mov. Servicios por empresa y mes; respeta RLS del usuario invocador.';

revoke all on function public.resumen_mensual_mov_spp(bigint, date, date) from public, anon;
grant execute on function public.resumen_mensual_mov_spp(bigint, date, date) to authenticated;
