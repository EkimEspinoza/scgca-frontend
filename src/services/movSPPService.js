// Consulta, valida y mueve registros del flujo de Mov. Servicios.
import * as XLSX from 'xlsx'
import { supabase } from '../lib/supabase'

export const tablasMovSpp = ['mov_spp', 'mov_spp_proceso', 'mov_spp_pendiente']
const camposOrigen = ['COD_CUENTA', 'COD_CENTROCOSTO', 'RUC_PROVEEDOR', 'FECHA', 'NRO_ASIENTO', 'MODULO', 'GLOSA', 'DEBITOMN', 'CREDITOMN', 'DEBITOME', 'CREDITOME', 'COD_EMPRESA', 'DOCUMENTO', 'ETAPA_COSTO', 'CUENTA_PK', 'COD_CC_PK', 'NRO_ASIENTO_PK', 'ESTADOASIENTOSPP']
const mapeoCampos = {
  COD_CUENTA: 'cod_cuenta', COD_CENTROCOSTO: 'cod_centrocosto', RUC_PROVEEDOR: 'ruc_proveedor',
  FECHA: 'fecha', NRO_ASIENTO: 'nro_asiento', MODULO: 'modulo', GLOSA: 'glosa',
  DEBITOMN: 'debitomn', CREDITOMN: 'creditomn', DEBITOME: 'debitome', CREDITOME: 'creditome',
  COD_EMPRESA: 'cod_empresa', DOCUMENTO: 'documento', ETAPA_COSTO: 'etapa_costo',
  CUENTA_PK: 'cuenta_pk', COD_CC_PK: 'cod_cc_pk', NRO_ASIENTO_PK: 'nro_asiento_pk',
  ESTADOASIENTOSPP: 'estado', OBSERVACION: 'observacion',
}

function normalizarEncabezado(value) {
  return String(value ?? '').trim().toLocaleUpperCase('es-PE').replace(/\s+/g, '_')
}

function parsearFecha(value) {
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-')
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value)
    if (parsed) return [parsed.y, String(parsed.m).padStart(2, '0'), String(parsed.d).padStart(2, '0')].join('-')
  }
  const text = String(value ?? '').trim()
  const latino = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (latino) return `${latino[3]}-${latino[2].padStart(2, '0')}-${latino[1].padStart(2, '0')}`
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  return iso ? `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}` : null
}

function parsearNumero(value, { nullable = false, campo, fila } = {}) {
  const texto = String(value ?? '').trim()
  if (!texto || texto === '-') return nullable ? null : 0
  let normalizado = texto.replace(/\s/g, '')
  if (normalizado.includes(',') && normalizado.includes('.')) normalizado = normalizado.replace(/,/g, '')
  else if (normalizado.includes(',')) normalizado = normalizado.replace(',', '.')
  const numero = Number(normalizado)
  if (!Number.isFinite(numero)) throw new Error(`El valor "${texto}" de ${campo} no es numérico (fila ${fila}).`)
  return numero
}

function texto(value) {
  const clean = String(value ?? '').trim()
  return clean || null
}

export async function parsearArchivoMovSpp(file) {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  if (!sheet) throw new Error('El archivo no contiene una hoja de datos.')
  const datos = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true })
  const encabezados = (datos.shift() ?? []).map((value) => {
    const encabezado = normalizarEncabezado(value)
    return encabezado === 'ESTADO' ? 'ESTADOASIENTOSPP' : encabezado
  })
  const faltantes = camposOrigen.filter((campo) => !encabezados.includes(campo))
  if (faltantes.length) throw new Error(`Faltan columnas requeridas: ${faltantes.join(', ')}.`)

  const filas = datos.map((valores, index) => {
    if (valores.every((value) => String(value ?? '').trim() === '')) return null
    const original = Object.fromEntries(encabezados.map((encabezado, col) => [encabezado, valores[col] ?? '']))
    const filaExcel = index + 2
    const salida = {
      cod_cuenta: parsearNumero(original.COD_CUENTA, { nullable: true, campo: 'COD_CUENTA', fila: filaExcel }),
      cod_centrocosto: parsearNumero(original.COD_CENTROCOSTO, { nullable: true, campo: 'COD_CENTROCOSTO', fila: filaExcel }),
      ruc_proveedor: parsearNumero(original.RUC_PROVEEDOR, { nullable: true, campo: 'RUC_PROVEEDOR', fila: filaExcel }),
      fecha: parsearFecha(original.FECHA),
      nro_asiento: texto(original.NRO_ASIENTO),
      modulo: texto(original.MODULO),
      glosa: texto(original.GLOSA),
      debitomn: parsearNumero(original.DEBITOMN, { campo: 'DEBITOMN', fila: filaExcel }),
      creditomn: parsearNumero(original.CREDITOMN, { campo: 'CREDITOMN', fila: filaExcel }),
      debitome: parsearNumero(original.DEBITOME, { campo: 'DEBITOME', fila: filaExcel }),
      creditome: parsearNumero(original.CREDITOME, { campo: 'CREDITOME', fila: filaExcel }),
      cod_empresa: parsearNumero(original.COD_EMPRESA, { nullable: true, campo: 'COD_EMPRESA', fila: filaExcel }),
      documento: texto(original.DOCUMENTO),
      etapa_costo: parsearNumero(original.ETAPA_COSTO, { nullable: true, campo: 'ETAPA_COSTO', fila: filaExcel }),
      cuenta_pk: parsearNumero(original.CUENTA_PK, { nullable: true, campo: 'CUENTA_PK', fila: filaExcel }),
      cod_cc_pk: parsearNumero(original.COD_CC_PK, { nullable: true, campo: 'COD_CC_PK', fila: filaExcel }),
      nro_asiento_pk: parsearNumero(original.NRO_ASIENTO_PK, { nullable: true, campo: 'NRO_ASIENTO_PK', fila: filaExcel }),
      estado: parsearNumero(original.ESTADOASIENTOSPP, { nullable: true, campo: 'ESTADOASIENTOSPP', fila: filaExcel }),
      observacion: texto(original.OBSERVACION),
    }
    const obligatorios = ['cod_cuenta', 'cod_centrocosto', 'fecha', 'nro_asiento', 'modulo', 'cod_empresa', 'cuenta_pk', 'cod_cc_pk', 'nro_asiento_pk']
    const invalidos = obligatorios.filter((campo) => salida[campo] == null || salida[campo] === '')
    if (invalidos.length) throw new Error(`Fila ${filaExcel}: faltan datos válidos en ${invalidos.join(', ')}.`)
    return salida
  }).filter(Boolean)

  if (!filas.length) throw new Error('El archivo no tiene registros para importar.')
  return filas
}

export async function listarMovimientosSpp({ pestana, idEmpresa, fechaDesde, fechaHasta, busqueda, estado, tipoCuentaId, cuentasTipoPk, cuentaPk, centroCostoPk, centrosTipoPk, pagina, filasPorPagina }) {
  const tabla = tablasMovSpp[pestana] ?? tablasMovSpp[0]
  let query = supabase.from(tabla).select('*', { count: 'exact' })
  if (idEmpresa) query = query.eq('cod_empresa', Number(idEmpresa))
  if (fechaDesde) query = query.gte('fecha', fechaDesde)
  if (fechaHasta) query = query.lte('fecha', fechaHasta)
  if (estado !== '') query = query.eq('estado', Number(estado))
  if (tipoCuentaId) query = query.in('cuenta_pk', cuentasTipoPk?.length ? cuentasTipoPk : [0])
  if (cuentaPk) query = query.eq('cuenta_pk', Number(cuentaPk))
  if (centroCostoPk) query = query.eq('cod_cc_pk', Number(centroCostoPk))
  if (centrosTipoPk) query = query.in('cod_cc_pk', centrosTipoPk.length ? centrosTipoPk : [0])
  if (busqueda) {
    const termino = busqueda.replace(/[,.()%*\\]/g, ' ').replace(/\s+/g, ' ').trim()
    if (termino) {
      const rucs = []
      for (let desde = 0; ; desde += 1000) {
        const { data, error: errorProveedores } = await supabase.from('Dim_Proveedor')
          .select('RUC').ilike('NOMBRE_PROVEEDOR', `%${termino}%`).order('RUC').range(desde, desde + 999)
        if (errorProveedores) throw errorProveedores
        rucs.push(...(data ?? []).map((proveedor) => proveedor.RUC).filter((ruc) => ruc != null))
        if (!data || data.length < 1000) break
      }
      const criterios = [`nro_asiento.ilike.%${termino}%`, `glosa.ilike.%${termino}%`]
      if (rucs.length) criterios.push(`ruc_proveedor.in.(${rucs.join(',')})`)
      if (/^\d+$/.test(termino)) criterios.push(`ruc_proveedor.eq.${termino}`)
      query = query.or(criterios.join(','))
    }
  }
  const { data, error, count } = await query.order('fecha', { ascending: false, nullsFirst: false })
    .order('id_mov_spp', { ascending: false }).range(pagina * filasPorPagina, (pagina + 1) * filasPorPagina - 1)
  if (error) throw error
  const filas = data ?? []
  const cuentasPk = [...new Set(filas.map((fila) => fila.cuenta_pk).filter((id) => id != null).map(String))]
  const centrosCostoPk = [...new Set(filas.map((fila) => fila.cod_cc_pk).filter((id) => id != null).map(String))]
  const rucsProveedor = [...new Set(filas.map((fila) => fila.ruc_proveedor).filter((id) => id != null).map(String))]
  const etapasIds = [...new Set(filas.map((fila) => fila.etapa_costo).filter((id) => id != null).map(String))]
  if (!cuentasPk.length && !centrosCostoPk.length && !rucsProveedor.length && !etapasIds.length) {
    return { filas: filas.map((fila) => ({ ...fila, cuenta_descripcion: null, tipo_cuenta_descripcion: null, centro_costo_descripcion: null, tipo_centro_costo_descripcion: null, proveedor_descripcion: null, etapa_costo_descripcion: null })), total: count ?? 0 }
  }

  const [resultadoCuentas, resultadoCentros, resultadoProveedores, resultadoEtapas] = await Promise.all([
    cuentasPk.length
      ? supabase.from('Dim_Cuenta').select('CUENTA_PK,DESCRIPCION_CUENTA,Id_Cuenta_Comparativo').in('CUENTA_PK', cuentasPk)
      : Promise.resolve({ data: [], error: null }),
    centrosCostoPk.length
      ? supabase.from('dim_centro_costo').select('cod_cc_pk,desc_cc,id_tip_cc').in('cod_cc_pk', centrosCostoPk)
      : Promise.resolve({ data: [], error: null }),
    rucsProveedor.length
      ? supabase.from('Dim_Proveedor').select('RUC,NOMBRE_PROVEEDOR').in('RUC', rucsProveedor)
      : Promise.resolve({ data: [], error: null }),
    etapasIds.length
      ? supabase.from('Dim_Etapa_Costo').select('cod_etapa,etapa_costo').in('cod_etapa', etapasIds)
      : Promise.resolve({ data: [], error: null }),
  ])
  if (resultadoCuentas.error) throw resultadoCuentas.error
  if (resultadoCentros.error) throw resultadoCentros.error
  if (resultadoProveedores.error) throw resultadoProveedores.error
  if (resultadoEtapas.error) throw resultadoEtapas.error
  const comparativosIds = [...new Set((resultadoCuentas.data ?? []).map((cuenta) => cuenta.Id_Cuenta_Comparativo).filter((id) => id != null).map(String))]
  const resultadoComparativos = comparativosIds.length
    ? await supabase.from('Dim_Cuenta_Comparativo').select('Id_Cuenta_Comparativo,Id_Tipo_Cuenta').in('Id_Cuenta_Comparativo', comparativosIds)
    : { data: [], error: null }
  if (resultadoComparativos.error) throw resultadoComparativos.error
  const tiposCuentaIds = [...new Set((resultadoComparativos.data ?? []).map((comparativo) => comparativo.Id_Tipo_Cuenta).filter((id) => id != null).map(String))]
  const resultadoTiposCuenta = tiposCuentaIds.length
    ? await supabase.from('Dim_TipoCuenta').select('Id_Tipo_Cuenta,DESCRIPCION_TIPO_CUENTA').in('Id_Tipo_Cuenta', tiposCuentaIds)
    : { data: [], error: null }
  if (resultadoTiposCuenta.error) throw resultadoTiposCuenta.error
  const tipoCentroIds = [...new Set((resultadoCentros.data ?? []).map((centro) => centro.id_tip_cc).filter((id) => id != null).map(String))]
  const resultadoTiposCentro = tipoCentroIds.length
    ? await supabase.from('Dim_TipoCC').select('id_tip_cc,des_tip_cc').in('id_tip_cc', tipoCentroIds)
    : { data: [], error: null }
  if (resultadoTiposCentro.error) throw resultadoTiposCentro.error

  const descripcionesCuenta = new Map((resultadoCuentas.data ?? []).map((cuenta) => [String(cuenta.CUENTA_PK), cuenta.DESCRIPCION_CUENTA]))
  const comparativosPorId = new Map((resultadoComparativos.data ?? []).map((comparativo) => [String(comparativo.Id_Cuenta_Comparativo), comparativo]))
  const tiposCuentaPorId = new Map((resultadoTiposCuenta.data ?? []).map((tipo) => [String(tipo.Id_Tipo_Cuenta), tipo.DESCRIPCION_TIPO_CUENTA]))
  const tiposCuentaPorCuenta = new Map((resultadoCuentas.data ?? []).map((cuenta) => [
    String(cuenta.CUENTA_PK),
    tiposCuentaPorId.get(String(comparativosPorId.get(String(cuenta.Id_Cuenta_Comparativo))?.Id_Tipo_Cuenta)) ?? null,
  ]))
  const descripcionesCentroCosto = new Map((resultadoCentros.data ?? []).map((centro) => [String(centro.cod_cc_pk), centro.desc_cc]))
  const centrosPorPk = new Map((resultadoCentros.data ?? []).map((centro) => [String(centro.cod_cc_pk), centro]))
  const tiposCentroCosto = new Map((resultadoTiposCentro.data ?? []).map((tipo) => [String(tipo.id_tip_cc), tipo.des_tip_cc]))
  const nombresProveedor = new Map((resultadoProveedores.data ?? []).map((proveedor) => [String(proveedor.RUC), proveedor.NOMBRE_PROVEEDOR]))
  const etapasPorId = new Map((resultadoEtapas.data ?? []).map((etapa) => [String(etapa.cod_etapa), etapa.etapa_costo]))
  return {
    filas: filas.map((fila) => ({
      ...fila,
      cuenta_descripcion: descripcionesCuenta.get(String(fila.cuenta_pk)) ?? null,
      tipo_cuenta_descripcion: tiposCuentaPorCuenta.get(String(fila.cuenta_pk)) ?? null,
      centro_costo_descripcion: descripcionesCentroCosto.get(String(fila.cod_cc_pk)) ?? null,
      tipo_centro_costo_descripcion: tiposCentroCosto.get(String(centrosPorPk.get(String(fila.cod_cc_pk))?.id_tip_cc)) ?? null,
      proveedor_descripcion: nombresProveedor.get(String(fila.ruc_proveedor)) ?? null,
      etapa_costo_descripcion: etapasPorId.get(String(fila.etapa_costo)) ?? null,
    })),
    total: count ?? 0,
  }
}

export async function obtenerResumenMensualSpp({ idEmpresa, fechaDesde, fechaHasta, tipoCuentaId, estado }) {
  const { data, error } = await supabase.rpc('resumen_mensual_mov_spp', {
    p_id_empresa: idEmpresa ? Number(idEmpresa) : null,
    p_fecha_desde: fechaDesde || null,
    p_fecha_hasta: fechaHasta || null,
      p_id_tipo_cuenta: tipoCuentaId ? Number(tipoCuentaId) : null,
      p_estado: estado === '' || estado == null ? null : Number(estado),
  })
  if (error) throw error
  const filas = data ?? []
  const idsEmpresa = [...new Set(filas.map((fila) => Number(fila.id_empresa)).filter(Number.isFinite))]
  if (!idsEmpresa.length) return []
  const { data: empresas, error: errorEmpresas } = await supabase.from('Dim_Empresa')
    .select('id_empresa,nombre_comercial,descripcion').in('id_empresa', idsEmpresa)
  if (errorEmpresas) throw errorEmpresas
  const porId = new Map((empresas ?? []).map((empresa) => [Number(empresa.id_empresa), empresa]))
  return filas.map((fila) => ({ ...fila, empresa: porId.get(Number(fila.id_empresa)) ?? null }))
}

export async function exportarMovimientosSpp(filtros) {
  const registros = []
  let pagina = 0
  let total = 0
  do {
    const resultado = await listarMovimientosSpp({ ...filtros, pagina, filasPorPagina: 1000 })
    registros.push(...resultado.filas)
    total = resultado.total
    pagina += 1
  } while (registros.length < total)

  const fecha = (value) => {
    if (!value) return ''
    const [year, month, day] = String(value).slice(0, 10).split('-')
    return `${day}/${month}/${year}`
  }
  const datos = registros.map((fila) => ({
    Fecha: fecha(fila.fecha),
    'Tipo de cuenta': fila.tipo_cuenta_descripcion ?? '',
    Cuenta: fila.cuenta_descripcion ?? '',
    'Tipo de centro de costo': fila.tipo_centro_costo_descripcion ?? '',
    'Centro de costo': fila.centro_costo_descripcion ?? '',
    Proveedor: fila.proveedor_descripcion ?? (fila.ruc_proveedor == null ? '--' : `Proveedor no registrado (RUC: ${fila.ruc_proveedor})`),
    Documento: fila.documento ?? '',
    Módulo: fila.modulo ?? '',
    'Nro. asiento': fila.nro_asiento ?? '',
    Estado: Number(fila.estado) === 1 ? 'Activo' : 'Inactivo',
    Glosa: fila.glosa ?? '',
    'Débito S/': Number(fila.debitomn ?? 0),
    'Crédito S/': Number(fila.creditomn ?? 0),
    'Débito ME': Number(fila.debitome ?? 0),
    'Crédito ME': Number(fila.creditome ?? 0),
    'Etapa costo': fila.etapa_costo_descripcion ?? '',
    Observación: fila.observacion ?? '',
    ...(filtros.pestana === 2 ? {
      'Estado de validación': fila.estado_validacion ?? '',
      'Detalle de validación': Array.isArray(fila.errores_validacion) ? fila.errores_validacion.join('; ') : '',
    } : {}),
  }))
  const hoja = XLSX.utils.json_to_sheet(datos)
  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(libro, hoja, filtros.pestana === 2 ? 'Pendientes' : 'Procesados')
  const periodo = `${filtros.fechaDesde ?? ''}_${filtros.fechaHasta ?? ''}`.replace(/-/g, '')
  XLSX.writeFile(libro, `Mov_SPP_${filtros.pestana === 2 ? 'Pendientes' : 'Procesados'}_${periodo}.xlsx`)
  return registros.length
}

export function exportarResumenMensualSpp(filas, filtros) {
  const grupos = new Map()
  const ordenadas = [...(filas ?? [])].sort((a, b) => String(b.periodo).localeCompare(String(a.periodo)) || Number(a.id_empresa) - Number(b.id_empresa) || Number(a.id_tipo_cuenta) - Number(b.id_tipo_cuenta))
  ordenadas.forEach((fila) => {
    const anio = String(fila.periodo ?? '').slice(0, 4)
    const clave = `${anio}-${fila.id_empresa}`
    grupos.set(clave, [...(grupos.get(clave) ?? []), fila])
  })
  const datos = []
  grupos.forEach((registros) => {
    registros.forEach((fila) => datos.push({
      Empresa: fila.empresa?.nombre_comercial?.trim() || fila.empresa?.descripcion?.trim() || `Empresa ${fila.id_empresa}`,
      Año: String(fila.periodo).slice(0, 4),
      Mes: new Intl.DateTimeFormat('es-PE', { month: 'long' }).format(new Date(`${fila.periodo}T00:00:00`)),
      'Tipo de cuenta': fila.tipo_cuenta,
      'Débito S/': Number(fila.debitomn ?? 0),
      'Crédito S/': Number(fila.creditomn ?? 0),
      'Importe S/': Number(fila.debitomn ?? 0) - Number(fila.creditomn ?? 0),
      'Débito ME': Number(fila.debitome ?? 0),
      'Crédito ME': Number(fila.creditome ?? 0),
      'Importe ME': Number(fila.debitome ?? 0) - Number(fila.creditome ?? 0),
    }))
    const totales = registros.reduce((total, fila) => ({
      debitomn: total.debitomn + Number(fila.debitomn ?? 0),
      creditomn: total.creditomn + Number(fila.creditomn ?? 0),
      debitome: total.debitome + Number(fila.debitome ?? 0),
      creditome: total.creditome + Number(fila.creditome ?? 0),
    }), { debitomn: 0, creditomn: 0, debitome: 0, creditome: 0 })
    datos.push({
      Empresa: `Total anual · ${registros[0].empresa?.nombre_comercial?.trim() || registros[0].empresa?.descripcion?.trim() || `Empresa ${registros[0].id_empresa}`}`,
      Año: String(registros[0].periodo).slice(0, 4), Mes: '', 'Tipo de cuenta': '',
      'Débito S/': totales.debitomn, 'Crédito S/': totales.creditomn, 'Importe S/': totales.debitomn - totales.creditomn,
      'Débito ME': totales.debitome, 'Crédito ME': totales.creditome, 'Importe ME': totales.debitome - totales.creditome,
    })
  })
  const hoja = XLSX.utils.json_to_sheet(datos)
  hoja['!cols'] = [{ wch: 32 }, { wch: 10 }, { wch: 16 }, { wch: 26 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }]
  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(libro, hoja, 'Resumen')
  const periodo = `${filtros.fechaDesde ?? ''}_${filtros.fechaHasta ?? ''}`.replace(/-/g, '')
  XLSX.writeFile(libro, `Mov_SPP_Resumen_${periodo}.xlsx`)
  return filas?.length ?? 0
}

export async function obtenerOpcionesFiltrosMovSpp({ pestana, idEmpresa, fechaDesde, fechaHasta }) {
  const tabla = tablasMovSpp[pestana] ?? tablasMovSpp[0]
  const registros = []
  for (let desde = 0; ; desde += 1000) {
    let query = supabase.from(tabla).select('cuenta_pk,cod_cc_pk')
    if (idEmpresa) query = query.eq('cod_empresa', Number(idEmpresa))
    if (fechaDesde) query = query.gte('fecha', fechaDesde)
    if (fechaHasta) query = query.lte('fecha', fechaHasta)
    const { data, error } = await query.order('id_mov_spp').range(desde, desde + 999)
    if (error) throw error
    registros.push(...(data ?? []))
    if (!data || data.length < 1000) break
  }

  const cuentasPk = [...new Set(registros.map((fila) => fila.cuenta_pk).filter((id) => id != null).map(String))]
  const centrosPk = [...new Set(registros.map((fila) => fila.cod_cc_pk).filter((id) => id != null).map(String))]
  const [cuentasResult, centros] = await Promise.all([
    cuentasPk.length
      ? supabase.from('Dim_Cuenta').select('CUENTA_PK,CUENTA,DESCRIPCION_CUENTA,Id_Cuenta_Comparativo').in('CUENTA_PK', cuentasPk).order('DESCRIPCION_CUENTA')
      : Promise.resolve({ data: [], error: null }),
    centrosPk.length
      ? supabase.from('dim_centro_costo').select('cod_cc_pk,cod_cc,desc_cc,id_tip_cc').in('cod_cc_pk', centrosPk).order('desc_cc')
      : Promise.resolve({ data: [], error: null }),
  ])
  if (cuentasResult.error) throw cuentasResult.error
  if (centros.error) throw centros.error
  const comparativosIds = [...new Set((cuentasResult.data ?? []).map((cuenta) => cuenta.Id_Cuenta_Comparativo).filter((id) => id != null).map(String))]
  const comparativos = comparativosIds.length
    ? await supabase.from('Dim_Cuenta_Comparativo').select('Id_Cuenta_Comparativo,Id_Tipo_Cuenta').in('Id_Cuenta_Comparativo', comparativosIds)
    : { data: [], error: null }
  if (comparativos.error) throw comparativos.error
  const tipoCuentaIds = [...new Set((comparativos.data ?? []).map((item) => item.Id_Tipo_Cuenta).filter((id) => id != null).map(String))]
  const tiposCuenta = tipoCuentaIds.length
    ? await supabase.from('Dim_TipoCuenta').select('Id_Tipo_Cuenta,DESCRIPCION_TIPO_CUENTA').in('Id_Tipo_Cuenta', tipoCuentaIds).order('DESCRIPCION_TIPO_CUENTA')
    : { data: [], error: null }
  if (tiposCuenta.error) throw tiposCuenta.error
  const comparativoPorId = new Map((comparativos.data ?? []).map((item) => [String(item.Id_Cuenta_Comparativo), item]))
  const tipoCuentaPorId = new Map((tiposCuenta.data ?? []).map((item) => [String(item.Id_Tipo_Cuenta), item]))
  const cuentas = (cuentasResult.data ?? []).map((cuenta) => {
    const comparativo = comparativoPorId.get(String(cuenta.Id_Cuenta_Comparativo))
    const tipo = tipoCuentaPorId.get(String(comparativo?.Id_Tipo_Cuenta))
    return { ...cuenta, Id_Tipo_Cuenta: comparativo?.Id_Tipo_Cuenta ?? null, tipo_cuenta_descripcion: tipo?.DESCRIPCION_TIPO_CUENTA ?? null }
  })
  const tiposPk = [...new Set((centros.data ?? []).map((centro) => centro.id_tip_cc).filter((id) => id != null).map(String))]
  const tipos = tiposPk.length
    ? await supabase.from('Dim_TipoCC').select('id_tip_cc,des_tip_cc').in('id_tip_cc', tiposPk).order('des_tip_cc')
    : { data: [], error: null }
  if (tipos.error) throw tipos.error
  return { cuentas, tiposCuenta: [...tipoCuentaPorId.values()], centros: centros.data ?? [], tipos: tipos.data ?? [] }
}

export async function contarMovimientosSpp({ idEmpresa, fechaDesde, fechaHasta }) {
  const resultados = await Promise.all(tablasMovSpp.map((tabla) => {
    let query = supabase.from(tabla).select('id_mov_spp', { count: 'exact', head: true })
    if (idEmpresa) query = query.eq('cod_empresa', Number(idEmpresa))
    if (fechaDesde) query = query.gte('fecha', fechaDesde)
    if (fechaHasta) query = query.lte('fecha', fechaHasta)
    return query
  }))
  const fallo = resultados.find((item) => item.error)
  if (fallo) throw fallo.error
  return { procesados: resultados[0].count ?? 0, enProceso: resultados[1].count ?? 0, pendientes: resultados[2].count ?? 0 }
}

export async function insertarLoteMovSpp(loteId, filas, onProgreso = () => {}) {
  const tamanoLote = 300
  for (let inicio = 0; inicio < filas.length; inicio += tamanoLote) {
    const lote = filas.slice(inicio, inicio + tamanoLote).map((fila) => ({ ...fila, lote_id: loteId }))
    const { error } = await supabase.from('mov_spp_proceso').insert(lote)
    if (error) throw error
    onProgreso(Math.min(inicio + tamanoLote, filas.length), filas.length)
  }
}

export async function procesarLoteMovSpp(loteId) {
  const acumulado = {
    lote_id: loteId, registros: 0, procesados: 0, pendientes: 0,
    filas_omitidas_asiento_existente: 0, asientos_estado_actualizado: 0,
  }
  let filasRestantes = null

  while (true) {
    const { data, error } = await supabase.rpc('procesar_siguiente_bloque_mov_spp', { p_lote_id: loteId })
    if (error) throw error

    for (const campo of ['registros', 'procesados', 'pendientes', 'filas_omitidas_asiento_existente', 'asientos_estado_actualizado']) {
      acumulado[campo] += Number(data?.[campo] ?? 0)
    }

    const restantesActuales = Number(data?.filas_restantes)
    if (data?.completo || restantesActuales === 0) return { ...acumulado, filas_restantes: 0, completo: true }
    if (!Number.isFinite(restantesActuales) || (filasRestantes !== null && restantesActuales >= filasRestantes)) {
      throw new Error('El procesamiento por bloques no avanzó. El lote permanece en En proceso para reanudarlo con seguridad.')
    }
    filasRestantes = restantesActuales
  }
}

export async function obtenerLotesEnProceso() {
  const lotes = []
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await supabase.from('mov_spp_proceso')
      .select('lote_id,created_at').order('created_at', { ascending: false }).range(desde, desde + 999)
    if (error) throw error
    lotes.push(...(data ?? []))
    if (!data?.length || data.length < 1000) break
  }
  const unicos = new Map()
  lotes.forEach((item) => {
    if (!unicos.has(item.lote_id)) unicos.set(item.lote_id, item)
  })
  return [...unicos.values()]
}

export async function obtenerFilasPorLote(loteId) {
  const { count, error } = await supabase.from('mov_spp_proceso').select('id_mov_spp', { count: 'exact', head: true }).eq('lote_id', loteId)
  if (error) throw error
  return count ?? 0
}

export async function obtenerEmpresasMovSpp(ids) {
  if (!ids.length) return []
  const { data, error } = await supabase.from('Dim_Empresa')
    .select('id_empresa,nombre_comercial,descripcion').in('id_empresa', ids)
  if (error) throw error
  return data ?? []
}

export async function obtenerCatalogosCentroCostoMovSpp() {
  const obtenerPaginas = async (tabla, columnas, ordenar) => {
    const filas = []
    for (let desde = 0; ; desde += 1000) {
      let consulta = supabase.from(tabla).select(columnas).order(ordenar).range(desde, desde + 999)
      const { data, error } = await consulta
      if (error) throw error
      filas.push(...(data ?? []))
      if (!data || data.length < 1000) return filas
    }
  }
  const [empresas, cuentas, tipos, centros, etapas, proveedores] = await Promise.all([
    obtenerPaginas('Dim_Empresa', 'id_empresa,nombre_comercial,descripcion', 'id_empresa'),
    obtenerPaginas('Dim_Cuenta', 'CUENTA_PK,CUENTA,DESCRIPCION_CUENTA,Id_Empresa', 'DESCRIPCION_CUENTA'),
    obtenerPaginas('Dim_TipoCC', 'id_tip_cc,des_tip_cc', 'des_tip_cc'),
    obtenerPaginas('dim_centro_costo', 'cod_cc_pk,cod_cc,desc_cc,id_empresa,id_tip_cc,estado', 'desc_cc'),
    obtenerPaginas('Dim_Etapa_Costo', 'cod_etapa,etapa_costo,estado', 'cod_etapa'),
    obtenerPaginas('Dim_Proveedor', 'RUC,NOMBRE_PROVEEDOR', 'NOMBRE_PROVEEDOR'),
  ])
  return { empresas, cuentas, tipos, centros, etapas, proveedores }
}


export async function revalidarPendientesSpp({ idEmpresa = null, fechaDesde = null, fechaHasta = null } = {}) {
  const { data, error } = await supabase.rpc('revalidar_pendientes_mov_spp', {
    p_id_empresa: idEmpresa ? Number(idEmpresa) : null,
    p_fecha_desde: fechaDesde || null,
    p_fecha_hasta: fechaHasta || null,
  })
  if (error) throw error
  return data ?? { revisados: 0, procesados: 0, pendientes: 0 }
}
export async function actualizarMovimientoSpp({ pestana, idMovimiento, datos }) {
  if (Object.keys(datos).length === 1 && Object.hasOwn(datos, 'estado') && [0, 2].includes(Number(pestana))) {
    const { error } = await supabase.rpc('actualizar_estado_asiento_mov_spp', {
      p_id_mov_spp: Number(idMovimiento),
      p_pestana: Number(pestana),
      p_estado: Number(datos.estado),
    })
    if (error) throw error
    return
  }
  const tabla = tablasMovSpp[pestana] ?? tablasMovSpp[0]
  const numericos = ['cod_cuenta', 'cod_centrocosto', 'ruc_proveedor', 'debitomn', 'creditomn', 'debitome', 'creditome', 'cod_empresa', 'etapa_costo', 'cuenta_pk', 'cod_cc_pk', 'nro_asiento_pk', 'estado']
  const actualizacion = Object.fromEntries(Object.entries(datos).map(([campo, valor]) => {
    if (valor === '' || valor == null) return [campo, campo === 'ruc_proveedor' || campo === 'etapa_costo' ? null : valor]
    return [campo, numericos.includes(campo) ? Number(valor) : valor]
  }))
  actualizacion.updated_at = new Date().toISOString()
  const { data, error } = await supabase.from(tabla).update(actualizacion)
    .eq('id_mov_spp', Number(idMovimiento)).select('id_mov_spp').maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el movimiento o no tienes permiso para editarlo.')
}

export async function eliminarMovimientoPendienteSpp(idMovimiento) {
  const { data, error } = await supabase.from('mov_spp_pendiente').delete()
    .eq('id_mov_spp', Number(idMovimiento)).select('id_mov_spp').maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el movimiento pendiente o no tienes permiso para eliminarlo.')
}
