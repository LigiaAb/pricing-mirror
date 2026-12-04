import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

export function useInsertarEntidadUsuario() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: async (payload) => {
      const respuesta = await api.post<ApiMutationResponse>(
        "/api/appweb/insertar-entidad-usuario",
        payload,
      );

      if (!respuesta.data.success) {
        throw new Error(
          respuesta.data.mensaje ?? respuesta.data.message ?? "No fue posible crear el usuario.",
        );
      }

      return respuesta;
    },
    meta: { successMessage: "Usuario creado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-usuario"] });
    },
  });
}
