import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";
import { contactoKeys } from "./contacto-query-keys";

export function useInsertarEntidadContacto() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/insertar-entidad-contacto", payload),
    meta: { successMessage: "Contacto guardado correctamente." },
    onSettled: () => queryClient.invalidateQueries({ queryKey: contactoKeys.all }),
  });
}

export function useActualizarEntidadContacto() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad-contacto", payload),
    meta: { successMessage: "Contacto actualizado correctamente." },
    onSettled: () => queryClient.invalidateQueries({ queryKey: contactoKeys.all }),
  });
}

export function useEliminarEntidadContacto() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: async (payload) => {
      const response = await api.post<ApiMutationResponse>(
        "/api/appweb/eliminar-entidad-contacto",
        payload,
      );
      if (response.data.success === false) {
        throw new Error(
          response.data.error ??
            response.data.mensaje ??
            response.data.message ??
            "No se pudo eliminar el contacto.",
        );
      }
      return response;
    },
    meta: { successMessage: "Contacto eliminado correctamente." },
    onSettled: () => queryClient.invalidateQueries({ queryKey: contactoKeys.all }),
  });
}
