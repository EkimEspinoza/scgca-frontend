// Presenta búsqueda, importación incremental y alta de proveedores.
import { Add, CleaningServices, UploadFile } from '@mui/icons-material'
import { Box, Button, IconButton, Tooltip } from '@mui/material'
import FiltersToolbar from '../common/FiltersToolbar'
import PageHeader from '../common/PageHeader'
import SearchInput from '../common/SearchInput'

export default function ProveedorFilters({ loading, importando, busqueda, onImportarArchivo, onNuevo, onCambioBusqueda }) {
  const limpiar = () => onCambioBusqueda({ target: { value: '' } })
  return <>
    <PageHeader title="Proveedor" description="Consulta y administra el catálogo informativo de proveedores." />
    <FiltersToolbar disabled={loading || importando} actions={<>
      <Button className="app-excel-action-button" variant="outlined" color="inherit" component="label" startIcon={<UploadFile />} disabled={loading || importando}>
        Importar Excel
        <input hidden type="file" accept=".xlsx,.xls" onChange={(event) => { const archivo = event.target.files?.[0]; if (archivo) onImportarArchivo(archivo); event.target.value = '' }} />
      </Button>
      <Button className="app-create-action-button" variant="contained" startIcon={<Add />} onClick={onNuevo} disabled={loading || importando}>Nuevo proveedor</Button>
    </>}>
      <Box className="app-filters-row" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
        <Box sx={{ flex: '1 1 280px', minWidth: 0 }}>
          <SearchInput value={busqueda} onChange={onCambioBusqueda} placeholder="Buscar por RUC o nombre..." ariaLabel="Buscar proveedor por RUC o nombre" maxWidth="none" disabled={loading || importando} />
        </Box>
        <Tooltip title="Limpiar búsqueda" arrow>
          <span><IconButton className="app-clear-filters-icon" onClick={limpiar} disabled={!busqueda || loading || importando} size="small" color="primary" aria-label="Limpiar búsqueda de proveedores"><CleaningServices fontSize="small" /></IconButton></span>
        </Tooltip>
      </Box>
    </FiltersToolbar>
  </>
}
