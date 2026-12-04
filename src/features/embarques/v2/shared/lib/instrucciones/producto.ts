/* ==========================================================================
 * CW DE UNA CARGA (MAQUETA)
 *
 * Misma regla que `computeCW` y `computePesoVolumetrico` del módulo actual
 * (lib/cargas-calculos.ts): CW = el mayor entre el peso y el peso
 * volumétrico ((largo × alto × ancho × bultos) / 6000, en cm), cada uno
 * redondeado hacia arriba (`iataRoundKg`). Las medidas se pasan a cm con
 * `factorCm` (unidad de medida de la carga; sin unidad conocida, ya están en cm).
 * ========================================================================== */

import type { ValoresArea } from "./estado";

const DIVISOR_VOLUMETRICO_CM = 6000;

const numero = (texto: string | undefined) => {
  const valor = Number(texto);
  return Number.isFinite(valor) && valor > 0 ? valor : 0;
};

export function calcularCw(carga: ValoresArea, factorCm = 1): number {
  const peso = Math.ceil(numero(carga.pesoTotal));
  const volumetrico = Math.ceil(
    (numero(carga.largo) *
      numero(carga.alto) *
      numero(carga.ancho) *
      factorCm ** 3 *
      numero(carga.cantidad)) /
      DIVISOR_VOLUMETRICO_CM,
  );
  return Math.max(peso, volumetrico);
}
