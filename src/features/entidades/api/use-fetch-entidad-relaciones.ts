import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { mapEntidadRelacion } from "@/features/entidades/api/mappers";
import { entidadRelacionRawSchema } from "@/features/entidades/api/schemas";
import type { EntidadRelacion } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

export type { EntidadRelacion } from "@/features/entidades/api/types-api";

type Filters = {
  entidad_id?: number;
  cod_estado?: number;
  [key: string]: unknown;
};

export function useFetchEntidadRelaciones(
  filters: Filters = {},
  options?: Partial<UseQueryOptions<EntidadRelacion[]>>,
) {
  return useQuery<EntidadRelacion[]>({
    queryKey: ["entidad-relaciones", filters],
    queryFn: async () => {
      const response = await api.get<unknown>("/api/appweb/lista-entidad-relacion", {
        params: filters,
      });
      return parseEnvelope(response, entidadRelacionRawSchema, "useFetchEntidadRelaciones").map(
        mapEntidadRelacion,
      );
    },
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
