import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { mapEntidadBitacora } from "@/features/entidades/api/mappers";
import { entidadBitacoraRawSchema } from "@/features/entidades/api/schemas";
import type { EntidadBitacora } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

export type { EntidadBitacora } from "@/features/entidades/api/types-api";

export function useFetchEntidadBitacora(
  filters: Record<string, unknown> = {},
  options?: Partial<UseQueryOptions<EntidadBitacora[]>>,
) {
  return useQuery<EntidadBitacora[]>({
    queryKey: ["entidad-bitacora", filters],
    queryFn: async () => {
      const response = await api.get<unknown>("/api/appweb/lista-entidad-bitacora", {
        params: filters,
      });
      return parseEnvelope(response, entidadBitacoraRawSchema, "useFetchEntidadBitacora").map(
        mapEntidadBitacora,
      );
    },
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
