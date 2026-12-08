/* ==========================================================================
 * GASTOS DEL CLIENTE → TOTAL AGRUPADO (SOLO VENTA)
 *
 * Mismo criterio que la tabla «TOTAL AGRUPADO» de Cotizaciones
 * (pricing/cotizacion/calculo/components/totales-rubros.tsx), con los gastos
 * guardados de la coordinación (copiados de la cotización):
 *
 * - Al guardar, Cotizaciones deja en `GRUPORUBRO_NOMBRE` el nombre del grupo (o
 *   el del rubro si no tiene grupo), así que una fila agrupada es la suma de la
 *   venta de los rubros con el mismo nombre, moneda y tipo de pago.
 * - IVA (rubro 133) no es fila: va en el pie, como en Cotizaciones.
 * - SUB TOTAL (sin IVA), IVA y TOTAL (con IVA) por moneda de venta.
 * - Solo la última versión de la coordinación (`embarqueVersion`); sin ella, todos.
 *
 * Solo transforma datos (resumen público de la coordinación o la maqueta).
 * ========================================================================== */

/** cod_rubro del IVA (`RUBRO.IVA` de Cotizaciones). */
const COD_RUBRO_IVA = 133;

/** cod_tipo_pago → letra (`TIPO_PAGO` de Cotizaciones: 127 Collect, 128 Prepaid). */
const LETRA_TIPO_PAGO: Readonly<Record<number, "P" | "C">> = { 127: "C", 128: "P" };

/** Gasto de la coordinación con lo que ve el cliente (sin costo). */
export type GastoVenta = {
  codRubro: number;
  gruporubroNombre: string;
  codTipoPago: number;
  codMonedaVenta: number;
  simbolo: string;
  ventaRubro: number;
  embarqueVersion: number | null;
};

export type FilaAgrupada = {
  key: string;
  letra: string;
  nombre: string;
  simbolo: string;
  venta: number;
};

export type TotalAgrupado = {
  codMoneda: number;
  simbolo: string;
  subtotal: number;
  iva: number;
  total: number;
};

export type GastosAgrupados = { filas: FilaAgrupada[]; totales: TotalAgrupado[] };

const esIva = (gasto: GastoVenta) =>
  gasto.codRubro === COD_RUBRO_IVA || gasto.gruporubroNombre.trim().toUpperCase() === "IVA";

function ultimaVersion(gastos: readonly GastoVenta[]): readonly GastoVenta[] {
  const versiones = gastos.flatMap((g) => (g.embarqueVersion == null ? [] : [g.embarqueVersion]));
  if (versiones.length === 0) return gastos;
  const maxima = Math.max(...versiones);
  return gastos.filter((g) => g.embarqueVersion === maxima);
}

/** Agrupa los gastos como el «TOTAL AGRUPADO» de Cotizaciones. */
export function agruparGastos(gastos: readonly GastoVenta[]): GastosAgrupados {
  const filas = new Map<string, FilaAgrupada>();
  const totales = new Map<number, TotalAgrupado>();

  for (const gasto of ultimaVersion(gastos)) {
    const total = totales.get(gasto.codMonedaVenta) ?? {
      codMoneda: gasto.codMonedaVenta,
      simbolo: gasto.simbolo,
      subtotal: 0,
      iva: 0,
      total: 0,
    };
    totales.set(gasto.codMonedaVenta, {
      ...total,
      subtotal: total.subtotal + (esIva(gasto) ? 0 : gasto.ventaRubro),
      iva: total.iva + (esIva(gasto) ? gasto.ventaRubro : 0),
      total: total.total + gasto.ventaRubro,
    });
    if (esIva(gasto)) continue;

    const nombre = gasto.gruporubroNombre.trim();
    const key = `${nombre}|${gasto.codMonedaVenta}|${gasto.codTipoPago}`;
    const fila = filas.get(key) ?? {
      key,
      letra: LETRA_TIPO_PAGO[gasto.codTipoPago] ?? "",
      nombre,
      simbolo: gasto.simbolo,
      venta: 0,
    };
    filas.set(key, { ...fila, venta: fila.venta + gasto.ventaRubro });
  }

  return { filas: [...filas.values()], totales: [...totales.values()] };
}

/** Datos de ejemplo (vista sin carta real). */
export const GASTOS_VENTA_MAQUETA: readonly GastoVenta[] = [
  { codRubro: 1, gruporubroNombre: "FLETE", ventaRubro: 1480 },
  { codRubro: 2, gruporubroNombre: "FLETE", ventaRubro: 255 },
  { codRubro: 12, gruporubroNombre: "RECOLECCION", ventaRubro: 120 },
  { codRubro: 127, gruporubroNombre: "DOCUMENTOS", ventaRubro: 40 },
  { codRubro: COD_RUBRO_IVA, gruporubroNombre: "IVA", ventaRubro: 19.2 },
].map((gasto) => ({
  ...gasto,
  codTipoPago: 128,
  codMonedaVenta: 1,
  simbolo: "$",
  embarqueVersion: 1,
}));
