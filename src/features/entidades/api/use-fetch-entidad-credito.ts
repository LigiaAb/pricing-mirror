import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { mapEntidadCredito } from "@/features/entidades/api/mappers";
import { entidadCreditoRawSchema } from "@/features/entidades/api/schemas";
import type { EntidadCredito } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

export type { EntidadCredito } from "@/features/entidades/api/types-api";

export function useFetchEntidadCredito(
  filters: Record<string, unknown> = {},
  options?: Partial<UseQueryOptions<EntidadCredito[]>>,
) {
  return useQuery<EntidadCredito[]>({
    queryKey: ["entidad-credito", filters],
    queryFn: async () => {
      const response = await api.get<unknown>("/api/appweb/lista-entidad-credito", {
        params: filters,
      });
      return parseEnvelope(response, entidadCreditoRawSchema, "useFetchEntidadCredito").map(
        mapEntidadCredito,
      );
    },
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
