import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { mapEntidadNombre } from "@/features/entidades/api/mappers";
import { entidadNombreRawSchema } from "@/features/entidades/api/schemas";
import type { EntidadNombre } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

export type { EntidadNombre } from "@/features/entidades/api/types-api";

export function useFetchEntidadNombres(
  filters: Record<string, unknown> = {},
  options?: Partial<UseQueryOptions<EntidadNombre[]>>,
) {
  return useQuery<EntidadNombre[]>({
    queryKey: ["entidad-nombres", filters],
    queryFn: async () => {
      const response = await api.get<unknown>("/api/appweb/lista-entidad-nombres", {
        params: filters,
      });
      return parseEnvelope(response, entidadNombreRawSchema, "useFetchEntidadNombres").map(
        mapEntidadNombre,
      );
    },
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
