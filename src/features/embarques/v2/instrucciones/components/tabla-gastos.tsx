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
import { SeccionEmbarque, SoloConsulta } from "../../shared/components/utils";
import { GASTOS_DUE_AGENT, GASTOS_DUE_CARRIER, type GastoMaqueta } from "../lib/datos-maqueta";

/* ==========================================================================
 * GASTOS DEL EMBARQUE (MAQUETA, SOLO OPERADOR)
 *
 * Igual que `TablaGastosCoordinacion` del módulo actual: Due Agent y Due
 * Carrier, cada uno con Rubro, Tipo, Costo, Venta y su total. Solo consulta.
 * ========================================================================== */

const moneda = new Intl.NumberFormat("es-GT", { style: "currency", currency: "USD" });

function TablaDue({ titulo, gastos }: { titulo: string; gastos: readonly GastoMaqueta[] }) {
  const total = (campo: "costo" | "venta") => gastos.reduce((suma, g) => suma + g[campo], 0);
  return (
    <SeccionEmbarque titulo={titulo}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Rubro</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead className="text-right">Costo</TableHead>
            <TableHead className="text-right">Venta</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {gastos.map((gasto) => (
            <TableRow key={gasto.rubro}>
              <TableCell>{gasto.rubro}</TableCell>
              <TableCell>{gasto.tipo}</TableCell>
              <TableCell className="text-right">{moneda.format(gasto.costo)}</TableCell>
              <TableCell className="text-right">{moneda.format(gasto.venta)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2} className="font-semibold">
              Total
            </TableCell>
            <TableCell className="text-right font-semibold">
              {moneda.format(total("costo"))}
            </TableCell>
            <TableCell className="text-right font-semibold">
              {moneda.format(total("venta"))}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </SeccionEmbarque>
  );
}

export function TablaGastos() {
  return (
    <div className="flex flex-col gap-3">
      <SoloConsulta className="self-start" />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <TablaDue titulo="Due Agent" gastos={GASTOS_DUE_AGENT} />
        <TablaDue titulo="Due Carrier" gastos={GASTOS_DUE_CARRIER} />
      </div>
    </div>
  );
}
