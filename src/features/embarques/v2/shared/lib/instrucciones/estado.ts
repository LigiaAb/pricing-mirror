/* ==========================================================================
 * ESTADO DE CADA ÁREA DE LA CARTA (MAQUETA)
 *
 * Las mismas marcas que el stepper del módulo actual
 * (components/stepper/index.tsx, `StatusIndicator`):
 *   completa      → ✓ verde
 *   sin-guardar   → reloj ámbar (completa, con cambios sin guardar)
 *   incompleta    → triángulo ámbar (faltan obligatorios)
 *   falta-cliente → triángulo rojo (vista del operador: lo que falta lo llena
 *                   el cliente)
 * Un área sin campos (Producto, Documentos, Gastos, Rutas) no lleva marca.
 * ========================================================================== */

import type { ActorInstrucciones, AreaInstruccion, CampoInstruccion } from "./tipos";

/** Valores de los campos de un área, por clave (texto; ver `CampoPorTipo`). */
export type ValoresArea = Readonly<Record<string, string>>;

export type EstadoArea = "completa" | "sin-guardar" | "incompleta" | "falta-cliente";

export const ESTADOS_AREA: Record<EstadoArea, string> = {
  completa: "Completa",
  "sin-guardar": "Cambios sin guardar",
  incompleta: "Faltan datos obligatorios",
  "falta-cliente": "Falta información del cliente",
};

/**
 * Obligatorios sin valor. No cuentan los que tienen `aplica` (dependen de una
 * condición que la maqueta no evalúa) ni un selector en modo «Nuevo» (como en
 * el módulo actual, ahí deja de ser obligatorio).
 */
export function faltantes(
  area: AreaInstruccion,
  valores: ValoresArea,
  nuevos: readonly string[],
): CampoInstruccion[] {
  return area.grupos
    .flatMap((grupo) => grupo.campos)
    .filter(
      (campo) =>
        campo.obligatorio &&
        campo.aplica == null &&
        !nuevos.includes(campo.key) &&
        !valores[campo.key],
    );
}

export function estadoArea({
  area,
  actor,
  valores,
  guardados,
  nuevos,
}: {
  area: AreaInstruccion;
  actor: ActorInstrucciones;
  valores: ValoresArea;
  /** Valores al cargar (lo guardado): si difieren, hay cambios sin guardar. */
  guardados: ValoresArea;
  nuevos: readonly string[];
}): EstadoArea | null {
  const campos = area.grupos.flatMap((grupo) => grupo.campos);
  if (campos.length === 0) return null;

  const faltan = faltantes(area, valores, nuevos);
  if (faltan.length > 0) {
    const soloCliente = faltan.every((campo) => campo.editaCliente && !campo.editaOperador);
    return actor === "operador" && soloCliente ? "falta-cliente" : "incompleta";
  }
  const cambio =
    nuevos.length > 0 ||
    campos.some((campo) => (valores[campo.key] ?? "") !== (guardados[campo.key] ?? ""));
  return cambio ? "sin-guardar" : "completa";
}
