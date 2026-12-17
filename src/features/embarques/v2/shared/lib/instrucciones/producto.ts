/* ==========================================================================
 * PRODUCTO DEL CTS ↔ CALCULADORA DE EMBARQUES
 *
 * Producto usa la calculadora corporativa (`CalculadoraMedidas` y sus cálculos
 * de `pricing/shared`): cada producto (carga) es una fila de la calculadora.
 * Aquí solo se traduce: carga → `DimensionCalculo` y filas aplicadas → cargas.
 * Fórmulas, factores por transporte y redondeos son los de la calculadora.
 *
 * La carga guarda bultos (`cantidad`), medidas con su unidad y el peso total
 * en kg (`pesoTotal`); en la calculadora es el peso unitario en kilogramos.
 * ========================================================================== */

import {
  calcularTotalesMedidas,
  crearDimension,
  type DimensionCalculo,
  esNombre,
  NOMBRE_UNIDAD,
  UNIDAD_DEFAULT,
  type Unidad,
} from "@/features/pricing/shared";
import type { ValoresArea } from "./estado";

/** Unidades de la calculadora (las de la pantalla: catálogo privado o público). */
export type UnidadesCalculadora = { unidadesMedida: Unidad[]; unidadesPeso: Unidad[] };

/** Lo que la calculadora necesita para Producto: unidades y nombre del transporte. */
export type DatosCalculadora = UnidadesCalculadora & { transporte: string | null };

/** Claves de la carga que salen de la calculadora; las demás son de «Mercancía». */
export const CLAVES_CALCULADORA = [
  "cantidad",
  "pesoTotal",
  "unidadMedida",
  "largo",
  "alto",
  "ancho",
] as const;

/** Kilogramos, si el catálogo aún no carga: la carga guarda el peso en kg. */
const KILOGRAMOS: Unidad = {
  value: UNIDAD_DEFAULT.PESO,
  label: NOMBRE_UNIDAD.KILOGRAMOS,
  tipo_desc: NOMBRE_UNIDAD.KILOGRAMOS,
};

const positivo = (texto: string | undefined) => {
  const valor = Number(texto);
  return Number.isFinite(valor) && valor > 0 ? valor : 0;
};

const unidadKg = (unidadesPeso: readonly Unidad[]) =>
  unidadesPeso.find((u) => esNombre(u.tipo_desc ?? u.label, NOMBRE_UNIDAD.KILOGRAMOS)) ??
  KILOGRAMOS;

/** Id de la fila en la calculadora: la posición del producto + 1. */
const idDe = (indice: number) => indice + 1;

/** Un producto como fila de la calculadora. */
export function dimensionDeFila(
  fila: ValoresArea,
  indice: number,
  { unidadesMedida, unidadesPeso, transporte }: DatosCalculadora,
): DimensionCalculo {
  const cantidad = positivo(fila.cantidad) || 1;
  return crearDimension({
    id: idDe(indice),
    cantidad,
    largo: positivo(fila.largo),
    ancho: positivo(fila.ancho),
    alto: positivo(fila.alto),
    pesoUnitario: positivo(fila.pesoTotal) / cantidad,
    unidadMedida:
      unidadesMedida.find((u) => String(u.value) === String(fila.unidadMedida ?? "")) ?? null,
    unidadPeso: unidadKg(unidadesPeso),
    transporte,
  });
}

/** Los productos como filas de la calculadora. */
export const dimensionesDeFilas = (filas: readonly ValoresArea[], datos: DatosCalculadora) =>
  filas.map((fila, indice) => dimensionDeFila(fila, indice, datos));

const texto = (valor: number) => (valor > 0 ? String(Math.round(valor * 100) / 100) : "");

/** Campos de la carga con lo de una fila de la calculadora (peso total en kg). */
function camposDeDimension(dimension: DimensionCalculo): ValoresArea {
  const conMedidas = dimension.unidadMedida != null;
  return {
    cantidad: String(dimension.cantidad),
    pesoTotal: texto(dimension.pesoTotalKg),
    unidadMedida: conMedidas ? String(dimension.unidadMedida?.value ?? "") : "",
    largo: conMedidas ? texto(dimension.largo) : "",
    ancho: conMedidas ? texto(dimension.ancho) : "",
    alto: conMedidas ? texto(dimension.alto) : "",
  };
}

/**
 * Productos después de «Aplicar» en la calculadora:
 * - fila que sigue → su producto con las medidas aplicadas (conserva Mercancía);
 * - fila quitada y fila nueva → la nueva ocupa el lugar de la quitada, en orden,
 *   y conserva su Mercancía (corregir una medida = quitarla y agregarla de nuevo);
 * - filas nuevas que sobran → productos nuevos al final;
 * - filas quitadas que sobran → esos productos se quitan.
 */
export function filasDesdeDimensiones(
  filas: readonly ValoresArea[],
  dimensiones: readonly DimensionCalculo[],
): ValoresArea[] {
  const porId = new Map(dimensiones.map((d) => [String(d.id), d]));
  const nuevas = dimensiones.filter((d) => {
    const indice = Number(d.id) - 1;
    return !(Number.isInteger(indice) && indice >= 0 && indice < filas.length);
  });
  const resultado: ValoresArea[] = [];
  filas.forEach((fila, indice) => {
    const dimension = porId.get(String(idDe(indice))) ?? nuevas.shift();
    if (dimension) resultado.push({ ...fila, ...camposDeDimension(dimension) });
  });
  return [...resultado, ...nuevas.map(camposDeDimension)];
}

/** Peso de cobro (CW) de un producto, como una fila de la calculadora. */
export function cwDeFila(fila: ValoresArea, datos: DatosCalculadora): number {
  return calcularTotalesMedidas([dimensionDeFila(fila, 0, datos)], datos.transporte).valorCw;
}

/** Totales de los productos, como los de la calculadora. */
export const totalesDeFilas = (filas: readonly ValoresArea[], datos: DatosCalculadora) =>
  calcularTotalesMedidas(dimensionesDeFilas(filas, datos), datos.transporte);
