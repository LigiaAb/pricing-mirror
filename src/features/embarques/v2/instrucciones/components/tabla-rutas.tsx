"use client";

import { Plus } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { CAMPOS_RUTA } from "../../shared/lib/campos-embarque";
import { RUTAS_MAQUETA } from "../lib/datos-maqueta";

/* ==========================================================================
 * RUTAS DEL EMBARQUE (MAQUETA, SOLO OPERADOR)
 *
 * Igual que `RutasSection` del módulo actual: un tramo por fila, con las
 * columnas de `CAMPOS_RUTA`. «Agregar» abre el diálogo del tramo
 * (`ruta-dialog`); en la maqueta está deshabilitado.
 * ========================================================================== */

export function TablaRutas() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button type="button" variant="outline" disabled>
          <Plus />
          Agregar
        </Button>
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {CAMPOS_RUTA.map((campo) => (
                <TableHead key={campo.key}>{campo.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {RUTAS_MAQUETA.map((ruta) => (
              <TableRow key={ruta.flightNumber}>
                {CAMPOS_RUTA.map((campo) => (
                  <TableCell key={campo.key}>{ruta[campo.key] ?? "—"}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
