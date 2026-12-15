/* ==========================================================================
 * GUÍA FINAL Y DOCUMENTACIÓN · OPS 9.1 A CBX 9.10
 *
 * El back no tiene emisión de guía final, descartes, CCA, manifiesto, ND ni NC,
 * ni envío de correo. Conexión (como la recepción en COMBEX):
 *   - Lo capturado se registra en el histórico de la coordinación
 *     (`insertar-historico-coordinacion`, `origen: "guia-final"`); con su
 *     último registro la actividad queda «Hecha».
 *   - Los campos son los de la gestión de cada actividad (sin archivos); lo
 *     calculado (guías, peso oficial, cargos de OPS 8.1) se registra con lo
 *     capturado.
 *   - OPS 9.1 se prellena con el peso oficial (CBX 7.2) y las piezas, y se
 *     compara con el draft (carga declarada de la coordinación).
 *   - OPS 9.2 y CBX 9.7 abren el PDF de la guía final (MAWB y HAWB) con el
 *     generador del módulo actual, sin la marca «DRAFT».
 *   - OPS 9.3 arma el correo al cliente con lo registrado (copiar o abrir en el
 *     correo del usuario) y registra el envío.
 *   - OPS 9.4 sube la Factura Cobertura Seguro y CBX 9.6 la Hoja de Seguridad
 *     MSDS como documentos de la coordinación (los mismos de Instrucciones).
 *   - CBX 9.9 y 9.10 muestran los cargos y el profit confirmados en OPS 8.1.
 *
 * Sin conectar: descartes (lógica por definir), solicitud del CCA a la
 * aerolínea e impresión de manifiesto, ND y NC (sin endpoint en el back).
 * ========================================================================== */

import { type DatosDespacho, piezasEnBodega } from "../../bodegas/lib/despacho";
import { type FilaComparacion, fila } from "../../bodegas/lib/recepcion";
import { CAMPOS_COMBEX } from "../../combex/lib/recepcion-combex";
import { CAMPOS_TARIFAS } from "./tarifas-cargos";

/** Marca de los registros de la guía final en el histórico de la coordinación. */
export const ORIGEN_GUIA_FINAL = "guia-final";

export const ACTIVIDADES_GUIA_FINAL = [
  "OPS 9.1",
  "OPS 9.2",
  "OPS 9.3",
  "OPS 9.4",
  "OPS 9.5",
  "CBX 9.6",
  "CBX 9.7",
  "CBX 9.8",
  "CBX 9.9",
  "CBX 9.10",
] as const;

export type ActividadGuiaFinal = (typeof ACTIVIDADES_GUIA_FINAL)[number];

export function esActividadGuiaFinal(id: string): id is ActividadGuiaFinal {
  return ACTIVIDADES_GUIA_FINAL.some((actividad) => actividad === id);
}

/** Aviso al cliente (correo armado con lo registrado). */
export const AVISO_CLIENTE_GUIA = "OPS 9.3";

/** Actividades que abren el PDF de la guía final. */
export const CON_PDF_GUIA: readonly ActividadGuiaFinal[] = ["OPS 9.2", "CBX 9.7"];

/** Etiquetas de los campos que se usan fuera de su actividad (o se calculan). */
export const CAMPOS_GUIA_FINAL = {
  pesoOficial: "Peso oficial (kg)",
  pesoCobrable: "Peso cobrable (kg)",
  cantidad: "Cantidad (bultos)",
  guiaFinal: "No. de guía final",
  asunto: "Asunto",
  destinatario: "Destinatario",
  valorAsegurado: "Valor asegurado",
} as const;

/** Documentos de la coordinación que sube la actividad (`key` de `DOCUMENTOS_CARTA`). */
export const DOCUMENTOS_GUIA_FINAL: Partial<Record<ActividadGuiaFinal, readonly string[]>> = {
  "OPS 9.4": ["factura_cobertura_seguro"],
  "CBX 9.6": ["documento_peligrosidad"],
};

/** Nombre de los documentos que se exigen. */
const NOMBRE_DOCUMENTO: Record<string, string> = {
  factura_cobertura_seguro: "Factura Cobertura Seguro",
  documento_peligrosidad: "Hoja de Seguridad MSDS",
};

/** Actividades de la tab que deben estar registradas antes. */
const REQUIERE: Partial<Record<ActividadGuiaFinal, readonly ActividadGuiaFinal[]>> = {
  "OPS 9.2": ["OPS 9.1"],
  "OPS 9.3": ["OPS 9.2"],
  "CBX 9.7": ["OPS 9.2"],
  "CBX 9.8": ["OPS 9.2"],
};

/** Requieren los cargos confirmados (OPS 8.1). */
const REQUIERE_TARIFAS: readonly ActividadGuiaFinal[] = ["OPS 9.1", "CBX 9.9", "CBX 9.10"];

const NOMBRES: Record<ActividadGuiaFinal, string> = {
  "OPS 9.1": "datos finales (OPS 9.1)",
  "OPS 9.2": "guía final emitida (OPS 9.2)",
  "OPS 9.3": "aviso al cliente (OPS 9.3)",
  "OPS 9.4": "seguro (OPS 9.4)",
  "OPS 9.5": "CCA (OPS 9.5)",
  "CBX 9.6": "hojas de seguridad (CBX 9.6)",
  "CBX 9.7": "guías impresas (CBX 9.7)",
  "CBX 9.8": "manifiestos (CBX 9.8)",
  "CBX 9.9": "ND de destino (CBX 9.9)",
  "CBX 9.10": "NC de profit (CBX 9.10)",
};

/** Avisos de lo que aún no hace el back, por actividad. */
export const PENDIENTES_GUIA_FINAL: Partial<Record<ActividadGuiaFinal, string>> = {
  "OPS 9.1":
    "Los cargos de la línea aérea se recalculan en la coordinación del módulo actual («Recalcular»); aquí se registran los datos finales en el histórico del embarque.",
  "OPS 9.2":
    "El PDF es el de la guía aérea del módulo actual (MAWB y HAWB). El back no registra la emisión ni tiene el proceso de descartes (lógica por definir): se registra en el histórico del embarque.",
  [AVISO_CLIENTE_GUIA]:
    "Enviar el correo al cliente con la guía final y las facturas (mientras no se habiliten las notificaciones solo se prepara: enviarlo desde el correo del usuario) y registrar el envío.",
  "OPS 9.4":
    "El seguro se emite en la plataforma del proveedor; aquí se sube la Factura Cobertura Seguro (documento del embarque) y se registra.",
  "OPS 9.5":
    "El back no envía el CCA a la aerolínea: se registra el dato original y el corregido en el histórico del embarque.",
  "CBX 9.7": "Las guías se imprimen desde el PDF de la guía final; se registra en el histórico.",
  "CBX 9.8": "El back no imprime manifiestos: se registra en el histórico del embarque.",
  "CBX 9.9":
    "El back no genera la nota de débito: se registra en el histórico del embarque con el monto.",
  "CBX 9.10":
    "El back no genera la nota de crédito: se registra en el histórico del embarque con el monto.",
};

/** Registros de la tab (el último de cada actividad). */
export type RegistrosGuiaFinal = Partial<
  Record<ActividadGuiaFinal, { fecha: string; valores: Record<string, string> }>
>;

/** Lo que usa la tab, de otras tabs y de la coordinación. */
export type DatosGuiaFinal = {
  despacho: DatosDespacho;
  /** Repeso oficial en COMBEX (CBX 7.2), si está registrado. */
  repeso: Record<string, string> | null;
  /** Tarifas y cargos confirmados (OPS 8.1), si están registrados. */
  tarifas: Record<string, string> | null;
  /** Agente en destino del preaviso (OPS 3.1). */
  agenteDestino: string;
  /** Documentos de la coordinación subidos (`key`). */
  documentos: readonly string[];
};

const numeroTexto = (valor: number): string => (valor > 0 ? String(valor) : "");

/** Valores con que se prellena un registro nuevo. */
export function inicialesGuiaFinal(
  actividad: ActividadGuiaFinal,
  datos: DatosGuiaFinal,
  codFile: string,
): Record<string, string> {
  const { despacho } = datos;
  const sinVacios = (valores: Record<string, string>) =>
    Object.fromEntries(Object.entries(valores).filter(([, valor]) => valor !== ""));
  if (actividad === "OPS 9.1") {
    return sinVacios({
      [CAMPOS_GUIA_FINAL.pesoOficial]: datos.repeso?.[CAMPOS_COMBEX.pesoOficial] ?? "",
      [CAMPOS_GUIA_FINAL.cantidad]: piezasEnBodega(despacho),
    });
  }
  if (actividad === "OPS 9.2") {
    return sinVacios({ [CAMPOS_GUIA_FINAL.guiaFinal]: despacho.mawb || despacho.hawb });
  }
  if (actividad === AVISO_CLIENTE_GUIA) {
    return { [CAMPOS_GUIA_FINAL.asunto]: asuntoAvisoGuia(codFile) };
  }
  if (actividad === "CBX 9.9") {
    return sinVacios({ [CAMPOS_GUIA_FINAL.destinatario]: datos.agenteDestino });
  }
  return {};
}

/** Datos calculados que se muestran y se registran con lo capturado. */
export function calculadosGuiaFinal(
  actividad: ActividadGuiaFinal,
  datos: DatosGuiaFinal,
  registros: RegistrosGuiaFinal,
): Record<string, string> {
  const guias = { HAWB: datos.despacho.hawb, MAWB: datos.despacho.mawb };
  const finales = registros["OPS 9.1"]?.valores ?? {};
  const tarifas = datos.tarifas ?? {};
  if (actividad === "OPS 9.1") return guias;
  if (actividad === "OPS 9.2" || actividad === "CBX 9.8") {
    return {
      ...guias,
      [CAMPOS_GUIA_FINAL.cantidad]: finales[CAMPOS_GUIA_FINAL.cantidad] ?? "",
      [CAMPOS_GUIA_FINAL.pesoOficial]: finales[CAMPOS_GUIA_FINAL.pesoOficial] ?? "",
    };
  }
  if (actividad === "CBX 9.7") {
    return {
      ...guias,
      [CAMPOS_GUIA_FINAL.guiaFinal]:
        registros["OPS 9.2"]?.valores[CAMPOS_GUIA_FINAL.guiaFinal] ?? "",
    };
  }
  if (actividad === "CBX 9.9") {
    return { [CAMPOS_TARIFAS.totalVenta]: tarifas[CAMPOS_TARIFAS.totalVenta] ?? "" };
  }
  if (actividad === "CBX 9.10") {
    return {
      [CAMPOS_TARIFAS.profit]: tarifas[CAMPOS_TARIFAS.profit] ?? "",
      [CAMPOS_TARIFAS.profitCotizado]: tarifas[CAMPOS_TARIFAS.profitCotizado] ?? "",
    };
  }
  return {};
}

/** Requisitos de la actividad que aún no están registrados. */
export function requisitosGuiaFinal(
  actividad: ActividadGuiaFinal,
  datos: DatosGuiaFinal,
  registros: RegistrosGuiaFinal,
): string[] {
  const faltan = (REQUIERE[actividad] ?? [])
    .filter((requerida) => registros[requerida] == null)
    .map((requerida) => NOMBRES[requerida]);
  if (actividad === "OPS 9.1" && datos.repeso == null) faltan.unshift("repeso oficial (CBX 7.2)");
  if (REQUIERE_TARIFAS.includes(actividad) && datos.tarifas == null) {
    faltan.push("tarifas y cargos confirmados (OPS 8.1)");
  }
  if (actividad === "OPS 9.2" && !datos.despacho.hawb && !datos.despacho.mawb) {
    faltan.push("guías asignadas (OPS 1.1 y 1.2)");
  }
  for (const key of DOCUMENTOS_GUIA_FINAL[actividad] ?? []) {
    if (!datos.documentos.includes(key)) faltan.push(NOMBRE_DOCUMENTO[key] ?? key);
  }
  return faltan;
}

/** OPS 9.1: peso oficial y bultos contra el draft (carga declarada de la coordinación). */
export function comparacionGuiaFinal(
  actividad: ActividadGuiaFinal,
  valores: Record<string, string>,
  datos: DatosGuiaFinal,
): FilaComparacion[] {
  if (actividad !== "OPS 9.1") return [];
  const valor = (etiqueta: string) => valores[etiqueta] ?? "";
  return [
    fila(
      "Peso (kg)",
      numeroTexto(datos.despacho.pesoDeclarado),
      valor(CAMPOS_GUIA_FINAL.pesoOficial),
    ),
    fila("Bultos", numeroTexto(datos.despacho.piezasDeclaradas), valor(CAMPOS_GUIA_FINAL.cantidad)),
  ];
}

/* ---------- Aviso al cliente (OPS 9.3) ---------- */

export function asuntoAvisoGuia(codFile: string): string {
  return ["Guía final y cargos", codFile ? `File ${codFile}` : ""].filter(Boolean).join(" · ");
}

/** Texto del correo al cliente con la guía final, el peso y los cargos finales. */
export function textoAvisoGuia(datos: DatosGuiaFinal, registros: RegistrosGuiaFinal): string {
  const finales = registros["OPS 9.1"]?.valores ?? {};
  const tarifas = datos.tarifas ?? {};
  const valor = (texto: string) => texto.trim() || "—";
  return [
    "Estimado cliente:",
    "",
    "Le compartimos la guía final de su embarque con los datos definitivos:",
    "",
    `Guía final: ${valor(registros["OPS 9.2"]?.valores[CAMPOS_GUIA_FINAL.guiaFinal] ?? "")}`,
    `HAWB: ${valor(datos.despacho.hawb)}`,
    `MAWB: ${valor(datos.despacho.mawb)}`,
    `Bultos: ${valor(finales[CAMPOS_GUIA_FINAL.cantidad] ?? "")}`,
    `Peso oficial (kg): ${valor(finales[CAMPOS_GUIA_FINAL.pesoOficial] ?? "")}`,
    `Peso cobrable (kg): ${valor(finales[CAMPOS_GUIA_FINAL.pesoCobrable] ?? "")}`,
    `Cargos finales: ${valor(tarifas[CAMPOS_TARIFAS.totalVenta] ?? "")}`,
    "",
    "Adjuntamos la guía final y las facturas.",
    "",
    "Saludos cordiales,",
  ].join("\n");
}

/** Datos para el proveedor de seguros (OPS 9.4), por etiqueta de `DATOS_SEGURO`. */
export function datosSeguro(
  embarque: {
    cliente: string;
    shipper: string;
    consignatario: string;
    origen: string;
    destino: string;
    fechaSalida: string;
    descripcion: string;
  },
  datos: DatosGuiaFinal,
  registros: RegistrosGuiaFinal,
  valorAsegurado: string,
): Record<string, string> {
  const finales = registros["OPS 9.1"]?.valores ?? {};
  return {
    Cliente: embarque.cliente,
    Shipper: embarque.shipper,
    Consignatario: embarque.consignatario,
    "No. HAWB": datos.despacho.hawb,
    "No. MAWB": datos.despacho.mawb,
    "Aeropuerto Origen": embarque.origen,
    "Aeropuerto Destino": embarque.destino,
    "Fecha de vuelo": embarque.fechaSalida.slice(0, 10),
    "Descripción de la mercancía": embarque.descripcion,
    "Cantidad (bultos)":
      finales[CAMPOS_GUIA_FINAL.cantidad] ?? numeroTexto(datos.despacho.piezasDeclaradas),
    "Peso total (kg)":
      finales[CAMPOS_GUIA_FINAL.pesoOficial] ?? numeroTexto(datos.despacho.pesoDeclarado),
    "Valor asegurable": valorAsegurado,
  };
}
