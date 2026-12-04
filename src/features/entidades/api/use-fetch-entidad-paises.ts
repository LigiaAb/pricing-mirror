import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { mapEntidadPais } from "@/features/entidades/api/mappers";
import { entidadPaisRawSchema } from "@/features/entidades/api/schemas";
import type { EntidadPais } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

export type { EntidadPais } from "@/features/entidades/api/types-api";

export function useFetchEntidadPaises(
  filters: Record<string, unknown> = {},
  options?: Partial<UseQueryOptions<EntidadPais[]>>,
) {
  return useQuery<EntidadPais[]>({
    queryKey: ["entidad-paises", filters],
    queryFn: async () => {
      const response = await api.get<unknown>("/api/appweb/lista-entidad-paises", {
        params: filters,
      });
      return parseEnvelope(response, entidadPaisRawSchema, "useFetchEntidadPaises").map(
        mapEntidadPais,
      );
    },
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
