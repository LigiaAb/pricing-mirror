/* ==========================================================================
 * REGISTRO DE OPERACIONES
 *
 * Una definición por clave (`shared/lib/operacion.ts`): transporte del embarque
 * + exportación o importación según su centro de costo (#551). Agregar una
 * operación = su archivo en `operaciones/` + 1 entrada en `OPERACIONES` (y, si
 * es un transporte nuevo, en `TRANSPORTE_OPERACION`).
 * ========================================================================== */

import { COD_CC_EMBARQUES } from "@/features/embarques/lib/constantes";
import type {
  ClaveOperacion,
  DefinicionOperacion,
  SentidoOperacion,
  TransporteOperacion,
} from "../../shared/lib/operacion";
import type { EmbarqueMaqueta } from "../../shared/lib/tipos";
import { AEREO_EXPO } from "./operaciones/aereo-expo";

export const OPERACIONES: Readonly<Partial<Record<ClaveOperacion, DefinicionOperacion>>> = {
  "aereo-expo": AEREO_EXPO,
};

/** Transporte de la operación por tipo de transporte del embarque (sin tildes, en mayúsculas). */
const TRANSPORTE_OPERACION: Readonly<Record<string, TransporteOperacion>> = {
  AEREO: "aereo",
};

/**
 * Centro de costo de Exportaciones (16, `COD_CC_EMBARQUES`); cualquier otro es
 * importación, como `cod_cc == 16 ? destino : origen` del back (gastos y tarifas).
 */
const COD_CC_EXPORTACION = COD_CC_EMBARQUES;

const NOMBRE_SENTIDO: Readonly<Record<SentidoOperacion, string>> = {
  expo: "Exportación",
  impo: "Importación",
};

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toUpperCase();
}

/** Exportación o importación según el centro de costo de la coordinación (null = sin dato). */
export function sentidoDeEmbarque(embarque: EmbarqueMaqueta): SentidoOperacion | null {
  if (embarque.codCc == null) return null;
  return embarque.codCc === COD_CC_EXPORTACION ? "expo" : "impo";
}

/** Clave de la operación del embarque: transporte + expo/impo (null = no se puede armar). */
export function claveDeEmbarque(embarque: EmbarqueMaqueta): ClaveOperacion | null {
  const transporte = TRANSPORTE_OPERACION[normalizar(embarque.tipoTransporte)];
  const sentido = sentidoDeEmbarque(embarque);
  return transporte && sentido ? `${transporte}-${sentido}` : null;
}

/** Texto de la operación para avisos, ej. "AEREO · Importación". */
export function nombreOperacionDeEmbarque(embarque: EmbarqueMaqueta): string {
  const sentido = sentidoDeEmbarque(embarque);
  return [embarque.tipoTransporte, sentido ? NOMBRE_SENTIDO[sentido] : ""]
    .filter(Boolean)
    .join(" · ");
}

/** Operación del embarque (null = su operación aún no está definida). */
export function operacionDeEmbarque(embarque: EmbarqueMaqueta): DefinicionOperacion | null {
  const clave = claveDeEmbarque(embarque);
  return (clave && OPERACIONES[clave]) ?? null;
}
