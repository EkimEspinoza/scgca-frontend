// Gestiona búsqueda, paginación y mantenimiento de Dim_Modulo.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { actualizarModulo, cambiarEstadoModulo, crearModulo, obtenerModulos } from '../services/moduloService'

const formularioInicial = { Cod_Modulo: '' }

export function useModulo() {
  const [modulos, setModulos] = useState([])
  const [loading, setLoading] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [cambiandoEstado, setCambiandoEstado] = useState(false)
  const [exportando, setExportando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [pagina, setPagina] = useState(0)
  const [registrosPorPagina, setRegistrosPorPagina] = useState(10)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [modoEdicion, setModoEdicion] = useState(false)
  const [moduloSeleccionado, setModuloSeleccionado] = useState(null)
  const [tipoCambioEstado, setTipoCambioEstado] = useState(null)
  const [formulario, setFormulario] = useState(formularioInicial)
  const [erroresFormulario, setErroresFormulario] = useState({})
  const inicializado = useRef(false)

  const cargarModulos = useCallback(async () => {
    try { setLoading(true); setError(''); setModulos(await obtenerModulos()) }
    catch (err) { console.error('Error cargando módulos:', err); setError(err?.message || 'No se pudieron cargar los módulos.') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { if (!inicializado.current) { inicializado.current = true; cargarModulos() } }, [cargarModulos])

  const modulosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleUpperCase('es')
    return modulos.filter((modulo) => {
      const coincideTexto = modulo.Cod_Modulo.toLocaleUpperCase('es').includes(texto)
      const activo = Number(modulo.estado) === 1
      const coincideEstado = filtroEstado === 'todos' || (filtroEstado === 'activos' && activo) || (filtroEstado === 'inactivos' && !activo)
      return coincideTexto && coincideEstado
    })
  }, [modulos, busqueda, filtroEstado])
  const modulosPaginados = useMemo(() => modulosFiltrados.slice(pagina * registrosPorPagina, (pagina + 1) * registrosPorPagina), [modulosFiltrados, pagina, registrosPorPagina])

  const handleCambioBusqueda = (event) => { setBusqueda(event.target.value.toLocaleUpperCase('es')); setPagina(0) }
  const handleCambioFiltroEstado = (value) => { setFiltroEstado(value); setPagina(0) }
  const handleChangePagina = (_event, nuevaPagina) => setPagina(nuevaPagina)
  const handleChangeRegistrosPorPagina = (event) => { setRegistrosPorPagina(Number(event.target.value)); setPagina(0) }
  const handleNuevo = () => { setModoEdicion(false); setModuloSeleccionado(null); setFormulario({ ...formularioInicial }); setErroresFormulario({}); setDialogOpen(true) }
  const handleEditar = (modulo) => { setModoEdicion(true); setModuloSeleccionado(modulo); setFormulario({ Cod_Modulo: modulo.Cod_Modulo }); setErroresFormulario({}); setDialogOpen(true) }
  const handleCerrarDialog = () => { if (guardando) return; setDialogOpen(false); setModuloSeleccionado(null); setFormulario({ ...formularioInicial }); setErroresFormulario({}) }
  const handleChangeFormulario = (event) => { const { name, value } = event.target; setFormulario((actual) => ({ ...actual, [name]: value.toLocaleUpperCase('es') })); setErroresFormulario((actual) => ({ ...actual, [name]: '' })) }

  const handleGuardar = async () => {
    const errores = /^[A-Z]{2}$/.test(formulario.Cod_Modulo.trim()) ? {} : { Cod_Modulo: 'Ingresa un código de dos letras, por ejemplo AF.' }
    setErroresFormulario(errores)
    if (Object.keys(errores).length) return
    try {
      setGuardando(true); setError('')
      if (modoEdicion) { await actualizarModulo(moduloSeleccionado.Cod_Modulo, formulario); setMensaje('Módulo actualizado correctamente.') }
      else { await crearModulo(formulario); setMensaje('Módulo creado correctamente.'); setPagina(0) }
      setDialogOpen(false); await cargarModulos()
    } catch (err) { setError(err?.message || 'No se pudo guardar el módulo.') }
    finally { setGuardando(false) }
  }

  const handleSolicitarCambioEstado = (modulo) => setTipoCambioEstado({ ...modulo, nuevoEstado: Number(modulo.estado) !== 1 ? 1 : 0 })
  const handleCerrarConfirmacionEstado = () => { if (!cambiandoEstado) setTipoCambioEstado(null) }
  const handleConfirmarCambioEstado = async () => {
    if (!tipoCambioEstado) return
    try {
      setCambiandoEstado(true); setError('')
      const actualizado = await cambiarEstadoModulo(tipoCambioEstado.Cod_Modulo, tipoCambioEstado.nuevoEstado)
      setModulos((actuales) => actuales.map((modulo) => modulo.Cod_Modulo === actualizado.Cod_Modulo ? actualizado : modulo))
      setMensaje(actualizado.estado === 1 ? 'Módulo reactivado.' : 'Módulo desactivado.'); setTipoCambioEstado(null)
    } catch (err) { setError(err?.message || 'No se pudo cambiar el estado del módulo.') }
    finally { setCambiandoEstado(false) }
  }
  const handleExportarExcel = async () => {
    try { setExportando(true); const { exportarModulosExcel } = await import('../services/excelService'); exportarModulosExcel(modulosFiltrados) }
    catch (err) { setError(err?.message || 'No se pudieron exportar los módulos.') }
    finally { setExportando(false) }
  }

  return {
    modulosPaginados, totalRegistros: modulosFiltrados.length, loading, guardando, cambiandoEstado, exportando, error, mensaje,
    busqueda, filtroEstado, pagina, registrosPorPagina, dialogOpen, modoEdicion, formulario, erroresFormulario, tipoCambioEstado,
    handleCambioBusqueda, handleCambioFiltroEstado, handleChangePagina, handleChangeRegistrosPorPagina, handleExportarExcel,
    handleNuevo, handleEditar, handleCerrarDialog, handleChangeFormulario, handleGuardar,
    handleSolicitarCambioEstado, handleCerrarConfirmacionEstado, handleConfirmarCambioEstado,
    handleCerrarMensaje: () => setMensaje(''), handleCerrarError: () => setError(''),
  }
}
