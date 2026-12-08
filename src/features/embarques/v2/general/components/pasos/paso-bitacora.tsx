"use client";

import { Loader2, Search } from "lucide-react";
import type { ChangeEvent } from "react";
import * as React from "react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/components/ui/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { formatearFechaHora } from "@/shared/lib/date";
import { useHistoricoCoordinacion } from "../../../operaciones/hooks/use-reserva-embarque";
import { BotonLimpiar } from "../../../shared/components/campos";
import { useOperacion } from "../../../shared/components/operacion-context";
import { EncabezadoPaso } from "../../../shared/components/utils";
import { useArchivosEmbarque } from "../../../shared/hooks/use-archivos-embarque";
import {
  type DefinicionOperacion,
  type PasoEmbarque,
  pasoTrackingDe,
} from "../../../shared/lib/operacion";
import type { EmbarqueMaqueta } from "../../../shared/lib/tipos";
import { bitacoraEmbarque, type EntradaBitacoraEmbarque } from "../../lib/bitacora";

/** Fila de la tabla: la entrada + fecha y paso como texto ("3 · Bodega"). */
type FilaBitacora = EntradaBitacoraEmbarque & { fechaTexto: string; pasoTexto: string };

/** Columnas de la tabla (encabezados + celda vacía de "sin registros"). */
const TOTAL_COLUMNAS = 5;

function aFila(operacion: DefinicionOperacion, entrada: EntradaBitacoraEmbarque): FilaBitacora {
  const corto = entrada.paso == null ? undefined : pasoTrackingDe(operacion, entrada.paso)?.corto;
  return {
    ...entrada,
    fechaTexto: formatearFechaHora(entrada.fecha) || entrada.fecha,
    pasoTexto: corto ? `${entrada.paso} · ${corto}` : "—",
  };
}

/** Busca en fecha, usuario, acción, detalle y paso (sin distinguir mayúsculas). */
function coincide(fila: FilaBitacora, busqueda: string) {
  return [fila.fechaTexto, fila.usuario, fila.accion, fila.detalle, fila.pasoTexto].some((texto) =>
    texto.toLowerCase().includes(busqueda),
  );
}

/**
 * Bitácora del embarque: historial de solo consulta (quién, qué y cuándo).
 * Real: histórico de la coordinación (carta, actividades conectadas y
 * coordinación) y documentos del embarque (ver `lib/bitacora.ts`).
 * Mismo formato que la tab Archivos: encabezado con título, conteo y búsqueda,
 * y `Table` simple sin paginación.
 */
export function PasoBitacora({
  paso,
  embarque,
}: {
  paso: PasoEmbarque;
  embarque: EmbarqueMaqueta;
}) {
  const [busqueda, setBusqueda] = React.useState("");
  const operacion = useOperacion();
  const historico = useHistoricoCoordinacion(embarque.id);
  const archivos = useArchivosEmbarque(embarque.id, embarque.codFile || embarque.cod_file);
  const filas = React.useMemo(
    () =>
      bitacoraEmbarque(operacion, historico.filas, archivos.archivos).map((entrada) =>
        aFila(operacion, entrada),
      ),
    [operacion, historico.filas, archivos.archivos],
  );
  const cargando = historico.cargando || archivos.cargando;
  const texto = busqueda.trim().toLowerCase();
  const visibles = texto ? filas.filter((fila) => coincide(fila, texto)) : filas;

  return (
    <div className="space-y-4">
      <EncabezadoPaso titulo={paso.label} descripcion={paso.descripcion} />

      <section className="overflow-hidden rounded-lg border">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div>
            <h3 className="font-semibold">Bitácora del embarque</h3>
            <p className="text-xs text-muted-foreground">
              {texto
                ? `${visibles.length} de ${filas.length} registros`
                : `${filas.length} ${filas.length === 1 ? "registro" : "registros"}`}{" "}
              · del más reciente al más antiguo
            </p>
          </div>

          {filas.length ? (
            <InputGroup className="w-full sm:w-72">
              <InputGroupAddon>
                <Search className="size-4" aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                value={busqueda}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setBusqueda(e.target.value)}
                placeholder="Buscar en la bitácora…"
                aria-label="Buscar en la bitácora"
              />
              {busqueda ? (
                <InputGroupAddon align="inline-end">
                  <BotonLimpiar onClick={() => setBusqueda("")} />
                </InputGroupAddon>
              ) : null}
            </InputGroup>
          ) : null}
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Acción</TableHead>
                <TableHead>Detalle</TableHead>
                <TableHead>Paso</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {!visibles.length ? (
                <TableRow>
                  <TableCell
                    colSpan={TOTAL_COLUMNAS}
                    className="h-20 text-center text-muted-foreground"
                  >
                    {cargando ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        Consultando la bitácora…
                      </span>
                    ) : filas.length ? (
                      "Ningún registro coincide con la búsqueda."
                    ) : (
                      "Este embarque aún no tiene registros."
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                visibles.map((fila) => (
                  <TableRow key={fila.id} className="hover:bg-muted">
                    <TableCell className="text-nowrap">{fila.fechaTexto}</TableCell>
                    <TableCell>{fila.usuario}</TableCell>
                    <TableCell className="font-medium">{fila.accion}</TableCell>
                    <TableCell className="whitespace-normal break-words">
                      {fila.detalle || "—"}
                    </TableCell>
                    <TableCell className="text-nowrap">{fila.pasoTexto}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
