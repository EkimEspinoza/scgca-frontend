// Presenta los filtros y la acción de carga de Mov. Servicios.
import { useRef, useState } from 'react'
import { Autocomplete, Box, Button, FormControl, IconButton, InputAdornment, InputLabel, MenuItem, Popover, Select, TextField, Tooltip, Typography } from '@mui/material'
import { CalendarMonth, CleaningServices, Refresh, Search, TableView, UploadFile } from '@mui/icons-material'

function monthLabel(value) {
  if (!value) return ''
  const [year, month] = value.slice(0, 7).split('-').map(Number)
  return new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1))
}

function compactRangeLabel(desde, hasta) {
  if (!desde || !hasta) return 'Rango de fechas'
  const month = (value) => new Intl.DateTimeFormat('es-PE', { month: 'short' }).format(new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, 1)).replace('.', '')
  const yearDesde = desde.slice(0, 4)
  const yearHasta = hasta.slice(0, 4)
  return yearDesde === yearHasta ? `${month(desde)} – ${month(hasta)} ${yearHasta}` : `${month(desde)} ${yearDesde} – ${month(hasta)} ${yearHasta}`
}

export default function MovSppFilters({
  anio, onAnio, tipoCentroId, onTipoCentro, tiposCentro = [], cuentaPk, onCuenta, cuentas = [], centroCostoPk, onCentroCosto, centros = [], tipoCuentaId, onTipoCuenta, tiposCuenta = [], opcionesCargando = false, fechaDesde, fechaHasta, onDesde, onHasta, estado, onEstado,
  busqueda, onBusqueda, onLimpiar, onRefrescar, refrescando, estadoResumen = '1', onEstadoResumen,
  mostrarImportar, importando, progreso, onImportar, mostrarRevalidar, onRevalidar, revalidando, mostrarExportar, exportando, onExportar, totalExportable = 0,
  modoResumen = false,
}) {
  const archivoRef = useRef(null)
  const [rangoAnchor, setRangoAnchor] = useState(null)
  const anios = Array.from({ length: new Date().getFullYear() - 2017 + 1 }, (_, index) => String(new Date().getFullYear() - index))
  const centrosDisponibles = centros.filter((centro) => !tipoCentroId || String(centro.id_tip_cc) === String(tipoCentroId))
  const cuentasDisponibles = cuentas.filter((cuenta) => !tipoCuentaId || String(cuenta.Id_Tipo_Cuenta) === String(tipoCuentaId))
  const rangoInvalido = Boolean(fechaDesde && fechaHasta && fechaDesde > fechaHasta)
  const labelRango = compactRangeLabel(fechaDesde, fechaHasta)
  const elegirArchivo = (event) => {
    const archivo = event.target.files?.[0]
    if (archivo) onImportar(archivo)
    event.target.value = ''
  }
  return (
    <Box className={`app-filters-panel mov-spp-filters${modoResumen ? ' mov-spp-filters--summary' : ''}`} sx={{ display: 'grid', gridTemplateColumns: modoResumen ? { xs: 'minmax(0,1fr)', sm: 'repeat(2,minmax(0,1fr))', lg: '100px minmax(180px,0.9fr) 130px minmax(240px,1fr) auto' } : undefined, gap: 1.5, mb: 0 }}>
      <Box sx={{ display: modoResumen ? 'contents' : 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', sm: 'repeat(2, minmax(0,1fr))', lg: '100px minmax(0,0.6fr) minmax(0,1fr) minmax(0,1fr) minmax(0,0.9fr)' }, gap: 1, alignItems: 'center' }}>
        <FormControl size="small" fullWidth>
          <InputLabel id="mov-spp-year-label">Año</InputLabel>
          <Select labelId="mov-spp-year-label" label="Año" value={anio} onChange={(event) => onAnio(event.target.value)} SelectDisplayProps={{ 'aria-label': 'Filtrar por año' }}>
            {anios.map((year) => <MenuItem key={year} value={year}>{year}</MenuItem>)}
          </Select>
        </FormControl>
        {modoResumen && <Autocomplete
          size="small" options={tiposCuenta} loading={opcionesCargando}
          value={tiposCuenta.find((tipo) => String(tipo.Id_Tipo_Cuenta) === String(tipoCuentaId)) ?? null}
          onChange={(_event, tipo) => onTipoCuenta(tipo ? String(tipo.Id_Tipo_Cuenta) : '')}
          getOptionLabel={(tipo) => tipo?.DESCRIPCION_TIPO_CUENTA ?? ''}
          isOptionEqualToValue={(option, value) => String(option.Id_Tipo_Cuenta) === String(value.Id_Tipo_Cuenta)}
          renderInput={(params) => <TextField {...params} label="Tipo de cuenta" placeholder="Todos" />}
        />}
        {!modoResumen && <>
        <Autocomplete
          size="small" options={tiposCentro} loading={opcionesCargando}
          value={tiposCentro.find((tipo) => String(tipo.id_tip_cc) === String(tipoCentroId)) ?? null}
          onChange={(_event, tipo) => onTipoCentro(tipo ? String(tipo.id_tip_cc) : '')}
          getOptionLabel={(tipo) => tipo?.des_tip_cc ?? ''}
          isOptionEqualToValue={(option, value) => String(option.id_tip_cc) === String(value.id_tip_cc)}
          renderInput={(params) => <TextField {...params} label="Tipo de centro de costo" placeholder="Todos" />}
        />
        <Autocomplete
          size="small" options={centrosDisponibles} loading={opcionesCargando} disabled={!tipoCentroId || opcionesCargando}
          value={centrosDisponibles.find((centro) => String(centro.cod_cc_pk) === String(centroCostoPk)) ?? null}
          onChange={(_event, centro) => onCentroCosto(centro ? String(centro.cod_cc_pk) : '')}
          getOptionLabel={(centro) => `${centro?.cod_cc ?? ''} · ${centro?.desc_cc ?? ''}`.trim()}
          isOptionEqualToValue={(option, value) => String(option.cod_cc_pk) === String(value.cod_cc_pk)}
          renderOption={({ key, ...props }, centro) => <Box key={key} component="li" {...props} title={`${centro.cod_cc ?? ''} · ${centro.desc_cc ?? ''}`} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{`${centro.cod_cc ?? ''} · ${centro.desc_cc ?? ''}`}</Box>}
          renderInput={(params) => <TextField {...params} label="Centro de costo" placeholder={tipoCentroId ? 'Todos' : 'Selecciona tipo'} />}
        />
        <Autocomplete
          size="small" options={tiposCuenta} loading={opcionesCargando}
          value={tiposCuenta.find((tipo) => String(tipo.Id_Tipo_Cuenta) === String(tipoCuentaId)) ?? null}
          onChange={(_event, tipo) => onTipoCuenta(tipo ? String(tipo.Id_Tipo_Cuenta) : '')}
          getOptionLabel={(tipo) => tipo?.DESCRIPCION_TIPO_CUENTA ?? ''}
          isOptionEqualToValue={(option, value) => String(option.Id_Tipo_Cuenta) === String(value.Id_Tipo_Cuenta)}
          renderInput={(params) => <TextField {...params} label="Tipo de cuenta" placeholder="Todos" />}
        />
        <Autocomplete
          size="small" options={cuentasDisponibles} loading={opcionesCargando}
          value={cuentasDisponibles.find((cuenta) => String(cuenta.CUENTA_PK) === String(cuentaPk)) ?? null}
          onChange={(_event, cuenta) => onCuenta(cuenta ? String(cuenta.CUENTA_PK) : '')}
          getOptionLabel={(cuenta) => `${cuenta?.CUENTA ?? ''} · ${cuenta?.DESCRIPCION_CUENTA ?? ''}`.trim()}
          isOptionEqualToValue={(option, value) => String(option.CUENTA_PK) === String(value.CUENTA_PK)}
          renderInput={(params) => <TextField {...params} label="Cuenta" placeholder="Todas" />}
        />
        </>}
      </Box>
      <Box sx={{ display: modoResumen ? 'contents' : 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,1fr) 150px', lg: 'minmax(260px,1fr) 150px minmax(280px,auto) auto' }, gap: 1, alignItems: 'center' }}>
        {!modoResumen && <>
        <TextField
          className="app-search-input" size="small" label="Buscar"
          placeholder="Nro. de asiento, glosa o proveedor" value={busqueda}
          onChange={(event) => onBusqueda(event.target.value)}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> } }}
        />
        <FormControl size="small" fullWidth>
          <InputLabel id="mov-spp-state-label">Estado</InputLabel>
          <Select labelId="mov-spp-state-label" label="Estado" value={estado} onChange={(event) => onEstado(event.target.value)}>
            <MenuItem value="">Todos</MenuItem><MenuItem value="1">Activo</MenuItem><MenuItem value="0">Inactivo</MenuItem>
          </Select>
        </FormControl>
        </>}
        {modoResumen && <FormControl size="small" fullWidth>
          <InputLabel id="mov-spp-summary-state-label">Estado</InputLabel>
          <Select labelId="mov-spp-summary-state-label" label="Estado" value={estadoResumen} onChange={(event) => onEstadoResumen(event.target.value)}>
            <MenuItem value="">Todos</MenuItem><MenuItem value="1">Activo</MenuItem><MenuItem value="0">Inactivo</MenuItem>
          </Select>
        </FormControl>}
        <Tooltip title={fechaDesde && fechaHasta ? `${monthLabel(fechaDesde)} – ${monthLabel(fechaHasta)}` : 'Seleccionar rango de fechas'}>
          <Button className="tareo-filters-panel__dates" variant="outlined" color="inherit" startIcon={<CalendarMonth sx={{ color: 'primary.main' }} />} onClick={(event) => setRangoAnchor(event.currentTarget)} aria-label={`Fechas: ${labelRango}`} aria-haspopup="dialog" aria-expanded={Boolean(rangoAnchor)} sx={{ minHeight: 40, minWidth: 0, justifyContent: 'flex-start', px: 1.5 }}>
            <Box component="span" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0, overflow: 'hidden' }}>
              <Typography component="span" variant="caption" color="text.secondary" sx={{ lineHeight: 1 }}>Fechas</Typography>
              <Typography component="span" variant="body2" noWrap>{labelRango}</Typography>
            </Box>
          </Button>
        </Tooltip>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 0.75, borderLeft: modoResumen ? 0 : { sm: '1px solid' }, borderColor: { sm: 'divider' }, pl: modoResumen ? 0 : { sm: 1 } }}>
          {!modoResumen && <>
          <Tooltip title="Actualizar registros">
            <span><IconButton color="primary" onClick={onRefrescar} disabled={refrescando || importando} aria-label="Actualizar registros"><Refresh /></IconButton></span>
          </Tooltip>
          {mostrarExportar && <Tooltip title={exportando ? 'Preparando archivo Excel…' : 'Exportar todos los registros filtrados a Excel'}><span><Button className="app-excel-action-button" variant="outlined" color="inherit" startIcon={<TableView />} onClick={onExportar} disabled={exportando || totalExportable === 0}><span>{exportando ? 'Exportando…' : 'Exportar Excel'}</span></Button></span></Tooltip>}
          {mostrarRevalidar && <Tooltip title="Vuelve a validar los pendientes de la empresa y el rango de fechas seleccionados"><span><Button variant="outlined" color="inherit" startIcon={<Refresh />} onClick={onRevalidar} disabled={revalidando || importando || refrescando}>{revalidando ? 'Revalidando…' : 'Revalidar pendientes'}</Button></span></Tooltip>}
          {mostrarImportar && <>
            <input ref={archivoRef} hidden type="file" accept=".xlsx,.xls" onChange={elegirArchivo} aria-label="Seleccionar archivo Excel para importar" />
            <Tooltip title={importando ? `Importando ${progreso.actual} de ${progreso.total} filas` : 'Cargar Excel'}>
              <span><Button variant="outlined" color="inherit" startIcon={<UploadFile />} onClick={() => archivoRef.current?.click()} disabled={importando}>{importando ? `Cargando ${progreso.actual}/${progreso.total}` : 'Cargar Excel'}</Button></span>
            </Tooltip>
          </>}
          </>}
          {modoResumen && mostrarExportar && <Tooltip title={exportando ? 'Preparando archivo Excel…' : 'Exportar resumen filtrado a Excel'}>
            <span><Button className="app-excel-action-button" variant="outlined" color="inherit" startIcon={<TableView />} onClick={onExportar} disabled={exportando || totalExportable === 0}><span>{exportando ? 'Exportando…' : 'Exportar Excel'}</span></Button></span>
          </Tooltip>}
          <Tooltip title="Limpiar filtros">
            <span><IconButton className="app-clear-filters-icon" color="primary" onClick={onLimpiar} aria-label="Limpiar filtros"><CleaningServices /></IconButton></span>
          </Tooltip>
        </Box>
      </Box>
      {rangoInvalido && <Box sx={{ color: 'error.main', typography: 'caption' }}>El mes inicial no puede ser posterior al mes final.</Box>}
      <Popover open={Boolean(rangoAnchor)} anchorEl={rangoAnchor} onClose={() => setRangoAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} transformOrigin={{ vertical: 'top', horizontal: 'left' }}>
        <Box role="dialog" aria-label="Seleccionar rango de meses" sx={{ width: { xs: 300, sm: 360 }, maxWidth: 'calc(100vw - 24px)', p: 1.5, '& .MuiInputBase-root, & .MuiInputBase-input, & .MuiInputLabel-root, & .MuiTypography-root': { fontSize: '0.75rem' } }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Selecciona el rango de meses</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            <TextField size="small" label="Mes inicial" type="month" value={fechaDesde?.slice(0, 7) ?? ''} onChange={(event) => onDesde(event.target.value)} error={rangoInvalido} slotProps={{ htmlInput: { min: '2017-01' }, inputLabel: { shrink: true } }} />
            <TextField size="small" label="Mes final" type="month" value={fechaHasta?.slice(0, 7) ?? ''} onChange={(event) => onHasta(event.target.value)} error={rangoInvalido} slotProps={{ htmlInput: { min: '2017-01' }, inputLabel: { shrink: true } }} />
            {rangoInvalido && <Typography variant="caption" color="error.main" sx={{ gridColumn: '1 / -1' }}>El mes inicial no puede ser posterior al mes final.</Typography>}
          </Box>
        </Box>
      </Popover>
    </Box>
  )
}
