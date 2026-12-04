import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

export function useInsertarEntidadCredito() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/insertar-entidad-credito", payload),
    meta: { successMessage: "Crédito guardado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-credito"] });
    },
  });
}

export function useActualizarEntidadCredito() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad-credito", payload),
    meta: { successMessage: "Crédito actualizado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-credito"] });
    },
  });
}

export function useEliminarEntidadCredito() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/eliminar-entidad-credito", payload),
    meta: { successMessage: "Crédito eliminado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-credito"] });
    },
  });
}
