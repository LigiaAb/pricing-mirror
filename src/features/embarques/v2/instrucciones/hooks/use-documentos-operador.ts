"use client";

import { useGuardarArchivo, useRecuperarArchivo } from "@/features/archivos";
import {
  useCoordinacionDocumentos,
  useCreateCoordinacionDocumento,
  useUpdateCoordinacionDocumento,
} from "@/features/coordinaciones";
import { useAccionesDocumentos } from "../../shared/hooks/instrucciones/use-acciones-documentos";

/**
 * Documentos de la carta en la vista del operador (#385): los de la
 * coordinación con los endpoints privados, como `use-documentos-coordinacion.ts`
 * del módulo actual.
 */
export function useDocumentosOperador(embarqueId: number | null, codFile: string) {
  const { data, isLoading, isFetching, refetch } = useCoordinacionDocumentos(embarqueId);
  const { mutateAsync: guardarArchivo } = useGuardarArchivo();
  const { mutateAsync: crearDocumento } = useCreateCoordinacionDocumento();
  const { mutateAsync: actualizarDocumento } = useUpdateCoordinacionDocumento();
  const { mutateAsync: recuperarArchivo } = useRecuperarArchivo();
  return useAccionesDocumentos({
    publico: false,
    embarqueId,
    codFile,
    documentos: data,
    cargando: Boolean(isLoading || isFetching),
    recargar: refetch,
    guardarArchivo,
    crearDocumento,
    actualizarDocumento,
    recuperarArchivo,
  });
}
