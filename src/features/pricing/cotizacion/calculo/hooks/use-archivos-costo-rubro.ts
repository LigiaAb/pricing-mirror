"use client";

import * as React from "react";
import { toast } from "sonner";

import { recuperarArchivoCotizacion, useDocumentosCostoRubro } from "../api/documentos-costo-rubro";
import {
  type ArchivosCostoRubro,
  type ControlArchivosCostoRubro,
  cambiarArchivoCostoRubro,
  type DocumentoCostoRubro,
} from "../lib/archivos-costo-rubro";
import type { Id } from "../lib/tipos";

/**
 * Archivo de respaldo por rubro con Costo por porcentaje (#653): archivos elegidos en la
 * versión en edición y documentos ya guardados de la versión abierta.
 */
export function useArchivosCostoRubro({
  codCotizacionCabecera,
  codCotizacionDetalle,
}: {
  codCotizacionCabecera?: Id | null | undefined;
  codCotizacionDetalle?: Id | null | undefined;
}) {
  const [archivos, setArchivos] = React.useState<ArchivosCostoRubro>({});

  const documentos = useDocumentosCostoRubro({ codCotizacionCabecera, codCotizacionDetalle });

  const cambiar = React.useCallback((clave: string, archivo: File | null) => {
    setArchivos((actuales) => cambiarArchivoCostoRubro(actuales, clave, archivo));
  }, []);

  const limpiar = React.useCallback(() => setArchivos({}), []);

  const ver = React.useCallback(async (documento: DocumentoCostoRubro) => {
    // Se abre antes del await para que el navegador no la bloquee como ventana emergente.
    const ventana = window.open("", "_blank");

    try {
      const blob = await recuperarArchivoCotizacion(documento.urlDocumento);
      const url = URL.createObjectURL(blob);

      if (ventana) {
        ventana.location.href = url;
      } else {
        window.location.assign(url);
      }
    } catch (error) {
      ventana?.close();
      toast.error(error instanceof Error ? error.message : "No fue posible abrir el archivo.");
    }
  }, []);

  const control = React.useMemo<ControlArchivosCostoRubro>(
    () => ({
      archivos,
      cambiar,
      guardados: documentos.data ?? {},
      ver: (documento) => {
        void ver(documento);
      },
    }),
    [archivos, cambiar, documentos.data, ver],
  );

  return { archivos, control, limpiar };
}
