begin;

create or replace function public.revalidar_pendientes_mov_spp(
  p_id_empresa bigint default null,
  p_fecha_desde date default null,
  p_fecha_hasta date default null
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $function$
declare
  v_fila public.mov_spp_pendiente%rowtype;
  v_errores text[];
  v_tipo_cc text;
  v_centro_estado boolean;
  v_revisados integer := 0;
  v_procesados integer := 0;
  v_pendientes integer := 0;
begin
  if coalesce(private.is_admin(), false) is not true then
    raise exception 'Solo un usuario ADMIN puede revalidar Mov. Servicios.' using errcode = '42501';
  end if;
  if p_fecha_desde is not null and p_fecha_hasta is not null and p_fecha_desde > p_fecha_hasta then
    raise exception 'La fecha inicial no puede ser posterior a la fecha final.' using errcode = '22023';
  end if;

  for v_fila in
    select p.*
    from public.mov_spp_pendiente p
    where (p_id_empresa is null or p.cod_empresa = p_id_empresa)
      and (p_fecha_desde is null or p.fecha >= p_fecha_desde)
      and (p_fecha_hasta is null or p.fecha <= p_fecha_hasta)
    order by p.id_mov_spp
    for update
  loop
    v_revisados := v_revisados + 1;
    v_errores := array[]::text[];
    v_tipo_cc := null;
    v_centro_estado := null;

    if not exists (select 1 from public."Dim_Empresa" e where e.id_empresa = v_fila.cod_empresa) then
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
    if v_fila.ruc_proveedor is not null and not exists (
      select 1 from public."Dim_Proveedor" p where p."RUC" = v_fila.ruc_proveedor
    ) then
      v_errores := array_append(v_errores, 'PROVEEDOR_NO_EXISTE');
    end if;

    select t.des_tip_cc, cc.estado
    into v_tipo_cc, v_centro_estado
    from public.dim_centro_costo cc
    left join public."Dim_TipoCC" t on t.id_tip_cc = cc.id_tip_cc
    where cc.cod_cc_pk = v_fila.cod_cc_pk
      and cc.id_empresa = v_fila.cod_empresa
      and cc.cod_cc = v_fila.cod_centrocosto
    limit 1;

    if not found then
      v_errores := array_append(v_errores, 'CENTRO_COSTO_NO_EXISTE');
    else
      if upper(coalesce(v_tipo_cc, '')) not in (
        'ADMINISTRATIVO PROVINCIA', 'ADMINISTRATIVO LIMA', 'GENÉRICO', 'GENERICO',
        'MAQUINARIAS Y EQUIPOS', 'POZOS Y RESERVORIO'
      ) and not exists (
        select 1 from public."Dim_Campana" c
        where c.id_empresa = v_fila.cod_empresa
          and c.cod_cc_pk = v_fila.cod_cc_pk
          and c.fecha_inicio <= v_fila.fecha
          and c.fecha_fin >= v_fila.fecha
      ) then
        v_errores := array_append(v_errores, 'CAMPANA_NO_REGISTRADA_PARA_LA_FECHA');
      end if;
      if upper(coalesce(v_tipo_cc, '')) in (
        'ADMINISTRATIVO PROVINCIA', 'ADMINISTRATIVO LIMA', 'GENÉRICO', 'GENERICO'
      ) and not coalesce(v_centro_estado, false) then
        v_errores := array_append(v_errores, 'CENTRO_COSTO_INACTIVO');
      end if;
    end if;

    if exists (
      select 1 from public.mov_spp m
      where row(m.cod_cuenta,m.cod_centrocosto,m.ruc_proveedor,m.fecha,m.nro_asiento,m.modulo,m.glosa,
                m.debitomn,m.creditomn,m.debitome,m.creditome,m.cod_empresa,m.documento,m.etapa_costo,
                m.cuenta_pk,m.cod_cc_pk,m.nro_asiento_pk,m.estado_asiento_spp,m.observacion)
        is not distinct from
            row(v_fila.cod_cuenta,v_fila.cod_centrocosto,v_fila.ruc_proveedor,v_fila.fecha,v_fila.nro_asiento,
                v_fila.modulo,v_fila.glosa,v_fila.debitomn,v_fila.creditomn,v_fila.debitome,v_fila.creditome,
                v_fila.cod_empresa,v_fila.documento,v_fila.etapa_costo,v_fila.cuenta_pk,v_fila.cod_cc_pk,
                v_fila.nro_asiento_pk,v_fila.estado_asiento_spp,v_fila.observacion)
    ) or exists (
      select 1 from public.mov_spp_pendiente p
      where p.id_mov_spp <> v_fila.id_mov_spp
        and row(p.cod_cuenta,p.cod_centrocosto,p.ruc_proveedor,p.fecha,p.nro_asiento,p.modulo,p.glosa,
                p.debitomn,p.creditomn,p.debitome,p.creditome,p.cod_empresa,p.documento,p.etapa_costo,
                p.cuenta_pk,p.cod_cc_pk,p.nro_asiento_pk,p.estado_asiento_spp,p.observacion)
          is not distinct from
              row(v_fila.cod_cuenta,v_fila.cod_centrocosto,v_fila.ruc_proveedor,v_fila.fecha,v_fila.nro_asiento,
                  v_fila.modulo,v_fila.glosa,v_fila.debitomn,v_fila.creditomn,v_fila.debitome,v_fila.creditome,
                  v_fila.cod_empresa,v_fila.documento,v_fila.etapa_costo,v_fila.cuenta_pk,v_fila.cod_cc_pk,
                  v_fila.nro_asiento_pk,v_fila.estado_asiento_spp,v_fila.observacion)
    ) then
      v_errores := array_append(v_errores, 'REGISTRO_DUPLICADO');
    end if;

    if cardinality(v_errores) = 0 then
      insert into public.mov_spp (
        cod_cuenta,cod_centrocosto,ruc_proveedor,fecha,nro_asiento,modulo,glosa,
        debitomn,creditomn,debitome,creditome,cod_empresa,documento,etapa_costo,
        cuenta_pk,cod_cc_pk,nro_asiento_pk,estado_asiento_spp,observacion,estado,created_at,updated_at
      ) values (
        v_fila.cod_cuenta,v_fila.cod_centrocosto,v_fila.ruc_proveedor,v_fila.fecha,v_fila.nro_asiento,
        v_fila.modulo,v_fila.glosa,v_fila.debitomn,v_fila.creditomn,v_fila.debitome,v_fila.creditome,
        v_fila.cod_empresa,v_fila.documento,v_fila.etapa_costo,v_fila.cuenta_pk,v_fila.cod_cc_pk,
        v_fila.nro_asiento_pk,v_fila.estado_asiento_spp,v_fila.observacion,v_fila.estado,v_fila.created_at,now()
      );
      delete from public.mov_spp_pendiente where id_mov_spp = v_fila.id_mov_spp;
      v_procesados := v_procesados + 1;
    else
      update public.mov_spp_pendiente
      set errores_validacion = to_jsonb(v_errores), estado_validacion = 'OBSERVADO', updated_at = now()
      where id_mov_spp = v_fila.id_mov_spp;
      v_pendientes := v_pendientes + 1;
    end if;
  end loop;

  return jsonb_build_object('revisados',v_revisados,'procesados',v_procesados,'pendientes',v_pendientes);
end;
$function$;

revoke all on function public.revalidar_pendientes_mov_spp(bigint,date,date) from public, anon;
grant execute on function public.revalidar_pendientes_mov_spp(bigint,date,date) to authenticated;

commit;