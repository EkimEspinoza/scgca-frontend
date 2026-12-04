-- Procesa hasta 200 asientos por transacción, sin dividir el detalle de un NRO_ASIENTO_PK.
create or replace function public.procesar_siguiente_bloque_mov_spp(p_lote_id uuid)
returns jsonb
language plpgsql
set search_path to 'pg_catalog'
as $function$
declare
  v_lote_bloque uuid := pg_catalog.gen_random_uuid();
  v_asientos bigint[];
  v_resultado jsonb;
  v_restantes integer := 0;
begin
  if coalesce(private.is_admin(), false) is not true then
    raise exception 'Solo un usuario ADMIN puede procesar Mov. Servicios.'
      using errcode = '42501';
  end if;
  if p_lote_id is null then
    raise exception 'El identificador del lote es obligatorio.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_lote_id::text, 0));
  select array_agg(lote.nro_asiento_pk)
  into v_asientos
  from (
    select distinct p.nro_asiento_pk
    from public.mov_spp_proceso p
    where p.lote_id = p_lote_id
    order by p.nro_asiento_pk
    limit 200
  ) lote;

  if v_asientos is null then
    return jsonb_build_object(
      'lote_id', p_lote_id, 'registros', 0, 'procesados', 0, 'pendientes', 0,
      'filas_omitidas_asiento_existente', 0, 'asientos_estado_actualizado', 0,
      'filas_restantes', 0, 'completo', true
    );
  end if;

  update public.mov_spp_proceso
  set lote_id = v_lote_bloque
  where lote_id = p_lote_id and nro_asiento_pk = any(v_asientos);

  v_resultado := public.procesar_lote_mov_spp(v_lote_bloque);

  update public.mov_spp_asiento
  set lote_id = p_lote_id
  where lote_id = v_lote_bloque;

  select count(*)::integer into v_restantes
  from public.mov_spp_proceso where lote_id = p_lote_id;

  return v_resultado || jsonb_build_object(
    'lote_id', p_lote_id, 'filas_restantes', v_restantes, 'completo', v_restantes = 0
  );
end;
$function$;

revoke all on function public.procesar_siguiente_bloque_mov_spp(uuid) from public, anon;
grant execute on function public.procesar_siguiente_bloque_mov_spp(uuid) to authenticated;
comment on function public.procesar_siguiente_bloque_mov_spp(uuid) is
  'Procesa Mov_SPP en transacciones de hasta 200 NRO_ASIENTO_PK, preservando todas las líneas de cada asiento.';
