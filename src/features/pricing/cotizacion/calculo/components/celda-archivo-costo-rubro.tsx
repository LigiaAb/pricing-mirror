"use client";

import { FileText } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { TableCell, TableHead } from "@/shared/components/ui/table";
import {
  ACCEPT_ARCHIVO_COSTO_RUBRO,
  type ControlArchivosCostoRubro,
  claveArchivoCostoRubro,
} from "../lib/archivos-costo-rubro";
import { esMetodoCostoPorcentaje } from "../lib/rubros-manuales";
import type { Id, Registro } from "../lib/tipos";

/** Encabezado de la columna «Archivo» (#653). */
export function EncabezadoArchivoCostoRubro() {
  return <TableHead className="min-w-[180px]">Archivo</TableHead>;
}

/**
 * Archivo de respaldo de un rubro Costo por porcentaje (#653).
 * Edición: input obligatorio solo en esos rubros. Lectura: abre el archivo guardado.
 */
export function CeldaArchivoCostoRubro({
  item,
  lectura,
  control,
}: {
  item: Registro & { value?: Id | null; cod_detallerubro?: Id | null };
  lectura: boolean;
  control: ControlArchivosCostoRubro;
}) {
  if (lectura) {
    const guardado =
      item.cod_detallerubro == null ? undefined : control.guardados[String(item.cod_detallerubro)];

    return (
      <TableCell>
        {guardado ? (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0"
            onClick={() => control.ver(guardado)}
          >
            <FileText className="size-4" />
            Ver archivo
          </Button>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
    );
  }

  if (!esMetodoCostoPorcentaje(item)) {
    return (
      <TableCell>
        <span className="text-muted-foreground">—</span>
      </TableCell>
    );
  }

  const clave = claveArchivoCostoRubro(item.value);
  const archivo = control.archivos[clave];
  const id = `archivo-costo-rubro-${clave}`;

  return (
    <TableCell>
      <div className="grid max-w-[220px] gap-1">
        <label htmlFor={id} className="sr-only">
          Archivo de respaldo del costo
        </label>

        <input
          id={id}
          type="file"
          accept={ACCEPT_ARCHIVO_COSTO_RUBRO}
          className="file:bg-primary file:text-primary-foreground border-input bg-background w-full rounded-md border text-xs file:mr-2 file:border-0 file:px-2 file:py-1"
          onChange={(event) => control.cambiar(clave, event.target.files?.[0] ?? null)}
        />

        {archivo ? (
          <p className="truncate text-xs text-muted-foreground">{archivo.name}</p>
        ) : (
          <p className="text-xs text-destructive">Requerido para guardar.</p>
        )}
      </div>
    </TableCell>
  );
}
