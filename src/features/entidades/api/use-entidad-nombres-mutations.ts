import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

export function useInsertarEntidadNombre() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/insertar-entidad-nombres", payload),
    meta: { successMessage: "Nombre guardado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-nombres"] });
    },
  });
}

export function useActualizarEntidadNombre() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad-nombres", payload),
    meta: { successMessage: "Nombre actualizado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-nombres"] });
    },
  });
}

export function useEliminarEntidadNombre() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/eliminar-entidad-nombres", payload),
    meta: { successMessage: "Nombre eliminado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-nombres"] });
    },
  });
}
