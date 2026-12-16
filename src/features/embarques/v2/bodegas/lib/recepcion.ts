/* ==========================================================================
 * RECEPCIÓN EN BODEGA · OPS 5.1 A BODEGA 5.18
 *
 * El back no tiene orden de trabajo, recepción, repeso, OC ni envío de correo.
 * Conexión (como la reserva, el preaviso y la gestión aduanera):
 *   - Lo capturado se registra en el histórico de la coordinación
 *     (`insertar-historico-coordinacion`, `origen: "recepcion-bodega"`); con su
 *     último registro la actividad queda «Hecha».
 *   - Los campos son los de la gestión de cada actividad (los propios y los
 *     base de su tipo): no se agregan campos.
 *   - OPS 5.1 guarda además la Fecha de Recolección como fecha de movimiento del
 *     embarque (tipo 266, la misma que Información y el módulo actual).
 *   - Los proveedores (transporte y OC) se buscan en las entidades; la moneda,
 *     del catálogo.
 *   - El repeso (5.6 y 5.14) y la recepción (5.5) se comparan con la carga
 *     declarada (o con el repeso anterior al empaque).
 *   - OPS 5.3 y Sistema 5.9 son avisos: el texto sale de lo registrado; sin
 *     endpoint de correo, OPS 5.3 lo copia o lo abre en el correo del usuario.
 *
 *   - Bodega 5.15 registra la solicitud de material; la salida en SAP queda fuera.
 *
 * Sin conectar: los archivos (fotografías, NRM y boletas de peso no tienen tipo
 * de documento en el back) y Bodega 5.7 y 5.8 (solo archivos).
 *   - Bodega 5.8 solo sube archivos (NRM y boletas de peso, tipo «OTRAS», ver
 *     `archivos-actividad.ts`): queda «Hecha» con todos los requeridos, sin
 *     registro en el histórico. Bodega 5.10 los exige para cerrar la recepción.
 *
 * Sin conectar: Bodega 5.7 (las fotografías se suben, pero no se exigen) y
 * Bodega 5.15 (en pausa, espera SAP).
 * ========================================================================== */

import {
  type ArchivoCoordinacion,
  archivosDeCampo,
  camposArchivo,
} from "../../shared/lib/archivos-actividad";
import { camposDe, type GestionActividad } from "../../shared/lib/gestion-actividades";
import type { CampoGestion } from "../../shared/lib/interacciones";
import { GESTION_BODEGAS } from "./gestion-actividades";

/** Marca de los registros de la recepción en el histórico de la coordinación. */
export const ORIGEN_RECEPCION = "recepcion-bodega";

/** Actividades de la tab conectadas (sin 5.7 y 5.8, solo archivos). */
/** Actividades de la tab con registro (sin 5.7 y 5.8, solo archivos, ni 5.15, en pausa). */
export const ACTIVIDADES_RECEPCION = [
  "OPS 5.1",
  "Bodega 5.2",
  "OPS 5.3",
  "Bodega 5.4",
  "Bodega 5.5",
  "Bodega 5.6",
  "Sistema 5.9",
  "Bodega 5.10",
  "Bodega 5.11",
  "OPS 5.12",
  "Bodega 5.13",
  "Bodega 5.14",
  "Bodega 5.15",
  "Bodega 5.16",
  "Bodega 5.17",
  "Bodega 5.18",
] as const;

export type ActividadRecepcion = (typeof ACTIVIDADES_RECEPCION)[number];

export function esActividadRecepcion(id: string): id is ActividadRecepcion {
  return ACTIVIDADES_RECEPCION.some((actividad) => actividad === id);
}

/** Avisos: no se captura nada (OPS 5.3 se registra; Sistema 5.9 es automático). */
export const AVISO_CLIENTE = "OPS 5.3";
export const AVISO_SISTEMA = "Sistema 5.9";

/** Etiquetas de los campos que se usan fuera de su actividad. */
export const CAMPOS_RECEPCION = {
  fechaRecoleccion: "Fecha de Recolección",
  direccion: "Dirección de Recolección",
  entrega: "Entrega de la carga",
  piloto: "Piloto",
  nuevoPiloto: "Nuevo piloto",
  licencia: "Licencia",
  unidad: "Unidad / placa",
  nuevaUnidad: "Nueva unidad / placa",
  piezas: "Piezas recibidas",
  peso: "Peso (kg)",
  largo: "Largo",
  alto: "Alto",
  ancho: "Ancho",
  moneda: "Moneda",
} as const;

/** Campos de proveedor (catálogo): se buscan en las entidades y se guarda también su id. */
const PROVEEDORES = ["Proveedor", "Proveedor de transporte"];

export const idDeProveedor = (etiqueta: string): string => `Id de ${etiqueta.toLowerCase()}`;

/** Avisos de lo que aún no hace el back, por actividad. */
export const PENDIENTES_RECEPCION: Partial<Record<ActividadRecepcion, string>> = {
  "OPS 5.1":
    "Se registra en el histórico del embarque; la Fecha de Recolección se guarda también en las fechas del embarque. El back no tiene envío de correo: avisar a Bodega (y a COMBEX si va directo) desde el correo del usuario.",
  [AVISO_CLIENTE]:
    "Enviar el correo al cliente con «Enviar correo» (mientras no se habiliten las notificaciones solo se prepara: enviarlo desde el correo del usuario) y registrar el envío.",
  "Bodega 5.4":
    "El back no tiene envío de correo: el aviso al cliente se envía con OPS 5.3 (toma el cambio).",
  "Bodega 5.10": "Las fotografías (5.7) aún no se exigen para cerrar la recepción.",
  "Bodega 5.11": "El back no tiene órdenes de compra: se registra en el histórico del embarque.",
  "Bodega 5.15":
    "Se registra en el histórico del embarque; la salida del material en SAP aún no está conectada.",
  "Bodega 5.16": "El back no tiene órdenes de compra: se registra en el histórico del embarque.",
  "Bodega 5.18":
    "Las fotografías del daño aún no se suben: no tienen tipo de documento en el back.",
};

/** Bodega 5.8: solo archivos (NRM y boletas de peso). */
export const DOCUMENTOS_RECEPCION = "Bodega 5.8";

/** Campos `archivo` requeridos de la actividad que aún no tienen archivos (etiquetas). */
export function documentosFaltantes(
  gestion: GestionActividad | undefined,
  actividad: string,
  archivos: readonly ArchivoCoordinacion[],
): string[] {
  if (gestion == null) return [];
  return camposArchivo(camposDe(gestion))
    .filter(
      (campo) =>
        campo.requerido === true && archivosDeCampo(archivos, actividad, campo.label).length === 0,
    )
    .map((campo) => campo.label);
}

/** Bodega 5.10: documentos de Bodega 5.8 que faltan para cerrar la recepción. */
export function documentosCierre(archivos: readonly ArchivoCoordinacion[]): string[] {
  const faltan = documentosFaltantes(
    GESTION_BODEGAS[DOCUMENTOS_RECEPCION],
    DOCUMENTOS_RECEPCION,
    archivos,
  );
  return faltan.length === 0 ? [] : [`${faltan.join(" y ")} (${DOCUMENTOS_RECEPCION})`];
}

export type CamposRecepcion = {
  /** Se capturan como texto (los de catálogo, como selección o texto). */
  campos: CampoGestion[];
  /** Proveedor que se busca en las entidades (OC y transporte). */
  proveedor: CampoGestion | null;
};

/**
 * Campos de la gestión de la actividad que se registran: sin archivos (no tienen
 * tipo de documento) y con la moneda del catálogo.
 */
export function camposRecepcion(
  gestion: GestionActividad,
  monedas: readonly string[],
): CamposRecepcion {
  const todos = camposDe(gestion).filter((campo) => campo.tipo !== "archivo");
  const proveedor = todos.find((campo) => PROVEEDORES.includes(campo.label)) ?? null;
  const campos = todos
    .filter((campo) => campo !== proveedor)
    .map((campo): CampoGestion => {
      if (campo.label === CAMPOS_RECEPCION.moneda) {
        return { ...campo, tipo: "seleccion", opciones: monedas };
      }
      return campo.tipo === "catalogo" ? { ...campo, tipo: "texto" } : campo;
    });
  return { campos, proveedor };
}

/** Solo lo capturado de la actividad (al editar). */
export function capturados(
  { campos, proveedor }: CamposRecepcion,
  valores: Record<string, string>,
): Record<string, string> {
  const etiquetas = [
    ...campos.map((campo) => campo.label),
    ...(proveedor == null ? [] : [proveedor.label, idDeProveedor(proveedor.label)]),
  ];
  return Object.fromEntries(
    Object.entries(valores).filter(([etiqueta, valor]) => etiquetas.includes(etiqueta) && valor),
  );
}

/* ---------- Comparación con la carga declarada ---------- */

/** Carga declarada del embarque (cargas de la coordinación). */
export type CargaDeclarada = {
  piezas: number;
  peso: number;
  /** Medidas si es una sola carga (si hay varias, vacías). */
  largo: string;
  ancho: string;
  alto: string;
};

export type FilaComparacion = {
  dato: string;
  referencia: string;
  actual: string;
  diferencia: string;
};

const numeroDe = (valor: string): number | null => {
  if (valor.trim() === "") return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
};

function diferencia(referencia: string, actual: string): string {
  const a = numeroDe(actual);
  const r = numeroDe(referencia);
  if (a == null || r == null) return "—";
  const d = Math.round((a - r) * 100) / 100;
  if (d === 0) return "Sin diferencia";
  return d > 0 ? `+${d}` : String(d);
}

export const fila = (dato: string, referencia: string, actual: string): FilaComparacion => ({
  dato,
  referencia: referencia || "—",
  actual: actual || "—",
  diferencia: diferencia(referencia, actual),
});

const numeroTexto = (valor: number): string => (valor > 0 ? String(valor) : "");

/**
 * Comparación de la actividad: piezas recibidas (5.5) y repeso (5.6) contra la
 * carga declarada; 5.14 contra el repeso anterior al empaque (5.6).
 */
export function comparacion(
  actividad: ActividadRecepcion,
  valores: Record<string, string>,
  declarada: CargaDeclarada,
  repesoInicial: Record<string, string> | null,
): FilaComparacion[] {
  const valor = (etiqueta: string) => valores[etiqueta] ?? "";
  if (actividad === "Bodega 5.5") {
    return [fila("Piezas", numeroTexto(declarada.piezas), valor(CAMPOS_RECEPCION.piezas))];
  }
  const medidas = [CAMPOS_RECEPCION.largo, CAMPOS_RECEPCION.alto, CAMPOS_RECEPCION.ancho];
  if (actividad === "Bodega 5.6") {
    const porMedida: Record<string, string> = {
      [CAMPOS_RECEPCION.largo]: declarada.largo,
      [CAMPOS_RECEPCION.alto]: declarada.alto,
      [CAMPOS_RECEPCION.ancho]: declarada.ancho,
    };
    return [
      fila(CAMPOS_RECEPCION.peso, numeroTexto(declarada.peso), valor(CAMPOS_RECEPCION.peso)),
      ...medidas.map((m) => fila(m, porMedida[m] ?? "", valor(m))),
    ];
  }
  if (actividad === "Bodega 5.14") {
    return [CAMPOS_RECEPCION.peso, ...medidas].map((dato) =>
      fila(dato, repesoInicial?.[dato] ?? "", valor(dato)),
    );
  }
  return [];
}

/** Referencia de la comparación (encabezado de la columna). */
export function referenciaComparacion(actividad: ActividadRecepcion): string {
  return actividad === "Bodega 5.14" ? "Antes del empaque (5.6)" : "Declarado";
}

/* ---------- Avisos (OPS 5.3 y Sistema 5.9) ---------- */

/** Registros de la tab que usan los avisos (el último de cada actividad). */
export type RegistrosRecepcion = Partial<
  Record<ActividadRecepcion, { fecha: string; valores: Record<string, string> }>
>;

/** Piloto, licencia y unidad vigentes: los del cambio (5.4) si es posterior a la programación (5.2). */
export function transporteVigente(registros: RegistrosRecepcion): {
  piloto: string;
  licencia: string;
  unidad: string;
  cambio: boolean;
} {
  const programado = registros["Bodega 5.2"];
  const cambio = registros["Bodega 5.4"];
  if (cambio != null && (programado == null || cambio.fecha >= programado.fecha)) {
    return {
      piloto: cambio.valores[CAMPOS_RECEPCION.nuevoPiloto] ?? "",
      licencia: cambio.valores[CAMPOS_RECEPCION.licencia] ?? "",
      unidad: cambio.valores[CAMPOS_RECEPCION.nuevaUnidad] ?? "",
      cambio: true,
    };
  }
  return {
    piloto: programado?.valores[CAMPOS_RECEPCION.piloto] ?? "",
    licencia: programado?.valores[CAMPOS_RECEPCION.licencia] ?? "",
    unidad: programado?.valores[CAMPOS_RECEPCION.unidad] ?? "",
    cambio: false,
  };
}

/** Asunto del correo de confirmación de recolección (OPS 5.3). */
export function asuntoConfirmacion(codFile: string, cambio: boolean): string {
  const titulo = cambio ? "Cambio en la recolección" : "Confirmación de recolección";
  return [titulo, codFile ? `File ${codFile}` : ""].filter(Boolean).join(" · ");
}

/** Texto del correo al cliente (OPS 5.3) con la orden de trabajo y el transporte vigente. */
export function textoConfirmacion(registros: RegistrosRecepcion, fechaRecoleccion: string): string {
  const orden = registros["OPS 5.1"]?.valores ?? {};
  const transporte = transporteVigente(registros);
  const valor = (texto: string) => texto.trim() || "—";
  return [
    "Estimado cliente:",
    "",
    transporte.cambio
      ? "Le informamos un cambio en los datos de la recolección de su carga:"
      : "Le confirmamos la recolección de su carga con los siguientes datos:",
    "",
    `Fecha de recolección: ${valor(fechaRecoleccion)}`,
    `Dirección: ${valor(orden[CAMPOS_RECEPCION.direccion] ?? "")}`,
    `Piloto: ${valor(transporte.piloto)}`,
    `Licencia: ${valor(transporte.licencia)}`,
    `Placa: ${valor(transporte.unidad)}`,
    "",
    "Saludos cordiales,",
  ].join("\n");
}

/** Mensajes automáticos al operador (Sistema 5.9): ingreso a bodega (5.5) y empaque (5.13). */
export function avisosSistema(registros: RegistrosRecepcion): { titulo: string; fecha: string }[] {
  const avisos: { titulo: string; fecha: string }[] = [];
  const recepcion = registros["Bodega 5.5"];
  if (recepcion != null)
    avisos.push({ titulo: "Carga ingresada a bodega", fecha: recepcion.fecha });
  const empaque = registros["Bodega 5.13"];
  if (empaque != null) avisos.push({ titulo: "Empaque terminado", fecha: empaque.fecha });
  return avisos;
}
