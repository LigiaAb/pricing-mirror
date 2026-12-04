import type { UseQueryOptions } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { mapEntidadContacto } from "@/features/entidades/api/mappers";
import type { EntidadContactoRaw } from "@/features/entidades/api/schemas";
import type { EntidadContactoResponse } from "@/features/entidades/api/types-api";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { contactoKeys } from "./contacto-query-keys";

export type { EntidadContacto, EntidadContactoResponse } from "@/features/entidades/api/types-api";

interface FetchParams {
  cod_tipo: number;
  entidadcontacto_id?: number;
  entidad_id?: number;
  cod_emp?: number;
  cod_cc?: number;
  nopagina?: number;
}

export function useFetchEntidadContacto(
  params: FetchParams,
  options?: Partial<UseQueryOptions<EntidadContactoResponse>>,
) {
  return useQuery<EntidadContactoResponse>({
    queryKey: contactoKeys.lista(params),
    queryFn: async () => {
      const { cod_tipo, entidadcontacto_id, entidad_id, cod_emp, cod_cc, nopagina } = params;
      const response = await api.get<Record<string, unknown>>(
        "/api/appweb/lista-entidad-contacto",
        {
          params: {
            cod_tipo,
            ...(entidadcontacto_id && { entidadcontacto_id }),
            ...(entidad_id && { entidad_id }),
            ...(cod_emp && { cod_emp }),
            ...(cod_cc && { cod_cc }),
            ...(nopagina && { nopagina }),
          },
        },
      );

      const inner = response as {
        data?: {
          total_paginas?: number;
          total_registros?: number;
          data?: EntidadContactoRaw[];
        };
      };

      return {
        total_paginas: inner?.data?.total_paginas ?? 0,
        total_registros: inner?.data?.total_registros ?? 0,
        data: (inner?.data?.data ?? []).map(mapEntidadContacto),
      };
    },
    enabled: Boolean(params.cod_tipo),
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
