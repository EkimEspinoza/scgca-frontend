begin;

update public.mov_spp_pendiente m
set errores_validacion = coalesce(m.errores_validacion, '[]'::jsonb) || '["PROVEEDOR_NO_EXISTE"]'::jsonb,
    estado_validacion = 'OBSERVADO'
where (m.ruc_proveedor is null or not exists (
    select 1 from public."Dim_Proveedor" p where p."RUC" = m.ruc_proveedor
  ))
  and not coalesce(m.errores_validacion, '[]'::jsonb) @> '["PROVEEDOR_NO_EXISTE"]'::jsonb;

commit;