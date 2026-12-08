/* ==========================================================================
 * PREAVISO AL DESTINO · OPS 3.1
 *
 * El back no tiene tabla de preaviso ni envío de correo. Conexión parcial:
 *   - Datos reales del embarque (guías, vuelo del tramo 1, destino, piezas y
 *     peso), las mismas consultas que la reserva y el draft.
 *   - Agente en destino buscado en las entidades (`busqueda-entidad-x-criterio`,
 *     proveedores); el formato (Consolidado / Directo) sale del servicio.
 *   - «Registrar preaviso» lo guarda en el histórico de la coordinación
 *     (`insertar-historico-coordinacion`, `origen: "preaviso"`), con lo enviado.
 *   - El texto del preaviso se copia o se abre en el correo del usuario
 *     (`mailto:`), con el draft de la guía (OPS 1.3) para adjuntarlo.
 * La actividad queda «Hecha» con su último registro en el histórico.
 * ========================================================================== */

import type { CampoGestion } from "../../shared/lib/interacciones";
import type { DatosReserva } from "./reserva";

/** Marca de los registros del preaviso en el histórico de la coordinación. */
export const ORIGEN_PREAVISO = "preaviso";

export type ActividadPreaviso = "OPS 3.1";

export const FORMATOS_PREAVISO = ["Consolidado", "Directo"] as const;

/** Etiquetas con que se registran los campos del preaviso. */
export const CAMPOS_PREAVISO = {
  agente: "Agente en destino",
  agenteId: "Id del agente",
  formato: "Formato",
  correo: "Correo del agente",
  observaciones: "Observaciones",
} as const;

/** Campos que se capturan (el agente va aparte, con búsqueda en el servidor). */
export const CAMPOS_CAPTURA_PREAVISO: readonly CampoGestion[] = [
  {
    label: CAMPOS_PREAVISO.formato,
    tipo: "seleccion",
    requerido: true,
    opciones: FORMATOS_PREAVISO,
  },
  { label: CAMPOS_PREAVISO.correo },
  { label: CAMPOS_PREAVISO.observaciones, tipo: "area" },
];

/** Datos del embarque que lleva el preaviso (los de la reserva y el vuelo del tramo 1). */
export type DatosPreaviso = DatosReserva & { vuelo: string };

/** Lo enviado (se registra junto con lo capturado, para consultarlo después). */
export const DATOS_ENVIADOS = {
  mawb: "MAWB",
  hawb: "HAWB",
  vuelo: "Vuelo",
  salida: "Fecha de salida",
  origen: "Origen",
  destino: "Destino",
  piezas: "Piezas",
  peso: "Peso (kg)",
} as const;

/** Formato según el servicio del embarque (vacío si no es Consolidado ni Directo). */
export function formatoDeServicio(servicio: string): string {
  const nombre = servicio.trim().toUpperCase();
  return FORMATOS_PREAVISO.find((formato) => formato.toUpperCase() === nombre) ?? "";
}

const numeroTexto = (valor: number): string => (valor > 0 ? String(valor) : "");

/** Solo la fecha (AAAA-MM-DD) del valor ISO del tramo. */
const soloFecha = (valor: string): string => valor.slice(0, 10);

/** Datos del embarque que se registran con el preaviso (etiqueta → valor). */
export function datosEnviados(datos: DatosPreaviso): Record<string, string> {
  return {
    [DATOS_ENVIADOS.mawb]: datos.mawb,
    [DATOS_ENVIADOS.hawb]: datos.hawb,
    [DATOS_ENVIADOS.vuelo]: datos.vuelo,
    [DATOS_ENVIADOS.salida]: soloFecha(datos.fechaSalida),
    [DATOS_ENVIADOS.origen]: datos.origen,
    [DATOS_ENVIADOS.destino]: datos.destino,
    [DATOS_ENVIADOS.piezas]: numeroTexto(datos.piezas),
    [DATOS_ENVIADOS.peso]: numeroTexto(datos.peso),
  };
}

/** Requeridos sin valor: agente y formato; en Consolidado, también la HAWB. */
export function faltantesPreaviso(valores: Record<string, string>, hawb: string): string[] {
  const faltan = [CAMPOS_PREAVISO.agente, CAMPOS_PREAVISO.formato].filter(
    (etiqueta) => (valores[etiqueta] ?? "").trim() === "",
  );
  if (valores[CAMPOS_PREAVISO.formato] === "Consolidado" && hawb === "") {
    return [...faltan, "HAWB (OPS 1.1)"];
  }
  return faltan;
}

/** Asunto del correo del preaviso (las guías según el formato). */
export function asuntoPreaviso(valores: Record<string, string>): string {
  const consolidado = valores[CAMPOS_PREAVISO.formato] === "Consolidado";
  const guias = [
    valores[DATOS_ENVIADOS.mawb] ? `MAWB ${valores[DATOS_ENVIADOS.mawb]}` : "",
    consolidado && valores[DATOS_ENVIADOS.hawb] ? `HAWB ${valores[DATOS_ENVIADOS.hawb]}` : "",
  ].filter(Boolean);
  const ruta = [valores[DATOS_ENVIADOS.origen], valores[DATOS_ENVIADOS.destino]]
    .filter(Boolean)
    .join(" - ");
  return ["PRE-ALERT", guias.join(" / "), ruta].filter(Boolean).join(" · ");
}

/**
 * Texto del preaviso (cuerpo del correo) con lo registrado: en Consolidado lleva
 * la MAWB y la HAWB; en Directo solo la guía de la aerolínea.
 */
export function textoPreaviso(valores: Record<string, string>): string {
  const valor = (etiqueta: string) => (valores[etiqueta] ?? "").trim() || "—";
  const consolidado = valores[CAMPOS_PREAVISO.formato] === "Consolidado";
  const lineas = [
    `Dear ${valores[CAMPOS_PREAVISO.agente]?.trim() || "partner"},`,
    "",
    `Please find below the pre-alert for the following ${consolidado ? "consolidated" : "direct"} air shipment:`,
    "",
    `MAWB: ${valor(DATOS_ENVIADOS.mawb)}`,
    ...(consolidado ? [`HAWB: ${valor(DATOS_ENVIADOS.hawb)}`] : []),
    `Flight: ${valor(DATOS_ENVIADOS.vuelo)}`,
    `ETD: ${valor(DATOS_ENVIADOS.salida)}`,
    `Origin: ${valor(DATOS_ENVIADOS.origen)}`,
    `Destination: ${valor(DATOS_ENVIADOS.destino)}`,
    `Pieces: ${valor(DATOS_ENVIADOS.piezas)}`,
    `Gross weight (kg): ${valor(DATOS_ENVIADOS.peso)}`,
  ];
  const observaciones = (valores[CAMPOS_PREAVISO.observaciones] ?? "").trim();
  return [
    ...lineas,
    ...(observaciones ? ["", `Remarks: ${observaciones}`] : []),
    "",
    "Attached: AWB draft.",
    "",
    "Best regards,",
  ].join("\n");
}

/** Enlace `mailto:` con el agente, el asunto y el texto del preaviso. */
export function enlaceCorreoPreaviso(valores: Record<string, string>): string {
  // La dirección va legible (`@` y `,` sin codificar), como la esperan los clientes de correo.
  const para = encodeURIComponent((valores[CAMPOS_PREAVISO.correo] ?? "").replace(/\s+/g, ""))
    .replace(/%40/g, "@")
    .replace(/%2C/g, ",");
  const asunto = encodeURIComponent(asuntoPreaviso(valores));
  const cuerpo = encodeURIComponent(textoPreaviso(valores));
  return `mailto:${para}?subject=${asunto}&body=${cuerpo}`;
}
