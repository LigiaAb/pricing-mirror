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

const PATRON_CORREO = /^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[A-Za-z]{2,}$/;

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
