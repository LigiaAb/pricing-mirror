/* ==========================================================================
 * PRODUCTO DEL CTS ↔ CALCULADORA DE EMBARQUES
 *
 * Producto usa los inputs de la calculadora corporativa (`IngresoMedidas` de
 * `pricing/shared`) dentro de su formulario, y sus cálculos para el CW. Aquí
 * solo se traduce: carga ↔ inputs (`FormMedida`) y carga → `DimensionCalculo`.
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
  type FormMedida,
  NOMBRE_UNIDAD,
  UNIDAD_DEFAULT,
  type Unidad,
} from "@/features/pricing/shared";
import type { ValoresArea } from "./estado";

/** Unidades de la calculadora (las de la pantalla: catálogo privado o público). */
export type UnidadesCalculadora = { unidadesMedida: Unidad[]; unidadesPeso: Unidad[] };

/** Lo que la calculadora necesita para Producto: unidades y nombre del transporte. */
export type DatosCalculadora = UnidadesCalculadora & { transporte: string | null };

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

const texto = (valor: number) => (valor > 0 ? String(Math.round(valor * 100) / 100) : "");

/** Los inputs de la calculadora con los datos del producto (peso unitario en kg). */
export function formDeFila(
  fila: ValoresArea,
  { unidadesMedida, unidadesPeso }: UnidadesCalculadora,
): FormMedida {
  const cantidad = positivo(fila.cantidad) || 1;
  const peso = positivo(fila.pesoTotal);
  return {
    cantidad: fila.cantidad || "1",
    largo: fila.largo ?? "",
    ancho: fila.ancho ?? "",
    alto: fila.alto ?? "",
    pesoUnitario: peso > 0 ? String(Math.round((peso / cantidad) * 10000) / 10000) : "",
    unidadMedida:
      unidadesMedida.find((u) => String(u.value) === String(fila.unidadMedida ?? "")) ??
      unidadesMedida.find((u) => Number(u.value) === UNIDAD_DEFAULT.MEDIDA) ??
      null,
    unidadPeso: unidadKg(unidadesPeso),
  };
}

/** Campos del producto con lo escrito en los inputs: el peso se guarda total y en kg. */
export function camposDeForm(form: FormMedida, transporte: string | null): ValoresArea {
  const dimension = crearDimension({
    id: 0,
    cantidad: positivo(form.cantidad) || 1,
    largo: 0,
    ancho: 0,
    alto: 0,
    pesoUnitario: positivo(form.pesoUnitario),
    unidadMedida: null,
    unidadPeso: form.unidadPeso,
    transporte,
  });
  return {
    cantidad: form.cantidad,
    largo: form.largo,
    ancho: form.ancho,
    alto: form.alto,
    unidadMedida: form.unidadMedida == null ? "" : String(form.unidadMedida.value),
    pesoTotal: texto(dimension.pesoTotalKg),
  };
}

/** Peso de cobro (CW) de un producto, como una fila de la calculadora. */
export function cwDeFila(fila: ValoresArea, datos: DatosCalculadora): number {
  return calcularTotalesMedidas([dimensionDeFila(fila, 0, datos)], datos.transporte).valorCw;
}

/** Totales de los productos, como los de la calculadora. */
export const totalesDeFilas = (filas: readonly ValoresArea[], datos: DatosCalculadora) =>
  calcularTotalesMedidas(
    filas.map((fila, indice) => dimensionDeFila(fila, indice, datos)),
    datos.transporte,
  );
