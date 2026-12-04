"use client";

import { RefreshCcw } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { SoloConsulta } from "../../shared/components/utils";
import type { GastosOperador } from "../hooks/use-gastos-operador";
import { CATALOGOS_GASTOS_MAQUETA, GASTOS_MAQUETA } from "../lib/datos-maqueta";
import { type FilaGasto, type SeccionGastos, seccionesDeGastos } from "../lib/gastos";

/* ==========================================================================
 * GASTOS DEL EMBARQUE (SOLO OPERADOR)
 *
 * Mismo formato que Due Agent y Due Carrier de Cotizaciones en lectura
 * (pricing/cotizacion/calculo/components/due-agent.tsx y due-carrier.tsx):
 * barra lateral con el título en vertical, entidad y descripción arriba. Las
 * columnas son las del módulo actual (`TablaDue` en `tabla-gastos-coordinacion.tsx`):
 * Rubro, Tipo (de pago), Costo, Venta y Detalle, con el TOTAL de costo y venta
 * por moneda, y «Recargar datos». Solo consulta:
 * sin «Añadir» servicio, como en la carta (`mostrarAgregarServicio={false}`).
 * Los gastos guardados se separan y suman en `lib/gastos.ts` (#373). Con
 * `gastos` (`useGastosOperador`), los de la coordinación (copiados de la
 * cotización); sin ellos (maqueta), datos de ejemplo.
 * ========================================================================== */

const numero = new Intl.NumberFormat("es-GT", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Columna Detalle de Cotizaciones (`Detalles` de calculo/components/utils.tsx). */
function Detalles({ detalles }: { detalles: FilaGasto["detalles"] }) {
  if (detalles.length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="space-y-1 text-xs">
      {detalles.map((detalle) => (
        <div key={`${detalle.tipo}|${detalle.descripcion}`}>
          <span className="font-medium">{detalle.tipo}: </span>
          {detalle.descripcion}
        </div>
      ))}
    </div>
  );
}

function SeccionDue({
  titulo,
  seccion: { entidad, filas: gastos, totales },
  recargar,
}: {
  titulo: string;
  seccion: SeccionGastos;
  /** «Recargar datos»; sin él, deshabilitado (maqueta). */
  recargar?: (() => void) | undefined;
}) {
  return (
    <section className="flex flex-row overflow-hidden rounded-lg border">
      <div className="flex w-12 shrink-0 items-center justify-center bg-primary text-primary-foreground">
        <span className="-rotate-90 whitespace-nowrap text-sm font-semibold tracking-[0.2em]">
          {titulo.toUpperCase()}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="space-y-1 border-b px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-primary">{entidad}</p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="Recargar datos"
              title="Recargar datos"
              disabled={recargar == null}
              onClick={recargar}
            >
              <RefreshCcw className="size-4" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Servicios de <strong className="text-foreground">{titulo}</strong> de la coordinación.
          </p>
        </div>
        <div className="p-4">
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rubro</TableHead>
                  <TableHead className="text-center">Tipo</TableHead>
                  <TableHead className="text-right">Costo</TableHead>
                  <TableHead className="text-right">Venta</TableHead>
                  <TableHead>Detalle</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gastos.map((gasto) => (
                  <TableRow key={gasto.key}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-primary">{gasto.servicio}</span>
                        <span className="font-mono text-xs text-muted-foreground">
                          [{gasto.codServicio}] {gasto.siglas}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center text-xs text-muted-foreground">
                      {gasto.tipoPago}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {gasto.simbolo} {numero.format(gasto.costo)}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {gasto.simbolo} {numero.format(gasto.venta)}
                    </TableCell>
                    <TableCell>
                      <Detalles detalles={gasto.detalles} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                {totales.map(({ codMoneda, simbolo, ...total }) => (
                  <TableRow key={codMoneda}>
                    <TableCell colSpan={2} className="font-semibold text-primary">
                      TOTAL
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {simbolo} {numero.format(total.costo)}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {simbolo} {numero.format(total.venta)}
                    </TableCell>
                    <TableCell />
                  </TableRow>
                ))}
              </TableFooter>
            </Table>
          </div>
        </div>
      </div>
    </section>
  );
}

export function TablaGastos({ gastos }: { gastos?: GastosOperador | undefined }) {
  const { dueAgent, dueCarrier } =
    gastos ?? seccionesDeGastos(GASTOS_MAQUETA, CATALOGOS_GASTOS_MAQUETA);
  const recargar = gastos == null ? undefined : () => void gastos.recargar();
  if (gastos?.cargando) {
    return <p className="text-sm text-muted-foreground">Cargando gastos…</p>;
  }
  return (
    <div className="flex flex-col gap-4">
      <SoloConsulta className="self-start" />
      <SeccionDue titulo="Due Agent" seccion={dueAgent} recargar={recargar} />
      <SeccionDue titulo="Due Carrier" seccion={dueCarrier} recargar={recargar} />
    </div>
  );
}
