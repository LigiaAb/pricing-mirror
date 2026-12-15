/* ==========================================================================
 * DESPACHO Y SALIDA · CBX 10.1 A CBX 10.7
 *
 * El back no tiene confirmación de salida, aviso de salida, no salida,
 * incidencias de vuelo ni envío de correo. Conexión (como la guía final):
 *   - Lo capturado se registra en el histórico de la coordinación
 *     (`insertar-historico-coordinacion`, `origen: "despacho-salida"`); con su
 *     último registro la actividad queda «Hecha».
 *   - Los campos son los de la gestión de cada actividad (sin archivos).
 *   - CBX 10.1 se prellena con el vuelo del tramo 1 y se compara con la reserva
 *     confirmada (OPS 2.3). La ATD no tiene tipo de fecha de movimiento en el
 *     back: queda en el histórico.
 *   - CBX 10.2 arma el aviso de salida (directo → cliente; consolidado →
 *     cliente y destino, sin la master) con el PDF de la guía final.
 *   - CBX 10.3 guarda el vuelo y la ETD en el tramo 1 y la ETA en el último
 *     (como OPS 2.3, `actualizar-coordinacion-legs`) y arma el aviso al cliente.
 *   - OPS 10.4 toma la nueva fecha y el motivo de la no salida (CBX 10.5).
 *   - CBX 10.7 sigue el CCA registrado en OPS 9.5.
 * ========================================================================== */

import type { FilaComparacion } from "../../bodegas/lib/recepcion";

/** Marca de los registros de la tab en el histórico de la coordinación. */
export const ORIGEN_SALIDA = "despacho-salida";

export const ACTIVIDADES_SALIDA = [
  "CBX 10.1",
  "CBX 10.2",
  "CBX 10.3",
  "OPS 10.4",
  "CBX 10.5",
  "CBX 10.6",
  "CBX 10.7",
] as const;

export type ActividadSalida = (typeof ACTIVIDADES_SALIDA)[number];

export function esActividadSalida(id: string): id is ActividadSalida {
  return ACTIVIDADES_SALIDA.some((actividad) => actividad === id);
}

/** Avisos con correo armado (copiar o abrir en el correo del usuario). */
export const AVISO_SALIDA = "CBX 10.2";
export const CAMBIO_VUELO = "CBX 10.3";

/** Etiquetas de los campos que se usan fuera de su actividad (o se calculan). */
export const CAMPOS_SALIDA = {
  vueloReal: "Vuelo real",
  salidaReal: "Fecha y hora de salida real",
  asunto: "Asunto",
  destinatarios: "Destinatarios",
  vuelo: "Nro. Vuelo",
  etd: "ETD",
  eta: "ETA",
  nuevaFecha: "Nueva fecha",
  nuevaFechaVuelo: "Nueva fecha de vuelo",
  motivo: "Motivo",
  datoOriginal: "Dato original",
  datoCorregido: "Dato corregido",
} as const;

/** Actividades de la tab que deben estar registradas antes. */
const REQUIERE: Partial<Record<ActividadSalida, readonly ActividadSalida[]>> = {
  "CBX 10.2": ["CBX 10.1"],
  "OPS 10.4": ["CBX 10.5"],
};

const NOMBRES: Record<ActividadSalida, string> = {
  "CBX 10.1": "salida confirmada (CBX 10.1)",
  "CBX 10.2": "aviso de salida (CBX 10.2)",
  "CBX 10.3": "cambio de vuelo (CBX 10.3)",
  "OPS 10.4": "nueva reserva (OPS 10.4)",
  "CBX 10.5": "no salida (CBX 10.5)",
  "CBX 10.6": "incidencia de vuelo (CBX 10.6)",
  "CBX 10.7": "seguimiento del CCA (CBX 10.7)",
};

/** Avisos de lo que aún no hace el back, por actividad. */
export const PENDIENTES_SALIDA: Partial<Record<ActividadSalida, string>> = {
  "CBX 10.1":
    "La ATD no tiene tipo de fecha de movimiento en el back: se registra en el histórico del embarque.",
  [AVISO_SALIDA]:
    "Enviar el correo con los documentos (directo → cliente; consolidado → cliente y destino, sin la master; mientras no se habiliten las notificaciones solo se prepara: enviarlo desde el correo del usuario) y registrar el envío.",
  [CAMBIO_VUELO]:
    "El vuelo y la ETD se guardan en el tramo 1 y la ETA en el último. Enviar el aviso al cliente con «Enviar correo» (mientras no se habiliten las notificaciones solo se prepara: enviarlo desde el correo del usuario).",
  "OPS 10.4":
    "Se registra en el histórico del embarque; el vuelo y las fechas nuevas se guardan en el tramo con el cambio de vuelo (CBX 10.3).",
  "CBX 10.5":
    "El back no tiene envío de correo: avisar a OPS desde el correo del usuario; se registra en el histórico del embarque.",
  "CBX 10.6":
    "El back no tiene envío de correo: avisar a OPS, al cliente y al destino desde el correo del usuario; se registra en el histórico del embarque.",
  "CBX 10.7": "El back no envía el CCA: se da seguimiento en el histórico del embarque.",
};

/** Registros de la tab (el último de cada actividad). */
export type RegistrosSalida = Partial<
  Record<ActividadSalida, { fecha: string; valores: Record<string, string> }>
>;

/** Lo que usa la tab, de otras tabs y de la coordinación. */
export type DatosSalida = {
  consolidado: boolean;
  hawb: string;
  mawb: string;
  destino: string;
  piezas: string;
  peso: string;
  /** Vuelo, ETD y ETA de los tramos (ISO). */
  vuelo: string;
  etd: string;
  eta: string;
  /** Reserva confirmada (OPS 2.3), si está registrada. */
  reserva: Record<string, string> | null;
  /** CCA (OPS 9.5), si está registrado. */
  cca: Record<string, string> | null;
};

/** Solo la fecha (`AAAA-MM-DD`) de un valor ISO. */
export const soloFecha = (valor: string): string => valor.slice(0, 10);

/** Valores con que se prellena un registro nuevo. */
export function inicialesSalida(
  actividad: ActividadSalida,
  datos: DatosSalida,
  registros: RegistrosSalida,
  codFile: string,
): Record<string, string> {
  const sinVacios = (valores: Record<string, string>) =>
    Object.fromEntries(Object.entries(valores).filter(([, valor]) => valor !== ""));
  if (actividad === "CBX 10.1") {
    return sinVacios({ [CAMPOS_SALIDA.vueloReal]: datos.reserva?.["Nro. Vuelo"] || datos.vuelo });
  }
  if (actividad === AVISO_SALIDA) {
    return { [CAMPOS_SALIDA.asunto]: asuntoSalida("Aviso de salida", codFile) };
  }
  if (actividad === CAMBIO_VUELO) {
    return sinVacios({
      [CAMPOS_SALIDA.vuelo]: datos.vuelo,
      [CAMPOS_SALIDA.etd]: soloFecha(datos.etd),
      [CAMPOS_SALIDA.eta]: soloFecha(datos.eta),
    });
  }
  if (actividad === "OPS 10.4") {
    const noSalida = registros["CBX 10.5"]?.valores ?? {};
    return sinVacios({
      [CAMPOS_SALIDA.nuevaFechaVuelo]: noSalida[CAMPOS_SALIDA.nuevaFecha] ?? "",
      [CAMPOS_SALIDA.motivo]: noSalida[CAMPOS_SALIDA.motivo] ?? "",
    });
  }
  return {};
}

/** Datos calculados que se muestran y se registran con lo capturado. */
export function calculadosSalida(
  actividad: ActividadSalida,
  datos: DatosSalida,
  registros: RegistrosSalida,
): Record<string, string> {
  const guias = { HAWB: datos.hawb, MAWB: datos.mawb };
  if (actividad === "CBX 10.1") {
    return { ...guias, "Reserva confirmada": datos.reserva == null ? "" : "Sí" };
  }
  if (actividad === AVISO_SALIDA) {
    const salida = registros["CBX 10.1"]?.valores ?? {};
    return {
      [CAMPOS_SALIDA.vueloReal]: salida[CAMPOS_SALIDA.vueloReal] ?? "",
      [CAMPOS_SALIDA.salidaReal]: salida[CAMPOS_SALIDA.salidaReal] ?? "",
      "Enviar a": datos.consolidado ? "Cliente y destino (sin la master)" : "Cliente",
    };
  }
  if (actividad === "CBX 10.7") {
    const cca = datos.cca ?? {};
    return {
      [CAMPOS_SALIDA.datoOriginal]: cca[CAMPOS_SALIDA.datoOriginal] ?? "",
      [CAMPOS_SALIDA.datoCorregido]: cca[CAMPOS_SALIDA.datoCorregido] ?? "",
    };
  }
  return {};
}

/** Requisitos de la actividad que aún no están registrados. */
export function requisitosSalida(
  actividad: ActividadSalida,
  datos: DatosSalida,
  registros: RegistrosSalida,
  conTramos: boolean,
): string[] {
  const faltan = (REQUIERE[actividad] ?? [])
    .filter((requerida) => registros[requerida] == null)
    .map((requerida) => NOMBRES[requerida]);
  if (actividad === CAMBIO_VUELO) {
    if (datos.reserva == null) faltan.push("reserva confirmada (OPS 2.3)");
    if (!conTramos) faltan.push("tramos del embarque (ruta de la carta de instrucciones)");
  }
  if (actividad === "CBX 10.7" && datos.cca == null) faltan.push("CCA registrado (OPS 9.5)");
  return faltan;
}

/** Fila de comparación de texto (vuelo, fecha). */
function filaTexto(dato: string, referencia: string, actual: string): FilaComparacion {
  const r = referencia.trim();
  const a = actual.trim();
  return {
    dato,
    referencia: r || "—",
    actual: a || "—",
    diferencia: !r || !a ? "—" : r === a ? "Sin diferencia" : "Cambió",
  };
}

/** Referencia con que se compara la actividad (encabezado de la tabla). */
export const REFERENCIA_SALIDA: Partial<Record<ActividadSalida, string>> = {
  "CBX 10.1": "Reserva",
  [CAMBIO_VUELO]: "Actual",
};

/** 10.1: vuelo y fecha reales contra la reserva; 10.3: vuelo, ETD y ETA nuevos contra los actuales. */
export function comparacionSalida(
  actividad: ActividadSalida,
  valores: Record<string, string>,
  datos: DatosSalida,
): FilaComparacion[] {
  const valor = (etiqueta: string) => valores[etiqueta] ?? "";
  if (actividad === "CBX 10.1") {
    const reserva = datos.reserva ?? {};
    return [
      filaTexto("Vuelo", reserva["Nro. Vuelo"] || datos.vuelo, valor(CAMPOS_SALIDA.vueloReal)),
      filaTexto(
        "Fecha de salida",
        soloFecha(reserva["Fecha de vuelo"] || datos.etd),
        soloFecha(valor(CAMPOS_SALIDA.salidaReal)),
      ),
    ];
  }
  if (actividad === CAMBIO_VUELO) {
    return [
      filaTexto("Vuelo", datos.vuelo, valor(CAMPOS_SALIDA.vuelo)),
      filaTexto("ETD", soloFecha(datos.etd), valor(CAMPOS_SALIDA.etd)),
      filaTexto("ETA", soloFecha(datos.eta), valor(CAMPOS_SALIDA.eta)),
    ];
  }
  return [];
}

/* ---------- Avisos (CBX 10.2 y 10.3) ---------- */

export function asuntoSalida(titulo: string, codFile: string): string {
  return [titulo, codFile ? `File ${codFile}` : ""].filter(Boolean).join(" · ");
}

const valorTexto = (texto: string) => texto.trim() || "—";

/** Aviso de salida (mensaje 9): sin la master si es consolidado. */
export function textoAvisoSalida(datos: DatosSalida, registros: RegistrosSalida): string {
  const salida = registros["CBX 10.1"]?.valores ?? {};
  return [
    datos.consolidado ? "Estimados:" : "Estimado cliente:",
    "",
    "Le informamos que la carga salió con los siguientes datos:",
    "",
    `HAWB: ${valorTexto(datos.hawb)}`,
    ...(datos.consolidado ? [] : [`MAWB: ${valorTexto(datos.mawb)}`]),
    `Vuelo: ${valorTexto(salida[CAMPOS_SALIDA.vueloReal] ?? "")}`,
    `Salida (ATD): ${valorTexto((salida[CAMPOS_SALIDA.salidaReal] ?? "").replace("T", " "))}`,
    `Destino: ${valorTexto(datos.destino)}`,
    `Piezas: ${valorTexto(datos.piezas)}`,
    `Peso (kg): ${valorTexto(datos.peso)}`,
    "",
    "Adjuntamos los documentos del embarque.",
    "",
    "Saludos cordiales,",
  ].join("\n");
}

/** Aviso de cambio de vuelo al cliente (mensaje 10), con lo capturado. */
export function textoCambioVuelo(datos: DatosSalida, valores: Record<string, string>): string {
  return [
    "Estimado cliente:",
    "",
    "Le informamos que el vuelo de su carga cambió:",
    "",
    `HAWB: ${valorTexto(datos.hawb)}`,
    `Vuelo anterior: ${valorTexto(datos.vuelo)}`,
    `Nuevo vuelo: ${valorTexto(valores[CAMPOS_SALIDA.vuelo] ?? "")}`,
    `ETD: ${valorTexto(valores[CAMPOS_SALIDA.etd] ?? "")}`,
    `ETA: ${valorTexto(valores[CAMPOS_SALIDA.eta] ?? "")}`,
    "",
    "Saludos cordiales,",
  ].join("\n");
}
