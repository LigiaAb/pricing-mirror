import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { mapEntidadDireccion } from "@/features/entidades/api/mappers";
import { entidadDireccionRawSchema } from "@/features/entidades/api/schemas";
import type { EntidadDireccion } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

export type { EntidadDireccion } from "@/features/entidades/api/types-api";

export function useFetchEntidadesDireccion(
  filters: Record<string, unknown> = {},
  options?: Partial<UseQueryOptions<EntidadDireccion[]>>,
) {
  return useQuery<EntidadDireccion[]>({
    queryKey: ["entidades-direccion", filters],
    queryFn: async () => {
      const response = await api.get("/api/appweb/lista-entidad-direccion", { params: filters });
      return parseEnvelope(response, entidadDireccionRawSchema, "useFetchEntidadesDireccion").map(
        (item) => mapEntidadDireccion(item),
      );
    },
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
