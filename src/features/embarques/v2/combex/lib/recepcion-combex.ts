/* ==========================================================================
 * RECEPCIÓN EN COMBEX · CBX 7.1 A 7.8
 *
 * El back no tiene recepción en terminal, repeso oficial, boleta ni selectivo,
 * ni envío de correo. Conexión (como la liberación y despacho):
 *   - Lo capturado se registra en el histórico de la coordinación
 *     (`insertar-historico-coordinacion`, `origen: "recepcion-combex"`); con su
 *     último registro la actividad queda «Hecha».
 *   - Los campos son los de la gestión de cada actividad (sin archivos: no
 *     tienen tipo de documento); lo calculado (guías, piezas, peso y medidas de
 *     bodega) se registra con lo capturado.
 *   - 7.2 compara el peso oficial con el de bodega y 7.6 las medidas; 7.6 exige
 *     la DUCA escaneada (DUA Simplificada o Definitiva de la coordinación).
 *   - 7.5 y 7.6 solo aplican si la carga va directo a COMBEX (OPS 5.1).
 *   - 7.8 arma el correo al cliente con lo registrado (copiar o abrir en el
 *     correo del usuario) y registra el envío.
 *
 * Sin conectar: los archivos (comprobante de la boleta, fotografías, NRM,
 * documentos de cierre, boletas del selectivo y de repeso) y CBX 7.4 (solo
 * fotografías).
 * ========================================================================== */

import {
  type DatosDespacho,
  pesoActual,
  piezasEnBodega,
  vaDirectoCombex,
} from "../../bodegas/lib/despacho";
import { type FilaComparacion, fila } from "../../bodegas/lib/recepcion";

/** Marca de los registros de la recepción en COMBEX en el histórico de la coordinación. */
export const ORIGEN_COMBEX = "recepcion-combex";

/** Actividades conectadas (sin 7.4, solo fotografías). */
export const ACTIVIDADES_COMBEX = [
  "CBX 7.1",
  "CBX 7.2",
  "CBX 7.3",
  "CBX 7.5",
  "CBX 7.6",
  "CBX 7.7",
  "CBX 7.8",
] as const;

export type ActividadCombex = (typeof ACTIVIDADES_COMBEX)[number];

export function esActividadCombex(id: string): id is ActividadCombex {
  return ACTIVIDADES_COMBEX.some((actividad) => actividad === id);
}

/** Aviso al cliente (correo armado con lo registrado). */
export const AVISO_CLIENTE_COMBEX = "CBX 7.8";

/** Etiquetas de los campos que se usan fuera de su actividad (o se calculan). */
export const CAMPOS_COMBEX = {
  pesoOficial: "Peso oficial (kg)",
  volumen: "Volumen (m³)",
  boleta: "No. de boleta de peso",
  monto: "Monto",
  selectivo: "Selectivo",
  asunto: "Asunto",
  piezas: "Piezas",
  pesoBodega: "Peso de bodega (kg)",
  largo: "Largo",
  alto: "Alto",
  ancho: "Ancho",
} as const;

/** Solo si la carga va directo a COMBEX (sin pasar por bodega). */
const SOLO_DIRECTO: readonly ActividadCombex[] = ["CBX 7.5", "CBX 7.6"];

/** Actividades de la tab que deben estar registradas antes. */
const REQUIERE: Partial<Record<ActividadCombex, readonly ActividadCombex[]>> = {
  "CBX 7.2": ["CBX 7.1"],
  "CBX 7.3": ["CBX 7.2"],
  "CBX 7.5": ["CBX 7.1"],
  "CBX 7.7": ["CBX 7.2"],
  "CBX 7.8": ["CBX 7.2", "CBX 7.3", "CBX 7.7"],
};

const NOMBRES: Record<ActividadCombex, string> = {
  "CBX 7.1": "carga entregada en terminal (CBX 7.1)",
  "CBX 7.2": "repeso (CBX 7.2)",
  "CBX 7.3": "pago de boleta (CBX 7.3)",
  "CBX 7.5": "manifiesto y etiquetas (CBX 7.5)",
  "CBX 7.6": "documentos (CBX 7.6)",
  "CBX 7.7": "selectivo (CBX 7.7)",
  "CBX 7.8": "aviso al cliente (CBX 7.8)",
};

/** Avisos de lo que aún no hace el back, por actividad. */
export const PENDIENTES_COMBEX: Partial<Record<ActividadCombex, string>> = {
  "CBX 7.3":
    "El comprobante aún no se sube: no tiene tipo de documento en el back. Se registra en el histórico del embarque.",
  "CBX 7.5":
    "El back no imprime manifiesto ni etiquetas: se registra en el histórico del embarque con sus datos.",
  "CBX 7.6":
    "La DUCA es el PDF de DUA Simplificada o Definitiva del embarque; el NRM y los documentos de cierre aún no se suben (sin tipo de documento en el back).",
  "CBX 7.7":
    "Las boletas del selectivo y de repeso aún no se suben: no tienen tipo de documento en el back.",
  [AVISO_CLIENTE_COMBEX]:
    "Enviar el correo al cliente con la boleta y las fotografías (mientras no se habiliten las notificaciones solo se prepara: enviarlo desde el correo del usuario) y registrar el envío.",
};

/** Registros de la tab (el último de cada actividad). */
export type RegistrosCombex = Partial<
  Record<ActividadCombex, { fecha: string; valores: Record<string, string> }>
>;

/** Medidas de bodega: las del repeso después del empaque (5.14) o del repeso (5.6). */
function medidasBodega(datos: DatosDespacho): Record<string, string> {
  const repeso = datos.recepcion["Bodega 5.14"] ?? datos.recepcion["Bodega 5.6"];
  const valor = (etiqueta: string) => repeso?.valores[etiqueta] ?? "";
  return {
    [CAMPOS_COMBEX.largo]: valor(CAMPOS_COMBEX.largo),
    [CAMPOS_COMBEX.alto]: valor(CAMPOS_COMBEX.alto),
    [CAMPOS_COMBEX.ancho]: valor(CAMPOS_COMBEX.ancho),
  };
}

/**
 * La actividad no aplica: 7.5 y 7.6 si la carga pasó por bodega (OPS 5.1
 * registrada y sin entrega en el aeropuerto).
 */
export function noAplicaCombex(actividad: ActividadCombex, datos: DatosDespacho): boolean {
  return (
    SOLO_DIRECTO.includes(actividad) &&
    datos.recepcion["OPS 5.1"] != null &&
    !vaDirectoCombex(datos.recepcion)
  );
}

/** Datos calculados que se muestran y se registran con lo capturado. */
export function calculadosCombex(
  actividad: ActividadCombex,
  datos: DatosDespacho,
  registros: RegistrosCombex,
): Record<string, string> {
  const guias = { HAWB: datos.hawb, MAWB: datos.mawb };
  if (actividad === "CBX 7.1" || actividad === "CBX 7.5") {
    return {
      ...guias,
      [CAMPOS_COMBEX.piezas]: piezasEnBodega(datos),
      [CAMPOS_COMBEX.pesoBodega]: pesoActual(datos),
    };
  }
  if (actividad === "CBX 7.2") return { [CAMPOS_COMBEX.pesoBodega]: pesoActual(datos) };
  if (actividad === "CBX 7.6") {
    return { DUCA: datos.ducasEscaneadas.join(", ") };
  }
  if (actividad === AVISO_CLIENTE_COMBEX) {
    const repeso = registros["CBX 7.2"]?.valores ?? {};
    return {
      [CAMPOS_COMBEX.pesoOficial]: repeso[CAMPOS_COMBEX.pesoOficial] ?? "",
      [CAMPOS_COMBEX.boleta]: registros["CBX 7.3"]?.valores[CAMPOS_COMBEX.boleta] ?? "",
      [CAMPOS_COMBEX.selectivo]: registros["CBX 7.7"]?.valores[CAMPOS_COMBEX.selectivo] ?? "",
    };
  }
  return {};
}

/** Requisitos de la actividad que aún no están registrados. */
export function requisitosCombex(
  actividad: ActividadCombex,
  datos: DatosDespacho,
  registros: RegistrosCombex,
): string[] {
  const previos = (REQUIERE[actividad] ?? [])
    .filter((requerida) => registros[requerida] == null)
    .map((requerida) => NOMBRES[requerida]);
  if (actividad === "CBX 7.6" && datos.ducasEscaneadas.length === 0) {
    previos.push("DUCA escaneada (DUA Simplificada o Definitiva)");
  }
  return previos;
}

/** 7.2: peso oficial contra el de bodega; 7.6: medidas contra las de bodega. */
export function comparacionCombex(
  actividad: ActividadCombex,
  valores: Record<string, string>,
  datos: DatosDespacho,
): FilaComparacion[] {
  const valor = (etiqueta: string) => valores[etiqueta] ?? "";
  if (actividad === "CBX 7.2") {
    return [fila("Peso (kg)", pesoActual(datos), valor(CAMPOS_COMBEX.pesoOficial))];
  }
  if (actividad === "CBX 7.6") {
    const bodega = medidasBodega(datos);
    return [CAMPOS_COMBEX.largo, CAMPOS_COMBEX.alto, CAMPOS_COMBEX.ancho].map((medida) =>
      fila(medida, bodega[medida] ?? "", valor(medida)),
    );
  }
  return [];
}

/* ---------- Aviso al cliente (CBX 7.8) ---------- */

export function asuntoAvisoCombex(codFile: string): string {
  return ["Carga recibida en COMBEX", codFile ? `File ${codFile}` : ""].filter(Boolean).join(" · ");
}

/** Texto del correo al cliente con el repeso, la boleta y el selectivo. */
export function textoAvisoCombex(datos: DatosDespacho, registros: RegistrosCombex): string {
  const repeso = registros["CBX 7.2"]?.valores ?? {};
  const valor = (texto: string) => texto.trim() || "—";
  return [
    "Estimado cliente:",
    "",
    "Le informamos que su carga fue recibida en la terminal de COMBEX con los siguientes datos:",
    "",
    `HAWB: ${valor(datos.hawb)}`,
    `Piezas: ${valor(piezasEnBodega(datos))}`,
    `Peso oficial (kg): ${valor(repeso[CAMPOS_COMBEX.pesoOficial] ?? "")}`,
    `Volumen (m³): ${valor(repeso[CAMPOS_COMBEX.volumen] ?? "")}`,
    `Boleta de peso: ${valor(registros["CBX 7.3"]?.valores[CAMPOS_COMBEX.boleta] ?? "")}`,
    `Selectivo: ${valor(registros["CBX 7.7"]?.valores[CAMPOS_COMBEX.selectivo] ?? "")}`,
    "",
    "Adjuntamos la boleta de peso y las fotografías de la carga.",
    "",
    "Saludos cordiales,",
  ].join("\n");
}
