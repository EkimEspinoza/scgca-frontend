begin;

alter table public.mov_spp rename column estado_asiento_spp to estado;
alter table public.mov_spp_proceso rename column estado_asiento_spp to estado;
alter table public.mov_spp_pendiente rename column estado_asiento_spp to estado;

do $migration$
declare
  v_definition text;
begin
  select pg_get_functiondef('public.procesar_lote_mov_spp(uuid)'::regprocedure)
  into v_definition;
  execute replace(v_definition, 'estado_asiento_spp', 'estado');

  select pg_get_functiondef('public.revalidar_pendientes_mov_spp(bigint,date,date)'::regprocedure)
  into v_definition;
  execute replace(v_definition, 'estado_asiento_spp', 'estado');
end;
$migration$;

commit;
