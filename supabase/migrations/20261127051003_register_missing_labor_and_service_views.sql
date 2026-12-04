insert into public.modulos (codigo, nombre, grupo, ruta, orden, estado) values
('REPORTES', 'Reportes', 'Procesos', '/reportes', 150, true),
('LABOR', 'Labor', 'Mano de Obra', '/labor', 160, true),
('LABOR_FINAL', 'Labor Final', 'Mano de Obra', '/labor-final', 170, true),
('GRUPO_LABOR', 'Grupo Labor', 'Mano de Obra', '/grupo-labor', 180, true),
('JORNAL', 'Jornal', 'Mano de Obra', '/jornal', 190, true),
('TIPO_JORNAL', 'Tipo de Jornal', 'Mano de Obra', '/tipo-jornal', 200, true),
('MOV_MO', 'Mov. Mano de Obra', 'Mano de Obra', '/mov-mo', 210, true),
('CUENTA', 'Cuenta', 'Servicios', '/cuenta', 220, true),
('TIPO_CUENTA', 'Tipo de Cuenta', 'Servicios', '/tipo-cuenta', 230, true),
('CUENTA_COMPARATIVO', 'Cuenta Comparativo', 'Servicios', '/cuenta-comparativo', 240, true),
('SERVICIOS_MODULO', 'Módulo', 'Servicios', '/modulo', 250, true),
('PROVEEDOR', 'Proveedor', 'Servicios', '/proveedor', 260, true)
on conflict (codigo) do nothing;