// Encapsula la lectura, validación e importación de Dim_Proveedor.
import * as XLSX from 'xlsx'
import { supabase } from '../lib/supabase'

const PAGE_SIZE = 1000
const INSERT_BATCH_SIZE = 500
const CAMPOS = 'RUC, NOMBRE_PROVEEDOR'

export async function obtenerProveedores() {
  const proveedores = []
  for (let inicio = 0; ; inicio += PAGE_SIZE) {
    const { data, error } = await supabase.from('Dim_Proveedor')
      .select(CAMPOS)
      .order('RUC', { ascending: true })
      .range(inicio, inicio + PAGE_SIZE - 1)
    if (error) throw error
    proveedores.push(...(data ?? []))
    if ((data ?? []).length < PAGE_SIZE) return proveedores
  }
}

export async function crearProveedor(datos) {
  const { data, error } = await supabase.from('Dim_Proveedor')
    .insert({ RUC: Number(datos.RUC), NOMBRE_PROVEEDOR: datos.NOMBRE_PROVEEDOR.trim() })
    .select(CAMPOS)
    .single()
  if (error) throw error
  return data
}

const normalizarCabecera = (valor) => String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toUpperCase()

export async function analizarExcelProveedores(archivo) {
  const libro = XLSX.read(await archivo.arrayBuffer(), { type: 'array' })
  const nombreHoja = libro.SheetNames[0]
  if (!nombreHoja) throw new Error('El archivo no contiene hojas de cálculo.')
  const matriz = XLSX.utils.sheet_to_json(libro.Sheets[nombreHoja], { header: 1, defval: '', raw: true })
  const cabeceras = (matriz[0] ?? []).map(normalizarCabecera)
  const indiceRuc = cabeceras.findIndex((valor) => valor === 'RUC')
  const indiceNombre = cabeceras.findIndex((valor) => ['NOMBREPROVEEDOR', 'RAZONSOCIAL'].includes(valor))
  if (indiceRuc < 0 || indiceNombre < 0) throw new Error('El Excel debe incluir las columnas RUC y NOMBRE_PROVEEDOR.')

  const unicos = new Map()
  const observaciones = []
  let leidas = 0
  let repetidasArchivo = 0
  let invalidas = 0
  for (let indice = 1; indice < matriz.length; indice += 1) {
    const fila = matriz[indice] ?? []
    if (!fila.some((valor) => String(valor ?? '').trim())) continue
    leidas += 1
    const valorRuc = fila[indiceRuc]
    const ruc = typeof valorRuc === 'number' && Number.isSafeInteger(valorRuc)
      ? String(valorRuc)
      : String(valorRuc ?? '').trim().replace(/\.0$/, '')
    const nombre = String(fila[indiceNombre] ?? '').trim()
    const problemas = []
    if (!/^\d{11}$/.test(ruc)) problemas.push('RUC debe tener exactamente 11 dígitos')
    if (!nombre) problemas.push('nombre del proveedor vacío')
    if (problemas.length) {
      invalidas += 1
      if (observaciones.length < 8) observaciones.push('Fila ' + (indice + 1) + ': ' + problemas.join('; '))
      continue
    }
    if (unicos.has(ruc)) {
      repetidasArchivo += 1
      if (unicos.get(ruc).NOMBRE_PROVEEDOR !== nombre && observaciones.length < 8) {
        observaciones.push('Fila ' + (indice + 1) + ': RUC repetido con otro nombre (' + ruc + '); se conservará el primer nombre del archivo.')
      }
      continue
    }
    unicos.set(ruc, { RUC: Number(ruc), NOMBRE_PROVEEDOR: nombre })
  }
  return { filasLeidas: leidas, filas: [...unicos.values()], repetidasArchivo, invalidas, observaciones }
}

export async function importarProveedoresNuevos(filas) {
  let insertados = 0
  for (let inicio = 0; inicio < filas.length; inicio += INSERT_BATCH_SIZE) {
    const lote = filas.slice(inicio, inicio + INSERT_BATCH_SIZE)
    const { data, error } = await supabase.from('Dim_Proveedor')
      .upsert(lote, { onConflict: 'RUC', ignoreDuplicates: true })
      .select('RUC')
    if (error) throw error
    insertados += data?.length ?? 0
  }
  return insertados
}
