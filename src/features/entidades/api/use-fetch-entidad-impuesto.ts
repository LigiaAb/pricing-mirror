import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { mapEntidadImpuesto } from "@/features/entidades/api/mappers";
import { entidadImpuestoRawSchema } from "@/features/entidades/api/schemas";
import type { EntidadImpuesto } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

export type { EntidadImpuesto } from "@/features/entidades/api/types-api";

export function useFetchEntidadImpuesto(
  filters: Record<string, unknown> = {},
  options?: Partial<UseQueryOptions<EntidadImpuesto[]>>,
) {
  return useQuery<EntidadImpuesto[]>({
    queryKey: ["entidad-impuesto", filters],
    queryFn: async () => {
      const response = await api.get<unknown>("/api/appweb/lista-entidad-impuesto", {
        params: filters,
      });
      return parseEnvelope(response, entidadImpuestoRawSchema, "useFetchEntidadImpuesto").map(
        mapEntidadImpuesto,
      );
    },
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
