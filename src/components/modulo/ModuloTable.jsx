// Presenta códigos, estados y paginación del catálogo Dim_Modulo.
import { Edit as EditIcon } from '@mui/icons-material'
import { Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Paper, Switch, Tooltip, Typography } from '@mui/material'
import DataTable from '../common/DataTable'
import Pagination from '../common/Pagination'
import StatusChip from '../common/StatusChip'

export default function ModuloTable({ loading, modulos, totalRegistros, busqueda, filtroEstado, pagina, registrosPorPagina, cambiandoEstado, tipoCambioEstado, onEditar, onSolicitarCambioEstado, onChangePagina, onChangeRegistrosPorPagina, onCerrarConfirmacionEstado, onConfirmarCambioEstado }) {
  const columnas = [
    { key: 'Cod_Modulo', label: 'Código de módulo', width: '55%' },
    { key: 'estado', label: 'Estado', width: '25%', render: (modulo) => {
      const activo = Number(modulo.estado) === 1
      return <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
        <Tooltip title={activo ? 'Desactivar módulo' : 'Reactivar módulo'}>
          <span><Switch checked={activo} onChange={() => onSolicitarCambioEstado(modulo)} disabled={cambiandoEstado} size="small" inputProps={{ 'aria-label': `${activo ? 'Desactivar' : 'Reactivar'} módulo ${modulo.Cod_Modulo}` }} /></span>
        </Tooltip>
        <StatusChip estado={activo} activoLabel="Activo" inactivoLabel="Inactivo" />
      </Box>
    } },
    { key: 'acciones', label: 'Acciones', width: '15%', align: 'center', sortable: false, render: (modulo) => <Tooltip title="Editar módulo"><IconButton size="small" onClick={() => onEditar(modulo)} aria-label={`Editar módulo ${modulo.Cod_Modulo}`}><EditIcon fontSize="small" /></IconButton></Tooltip> },
  ]

  return <Paper elevation={0} sx={{ width: '100%', minWidth: 0, minHeight: 0, flex: 1, display: 'flex', flexDirection: 'column', border: '1px solid', borderColor: 'divider', borderRadius: 1, overflow: 'hidden', backgroundColor: 'background.paper' }}>
    <DataTable columns={columnas} rows={modulos} loading={loading} emptyMessage="No existen módulos registrados." emptySearchMessage="No se encontraron módulos con esos filtros." hasSearch={Boolean(busqueda.trim()) || filtroEstado !== 'todos'} getRowKey={(modulo) => modulo.Cod_Modulo} />
    <Pagination total={totalRegistros} pagina={pagina} registrosPorPagina={registrosPorPagina} onPageChange={onChangePagina} onRowsPerPageChange={onChangeRegistrosPorPagina} leadingContent={`${totalRegistros} ${totalRegistros === 1 ? 'registro encontrado' : 'registros encontrados'}`} />
    <Dialog open={Boolean(tipoCambioEstado)} onClose={onCerrarConfirmacionEstado} maxWidth="xs" fullWidth>
      <DialogTitle>{tipoCambioEstado?.nuevoEstado === 1 ? 'Reactivar Módulo' : 'Desactivar Módulo'}</DialogTitle>
      <DialogContent><Typography>{tipoCambioEstado?.nuevoEstado === 1 ? `¿Deseas reactivar el módulo ${tipoCambioEstado?.Cod_Modulo}?` : `¿Deseas desactivar el módulo ${tipoCambioEstado?.Cod_Modulo}? El registro se conservará.`}</Typography></DialogContent>
      <DialogActions>
        <Button onClick={onCerrarConfirmacionEstado} disabled={cambiandoEstado}>Cancelar</Button>
        <Button variant="contained" color={tipoCambioEstado?.nuevoEstado === 1 ? 'success' : 'warning'} onClick={onConfirmarCambioEstado} disabled={cambiandoEstado} startIcon={cambiandoEstado ? <CircularProgress size={16} color="inherit" /> : undefined}>
          {cambiandoEstado ? 'Guardando…' : tipoCambioEstado?.nuevoEstado === 1 ? 'Reactivar' : 'Desactivar'}
        </Button>
      </DialogActions>
    </Dialog>
  </Paper>
}
