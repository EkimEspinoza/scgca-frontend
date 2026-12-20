const SUNAT_URL = 'https://e-consulta.sunat.gob.pe/cl-at-ittipcam/tcS01Alias/listarTipoCambio'
const PAGE_URL = 'https://e-consulta.sunat.gob.pe/cl-at-ittipcam/tcS01Alias'
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function obtenerFechaFinal(anho: number, mes: number) {
  return new Date(Date.UTC(anho, mes, 0)).toISOString().slice(0, 10)
}

function normalizarFechaSunat(value: unknown) {
  if (typeof value !== 'string') return ''
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  return match ? `${match[3]}-${match[2]}-${match[1]}` : ''
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ message: 'Método no permitido.' }, 405)

  try {
    const { anho, mes } = await request.json()
    if (!Number.isInteger(anho) || anho < 2000 || anho > 2100 || !Number.isInteger(mes) || mes < 1 || mes > 12) {
      return json({ message: 'El año o el mes enviado no es válido.' }, 400)
    }

    const token = Deno.env.get('SUNAT_TOKEN')
    const cookie = Deno.env.get('SUNAT_COOKIE')
    if (!token || !cookie) {
      return json({ message: 'Falta configurar SUNAT_TOKEN y SUNAT_COOKIE como secretos de la Edge Function.' }, 503)
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 12000)
    let response: Response
    try {
      response = await fetch(SUNAT_URL, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          Origin: 'https://e-consulta.sunat.gob.pe',
          Referer: PAGE_URL,
          Cookie: cookie,
        },
        body: JSON.stringify({ anio: anho, mes: mes - 1, token }),
      })
    } finally {
      clearTimeout(timeout)
    }

    if (!response.ok) return json({ message: `SUNAT respondió HTTP ${response.status}. No se registró ningún dato.` }, 502)
    const payload = await response.json()
    const items = Array.isArray(payload) ? payload : payload?.data ?? payload?.items
    if (!Array.isArray(items)) return json({ message: 'SUNAT devolvió una respuesta que no se pudo interpretar.' }, 502)

    const fecha = obtenerFechaFinal(anho, mes)
    const venta = items.find((item) => normalizarFechaSunat(item.fecPublica) === fecha && String(item.codTipo).toUpperCase() === 'V')
    if (!venta) {
      return json({
        publicado: false,
        anho,
        mes,
        fecha,
        message: `SUNAT no publicó el tipo de cambio Venta para el ${fecha}. No se registró ningún dato.`,
      })
    }

    const valor = Number(String(venta.valTipo).replace(',', '.'))
    if (!Number.isFinite(valor) || valor <= 0) return json({ message: 'SUNAT devolvió un importe de Venta inválido.' }, 502)

    return json({ publicado: true, anho, mes, fecha, venta: valor })
  } catch (error) {
    console.error('Error consultando SUNAT:', error)
    return json({ message: 'No se pudo consultar SUNAT. No se registró ningún dato.' }, 502)
  }
})
