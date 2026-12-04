// Ensambla filtros y bandeja de movimientos de Servicios.
import { Alert, Badge, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Tab, Tabs, Typography } from '@mui/material'
import { FactCheck, ListAlt, PendingActions, ReceiptLong } from '@mui/icons-material'
import CompactModuleTheme from '../../components/common/CompactModuleTheme'
import PageHeader from '../../components/common/PageHeader'
import MovSppFilters from '../../components/movSPP/MovSppFilters'
import MovSPPTable from '../../components/movSPP/MovSPPTable'
import MovSPPResumenTable from '../../components/movSPP/MovSPPResumenTable'
import MovSPPForm from '../../components/movSPP/MovSPPForm'
import MovSPPUpdateForm from '../../components/movSPP/MovSPPUpdateForm'
import { useMovSPP } from '../../hooks/useMovSPP'

export default function MovSPP() {
  const spp = useMovSPP()
  const pestanas = [
    { label: 'Procesados', count: spp.conteos.procesados, icon: <ListAlt fontSize="small" /> },
    { label: 'En proceso', count: spp.conteos.enProceso, icon: <FactCheck fontSize="small" /> },
    { label: 'Pendientes', count: spp.conteos.pendientes, icon: <PendingActions fontSize="small" /> },
    { label: 'Resumen', icon: <ReceiptLong fontSize="small" /> },
  ]
  return (
    <CompactModuleTheme>
      <Box className="app-module-flow tareo-module mov-spp-module" sx={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', minWidth: 0, minHeight: 0, overflow: 'hidden' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,1fr) auto' }, alignItems: 'start', gap: 2, minWidth: 0 }}>
          <PageHeader icon={<ReceiptLong fontSize="small" />} title="Movimiento de Servicios" description="Consulta, importa y valida los movimientos de cuentas de Servicios." sx={{ mb: 0, minWidth: 0 }} />
          <Box sx={{ width: 'fit-content', maxWidth: '100%', justifySelf: { xs: 'start', md: 'end' }, borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={spp.pestana} onChange={spp.cambiarPestana} aria-label="Estado de movimientos de Servicios" variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
              {pestanas.map((item, index) => <Tab key={item.label} icon={item.icon} iconPosition="start" label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>{item.label}{item.count != null && <Badge color={index === spp.pestana ? 'primary' : 'default'} badgeContent={Number(item.count).toLocaleString('es-PE')} max={Number.MAX_SAFE_INTEGER} sx={{ '& .MuiBadge-badge': { position: 'static', transform: 'none', px: 1, minWidth: 24, borderRadius: 5, fontWeight: 600 } }} />}</Box>} />)}
            </Tabs>
          </Box>
        </Box>
        <MovSppFilters
          anio={spp.anio} onAnio={spp.cambiarAnio} tipoCentroId={spp.tipoCentroId} onTipoCentro={(value) => { spp.setTipoCentroId(value); spp.setCentroCostoPk(''); spp.setPagina(0) }} tiposCentro={spp.opcionesFiltros.tipos}
          tipoCuentaId={spp.tipoCuentaId} onTipoCuenta={(value) => { spp.setTipoCuentaId(value); spp.setCuentaPk(''); spp.setPagina(0) }} tiposCuenta={spp.opcionesFiltros.tiposCuenta}
          cuentaPk={spp.cuentaPk} onCuenta={(value) => { spp.setCuentaPk(value); spp.setPagina(0) }} cuentas={spp.opcionesFiltros.cuentas}
          centroCostoPk={spp.centroCostoPk} onCentroCosto={(value) => { spp.setCentroCostoPk(value); spp.setPagina(0) }} centros={spp.opcionesFiltros.centros} opcionesCargando={spp.cargandoOpciones}
          estado={spp.estado} onEstado={(value) => { spp.setEstado(value); spp.setPagina(0) }}
          mostrarExportar={spp.pestana === 0 || spp.pestana === 2 || spp.pestana === 3} exportando={spp.exportando} onExportar={spp.exportar} totalExportable={spp.pestana === 3 ? spp.filasResumen.length : spp.total}
          fechaDesde={spp.fechaDesde} fechaHasta={spp.fechaHasta}
          onDesde={spp.cambiarDesde} onHasta={spp.cambiarHasta} busqueda={spp.busqueda} onBusqueda={(value) => { spp.setBusqueda(value); spp.setPagina(0) }}
          onLimpiar={spp.limpiarFiltros} onRefrescar={spp.refrescar} refrescando={spp.cargando}
            estadoResumen={spp.estadoResumen} onEstadoResumen={(value) => { spp.setEstadoResumen(value); spp.setPagina(0) }}
          modoResumen={spp.pestana === 3}
          mostrarImportar={spp.pestana === 1} importando={spp.importando} progreso={spp.progreso} onImportar={spp.prepararArchivo}
          mostrarRevalidar={spp.pestana === 2} onRevalidar={spp.revalidarPendientes} revalidando={spp.revalidandoPendientes}
        />
        {spp.error && <Alert severity="error" onClose={() => spp.setError('')} sx={{ mb: 1 }}>{spp.error}</Alert>}
        {spp.mensaje && <Alert severity="success" onClose={() => spp.setMensaje('')} sx={{ mb: 1 }}>{spp.mensaje}</Alert>}
        {spp.pestana === 3 ? <MovSPPResumenTable filas={spp.filasResumen} cargando={spp.cargando} error="" /> : <MovSPPTable
          filas={spp.filas} cargando={spp.cargando || spp.importando} error="" total={spp.total}
          pagina={spp.pagina} filasPorPagina={spp.filasPorPagina}
          onPagina={(_event, value) => spp.setPagina(value)} onFilasPorPagina={spp.cambiarFilasPorPagina}
          pendientes={spp.pestana === 2} enProceso={spp.pestana === 1}
          lotesAbiertos={spp.lotesAbiertos} loteReanudando={spp.loteReanudando} importando={spp.importando} onReanudar={spp.reanudar}
          onEditar={spp.editarMovimiento} onEliminar={spp.pestana === 2 ? spp.solicitarEliminar : undefined} onCambiarEstado={spp.solicitarCambioEstado} estadosActualizando={spp.cambiandoEstadoId ? [spp.cambiandoEstadoId] : []}
        />}
        <MovSPPForm archivo={spp.archivoPendiente} importando={spp.importando} progreso={spp.progreso} onClose={spp.cancelarImportacion} onConfirmar={spp.confirmarImportacion} />
        <MovSPPUpdateForm registro={spp.registroEditar} guardando={spp.guardando} onClose={spp.cerrarEdicion} onGuardar={spp.guardarEdicion} />
        <Dialog open={Boolean(spp.registroCambioEstado)} onClose={spp.cambiandoEstadoId ? undefined : () => spp.setRegistroCambioEstado(null)} fullWidth maxWidth="xs">
          <DialogTitle>{spp.registroCambioEstado?.nuevoEstado === 1 ? 'Activar movimiento' : 'Desactivar movimiento'}</DialogTitle>
          <DialogContent><Typography>¿Deseas {spp.registroCambioEstado?.nuevoEstado === 1 ? 'activar' : 'desactivar'} el asiento {spp.registroCambioEstado?.nro_asiento || ''}?</Typography></DialogContent>
          <DialogActions>
            <Button onClick={() => spp.setRegistroCambioEstado(null)} disabled={Boolean(spp.cambiandoEstadoId)}>Cancelar</Button>
            <Button variant="contained" color={spp.registroCambioEstado?.nuevoEstado === 1 ? 'success' : 'warning'} onClick={spp.confirmarCambioEstado} disabled={Boolean(spp.cambiandoEstadoId)}>{spp.cambiandoEstadoId ? 'Guardando…' : 'Confirmar'}</Button>
          </DialogActions>
        </Dialog>
        <Dialog open={Boolean(spp.registroEliminar)} onClose={spp.eliminandoId ? undefined : () => spp.setRegistroEliminar(null)} fullWidth maxWidth="xs">
          <DialogTitle>Eliminar registro pendiente</DialogTitle>
          <DialogContent><Typography>¿Deseas eliminar el movimiento del asiento {spp.registroEliminar?.nro_asiento || ''}? Esta acción no se puede deshacer.</Typography></DialogContent>
          <DialogActions>
            <Button onClick={() => spp.setRegistroEliminar(null)} disabled={Boolean(spp.eliminandoId)}>Cancelar</Button>
            <Button variant="contained" color="error" onClick={spp.confirmarEliminar} disabled={Boolean(spp.eliminandoId)}>{spp.eliminandoId ? 'Eliminando…' : 'Eliminar'}</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </CompactModuleTheme>
  )
}
