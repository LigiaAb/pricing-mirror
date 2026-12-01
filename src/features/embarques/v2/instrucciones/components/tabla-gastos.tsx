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
import { SoloConsulta } from "../../shared/components/utils";
import { DUE_AGENT_MAQUETA, DUE_CARRIER_MAQUETA, type GastoMaqueta } from "../lib/datos-maqueta";

/* ==========================================================================
 * GASTOS DEL EMBARQUE (MAQUETA, SOLO OPERADOR)
 *
 * Mismo formato que Due Agent y Due Carrier de Cotizaciones en lectura
 * (pricing/cotizacion/calculo/components/due-agent.tsx y due-carrier.tsx):
 * barra lateral con el título en vertical, entidad y descripción arriba, y la
 * tabla Código, Tipo, Siglas, Servicio, Venta y Detalle con el TOTAL por
 * moneda. Solo consulta: sin acciones ni inputs.
 * ========================================================================== */

const numero = new Intl.NumberFormat("es-GT", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Columna Tipo de Cotizaciones: etiqueta SPOT, "Flete" o "—". */
function Tipo({ tipo }: { tipo: GastoMaqueta["tipo"] }) {
  if (tipo === "spot") {
    return (
      <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
        SPOT
      </span>
    );
  }
  return tipo === "flete" ? <span className="text-xs text-muted-foreground">Flete</span> : "—";
}

/** Columna Detalle de Cotizaciones (`Detalles` de calculo/components/utils.tsx). */
function Detalles({ detalles }: { detalles: GastoMaqueta["detalles"] }) {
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
  entidad,
  gastos,
}: {
  titulo: string;
  entidad: string;
  gastos: readonly GastoMaqueta[];
}) {
  const totales = new Map<string, number>();
  for (const gasto of gastos) {
    totales.set(gasto.simbolo, (totales.get(gasto.simbolo) ?? 0) + gasto.venta);
  }

  return (
    <section className="flex flex-row overflow-hidden rounded-lg border">
      <div className="flex w-12 shrink-0 items-center justify-center bg-primary text-primary-foreground">
        <span className="-rotate-90 whitespace-nowrap text-sm font-semibold tracking-[0.2em]">
          {titulo.toUpperCase()}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="space-y-1 border-b px-4 py-3">
          <p className="text-sm font-medium text-primary">{entidad}</p>
          <p className="text-sm text-muted-foreground">
            Servicios de <strong className="text-foreground">{titulo}</strong> de la coordinación.
          </p>
        </div>
        <div className="p-4">
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Siglas</TableHead>
                  <TableHead>Servicio</TableHead>
                  <TableHead className="text-right">Venta</TableHead>
                  <TableHead>Detalle</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gastos.map((gasto) => (
                  <TableRow key={gasto.codServicio}>
                    <TableCell className="font-mono text-xs">[{gasto.codServicio}]</TableCell>
                    <TableCell>
                      <Tipo tipo={gasto.tipo} />
                    </TableCell>
                    <TableCell className="font-medium">[{gasto.siglas}]</TableCell>
                    <TableCell>{gasto.servicio}</TableCell>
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
                {[...totales].map(([simbolo, total]) => (
                  <TableRow key={simbolo}>
                    <TableCell colSpan={4} className="font-semibold">
                      TOTAL
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {simbolo} {numero.format(total)}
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

export function TablaGastos() {
  return (
    <div className="flex flex-col gap-4">
      <SoloConsulta className="self-start" />
      <SeccionDue
        titulo="Due Agent"
        entidad={DUE_AGENT_MAQUETA.entidad}
        gastos={DUE_AGENT_MAQUETA.gastos}
      />
      <SeccionDue
        titulo="Due Carrier"
        entidad={DUE_CARRIER_MAQUETA.entidad}
        gastos={DUE_CARRIER_MAQUETA.gastos}
      />
    </div>
  );
}
