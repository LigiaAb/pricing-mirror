import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { mapEntidadConfiguracion } from "@/features/entidades/api/mappers";
import { entidadConfiguracionRawSchema } from "@/features/entidades/api/schemas";
import type { EntidadConfiguracion } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

export type { EntidadConfiguracion } from "@/features/entidades/api/types-api";

export function useFetchEntidadConfiguracion(
  filters: Record<string, unknown> = {},
  options?: Partial<UseQueryOptions<EntidadConfiguracion[]>>,
) {
  return useQuery<EntidadConfiguracion[]>({
    queryKey: ["entidad-configuracion", filters],
    queryFn: async () => {
      const response = await api.get<unknown>("/api/appweb/lista-entidad-configuracion", {
        params: filters,
      });
      return parseEnvelope(
        response,
        entidadConfiguracionRawSchema,
        "useFetchEntidadConfiguracion",
      ).map(mapEntidadConfiguracion);
    },
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
