import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

export function useInsertarEntidadImpuesto() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/insertar-entidad-impuesto", payload),
    meta: { successMessage: "Impuesto guardado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-impuesto"] });
    },
  });
}

export function useActualizarEntidadImpuesto() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad-impuesto", payload),
    meta: { successMessage: "Impuesto actualizado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-impuesto"] });
    },
  });
}

export function useEliminarEntidadImpuesto() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/eliminar-entidad-impuesto", payload),
    meta: { successMessage: "Impuesto eliminado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-impuesto"] });
    },
  });
}
