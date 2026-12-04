begin;

create table public."Dim_Modulo" (
  "Cod_Modulo" varchar(2) primary key check ("Cod_Modulo" ~ '^[A-Z]{2}$'),
  estado smallint not null default 1 check (estado in (0, 1)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public."Dim_Modulo" is 'Catálogo de módulos funcionales de Servicios.';
comment on column public."Dim_Modulo".estado is 'Estado del registro: 1 activo, 0 inactivo.';
comment on column public."Dim_Modulo".created_at is 'Fecha y hora de creación del registro.';
comment on column public."Dim_Modulo".updated_at is 'Fecha y hora de la última actualización del registro.';

alter table public."Dim_Modulo" enable row level security;
revoke all on table public."Dim_Modulo" from public, anon, authenticated;
grant select, insert, update, delete on table public."Dim_Modulo" to authenticated;

create policy dim_modulo_select_admin on public."Dim_Modulo"
for select to authenticated using ((select private.is_admin()));
create policy dim_modulo_insert_admin on public."Dim_Modulo"
for insert to authenticated with check ((select private.is_admin()));
create policy dim_modulo_update_admin on public."Dim_Modulo"
for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy dim_modulo_delete_admin on public."Dim_Modulo"
for delete to authenticated using ((select private.is_admin()));

create or replace function private.set_dim_modulo_updated_at()
returns trigger language plpgsql set search_path = pg_catalog as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.set_dim_modulo_updated_at() from public, anon, authenticated, service_role;

create trigger trg_dim_modulo_updated_at
before update on public."Dim_Modulo"
for each row execute function private.set_dim_modulo_updated_at();

insert into public."Dim_Modulo" ("Cod_Modulo", estado) values
  ('AF', 1), ('CB', 1), ('CC', 1), ('CH', 1), ('CP', 1),
  ('DA', 0), ('DI', 0), ('GL', 1), ('WH', 0);

commit;
