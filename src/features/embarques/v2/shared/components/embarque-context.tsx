"use client";

import { createContext, use } from "react";
import type { EmbarqueMaqueta } from "../lib/tipos";

/**
 * Embarque seleccionado en la vista general (lo entrega `VistaGeneral`).
 * Lo usan los formularios propios que consultan o guardan datos reales del
 * embarque (ej. guías); null = no hay embarque seleccionado.
 */
export const EmbarqueContext = createContext<EmbarqueMaqueta | null>(null);

/** Embarque seleccionado (null fuera de `VistaGeneral` o sin selección). */
export function useEmbarqueSeleccionado(): EmbarqueMaqueta | null {
  return use(EmbarqueContext);
}
