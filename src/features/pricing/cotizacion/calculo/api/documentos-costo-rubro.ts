import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { CACHE_DYNAMIC } from "@/shared/api/cache";
import { http } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";
import { zId } from "@/shared/lib/zod-scalars";

import type { DocumentosCostoRubro } from "../lib/archivos-costo-rubro";
import type { Id } from "../lib/tipos";

/*
 * Archivo de respaldo por rubro con Costo por porcentaje (#653).
 * Back: `cargar_archivo_costo_rubro` y `listar_cotizacion_documentos`
 * (`COTIZACION_DOCUMENTOS.COTDETRUB_ID`).
 */

const documentoCotizacionSchema = z
  .object({
    COTDETRUB_ID: zId.nullable().optional(),
    COTIZACION_URL_DOCUMENTO: z.string().nullable().optional(),
  })
  .passthrough();

const archivoCargadoSchema = z
  .object({
    success: z.boolean().optional(),
    mensaje: z.string().optional(),
    error: z.string().optional(),
  })
  .passthrough();

export const DOCUMENTOS_COSTO_RUBRO_QUERY_KEY = ["pricing", "cotizacion", "documentos-costo-rubro"];

export async function cargarArchivoCostoRubro({
  codDetalleRubro,
  archivo,
}: {
  codDetalleRubro: Id;
  archivo: File;
}) {
  const formData = new FormData();

  formData.append("cod_detallerubro", String(codDetalleRubro));

  formData.append("archivo", archivo);

  const response = await http.post<unknown>("/api/appweb/cargar-archivo-costo-rubro", formData);
  const source =
    response && typeof response === "object" && "data" in response ? response.data : response;
  const parsed = archivoCargadoSchema.safeParse(source);

  // El back responde 200 con `success: false` si no pudo subir o registrar el archivo.
  if (parsed.success && parsed.data.success === false) {
    const detalle = parsed.data.mensaje ?? parsed.data.error ?? null;
    throw new Error(
      `No se pudo subir el archivo de ${archivo.name}${detalle ? `: ${detalle}` : "."}`,
    );
  }
}

export async function listarDocumentosCostoRubro({
  codCotizacionCabecera,
  codCotizacionDetalle,
}: {
  codCotizacionCabecera: Id;
  codCotizacionDetalle: Id;
}): Promise<DocumentosCostoRubro> {
  const documentos = parseEnvelope(
    await http.get<unknown>("/api/appweb/lista-cotizacion-documentos", {
      params: {
        cod_cotizacion_cabecera: codCotizacionCabecera,
        cod_cotizaciondetalle: codCotizacionDetalle,
      },
      cache: "no-store",
    }),
    documentoCotizacionSchema,
    "lista-cotizacion-documentos",
  );

  const resultado: DocumentosCostoRubro = {};

  for (const documento of documentos) {
    const codDetalleRubro = documento.COTDETRUB_ID;
    const urlDocumento = documento.COTIZACION_URL_DOCUMENTO;

    if (codDetalleRubro == null || !urlDocumento) continue;

    resultado[String(codDetalleRubro)] = { codDetalleRubro: String(codDetalleRubro), urlDocumento };
  }

  return resultado;
}

export const documentosCostoRubroOptions = ({
  codCotizacionCabecera,
  codCotizacionDetalle,
}: {
  codCotizacionCabecera?: Id | null | undefined;
  codCotizacionDetalle?: Id | null | undefined;
}) =>
  queryOptions({
    queryKey: [...DOCUMENTOS_COSTO_RUBRO_QUERY_KEY, codCotizacionCabecera, codCotizacionDetalle],

    queryFn: () => {
      if (codCotizacionCabecera == null || codCotizacionDetalle == null) {
        return Promise.resolve<DocumentosCostoRubro>({});
      }

      return listarDocumentosCostoRubro({ codCotizacionCabecera, codCotizacionDetalle });
    },

    enabled:
      codCotizacionCabecera != null &&
      codCotizacionDetalle != null &&
      Number(codCotizacionDetalle) !== 0,

    ...CACHE_DYNAMIC,
  });

/** Documentos guardados de una versión (solo versiones ya guardadas). */
export function useDocumentosCostoRubro(params: {
  codCotizacionCabecera?: Id | null | undefined;
  codCotizacionDetalle?: Id | null | undefined;
}) {
  return useQuery(documentosCostoRubroOptions(params));
}

/** Descarga un archivo guardado (PDF o imagen) por su ruta en el SFTP. */
export async function recuperarArchivoCotizacion(rutaArchivo: string) {
  const response = await fetch("/api/proxy/api/appweb/recuperar-archivo", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ruta_archivo: rutaArchivo,
    }),
  });

  if (!response.ok) {
    throw new Error(`No fue posible recuperar el archivo (${response.status}).`);
  }

  return response.blob();
}
