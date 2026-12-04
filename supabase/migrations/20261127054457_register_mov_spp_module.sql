insert into public.modulos (codigo, nombre, grupo, ruta, orden, estado)
values ('MOV_SPP', 'Mov. Servicios', 'Servicios', '/mov-spp', 270, true)
on conflict (codigo) do update
set nombre = excluded.nombre,
    grupo = excluded.grupo,
    ruta = excluded.ruta,
    orden = excluded.orden,
    estado = true,
    updated_at = now();