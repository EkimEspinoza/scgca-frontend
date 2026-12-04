// Encapsula el acceso al catálogo funcional Dim_Modulo.
import { supabase } from '../lib/supabase'

const CAMPOS_MODULO = 'Cod_Modulo, estado, created_at, updated_at'

function validarCodigo(codigo) {
  const valor = codigo?.trim().toLocaleUpperCase('es')
  if (!/^[A-Z]{2}$/.test(valor ?? '')) throw new Error('El código de módulo debe tener dos letras mayúsculas.')
  return valor
}

export async function obtenerModulos() {
  const { data, error } = await supabase.from('Dim_Modulo').select(CAMPOS_MODULO).order('Cod_Modulo')
  if (error) throw error
  return data ?? []
}

export async function crearModulo(datos) {
  const Cod_Modulo = validarCodigo(datos.Cod_Modulo)
  const { data, error } = await supabase.from('Dim_Modulo').insert({ Cod_Modulo, estado: 1 }).select(CAMPOS_MODULO).single()
  if (error) throw error
  return data
}

export async function actualizarModulo(codigoOriginal, datos) {
  const Cod_Modulo = validarCodigo(datos.Cod_Modulo)
  const { data, error } = await supabase.from('Dim_Modulo').update({ Cod_Modulo }).eq('Cod_Modulo', codigoOriginal).select(CAMPOS_MODULO).single()
  if (error) throw error
  return data
}

export async function cambiarEstadoModulo(codigo, estado) {
  const { data, error } = await supabase.from('Dim_Modulo').update({ estado: Number(estado) }).eq('Cod_Modulo', codigo).select(CAMPOS_MODULO).single()
  if (error) throw error
  return data
}
