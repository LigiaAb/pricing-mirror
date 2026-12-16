"use client";

import { Loader2, Printer } from "lucide-react";
import * as React from "react";
import { Button } from "@/shared/components/ui/button";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { AvisoReserva } from "../../operaciones/components/campos-reserva";
import { ListaArchivos } from "../../shared/components/archivos-actividad";
import type { useArchivosEmbarque } from "../../shared/hooks/use-archivos-embarque";
import type { ArchivoCoordinacion } from "../../shared/lib/archivos-actividad";
import { useEtiquetasBodega } from "../hooks/use-etiquetas-bodega";
import { type DatosDespacho, rangoEtiquetas, requisitosEtiquetas } from "../lib/despacho";

/* ==========================================================================
 * BODEGA 6.3 · IMPRESIÓN DE ETIQUETAS
 *
 * Rango de bultos (por defecto todos los declarados) → el back genera el PDF
 * de etiquetas de la coordinación y se abre para imprimir. Los PDF generados
 * se listan con «Ver» y «Descargar» (también en la tab Archivos). En solo
 * consulta, solo la lista.
 * ========================================================================== */

type Archivos = ReturnType<typeof useArchivosEmbarque>;

export function EtiquetasCarga({
  embarqueId,
  datos,
  archivos,
  pdfs,
  editable,
}: {
  embarqueId: number;
  datos: DatosDespacho;
  archivos: Archivos;
  /** PDF de etiquetas generados (del más reciente al más antiguo). */
  pdfs: readonly ArchivoCoordinacion[];
  editable: boolean;
}) {
  const total = datos.piezasDeclaradas;
  const [desde, setDesde] = React.useState("1");
  const [hasta, setHasta] = React.useState(total > 0 ? String(total) : "");
  const { generar, generando } = useEtiquetasBodega(embarqueId, archivos.recargar);
  const faltan = requisitosEtiquetas(datos);
  const rango = rangoEtiquetas(desde, hasta, total);
  const id = `etiquetas-${embarqueId}`;

  return (
    <div className="space-y-2 rounded-md border p-3">
      <p className="text-sm font-medium">Etiquetas de la carga</p>
      {editable ? (
        <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
          <Field>
            <FieldLabel htmlFor={`${id}-desde`}>Desde bulto</FieldLabel>
            <Input
              id={`${id}-desde`}
              type="number"
              min={1}
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-hasta`}>Hasta bulto</FieldLabel>
            <Input
              id={`${id}-hasta`}
              type="number"
              min={1}
              {...(total > 0 ? { max: total } : {})}
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
            />
          </Field>
          <Button
            type="button"
            className="col-span-2"
            disabled={rango == null || faltan.length > 0 || generando}
            onClick={() => {
              if (rango != null) generar(rango);
            }}
          >
            {generando ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Printer className="size-4" aria-hidden="true" />
            )}
            {pdfs.length > 0 ? "Generar de nuevo e imprimir" : "Generar e imprimir"}
          </Button>
        </div>
      ) : null}
      {editable && faltan.length > 0 ? (
        <AvisoReserva texto={`Para generar las etiquetas falta: ${faltan.join(", ")}.`} />
      ) : null}
      {editable && faltan.length === 0 && rango == null ? (
        <AvisoReserva texto={`Rango de bultos no válido: de 1 a ${total}.`} />
      ) : null}
      <ListaArchivos archivos={pdfs} acciones={archivos} />
    </div>
  );
}
