/* ==========================================================================
 * COMPLEMENTARIA · CBX 11.1, CBX 11.2, OPS 11.3, CBX 11.4 Y CBX 11.5
 *
 * El back no tiene saldo del DEPREX, trámite de la complementaria, OC de
 * aduana ni envío de correo. Conexión (como el despacho y salida):
 *   - Lo capturado se registra en el histórico de la coordinación
 *     (`insertar-historico-coordinacion`, `origen: "complementaria"`); con su
 *     último registro la actividad queda «Hecha».
 *   - Los campos son los de la gestión de cada actividad (sin archivos); la
 *     DUCA complementaria escaneada se sube como documento de la coordinación
 *     (`dua_complementaria`, el mismo de Instrucciones).
 *   - CBX 11.1 muestra el Pago de DEPREX (OPS 4.1), como el saldo de CBX 4.5.
 *   - CBX 11.2 requiere la salida confirmada (CBX 10.1) y arma la solicitud a
 *     la agencia de aduana (OPS 4.2).
 *   - OPS 11.3 arma la OC a la agencia; CBX 11.4 cuenta los días desde la
 *     solicitud (aviso al operador a los 3 días); CBX 11.5 arma el aviso de
 *     cierre y exige la DUCA complementaria.
 * ========================================================================== */

import { CAMPOS_ADUANA } from "../../operaciones/lib/aduana";
import { CAMPOS_SALIDA } from "./despacho-salida";

/** Marca de los registros de la tab en el histórico de la coordinación. */
export const ORIGEN_COMPLEMENTARIA = "complementaria";

export const ACTIVIDADES_COMPLEMENTARIA = [
  "CBX 11.1",
  "CBX 11.2",
  "OPS 11.3",
  "CBX 11.4",
  "CBX 11.5",
] as const;

export type ActividadComplementaria = (typeof ACTIVIDADES_COMPLEMENTARIA)[number];

export function esActividadComplementaria(id: string): id is ActividadComplementaria {
  return ACTIVIDADES_COMPLEMENTARIA.some((actividad) => actividad === id);
}

export const SOLICITUD = "CBX 11.2";
export const OC_ADUANA = "OPS 11.3";
export const SEGUIMIENTO = "CBX 11.4";
export const CIERRE = "CBX 11.5";

/** Días desde la solicitud para avisar al operador (CBX 11.4). */
export const DIAS_AVISO = 3;

/** Documento de la coordinación (`key` de `DOCUMENTOS_CARTA`). */
export const DOCUMENTO_COMPLEMENTARIA = "dua_complementaria";

/** Actividades que suben la DUCA complementaria (11.5 la exige). */
export const CON_DOCUMENTO: readonly ActividadComplementaria[] = [SOLICITUD, CIERRE];

/** Etiquetas de los campos que se usan fuera de su actividad (o se calculan). */
export const CAMPOS_COMPLEMENTARIA = {
  monto: "Monto",
  noDocumento: "No. de documento",
  agencia: CAMPOS_ADUANA.agencia,
  diasSolicitud: "Días desde la solicitud",
  avisoOperador: "Aviso al operador",
} as const;

/** Actividades de la tab que deben estar registradas antes. */
const REQUIERE: Partial<Record<ActividadComplementaria, readonly ActividadComplementaria[]>> = {
  [OC_ADUANA]: [SOLICITUD],
  [SEGUIMIENTO]: [SOLICITUD],
  [CIERRE]: [SEGUIMIENTO],
};

const NOMBRES: Record<ActividadComplementaria, string> = {
  "CBX 11.1": "saldo solicitado (CBX 11.1)",
  [SOLICITUD]: "solicitud de la complementaria (CBX 11.2)",
  [OC_ADUANA]: "OC de aduana (OPS 11.3)",
  [SEGUIMIENTO]: "seguimiento de la complementaria (CBX 11.4)",
  [CIERRE]: "cierre de la complementaria (CBX 11.5)",
};

/** Avisos de lo que aún no hace el back, por actividad. */
export const PENDIENTES_COMPLEMENTARIA: Partial<Record<ActividadComplementaria, string>> = {
  "CBX 11.1":
    "Mismo proceso que el saldo de la simplificada (CBX 4.5): se registra en el histórico del embarque.",
  [SOLICITUD]:
    "Enviar la solicitud a la agencia con «Enviar correo» (mientras no se habiliten las notificaciones solo se prepara: enviarlo desde el correo del usuario); la DUCA complementaria escaneada se guarda como documento DUA Complementaria.",
  [OC_ADUANA]:
    "El back no genera la OC: generarla en el módulo actual, enviarla a la agencia desde el correo del usuario y registrarla en el histórico del embarque.",
  [SEGUIMIENTO]: `A los ${DIAS_AVISO} días de la solicitud, avisar al operador con el estatus de la DUCA complementaria (desde el correo del usuario).`,
  [CIERRE]:
    "Enviar el aviso de cierre con la copia de la DUCA complementaria con «Enviar correo» (mientras no se habiliten las notificaciones solo se prepara: enviarlo desde el correo del usuario).",
};

/** Registros de la tab (el último de cada actividad). */
export type RegistrosComplementaria = Partial<
  Record<ActividadComplementaria, { fecha: string; valores: Record<string, string> }>
>;

/** Lo que usa la tab, de otras tabs y de la coordinación. */
export type DatosComplementaria = {
  hawb: string;
  mawb: string;
  /** No. DUCA de la simplificada (OPS 4.4). */
  noDuca: string;
  /** Pago de DEPREX (OPS 4.1), si está registrado. */
  deprex: Record<string, string> | null;
  /** Agencia de aduana (OPS 4.2). */
  agencia: string;
  /** Salida confirmada (CBX 10.1), si está registrada. */
  salida: Record<string, string> | null;
  /** DUCA complementaria subida como documento de la coordinación. */
  conDocumento: boolean;
  /** Fecha de hoy en Guatemala (`AAAA-MM-DD`). */
  hoy: string;
};

/** Fecha de hoy en Guatemala (`AAAA-MM-DD`). */
export function hoyGuatemala(ahora: Date = new Date()): string {
  return ahora.toLocaleDateString("en-CA", { timeZone: "America/Guatemala" });
}

/** Días entre dos fechas (`AAAA-MM-DD…`); null si alguna no es válida. */
export function diasEntre(desde: string, hasta: string): number | null {
  const utc = (valor: string) => Date.parse(`${valor.slice(0, 10)}T00:00:00Z`);
  const inicio = utc(desde);
  const fin = utc(hasta);
  if (!Number.isFinite(inicio) || !Number.isFinite(fin)) return null;
  return Math.round((fin - inicio) / 86_400_000);
}

/** Días desde la solicitud (CBX 11.2) y si ya toca avisar al operador. */
function estadoSeguimiento(
  datos: DatosComplementaria,
  registros: RegistrosComplementaria,
): Record<string, string> {
  const solicitud = registros[SOLICITUD];
  const dias = solicitud == null ? null : diasEntre(solicitud.fecha, datos.hoy);
  if (dias == null) return {};
  const aviso =
    registros[CIERRE] != null
      ? "No aplica (concluida)"
      : dias >= DIAS_AVISO
        ? "Corresponde (sin concluir)"
        : `A los ${DIAS_AVISO} días`;
  return {
    [CAMPOS_COMPLEMENTARIA.diasSolicitud]: String(dias),
    [CAMPOS_COMPLEMENTARIA.avisoOperador]: aviso,
  };
}

/** Datos calculados que se muestran y se registran con lo capturado. */
export function calculadosComplementaria(
  actividad: ActividadComplementaria,
  datos: DatosComplementaria,
  registros: RegistrosComplementaria,
): Record<string, string> {
  const guias = { HAWB: datos.hawb, MAWB: datos.mawb };
  const noDocumento = registros[SOLICITUD]?.valores[CAMPOS_COMPLEMENTARIA.noDocumento] ?? "";
  if (actividad === "CBX 11.1") {
    const deprex = datos.deprex ?? {};
    return {
      "Pago de DEPREX": [deprex[CAMPOS_ADUANA.monto], deprex[CAMPOS_ADUANA.moneda]]
        .filter(Boolean)
        .join(" "),
      [CAMPOS_ADUANA.saldo]: deprex[CAMPOS_ADUANA.saldo] ?? "",
      [CAMPOS_ADUANA.referencia]: deprex[CAMPOS_ADUANA.referencia] ?? "",
    };
  }
  if (actividad === SOLICITUD) {
    return {
      ...guias,
      "DUCA simplificada": datos.noDuca,
      [CAMPOS_COMPLEMENTARIA.agencia]: datos.agencia,
    };
  }
  if (actividad === OC_ADUANA) {
    return {
      [CAMPOS_COMPLEMENTARIA.agencia]: datos.agencia,
      [CAMPOS_COMPLEMENTARIA.noDocumento]: noDocumento,
    };
  }
  if (actividad === SEGUIMIENTO) {
    return {
      [CAMPOS_COMPLEMENTARIA.noDocumento]: noDocumento,
      ...estadoSeguimiento(datos, registros),
    };
  }
  return { ...guias, [CAMPOS_COMPLEMENTARIA.noDocumento]: noDocumento };
}

/** Requisitos de la actividad que aún no están registrados. */
export function requisitosComplementaria(
  actividad: ActividadComplementaria,
  datos: DatosComplementaria,
  registros: RegistrosComplementaria,
): string[] {
  const faltan = (REQUIERE[actividad] ?? [])
    .filter((requerida) => registros[requerida] == null)
    .map((requerida) => NOMBRES[requerida]);
  if (actividad === "CBX 11.1" && datos.deprex == null) faltan.push("Pago de DEPREX (OPS 4.1)");
  if (actividad === SOLICITUD && datos.salida == null) {
    faltan.push("salida confirmada (CBX 10.1)");
  }
  if (actividad === CIERRE && !datos.conDocumento) faltan.push("DUCA complementaria escaneada");
  return faltan;
}

/* ---------- Correos (CBX 11.2, OPS 11.3 y CBX 11.5) ---------- */

export function asuntoComplementaria(titulo: string, codFile: string): string {
  return [titulo, codFile ? `File ${codFile}` : ""].filter(Boolean).join(" · ");
}

export const ASUNTOS: Partial<Record<ActividadComplementaria, string>> = {
  [SOLICITUD]: "Solicitud de DUCA complementaria",
  [OC_ADUANA]: "Orden de compra · DUCA complementaria",
  [CIERRE]: "DUCA complementaria concluida",
};

const valorTexto = (texto: string) => texto.trim() || "—";

/** Texto del correo de la actividad (vacío si no tiene). */
export function textoComplementaria(
  actividad: ActividadComplementaria,
  datos: DatosComplementaria,
  registros: RegistrosComplementaria,
  valores: Record<string, string>,
): string {
  const salida = datos.salida ?? {};
  const noDocumento =
    valores[CAMPOS_COMPLEMENTARIA.noDocumento] ||
    registros[SOLICITUD]?.valores[CAMPOS_COMPLEMENTARIA.noDocumento] ||
    "";
  const guias = [`HAWB: ${valorTexto(datos.hawb)}`, `MAWB: ${valorTexto(datos.mawb)}`];
  if (actividad === SOLICITUD) {
    return [
      `Estimados ${datos.agencia.trim() || "señores de la agencia"}:`,
      "",
      "Solicitamos elaborar la DUCA complementaria del siguiente embarque:",
      "",
      ...guias,
      `DUCA simplificada: ${valorTexto(datos.noDuca)}`,
      `Vuelo: ${valorTexto(salida[CAMPOS_SALIDA.vueloReal] ?? "")}`,
      `Salida: ${valorTexto((salida[CAMPOS_SALIDA.salidaReal] ?? "").replace("T", " "))}`,
      "",
      "Adjuntamos los documentos del embarque.",
      "",
      "Saludos cordiales,",
    ].join("\n");
  }
  if (actividad === OC_ADUANA) {
    return [
      `Estimados ${datos.agencia.trim() || "señores de la agencia"}:`,
      "",
      "Adjuntamos la orden de compra del servicio de la DUCA complementaria:",
      "",
      ...guias,
      `DUCA complementaria: ${valorTexto(noDocumento)}`,
      "",
      "Saludos cordiales,",
    ].join("\n");
  }
  if (actividad === CIERRE) {
    return [
      "Estimados:",
      "",
      "Les informamos que la DUCA complementaria del embarque quedó concluida:",
      "",
      ...guias,
      `DUCA complementaria: ${valorTexto(noDocumento)}`,
      "",
      "Adjuntamos la copia de la DUCA complementaria.",
      "",
      "Saludos cordiales,",
    ].join("\n");
  }
  return "";
}
