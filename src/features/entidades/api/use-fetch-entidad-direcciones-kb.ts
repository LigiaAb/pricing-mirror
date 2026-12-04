import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { mapEntidadDireccionKb } from "@/features/entidades/api/mappers";
import { entidadDireccionKbRawSchema } from "@/features/entidades/api/schemas";
import type { EntidadDireccionKb } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

export type { EntidadDireccionKb } from "@/features/entidades/api/types-api";

export function useFetchEntidadDireccionesKb(
  filters: Record<string, unknown> = {},
  options?: Partial<UseQueryOptions<EntidadDireccionKb[]>>,
) {
  return useQuery<EntidadDireccionKb[]>({
    queryKey: ["entidad-direcciones-kb", filters],
    queryFn: async () => {
      const response = await api.get("/api/appweb/lista-direccionKb-oracle", { params: filters });
      return parseEnvelope(
        response,
        entidadDireccionKbRawSchema,
        "useFetchEntidadDireccionesKb",
      ).map((item) => mapEntidadDireccionKb(item));
    },
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
