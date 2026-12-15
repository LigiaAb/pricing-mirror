/* ==========================================================================
 * CORREOS DE LA RESERVA · OPS 2.2 (SOLICITUD) Y OPS 2.4 (CONFIRMACIÓN)
 *
 * Tarea 2.2: el correo se arma con lo registrado en OPS 2.1 (solicitud, a la
 * línea aérea o proveedor) y en OPS 2.3 (validación, al cliente) y se manda
 * con el panel común (`CorreoActividad` → `enviar-correo-coordinacion`).
 * «Registrar envío» deja constancia en el histórico (`origen: "reserva"`)
 * cuando el correo sale desde el correo del usuario (mientras las
 * notificaciones no estén habilitadas). La actividad queda «Hecha» con un
 * correo enviado por el sistema o con el envío registrado.
 * ========================================================================== */

import { formatearFecha, quitarZonaHoraria } from "@/shared/lib/date";
import { CAMPOS_VALIDACION, type DatosReserva, type RegistroHistorico } from "./reserva";

export type ActividadCorreoReserva = "OPS 2.2" | "OPS 2.4";

export const ACTIVIDADES_CORREO_RESERVA: readonly ActividadCorreoReserva[] = ["OPS 2.2", "OPS 2.4"];

export function esActividadCorreoReserva(id: string): id is ActividadCorreoReserva {
  return ACTIVIDADES_CORREO_RESERVA.some((actividad) => actividad === id);
}

/** Qué hacer mientras las notificaciones no estén habilitadas (aviso de la tarjeta). */
export const PENDIENTE_CORREO_RESERVA =
  "Enviar con «Enviar correo». Mientras no se habiliten las notificaciones solo se prepara: enviarlo desde el correo del usuario y dar clic en «Registrar envío».";

/** Registro que la habilita (OPS 2.1 para la solicitud, OPS 2.3 para la confirmación). */
export const REQUISITO_CORREO_RESERVA: Record<ActividadCorreoReserva, string> = {
  "OPS 2.2": "la solicitud de reserva (OPS 2.1)",
  "OPS 2.4": "la validación de la reserva (OPS 2.3)",
};

const PATRON_FECHA_ISO = /^\d{4}-\d{2}-\d{2}/;

/** Valor para el texto: fechas ISO legibles y «—» si está vacío. */
function legible(valor: string | undefined): string {
  const limpio = (valor ?? "").trim();
  if (limpio === "") return "—";
  return PATRON_FECHA_ISO.test(limpio)
    ? formatearFecha(quitarZonaHoraria(limpio)) || limpio
    : limpio;
}

/** Guías y ruta para el asunto («HAWB … / MAWB … · GUA - MIA»). */
function referencia(datos: DatosReserva, codFile: string): string {
  const guias = [
    datos.hawb ? `HAWB ${datos.hawb}` : "",
    datos.mawb ? `MAWB ${datos.mawb}` : "",
  ].filter(Boolean);
  const ruta = [datos.origen, datos.destino].filter(Boolean).join(" - ");
  return [guias.length > 0 ? guias.join(" / ") : codFile, ruta].filter(Boolean).join(" · ");
}

export function asuntoCorreoReserva(
  actividad: ActividadCorreoReserva,
  datos: DatosReserva,
  codFile: string,
): string {
  const titulo = actividad === "OPS 2.2" ? "Solicitud de reserva" : "Confirmación de reserva";
  return [titulo, referencia(datos, codFile)].filter(Boolean).join(" · ");
}

/** OPS 2.2: solicitud a la línea aérea o proveedor con lo registrado en OPS 2.1. */
export function textoSolicitudReserva(solicitud: RegistroHistorico): string {
  const lineas = Object.entries(solicitud.valores)
    .filter(([, valor]) => valor.trim() !== "")
    .map(([etiqueta, valor]) => `${etiqueta}: ${legible(valor)}`);
  return [
    "Buen día,",
    "",
    `Solicitamos su apoyo con la siguiente reserva${solicitud.formato ? ` (formato ${solicitud.formato})` : ""}:`,
    "",
    ...lineas,
    "",
    "Quedamos atentos a su confirmación.",
    "",
    "Saludos cordiales,",
  ].join("\n");
}

/** OPS 2.4: confirmación al cliente con lo validado en OPS 2.3. */
export function textoConfirmacionReserva(
  validacion: RegistroHistorico,
  datos: DatosReserva,
): string {
  const valor = (etiqueta: string) => legible(validacion.valores[etiqueta]);
  const condiciones = (validacion.valores[CAMPOS_VALIDACION.condiciones] ?? "").trim();
  return [
    "Estimado cliente,",
    "",
    "Le confirmamos la reserva de su carga con los siguientes datos:",
    "",
    `Origen: ${legible(datos.origen)}`,
    `Destino: ${legible(datos.destino)}`,
    `Aerolínea: ${legible(datos.aerolinea)}`,
    `Vuelo: ${valor(CAMPOS_VALIDACION.vuelo)}`,
    `Fecha de vuelo: ${valor(CAMPOS_VALIDACION.fecha)}`,
    `No. de booking: ${valor(CAMPOS_VALIDACION.booking)}`,
    `Piezas: ${datos.piezas > 0 ? String(datos.piezas) : "—"}`,
    `Peso (kg): ${datos.peso > 0 ? String(datos.peso) : "—"}`,
    ...(condiciones ? ["", `Condiciones: ${condiciones}`] : []),
    "",
    "Saludos cordiales,",
  ].join("\n");
}
