"use client";

import { useCallback, useMemo } from "react";
import type { AccionesDocumentos } from "../../components/instrucciones/documentos-area";
import {
  type DocumentoServidor,
  type DocumentosSubidos,
  subidosDesdeServidor,
} from "../../lib/instrucciones/documentos";

type Mutar = (variables: Record<string, unknown>) => Promise<unknown>;

/**
 * Documentos de la carta (#385) con los mismos pasos que el módulo actual
 * (`use-documentos-coordinacion.ts` del operador y `documentos-publicas.tsx`
 * del cliente): guardar = subir el archivo → crear el documento de la
 * coordinación (o actualizarlo, si ese tipo ya está en servidor) → releer;
 * «Ver PDF» recupera el archivo y lo abre. Cada vista pasa sus endpoints
 * (privados o públicos con el token del link): `shared` no elige la API.
 */
export function useAccionesDocumentos({
  publico,
  embarqueId,
  codFile,
  documentos,
  cargando,
  recargar,
  guardarArchivo,
  crearDocumento,
  actualizarDocumento,
  recuperarArchivo,
}: {
  /** Endpoints públicos: el documento lleva `tipo_documento` y el archivo no lleva `ubicacion` (como v1). */
  publico: boolean;
  embarqueId: number | null;
  codFile: string;
  documentos: readonly DocumentoServidor[] | undefined;
  cargando: boolean;
  recargar: () => Promise<unknown>;
  guardarArchivo: Mutar;
  crearDocumento: Mutar;
  actualizarDocumento: Mutar;
  recuperarArchivo: (variables: { ruta_archivo: string }) => Promise<unknown>;
}): { subidos: DocumentosSubidos; acciones: AccionesDocumentos } {
  const subidos = useMemo(() => subidosDesdeServidor(documentos ?? []), [documentos]);

  const guardar = useCallback<AccionesDocumentos["guardar"]>(
    async (doc, archivo, descripcion) => {
      const ruta = await guardarArchivo({
        archivo,
        tipo_documento: "coordinaciones",
        ...(publico ? {} : { ubicacion: "coordinaciones" }),
        embarque_id: embarqueId,
        cod_file: codFile,
        descripcion: descripcion || undefined,
      });
      const payload = {
        embarque_id: embarqueId ?? 0,
        cod_tipo_documento: doc.tipoDocumentoId,
        ubicacion: "coordinaciones",
        ...(publico ? { tipo_documento: "coordinaciones" } : {}),
        url_archivo: String(ruta ?? ""),
        descripcion: descripcion || null,
        estado_cod: 1,
      };
      const enServidor = subidos[doc.key]?.documentoIdCoord;
      if (enServidor == null) {
        await crearDocumento(payload);
      } else {
        await actualizarDocumento({ documento_id_coord: enServidor, ...payload });
      }
      await recargar();
    },
    [
      publico,
      embarqueId,
      codFile,
      subidos,
      guardarArchivo,
      crearDocumento,
      actualizarDocumento,
      recargar,
    ],
  );

  const ver = useCallback<AccionesDocumentos["ver"]>(
    async (urlArchivo) => {
      if (urlArchivo === "") return;
      const blob = await recuperarArchivo({ ruta_archivo: urlArchivo });
      if (blob instanceof Blob) window.open(URL.createObjectURL(blob), "_blank");
    },
    [recuperarArchivo],
  );

  const acciones = useMemo<AccionesDocumentos>(
    () => ({ guardar, ver, recargar, cargando }),
    [guardar, ver, recargar, cargando],
  );
  return { subidos, acciones };
}
