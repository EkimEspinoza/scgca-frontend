-- Inactivos se conservan como procesados y no bloquean la carga por validaciones de negocio.
create index if not exists mov_spp_proceso_lote_asiento_lookup_idx
  on public.mov_spp_proceso (lote_id, nro_asiento_pk, id_mov_spp);

do $migration$
declare
  v_def text;
  v_old text;
  v_new text;
begin
  v_def := pg_get_functiondef('public.procesar_lote_mov_spp(uuid)'::regprocedure);

  v_old := '      array_remove(array[';
  v_new := '      case when c.estado = 0 then array[]::text[] else array_remove(array[';
  if position(v_old in v_def) = 0 then raise exception 'No se encontró la expresión de errores para aplicar la excepción de estado inactivo.'; end if;
  v_def := replace(v_def, v_old, v_new);

  v_old := '      ], null::text) as errores';
  v_new := '      ], null::text) end as errores';
  if position(v_old in v_def) = 0 then raise exception 'No se encontró el cierre de validación para estado inactivo.'; end if;
  v_def := replace(v_def, v_old, v_new);

  v_old := '      case when eb.duplicados_en_lote > 1';
  v_new := '      case when eb.estado = 0 then false' || chr(10) || '        when eb.duplicados_en_lote > 1';
  if position(v_old in v_def) = 0 then raise exception 'No se encontró la validación de duplicados para estado inactivo.'; end if;
  v_def := replace(v_def, v_old, v_new);

  v_old := $marker$  delete from public.mov_spp_proceso p using public.mov_spp_asiento a
  where p.lote_id = p_lote_id and a.nro_asiento_pk = p.nro_asiento_pk;$marker$;
  v_new := $transfer$  with movidas as (
    delete from public.mov_spp_pendiente p
    using public.mov_spp_asiento a,
      (select distinct nro_asiento_pk
       from public.mov_spp_proceso
       where lote_id = p_lote_id and estado = 0) inactivos
    where p.id_mov_spp_asiento = a.id_mov_spp_asiento
      and a.nro_asiento_pk = inactivos.nro_asiento_pk
      and a.estado = 0
    returning p.*
  )
  insert into public.mov_spp (
    cod_cuenta, cod_centrocosto, ruc_proveedor, fecha, nro_asiento, modulo, glosa,
    debitomn, creditomn, debitome, creditome, cod_empresa, documento, etapa_costo,
    cuenta_pk, cod_cc_pk, nro_asiento_pk, estado, observacion,
    id_mov_spp_asiento, created_at, updated_at
  )
  select m.cod_cuenta, m.cod_centrocosto, m.ruc_proveedor, m.fecha, m.nro_asiento,
    m.modulo, m.glosa, m.debitomn, m.creditomn, m.debitome, m.creditome,
    m.cod_empresa, m.documento, m.etapa_costo, m.cuenta_pk, m.cod_cc_pk,
    m.nro_asiento_pk, 0, m.observacion, m.id_mov_spp_asiento, m.created_at, now()
  from movidas m;

  delete from public.mov_spp_proceso p using public.mov_spp_asiento a
  where p.lote_id = p_lote_id and a.nro_asiento_pk = p.nro_asiento_pk;$transfer$;
  if position(v_old in v_def) = 0 then raise exception 'No se encontró el punto para promover filas inactivas de Pendientes.'; end if;
  v_def := replace(v_def, v_old, v_new);
  execute v_def;

  v_def := pg_get_functiondef('public.revalidar_pendientes_mov_spp(bigint,date,date)'::regprocedure);
  v_old := '    if cardinality(v_errores) = 0 then';
  v_new := '    if v_fila.estado = 0 then' || chr(10)
    || '      v_errores := array[]::text[];' || chr(10)
    || '    end if;' || chr(10) || v_old;
  if position(v_old in v_def) = 0 then raise exception 'No se encontró el cierre de revalidación para asientos inactivos.'; end if;
  v_def := replace(v_def, v_old, v_new);
  execute v_def;

  v_def := pg_get_functiondef('public.actualizar_estado_asiento_mov_spp(bigint,smallint,smallint)'::regprocedure);
  v_old := '  update public.mov_spp_pendiente set estado = p_estado where id_mov_spp_asiento = v_id_asiento;' || chr(10) || 'end;';
  v_new := '  update public.mov_spp_pendiente set estado = p_estado where id_mov_spp_asiento = v_id_asiento;' || chr(10)
    || '  if p_estado = 0 then' || chr(10)
    || '    with movidas as (' || chr(10)
    || '      delete from public.mov_spp_pendiente where id_mov_spp_asiento = v_id_asiento returning *' || chr(10)
    || '    )' || chr(10)
    || '    insert into public.mov_spp (' || chr(10)
    || '      cod_cuenta,cod_centrocosto,ruc_proveedor,fecha,nro_asiento,modulo,glosa,' || chr(10)
    || '      debitomn,creditomn,debitome,creditome,cod_empresa,documento,etapa_costo,' || chr(10)
    || '      cuenta_pk,cod_cc_pk,nro_asiento_pk,estado,observacion,id_mov_spp_asiento,created_at,updated_at' || chr(10)
    || '    ) select cod_cuenta,cod_centrocosto,ruc_proveedor,fecha,nro_asiento,modulo,glosa,' || chr(10)
    || '      debitomn,creditomn,debitome,creditome,cod_empresa,documento,etapa_costo,' || chr(10)
    || '      cuenta_pk,cod_cc_pk,nro_asiento_pk,0,observacion,id_mov_spp_asiento,created_at,now() from movidas;' || chr(10)
    || '  end if;' || chr(10) || 'end;';
  if position(v_old in v_def) = 0 then raise exception 'No se encontró el cierre de actualización de estado para promover filas inactivas.'; end if;
  v_def := replace(v_def, v_old, v_new);
  execute v_def;
end
$migration$;

analyze public.mov_spp_proceso;
