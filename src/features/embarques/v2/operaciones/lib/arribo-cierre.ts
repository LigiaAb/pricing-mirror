/* ==========================================================================
 * ARRIBO Y CIERRE · CBX 12.1, CBX 12.2 Y OPS 12.3 A OPS 12.7
 *
 * El back no tiene confirmación de llegada, OC de pago aéreo, reporte CASS,
 * envío a facturación, indicadores ni envío de correo. Conexión (como la
 * complementaria):
 *   - Lo capturado se registra en el histórico de la coordinación
 *     (`insertar-historico-coordinacion`, `origen: "arribo-cierre"`); con su
 *     último registro la actividad queda «Hecha».
 *   - Los campos son los de la gestión de cada actividad (sin archivos).
 *   - CBX 12.1 (requiere la salida confirmada, CBX 10.1) compara la llegada
 *     real (ATA) con la ETA del último tramo y guarda la ATA como fecha de
 *     movimiento (160).
 *   - CBX 12.2 arma el aviso de llegada al cliente (mensaje 11).
 *   - OPS 12.3 y OPS 12.4 toman la tarifa de OPS 8.1. El back no tiene la
 *     bandera CASS del proveedor: son excluyentes (NO CASS → OC; CASS →
 *     reporte), la que se registra deja la otra en «No aplica».
 *   - OPS 12.5 exige que no haya cargos pendientes; OPS 12.6 resume las
 *     fechas reales (ATD y ATA de las fechas de movimiento 158 y 160; si no
 *     están, las del histórico) y OPS 12.7 las OC del embarque registradas en el histórico.
 * ========================================================================== */

import { quitarZonaHoraria } from "@/shared/lib/date";
import type { FilaComparacion } from "../../bodegas/lib/recepcion";
import { diasEntre } from "../../combex/lib/complementaria";
import { CAMPOS_SALIDA, soloFecha } from "../../combex/lib/despacho-salida";
import { CAMPOS_TARIFAS } from "./tarifas-cargos";

/** Marca de los registros de la tab en el histórico de la coordinación. */
export const ORIGEN_CIERRE = "arribo-cierre";

export const ACTIVIDADES_CIERRE = [
  "CBX 12.1",
  "CBX 12.2",
  "OPS 12.3",
  "OPS 12.4",
  "OPS 12.5",
  "OPS 12.6",
  "OPS 12.7",
] as const;

export type ActividadCierre = (typeof ACTIVIDADES_CIERRE)[number];

export function esActividadCierre(id: string): id is ActividadCierre {
  return ACTIVIDADES_CIERRE.some((actividad) => actividad === id);
}

export const ARRIBO = "CBX 12.1";
export const AVISO_LLEGADA = "CBX 12.2";
export const OC_PAGO_AEREO = "OPS 12.3";
export const REPORTE_CASS = "OPS 12.4";
export const FACTURACION = "OPS 12.5";
export const ESTATUS = "OPS 12.6";
export const GESTION_OC = "OPS 12.7";

/** Etiquetas de los campos que se usan fuera de su actividad (o se calculan). */
export const CAMPOS_CIERRE = {
  llegada: "Fecha y hora de llegada",
  cargosPendientes: "¿Cargos pendientes?",
  fechaReal: "Fecha real del paso",
  tarifa: "Tarifa negociada",
  lineaAerea: "Línea aérea",
} as const;

/** Actividades de la tab que deben estar registradas antes. */
const REQUIERE: Partial<Record<ActividadCierre, readonly ActividadCierre[]>> = {
  [AVISO_LLEGADA]: [ARRIBO],
};

const NOMBRES: Record<ActividadCierre, string> = {
  [ARRIBO]: "arribo confirmado (CBX 12.1)",
  [AVISO_LLEGADA]: "aviso de llegada (CBX 12.2)",
  [OC_PAGO_AEREO]: "OC de pago aéreo (OPS 12.3)",
  [REPORTE_CASS]: "reporte CASS (OPS 12.4)",
  [FACTURACION]: "envío a facturación (OPS 12.5)",
  [ESTATUS]: "estatus e indicadores (OPS 12.6)",
  [GESTION_OC]: "gestión de OC (OPS 12.7)",
};

/** Avisos de lo que aún no hace el back, por actividad. */
export const PENDIENTES_CIERRE: Partial<Record<ActividadCierre, string>> = {
  [ARRIBO]: "La ATA se guarda como fecha de movimiento del embarque (tipo 160) y en el histórico.",
  [AVISO_LLEGADA]:
    "Enviar el aviso al cliente con «Enviar correo» (mientras no se habiliten las notificaciones solo se prepara: enviarlo desde el correo del usuario) y registrar el envío.",
  [OC_PAGO_AEREO]:
    "Solo proveedores NO CASS (el back no tiene la bandera en el proveedor). El back no genera la OC: generarla en el módulo actual y registrarla en el histórico del embarque.",
  [REPORTE_CASS]:
    "Solo proveedores CASS (no llevan OC de pago a la línea aérea). El back no genera el reporte: se registra en el histórico del embarque.",
  [FACTURACION]:
    "El back no tiene envío a facturación: entregar la información desde el módulo actual; se registra en el histórico del embarque.",
  [ESTATUS]:
    "El back no tiene indicadores: la ATD y la ATA se toman de las fechas de movimiento del embarque; el resto, del histórico.",
  [GESTION_OC]:
    "El back no tiene órdenes de compra: se listan las OC registradas en el histórico del embarque.",
};

/** Registros de la tab (el último de cada actividad). */
export type RegistrosCierre = Partial<
  Record<ActividadCierre, { fecha: string; valores: Record<string, string> }>
>;

/** OC del embarque que se registran en otras tabs (OPS 12.7). */
export const OC_EMBARQUE = [
  { actividad: "Bodega 5.11", nombre: "OC interna (Bodega 5.11)" },
  { actividad: "Bodega 5.16", nombre: "OC de empaque (Bodega 5.16)" },
  { actividad: "OPS 11.3", nombre: "OC de aduana (OPS 11.3)" },
] as const;

export type ActividadOc = (typeof OC_EMBARQUE)[number]["actividad"];

/** Lo que usa la tab, de otras tabs y de la coordinación. */
export type DatosCierre = {
  consolidado: boolean;
  hawb: string;
  mawb: string;
  destino: string;
  piezas: string;
  peso: string;
  aerolinea: string;
  /** Vuelo real (CBX 10.1) o el del tramo 1. */
  vuelo: string;
  /** ETA del último tramo (ISO). */
  eta: string;
  /** Salida confirmada (CBX 10.1), si está registrada. */
  salida: Record<string, string> | null;
  /** ATD y ATA de las fechas de movimiento (158 y 160; vacías si no están). */
  atd: string;
  ata: string;
  /** Tarifas y cargos (OPS 8.1), si están confirmados. */
  tarifas: Record<string, string> | null;
  /** Fecha de registro de las OC de otras tabs (vacía si no hay). */
  ocs: Partial<Record<ActividadOc, string>>;
};

const sinHora = (fecha: string) => soloFecha(fecha.replace(" ", "T"));

/** `AAAA-MM-DD HH:mm:ss` de un valor ISO (sin la zona que agregue el back). */
const fechaHoraTexto = (fecha: string) =>
  quitarZonaHoraria(fecha)
    .replace("T", " ")
    .replace(/\.\d+$/, "");

/** Fecha de un registro de la tab (vacía si no está). */
const fechaDe = (registros: RegistrosCierre, actividad: ActividadCierre) =>
  sinHora(registros[actividad]?.fecha ?? "");

/** OPS 12.3 y OPS 12.4 son excluyentes (proveedor NO CASS / CASS). */
const EXCLUYE: Partial<Record<ActividadCierre, ActividadCierre>> = {
  [OC_PAGO_AEREO]: REPORTE_CASS,
  [REPORTE_CASS]: OC_PAGO_AEREO,
};

/** Datos calculados que se muestran y se registran con lo capturado. */
export function calculadosCierre(
  actividad: ActividadCierre,
  datos: DatosCierre,
  registros: RegistrosCierre,
): Record<string, string> {
  const guias = { HAWB: datos.hawb, MAWB: datos.mawb };
  const tarifas = datos.tarifas ?? {};
  const llegada = registros[ARRIBO]?.valores[CAMPOS_CIERRE.llegada] ?? "";
  if (actividad === ARRIBO) {
    return { ...guias, Vuelo: datos.vuelo, ETA: soloFecha(datos.eta) };
  }
  if (actividad === AVISO_LLEGADA) {
    return { [CAMPOS_CIERRE.llegada]: llegada, "Enviar a": "Cliente" };
  }
  if (actividad === OC_PAGO_AEREO || actividad === REPORTE_CASS) {
    return {
      ...guias,
      [CAMPOS_CIERRE.lineaAerea]: datos.aerolinea,
      [CAMPOS_CIERRE.tarifa]: tarifas[CAMPOS_TARIFAS.totalCosto] ?? "",
      [CAMPOS_TARIFAS.autorizadoPor]: tarifas[CAMPOS_TARIFAS.autorizadoPor] ?? "",
    };
  }
  if (actividad === FACTURACION) {
    return {
      [CAMPOS_TARIFAS.totalCosto]: tarifas[CAMPOS_TARIFAS.totalCosto] ?? "",
      [CAMPOS_TARIFAS.totalVenta]: tarifas[CAMPOS_TARIFAS.totalVenta] ?? "",
      [CAMPOS_TARIFAS.profit]: tarifas[CAMPOS_TARIFAS.profit] ?? "",
      "Pago a la línea aérea":
        registros[OC_PAGO_AEREO] != null
          ? "OC (NO CASS)"
          : registros[REPORTE_CASS] != null
            ? "Reporte CASS"
            : "",
    };
  }
  if (actividad === ESTATUS) {
    return {
      "Salida real (ATD)": fechaHoraTexto(
        datos.atd || (datos.salida?.[CAMPOS_SALIDA.salidaReal] ?? ""),
      ),
      "Llegada real (ATA)": fechaHoraTexto(datos.ata || llegada),
      "Aviso de llegada": fechaDe(registros, AVISO_LLEGADA),
      "Enviado a facturación": fechaDe(registros, FACTURACION),
    };
  }
  // OPS 12.7: OC del embarque (las de otras tabs y la de pago aéreo).
  const estado = (fecha: string | undefined) =>
    fecha ? `Registrada ${sinHora(fecha)}` : "Sin registrar";
  return {
    ...Object.fromEntries(OC_EMBARQUE.map((oc) => [oc.nombre, estado(datos.ocs[oc.actividad])])),
    "OC de pago aéreo (OPS 12.3)":
      registros[REPORTE_CASS] != null && registros[OC_PAGO_AEREO] == null
        ? "No aplica (CASS)"
        : estado(registros[OC_PAGO_AEREO]?.fecha),
  };
}

/** Requisitos de la actividad que aún no están registrados. */
export function requisitosCierre(
  actividad: ActividadCierre,
  datos: DatosCierre,
  registros: RegistrosCierre,
  valores: Record<string, string>,
): string[] {
  const faltan = (REQUIERE[actividad] ?? [])
    .filter((requerida) => registros[requerida] == null)
    .map((requerida) => NOMBRES[requerida]);
  if (actividad === ARRIBO && datos.salida == null) faltan.push("salida confirmada (CBX 10.1)");
  if (actividad === OC_PAGO_AEREO || actividad === REPORTE_CASS || actividad === FACTURACION) {
    if (datos.tarifas == null) faltan.push("tarifas y cargos confirmados (OPS 8.1)");
  }
  const excluida = EXCLUYE[actividad];
  if (excluida != null && registros[excluida] != null) {
    faltan.push(
      actividad === OC_PAGO_AEREO
        ? "proveedor NO CASS (ya tiene reporte CASS, OPS 12.4)"
        : "proveedor CASS (ya tiene OC de pago aéreo, OPS 12.3)",
    );
  }
  if (actividad === FACTURACION) {
    if (registros[OC_PAGO_AEREO] == null && registros[REPORTE_CASS] == null) {
      faltan.push("pago a la línea aérea (OPS 12.3 u OPS 12.4)");
    }
    if (valores[CAMPOS_CIERRE.cargosPendientes] === "Sí") {
      faltan.push("resolver los cargos pendientes antes de facturar");
    }
  }
  return faltan;
}

/** CBX 12.1: llegada real (ATA) contra la ETA. */
export function comparacionCierre(
  actividad: ActividadCierre,
  valores: Record<string, string>,
  datos: DatosCierre,
): FilaComparacion[] {
  if (actividad !== ARRIBO) return [];
  const eta = soloFecha(datos.eta);
  const ata = soloFecha(valores[CAMPOS_CIERRE.llegada] ?? "");
  const dias = eta && ata ? diasEntre(eta, ata) : null;
  return [
    {
      dato: "Fecha de llegada",
      referencia: eta || "—",
      actual: ata || "—",
      diferencia:
        dias == null
          ? "—"
          : dias === 0
            ? "Sin diferencia"
            : `${dias > 0 ? "+" : ""}${dias} día${Math.abs(dias) === 1 ? "" : "s"}`,
    },
  ];
}

/* ---------- Aviso de llegada (CBX 12.2) ---------- */

export function asuntoCierre(titulo: string, codFile: string): string {
  return [titulo, codFile ? `File ${codFile}` : ""].filter(Boolean).join(" · ");
}

const valorTexto = (texto: string) => texto.trim() || "—";

/** Aviso de llegada al cliente (mensaje 11): sin la master si es consolidado. */
export function textoAvisoLlegada(datos: DatosCierre, registros: RegistrosCierre): string {
  const llegada = registros[ARRIBO]?.valores[CAMPOS_CIERRE.llegada] ?? "";
  return [
    "Estimado cliente:",
    "",
    "Le informamos que su carga llegó a destino con los siguientes datos:",
    "",
    `HAWB: ${valorTexto(datos.hawb)}`,
    ...(datos.consolidado ? [] : [`MAWB: ${valorTexto(datos.mawb)}`]),
    `Vuelo: ${valorTexto(datos.vuelo)}`,
    `Llegada (ATA): ${valorTexto(llegada.replace("T", " "))}`,
    `Destino: ${valorTexto(datos.destino)}`,
    `Piezas: ${valorTexto(datos.piezas)}`,
    `Peso (kg): ${valorTexto(datos.peso)}`,
    "",
    "Saludos cordiales,",
  ].join("\n");
}
