/* ==========================================================================
 * GASTOS DE LA COORDINACIÓN → TABLAS DUE AGENT Y DUE CARRIER
 *
 * Mismo criterio que el módulo actual (`hooks/use-gastos-coordinacion.ts`,
 * `mapGastoToDueItem` en `lib/gastos-due.ts` y los totales de `TablaDue`):
 *
 * - Due Agent: gastos de la entidad `COD_ENTIDAD_DUE_AGENT` (pricing/shared);
 *   Due Carrier: los demás, con los nombres de sus entidades unidos con " / ".
 * - Nombres de servicio, tipo de pago y moneda salen de los catálogos; si no
 *   están, se muestra el código.
 * - Costo y venta se muestran con la moneda de venta, y el TOTAL se suma por
 *   moneda de venta.
 *
 * Solo transforma datos: hoy recibe la maqueta y después la respuesta de la API.
 * ========================================================================== */

import { COD_ENTIDAD_DUE_AGENT } from "@/features/pricing/shared";
import type { CatalogosGastosMaqueta, GastoMaqueta } from "./datos-maqueta";

export type FilaGasto = {
  key: string;
  codServicio: number;
  servicio: string;
  siglas: string;
  tipoPago: string;
  codMoneda: number;
  simbolo: string;
  costo: number;
  venta: number;
  detalles: GastoMaqueta["detalles"];
};

export type TotalGasto = { codMoneda: number; simbolo: string; costo: number; venta: number };

export type SeccionGastos = {
  entidad: string;
  filas: FilaGasto[];
  totales: TotalGasto[];
};

function filaDeGasto(gasto: GastoMaqueta, catalogos: CatalogosGastosMaqueta): FilaGasto {
  const servicio = catalogos.servicios.find((s) => s.cod_servicio === gasto.codServicio);
  const tipoPago = catalogos.tiposPago.find((t) => t.value === gasto.codTipoPago);
  const moneda = catalogos.monedas.find((m) => m.cod_moneda === gasto.codMonedaVenta);
  return {
    key: String(gasto.embGastoId),
    codServicio: gasto.codServicio,
    servicio: servicio?.nombre ?? String(gasto.codServicio),
    siglas: servicio?.siglas ?? "",
    tipoPago: tipoPago?.label ?? String(gasto.codTipoPago),
    codMoneda: gasto.codMonedaVenta,
    simbolo: moneda?.simbolo_moneda ?? String(gasto.codMonedaVenta),
    costo: gasto.costoRubro,
    venta: gasto.ventaRubro,
    detalles: gasto.detalles,
  };
}

function totalesPorMoneda(filas: readonly FilaGasto[]): TotalGasto[] {
  const totales = new Map<number, TotalGasto>();
  for (const fila of filas) {
    const total = totales.get(fila.codMoneda) ?? {
      codMoneda: fila.codMoneda,
      simbolo: fila.simbolo,
      costo: 0,
      venta: 0,
    };
    totales.set(fila.codMoneda, {
      ...total,
      costo: total.costo + fila.costo,
      venta: total.venta + fila.venta,
    });
  }
  return [...totales.values()];
}

function nombreEntidad(entidadId: number, catalogos: CatalogosGastosMaqueta) {
  return (
    catalogos.entidades.find((e) => e.entidad_id === entidadId)?.entidad_nombre ?? String(entidadId)
  );
}

function seccion(entidad: string, filas: FilaGasto[]): SeccionGastos {
  return { entidad, filas, totales: totalesPorMoneda(filas) };
}

/** Separa los gastos guardados en Due Agent y Due Carrier, listos para la tabla. */
export function seccionesDeGastos(
  gastos: readonly GastoMaqueta[],
  catalogos: CatalogosGastosMaqueta,
): { dueAgent: SeccionGastos; dueCarrier: SeccionGastos } {
  const esDueAgent = (gasto: GastoMaqueta) => gasto.entidadId === COD_ENTIDAD_DUE_AGENT;
  const agent = gastos.filter(esDueAgent);
  const carrier = gastos.filter((gasto) => !esDueAgent(gasto));
  const nombresCarrier = [...new Set(carrier.map((g) => nombreEntidad(g.entidadId, catalogos)))];

  return {
    dueAgent: seccion(
      nombreEntidad(COD_ENTIDAD_DUE_AGENT, catalogos),
      agent.map((g) => filaDeGasto(g, catalogos)),
    ),
    dueCarrier: seccion(
      nombresCarrier.join(" / ") || "Carrier",
      carrier.map((g) => filaDeGasto(g, catalogos)),
    ),
  };
}
