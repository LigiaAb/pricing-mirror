"use client";

import { useGuardarArchivoPublico, useRecuperarArchivoPublico } from "@/features/archivos";
import {
  useCoordinacionDocumentosPublico,
  useCreateCoordinacionDocumentoPublico,
  useUpdateCoordinacionDocumentoPublico,
} from "@/features/coordinaciones";
import { useAccionesDocumentos } from "../../../shared/hooks/instrucciones/use-acciones-documentos";

/**
 * Documentos de la carta en la vista del cliente (#385): los de la
 * coordinación con los endpoints públicos (token del link), como
 * `documentos-publicas.tsx` del módulo actual.
 */
export function useDocumentosCliente(embarqueId: number, codFile: string, tokenReady: boolean) {
  const { data, isLoading, isFetching, refetch } = useCoordinacionDocumentosPublico(
    tokenReady ? embarqueId : null,
  );
  const { mutateAsync: guardarArchivo } = useGuardarArchivoPublico();
  const { mutateAsync: crearDocumento } = useCreateCoordinacionDocumentoPublico();
  const { mutateAsync: actualizarDocumento } = useUpdateCoordinacionDocumentoPublico();
  const { mutateAsync: recuperarArchivo } = useRecuperarArchivoPublico();
  return useAccionesDocumentos({
    publico: true,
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
