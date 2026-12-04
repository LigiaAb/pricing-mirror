import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

export function useInsertarEntidadIdentificacion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/insertar-entidad-identificacion", payload),
    meta: { successMessage: "Identificación guardada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-identificaciones"] });
    },
  });
}

export function useActualizarEntidadIdentificacion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad-identificacion", payload),
    meta: { successMessage: "Identificación actualizada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-identificaciones"] });
    },
  });
}

export function useEliminarEntidadIdentificacion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/eliminar-entidad-identificacion", payload),
    meta: { successMessage: "Identificación eliminada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-identificaciones"] });
    },
  });
}
