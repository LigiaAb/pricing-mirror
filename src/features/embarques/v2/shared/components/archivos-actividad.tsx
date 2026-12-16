"use client";

import { Download, Eye, FileText, Loader2 } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { formatearFechaHora } from "@/shared/lib/date";
import { useArchivosEmbarque } from "../hooks/use-archivos-embarque";
import { type ArchivoCoordinacion, archivosDeCampo, tipoDeCampo } from "../lib/archivos-actividad";
import type { CampoGestion } from "../lib/interacciones";
import { CampoArchivos } from "./campos";
import { Dato } from "./utils";

/* ==========================================================================
 * ARCHIVOS DE UNA ACTIVIDAD (CONECTADOS)
 *
 * Los campos `archivo` de la tarjeta con el embarque seleccionado: cada
 * archivo elegido se sube al momento como documento de la coordinación (ver
 * `lib/archivos-actividad.ts`) y se lista debajo con «Ver» y «Descargar».
 * También aparecen en la tab Archivos. En solo consulta, solo la lista.
 * ========================================================================== */

type Archivos = ReturnType<typeof useArchivosEmbarque>;

export function ListaArchivos({
  archivos,
  acciones,
}: {
  archivos: readonly ArchivoCoordinacion[];
  acciones: Pick<Archivos, "ver" | "descargar">;
}) {
  if (archivos.length === 0) {
    return <p className="text-xs text-muted-foreground">Sin archivos.</p>;
  }
  return (
    <ul className="space-y-1">
      {archivos.map((archivo) => (
        <li
          key={archivo.id}
          className="flex items-center gap-2 rounded-md border bg-muted/30 px-2 py-1 text-xs"
        >
          <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium" title={archivo.nombre}>
              {archivo.nombre}
            </span>
            <span className="block text-[11px] text-muted-foreground">
              {[archivo.usuario, formatearFechaHora(archivo.fecha)].filter(Boolean).join(" · ")}
            </span>
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7"
            title="Ver archivo"
            aria-label={`Ver ${archivo.nombre}`}
            onClick={() => acciones.ver(archivo.urlArchivo)}
          >
            <Eye className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7"
            title="Descargar archivo"
            aria-label={`Descargar ${archivo.nombre}`}
            onClick={() => acciones.descargar(archivo.urlArchivo, archivo.nombre)}
          >
            <Download className="size-4 text-primary" aria-hidden="true" />
          </Button>
        </li>
      ))}
    </ul>
  );
}

export function ArchivosActividad({
  actividad,
  campos,
  editable,
  embarqueId,
  codFile,
  idDe,
}: {
  /** Id de la actividad (`"CBX 7.3"`). */
  actividad: string;
  /** Campos `archivo` que se suben aquí (`camposArchivo`). */
  campos: readonly CampoGestion[];
  editable: boolean;
  embarqueId: number;
  codFile: string;
  /** Id del control de cada campo. */
  idDe: (campo: CampoGestion) => string;
}) {
  const archivos = useArchivosEmbarque(embarqueId, codFile);
  if (campos.length === 0) return null;

  return (
    <section className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Archivos de la actividad</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {campos.map((campo) => {
          const lista = archivosDeCampo(archivos.archivos, actividad, campo.label);
          const subiendo =
            archivos.subiendo?.actividad === actividad && archivos.subiendo.campo === campo.label;
          const contenido = archivos.cargando ? (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Consultando archivos…
            </p>
          ) : (
            <ListaArchivos archivos={lista} acciones={archivos} />
          );

          if (!editable) {
            return (
              <div key={campo.label} className="space-y-2">
                <Dato
                  label={campo.label}
                  valor={`${lista.length} ${lista.length === 1 ? "archivo" : "archivos"}`}
                />
                {contenido}
              </div>
            );
          }
          return (
            <CampoArchivos
              key={campo.label}
              id={idDe(campo)}
              label={campo.label}
              requerido={campo.requerido ?? false}
              soloLectura={archivos.subiendo != null}
              acepta={campo.acepta}
              onArchivos={(elegidos) =>
                archivos.subir(
                  { actividad, campo: campo.label, tipo: tipoDeCampo(campo) },
                  elegidos,
                )
              }
            >
              {subiendo ? (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Guardando…
                </p>
              ) : null}
              {contenido}
            </CampoArchivos>
          );
        })}
      </div>
    </section>
  );
}
