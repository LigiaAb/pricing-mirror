"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { useListarMasterDisponiblesCoordinacion } from "@/features/coordinaciones";
import {
  useAsignarMasterCoordinacion,
  useAssignCorrelativoGuiaXCriterio,
  useFetchGuiasCoordinacion,
} from "@/features/correlativos";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import type { MasterDisponibleRow } from "../lib/guias";

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor).trim();

/**
 * Guías asignadas al embarque (HAWB y MAWB), con el mismo endpoint que el
 * detalle del módulo actual (`useFetchGuiasCoordinacion`). Vacías = sin asignar.
 */
export function useGuiasEmbarque(embarqueId: number | null) {
  const { data, isLoading, refetch } = useFetchGuiasCoordinacion(
    { embarque_id: Number(embarqueId) },
    { enabled: embarqueId != null },
  );
  const fila = (data as Record<string, unknown>[] | undefined)?.[0];
  return {
    hawb: texto(fila?.correlativoGuia),
    mawb: texto(fila?.correlativoGuiaMaster),
    cargando: embarqueId != null && isLoading,
    recargar: refetch,
  };
}

/**
 * Asignación de la HAWB (OPS 1.1) con el mismo endpoint que «Crear
 * coordinación» del módulo actual (`asignar-correlativo-guia-x-criterio`):
 * el backend toma el correlativo HAWB (aéreo consolidado o directo; courier no
 * lleva). Si el backend responde que ya tenía guía, solo se reconsulta. Después
 * verifica que quedó asignada. Un solo toast.
 */
export function useAsignacionHawb(embarque: { id: number; codFile: string } | null) {
  const embarqueId = embarque?.id ?? null;
  const codFile = embarque?.codFile ?? "";
  const guias = useGuiasEmbarque(embarqueId);
  const { recargar: recargarGuias } = guias;

  // Una acción = un toast: la mutación interna va en silencio.
  const { mutateAsync: asignarCorrelativo } = useAssignCorrelativoGuiaXCriterio({
    meta: { silent: true },
  });
  const { mutateAsync, isPending } = useMutation({
    mutationFn: async () => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      if (!codFile) throw new Error("No se encontró el código de file del embarque.");
      const respuesta = await asignarCorrelativo({ embarque_id: embarqueId, cod_file: codFile });
      // «Ya existe una guía asignada»: no es error, la verificación la muestra.
      const { data: guiasActualizadas } = await recargarGuias();
      const fila = (guiasActualizadas as Record<string, unknown>[] | undefined)?.[0];
      if (texto(fila?.correlativoGuia)) return;
      exigirExitoDeMutacion(respuesta, "Asignar HAWB");
      throw new Error("La HAWB no pudo confirmarse. Intente de nuevo.");
    },
    meta: { successMessage: "HAWB asignada" },
  });

  const asignar = useCallback(async () => {
    try {
      await mutateAsync();
    } catch {
      // El toast de error lo pone el QueryClient.
    }
  }, [mutateAsync]);

  return { ...guias, asignar, asignando: isPending };
}

/**
 * Asignación de la MAWB (OPS 1.2), igual que el paso 1 de «Seleccionar
 * destino» del módulo actual (`use-seleccionar-destino.ts`):
 *
 * - `masters`: masters abiertas para consolidar (solo si `conLista`).
 * - `asignar(numGuiaMaster?)`: con número, la master elegida (consolidado);
 *   sin número, el backend asigna una nueva (directo o «Nueva master»).
 *   Después verifica que quedó asignada. Un solo toast.
 */
export function useAsignacionMaster(
  embarque: { id: number; codFile: string } | null,
  conLista: boolean,
) {
  const embarqueId = embarque?.id ?? null;
  const codFile = embarque?.codFile ?? "";
  const guias = useGuiasEmbarque(embarqueId);
  const { recargar: recargarGuias } = guias;

  const {
    data: mastersData,
    isLoading: cargandoMasters,
    refetch: recargarMasters,
  } = useListarMasterDisponiblesCoordinacion(embarqueId ?? undefined, codFile, {
    enabled: embarqueId != null && conLista,
  });
  const masters = useMemo<MasterDisponibleRow[]>(
    () => (mastersData as MasterDisponibleRow[] | undefined) ?? [],
    [mastersData],
  );

  // Una acción = un toast: la mutación interna va en silencio.
  const { mutateAsync: asignarMaster } = useAsignarMasterCoordinacion({ meta: { silent: true } });
  const { mutateAsync, isPending } = useMutation({
    mutationFn: async (numGuiaMaster: string | undefined) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      const respuesta = await asignarMaster({
        embarque_id: embarqueId,
        cod_file: codFile,
        ...(numGuiaMaster ? { num_guia_master: numGuiaMaster } : {}),
      });
      exigirExitoDeMutacion(respuesta, "Asignar master");
      // Verificación de que la master quedó asignada (como el módulo actual).
      const { data: guiasActualizadas } = await recargarGuias();
      const fila = (guiasActualizadas as Record<string, unknown>[] | undefined)?.[0];
      if (!texto(fila?.correlativoGuiaMaster)) {
        throw new Error("La guía master no pudo confirmarse. Seleccione una guía válida.");
      }
    },
    meta: { successMessage: "Master asignada" },
  });

  const asignar = useCallback(
    async (numGuiaMaster?: string) => {
      try {
        await mutateAsync(numGuiaMaster);
      } catch {
        // El toast de error lo pone el QueryClient; la selección queda en pantalla.
        return;
      }
      if (conLista) void recargarMasters();
    },
    [mutateAsync, conLista, recargarMasters],
  );

  return { ...guias, masters, cargandoMasters, asignar, asignando: isPending };
}
