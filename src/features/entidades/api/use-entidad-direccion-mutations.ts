import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";

export function useInsertarEntidadDireccion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: async (payload) => {
      const respuesta = await api.post<ApiMutationResponse>(
        "/api/appweb/insertar-entidad-direccion",
        payload,
      );
      exigirExitoDeMutacion(respuesta, "No se pudo guardar la dirección");
      return respuesta;
    },
    meta: { successMessage: "Dirección guardada correctamente." },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["entidades-direccion"] }),
        queryClient.invalidateQueries({ queryKey: ["entidad-direcciones-kb"] }),
      ]),
  });
}

export function useActualizarEntidadDireccion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: async (payload) => {
      const respuesta = await api.post<ApiMutationResponse>(
        "/api/appweb/actualizar-entidad-direccion",
        payload,
      );
      exigirExitoDeMutacion(respuesta, "No se pudo actualizar la dirección");
      return respuesta;
    },
    meta: { successMessage: "Dirección actualizada correctamente." },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["entidades-direccion"] }),
        queryClient.invalidateQueries({ queryKey: ["entidad-direcciones-kb"] }),
      ]),
  });
}

export function useEliminarEntidadDireccion() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/eliminar-entidad-direccion", payload),
    meta: { successMessage: "Dirección eliminada correctamente." },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["entidades-direccion"] }),
        queryClient.invalidateQueries({ queryKey: ["entidad-direcciones-kb"] }),
      ]),
  });
}
