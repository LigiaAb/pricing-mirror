import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

interface EliminarEntidadDireccionKbPayload extends Record<string, unknown> {
  entidad_id: number;
  tipo_dire: string;
  corre_dire: string | number;
}

export function useEliminarEntidadDireccionKb() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, EliminarEntidadDireccionKbPayload>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/eliminar-direccionkb-oracle", payload),
    meta: { successMessage: "Dirección eliminada correctamente." },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["entidad-direcciones-kb"] }),
  });
}
