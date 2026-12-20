
import useTipoCambio from '../../hooks/useTipoCambio'
import { formatearPeriodo } from '../../hooks/tipoCambioFormatters'
import { Alert, Box, Paper, Typography } from '@mui/material'
import { CurrencyExchange } from '@mui/icons-material'
import SearchInput from '../../components/common/SearchInput'
import PageHeader from '../../components/common/PageHeader'
import CompactModuleTheme from '../../components/common/CompactModuleTheme'
import { ActiveFilterChips } from '../../components/common/FiltersToolbar'
import TipoCambioTable from '../../components/TipoCambioTable'
import TipoCambioDialogs from '../../components/TipoCambioDialogs'

function TipoCambio() {
    const {
        siguientePeriodo, ultimoTipoCambio, propuesta, setPropuesta, tipoSeleccionado,
        formulario, erroresFormulario, loading, consultando, guardando, error, setError, mensaje, setMensaje,
        dialogEdicionOpen, dialogPropuestaOpen, setDialogPropuestaOpen,
        busqueda, pagina, registrosPorPagina, tiposCambioFiltrados, tiposCambioPaginados,
        handleCambioBusqueda, handleChangePagina, handleChangeRegistrosPorPagina,
        handlePrepararIngresoManual, handleConfirmarPropuesta, handleEditarTipo, handleCerrarEdicion,
        handleChangeFormulario, handleGuardarEdicion,
    } = useTipoCambio()

    const handleCerrarMensaje = () => setMensaje('')
    const handleCerrarError = () => setError('')

    const totalRegistros = tiposCambioFiltrados.length
    // RENDER
    // =========================================================
    return (
        <CompactModuleTheme>
        <Box
            className="app-module-flow"
            sx={{
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'auto',
                pb: 1
            }}
        >

            {/* ENCABEZADO */}

            {/* TARJETAS DE PERÍODOS */}
            
            {/* INGRESO MANUAL */}
            
            {/* Contenedor horizontal de consulta e histórico */}
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr)',
                    gap: 2,
                    alignItems: 'start'
                }}
            >
                {/* Panel de ingreso manual */}
                <Paper
                    elevation={0}
                    sx={{
                        p: 2.5,
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        backgroundColor: 'background.paper',
                        minWidth: 0
                    }}
                >
                    {/* Estado del cierre mensual automático */}
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                        <Box sx={{ color: 'success.main', display: 'flex', mt: 0.25 }}>
                            <CurrencyExchange />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                            <Typography variant="subtitle1" fontWeight={700}>
                                Cierre mensual automático
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                El sistema revisa el siguiente periodo todos los días a las 5:00 a. m., hora de Lima.
                            </Typography>
                        </Box>
                    </Box>

                    <Box
                        sx={{
                            mt: 2,
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                            gap: 1.5
                        }}
                    >
                        <Box
                            sx={{
                                p: 1.5,
                                borderRadius: 1,
                                backgroundColor: 'action.hover',
                                minWidth: 0
                            }}
                        >
                            <Typography variant="body2" color="text.secondary">
                                Siguiente periodo por cerrar
                            </Typography>
                            <Typography variant="body1" fontWeight={700}>
                                {siguientePeriodo
                                    ? formatearPeriodo(siguientePeriodo.anho, siguientePeriodo.mes)
                                    : 'No disponible'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {siguientePeriodo
                                    ? 'Se incorporará al finalizar el mes si está registrada su cotización exacta.'
                                    : 'Revisa que exista un histórico mensual inicial en TipoCambio.'}
                            </Typography>
                        </Box>

                        <Box
                            sx={{
                                p: 1.5,
                                borderRadius: 1,
                                backgroundColor: 'action.hover',
                                minWidth: 0
                            }}
                        >
                            <Typography variant="body2" color="text.secondary">
                                Último periodo registrado
                            </Typography>
                            <Typography variant="body1" fontWeight={700}>
                                {ultimoTipoCambio
                                    ? formatearPeriodo(ultimoTipoCambio.anho, ultimoTipoCambio.mes)
                                    : 'Sin periodos registrados'}
                            </Typography>
                            {ultimoTipoCambio && (
                                <Typography variant="caption" color="text.secondary">
                                    Venta: {Number(ultimoTipoCambio.tipo_cambio).toFixed(3)}
                                </Typography>
                            )}
                        </Box>
                    </Box>
                    <Alert severity="info" sx={{ mt: 2, borderRadius: 1 }}>
                        Si aún falta la Venta del último día calendario en historial_TC, se notificará a ADMIN y se volverá a intentar al día siguiente.
                    </Alert>
                </Paper>


                {/* Panel del histórico de tipos de cambio */}
                <Paper
                    elevation={0}
                    sx={{
                        p: 2.5,
                        pb: 1.5,
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        backgroundColor: 'background.paper',
                        minWidth: 0
                    }}
                >
                    {/* Encabezado y buscador del histórico */}
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(320px, 0.9fr)' },
                            alignItems: 'center',
                            gap: 2,
                            width: '100%',
                            minWidth: 0,
                        }}
                    >
                        <Box sx={{ minWidth: 0 }}>
                            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 0.5 }}>
                                Histórico de tipos de cambio
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Consulta y administra los valores mensuales compartidos por las empresas.
                            </Typography>
                        </Box>
                        <SearchInput
                            value={busqueda}
                            onChange={handleCambioBusqueda}
                            placeholder="Buscar por año, mes, tipo de cambio o estado..."
                            ariaLabel="Buscar en el histórico de tipos de cambio"
                            maxWidth="100%"
                        />
                        <Box sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}>
                        <ActiveFilterChips
                            filters={busqueda.trim() ? [{ id: 'busqueda', label: `Búsqueda: ${busqueda}`, onRemove: () => handleCambioBusqueda({ target: { value: '' } }) }] : []}
                            onClear={busqueda.trim() ? () => handleCambioBusqueda({ target: { value: '' } }) : undefined}
                        />
                        </Box>
                    </Box>
                    {/* Mantén aquí la tabla del histórico y su paginación */}
                </Paper>
            </Box>
            
            <TipoCambioTable
                rows={tiposCambioPaginados}
                loading={loading}
                busqueda={busqueda}
                total={totalRegistros}
                pagina={pagina}
                registrosPorPagina={registrosPorPagina}
                onEdit={handleEditarTipo}
                onPageChange={handleChangePagina}
                onRowsPerPageChange={handleChangeRegistrosPorPagina}
            />

            <TipoCambioDialogs
                dialogPropuestaOpen={dialogPropuestaOpen}
                setDialogPropuestaOpen={setDialogPropuestaOpen}
                guardando={guardando}
                propuesta={propuesta}
                setPropuesta={setPropuesta}
                handleConfirmarPropuesta={handleConfirmarPropuesta}
                dialogEdicionOpen={dialogEdicionOpen}
                handleCerrarEdicion={handleCerrarEdicion}
                tipoSeleccionado={tipoSeleccionado}
                formulario={formulario}
                handleChangeFormulario={handleChangeFormulario}
                erroresFormulario={erroresFormulario}
                handleGuardarEdicion={handleGuardarEdicion}
                mensaje={mensaje}
                handleCerrarMensaje={handleCerrarMensaje}
                error={error}
                handleCerrarError={handleCerrarError}
            />
        </Box>
        </CompactModuleTheme>
    )
}

export default TipoCambio
