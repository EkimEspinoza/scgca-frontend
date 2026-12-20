const SUNAT_URL = "https://e-consulta.sunat.gob.pe/cl-at-ittipcam/tcS01Alias/listarTipoCambio";
const PAGE_URL = "https://e-consulta.sunat.gob.pe/cl-at-ittipcam/tcS01Alias";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function fechaLima() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function normalizarFechaSunat(value: unknown) {
  if (typeof value !== "string") return "";
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
}

function parsearValor(value: unknown) {
  const parsed = Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

async function rest(path: string, init: RequestInit = {}) {
  return await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
}

async function registrarIntento(fecha: string, intento: number, resultado: string, detalle: string) {
  const response = await rest("historial_tc_intentos?on_conflict=fecha,intento", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({ fecha, intento, resultado, detalle: detalle.slice(0, 1000) }),
  });
  if (!response.ok) throw new Error("No se pudo registrar el intento diario.");
}

async function notificarFallo(fecha: string, detalle: string) {
  const response = await rest("historial_tc_notificaciones?on_conflict=fecha", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({
      fecha,
      mensaje: `No se pudo obtener el tipo de cambio de SUNAT después de los tres intentos programados. Último detalle: ${detalle}`,
    }),
  });
  if (!response.ok) throw new Error("No se pudo guardar la notificación diaria.");
}

async function validarToken(request: Request) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/validar_token_cron_tc`, {
    method: "POST",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_token: request.headers.get("x-cron-secret") }),
  });
  return response.ok && await response.json() === true;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ message: "Método no permitido." }, 405);
  let intento: number | null = null;

  try {
    if (!await validarToken(request)) return json({ message: "No autorizado." }, 401);

    const body = await request.json();
    intento = Number(body?.intento);
    if (!Number.isInteger(intento) || intento < 1 || intento > 3) {
      return json({ message: "Número de intento inválido." }, 400);
    }

    const fecha = fechaLima();
    const intentosPrevios = await rest(
      `historial_tc_intentos?fecha=eq.${fecha}&intento=eq.${intento}&select=id,resultado`,
    );
    if (!intentosPrevios.ok) throw new Error("No se pudo consultar el registro de intentos.");
    if ((await intentosPrevios.json()).length) {
      return json({ fecha, intento, omitido: true, message: "Este intento ya fue registrado." });
    }

    const historico = await rest(`historial_TC?fecha=eq.${fecha}&select=fecha`);
    if (!historico.ok) throw new Error("No se pudo revisar el historial del día.");
    if ((await historico.json()).length) {
      await registrarIntento(fecha, intento, "omitido", "El tipo de cambio del día ya estaba registrado; no se consultó SUNAT.");
      return json({ fecha, intento, omitido: true, message: "El día ya tiene tipo de cambio; se detuvieron los intentos." });
    }

    const token = Deno.env.get("SUNAT_TOKEN");
    const cookie = Deno.env.get("SUNAT_COOKIE");
    if (!token || !cookie) throw new Error("Faltan secretos SUNAT_TOKEN o SUNAT_COOKIE en la Edge Function.");

    const [year, month] = fecha.split("-").map(Number);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let sunatResponse: Response;
    try {
      sunatResponse = await fetch(SUNAT_URL, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          Origin: "https://e-consulta.sunat.gob.pe",
          Referer: PAGE_URL,
          Cookie: cookie,
        },
        body: JSON.stringify({ anio: year, mes: month - 1, token }),
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!sunatResponse.ok) throw new Error(`SUNAT respondió HTTP ${sunatResponse.status}.`);
    const payload = await sunatResponse.json();
    const rows = Array.isArray(payload) ? payload : payload?.data ?? payload?.items;
    if (!Array.isArray(rows)) throw new Error("SUNAT devolvió una respuesta que no se pudo interpretar.");

    const todayRows = rows.filter((row) => normalizarFechaSunat(row.fecPublica) === fecha);
    const compraRow = todayRows.find((row) => String(row.codTipo).toUpperCase() === "C");
    const ventaRow = todayRows.find((row) => String(row.codTipo).toUpperCase() === "V");
    const compra = parsearValor(compraRow?.valTipo);
    const venta = parsearValor(ventaRow?.valTipo);
    if (compra === null || venta === null) {
      const detalle = `SUNAT aún no publicó compra y venta para ${fecha}.`;
      await registrarIntento(fecha, intento, "sin_publicacion", detalle);
      if (intento === 3) await notificarFallo(fecha, detalle);
      return json({ fecha, intento, publicado: false, message: detalle });
    }

    const insertResponse = await rest("historial_TC?on_conflict=fecha", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({
        fecha,
        compra,
        venta,
        fuente: "SUNAT",
        consultado_at: new Date().toISOString(),
      }),
    });
    if (!insertResponse.ok) throw new Error("No se pudo guardar el tipo de cambio en historial_TC.");

    await registrarIntento(fecha, intento, "exitoso", "Compra y venta guardadas desde SUNAT.");
    return json({ fecha, intento, publicado: true, compra, venta, message: "Tipo de cambio guardado." });
  } catch (error) {
    const fecha = fechaLima();
    const detalle = error instanceof Error ? error.message : "Error inesperado al consultar SUNAT.";
    if (intento !== null && Number.isInteger(intento) && intento >= 1 && intento <= 3) {
      await registrarIntento(fecha, intento, "error", detalle).catch(() => {});
      if (intento === 3) await notificarFallo(fecha, detalle).catch(() => {});
    }
    console.error("Error en captura diaria SUNAT:", detalle);
    return json({ fecha, intento, message: detalle }, 502);
  }
});
