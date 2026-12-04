// Presenta registros procesados, en proceso y pendientes de Mov. Servicios.
import { useMemo, useState } from 'react'
import { Box, Chip, IconButton, Skeleton, Switch, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, Tooltip, Typography } from '@mui/material'
import { Delete as DeleteIcon, Edit as EditIcon } from '@mui/icons-material'

const columnasBase = [
  { key: 'fecha', label: 'Fecha', width: 110 },
  { key: 'tipo_cuenta_descripcion', label: 'Tipo de cuenta', width: 154 },
  { key: 'cuenta_descripcion', label: 'Cuenta', width: 280 },
  { key: 'tipo_centro_costo_descripcion', label: 'Tipo de centro de costo', width: 220 },
  { key: 'centro_costo_descripcion', label: 'Centro de costo', width: 280 },
  { key: 'proveedor_descripcion', label: 'Proveedor', width: 280 },
  { key: 'documento', label: 'Documento', width: 150 },
  { key: 'modulo', label: 'Módulo', width: 85 },
  { key: 'nro_asiento', label: 'Nro. asiento', width: 135 },
  { key: 'glosa', label: 'Glosa', width: 300 },
  { key: 'debitomn', label: 'Débito S/', width: 125, numeric: true },
  { key: 'creditomn', label: 'Crédito S/', width: 125, numeric: true },
  { key: 'debitome', label: 'Débito ME', width: 115, numeric: true },
  { key: 'creditome', label: 'Crédito ME', width: 115, numeric: true },
  { key: 'etapa_costo_descripcion', label: 'Etapa costo', width: 220 },
  { key: 'observacion', label: 'Observación', width: 220 },
]
const anchosFijos = [110, 154, 280, 220, 280]
const offsetsFijos = [0, anchosFijos[0], anchosFijos[0] + anchosFijos[1], anchosFijos[0] + anchosFijos[1] + anchosFijos[2], anchosFijos[0] + anchosFijos[1] + anchosFijos[2] + anchosFijos[3]]
const mensajesError = {
  EMPRESA_NO_EXISTE: 'La empresa no está registrada.',
  CUENTA_NO_EXISTE: 'La cuenta no está registrada para esta empresa.',
  PROVEEDOR_NO_EXISTE: 'El proveedor no está registrado en el catálogo.',
  CENTRO_COSTO_NO_EXISTE: 'El centro de costo no está registrado para esta empresa.',
  CENTRO_COSTO_INACTIVO: 'El centro de costo no requiere campaña y está inactivo.',
  CAMPANA_NO_REGISTRADA_PARA_LA_FECHA: 'No hay campaña que cubra la fecha del movimiento.',
  REGISTRO_DUPLICADO: 'El registro es idéntico a otro registro cargado.',
}

function formatoFecha(value) {
  if (!value) return '—'
  const [year, month, day] = String(value).slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}
function formatoImporte(value) {
  return Number(value ?? 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function valorCelda(fila, key) {
  if (key === 'fecha') return formatoFecha(fila.fecha)
  if (['debitomn', 'creditomn', 'debitome', 'creditome'].includes(key)) return formatoImporte(fila[key])
  if (key === 'proveedor_descripcion') return fila.proveedor_descripcion ?? (fila.ruc_proveedor == null ? '--' : `Proveedor no registrado (RUC: ${fila.ruc_proveedor})`)
  if (key === 'etapa_costo_descripcion') return fila[key] ?? '—'
  return fila[key] ?? '—'
}
function razones(fila) {
  const errores = Array.isArray(fila.errores_validacion) ? fila.errores_validacion : []
  return errores.map((codigo) => codigo === 'CENTRO_COSTO_NO_EXISTE'
    ? `El centro de costo ${fila.cod_centrocosto ?? 'sin código'} no está registrado para esta empresa.`
    : mensajesError[codigo] ?? codigo)
}

export default function MovSPPTable({ filas, cargando, error, total, pagina, filasPorPagina, onPagina, onFilasPorPagina, pendientes, enProceso, lotesAbiertos, loteReanudando, importando = false, onReanudar, onEditar, onEliminar, onCambiarEstado, estadosActualizando = [] }) {
  const [orden, setOrden] = useState({ campo: 'fecha', direccion: 'desc' })
  const columnas = useMemo(() => [...columnasBase, ...(pendientes ? [{ key: 'validacion', label: 'Validación', width: 280 }] : []), { key: 'estado', label: 'Estado', width: 100, sortable: false }, { key: 'acciones', label: 'Acciones', width: pendientes ? 120 : 90, sortable: false }], [pendientes])
  const ordenadas = useMemo(() => {
    const factor = orden.direccion === 'asc' ? 1 : -1
    return [...filas].sort((a, b) => String(a[orden.campo] ?? '').localeCompare(String(b[orden.campo] ?? ''), 'es-PE', { numeric: true }) * factor)
  }, [filas, orden])
  const cambiarOrden = (campo) => setOrden((actual) => ({ campo, direccion: actual.campo === campo && actual.direccion === 'desc' ? 'asc' : 'desc' }))
  return (
    <Box className="tareo-table-card" sx={{ display: 'flex', flex: '1 1 0%', flexDirection: 'column', minHeight: 0, overflow: 'hidden', border: '1px solid', borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper' }}>
      {enProceso && lotesAbiertos.length > 0 && <Box sx={{ display: 'grid', gap: 0.5, p: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        {lotesAbiertos.map((lote) => <Box key={lote.lote_id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <Typography variant="caption">{lote.cantidad.toLocaleString('es-PE')} filas esperan continuar su validación.</Typography>
          <Chip size="small" label={importando ? 'Importando…' : loteReanudando === lote.lote_id ? 'Procesando bloques…' : 'Reanudar'} clickable={!importando && !loteReanudando} onClick={() => onReanudar(lote.lote_id)} disabled={importando || Boolean(loteReanudando)} />
        </Box>)}
      </Box>}
      {error && <Box role="alert" sx={{ p: 1.25, color: 'error.main' }}>{error}</Box>}
      <TableContainer className="app-data-table" sx={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'var(--mui-palette-divider) transparent' }}>
        <Table stickyHeader size="small" className="tareo-table" sx={{ minWidth: 1850, tableLayout: 'fixed' }}>
          <TableHead><TableRow>{columnas.map((col, index) => <TableCell key={col.key} className={index < 5 ? 'tareo-sticky-header-cell' : undefined} align={col.numeric ? 'right' : 'left'} sortDirection={orden.campo === col.key ? orden.direccion : false} sx={{ width: col.width, minWidth: col.width, bgcolor: 'var(--table-header-bg)', whiteSpace: 'nowrap', top: 0, zIndex: index < 5 ? 20 : 10, ...(index < 5 ? { left: offsetsFijos[index] } : {}) }}>
            {col.sortable === false ? col.label : <TableSortLabel active={orden.campo === col.key} direction={orden.campo === col.key ? orden.direccion : 'asc'} onClick={() => cambiarOrden(col.key)}>{col.label}</TableSortLabel>}
          </TableCell>)}</TableRow></TableHead>
          <TableBody>
            {cargando && Array.from({ length: 6 }, (_, rowIndex) => <TableRow key={rowIndex}>{columnas.map((col) => <TableCell key={col.key}><Skeleton /></TableCell>)}</TableRow>)}
            {!cargando && !error && filas.length === 0 && <TableRow><TableCell colSpan={columnas.length} align="center" sx={{ py: 6 }}><Typography color="text.secondary">{pendientes ? 'No hay registros pendientes.' : enProceso ? 'No hay registros en proceso.' : 'No hay movimientos de Servicios para mostrar.'}</Typography></TableCell></TableRow>}
            {!cargando && ordenadas.map((fila) => <TableRow hover key={fila.id_mov_spp} className="app-table-row">
              {columnas.map((col, index) => <TableCell key={col.key} className={index < 5 ? 'tareo-sticky-cell' : undefined} align={col.numeric ? 'right' : 'left'} sx={{ maxWidth: col.width, whiteSpace: col.key === 'glosa' || col.key === 'observacion' || col.key === 'validacion' ? 'normal' : 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontVariantNumeric: col.numeric ? 'tabular-nums' : undefined, ...(index < 5 ? { position: 'sticky', left: offsetsFijos[index], zIndex: 3, bgcolor: 'var(--table-sticky-bg)' } : {}) }}>
                {col.key === 'validacion'
                  ? <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>{razones(fila).length ? razones(fila).map((razon) => <Tooltip key={razon} title={razon}><Chip size="small" color="warning" variant="outlined" label={razon} sx={{ maxWidth: '100%' }} /></Tooltip>) : <Chip size="small" color="warning" variant="outlined" label={fila.estado_validacion || 'Pendiente de revisión'} />}</Box>
                  : col.key === 'estado'
                    ? <Tooltip title={Number(fila.estado) === 1 ? 'Desactivar estado' : 'Activar estado'}><span><Switch size="small" checked={Number(fila.estado) === 1} onChange={(_event, checked) => onCambiarEstado?.(fila, checked)} disabled={estadosActualizando.includes(fila.id_mov_spp)} inputProps={{ 'aria-label': `Estado del movimiento ${fila.id_mov_spp}` }} /></span></Tooltip>
                  : col.key === 'acciones'
                      ? <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                        <Tooltip title="Editar todos los campos del movimiento"><span><IconButton size="small" aria-label={`Editar movimiento ${fila.id_mov_spp}`} onClick={() => onEditar?.(fila)} disabled={!onEditar}><EditIcon fontSize="small" /></IconButton></span></Tooltip>
                        {pendientes && <Tooltip title="Eliminar registro pendiente"><span><IconButton size="small" color="error" aria-label={`Eliminar movimiento pendiente ${fila.id_mov_spp}`} onClick={() => onEliminar?.(fila)} disabled={!onEliminar}><DeleteIcon fontSize="small" /></IconButton></span></Tooltip>}
                      </Box>
                      : <Tooltip title={String(valorCelda(fila, col.key) ?? '')}><Typography component="span" variant="body2" noWrap={col.key !== 'glosa' && col.key !== 'observacion'}>{valorCelda(fila, col.key)}</Typography></Tooltip>}
              </TableCell>)}
            </TableRow>)}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination component="div" count={total} page={pagina} onPageChange={onPagina} rowsPerPage={filasPorPagina} onRowsPerPageChange={onFilasPorPagina} rowsPerPageOptions={[25, 50, 100]} labelRowsPerPage="Filas por página" />
    </Box>
  )
}
