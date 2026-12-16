"use client";

import { useMutation } from "@tanstack/react-query";
import { useMemo } from "react";
import { useGuardarArchivo, useRecuperarArchivo } from "@/features/archivos";
import {
  useCoordinacionDocumentos,
  useCreateCoordinacionDocumento,
} from "@/features/coordinaciones";
import { assertOk } from "@/features/embarques/lib/commit-engine/helpers";
import {
  archivosDesdeServidor,
  type DocumentoCoordinacion,
  descripcionArchivo,
} from "../lib/archivos-actividad";
import { useTiposDocumento } from "./use-tipos-documento";

const UBICACION = "coordinaciones";

/** Campo de la actividad en que se suben los archivos y su tipo de documento (nombre, `tipoDeCampo`). */
export type DestinoArchivos = { actividad: string; campo: string; tipo: string };

/**
 * Archivos del embarque (ver `lib/archivos-actividad.ts`):
 * - `archivos`: todos los documentos de la coordinación con ruta.
 * - `subir`: sube los archivos de un campo de una actividad (uno por uno: subir
 *   el archivo → crear el documento con el tipo del campo, por nombre) y relee;
 *   un solo toast.
 * - `ver` / `descargar`: recuperan el archivo del servidor.
 * La consulta es la misma que la de los documentos de Instrucciones (React Query).
 */
export function useArchivosEmbarque(embarqueId: number | null, codFile: string) {
  const { data, isLoading, isFetching, refetch } = useCoordinacionDocumentos(embarqueId);
  const { mutateAsync: guardarArchivo } = useGuardarArchivo();
  const { mutateAsync: crearDocumento } = useCreateCoordinacionDocumento();
  const { mutateAsync: recuperarArchivo } = useRecuperarArchivo();
  const { idDe } = useTiposDocumento(false);

  const archivos = useMemo(
    () => archivosDesdeServidor((data ?? []) as readonly DocumentoCoordinacion[]),
    [data],
  );

  const subida = useMutation({
    mutationFn: async ({ destino, lista }: { destino: DestinoArchivos; lista: File[] }) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      const codTipoDocumento = await idDe(destino.tipo);
      for (const archivo of lista) {
        const descripcion = descripcionArchivo(destino.actividad, destino.campo, archivo.name);
        const ruta = await guardarArchivo({
          archivo,
          tipo_documento: UBICACION,
          ubicacion: UBICACION,
          embarque_id: embarqueId,
          cod_file: codFile,
          descripcion,
        });
        // HTTP 200 con `success: false` = no se guardó: error con toast.
        assertOk(
          await crearDocumento({
            embarque_id: embarqueId,
            cod_tipo_documento: codTipoDocumento,
            ubicacion: UBICACION,
            url_archivo: String(ruta ?? ""),
            descripcion,
            estado_cod: 1,
          }),
          `guardar «${archivo.name}»`,
        );
      }
      await refetch();
    },
    meta: { successMessage: "Archivos guardados" },
  });

  const recuperar = async (urlArchivo: string): Promise<Blob> => {
    const blob: unknown = await recuperarArchivo({ ruta_archivo: urlArchivo });
    if (!(blob instanceof Blob)) throw new Error("No se pudo recuperar el archivo.");
    return blob;
  };

  // Sin mensaje de éxito: solo abren o descargan (el error sí lleva toast).
  const ver = useMutation({
    mutationFn: async (urlArchivo: string) => {
      window.open(URL.createObjectURL(await recuperar(urlArchivo)), "_blank");
    },
  });
  const descargar = useMutation({
    mutationFn: async ({ urlArchivo, nombre }: { urlArchivo: string; nombre: string }) => {
      const url = URL.createObjectURL(await recuperar(urlArchivo));
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = nombre;
      enlace.click();
      URL.revokeObjectURL(url);
    },
  });

  return {
    archivos,
    cargando: Boolean(isLoading || isFetching),
    /** Relee los documentos (ej. tras generar uno en el back, como las etiquetas de 6.3). */
    recargar: async () => {
      await refetch();
    },
    subir: (destino: DestinoArchivos, lista: File[]) => subida.mutate({ destino, lista }),
    /** Campo en que se están subiendo archivos, o null. */
    subiendo: subida.isPending ? (subida.variables?.destino ?? null) : null,
    ver: (urlArchivo: string) => ver.mutate(urlArchivo),
    descargar: (urlArchivo: string, nombre: string) => descargar.mutate({ urlArchivo, nombre }),
  };
}
