// Conecta filtros, tabla y formulario del catálogo Módulo.
import { Alert, Box, Snackbar } from '@mui/material'
import CompactModuleTheme from '../../components/common/CompactModuleTheme'
import ModuloFilters from '../../components/modulo/ModuloFilters'
import ModuloForm from '../../components/modulo/ModuloForm'
import ModuloTable from '../../components/modulo/ModuloTable'
import { useModulo } from '../../hooks/useModulo'

export default function Modulo() {
  const modulos = useModulo()
  return <CompactModuleTheme>
    <Box className="app-module-flow" sx={{ width: '100%', height: '100%', minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', overflowX: 'hidden', overflowY: 'auto' }}>
      <ModuloFilters loading={modulos.loading} totalRegistros={modulos.totalRegistros} busqueda={modulos.busqueda} filtroEstado={modulos.filtroEstado} error={modulos.error} onExportar={modulos.handleExportarExcel} onNuevo={modulos.handleNuevo} onCambioBusqueda={modulos.handleCambioBusqueda} onCambioEstado={modulos.handleCambioFiltroEstado} onCerrarError={modulos.handleCerrarError} />
      <ModuloTable loading={modulos.loading} modulos={modulos.modulosPaginados} totalRegistros={modulos.totalRegistros} busqueda={modulos.busqueda} filtroEstado={modulos.filtroEstado} pagina={modulos.pagina} registrosPorPagina={modulos.registrosPorPagina} cambiandoEstado={modulos.cambiandoEstado} tipoCambioEstado={modulos.tipoCambioEstado} onEditar={modulos.handleEditar} onSolicitarCambioEstado={modulos.handleSolicitarCambioEstado} onChangePagina={modulos.handleChangePagina} onChangeRegistrosPorPagina={modulos.handleChangeRegistrosPorPagina} onCerrarConfirmacionEstado={modulos.handleCerrarConfirmacionEstado} onConfirmarCambioEstado={modulos.handleConfirmarCambioEstado} />
      <ModuloForm open={modulos.dialogOpen} modoEdicion={modulos.modoEdicion} formulario={modulos.formulario} erroresFormulario={modulos.erroresFormulario} guardando={modulos.guardando} onClose={modulos.handleCerrarDialog} onChange={modulos.handleChangeFormulario} onSubmit={modulos.handleGuardar} />
      <Snackbar open={Boolean(modulos.mensaje)} autoHideDuration={3500} onClose={modulos.handleCerrarMensaje} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}><Alert onClose={modulos.handleCerrarMensaje} severity="success" variant="filled" sx={{ width: '100%' }}>{modulos.mensaje}</Alert></Snackbar>
      <Snackbar open={Boolean(modulos.error)} autoHideDuration={5000} onClose={modulos.handleCerrarError} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}><Alert onClose={modulos.handleCerrarError} severity="error" variant="filled" sx={{ width: '100%' }}>{modulos.error}</Alert></Snackbar>
    </Box>
  </CompactModuleTheme>
}
