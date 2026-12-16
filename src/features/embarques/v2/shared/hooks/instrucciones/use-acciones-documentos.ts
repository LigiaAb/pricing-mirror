"use client";

import { useCallback, useMemo } from "react";
import { assertOk } from "@/features/embarques/lib/commit-engine/helpers";
import type { AccionesDocumentos } from "../../components/instrucciones/documentos-area";
import {
  type DocumentoServidor,
  type DocumentosSubidos,
  subidosDesdeServidor,
} from "../../lib/instrucciones/documentos";
import { useTiposDocumento } from "../use-tipos-documento";

type Mutar = (variables: Record<string, unknown>) => Promise<unknown>;

/**
 * Documento de la coordinación que se crea o actualiza (mismos campos que v1).
 * Tipado aparte de `Mutar`: los hooks de `@/features/coordinaciones` piden su
 * payload (`CreateCoordinacionDocumentoPayload` / `UpdateCoordinacionDocumentoPayload`)
 * y no aceptan un `Record<string, unknown>`.
 */
type PayloadDocumento = {
  embarque_id: number;
  cod_tipo_documento: number;
  ubicacion: string;
  /** Solo en los endpoints públicos. */
  tipo_documento?: string;
  url_archivo: string;
  descripcion: string | null;
  estado_cod: number;
};

/**
 * Documentos de la carta (#385) con los mismos pasos que el módulo actual
 * (`use-documentos-coordinacion.ts` del operador y `documentos-publicas.tsx`
 * del cliente): guardar = subir el archivo → crear el documento de la
 * coordinación (o actualizarlo, si ese tipo ya está en servidor) → releer;
 * «Ver PDF» recupera el archivo y lo abre. Cada vista pasa sus endpoints
 * (privados o públicos con el token del link): `shared` no elige la API. El
 * tipo de documento va por nombre (`tipos-documento.ts`), con el catálogo
 * privado o público según `publico`.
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
  crearDocumento: (variables: PayloadDocumento) => Promise<unknown>;
  actualizarDocumento: (
    variables: PayloadDocumento & { documento_id_coord: number },
  ) => Promise<unknown>;
  recuperarArchivo: (variables: { ruta_archivo: string }) => Promise<unknown>;
}): { subidos: DocumentosSubidos; acciones: AccionesDocumentos } {
  const { tipos, idDe } = useTiposDocumento(publico);
  const subidos = useMemo(() => subidosDesdeServidor(documentos ?? [], tipos), [documentos, tipos]);

  const guardar = useCallback<AccionesDocumentos["guardar"]>(
    async (doc, archivo, descripcion) => {
      const codTipoDocumento = doc.tipoDocumentoId ?? (await idDe(doc.tipo));
      const ruta = await guardarArchivo({
        archivo,
        tipo_documento: "coordinaciones",
        ...(publico ? {} : { ubicacion: "coordinaciones" }),
        embarque_id: embarqueId,
        cod_file: codFile,
        descripcion: descripcion || undefined,
      });
      const payload: PayloadDocumento = {
        embarque_id: embarqueId ?? 0,
        cod_tipo_documento: codTipoDocumento,
        ubicacion: "coordinaciones",
        ...(publico ? { tipo_documento: "coordinaciones" } : {}),
        url_archivo: String(ruta ?? ""),
        descripcion: descripcion || null,
        estado_cod: 1,
      };
      const enServidor = subidos[doc.key]?.documentoIdCoord;
      // HTTP 200 con `success: false` = no se guardó: error (la tarjeta lo muestra).
      assertOk(
        enServidor == null
          ? await crearDocumento(payload)
          : await actualizarDocumento({ documento_id_coord: enServidor, ...payload }),
        `guardar «${doc.nombre}»`,
      );
      await recargar();
    },
    [
      publico,
      embarqueId,
      codFile,
      subidos,
      idDe,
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
