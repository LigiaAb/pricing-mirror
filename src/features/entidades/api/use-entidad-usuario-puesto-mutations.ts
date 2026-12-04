import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

export function useInsertarUsuarioPuestoCliente() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, { entidadrol_id: number; cod_puesto: number }>({
    mutationFn: async (payload) => {
      const respuesta = await api.post<ApiMutationResponse>(
        "/api/appweb/insertar-usuario-puesto-cliente",
        payload,
      );

      if (!respuesta.data.success) {
        throw new Error(
          respuesta.data.mensaje ?? respuesta.data.message ?? "No fue posible asignar el puesto.",
        );
      }

      return respuesta;
    },
    meta: { successMessage: "Puesto asignado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-usuario"] });
    },
  });
}
