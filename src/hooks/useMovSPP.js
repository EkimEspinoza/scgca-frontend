// Coordina filtros, pestañas e importación segura de Mov. Servicios.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useEmpresa } from '../context/useEmpresa'
import {
  contarMovimientosSpp, insertarLoteMovSpp, listarMovimientosSpp, obtenerOpcionesFiltrosMovSpp, exportarMovimientosSpp, exportarResumenMensualSpp, obtenerResumenMensualSpp,
  obtenerLotesEnProceso, obtenerFilasPorLote, obtenerEmpresasMovSpp, parsearArchivoMovSpp, procesarLoteMovSpp, revalidarPendientesSpp, actualizarMovimientoSpp, eliminarMovimientoPendienteSpp,
} from '../services/movSPPService'

export function useMovSPP() {
  const { empresaActual } = useEmpresa()
  const idEmpresa = empresaActual?.id_empresa ?? null
  const anioActual = String(new Date().getFullYear())
  const [pestana, setPestana] = useState(0)
  const [conteos, setConteos] = useState({ procesados: 0, enProceso: 0, pendientes: 0 })
  const [filas, setFilas] = useState([])
  const [filasResumen, setFilasResumen] = useState([])
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [importando, setImportando] = useState(false)
  const [revalidandoPendientes, setRevalidandoPendientes] = useState(false)
  const [progreso, setProgreso] = useState({ actual: 0, total: 0 })
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [busquedaAplicada, setBusquedaAplicada] = useState('')
  const [estado, setEstado] = useState('')
  const [estadoResumen, setEstadoResumen] = useState('1')
  const [tipoCentroId, setTipoCentroId] = useState('')
  const [tipoCuentaId, setTipoCuentaId] = useState('')
  const [cuentaPk, setCuentaPk] = useState('')
  const [centroCostoPk, setCentroCostoPk] = useState('')
  const [opcionesFiltros, setOpcionesFiltros] = useState({ cuentas: [], centros: [], tipos: [], tiposCuenta: [] })
  const [cargandoOpciones, setCargandoOpciones] = useState(false)
  const [anio, setAnio] = useState(anioActual)
  const [fechaDesde, setFechaDesde] = useState(`${anioActual}-01-01`)
  const [fechaHasta, setFechaHasta] = useState(`${anioActual}-12-31`)
  const [pagina, setPagina] = useState(0)
  const [filasPorPagina, setFilasPorPagina] = useState(25)
  const [lotesAbiertos, setLotesAbiertos] = useState([])
  const [loteReanudando, setLoteReanudando] = useState('')
  const operacionLoteRef = useRef(false)
  const [archivoPendiente, setArchivoPendiente] = useState(null)
  const [registroEditar, setRegistroEditar] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [exportando, setExportando] = useState(false)
  const [registroCambioEstado, setRegistroCambioEstado] = useState(null)
  const [cambiandoEstadoId, setCambiandoEstadoId] = useState(null)
  const [registroEliminar, setRegistroEliminar] = useState(null)
  const [eliminandoId, setEliminandoId] = useState(null)

  const cargar = useCallback(async () => {
    if (fechaDesde > fechaHasta) {
      setFilas([])
      setFilasResumen([])
      setTotal(0)
      setCargando(false)
      return
    }
    setCargando(true)
    try {
      const filtros = { idEmpresa, fechaDesde, fechaHasta }
      const [resultado, resumen] = await Promise.all([
        pestana === 3
          ? obtenerResumenMensualSpp({ ...filtros, tipoCuentaId, estado: estadoResumen })
          : listarMovimientosSpp({ ...filtros, pestana, busqueda: busquedaAplicada, estado, tipoCuentaId, cuentasTipoPk: tipoCuentaId ? opcionesFiltros.cuentas.filter((cuenta) => String(cuenta.Id_Tipo_Cuenta) === String(tipoCuentaId)).map((cuenta) => cuenta.CUENTA_PK) : null, cuentaPk, centroCostoPk, centrosTipoPk: tipoCentroId ? opcionesFiltros.centros.filter((centro) => String(centro.id_tip_cc) === String(tipoCentroId)).map((centro) => centro.cod_cc_pk) : null, pagina, filasPorPagina }),
        contarMovimientosSpp(filtros),
      ])
      if (pestana === 3) {
        setFilasResumen(resultado)
        setFilas([])
        setTotal(resultado.length)
      } else {
        setFilas(resultado.filas)
        setTotal(resultado.total)
        setFilasResumen([])
      }
      setConteos(resumen)
      if (pestana === 1) {
        const lotes = await obtenerLotesEnProceso()
        const conConteo = await Promise.all(lotes.map(async (item) => ({ ...item, cantidad: await obtenerFilasPorLote(item.lote_id) })))
        setLotesAbiertos(conConteo.filter((item) => item.cantidad > 0))
      } else setLotesAbiertos([])
    } catch (err) {
      console.error('Error cargando Mov. Servicios:', err)
      setError(err?.message || 'No se pudieron cargar los movimientos de Servicios.')
      setFilas([])
      setFilasResumen([])
      setTotal(0)
    } finally {
      setCargando(false)
    }
  }, [idEmpresa, fechaDesde, fechaHasta, pestana, busquedaAplicada, estado, estadoResumen, tipoCentroId, tipoCuentaId, cuentaPk, centroCostoPk, opcionesFiltros.centros, opcionesFiltros.cuentas, pagina, filasPorPagina])

  useEffect(() => { void cargar() }, [cargar])
  useEffect(() => {
    const timer = setTimeout(() => { setBusquedaAplicada(busqueda.trim()); setPagina(0) }, 350)
    return () => clearTimeout(timer)
  }, [busqueda])

  useEffect(() => {
    let vigente = true
    setCargandoOpciones(true)
    obtenerOpcionesFiltrosMovSpp({ pestana: pestana === 3 ? 0 : pestana, idEmpresa, fechaDesde, fechaHasta })
      .then((opciones) => {
        if (!vigente) return
        setOpcionesFiltros(opciones)
      })
      .catch((err) => { if (vigente) setError(err?.message || 'No se pudieron cargar las opciones de filtros.') })
      .finally(() => { if (vigente) setCargandoOpciones(false) })
    return () => { vigente = false }
  }, [pestana, idEmpresa, fechaDesde, fechaHasta])

  useEffect(() => {
    if (tipoCentroId && !opcionesFiltros.tipos.some((tipo) => String(tipo.id_tip_cc) === String(tipoCentroId))) setTipoCentroId('')
    if (tipoCuentaId && !opcionesFiltros.tiposCuenta.some((tipo) => String(tipo.Id_Tipo_Cuenta) === String(tipoCuentaId))) setTipoCuentaId('')
    if (cuentaPk && !opcionesFiltros.cuentas.some((cuenta) => String(cuenta.CUENTA_PK) === String(cuentaPk) && (!tipoCuentaId || String(cuenta.Id_Tipo_Cuenta) === String(tipoCuentaId)))) setCuentaPk('')
    if (centroCostoPk && !opcionesFiltros.centros.some((centro) => String(centro.cod_cc_pk) === String(centroCostoPk) && (!tipoCentroId || String(centro.id_tip_cc) === String(tipoCentroId)))) setCentroCostoPk('')
  }, [opcionesFiltros, tipoCentroId, tipoCuentaId, cuentaPk, centroCostoPk])

  const prepararArchivo = async (file) => {
    if (!file) return
    setError('')
    setMensaje('')
    try {
      const registros = await parsearArchivoMovSpp(file)
      const firmas = new Map()
      registros.forEach((fila) => {
        const firma = JSON.stringify(fila)
        firmas.set(firma, (firmas.get(firma) ?? 0) + 1)
      })
      const duplicados = registros.filter((fila) => firmas.get(JSON.stringify(fila)) > 1).length
      const empresasIds = [...new Set(registros.map((fila) => Number(fila.cod_empresa)))].sort((a, b) => a - b)
      const empresasCatalogo = await obtenerEmpresasMovSpp(empresasIds)
      const porId = new Map(empresasCatalogo.map((empresa) => [Number(empresa.id_empresa), empresa]))
      setArchivoPendiente({
        nombre: file.name,
        filas: registros,
        total: registros.length,
        duplicados,
        empresas: empresasIds.map((id) => porId.get(id) ?? { id_empresa: id, descripcion: `Empresa ${id}` }),
        periodos: [...new Set(registros.map((fila) => fila.fecha.slice(0, 7)))].sort(),
      })
    } catch (err) {
      setError(err?.message || 'No se pudo leer el archivo Excel.')
    }
  }

  const cancelarImportacion = () => { if (!importando) setArchivoPendiente(null) }

  const confirmarImportacion = async () => {
    if (!archivoPendiente || operacionLoteRef.current) return
    operacionLoteRef.current = true
    const loteId = crypto.randomUUID()
    setImportando(true)
    setError('')
    setMensaje('')
    setProgreso({ actual: 0, total: archivoPendiente.total })
    setPestana(1)
    setPagina(0)
    try {
      await insertarLoteMovSpp(loteId, archivoPendiente.filas, (actual, totalRegistros) => setProgreso({ actual, total: totalRegistros }))
      const resultado = await procesarLoteMovSpp(loteId)
      const omitidos = Number(resultado.filas_omitidas_asiento_existente ?? 0)
      const estados = Number(resultado.asientos_estado_actualizado ?? 0)
      const detalleAsientos = [
        omitidos ? `${omitidos.toLocaleString('es-PE')} filas de asientos ya registrados fueron omitidas` : '',
        estados ? `se actualizó el estado de ${estados.toLocaleString('es-PE')} asientos sin modificar sus detalles` : '',
      ].filter(Boolean).join('; ')
      setMensaje(`Importación finalizada: ${Number(resultado.procesados ?? 0).toLocaleString('es-PE')} procesados y ${Number(resultado.pendientes ?? 0).toLocaleString('es-PE')} enviados a Pendientes.${detalleAsientos ? ` ${detalleAsientos}.` : ''}`)
      setArchivoPendiente(null)
    } catch (err) {
      console.error('Error importando Mov. Servicios:', err)
      setError(`${err?.message || 'No se pudo completar la importación.'} Si el lote quedó en proceso, puedes reanudarlo desde esta pestaña.`)
    } finally {
      operacionLoteRef.current = false
      setImportando(false)
      await cargar()
    }
  }

  const reanudar = async (loteId) => {
    if (operacionLoteRef.current) return
    operacionLoteRef.current = true
    setLoteReanudando(loteId)
    setError('')
    setMensaje('')
    try {
      const resultado = await procesarLoteMovSpp(loteId)
      const omitidos = Number(resultado.filas_omitidas_asiento_existente ?? 0)
      const estados = Number(resultado.asientos_estado_actualizado ?? 0)
      const detalleAsientos = [
        omitidos ? `${omitidos.toLocaleString('es-PE')} filas de asientos ya registrados fueron omitidas` : '',
        estados ? `se actualizó el estado de ${estados.toLocaleString('es-PE')} asientos sin modificar sus detalles` : '',
      ].filter(Boolean).join('; ')
      setMensaje(`Lote reanudado: ${Number(resultado.procesados ?? 0).toLocaleString('es-PE')} procesados y ${Number(resultado.pendientes ?? 0).toLocaleString('es-PE')} pendientes.${detalleAsientos ? ` ${detalleAsientos}.` : ''}`)
    } catch (err) {
      setError(err?.message || 'No se pudo reanudar el lote.')
    } finally {
      operacionLoteRef.current = false
      setLoteReanudando('')
      await cargar()
    }
  }

  const editarMovimiento = (fila) => setRegistroEditar(fila)
  const cerrarEdicion = () => { if (!guardando) setRegistroEditar(null) }
  const guardarEdicion = async (datos) => {
    if (!registroEditar || guardando) return
    setGuardando(true)
    setError('')
    try {
      await actualizarMovimientoSpp({ pestana, idMovimiento: registroEditar.id_mov_spp, datos })
      setRegistroEditar(null)
      setMensaje('El movimiento se actualizó correctamente.')
      await cargar()
    } catch (err) {
      console.error('Error actualizando movimiento de Servicios:', err)
      setError(err?.message || 'No se pudo actualizar el movimiento de Servicios.')
    } finally { setGuardando(false) }
  }
  const solicitarCambioEstado = (fila, activo) => setRegistroCambioEstado({ ...fila, nuevoEstado: activo ? 1 : 0 })
  const confirmarCambioEstado = async () => {
    if (!registroCambioEstado || cambiandoEstadoId) return
    const fila = registroCambioEstado
    const id = Number(fila.id_mov_spp)
    setCambiandoEstadoId(id)
    setError('')
    try {
      await actualizarMovimientoSpp({ pestana, idMovimiento: id, datos: { estado: fila.nuevoEstado } })
      setRegistroCambioEstado(null)
      await cargar()
    } catch (err) {
      setError(err?.message || 'No se pudo actualizar el estado del movimiento.')
    } finally {
      setCambiandoEstadoId(null)
    }
  }
  const solicitarEliminar = (fila) => { if (pestana === 2) setRegistroEliminar(fila) }
  const confirmarEliminar = async () => {
    if (pestana !== 2 || !registroEliminar || eliminandoId) return
    const id = Number(registroEliminar.id_mov_spp)
    setEliminandoId(id)
    setError('')
    try {
      await eliminarMovimientoPendienteSpp(id)
      setRegistroEliminar(null)
      setMensaje('El movimiento pendiente se eliminó correctamente.')
      await cargar()
    } catch (err) {
      setError(err?.message || 'No se pudo eliminar el movimiento pendiente.')
    } finally { setEliminandoId(null) }
  }
  const exportar = async () => {
    if (![0, 2, 3].includes(pestana) || exportando || fechaDesde > fechaHasta) return
    setExportando(true)
    setError('')
    try {
      if (pestana === 3) {
        const cantidad = exportarResumenMensualSpp(filasResumen, { fechaDesde, fechaHasta })
        setMensaje(`Se exportaron ${cantidad.toLocaleString('es-PE')} filas del resumen mensual filtrado.`)
        return
      }
      const cantidad = await exportarMovimientosSpp({
        pestana, idEmpresa, fechaDesde, fechaHasta, busqueda: busquedaAplicada, estado, cuentaPk, centroCostoPk,
        tipoCuentaId, cuentasTipoPk: tipoCuentaId ? opcionesFiltros.cuentas.filter((cuenta) => String(cuenta.Id_Tipo_Cuenta) === String(tipoCuentaId)).map((cuenta) => cuenta.CUENTA_PK) : null,
        centrosTipoPk: tipoCentroId ? opcionesFiltros.centros.filter((centro) => String(centro.id_tip_cc) === String(tipoCentroId)).map((centro) => centro.cod_cc_pk) : null,
      })
      setMensaje(`Se exportaron ${cantidad.toLocaleString('es-PE')} registros filtrados.`)
    } catch (err) {
      setError(err?.message || 'No se pudo exportar Mov. Servicios.')
    } finally { setExportando(false) }
  }
  const revalidarPendientes = async () => {
    if (pestana !== 2) return
    if (fechaDesde > fechaHasta) { setError('El mes inicial no puede ser posterior al mes final.'); return }
    setRevalidandoPendientes(true)
    setError('')
    setMensaje('')
    try {
      const resultado = await revalidarPendientesSpp({ idEmpresa, fechaDesde, fechaHasta })
      setMensaje(`Revisión completada: ${Number(resultado.revisados ?? 0).toLocaleString('es-PE')} revisados, ${Number(resultado.procesados ?? 0).toLocaleString('es-PE')} pasaron a Procesados y ${Number(resultado.pendientes ?? 0).toLocaleString('es-PE')} continúan pendientes.`)
      await cargar()
    } catch (err) {
      console.error('Error revalidando pendientes de Mov. Servicios:', err)
      setError(err?.message || 'No se pudieron revalidar los pendientes de Mov. Servicios.')
    } finally { setRevalidandoPendientes(false) }
  }
  const cambiarAnio = (valor) => {
    setAnio(valor)
    setFechaDesde(`${valor}-01-01`)
    setFechaHasta(`${valor}-12-31`)
    setPagina(0)
  }
  const cambiarDesde = (mes) => {
    if (!mes) return
    setAnio(mes.slice(0, 4))
    setFechaDesde(`${mes}-01`)
    setPagina(0)
  }
  const cambiarHasta = (mes) => {
    if (!mes) return
    const [year, month] = mes.split('-').map(Number)
    setAnio(String(year))
    setFechaHasta(`${mes}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`)
    setPagina(0)
  }
  const cambiarPestana = (_event, valor) => { setPestana(valor); setPagina(0) }
  const cambiarFilasPorPagina = (event) => { setFilasPorPagina(Number(event.target.value)); setPagina(0) }
  const limpiarFiltros = () => { setBusqueda(''); setBusquedaAplicada(''); setEstado(''); setEstadoResumen('1'); setTipoCentroId(''); setTipoCuentaId(''); setCuentaPk(''); setCentroCostoPk(''); cambiarAnio(anioActual) }

  return {
    pestana, cambiarPestana, conteos, filas, filasResumen, total, cargando, error, setError, mensaje, setMensaje,
    busqueda, setBusqueda, estado, setEstado, estadoResumen, setEstadoResumen, tipoCentroId, setTipoCentroId, tipoCuentaId, setTipoCuentaId, cuentaPk, setCuentaPk, centroCostoPk, setCentroCostoPk, opcionesFiltros, cargandoOpciones, anio, cambiarAnio, fechaDesde, fechaHasta, cambiarDesde, cambiarHasta, exportar, exportando,
    pagina, setPagina, filasPorPagina, cambiarFilasPorPagina, prepararArchivo, confirmarImportacion,
    cancelarImportacion, archivoPendiente, importando, progreso, lotesAbiertos, loteReanudando,
    reanudar, limpiarFiltros, revalidarPendientes, revalidandoPendientes, editarMovimiento, registroEditar, cerrarEdicion, guardarEdicion, guardando, solicitarCambioEstado, registroCambioEstado, setRegistroCambioEstado, confirmarCambioEstado, cambiandoEstadoId, solicitarEliminar, registroEliminar, setRegistroEliminar, confirmarEliminar, eliminandoId, refrescar: cargar,
  }
}
