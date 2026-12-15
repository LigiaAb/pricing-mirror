/* ==========================================================================
 * RESERVA AÉREA · OPS 2.1 (SOLICITUD) Y OPS 2.3 (VALIDACIÓN)
 *
 * El back no tiene tabla de reserva, endpoint de booking ni envío de correo.
 * Conexión parcial (#456):
 *   OPS 2.1 → la solicitud (formato General o de la aerolínea) se prellena con
 *             los datos reales del embarque y se registra en el histórico de la
 *             coordinación (`insertar-historico-coordinacion`, tipo `ACTUALIZACION`,
 *             `origen: "reserva"`), como la bitácora de Instrucciones.
 *   OPS 2.3 → vuelo y fecha de salida se guardan en el tramo 1
 *             (`actualizar-coordinacion-legs`); booking y condiciones, en el
 *             histórico (mismo origen).
 *   OPS 2.2 y 2.4 (correos) siguen en pausa hasta que exista el endpoint.
 * La actividad queda «Hecha» con su último registro en el histórico.
 * ========================================================================== */

import type { CampoGestion } from "../../shared/lib/interacciones";
import { FORMATOS_RESERVA, type FormatoReserva } from "./formatos-reserva";

/** Marca de los registros de la reserva en el histórico de la coordinación. */
export const ORIGEN_RESERVA = "reserva";

/** Tipo del histórico (`TIPO_TABLA` HISTORICO_COORDINACION), el mismo de la bitácora. */
const TIPO_HISTORICO = "ACTUALIZACION";

export type ActividadReserva = "OPS 2.1" | "OPS 2.3";

/** Formato «General» (Excel «Solicitud de reserva» del flujo aéreo general). */
export const CAMPOS_RESERVA_GENERAL: readonly CampoGestion[] = [
  { label: "AWB" },
  {
    label: "Directo o Consolidado",
    tipo: "seleccion",
    requerido: true,
    opciones: ["Directo", "Consolidado"],
  },
  {
    label: "Pago: Prepaid / Collect",
    tipo: "seleccion",
    requerido: true,
    opciones: ["Prepaid", "Collect"],
  },
  { key: "shipper.entidad_id", label: "Shipper", requerido: true },
  { key: "consignatario.entidad_id", label: "Consignatario", requerido: true },
  { key: "fechas.fecha_salida", label: "Fecha Salida", tipo: "fecha", requerido: true },
  { key: "rutas.puertoIdDestino", label: "Destino", requerido: true },
  { key: "cargas.cantidad", label: "Piezas", tipo: "numero", requerido: true },
  { key: "cargas.pesoTotal", label: "Peso Kg", tipo: "numero", requerido: true },
  { key: "cargas.descripcion", label: "Descripción", tipo: "area", requerido: true },
  { label: "Contacto Cropa" },
  { label: "Medidas en Pulgadas (Largo x Ancho x Alto)", tipo: "area" },
  { label: "UN (carga DG)" },
  { label: "Clase (carga DG)" },
  { label: "PI (carga DG)" },
  { label: "Tarifa Costo (solo IB)", tipo: "numero" },
];

/** Datos reales del embarque con que se prellena la solicitud. */
export type DatosReserva = {
  servicio: string;
  hawb: string;
  mawb: string;
  shipper: string;
  consignatario: string;
  aerolinea: string;
  origen: string;
  destino: string;
  /** ISO (como la guarda el tramo). */
  fechaSalida: string;
  piezas: number;
  peso: number;
  descripcion: string;
  partida: string;
  /** Una línea por carga: «bultos = largo x ancho x alto» (sin conversión de unidad). */
  medidas: string;
  /** Medidas de la carga si es una sola (si hay varias, vacías). */
  largo: string;
  ancho: string;
  alto: string;
};

const numeroTexto = (valor: number): string => (valor > 0 ? String(valor) : "");

/** Servicio del embarque como opción del formato (Directo / Consolidado). */
function servicioReserva(servicio: string): string {
  const nombre = servicio.trim().toUpperCase();
  if (nombre === "DIRECTO") return "Directo";
  if (nombre === "CONSOLIDADO") return "Consolidado";
  return "";
}

/** Valor del embarque por `key` del campo (mismo dato que en Información). */
const POR_KEY: Record<string, (datos: DatosReserva) => string> = {
  "shipper.entidad_id": (d) => d.shipper,
  "consignatario.entidad_id": (d) => d.consignatario,
  "fechas.fecha_salida": (d) => d.fechaSalida,
  "rutas.puertoIdDestino": (d) => d.destino,
  "rutas.puertoIdOrigen": (d) => d.origen,
  "rutas.codEntidadProv": (d) => d.aerolinea,
  "cargas.cantidad": (d) => numeroTexto(d.piezas),
  "cargas.pesoTotal": (d) => numeroTexto(d.peso),
  "cargas.descripcion": (d) => d.descripcion,
  "cargas.partidaArancelaria": (d) => d.partida,
  "cargas.largo": (d) => d.largo,
  "cargas.ancho": (d) => d.ancho,
  "cargas.alto": (d) => d.alto,
};

/** Valor del embarque por etiqueta (campos de los formatos sin `key`); el AWB es la MAWB (OPS 1.2). */
const POR_ETIQUETA: Record<string, (datos: DatosReserva) => string> = {
  AWB: (d) => d.mawb,
  "Número de AWB": (d) => d.mawb,
  "No. AWB": (d) => d.mawb,
  "No. MAWB": (d) => d.mawb,
  "No. HAWB": (d) => d.hawb,
  "Directo o Consolidado": (d) => servicioReserva(d.servicio),
  "Medidas en Pulgadas (Largo x Ancho x Alto)": (d) => d.medidas,
};

/** Valor inicial de un campo de la solicitud con los datos del embarque. */
export function valorInicial(campo: CampoGestion, datos: DatosReserva): string {
  const porKey = campo.key == null ? undefined : POR_KEY[campo.key];
  return (porKey ?? POR_ETIQUETA[campo.label])?.(datos) ?? "";
}

/**
 * En la solicitud, los catálogos se registran como texto: el documento lleva el
 * nombre (no el id) y ya viene prellenado del embarque.
 */
export function campoSolicitud(campo: CampoGestion): CampoGestion {
  return campo.tipo === "catalogo" ? { ...campo, tipo: "texto" } : campo;
}

/** Formato de la aerolínea del tramo (su `proveedor` en el nombre); sin formato, null. */
export function formatoDeAerolinea(aerolinea: string): FormatoReserva | null {
  const nombre = aerolinea.toUpperCase();
  if (nombre === "") return null;
  return FORMATOS_RESERVA.find((formato) => nombre.includes(formato.proveedor)) ?? null;
}

/** Campos requeridos sin valor (etiquetas). */
export function faltantes(
  campos: readonly CampoGestion[],
  valores: Record<string, string>,
): string[] {
  return campos
    .filter((campo) => campo.requerido && (valores[campo.label] ?? "").trim() === "")
    .map((campo) => campo.label);
}

/**
 * Un registro de una actividad conectada en el histórico de la coordinación
 * (reserva, preaviso…); el último de cada actividad manda.
 */
export type RegistroHistorico<A extends string = string> = {
  id: string;
  /** Hora de Guatemala, sin zona. */
  fecha: string;
  usuario: string;
  actividad: A;
  /** Formato del documento (OPS 2.1: «General» o el de la aerolínea; OPS 3.1: Consolidado / Directo). */
  formato: string;
  /** Etiqueta del campo → valor. */
  valores: Record<string, string>;
};

export type RegistroReserva = RegistroHistorico<ActividadReserva>;

/** Cuerpo de `insertar-historico-coordinacion` (el JSON va como texto) con la marca `origen`. */
export function registroHistorico(
  embarqueId: number,
  origen: string,
  registro: { actividad: string; formato?: string; valores: Record<string, string> },
): Record<string, unknown> {
  return {
    embarque_id: embarqueId,
    cod_tipo: TIPO_HISTORICO,
    json_previo: "{}",
    json_modificacion: JSON.stringify({ origen, ...registro }),
  };
}

/** Cuerpo del histórico para la reserva (`origen: "reserva"`). */
export function registroHistoricoReserva(
  embarqueId: number,
  registro: { actividad: ActividadReserva; formato?: string; valores: Record<string, string> },
): Record<string, unknown> {
  return registroHistorico(embarqueId, ORIGEN_RESERVA, registro);
}

const texto = (valor: unknown): string => (valor == null ? "" : String(valor));

/** JSON del histórico: llega como texto o ya como objeto. */
function json(valor: unknown): Record<string, unknown> | null {
  if (valor != null && typeof valor === "object") return valor as Record<string, unknown>;
  if (typeof valor !== "string" || valor === "") return null;
  try {
    const leido: unknown = JSON.parse(valor);
    return leido != null && typeof leido === "object" ? (leido as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Filas de `lista-historico-coordinacion` → registros con ese `origen` y de esas
 * actividades (más reciente primero).
 */
export function registrosDeOrigen<A extends string>(
  filas: readonly unknown[],
  origen: string,
  actividades: readonly A[],
): RegistroHistorico<A>[] {
  const esActividad = (valor: unknown): valor is A =>
    actividades.some((actividad) => actividad === valor);
  return filas
    .flatMap((fila): RegistroHistorico<A>[] => {
      if (fila == null || typeof fila !== "object") return [];
      const datos = fila as Record<string, unknown>;
      const registro = json(datos.JSON_MODIFICACIONES ?? datos.json_modificaciones);
      if (registro?.origen !== origen) return [];
      const actividad = registro.actividad;
      if (!esActividad(actividad)) return [];
      const crudos = json(registro.valores) ?? {};
      return [
        {
          id: texto(datos.HISTORICO_EMB_ID ?? datos.historico_emb_id),
          fecha: texto(datos.FECHA_EVENTO ?? datos.fecha_evento).replace(
            /(Z|[+-]\d{2}:\d{2})$/,
            "",
          ),
          usuario: texto(datos.USUARIO_EVENTO ?? datos.usuario_evento),
          actividad,
          formato: texto(registro.formato),
          valores: Object.fromEntries(
            Object.entries(crudos).map(([clave, valor]) => [clave, texto(valor)]),
          ),
        },
      ];
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || Number(b.id) - Number(a.id));
}

/** Filas de `lista-historico-coordinacion` → registros de la reserva (más reciente primero). */
export function registrosReserva(filas: readonly unknown[]): RegistroReserva[] {
  return registrosDeOrigen(filas, ORIGEN_RESERVA, ["OPS 2.1", "OPS 2.3"] as const);
}

/** Último registro de una actividad (null si no hay). */
export function ultimoRegistro<A extends string>(
  registros: readonly RegistroHistorico<A>[],
  actividad: A,
): RegistroHistorico<A> | null {
  return registros.find((registro) => registro.actividad === actividad) ?? null;
}

/** Campos de OPS 2.3 (validación): etiquetas con que se registran. */
export const CAMPOS_VALIDACION = {
  vuelo: "Nro. Vuelo",
  fecha: "Fecha de vuelo",
  booking: "No. de booking",
  condiciones: "Condiciones",
} as const;
