import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

export function useToggleWarningCliente() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, number>({
    mutationFn: (cod_entidad) =>
      api.post<ApiMutationResponse>("/api/appweb/warning-cliente", { cod_entidad }),
    meta: { successMessage: "Warning actualizado correctamente." },
    onSettled: (_data, _error, cod_entidad) => {
      queryClient.invalidateQueries({ queryKey: ["entidad", cod_entidad] });
    },
  });
}
