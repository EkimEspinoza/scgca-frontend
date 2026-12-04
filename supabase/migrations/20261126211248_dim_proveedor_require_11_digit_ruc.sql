insert into public."Dim_Proveedor" ("RUC","NOMBRE_PROVEEDOR")
values (10001167681, 'LOZANO CARRASCO SAUL')
on conflict ("RUC") do nothing;
alter table public."Dim_Proveedor"
add constraint dim_proveedor_ruc_11_digits
check ("RUC" between 10000000000 and 99999999999);
