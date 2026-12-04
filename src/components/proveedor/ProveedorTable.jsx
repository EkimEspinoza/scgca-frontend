// Presenta el listado paginado de RUC y nombres de proveedores.
import { Paper } from '@mui/material'
import DataTable from '../common/DataTable'
import Pagination from '../common/Pagination'

export default function ProveedorTable({ loading, proveedores, totalRegistros, busqueda, pagina, registrosPorPagina, onChangePagina, onChangeRegistrosPorPagina }) {
  const columnas = [
    { key: 'RUC', label: 'RUC', width: '20%', align: 'left' },
    { key: 'NOMBRE_PROVEEDOR', label: 'Nombre del proveedor', width: '80%' },
  ]

  return <Paper elevation={0} sx={{ width: '100%', minWidth: 0, minHeight: 0, flex: 1, display: 'flex', flexDirection: 'column', border: '1px solid', borderColor: 'divider', borderRadius: 1, overflow: 'hidden', backgroundColor: 'background.paper' }}>
    <DataTable columns={columnas} rows={proveedores} loading={loading} emptyMessage="No hay proveedores registrados." emptySearchMessage="No se encontraron proveedores con esa búsqueda." hasSearch={Boolean(busqueda.trim())} getRowKey={(proveedor) => proveedor.RUC} />
    <Pagination total={totalRegistros} pagina={pagina} registrosPorPagina={registrosPorPagina} onPageChange={onChangePagina} onRowsPerPageChange={onChangeRegistrosPorPagina} opciones={[25, 50, 100]} leadingContent={totalRegistros + (totalRegistros === 1 ? ' proveedor encontrado' : ' proveedores encontrados')} />
  </Paper>
}
