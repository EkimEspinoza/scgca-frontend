# BRAIN maestro de SCGCA Central

**Actualizado:** 2026-12-03
**Estado:** documento formal e índice del conocimiento consolidado del proyecto.
**Regla de actualización:** cuando el usuario diga **BRAIN OK**, incorporar los acuerdos y avances recientes en los archivos pertinentes. Actualizar todos los archivos afectados por un cambio, sin duplicar información innecesariamente.

## Navegación del BRAIN

- [Inventario de base de datos, políticas y guías de reconstrucción](BRAIN_SCGCA_Central/02_Inventario_Base_Datos.md)
- [Propuestas funcionales futuras](BRAIN_SCGCA_Central/03_Propuestas_Funcionales.md)
- [Plan de trabajo y seguimiento](BRAIN_SCGCA_Central/04_Plan_Trabajo.md)
- [Decisiones e incidencias](BRAIN_SCGCA_Central/05_Decisiones_Incidencias.md)
- [Pruebas y calidad](BRAIN_SCGCA_Central/06_Pruebas_Calidad.md)

## Acuerdos operativos del BRAIN

- Mantener separados hechos confirmados, propuestas, decisiones pendientes e historial.
- El inventario de cada tabla debe actualizarse al cambiar columnas, relaciones, políticas RLS, triggers u otros objetos asociados. Una tabla nueva recibe su ficha y su instrucción de reconstrucción.
- Una propuesta pasa al plan de trabajo cuando se acuerda realizarla; el estado, estimación y criterios se registran en los archivos correspondientes.
- No guardar secretos, tokens, claves privadas ni valores de .env.
- No considerar un cambio aprobado solo por estar documentado. Las acciones sobre producción requieren autorización específica.
- El documento principal resume visión, estado, arquitectura y acuerdos; el detalle vive en los archivos vinculados.

## 01. Identidad, visión y objetivos

SCGCA significa **Sistema Corporativo de Gestión de Costos Agrícolas**. Busca centralizar la administración, validación, procesamiento y análisis de costos de cuatro empresas agrícolas del Grupo Rotondo, reduciendo la dependencia de Excel y Power BI como puntos de procesamiento. Power BI seguirá siendo útil para análisis. Se contemplan importaciones desde Excel y futuras integraciones con SCIRE y XRAY.

Empresas comprendidas en el contexto del proyecto:

- Agrícola El Rancho SAC (RANCHO)
- Sociedad Agrícola Moche Norte SA (MOCHE NORTE)
- Maria Cecilia Rotondo Correa (MCR)
- Fundo Cantera SAC (CANTERA)

Indicadores previstos: costos acumulados, flujo mensual, costos por campaña y comparativos entre campañas y empresas, en soles, dólares y dólares por hectárea.

La dirección visual documentada favorece tarjetas, apariencia suave, filtros claros, estados visibles y mensajes que ayuden a corregir errores. Es una guía de diseño, no una evaluación completa de la interfaz.

## 02. Estado general

### Verificado al 27 de octubre de 2026

- Los archivos versionados locales y GitHub están alineados en main, commit b1f2a5d10777f1be95739ee52fb23e508e77ea01 (2026-10-27).
- Los cinco cambios locales de tablas y paginación se publicaron en el commit 5bb8e29 y se integraron en el [PR #61](https://github.com/EkimEspinoza/scgca-frontend/pull/61).
- El 2026-10-27 se subió el commit b1f2a5d con cambios de revalidación de AuthContext y patrón responsive para Empresas, Comparativos, Etapas de Costo, Tipos de Centro de Costo, Tipos de Maquinaria y Variedades. Incluye filtro por estado, conteo de resultados y switch con confirmación; desactivar conserva el registro.
- El cambio anterior es de frontend y servicios sobre el campo `estado` ya existente; no modificó el esquema de Supabase.
- Repositorio local: C:\Users\cespinoza\scgca-frontend.
- Supabase Central está activo en us-east-1, PostgreSQL 17.6.
- Las 32 migraciones locales coinciden por versión con las 32 registradas en Supabase.
- Las Edge Functions desplegadas verificadas son crear-usuario v9 y actualizar-usuario v3. consultar-tipo-cambio-bcrp fue retirada de Supabase y del repositorio.
- El frontend aún no está publicado en ningún hosting. GitHub contiene el código; Supabase provee la base de datos y la autenticación. Falta elegir y configurar el servicio que publicará la interfaz.
- El usuario quiere primero ordenar el contexto. Todavía no se ha acordado un plan de trabajo nuevo.

### Avances verificados al 28 de octubre de 2026

- Los cambios de esta jornada se publicaron en GitHub en `main`, commit `4db46a2` (`Compacta campañas, centros de costo y maestros`). El código quedó alineado con `origin/main` al terminar el envío.
- Campañas y Centro de Costos recibieron ajustes de escala y presentación responsive. Campañas incorpora búsqueda por campaña/empresa/centro de costo y confirmación al cambiar estado. Centro de Costos replica la escala visual de Campañas e incluye confirmación al cambiar estado. Desactivar conserva los registros.
- Al crear una campaña se muestra la última campaña del Centro de Costo con sus cierres operativo y CTB; los inicios sugeridos son el día siguiente a cada cierre. Si no hay campaña previa, el formulario conserva el flujo de nueva campaña. Cambio de frontend; no modificó el esquema de Supabase.
- Se reutilizó la escala compacta de Campañas en los siete módulos de Maestros: Empresa, Comparativos, Etapas de Costo, Tipos de Centro de Costo, Tipos de Maquinaria, Variedades y Tipo de Cambio. También se compactó la navegación lateral.
- `npm run build` pasó el 2026-10-28 (Vite transformó 11,769 módulos). `git diff --check` pasó. No se ejecutaron pruebas unitarias ni revisión visual completa en navegador.
- El envío a GitHub no publica la aplicación en un hosting ni desplegó cambios en Supabase.

### Avances verificados al 31 de octubre de 2026

- Se acordó el modelo granular por módulo: `QUERY` puede consultar y exportar; `WRITER` puede consultar, exportar, crear, actualizar y activar/desactivar; `ADMIN` conserva control total y es el único nivel que puede eliminar.
- En Supabase Central se crearon `public.modulos` y `public.usuario_modulo`, con RLS; solo ADMIN autenticado y activo administra el catálogo y las asignaciones. Se cargó un catálogo inicial de 11 módulos.
- Se implementó el piloto RLS para Empresas. Lectura requiere asignación al módulo y vínculo con la empresa; WRITER puede crear y actualizar; eliminar queda reservado a ADMIN.
- `READER` fue renombrado a `WRITER` en el rol global y en el nivel de módulo, manteniendo las asignaciones existentes. Cambios de esquema aplicados a Supabase Central.
- El usuario informó que probó el piloto en la interfaz y que todo quedó OK. La prueba manual se registra como reportada por el usuario; el asistente verificó las políticas/estructura SQL y que el build local compilara.
- Asignaciones observadas después del cambio: prueba 1 y prueba 3 tienen WRITER en Empresas; prueba 2 conserva rol global QUERY, pero no tiene asignación a Empresas. Este estado difiere del escenario que se esperaba y requiere decisión antes de seguir probando con prueba 2.
- Aún no hay interfaz para asignar módulos y niveles; por ahora se administran directamente en Supabase. Crear esa pantalla ADMIN es una propuesta de siguiente paso, todavía no aprobada ni iniciada.
- `npm run build` aprobó el 2026-10-31. Los cambios de frontend y migraciones RBAC están locales, sin commit/push ni publicación de frontend.

### Avances verificados al 2 de noviembre de 2026

- Las nueve rutas del grupo Maestros (Campañas, Centro de Costos, Comparativos, Empresas, Etapa de Costo Inversión, Tipos de Centro de Costo, Tipos de Maquinaria, Variedades y Tipo Cambio) requieren ADMIN y comprueban que su código de módulo esté activo en `public.modulos`. El nivel QUERY usado como mínimo de módulo no habilita la ruta a usuarios QUERY: el requisito ADMIN sigue siendo obligatorio.
- En las nueve tablas de Maestros, Supabase mantiene lectura para usuarios con perfil y permiso activos; Empresas, Campañas y Centro de Costos además limitan la lectura no ADMIN a empresas asignadas activamente. INSERT/UPDATE/DELETE están bajo ADMIN.
- Se confirmó que `usuarios` permite leer el perfil propio y ADMIN puede leer todos; `usuario_empresa` limita la lectura del usuario a sus asignaciones activas; `usuario_modulo` permite leer las asignaciones propias y ADMIN ve todas. Las escrituras están restringidas a ADMIN o a la Edge Function de usuarios con validación de ADMIN.
- En `public.modulos`, usuarios activos pueden leer solo módulos activos y ADMIN puede leer y administrar todo. En `public.permiso`, se restringió SELECT: usuarios activos ven permisos activos y ADMIN ve también los inactivos. El catálogo de permisos sigue sin escritura directa por Data API; sus cambios se controlan con migraciones.
- La migración `20261102202432_restrict_permission_catalog_reads_to_active_users` se aplicó a Supabase Central. Se verificó el resultado consultando `pg_policies`; no se hizo una prueba de sesión real con cada rol.
- Las rutas y pantallas de ADMIN para **Módulos** y **Permisos** están integradas en GitHub `main` mediante PR #63 (`/modulos`, `/permisos`). `npm run build` aprobó el 2026-11-02 (Vite transformó 11,773 módulos). No se hizo prueba manual de esas pantallas ni despliegue del frontend a hosting.
- Se simplificó el rol global a `ADMIN` y `USUARIO`; `QUERY` y `WRITER` quedan exclusivamente como niveles de `usuario_modulo`. La migración `20261102205813_simplify_global_user_roles` aparece aplicada en Supabase.
- Tipo de Cambio usa ahora precisión de tres decimales (`numeric(10,3)`), aplicada con `20261102213154_tipo_cambio_tres_decimales`. La Edge Function `consultar-tipo-cambio-bcrp` fue retirada de Supabase y del repositorio. El formulario propone `1.000` y el ADMIN debe reemplazarlo manualmente por la venta oficial SUNAT del último día del mes; encontrar una API estable de SUNAT sigue pendiente.
- A la fecha, las 42 migraciones locales coinciden con las 42 registradas en Supabase. Las funciones desplegadas verificadas son `crear-usuario` v9 y `actualizar-usuario` v3.
- Se añadieron exportaciones a Excel para Variedades, Tipos de Maquinaria, Tipos de Centro de Costo, Etapas de Costo, Empresas y Comparativos. Exportan los resultados de los filtros activos; el botón queda junto a la acción de creación cuando aplica.
- Los cambios de exportación se publicaron en GitHub `main` en el commit `0cfa0c0` (`feat: add Excel exports to master data`). La primera ejecución de CI encontró una prueba huérfana de la función ya retirada, que aún importaba `authorization.js`.
- Se eliminó `supabase/functions/consultar-tipo-cambio-bcrp/authorization.test.js`, la última referencia ejecutable a esa función, y se publicó en `main` el commit `c03dd32` (`chore: remove test for retired exchange function`). El CI de ese commit terminó en éxito: pruebas, lint y build aprobados. Ejecución: [GitHub Actions](https://github.com/EkimEspinoza/scgca-frontend/actions/runs/41539595160).
- `npm run build` local también aprobó. Vite informó que el bundle principal supera 500 KB minificado; es una advertencia de tamaño, no un fallo. No se encontró workflow de despliegue frontend en el repositorio; el push a `main` no confirma publicación en hosting.

### Avances verificados al 3 de noviembre de 2026

- Se consolidó la personalización visual en dos temas completos: claro y oscuro. El tema del usuario se guarda en `user_metadata.app_theme` de Supabase Auth; la selección se controla desde el switch inferior del sidebar. La transición circular empieza en el clic y calcula el radio para cubrir la ventana.
- Los temas claro y oscuro usan superficies con efecto glass; el tema de alto contraste y el catálogo de colores independientes se retiraron. No se requirieron cambios de esquema, migraciones ni Edge Functions para esta preferencia de Auth.
- Se corrigió la prioridad de estilos de las barras de color por empresa en las tablas de Centro de Costos y Campañas.
- Los cambios se integraron en GitHub `main` el 2026-11-03 en `09de31a` (`feat: permitir temas claro y oscuro personalizables`). `npm test` aprobó 65/65 pruebas; `npm run lint` terminó con código 0 y advertencias no bloqueantes; `npm run build` aprobó con 11,774 módulos transformados y la advertencia no bloqueante de bundle principal superior a 500 KB minificado.
- El build midió el bundle JavaScript principal en 736.44 KB minificado y 230.36 KB comprimido con gzip. Se registra como oportunidad de optimización de código mediante división de código (*code splitting*) y carga diferida (*lazy loading*). Los 500 KB son el umbral de advertencia configurado en Vite, no un límite obligatorio ni un requisito de aceptación.
- La verificación de Supabase Central confirmó 42 migraciones locales y 42 remotas con las mismas versiones. Las Edge Functions siguen alineadas: `crear-usuario` v9 y `actualizar-usuario` v3. El repositorio no tiene despliegue automático del frontend; publicar el código en GitHub no publica la interfaz.

### Avances verificados al 4 de noviembre de 2026

- Se refactorizaron localmente Empresa, Comparativos, Etapas de Costo, Tipos de Centro de Costo, Tipos de Maquinaria y Variedades: cada página coordina componentes de filtros, tabla y formulario; la lógica de datos, formularios y acciones quedó en hooks. Las pantallas usan tokens semánticos del tema en lugar de ramificaciones por tema para varios colores.
- Campañas y Centro de Costos, además de Usuarios, Catálogo de Módulos y Permisos por Módulo, se ubicaron bajo `src/pages/maestros` o `src/pages/accesos`. Se actualizaron las rutas de `App.jsx` y las importaciones relativas internas para reflejar las ubicaciones nuevas.
- Se difirió la importación de `excelService` en los hooks de los maestros: `xlsx` se descarga solo cuando se solicita exportar. Campañas y Centro de Costos ya tenían exportación dinámica. Etapas de Costo y Tipo de Cambio ahora también se cargan bajo demanda desde `App.jsx`.
- `npm run build` pasó el 2026-11-04 con Vite 8.2.2 y 11,798 módulos transformados. El chunk de entrada pasó de 738.90 KB minificados (231.30 KB gzip) a 353.86 KB (108.65 KB gzip); `excelService` quedó en un chunk diferido de 331.07 KB (107.71 KB gzip). No hubo advertencia de chunk superior a 500 KB. Supabase quedó en un chunk separado de 332.09 KB (90.88 KB gzip); no se midió la transferencia real del navegador.
- `git diff --check` terminó sin errores; informó advertencias LF/CRLF en archivos modificados. No se ejecutaron pruebas unitarias ni lint. Los cambios están locales y sin commit; estas modularizaciones no modificaron Supabase ni se publicó el frontend. Distribución sí recibió cambios en Supabase. GitHub no está confirmado como alineado.

### Distribución mensual — estado al 5 de noviembre de 2026

- Reglas confirmadas: un registro por empresa y centro de costo; COD_CC_Dist es el código local y Cod_CC_PK_Dist identifica el centro global. PORCENTAJE es el dato contable referencial y suma 100 % por empresa/mes. FECHA es fin de mes. Num_Hec proviene de centros LEVANTE con campaña operativa en la fecha. Porcentaje_Hec es la participación de hectáreas de cada centro sobre el total elegible de su empresa y mes; si PORCENTAJE = 0, el centro queda fuera del cálculo de Porcentaje_Hec y recibe 0.0000 %. Los restantes centros reparten 100.0000 % por hectáreas. Se guarda como fracción a cuatro decimales con redondeo determinista.
- Datos cargados: Dim_PorcentajeDist contiene 1,950 filas entre enero de 2017 y octubre de 2026, en 471 grupos empresa/mes. Ambos porcentajes suman 1.0000 en todos los grupos verificados al 2026-11-05.
- Supabase: distribucion_mes guarda estado por empresa/mes y distribucion_evento lleva la bitácora; no duplican los datos de distribución. Las tres tablas tienen RLS. Usuarios consultan su empresa asignada y ADMIN puede ver todas; el flujo de escritura usa RPC.
- Los RPC de listar empresas, vista previa, guardar/cerrar y reabrir están desplegados. La migración `20261105205941_porcentaje_hec_excluye_porcentaje_cero` actualizó `previsualizar_distribucion_mes`; una consulta SQL del ejemplo con cinco centros confirmó 0.0000 % para el centro con PORCENTAJE 0 y 25.0000 % para cada uno de los otros cuatro. Los meses cerrados mantienen su snapshot; el recálculo ocurre en meses abiertos o al reabrir.
- La interfaz multimes existe localmente: rango desde enero de 2017, máximo tres meses, hectáreas independientes por cada mes, subtotal y validación en línea, cierre individual por mes, y reapertura ADMIN del mes y los posteriores de la empresa. Solo muestra COD_CC_PK_Dist y descripción como columnas fijas; no muestra COD_CC_Dist ni Nº. La edición muestra porcentaje como 0–100 % y recalcula Porcentaje_Hec inmediatamente al poner PORCENTAJE en 0.
- La interfaz no incluye importación/exportación Excel, ambas quedan como implementaciones futuras. No se requiere mostrar Variedad. No hay selector de campaña: Num_Hec se calcula automáticamente con todas las campañas operativas en la fecha de cada mes; no se filtrará por campaña.
- El mínimo de enero de 2017 se pasa a los inputs nativos mediante `slotProps.htmlInput` (MUI 9); el selector visual del navegador no se pudo comprobar tras un fallo de inicialización de la herramienta CUA. Compilación local aprobada después de los últimos cambios; no se probaron en navegador guardado, cierres ni reaperturas.
- Alineación completada el 2026-11-05: GitHub `main`, local y Supabase comparten el estado de Distribución; Supabase y local registran 49 versiones de migración. Los SQL históricos locales se reconciliaron con las versiones ya aplicadas; no se reaplicaron migraciones en producción. El frontend quedó integrado en GitHub `main`; no se hizo despliegue a hosting.

### Mov_Tareo — estado verificado al 12 de noviembre de 2026

- Se implementaron el acceso bajo el grupo **Tareos** con icono de reloj, pestañas **Cargados** y **Pendientes**, búsqueda por número/centro, rango de fechas, tabla y edición de Cargados. La observación fuente se presenta en su propia columna; el formulario identifica `estado` como **Estado** y oculta los controles incrementales en campos numéricos.
- La edición resuelve los códigos local/global de centro operativo y maquinaria y exige campaña vigente si el centro es de tipo LEVANTE. La regla ya acordada para una carga/importación de historial distingue la vigencia en la fecha del tareo del estado actual del centro.
- Supabase tiene `mov_tareo` (válidos), `mov_tareo_pendiente` (observaciones por resolver) y `mov_tareo_historial` (auditoría de cambios). Las tres tablas tienen RLS; MOV_TAREO usa niveles QUERY/WRITER y acceso por empresa, con ADMIN global. El historial es de lectura autorizada y se llena desde un trigger.
- Para las filas nuevas, las causas base de Pendientes son maquinaria inexistente, centro de costo inexistente, campaña no vigente en la fecha del tareo y hora cero. La aceptación de un centro actualmente inactivo depende de la fase de carga: durante el backfill histórico desde 2017, una campaña que cubra `FECHA_TAREO` prueba actividad en esa fecha y permite Cargados; si no hay campaña vigente, va a Pendientes. Tras completar el historial, centro inactivo pasa a Pendientes. Maquinaria existente inactiva sigue aceptándose.
- Triggers revalidan automáticamente pendientes al crear/actualizar centros o campañas y promueven los válidos a `mov_tareo`.
- **Importación Excel de Mov_Tareo — reglas acordadas, aún no implementadas:** se cargará por empresa en archivos acumulativos del año (por ejemplo, enero–octubre y después enero–noviembre). La clave de idempotencia es `(id_empresa, nro_parte)` porque `NRO_PARTE` es único dentro de cada empresa. Una clave ya registrada no se vuelve a insertar, actualizar ni notificar por diferencias de origen; se conservan cambios asignados desde la aplicación, incluida Etapa de Costo.
- Al comparar el archivo acumulativo con lo previamente cargado, un `NRO_PARTE` que ya no aparece genera una observación para revisión. El usuario decidirá pasarlo a inactivo; debe conservarse el registro histórico, sin borrado físico. Si una observación no se puede levantar, el registro también puede inactivarse. Un centro faltante se resuelve creando el centro; una campaña ausente para la fecha se resuelve creando o ampliando la campaña. Después de corregir maestros/campañas, la revalidación automática puede promover las filas válidas.
- En la primera revalidación, 62 filas pasaron de Pendientes a Cargados. Consulta de Supabase del 2026-11-12 verificó 3,678 cargados, 0 pendientes y 0 eventos de auditoría manual.
- La paginación fue reservada en el pie de la tabla (`flexShrink: 0`) para evitar que la tabla la recorte. El ajuste de frontend requiere compilación y confirmación visual en navegador.
- **Ajustes de interfaz posteriores, 2026-11-12 (locales):** se añadió segmentación por año desde 2017 hasta el actual, con opción para ver todos los años; al consultar todas las empresas, se muestra el nombre comercial de `Dim_Empresa` en vez del ID. El formulario de edición obtiene las etapas activas desde `Dim_Etapa_Costo`. Las pestañas Cargados/Pendientes se alinearon con el título y los filtros ocupan una fila completa. La búsqueda no repite el texto como chip; el buscador conserva su icono de limpiar y se añadió una acción para limpiar filtros. Empresa, Fecha y Acciones quedan fijas con fondos opacos; encabezados y hover de fila también son opacos. No se modificaron reglas de negocio ni esquema Supabase. Build Vite y `git diff --check` aprobaron; estos cambios permanecen locales y no se publicaron en GitHub.
- El botón **Cargar Excel** de esta interfaz solo permite elegir el archivo y avisa que la importación aún no está implementada; todavía no procesa ni guarda datos.
- Sincronización terminada el 2026-11-12: Mov_Tareo se publicó en GitHub `main` con `dabf949` (`feat: add Mov Tareo module`); el mismo commit quedó en local. Supabase y local tienen las mismas 57 versiones de migración. El push no publica el frontend en hosting.

### Avances locales al 14 de noviembre de 2026

- **CONFIRMADO — Etapa en Mov_Tareo:** los valores de `etapa_tareo` se resuelven contra `Dim_Etapa_Costo` mediante `cod_etapa` para mostrar la descripción. El catálogo solo se solicita cuando la página contiene al menos una etapa no vacía; una celda vacía muestra un guion sin consultar el catálogo. La columna origen sigue siendo texto y no se añadió una FK ni hubo cambios de esquema.
- **EN DESARROLLO — Diseño común:** se extendió el lenguaje visual de Mov_Tareo al resto de módulos. Tablas usan estilos comunes para superficies, encabezados, divisores, hover y paginación; las densidades especiales de Tareo y Distribución se conservan. `PageHeader` ya se comparte en módulos y los encabezados que eran propios se migraron al componente común. Los paneles de filtros comparten altura de controles, borde, radio, espaciado y color verde para iconos activos de limpieza; los filtros deshabilitados quedan atenuados.
- **EN DESARROLLO — Espaciado de filtros:** se eliminó el padding interno duplicado de las filas de filtros. Comparativos quedó con una separación de 12 px entre filtros y tabla, igual al ritmo vertical de Mov_Tareo. Falta aplicar y revisar el mismo espaciado en los demás módulos que aún tengan una separación distinta.
- Build de producción aprobado el 2026-11-14 (Vite 8.2.2, 11,807 módulos transformados) y `git diff --check` sin errores de whitespace; solo reportó avisos de conversión LF/CRLF. No se ejecutaron pruebas unitarias, lint ni revisión visual en navegador.
- Los ajustes de interfaz están solo en el árbol local de trabajo y no se han publicado en GitHub. No se hicieron cambios de Supabase. La compilación no equivale a prueba visual ni a despliegue.

### Pendientes vigentes al 14 de noviembre

- Alinear, según instrucción del usuario, las asignaciones de prueba: la base muestra prueba 1 WRITER, prueba 3 WRITER y prueba 2 sin asignación a Empresas.
- Probar manualmente las pantallas ADMIN de Módulos y Permisos y sus flujos de asignación; el build solo verifica compilación.
- Implementar la importación acumulativa de Excel para Mov_Tareo según las reglas acordadas: deduplicar por empresa/NRO_PARTE sin sobrescribir datos existentes, validar filas nuevas, detectar NRO_PARTE ausentes en el acumulado, permitir inactivarlos con historial y aplicar la regla por fases para centros inactivos/campañas.
- Completar la interfaz para resolver Pendientes y verificar su promoción automática al corregirse una observación.
- Mostrar/consultar el historial de cambios manuales de registros cargados.
- Confirmar manualmente en navegador que la paginación de Mov_Tareo se muestra y navega correctamente.
- Replicar y revisar el espaciado compacto entre filtros y tabla en los demás módulos donde todavía difiera del patrón de Mov_Tareo.
- Revisar el filtrado por fechas/año de Mov_Tareo: el selector inicia visualmente en el año actual, pero las fechas iniciales permanecen vacías, así que la primera consulta no queda limitada a ese año. Corregir y verificar este comportamiento. Evaluar como propuesta de interfaz tarjetas mensuales que resuman el estado de cada mes del año; antes de implementarlas, definir qué estados mostrarán y cómo se relacionan con los registros cargados/pendientes.
- Revisar si QUERY/WRITER globales seguirán siendo necesarios cuando las asignaciones por módulo estén completas.
- Validar visualmente Distribución en navegador; probar carga/guardado, cierre mensual, reapertura ADMIN y validaciones por rol.
- La importación y exportación Excel de Distribución quedan registradas como implementaciones futuras. No se mostrará Variedad y las campañas no filtrarán hectáreas.
- El diagrama visual de tablas en Supabase sigue sin ordenarse; la conexión SQL no permite mover las tarjetas y la herramienta de navegador no inició.
- Encontrar una API estable para obtener directamente de SUNAT la venta del último día de cada mes; hasta entonces el Tipo de Cambio se ingresa manualmente.
- Siguen abiertas alertas de Advisors y preguntas de auditoría.
- No se toma como vigente ningún porcentaje histórico de avance (30%, 55% o 58%).

### Avances verificados al 17 de noviembre de 2026

- Supabase Central verificó `Dim_GrupoLabor` (11 filas), `Dim_Labor_Final` (143 filas) y `Dim_TipoJornal` (3 filas). Las tres tienen RLS ADMIN-only y trigger para actualizar `updated_at`; `Dim_Labor_Final` referencia Grupo Labor y Tipo de Jornal.
- La migración `20261118001519_dim_tipo_jornal_admin_catalog` está registrada en Supabase. Su sello horario UTC corresponde al 17 de noviembre en Lima.
- En el frontend local se añadieron la vista `/tipo-jornal` al grupo Mano de Obra, CRUD/filtros/exportación Excel y acceso solo ADMIN. Labor Final muestra las descripciones de sus catálogos relacionados.
- Los cambios de Mano de Obra están locales, sin commit/push. No se ejecutó build ni prueba manual de las vistas. La importación integral de Mov. Tareo también sigue pendiente de verificación.

## 03. Módulos y reglas del negocio

### Módulos identificados

En el código: login, cambio de contraseña, Dashboard, Usuarios, Empresas, Variedades, Tipos de Centro de Costo, Tipos de Maquinaria, Etapas de Costo, Tipo de Cambio, Campañas, Comparativos, Centro de Costos, Distribución, Mov. Tareo y Mano de Obra (Grupo Labor, Labor Final y Tipo de Jornal).

En los requisitos también aparecen Almacén, importación de Excel, Distribución mensual, reportes y Power BI. SCIRE y XRAY son integraciones futuras.

### Centros de costo

- Cada Centro de Costo pertenece permanentemente a una variedad.
- No cambiar la regla histórica de cod_cc_pk sin un caso comprobado.
- Los filtros dependen de empresa, estado y tipo; mostrar maquinaria, comparativo o variedad según corresponda.
- Para la importación de Mov_Tareo, las validaciones acordadas son las registradas en el estado del módulo y R-08: centro/maquinaria inexistentes, campaña sin vigencia en la fecha y hora cero; el estado inactivo del centro se evalúa por fase histórica/operativa. No hay una regla independiente confirmada para bloquear por variedad inactiva.

### Campañas y hectáreas

- La documentación establece fechas inclusivas y prohíbe solapamientos para un mismo Centro de Costo. La base contiene validaciones relacionadas; su cobertura funcional completa requiere confirmación.
- La base tiene una restricción de hectáreas positivas para campañas. El documento histórico enfoca la regla en LEVANTE; confirmar el alcance funcional exacto.
- Se pidió mostrar la fecha de cierre de la campaña anterior al crear una campaña nueva.
- La bitácora indica que se eliminó manualmente una campaña duplicada el 2026-10-20. No asumir duplicados actuales sin consultar la base.

### Distribución mensual

Las reglas acordadas y el estado técnico vigente se detallan arriba en “Distribución mensual — estado al 5 de noviembre de 2026”. El esquema/RPC y la interfaz multimes compacta están implementados; la regla de excluir centros con PORCENTAJE = 0 está en Supabase. Importación/exportación Excel son futuras; no se muestra variedad ni se filtra por campaña.
### Tipo de cambio

- El valor requerido es la **venta SUNAT del último día calendario del mes**. El usuario confirmó como referencias julio de 2026: 3.399; agosto: 3.356; septiembre: 3.450.
- No hay una API pública de SUNAT documentada y comprobada como estable para la integración. La automatización queda pendiente; no usar otra fuente como sustituto silencioso.
- Hasta resolverlo, el formulario del siguiente período inicia en 1.000 y permite ingresar manualmente el valor oficial antes de confirmar y guardar.
- La Edge Function `consultar-tipo-cambio-bcrp` fue eliminada de Supabase y su código local se retiró. Funciones desplegadas verificadas: `crear-usuario` v9 y `actualizar-usuario` v3.

## 04. Arquitectura y estado técnico

### Stack

- Frontend: React, Vite y JavaScript; interfaz con Material UI.
- Datos y acceso: Supabase Database, Auth, PostgreSQL, RLS, RPC y Edge Functions.
- Análisis: Power BI. Integraciones futuras: SCIRE y XRAY.

### Tablas vistas en public

Inventario inicial de 12 tablas: permiso, usuarios, Dim_Empresa, usuario_empresa, Dim_TipoCC, dim_tipo_maq, dim_comparativo, dim_variedad, dim_centro_costo, Dim_Campana, Dim_Etapa_Costo y TipoCambio. Se añadieron modulos, usuario_modulo, tres tablas de Distribución y tres de Mov_Tareo (20 tablas conocidas en public; falta una inspección integral nueva del catálogo).

RLS estaba habilitado en las 12 tablas originales observadas; luego se verificó en Distribución y Mov_Tareo. No es una auditoría integral nueva de las 20 tablas. PostgreSQL reporta versión 17.6.

### Migraciones y funciones

- Al 2026-11-12 Supabase registra 57 migraciones y local contiene 57 archivos con versiones coincidentes. Ocho migraciones de Mov_Tareo ya están aplicadas. Local `main` y GitHub `origin/main` quedaron alineados en `dabf949`. No se desplegó el frontend a hosting.
- Edge Functions desplegadas y contrastadas: `crear-usuario` v9 y `actualizar-usuario` v3. `consultar-tipo-cambio-bcrp` fue eliminada.
- Las funciones de usuarios tienen verify_jwt=false, pero usan middleware withSupabase({ auth: "user" }) y comprueban identidad y ADMIN activo antes de usar privilegios administrativos.
- La migración 20261021222143_a03_restringir_privilegios_secuencias_public.sql está en local y en el historial remoto.
- La migración 20261014100000_serializar_validacion_campanas_centros_costo consta como aplicada. Su encabezado histórico decía que era una propuesta. La auditoría A-04 explica que una migración posterior endureció el search_path de validar_campana(); falta cierre documental integral.

## 05. Seguridad, permisos y auditoría

### Roles y controles

- **Modelo actualizado al 2026-11-02:** roles globales `ADMIN` y `USUARIO`. ADMIN tiene control total y es el único que puede eliminar. `QUERY` y `WRITER` son niveles independientes por módulo: QUERY consulta y exporta; WRITER puede además crear, actualizar y activar/desactivar, sin eliminar.
- Se implementaron `modulos` y `usuario_modulo`, con niveles por módulo QUERY/WRITER. El piloto de control RLS granular por asignación está implementado para Empresas; los demás maestros conservan lectura para perfiles activos y escritura ADMIN-only, sin exigir asignación granular para consultar sus datos.
- ALMACEN y CONSULTA corresponden a una propuesta anterior, no a los nombres vigentes del modelo acordado.
- Las interfaces ADMIN para catálogo de módulos y permisos por usuario existen en el código local (`/modulos`, `/permisos`); build aprobado, prueba manual y despliegue pendientes.
- La documentación decía que usuarios básicos estaban limitados a una empresa; la base actual soporta relaciones mediante usuario_empresa. Confirmar la regla vigente.
- AuthContext inicia y cierra sesión con Supabase Auth, carga el perfil desde public.usuarios y comprueba que usuario, perfil y permiso estén activos.
- Dashboard requiere usuario activo; las rutas de administración observadas están restringidas a ADMIN.
- El menú muestra Reportes sin permiso específico pero no se encontró /reportes; Configuración aparece para ADMIN pero no se encontró /configuracion. No existe ruta /almacen aunque está prevista para ALMACEN.
- Los hallazgos de rutas son de revisión estática; no se probaron con sesiones reales por rol.

### Acceso a datos y alertas actuales

- No se encontraron permisos directos de tabla para anon en el resumen consultado.
- La fotografía anterior cubría 12 tablas; se añadieron dos tablas públicas con RLS y grants a authenticated, limitadas por políticas a usuarios activos y administración ADMIN.
- En `Dim_Empresa`, la lectura granular requiere módulo EMPRESAS y empresa asignada; WRITER inserta y actualiza; DELETE solo ADMIN. Ver delta en el inventario DB.
- Security Advisor informa que la protección de contraseñas filtradas está desactivada; las notas la registran como decisión/riesgo aceptado.
- Performance Advisor informa dos claves foráneas sin índice de cobertura: Dim_Campana hacia Centro de Costo y usuarios hacia permiso.
- También informa SELECT permisivos superpuestos en Dim_Empresa, dim_centro_costo, usuario_empresa y usuarios.
- No cambiar los privilegios predeterminados de supabase_admin. No quitar políticas ni crear índices automáticamente.
- No crear usuarios/invitaciones reales de prueba en producción sin una estrategia segura.
- No crear ramas Supabase con coste adicional ni recursos de pago sin aprobación.

### Hallazgos A-01 a A-07

Los datos de producción citados abajo tienen cortes históricos; no todas las pruebas se repitieron el 27 de octubre.

| ID | Estado conocido | Nota |
|---|---|---|
| A-01 Registro/Auth | Validado históricamente el 21 de octubre | Se registró el registro público desactivado y una invitación administrativa exitosa con crear-usuario v9. No hubo prueba negativa independiente de registro público. |
| A-02 Campaña duplicada | Historial; estado actual no verificado | El Word anotó filas similares 3166 y 31661. Otra nota registra que el usuario eliminó manualmente un duplicado el 20 de octubre. No asumir duplicados actuales ni borrar datos sin revisar referencias. |
| A-03 Privilegios de secuencias | Migración presente y aplicada | La migración está en local y en el historial remoto. No se reconsultó cada ACL de secuencia en la revisión más reciente. |
| A-04 Encabezado de migración | Reconciliación técnica explicada | La migración 20261014100000 está aplicada; su encabezado quedó obsoleto. Falta cierre documental integral. |
| A-05 Edge Functions | Fuentes alineadas | Versiones desplegadas coinciden con local: v9, v3 y v15. Faltan pruebas HTTP independientes por rol para las funciones de usuarios. |
| A-06 SELECT propio | Decisión pendiente | Se señaló históricamente que la política del propio usuario no exigía estado activo. No cambiar sin confirmar el requisito y evaluar impacto. |
| A-07 Rendimiento y políticas | Alertas vigentes | Dos avisos de claves foráneas sin índice y SELECT superpuestos en cuatro tablas. No cambiar automáticamente. |

La auditoría histórica reportó RLS habilitado en las 12 tablas examinadas, ocho triggers habilitados y ausencia de ciertas clases de registros huérfanos en el alcance consultado. No constituye una auditoría integral actual.

## 06. GitHub, código y despliegues

- Repositorio: [EkimEspinoza/scgca-frontend](https://github.com/EkimEspinoza/scgca-frontend).
- Repositorio local: C:\Users\cespinoza\scgca-frontend.
- La rama local main quedó igual a origin/main en debd997388d1a00aeba636aa0e2a39b4245b4cbd.
- PR #61 integró cinco cambios de tablas/paginación mediante commit 5bb8e29.
- `cambios-locales.patch` sigue como archivo local sin seguimiento. Se comprobó que el patch no aplica al estado actual del código; se dejó fuera del commit b1f2a5d.
- El repositorio tiene flujo de calidad para pruebas, lint y build; no se encontró flujo de despliegue frontend.
- La web no está publicada en ningún hosting. Para desplegarla hay que elegir servicio, conectar main, configurar variables de Supabase y definir URLs de Auth.
- Integrar código en GitHub no equivale a desplegarlo en Supabase ni a publicar la web.
- PR #55 integró la corrección de autorización BCRP y v15 está desplegada. Referencias viejas a PR #1–#4, #52 y Edge Functions v8/v2 pertenecen a cortes anteriores.
- Al 2026-10-31 hay cambios locales de frontend RBAC y migraciones `20261031004412`, `20261031040115`, `20261031040644` y `20261031050154`; no se reportó commit/push ni publicación de frontend.
- Para el commit b1f2a5d se comprobó `git diff --check`; no se ejecutaron npm test, lint ni build ni una revisión visual en navegador.

## Convención BRAIN OK

BRAIN OK significa consolidar los acuerdos y avances acumulados hasta ese momento. Revisar qué archivos resultan afectados: por ejemplo, cambios de esquema actualizan inventario y posiblemente decisiones, plan y pruebas; una nueva propuesta actualiza su registro; pruebas ejecutadas actualizan calidad y el estado principal si cambia. Anotar fecha, evidencia y pendientes. No declarar como realizado lo que solo está propuesto o no verificado.

### Estado verificado al 16 de noviembre de 2026

- **CONFIRMADO — UI global:** se consolidaron estilos compartidos de filtros, acciones, iconos verdes de limpieza, encabezados, tablas, paginación y temas claro/oscuro en los módulos. En Mov_Tareo, Empresa, Fecha y Acciones mantienen fondos opacos al desplazarse y sus encabezados quedan por encima de las celdas fijas. El usuario confirmó el último ajuste visual.
- **CONFIRMADO — build local:** `npm run build` aprobado con Vite 8.2.2 y 11,809 módulos transformados. `git diff --check` no encontró errores de whitespace; reportó avisos habituales LF/CRLF. No se ejecutaron pruebas unitarias, lint ni revisión visual manual adicional.
- **CONFIRMADO — Supabase:** proyecto Central `ajzmheqoanihdujmgbhv`, con 59 migraciones registradas. Las 59 versiones coinciden con los archivos locales; el archivo de importación segura se renombró a `20261112233959_mov_tareo_importacion_segura.sql`. No se reaplicaron migraciones.
- **CONFIRMADO — Git:** al iniciar, local `main` y `origin/main` estaban en `6c8857e1d5b25922710a39023fea749055e3dec7`. Los cambios de esta jornada quedaron en GitHub `main` y local con el commit `cf5706a` (`feat: unify module UI and Mov Tareo updates`).
- **PENDIENTE — importación Mov_Tareo:** Supabase cuenta con rutinas backend para importación segura y revalidación, pero el botón Excel del frontend solo permite elegir el archivo; aún no procesa ni guarda su contenido. La carga acumulativa, la revisión de ausencias y la inactivación siguen pendientes.

### Actualización al 18 de noviembre de 2026

- **EN DESARROLLO — Mov_MO:** se construyó localmente la pantalla con tabs Procesados/En proceso/Pendientes/Resumen, filtros, tabla, edición de centro de costo/labor/etapa y cambio de estado. Se agregaron filtros de tipo de centro de costo, centro de costo dependiente y grupo de labor basados en los registros del periodo; solo deben ofrecer centros activos. Pendiente revisar la actualización, crear el flujo de nuevo registro y confirmar el comportamiento integral.
- **PENDIENTE — filtros Mov_MO:** se ajustó la presentación para seguir la cuadrícula de dos filas de Mov_Tareo y se aumentó el espacio superior para evitar que los rótulos flotantes queden cortados. El usuario pidió tomar Mov_Tareo como referencia. Este ajuste local no se ha validado visualmente en navegador.
- **PENDIENTE — conformidad integral:** revisar al 100 % Mov_Tareo y Mov_MO y volver a ejecutar la carga de toda la data para comprobar el flujo con el conjunto completo. No se ha iniciado esta nueva carga integral.
- **CONFIRMADO — Supabase:** Central registra 75 migraciones; los 75 archivos locales coinciden en versión y nombre. Cinco archivos locales se renombraron para hacerlos corresponder a migraciones que ya estaban aplicadas; no se volvió a ejecutar SQL. `importar-mov-tareo` está en versión 2 y sus fuentes locales coinciden con las desplegadas; `crear-usuario` v9 y `actualizar-usuario` v3 siguen activas.
- **CONFIRMADO — compilación local:** `npm run build` aprobó con Vite 8.2.2 y 11,848 módulos. Se corrigió el import del icono `AddCircleOutlineOutlined` en MovMOForm. `git diff --cached --check` pasó; no se ejecutaron pruebas unitarias ni revisión visual manual.
- **CONFIRMADO — GitHub:** el commit `fa129ca` (`feat: implement MovMO and labor master workflows`) se publicó en `main`; el BRAIN actualizado se publicó en `fc1c6f0`. Local y `origin/main` quedaron alineados en `fc1c6f0b71522e3a74c58340b7087b8932b4d17b`. El push no publica el frontend en un hosting.

### Actualización al 19 de noviembre de 2026

- **CONFIRMADO — relación de Labor en Mov_MO:** `mov_mo.cod_labor` representa `Dim_Labor_Final.Id_Lab_Fin`; la columna Labor muestra `Dim_Labor_Final.DESCRIPCION`. `labor_scire` conserva el texto original de SCIRE. La FK incorrecta de `mov_mo.cod_labor` hacia `Dim_Labor.Id_Lab` se corrigió en Supabase con `20261120011210_mov_mo_cod_labor_references_labor_final`. Antes de aplicarla se verificó que los 7,095 registros de `mov_mo` tenían un Id_Lab_Fin válido; la FK nueva se consultó después de aplicarla.
- **CONFIRMADO — filtros de Mano de Obra:** se separó la búsqueda en Labor SCIRE y Labor final. SCIRE consulta directamente `mov_mo.labor_scire`, evitando incluir otros alias que compartan el mismo Id_Lab_Fin. Labor final busca la descripción del catálogo y filtra por Id_Lab_Fin. Si ambos campos se completan, se combinan como filtros AND. Se agregó una espera de 400 ms antes de ejecutar la consulta.
- **CONFIRMADO — Mov_Tareo:** las observaciones de importación se limitan a 20 caracteres en la Edge Function `importar-mov-tareo` v3 y en los seis registros operativos mediante `20261119210956_restringir_observaciones_a_20_caracteres`. Se añadieron validaciones de tipos de centro y se conserva el comportamiento histórico de registros inactivos en las migraciones `20261119233816`, `20261119234226` y `20261119235737`.
- **CONFIRMADO — sincronización de Supabase:** Central está activo. Supabase registra 80 migraciones; los 80 archivos locales coinciden exactamente por versión y nombre. `importar-mov-tareo` está en v3 con `verify_jwt=true`; `crear-usuario` v9 y `actualizar-usuario` v3 siguen activas.
- **CONFIRMADO — compilación local:** `npm run build` pasó con Vite 8.2.2 y 11,849 módulos. `git diff --check` terminó sin errores; mostró solo avisos LF/CRLF. No se ejecutaron pruebas unitarias, lint ni pruebas manuales en navegador.
- **CONFIRMADO — GitHub:** los cambios de código, migraciones y función se publicaron en `main` con el commit `c7211ff` (`feat: finalize MovMO labor filters and Tareo validation`); el BRAIN actualizado se publicó en `815c56b`. El push no publica el frontend en un hosting.

### Pendientes vigentes al 16 de noviembre

- Alinear las asignaciones de prueba: la base muestra prueba 1 WRITER, prueba 3 WRITER y prueba 2 sin asignación a Empresas.
- Probar manualmente las pantallas ADMIN de Módulos y Permisos y sus flujos de asignación.
- Implementar la importación acumulativa Excel de Mov_Tareo, sin sobrescribir registros existentes, validando filas nuevas y detectando partes ausentes para revisión/inactivación con historial.
- Completar la interfaz para resolver Pendientes y consultar historial de cambios manuales.
- Verificar en navegador paginación, filtros de año/fecha (la primera consulta no queda limitada porque las fechas inician vacías), apariencia en ambos temas y breakpoints.
- Evaluar tarjetas mensuales para resumir los tareos, definiendo sus estados y relación con cargados/pendientes.
- Validar visualmente Distribución y probar guardado, cierre, reapertura ADMIN y permisos por rol. Importación/exportación Excel de Distribución siguen como futuro.
- Ordenar visualmente el diagrama de tablas de Supabase. El push a `main` no publica por sí mismo el frontend en hosting.

### Actualización al 24 de noviembre de 2026

- **CONFIRMADO — interfaz:** el total de resultados se trasladó de los filtros a la izquierda de la paginación en los catálogos de Empresas, Centro de Costos, Campañas, Comparativos, Etapa de Costo, Tipos de Centro de Costo, Tipos de Maquinaria, Variedades y los maestros de Servicios/Mano de Obra: Tipo de Cuenta, Cuenta Comparativo, Cuenta, Tipo de Jornal, Jornal, Grupo Labor, Labor y Labor Final. Se reutilizan `Pagination.leadingContent` y `CatalogFiltersToolbar.showResultCount`; Centro de Costos usa su paginación propia.
- **CONFIRMADO — selector de empresa:** se evita duplicar el selector global del encabezado con otro filtro Empresa en Cuenta, Usuarios, Centro de Costos y Campañas.
- **CONFIRMADO — Supabase Central:** las migraciones `20261124231303`, `20261124232352` y `20261124234130` aparecen local y remotamente. Conteos verificados: Dim_TipoCuenta 11, Dim_Cuenta_Comparativo 263 y Dim_Cuenta 790. Total: 86 versiones de migración local/remota coincidentes; ninguna migración fue reaplicada.
- **PENDIENTE — UI:** no se ejecutaron build, pruebas ni validación visual manual hoy; falta revisar paginación responsive y ambos temas.
- **CONFIRMADO — GitHub:** el commit previo `f7c359d`, los cambios de catálogos/paginación y las actualizaciones del Brain están publicados en `main`; local y `origin/main` quedaron alineados al cerrar la jornada.


### Actualización al 3 de diciembre de 2026 — Servicios y Mov_SPP

- CONFIRMADO — Interfaz local: vistas de Módulo, Proveedor y Movimiento de Servicios (Mov_SPP), con filtros, formularios, tablas, rutas, navegación y servicios asociados. Las pantallas maestras de Servicios mantienen alcance ADMIN-only.
- CONFIRMADO — Proveedor: RUC numérico de 11 dígitos como identificador; nombre en mayúsculas. La importación omite RUC ya registrados y reporta cuántas filas repetidas no insertó.
- CONFIRMADO — Flujo Mov_SPP en Supabase: cabecera mov_spp_asiento identificada por nro_asiento_pk y tablas de detalle procesado, proceso y pendiente. nro_asiento_pk agrupa varias líneas; no identifica una línea. Los lotes se procesan en bloques de 200. Asientos inactivos actualizan su estado sin sustituir detalles y no se consideran en cálculos.
- CONFIRMADO — Validaciones: cuenta y centro de costo deben existir; el centro requiere campaña salvo Maquinaria y Pozos/Reservorios. RUC vacío se representa como -- y no es error; RUC informado sin proveedor registrado queda pendiente. Filas idénticas van a Pendientes.
- CONFIRMADO — Resumen Mov_SPP: suma solo líneas activas; incluye año, tipo de cuenta, estado y rango de fechas; presenta débitos/créditos MN y ME y netos Débito menos Crédito. Etapa se resuelve con Dim_Etapa_Costo.
- CONFIRMADO — Supabase Central: 110 versiones remotas y 110 archivos locales alineados por versión y nombre tras renombrar 14 prefijos locales. No se ejecutó ni reaplicó SQL.
- PENDIENTE — Validar en navegador carga, reanudación, filtros, validaciones, edición/acciones, resumen y exportaciones. Vite no arrancó en el entorno de revisión por EPERM en node_modules/.vite; build y prueba visual quedan NO VERIFICADOS.
- PENDIENTE — Conciliar la última carga contra el archivo: filas omitidas por asiento existente, procesadas y pendientes antes de importar otra versión.
- El push a GitHub no despliega el frontend a hosting.

### Actualización al 19 de diciembre de 2026 — Tipo de Cambio y sincronización

- **CONFIRMADO — Supabase Central:** el proyecto `ajzmheqoanihdujmgbhv` está activo. La base registra 121 migraciones y tiene las tablas `TipoCambio`, `historial_TC`, `historial_tc_intentos` y `historial_tc_notificaciones`.
- **CONFIRMADO — automatización diaria:** cron ejecuta tres intentos en hora de Lima: 00:00:01, 06:00:01 y 09:00:01. Se detienen al encontrar el dato; si fallan los tres se registra notificación.
- **CONFIRMADO — cierre mensual:** cron revisa diariamente a las 05:00:01 de Lima el siguiente periodo, usa la Venta exacta del último día calendario en `historial_TC`, no sobreescribe periodos y deja pendiente el cierre si falta la cotización.
- **CONFIRMADO — Edge Functions:** `captura-tc-diario` v2, `cerrar-tc-mensual` v3 y `consultar-tipo-cambio-sunat` v3 están activas. Se guardó localmente el código desplegado para las dos funciones automáticas y se verificó que `consultar-tipo-cambio-sunat` coincide con su fuente local.
- **EN SINCRONIZACIÓN — Git:** local `main` y GitHub `main` tienen como base `48583d05`. Los cambios de Tipo de Cambio y las fuentes recuperadas de las Edge Functions están todavía pendientes de commit y publicación.
- **PENDIENTE — fuentes de migración:** Supabase registra 11 migraciones de TC con versiones `20261219...` y `20261220...` que no tienen archivos SQL en el checkout local. El listado remoto expone versión y nombre, no el SQL original. No inventar archivos vacíos ni declarar sincronizado el historial de migraciones hasta recuperar o reconstruir y revisar ese SQL.
- **CONFIRMADO — pausa Free:** proyectos Free con baja actividad pueden pausarse tras una semana; se reanudan desde el Dashboard durante el periodo de restauración documentado por Supabase. Los cron no garantizan que el proyecto permanezca activo.
- **PENDIENTE — verificación de interfaz:** no se ejecutó build ni prueba visual del nuevo layout del buscador de Tipo de Cambio.
