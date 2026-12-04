begin;

alter table public.mov_spp_proceso
  add column lote_id uuid not null default gen_random_uuid();

create index mov_spp_proceso_lote_idx on public.mov_spp_proceso (lote_id, id_mov_spp);

create or replace function public.procesar_lote_mov_spp(p_lote_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $function$
declare
  v_fila public.mov_spp_proceso%rowtype;
  v_errores text[];
  v_tipo_cc text;
  v_centro_activo boolean;
  v_requiere_campana boolean;
  v_cantidad_duplicados integer;
  v_procesados integer := 0;
  v_pendientes integer := 0;
  v_total integer := 0;
begin
  if coalesce(private.is_admin(), false) is not true then
    raise exception 'Solo un usuario ADMIN puede procesar Mov. Servicios.'
      using errcode = '42501';
  end if;

  if p_lote_id is null then
    raise exception 'El identificador del lote es obligatorio.' using errcode = '22023';
  end if;

  for v_fila in
    select p.*
    from public.mov_spp_proceso p
    where p.lote_id = p_lote_id
    order by p.id_mov_spp
    for update
  loop
    v_total := v_total + 1;
    v_errores := array[]::text[];

    if not exists (
      select 1 from public."Dim_Empresa" e where e.id_empresa = v_fila.cod_empresa
    ) then
      v_errores := array_append(v_errores, 'EMPRESA_NO_EXISTE');
    end if;

    if not exists (
      select 1 from public."Dim_Cuenta" c
      where c."CUENTA_PK" = v_fila.cuenta_pk
        and c."CUENTA" = v_fila.cod_cuenta
        and c."Id_Empresa" = v_fila.cod_empresa
    ) then
      v_errores := array_append(v_errores, 'CUENTA_NO_EXISTE');
    end if;

    select t.des_tip_cc, cc.estado
    into v_tipo_cc, v_centro_activo
    from public.dim_centro_costo cc
    left join public."Dim_TipoCC" t on t.id_tip_cc = cc.id_tip_cc
    where cc.cod_cc_pk = v_fila.cod_cc_pk
      and cc.id_empresa = v_fila.cod_empresa
      and cc.cod_cc = v_fila.cod_centrocosto;

    if not found then
      v_errores := array_append(v_errores, 'CENTRO_COSTO_NO_EXISTE');
    else
      v_requiere_campana := upper(coalesce(v_tipo_cc, '')) not in (
        'ADMINISTRATIVO PROVINCIA', 'ADMINISTRATIVO LIMA', 'GENÉRICO', 'GENERICO'
      );

      if v_requiere_campana then
        if not exists (
          select 1 from public."Dim_Campana" c
          where c.id_empresa = v_fila.cod_empresa
            and c.cod_cc_pk = v_fila.cod_cc_pk
            and c.fecha_inicio <= v_fila.fecha
            and c.fecha_fin >= v_fila.fecha
        ) then
          v_errores := array_append(v_errores, 'CAMPANA_NO_REGISTRADA_PARA_LA_FECHA');
        end if;
      elsif not coalesce(v_centro_activo, false) then
        v_errores := array_append(v_errores, 'CENTRO_COSTO_INACTIVO');
      end if;
    end if;

    select count(*)::integer
    into v_cantidad_duplicados
    from public.mov_spp_proceso p
    where p.lote_id = p_lote_id
      and row(p.cod_cuenta, p.cod_centrocosto, p.ruc_proveedor, p.fecha, p.nro_asiento,
              p.modulo, p.glosa, p.debitomn, p.creditomn, p.debitome, p.creditome,
              p.cod_empresa, p.documento, p.etapa_costo, p.cuenta_pk, p.cod_cc_pk,
              p.nro_asiento_pk, p.estado_asiento_spp, p.observacion)
        is not distinct from
          row(v_fila.cod_cuenta, v_fila.cod_centrocosto, v_fila.ruc_proveedor, v_fila.fecha, v_fila.nro_asiento,
              v_fila.modulo, v_fila.glosa, v_fila.debitomn, v_fila.creditomn, v_fila.debitome, v_fila.creditome,
              v_fila.cod_empresa, v_fila.documento, v_fila.etapa_costo, v_fila.cuenta_pk, v_fila.cod_cc_pk,
              v_fila.nro_asiento_pk, v_fila.estado_asiento_spp, v_fila.observacion);

    if v_cantidad_duplicados > 1 or exists (
      select 1 from public.mov_spp m
      where row(m.cod_cuenta, m.cod_centrocosto, m.ruc_proveedor, m.fecha, m.nro_asiento,
                m.modulo, m.glosa, m.debitomn, m.creditomn, m.debitome, m.creditome,
                m.cod_empresa, m.documento, m.etapa_costo, m.cuenta_pk, m.cod_cc_pk,
                m.nro_asiento_pk, m.estado_asiento_spp, m.observacion)
        is not distinct from
          row(v_fila.cod_cuenta, v_fila.cod_centrocosto, v_fila.ruc_proveedor, v_fila.fecha, v_fila.nro_asiento,
              v_fila.modulo, v_fila.glosa, v_fila.debitomn, v_fila.creditomn, v_fila.debitome, v_fila.creditome,
              v_fila.cod_empresa, v_fila.documento, v_fila.etapa_costo, v_fila.cuenta_pk, v_fila.cod_cc_pk,
              v_fila.nro_asiento_pk, v_fila.estado_asiento_spp, v_fila.observacion)
    ) or exists (
      select 1 from public.mov_spp_pendiente m
      where row(m.cod_cuenta, m.cod_centrocosto, m.ruc_proveedor, m.fecha, m.nro_asiento,
                m.modulo, m.glosa, m.debitomn, m.creditomn, m.debitome, m.creditome,
                m.cod_empresa, m.documento, m.etapa_costo, m.cuenta_pk, m.cod_cc_pk,
                m.nro_asiento_pk, m.estado_asiento_spp, m.observacion)
        is not distinct from
          row(v_fila.cod_cuenta, v_fila.cod_centrocosto, v_fila.ruc_proveedor, v_fila.fecha, v_fila.nro_asiento,
              v_fila.modulo, v_fila.glosa, v_fila.debitomn, v_fila.creditomn, v_fila.debitome, v_fila.creditome,
              v_fila.cod_empresa, v_fila.documento, v_fila.etapa_costo, v_fila.cuenta_pk, v_fila.cod_cc_pk,
              v_fila.nro_asiento_pk, v_fila.estado_asiento_spp, v_fila.observacion)
    ) then
      v_errores := array_append(v_errores, 'REGISTRO_DUPLICADO');
    end if;

    if cardinality(v_errores) > 0 then
      insert into public.mov_spp_pendiente (
        cod_cuenta, cod_centrocosto, ruc_proveedor, fecha, nro_asiento, modulo, glosa,
        debitomn, creditomn, debitome, creditome, cod_empresa, documento, etapa_costo,
        cuenta_pk, cod_cc_pk, nro_asiento_pk, estado_asiento_spp, observacion, estado,
        estado_validacion, errores_validacion
      ) values (
        v_fila.cod_cuenta, v_fila.cod_centrocosto, v_fila.ruc_proveedor, v_fila.fecha,
        v_fila.nro_asiento, v_fila.modulo, v_fila.glosa, v_fila.debitomn, v_fila.creditomn,
        v_fila.debitome, v_fila.creditome, v_fila.cod_empresa, v_fila.documento,
        v_fila.etapa_costo, v_fila.cuenta_pk, v_fila.cod_cc_pk, v_fila.nro_asiento_pk,
        v_fila.estado_asiento_spp, v_fila.observacion, v_fila.estado,
        'OBSERVADO', to_jsonb(v_errores)
      );
      v_pendientes := v_pendientes + 1;
    else
      insert into public.mov_spp (
        cod_cuenta, cod_centrocosto, ruc_proveedor, fecha, nro_asiento, modulo, glosa,
        debitomn, creditomn, debitome, creditome, cod_empresa, documento, etapa_costo,
        cuenta_pk, cod_cc_pk, nro_asiento_pk, estado_asiento_spp, observacion, estado
      ) values (
        v_fila.cod_cuenta, v_fila.cod_centrocosto, v_fila.ruc_proveedor, v_fila.fecha,
        v_fila.nro_asiento, v_fila.modulo, v_fila.glosa, v_fila.debitomn, v_fila.creditomn,
        v_fila.debitome, v_fila.creditome, v_fila.cod_empresa, v_fila.documento,
        v_fila.etapa_costo, v_fila.cuenta_pk, v_fila.cod_cc_pk, v_fila.nro_asiento_pk,
        v_fila.estado_asiento_spp, v_fila.observacion, v_fila.estado
      );
      v_procesados := v_procesados + 1;
    end if;

    delete from public.mov_spp_proceso where id_mov_spp = v_fila.id_mov_spp;
  end loop;

  return jsonb_build_object(
    'lote_id', p_lote_id,
    'registros', v_total,
    'procesados', v_procesados,
    'pendientes', v_pendientes
  );
end;
$function$;

revoke all on function public.procesar_lote_mov_spp(uuid) from public, anon;
grant execute on function public.procesar_lote_mov_spp(uuid) to authenticated;

commit;