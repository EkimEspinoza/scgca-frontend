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

function obtenerFinDeMes(anho: number, mes: number) {
  return new Date(Date.UTC(anho, mes, 0)).toISOString().slice(0, 10);
}

function siguientePeriodo(anho: number, mes: number) {
  if (mes === 12) return { anho: anho + 1, mes: 1 };
  return { anho, mes: mes + 1 };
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

async function notificar(fecha: string, periodo: string, detalle: string) {
  const response = await rest("historial_tc_notificaciones?on_conflict=fecha", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      fecha,
      mensaje: `Pendiente el cierre de ${periodo}: falta la Venta de SUNAT del último día calendario (${fecha}). ${detalle}`,
    }),
  });
  if (!response.ok) throw new Error("No se pudo guardar la notificación del cierre mensual.");
}

async function resolverNotificacion(fecha: string) {
  await rest(`historial_tc_notificaciones?fecha=eq.${fecha}&atendida=eq.false`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ atendida: true }),
  });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ message: "Método no permitido." }, 405);

  let fechaCotizacion = "";
  let periodoTexto = "";
  try {
    if (!await validarToken(request)) return json({ message: "No autorizado." }, 401);

    const actual = fechaLima();
    const latestResponse = await rest("TipoCambio?select=anho,mes&order=anho.desc,mes.desc&limit=1");
    if (!latestResponse.ok) throw new Error("No se pudo consultar el último periodo de TipoCambio.");
    const latest = (await latestResponse.json())[0];

    let target: { anho: number; mes: number };
    if (latest) {
      target = siguientePeriodo(Number(latest.anho), Number(latest.mes));
    } else {
      const firstHistory = await rest("historial_TC?select=fecha&order=fecha.asc&limit=1");
      if (!firstHistory.ok) throw new Error("No se pudo consultar el inicio del historial diario.");
      const firstDate = (await firstHistory.json())[0]?.fecha;
      if (!firstDate) return json({ resultado: "sin_historial", message: "No hay datos diarios para iniciar TipoCambio." });
      const [firstYear, firstMonth] = firstDate.split("-").map(Number);
      target = { anho: firstYear, mes: firstMonth };
    }

    fechaCotizacion = obtenerFinDeMes(target.anho, target.mes);
    periodoTexto = `${target.anho}-${String(target.mes).padStart(2, "0")}`;

    if (fechaCotizacion >= actual) {
      return json({
        periodo: periodoTexto,
        resultado: "aun_no_cerrado",
        message: "El siguiente periodo mensual todavía no terminó.",
      });
    }

    const existingMonth = await rest(
      `TipoCambio?anho=eq.${target.anho}&mes=eq.${target.mes}&select=anho,mes,tipo_cambio`,
    );
    if (!existingMonth.ok) throw new Error("No se pudo verificar el periodo mensual.");
    if ((await existingMonth.json()).length) {
      await resolverNotificacion(fechaCotizacion);
      return json({ periodo: periodoTexto, resultado: "ya_existia", message: "El periodo ya estaba registrado y no se modificó." });
    }

    const quoteResponse = await rest(
      `historial_TC?fecha=eq.${fechaCotizacion}&select=fecha,venta`,
    );
    if (!quoteResponse.ok) throw new Error("No se pudo consultar historial_TC.");
    const quotes = await quoteResponse.json();
    const venta = Number(quotes[0]?.venta);

    if (!quotes.length || !Number.isFinite(venta) || venta <= 0) {
      const detail = "SUNAT aún no tiene una cotización Venta guardada para esa fecha. El cierre volverá a intentarse mañana.";
      await notificar(fechaCotizacion, periodoTexto, detail);
      return json({ periodo: periodoTexto, fechaCotizacion, resultado: "sin_cotizacion", message: detail }, 409);
    }

    const insertResponse = await rest("TipoCambio?on_conflict=anho,mes", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({
        anho: target.anho,
        mes: target.mes,
        tipo_cambio: venta,
      }),
    });

    if (!insertResponse.ok) {
      const detail = await insertResponse.text().catch(() => "");
      const confirmation = await rest(
        `TipoCambio?anho=eq.${target.anho}&mes=eq.${target.mes}&select=anho,mes`,
      );
      if (confirmation.ok && (await confirmation.json()).length) {
        await resolverNotificacion(fechaCotizacion);
        return json({ periodo: periodoTexto, resultado: "ya_existia", message: "El periodo ya quedó registrado y no se sobrescribió." });
      }
      throw new Error(`TipoCambio rechazó ${periodoTexto}.${detail ? ` ${detail.slice(0, 300)}` : ""}`);
    }

    await resolverNotificacion(fechaCotizacion);
    return json({
      periodo: periodoTexto,
      fechaCotizacion,
      venta,
      resultado: "registrado",
      message: "Venta mensual insertada en TipoCambio.",
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Error inesperado en el cierre mensual.";
    if (fechaCotizacion && periodoTexto) await notificar(fechaCotizacion, periodoTexto, detail).catch(() => {});
    console.error("Error en reintento del cierre mensual de TC:", detail);
    return json({ periodo: periodoTexto || null, message: detail }, 502);
  }
});
