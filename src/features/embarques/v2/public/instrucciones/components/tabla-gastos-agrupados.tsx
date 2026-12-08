"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { SoloConsulta } from "../../../shared/components/utils";
import { agruparGastos, GASTOS_VENTA_MAQUETA, type GastoVenta } from "../lib/gastos-agrupados";

/* ==========================================================================
 * GASTOS DEL EMBARQUE (VISTA DEL CLIENTE)
 *
 * Solo los valores de venta, agrupados como la tabla «TOTAL AGRUPADO» de
 * Cotizaciones (`totales-rubros.tsx`): P / C, Nombre y Venta, con SUB TOTAL,
 * IVA y TOTAL por moneda. Solo consulta. Sin `gastos` (maqueta), de ejemplo.
 * ========================================================================== */

const numero = new Intl.NumberFormat("es-GT", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function TablaGastosAgrupados({
  gastos,
}: {
  gastos?: { lista: readonly GastoVenta[]; cargando: boolean } | undefined;
}) {
  if (gastos?.cargando) {
    return <p className="text-sm text-muted-foreground">Cargando gastos…</p>;
  }
  const { filas, totales } = agruparGastos(gastos?.lista ?? GASTOS_VENTA_MAQUETA);
  if (filas.length === 0 && totales.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">El embarque no tiene gastos registrados.</p>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <SoloConsulta className="self-start" />
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[90px] text-center">P / C</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead className="w-[160px] text-right">Venta</TableHead>
              <TableHead className="w-[110px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((fila) => (
              <TableRow key={fila.key}>
                <TableCell className="text-center">{fila.letra}</TableCell>
                <TableCell className="font-medium">{fila.nombre}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {fila.simbolo} {numero.format(fila.venta)}
                </TableCell>
                <TableCell />
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            {totales.flatMap(({ codMoneda, simbolo, subtotal, iva, total }) => [
              <TableRow key={`subtotal-${codMoneda}`}>
                <TableCell />
                <TableCell className="font-semibold">SUB TOTAL</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {simbolo} {numero.format(subtotal)}
                </TableCell>
                <TableCell className="text-muted-foreground">Sin IVA</TableCell>
              </TableRow>,
              <TableRow key={`iva-${codMoneda}`}>
                <TableCell />
                <TableCell className="font-semibold">IVA</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {simbolo} {numero.format(iva)}
                </TableCell>
                <TableCell />
              </TableRow>,
              <TableRow key={`total-${codMoneda}`}>
                <TableCell />
                <TableCell className="text-base font-bold text-primary">TOTAL</TableCell>
                <TableCell className="text-right text-base font-bold tabular-nums">
                  {simbolo} {numero.format(total)}
                </TableCell>
                <TableCell className="text-muted-foreground">Con IVA</TableCell>
              </TableRow>,
            ])}
          </TableFooter>
        </Table>
      </div>
    </div>
  );
}
