import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

export function useInsertarEntidadPais() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/insertar-entidad-paises", payload),
    meta: { successMessage: "País guardado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-paises"] });
    },
  });
}

export function useActualizarEntidadPais() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad-paises", payload),
    meta: { successMessage: "País actualizado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-paises"] });
    },
  });
}

export function useEliminarEntidadPais() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad-paises", payload),
    meta: { successMessage: "País eliminado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-paises"] });
    },
  });
}
