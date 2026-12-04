import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

/**
 * Configuración "moneda FEL": además de la fila de configuración, el backend
 * necesita sincronizar la moneda en Oracle (paridad con el legacy).
 */
export const CONFIGURACION_MONEDA_FEL = 14;

function esMonedaFel(payload: Record<string, unknown>) {
  return Number(payload.configuracion_id) === CONFIGURACION_MONEDA_FEL;
}

export function useInsertarEntidadConfiguracion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: async (payload) => {
      const respuesta = await api.post<ApiMutationResponse>(
        "/api/appweb/insertar-entidad-configuracion",
        payload,
      );
      if (esMonedaFel(payload)) {
        await api.get("/api/appweb/procesar-monedafel-oracle", {
          params: { entidad_id: payload.entidad_id },
        });
      }
      return respuesta;
    },
    meta: { successMessage: "Configuración guardada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-configuracion"] });
    },
  });
}

export function useActualizarEntidadConfiguracion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad-configuracion", payload),
    meta: { successMessage: "Configuración actualizada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-configuracion"] });
    },
  });
}

export function useEliminarEntidadConfiguracion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: async (payload) => {
      if (esMonedaFel(payload)) {
        await api.post("/api/appweb/eliminar-monedafel-oracle", {
          entidad_id: payload.entidad_id,
          entidadconfiguracion_id: payload.entidadconfiguracion_id,
        });
      }
      return api.post<ApiMutationResponse>("/api/appweb/eliminar-entidad-configuracion", payload);
    },
    meta: { successMessage: "Configuración eliminada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-configuracion"] });
    },
  });
}
