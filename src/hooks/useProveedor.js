// Gestiona búsqueda, altas y carga incremental del catálogo de proveedores.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { analizarExcelProveedores, crearProveedor, importarProveedoresNuevos, obtenerProveedores } from '../services/proveedorService'

const formularioInicial = { RUC: '', NOMBRE_PROVEEDOR: '' }

export function useProveedor() {
  const [proveedores, setProveedores] = useState([])
  const [loading, setLoading] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [importando, setImportando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(0)
  const [registrosPorPagina, setRegistrosPorPagina] = useState(25)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [formulario, setFormulario] = useState(formularioInicial)
  const [erroresFormulario, setErroresFormulario] = useState({})
  const [vistaImportacion, setVistaImportacion] = useState(null)

  const cargarProveedores = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      setProveedores(await obtenerProveedores())
    } catch (err) {
      console.error('Error cargando proveedores:', err)
      setError(err?.message || 'No se pudieron cargar los proveedores.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { cargarProveedores() }, [cargarProveedores])

  const proveedoresFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase('es')
    if (!texto) return proveedores
    return proveedores.filter((proveedor) =>
      String(proveedor.RUC).includes(texto) ||
      proveedor.NOMBRE_PROVEEDOR.toLocaleLowerCase('es').includes(texto))
  }, [proveedores, busqueda])

  const proveedoresPaginados = useMemo(() =>
    proveedoresFiltrados.slice(pagina * registrosPorPagina, (pagina + 1) * registrosPorPagina),
  [proveedoresFiltrados, pagina, registrosPorPagina])

  const handleCambioBusqueda = (event) => { setBusqueda(event.target.value); setPagina(0) }
  const handleChangePagina = (_event, nuevaPagina) => setPagina(nuevaPagina)
  const handleChangeRegistrosPorPagina = (event) => { setRegistrosPorPagina(Number(event.target.value)); setPagina(0) }
  const handleNuevo = () => { setFormulario({ ...formularioInicial }); setErroresFormulario({}); setDialogOpen(true) }
  const handleCerrarDialog = () => { if (!guardando) setDialogOpen(false) }
  const handleChangeFormulario = (event) => {
    const { name, value } = event.target
    setFormulario((actual) => ({ ...actual, [name]: name === 'RUC' ? value.replace(/\D/g, '').slice(0, 11) : value.toLocaleUpperCase('es') }))
    setErroresFormulario((actual) => ({ ...actual, [name]: '' }))
  }
  const handleGuardar = async () => {
    const errores = {}
    if (!/^\d{11}$/.test(formulario.RUC)) errores.RUC = 'El RUC debe tener exactamente 11 dígitos.'
    if (!formulario.NOMBRE_PROVEEDOR.trim()) errores.NOMBRE_PROVEEDOR = 'Ingresa el nombre del proveedor.'
    if (proveedores.some((proveedor) => String(proveedor.RUC) === formulario.RUC)) errores.RUC = 'Ya existe un proveedor con este RUC.'
    setErroresFormulario(errores)
    if (Object.keys(errores).length) return
    try {
      setGuardando(true)
      setError('')
      await crearProveedor(formulario)
      setDialogOpen(false)
      setMensaje('Proveedor creado correctamente.')
      setPagina(0)
      await cargarProveedores()
    } catch (err) {
      setError(err?.code === '23505' ? 'Ya existe un proveedor con este RUC.' : err?.message || 'No se pudo crear el proveedor.')
    } finally {
      setGuardando(false)
    }
  }
  const handleSeleccionarArchivo = async (archivo) => {
    try {
      setImportando(true)
      setError('')
      const analisis = await analizarExcelProveedores(archivo)
      const existentes = new Set(proveedores.map((proveedor) => String(proveedor.RUC)))
      const filasNuevas = analisis.filas.filter((fila) => !existentes.has(String(fila.RUC)))
      const repetidosRegistrados = analisis.filas.length - filasNuevas.length
      setVistaImportacion({
        nombreArchivo: archivo.name,
        ...analisis,
        filasNuevas,
        repetidos: repetidosRegistrados + analisis.repetidasArchivo,
      })
    } catch (err) {
      setError(err?.message || 'No se pudo leer el archivo Excel.')
    } finally {
      setImportando(false)
    }
  }
  const handleCerrarImportacion = () => { if (!importando) setVistaImportacion(null) }
  const handleConfirmarImportacion = async () => {
    if (!vistaImportacion?.filasNuevas.length) return
    try {
      setImportando(true)
      setError('')
      const nuevosGuardados = await importarProveedoresNuevos(vistaImportacion.filasNuevas)
      const repetidosAlGuardar = vistaImportacion.filasNuevas.length - nuevosGuardados
      const omitidos = vistaImportacion.repetidos + repetidosAlGuardar
      const invalidos = vistaImportacion.invalidas
      setVistaImportacion(null)
      setMensaje('Se registraron ' + nuevosGuardados + ' proveedores nuevos; se omitieron ' + omitidos + ' por RUC repetido' + (invalidos ? ' y ' + invalidos + ' filas inválidas.' : '.'))
      setPagina(0)
      await cargarProveedores()
    } catch (err) {
      setError(err?.message || 'No se pudo completar la importación.')
    } finally {
      setImportando(false)
    }
  }

  return {
    proveedoresPaginados, totalRegistros: proveedoresFiltrados.length, loading, guardando, importando, error, mensaje, busqueda,
    pagina, registrosPorPagina, dialogOpen, formulario, erroresFormulario, vistaImportacion,
    handleCambioBusqueda, handleChangePagina, handleChangeRegistrosPorPagina,
    handleNuevo, handleCerrarDialog, handleChangeFormulario, handleGuardar,
    handleSeleccionarArchivo, handleCerrarImportacion, handleConfirmarImportacion,
    handleCerrarMensaje: () => setMensaje(''), handleCerrarError: () => setError(''),
  }
}
