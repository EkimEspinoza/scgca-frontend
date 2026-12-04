# Plan de trabajo y seguimiento — SCGCA Central

**Actualizado:** 2026-12-03
La lista registra pendientes y seguimiento. La actualización visual de Centro de Costos y Campañas quedó publicada. Tipo de Cambio usa tres decimales y quedó preparado para ingreso manual mientras se identifica una API de SUNAT estable.

## 07. Prioridades y plan de trabajo

El usuario decidió primero ordenar el contexto. Para la siguiente jornada, el 2026-10-28, acordó revisar estos módulos en este orden: Centro de Costos, Campañas y Tipo de Cambio. El alcance de implementación se definirá después de revisar cada módulo. Otros temas para planificar:

1. Elegir y configurar hosting para el frontend.
2. Alinear las cuentas de prueba del piloto Empresas y validar manualmente las pantallas ADMIN de permisos por módulo (PF-010).
3. Resolver la ausencia de ruta Almacén y las rutas del menú sin pantalla.
4. El usuario validó manualmente el piloto QUERY/WRITER/ADMIN en Empresas; todavía falta validar otros módulos cuando reciban RLS granular.
5. Confirmar si existe un proyecto Supabase separado para pruebas; en la cuenta consultada solo apareció Central y no se listaron ramas de desarrollo.
6. Decidir si se mantiene desactivada la protección de contraseñas filtradas y cómo atender alertas de rendimiento.
7. Cerrar documentalmente A-04 y revisar reglas pendientes de campañas, distribución, cierres y reportes.
8. Encontrar y validar una API estable para obtener la venta SUNAT del último día de cada mes.

Estos temas no constituyen autorización para modificar producción.

## Registro de trabajo aprobado

| ID | Resultado acordado | Prioridad | Estimación | Estado | Dependencias / bloqueo | Evidencia de cierre |
|---|---|---|---|---|---|---|
| R-01 | Revisar Centro de Costos, luego Campañas y luego Tipo de Cambio | 2026-10-28 | Hecho en parte | En curso | Centro de Costos y Campañas ajustados; escala visual aplicada a Tipo de Cambio. Falta registrar revisión funcional de Tipo de Cambio. | Commit `4db46a2` en GitHub; BRAIN actualizado |
| R-02 | Implementar catálogo de módulos, asignaciones QUERY/WRITER y piloto RLS para Empresas; renombrar READER a WRITER | 2026-10-31 | Incremental | Completado (piloto) | Usuario informó que las pruebas manuales salieron OK. La base muestra prueba 1 y prueba 3 como WRITER en EMPRESAS; prueba 2 está como rol QUERY, pero no tiene asignación al módulo. No extender hasta alinear esa matriz. | Migraciones Supabase `20261031040053`, `20261031040135`, `20261031040723`, `20261031050245`; build local aprobado 2026-10-31 |
| R-03 | Alinear las rutas de los nueve Maestros a ADMIN y al estado activo del módulo en catálogo | 2026-11-02 | Incremental | Integrado en GitHub main | Las rutas siguen siendo ADMIN-only. Build aprobado; prueba manual y publicación en hosting pendientes. | `src/App.jsx`; build Vite 11,773 módulos aprobado 2026-11-02; PR #63 |
| R-04 | Restringir lectura del catálogo de permisos a roles activos y validar RLS de perfiles/asignaciones/catálogos | 2026-11-02 | Puntual | Completado en Supabase | `usuarios`, `usuario_empresa`, `usuario_modulo` y `modulos` ya cumplían el alcance elegido. No se simuló sesión por rol. | Migración `20261102202432_restrict_permission_catalog_reads_to_active_users`; verificación `pg_policies` |
| R-05 | Simplificar roles globales y dejar Tipo de Cambio con valor inicial 1.000 editable manualmente | 2026-11-02 | Puntual | Completado en Supabase y local | API directa de SUNAT aún no identificada. Cambios frontend pendientes de integrar a GitHub `main`. | Migraciones `20261102205813` y `20261102213154`; Edge Function BCRP eliminada de Supabase; build local aprobado antes de los últimos cambios visuales |
| R-06 | Modularizar seis pantallas de maestros y reducir la carga inicial con `import()` dinámico para Excel y páginas diferidas | 2026-11-04 | Incremental | Build local aprobado; pendiente publicar en GitHub | No se ejecutaron pruebas unitarias, lint ni medición de red en navegador. El chunk de Supabase continúa en 332.09 KB y requiere medición de carga real si se desea optimizarlo después. | Build Vite 8.2.2: entrada 353.86 KB; `excelService` 331.07 KB diferido; sin advertencia >500 KB. `git diff --check` sin errores |
| R-07 | Completar y rediseñar Distribución mensual desde referencia visual multimes | 2026-11-05 | Incremental | Código local integrado en `main`; esquema/migraciones aplicados en Supabase; validación manual pendiente | Validar selector mínimo 2017, matriz mensual, edición, borrador, cierres independientes y reapertura ADMIN. Máximo 3 meses por rango. Importación/exportación Excel quedan como implementaciones futuras; no se muestra variedad ni se filtra por campaña. | Build local aprobado; consulta SQL confirmó 0.0000 % al centro excluido y 25.0000 % a los otros cuatro. Las 49 migraciones locales coinciden por versión con Supabase. |
| R-08 | Implementar Mov_Tareo para registrar horas trabajadas de maquinaria por centro de costo de inversión Campo, Vivero y LEVANTE | 2026-11-05 | Incremental | Importación acumulativa implementada en local/GitHub y backend desplegado; pendiente recarga integral y validación funcional | Probar carga anual por empresa, detectar ausencias y validar Pendientes con la data completa; no sobrescribir ni duplicar procesados. | Build local 2026-11-18 aprobado; 75 migraciones local/remoto alineadas; commit `fa129ca`. |
| R-09 | Crear vistas ADMIN para catálogos de Mano de Obra: Grupo Labor, Labor Final y Tipo de Jornal | Acordado 2026-11-17 | Incremental | Implementadas en local/GitHub; validación manual pendiente | Probar CRUD, filtros, cambio de estado, exportación y visualización de descripciones relacionadas. | Migraciones en Supabase; consulta SQL verificó filas, RLS, FK y triggers. Build 2026-11-18 aprobado; commit `fa129ca`. |
PF-010 está implementada e integrada en GitHub `main`; pendiente validar manualmente los flujos de catálogo y asignación, y publicar el frontend en hosting. La matriz de cuentas de prueba EMPRESAS sigue pendiente de alinear.

Mover al plan solo propuestas acordadas. Mantener su historial y estado en el archivo de propuestas.

## Trabajo en curso

El trabajo activo abarca **Mov_Tareo** y **Mov_MO**. La importación de Tareo tiene backend desplegado y reglas actualizadas; falta la recarga integral y validar pendientes/ausencias. En Mano de Obra, los catálogos, la vista, los formularios y los filtros separados están implementados; la relación de `cod_labor` con `Dim_Labor_Final` ya está corregida en Supabase. El usuario indicó que las vistas de actualización y creación están bien; falta la conformidad funcional completa.

### Pendientes después del cierre del 19 de noviembre de 2026

1. Revisar manualmente en navegador la búsqueda independiente por **Labor SCIRE** y **Labor final**, incluyendo `RCH 6500 - SECTORISTA DE CAMPO` y búsqueda por descripción final. El build pasó, pero no se hizo prueba visual/funcional con datos reales después del cambio.
2. Dar conformidad funcional completa a Mov_Tareo y Mov_MO, incluyendo edición, nuevo registro, estado, filtros, resumen y exportaciones.
3. Volver a cargar la data completa de Tareo y Mano de Obra para revisar el conjunto total; acordar el alcance antes de ejecutar y evitar duplicar registros ya procesados.
4. Diseñar e implementar la importación Excel de Mov_MO con identificación por empresa, año y mes, revisión de duplicados y flujo de pendientes, sin sobrescribir datos ya procesados.

- **CONFIRMADO — GitHub:** el código, las migraciones locales y la función actualizada se publicaron en `main` con el commit `c7211ff`; el BRAIN se publicó en `815c56b`. Esto no despliega el frontend a hosting.

### Actualización al 24 de noviembre de 2026

- **CONFIRMADO — Catálogos de Servicios:** vistas locales para Tipo de Cuenta, Cuenta Comparativo y Cuenta. Supabase Central tiene 11 tipos, 263 comparativos y 790 cuentas con RLS ADMIN-only; sus tres migraciones están aplicadas y presentes localmente.
- **CONFIRMADO — conteo de resultados:** se colocó a la izquierda de la paginación en los catálogos revisados; en Centro de Costos se integró junto a la paginación propia. Queda validación responsive/visual.
- **CONFIRMADO — filtro global de empresa:** se quitó duplicidad del selector donde empresa ya está controlada por el encabezado global.
- **PENDIENTE — calidad frontend:** no se ejecutaron build, pruebas ni validación visual manual hoy.
- **CONFIRMADO — GitHub:** el commit previo `f7c359d`, los cambios de catálogos/paginación y las actualizaciones del Brain están publicados en `main`; local y `origin/main` quedaron alineados al cerrar la jornada.


### Actualización al 3 de diciembre de 2026

- EN DESARROLLO — Servicios: vistas locales para Módulo, Proveedor y Mov_SPP; administración ADMIN-only según lo acordado. Falta revisión funcional integral.
- CONFIRMADO — Supabase Central tiene 110 migraciones y los 110 archivos locales coinciden por versión/nombre. El flujo Mov_SPP usa cabecera/detalle, procesamiento de 200 en 200 y bandejas procesado/proceso/pendiente.
- PENDIENTE — Validar carga/reanudación sin doble ejecución, cambio de estado de asiento, filtros, edición y eliminación permitida en Pendientes, exportaciones y conciliación de conteos con el archivo.
- PENDIENTE — Confirmar visualmente resumen: sumas activas, tipo de cuenta, estado/fechas y exportación.
- PENDIENTE — Conformidad funcional completa de Mov_Tareo y Mov_MO y reprocesar la carga integral acordada tras cerrar sus validaciones.
- PENDIENTE — Publicación del frontend en hosting; el push a main no la realiza.
