import type { UseQueryOptions } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { mapEntidadIdentificacion } from "@/features/entidades/api/mappers";
import type { EntidadIdentificacionRaw } from "@/features/entidades/api/schemas";
import type { EntidadIdentificacionResponse } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";

export type {
  EntidadIdentificacion,
  EntidadIdentificacionResponse,
} from "@/features/entidades/api/types-api";

interface FetchParams {
  cod_tipo: number;
  entidadidentificacion_id?: number;
  entidad_id?: number;
  nopagina?: number;
  cod_identificacion?: number;
  cod_estado?: number;
}

export function useFetchEntidadIdentificacion(
  params: FetchParams,
  options?: Partial<UseQueryOptions<EntidadIdentificacionResponse>>,
) {
  return useQuery<EntidadIdentificacionResponse>({
    queryKey: ["entidad-identificacion", params],
    queryFn: async () => {
      const {
        cod_tipo,
        entidadidentificacion_id,
        entidad_id,
        nopagina,
        cod_identificacion,
        cod_estado,
      } = params;
      const response = await api.get("/api/appweb/lista-entidad-identificacion", {
        params: {
          cod_tipo,
          ...(entidadidentificacion_id && { entidadidentificacion_id }),
          ...(entidad_id && { entidad_id }),
          ...(nopagina && { nopagina }),
          ...(cod_identificacion && { cod_identificacion }),
          ...(cod_estado != null && { cod_estado }),
        },
      });

      const body = response as {
        data?: {
          total_paginas?: number;
          total_registros?: number;
          data?: EntidadIdentificacionRaw[];
        };
      };

      return {
        total_paginas: body?.data?.total_paginas ?? 0,
        total_registros: body?.data?.total_registros ?? 0,
        data: (body?.data?.data ?? []).map(mapEntidadIdentificacion),
      };
    },
    enabled: Boolean(params.cod_tipo),
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
