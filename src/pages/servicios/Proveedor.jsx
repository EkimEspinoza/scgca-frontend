// Conecta búsqueda, tabla, alta e importación incremental de proveedores.
import { Alert, Box, Snackbar } from '@mui/material'
import CompactModuleTheme from '../../components/common/CompactModuleTheme'
import ProveedorFilters from '../../components/proveedor/ProveedorFilters'
import ProveedorForm from '../../components/proveedor/ProveedorForm'
import ProveedorImportDialog from '../../components/proveedor/ProveedorImportDialog'
import ProveedorTable from '../../components/proveedor/ProveedorTable'
import { useProveedor } from '../../hooks/useProveedor'

export default function Proveedor() {
  const proveedores = useProveedor()
  return <CompactModuleTheme>
    <Box className="app-module-flow" sx={{ width: '100%', height: '100%', minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', overflowX: 'hidden', overflowY: 'auto' }}>
      <ProveedorFilters loading={proveedores.loading} importando={proveedores.importando} busqueda={proveedores.busqueda} onImportarArchivo={proveedores.handleSeleccionarArchivo} onNuevo={proveedores.handleNuevo} onCambioBusqueda={proveedores.handleCambioBusqueda} />
      <ProveedorTable loading={proveedores.loading} proveedores={proveedores.proveedoresPaginados} totalRegistros={proveedores.totalRegistros} busqueda={proveedores.busqueda} pagina={proveedores.pagina} registrosPorPagina={proveedores.registrosPorPagina} onChangePagina={proveedores.handleChangePagina} onChangeRegistrosPorPagina={proveedores.handleChangeRegistrosPorPagina} />
      <ProveedorForm open={proveedores.dialogOpen} formulario={proveedores.formulario} erroresFormulario={proveedores.erroresFormulario} guardando={proveedores.guardando} onClose={proveedores.handleCerrarDialog} onChange={proveedores.handleChangeFormulario} onSubmit={proveedores.handleGuardar} />
      <ProveedorImportDialog vista={proveedores.vistaImportacion} importando={proveedores.importando} onClose={proveedores.handleCerrarImportacion} onConfirmar={proveedores.handleConfirmarImportacion} />
      <Snackbar open={Boolean(proveedores.mensaje)} autoHideDuration={5000} onClose={proveedores.handleCerrarMensaje} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}><Alert onClose={proveedores.handleCerrarMensaje} severity="success" variant="filled" sx={{ width: '100%' }}>{proveedores.mensaje}</Alert></Snackbar>
      <Snackbar open={Boolean(proveedores.error)} autoHideDuration={6000} onClose={proveedores.handleCerrarError} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}><Alert onClose={proveedores.handleCerrarError} severity="error" variant="filled" sx={{ width: '100%' }}>{proveedores.error}</Alert></Snackbar>
    </Box>
  </CompactModuleTheme>
}
