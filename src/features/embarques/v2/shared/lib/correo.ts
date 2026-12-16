/* ==========================================================================
 * CORREO DE UNA ACTIVIDAD (endpoint `enviar-correo-coordinacion`)
 *
 * El back envía el correo (destinatarios, asunto, cuerpo en texto y adjuntos
 * que son documentos de la coordinación, por `DOCUMENTO_ID_COORD`) y lo
 * registra en el histórico de la coordinación (tipo `ACTUALIZACION`) con
 * `origen: "correo"`, la actividad, `formato: "Correo"` y en `valores`
 * Destinatarios, Asunto y Adjuntos: el mismo formato de las demás actividades,
 * así la Bitácora lo muestra con la actividad y su paso, y la actividad puede
 * leer su último envío con `registrosDeOrigen(filas, ORIGEN_CORREO, [...])`.
 * El correo del usuario en sesión va en copia salvo `copiaRemitente: false`.
 *
 * Notificaciones aún no habilitadas: el back solo arma el correo (formato y
 * validaciones) y lo registra con `enviado: false`; lo envía únicamente con
 * `ENVIAR_NOTIFICACIONES_EMBARQUES=1` (bandera verde, la misma de todo el proceso). La respuesta trae `enviado`
 * y el HTML (`respuestaCorreo`) para mostrarlo o copiarlo mientras tanto.
 * ========================================================================== */

/** Marca de los correos en el histórico de la coordinación. */
export const ORIGEN_CORREO = "correo";

/** Límites del back (se validan antes de enviar). */
export const LIMITES_CORREO = {
  destinatarios: 50,
  adjuntos: 20,
  asunto: 250,
  cuerpo: 20000,
} as const;

export type SolicitudCorreo = {
  embarqueId: number;
  /** Código de la actividad que envía (ej. «OPS 2.2»). */
  actividad: string;
  destinatarios: readonly string[];
  asunto: string;
  /** Texto plano: el back lo escapa y respeta los saltos de línea. */
  cuerpo: string;
  /** `DOCUMENTO_ID_COORD` de los documentos de la coordinación que se adjuntan. */
  documentos?: readonly number[] | undefined;
  /** Copia al usuario en sesión (por defecto sí). */
  copiaRemitente?: boolean | undefined;
};

/** Lo que devuelve el back: si salió el correo y su formato. */
export type RespuestaCorreo = {
  enviado: boolean;
  asunto: string;
  html: string;
  destinatarios: string[];
};

/** Lee la respuesta (`{ data: {...} }` o el objeto directo). */
export function respuestaCorreo(respuesta: unknown): RespuestaCorreo {
  const externo = (respuesta as { data?: unknown } | null)?.data ?? respuesta;
  const datos = (externo != null && typeof externo === "object" ? externo : {}) as Record<
    string,
    unknown
  >;
  return {
    enviado: datos.enviado === true,
    asunto: typeof datos.asunto === "string" ? datos.asunto : "",
    html: typeof datos.html_doc === "string" ? datos.html_doc : "",
    destinatarios: Array.isArray(datos.destinatarios)
      ? datos.destinatarios.filter((correo): correo is string => typeof correo === "string")
      : [],
  };
}

const PATRON_CORREO = /^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[A-Za-z]{2,}$/;

/** Dirección de correo válida (misma regla que el back). */
export function esCorreo(valor: string): boolean {
  return PATRON_CORREO.test(valor);
}

/** Correos de un texto separado por coma, punto y coma o saltos de línea (sin repetir). */
export function listaCorreos(valor: string): string[] {
  const correos = valor
    .split(/[,;\s]+/)
    .map((correo) => correo.trim().toLowerCase())
    .filter((correo) => correo !== "");
  return [...new Set(correos)];
}

/** Mensaje del primer problema de la solicitud (null si se puede enviar). */
export function validarCorreo(solicitud: SolicitudCorreo): string | null {
  if (solicitud.destinatarios.length === 0) return "Agregue al menos un destinatario.";
  const invalidos = solicitud.destinatarios.filter((correo) => !PATRON_CORREO.test(correo));
  if (invalidos.length > 0) return `Correos no válidos: ${invalidos.join(", ")}.`;
  if (solicitud.destinatarios.length > LIMITES_CORREO.destinatarios) {
    return `Máximo ${LIMITES_CORREO.destinatarios} destinatarios.`;
  }
  const asunto = solicitud.asunto.trim();
  if (asunto === "") return "Escriba el asunto.";
  if (asunto.length > LIMITES_CORREO.asunto) {
    return `El asunto admite hasta ${LIMITES_CORREO.asunto} caracteres.`;
  }
  const cuerpo = solicitud.cuerpo.trim();
  if (cuerpo === "") return "Escriba el cuerpo del correo.";
  if (cuerpo.length > LIMITES_CORREO.cuerpo) {
    return `El cuerpo admite hasta ${LIMITES_CORREO.cuerpo} caracteres.`;
  }
  if ((solicitud.documentos?.length ?? 0) > LIMITES_CORREO.adjuntos) {
    return `Máximo ${LIMITES_CORREO.adjuntos} adjuntos.`;
  }
  return null;
}

/** Cuerpo de `enviar-correo-coordinacion`. */
export function cuerpoEnvioCorreo(solicitud: SolicitudCorreo): Record<string, unknown> {
  return {
    embarque_id: solicitud.embarqueId,
    actividad: solicitud.actividad,
    destinatarios: [...solicitud.destinatarios],
    asunto: solicitud.asunto.trim(),
    cuerpo: solicitud.cuerpo.trim(),
    documentos: [...new Set(solicitud.documentos ?? [])],
    copia_remitente: solicitud.copiaRemitente ?? true,
  };
}

/* ---------- Registros del histórico y contactos ---------- */

/** Correo registrado en el histórico (`origen: "correo"`). */
export type RegistroCorreo = {
  id: string;
  /** Hora de Guatemala, sin zona. */
  fecha: string;
  usuario: string;
  actividad: string;
  /** `false` = notificaciones apagadas: se preparó pero no salió. */
  enviado: boolean;
  destinatarios: string;
  asunto: string;
  adjuntos: string;
};

/** Contacto de la coordinación (`listar-coordinacion-contacto`) con correo. */
export type ContactoCorreo = { id: string; nombre: string; correo: string };

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor).trim();

/** JSON del histórico: llega como texto o ya como objeto. */
function objeto(valor: unknown): Record<string, unknown> | null {
  if (valor != null && typeof valor === "object") return valor as Record<string, unknown>;
  if (typeof valor !== "string" || valor === "") return null;
  try {
    const leido: unknown = JSON.parse(valor);
    return leido != null && typeof leido === "object" ? (leido as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Correos de una actividad, del más reciente al más antiguo. */
export function correosDeActividad(filas: readonly unknown[], actividad: string): RegistroCorreo[] {
  return filas
    .flatMap((fila): RegistroCorreo[] => {
      if (fila == null || typeof fila !== "object") return [];
      const datos = fila as Record<string, unknown>;
      const registro = objeto(datos.JSON_MODIFICACIONES ?? datos.json_modificaciones);
      if (registro?.origen !== ORIGEN_CORREO || texto(registro.actividad) !== actividad) return [];
      const valores = objeto(registro.valores) ?? {};
      return [
        {
          id: texto(datos.HISTORICO_EMB_ID ?? datos.historico_emb_id),
          fecha: texto(datos.FECHA_EVENTO ?? datos.fecha_evento).replace(
            /(Z|[+-]\d{2}:\d{2})$/,
            "",
          ),
          usuario: texto(datos.USUARIO_EVENTO ?? datos.usuario_evento),
          actividad,
          enviado: registro.enviado !== false,
          destinatarios: texto(valores.Destinatarios),
          asunto: texto(valores.Asunto),
          adjuntos: texto(valores.Adjuntos),
        },
      ];
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || Number(b.id) - Number(a.id));
}

/** Contactos con correo válido, sin repetir el correo. */
export function contactosDesdeServidor(filas: readonly unknown[]): ContactoCorreo[] {
  const vistos = new Set<string>();
  return filas.flatMap((fila): ContactoCorreo[] => {
    if (fila == null || typeof fila !== "object") return [];
    const datos = fila as Record<string, unknown>;
    const correo = texto(
      datos.ENTIDAD_CONTACTO_EMAIL ?? datos.entidad_contacto_email,
    ).toLowerCase();
    if (!PATRON_CORREO.test(correo) || vistos.has(correo)) return [];
    vistos.add(correo);
    return [
      {
        id: texto(datos.ID_CONTACTO_COORDINACION ?? datos.id_contacto_coordinacion) || correo,
        nombre: texto(datos.ENTIDAD_CONTACTO_NOMBRE ?? datos.entidad_contacto_nombre),
        correo,
      },
    ];
  });
}

/** Enlace `mailto:` (la dirección legible, como la esperan los clientes de correo). */
export function enlaceMailto(para: readonly string[], asunto: string, cuerpo: string): string {
  const direcciones = encodeURIComponent(para.join(",")).replace(/%40/g, "@").replace(/%2C/g, ",");
  return `mailto:${direcciones}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}
