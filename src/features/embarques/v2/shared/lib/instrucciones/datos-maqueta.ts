/* ==========================================================================
 * DATOS DE EJEMPLO DE LA CARTA DE INSTRUCCIONES (MAQUETA)
 *
 * Solo para dibujar las vistas mientras no hay API. Estados de la carta:
 * `COD_ESTADO_CARTA_INCOMPLETA` (1) y `COD_ESTADO_CARTA_COMPLETADA` (83) de
 * lib/constantes.ts del módulo actual.
 * ========================================================================== */

export type EstadoCarta = "incompleta" | "completada";

export const ESTADOS_CARTA: Record<EstadoCarta, { codigo: number; nombre: string }> = {
  incompleta: { codigo: 1, nombre: "Incompleta" },
  completada: { codigo: 83, nombre: "Completada" },
};

export type CartaInstrucciones = {
  codFile: string;
  cliente: string;
  transporte: string;
  operacion: string;
  estado: EstadoCarta;
};

export const CARTA_MAQUETA: CartaInstrucciones = {
  codFile: "EAGTM-000123",
  cliente: "Exportadora del Pacífico, S.A.",
  transporte: "Aéreo",
  operacion: "Exportación",
  estado: "incompleta",
};
