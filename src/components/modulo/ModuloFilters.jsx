// Presenta los filtros y acciones del catálogo Dim_Modulo.
import CatalogFiltersToolbar from '../common/CatalogFiltersToolbar'

export default function ModuloFilters({ loading, totalRegistros, busqueda, filtroEstado, error, onExportar, onNuevo, onCambioBusqueda, onCambioEstado, onCerrarError }) {
  return <CatalogFiltersToolbar
    title="Módulo"
    description="Administra los códigos de módulos funcionales."
    loading={loading}
    totalRegistros={totalRegistros}
    busqueda={busqueda}
    filtroEstado={filtroEstado}
    error={error}
    onExportar={onExportar}
    onCreate={onNuevo}
    onCambioBusqueda={onCambioBusqueda}
    onCambioEstado={onCambioEstado}
    onCerrarError={onCerrarError}
    searchPlaceholder="Buscar código de módulo..."
    searchLabel="Buscar módulo"
    createLabel="Nuevo Módulo"
    showInlineClear
    showResultCount={false}
  />
}
