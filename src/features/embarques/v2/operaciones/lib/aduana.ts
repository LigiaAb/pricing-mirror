/* ==========================================================================
 * GESTIÓN ADUANERA · OPS 4.1–4.4 Y CBX 4.5
 *
 * El back no tiene tabla de DEPREX, servicio de aduana ni DUCA, ni envío de
 * correo. Conexión (como la reserva y el preaviso):
 *   - Lo capturado se registra en el histórico de la coordinación
 *     (`insertar-historico-coordinacion`, `origen: "aduana"`); con su último
 *     registro la actividad queda «Hecha».
 *   - Los PDF (comprobante del DEPREX, factura, packing list y DUCA) se suben
 *     como documentos de la coordinación, con los mismos tipos que el módulo
 *     actual (`DOCUMENTOS_CARTA`): se ven también en Instrucciones.
 *   - OPS 4.4 muestra las guías reales (HAWB / MAWB) para compararlas con la DUCA.
 * ========================================================================== */

import type { CampoGestion } from "../../shared/lib/interacciones";

/** Marca de los registros de la gestión aduanera en el histórico de la coordinación. */
export const ORIGEN_ADUANA = "aduana";

export const ACTIVIDADES_ADUANA = ["OPS 4.1", "OPS 4.2", "OPS 4.3", "OPS 4.4", "CBX 4.5"] as const;

export type ActividadAduana = (typeof ACTIVIDADES_ADUANA)[number];

export function esActividadAduana(id: string): id is ActividadAduana {
  return ACTIVIDADES_ADUANA.some((actividad) => actividad === id);
}

/** Etiquetas con que se registran los campos. */
export const CAMPOS_ADUANA = {
  asociado: "Asociado a",
  referencia: "Referencia",
  monto: "Monto",
  moneda: "Moneda",
  saldo: "Saldo disponible",
  agencia: "Agencia de aduana",
  agenciaId: "Id de la agencia",
  noDuca: "No. DUCA",
  motivo: "Motivo",
  observaciones: "Observaciones",
} as const;

export const ASOCIADO_A = ["File", "HAWB", "MAWB"] as const;

const OBSERVACIONES: CampoGestion = { label: CAMPOS_ADUANA.observaciones, tipo: "area" };

export type DefinicionAduana = {
  /** Texto del botón para registrar. */
  accion: string;
  /** Título del resumen registrado. */
  registrado: string;
  /** Campos que se capturan (la agencia de OPS 4.2 va aparte, con búsqueda en el servidor). */
  campos: readonly CampoGestion[];
  /** Documentos de la coordinación (`key` de `DOCUMENTOS_CARTA`) que se suben aquí. */
  documentos: readonly string[];
  /** Aviso de lo que aún no hace el back. */
  pendiente?: string;
};

export const DEFINICIONES_ADUANA: Record<ActividadAduana, DefinicionAduana> = {
  "OPS 4.1": {
    accion: "Registrar Pago de DEPREX",
    registrado: "Pago de DEPREX registrado",
    campos: [
      {
        label: CAMPOS_ADUANA.asociado,
        tipo: "seleccion",
        requerido: true,
        opciones: ASOCIADO_A,
      },
      { label: CAMPOS_ADUANA.monto, tipo: "numero", requerido: true },
      // Lista del catálogo (`opciones` se llena con las monedas operativas).
      { label: CAMPOS_ADUANA.moneda, tipo: "seleccion", requerido: true },
      { label: CAMPOS_ADUANA.saldo, tipo: "numero" },
      OBSERVACIONES,
    ],
    documentos: ["deprex"],
    pendiente:
      "Se registra en el histórico del embarque; el comprobante se guarda como documento DEPREX.",
  },
  "OPS 4.2": {
    accion: "Registrar solicitud",
    registrado: "Servicio de aduana solicitado",
    campos: [],
    documentos: ["factura_electronica", "lista_empaque", "otros"],
    pendiente:
      "El back no tiene envío de correo: enviar la solicitud a la agencia desde el correo del usuario con los documentos adjuntos.",
  },
  "OPS 4.3": {
    accion: "Registrar aviso al cliente",
    registrado: "Pre-DUCA enviada al cliente",
    campos: [],
    documentos: [],
    pendiente: "Paso externo: solo se registra que el cliente recibió la pre-DUCA.",
  },
  "OPS 4.4": {
    accion: "Registrar DUCA",
    registrado: "DUCA registrada",
    campos: [{ label: CAMPOS_ADUANA.noDuca, requerido: true }, OBSERVACIONES],
    documentos: ["dua_simplificada", "dua_definitiva"],
  },
  "CBX 4.5": {
    accion: "Registrar solicitud de saldo",
    registrado: "Saldo para rectificación solicitado",
    campos: [
      { label: CAMPOS_ADUANA.monto, tipo: "numero", requerido: true },
      { label: CAMPOS_ADUANA.motivo, requerido: true },
    ],
    documentos: [],
  },
};

/** Campos de la actividad con las monedas del catálogo en el campo Moneda. */
export function camposConMonedas(
  campos: readonly CampoGestion[],
  monedas: readonly string[],
): CampoGestion[] {
  return campos.map((campo) =>
    campo.label === CAMPOS_ADUANA.moneda ? { ...campo, opciones: monedas } : campo,
  );
}

/** Guía o file a la que se asocia el DEPREX (OPS 4.1). */
export function referenciaDeprex(
  asociado: string,
  guias: { codFile: string; hawb: string; mawb: string },
): string {
  if (asociado === "File") return guias.codFile;
  if (asociado === "HAWB") return guias.hawb;
  if (asociado === "MAWB") return guias.mawb;
  return "";
}

/** Solo lo capturado de la actividad (al editar, lo calculado se toma de nuevo). */
export function capturadosAduana(
  actividad: ActividadAduana,
  valores: Record<string, string>,
): Record<string, string> {
  const etiquetas = [
    ...DEFINICIONES_ADUANA[actividad].campos.map((campo) => campo.label),
    ...(actividad === "OPS 4.2" ? [CAMPOS_ADUANA.agencia, CAMPOS_ADUANA.agenciaId] : []),
  ];
  return Object.fromEntries(
    Object.entries(valores).filter(([etiqueta, valor]) => etiquetas.includes(etiqueta) && valor),
  );
}
