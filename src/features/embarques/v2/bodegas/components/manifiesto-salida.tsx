"use client";

import { Loader2, Printer } from "lucide-react";
import * as React from "react";
import { Button } from "@/shared/components/ui/button";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { Textarea } from "@/shared/components/ui/textarea";
import { AvisoReserva } from "../../operaciones/components/campos-reserva";
import { ListaArchivos } from "../../shared/components/archivos-actividad";
import type { useArchivosEmbarque } from "../../shared/hooks/use-archivos-embarque";
import type { ArchivoCoordinacion } from "../../shared/lib/archivos-actividad";
import { useManifiestoBodega } from "../hooks/use-manifiesto-bodega";
import { type DatosDespacho, requisitosManifiesto } from "../lib/despacho";

/* ==========================================================================
 * BODEGA 6.4 · MANIFIESTO DE SALIDA CON QR
 *
 * Observaciones (opcionales) → se genera el PDF del manifiesto en el navegador
 * (unidad de 6.2, guías y QR con todas ellas), se abre para imprimir y se sube
 * como archivo de la actividad. Los PDF generados se listan con «Ver» y
 * «Descargar» (también en la tab Archivos). En solo consulta, solo la lista.
 * ========================================================================== */

type Archivos = ReturnType<typeof useArchivosEmbarque>;

export function ManifiestoSalida({
  embarqueId,
  codFile,
  datos,
  archivos,
  pdfs,
  editable,
}: {
  embarqueId: number;
  codFile: string;
  datos: DatosDespacho;
  archivos: Archivos;
  /** PDF del manifiesto generados (del más reciente al más antiguo). */
  pdfs: readonly ArchivoCoordinacion[];
  editable: boolean;
}) {
  const [observaciones, setObservaciones] = React.useState("");
  const { generar, generando, cargando } = useManifiestoBodega(
    embarqueId,
    codFile,
    datos,
    archivos,
  );
  const faltan = requisitosManifiesto(datos);
  const id = `manifiesto-${embarqueId}`;

  return (
    <div className="space-y-2 rounded-md border p-3">
      <p className="text-sm font-medium">Manifiesto de salida</p>
      {editable ? (
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-4">
          <Field className="sm:col-span-3">
            <FieldLabel htmlFor={`${id}-observaciones`}>Observaciones del manifiesto</FieldLabel>
            <Textarea
              id={`${id}-observaciones`}
              rows={2}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
            />
          </Field>
          <Button
            type="button"
            disabled={faltan.length > 0 || generando || cargando}
            onClick={() => generar(observaciones.trim())}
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
        <AvisoReserva texto={`Para generar el manifiesto falta: ${faltan.join(", ")}.`} />
      ) : null}
      <ListaArchivos archivos={pdfs} acciones={archivos} />
    </div>
  );
}
