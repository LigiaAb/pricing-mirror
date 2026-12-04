import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

export function useInsertarEntidadRelacion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/insertar-entidad-relacion", payload),
    meta: { successMessage: "Relación guardada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-relaciones"] });
    },
  });
}

export function useActualizarEntidadRelacion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad-relacion", payload),
    meta: { successMessage: "Relación actualizada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-relaciones"] });
    },
  });
}

export function useEliminarEntidadRelacion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/eliminar-entidad-relacion", payload),
    meta: { successMessage: "Relación eliminada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-relaciones"] });
    },
  });
}
