alter table public."Dim_Proveedor" drop column "Id_Proveedor";
alter table public."Dim_Proveedor" alter column "RUC" type bigint using "RUC"::bigint;
alter table public."Dim_Proveedor" add constraint "Dim_Proveedor_pkey" primary key ("RUC");
