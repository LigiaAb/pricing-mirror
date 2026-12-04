import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { entidadCriterioRawSchema } from "@/features/entidades/api/schemas";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

interface BusquedaEntidadParams {
  ref_busqueda: string | number;
  list_descripcion_tipo: string[];
  tipo_busqueda: string;
}

export interface EntidadCriterioResultado {
  codigo_entidad: string | number;
  entidad_id: string | number;
  entidadnombre_nombre: string;
  cod_tipo: string | number;
  tipo_desc: string;
  entidad_nombre: string;
  cod_tipo_identificacion: string | number;
  tipo_identificacion_desc: string;
}

interface BusquedaEntidadResponse {
  entidades: EntidadCriterioResultado[];
  list_cod_tipo: unknown[];
  success: boolean;
}

export function useBusquedaEntidadCriterio(
  params: BusquedaEntidadParams,
  options?: Partial<UseQueryOptions<BusquedaEntidadResponse>>,
) {
  const { ref_busqueda, list_descripcion_tipo, tipo_busqueda } = params;

  const searchParams = new URLSearchParams();

  searchParams.set("ref_busqueda", String(ref_busqueda));
  searchParams.set("tipo_busqueda", tipo_busqueda);

  list_descripcion_tipo.forEach((descripcion, index) => {
    searchParams.append(`list_descripcion_tipo[${index}]`, descripcion);
  });

  return useQuery<BusquedaEntidadResponse>({
    queryKey: ["busqueda-entidad-criterio", params],
    queryFn: async () => {
      const response = await api.get<{
        data?: {
          data?: unknown[];
          list_cod_tipo?: unknown[];
          success?: boolean;
        };
      }>(`/api/appweb/busqueda-entidad-x-criterio?${searchParams.toString()}`);

      const meta = response?.data;
      const entidades: EntidadCriterioResultado[] = parseEnvelope(
        response,
        entidadCriterioRawSchema,
        "useBusquedaEntidadCriterio",
      ).map((ent) => ({
        codigo_entidad: ent.codigo_entidad ?? "",
        entidad_id: ent.entidad_id ?? "",
        entidadnombre_nombre: ent.entidadnombre_nombre ?? "",
        cod_tipo: ent.cod_tipo ?? "",
        tipo_desc: ent.tipo_desc ?? "",
        entidad_nombre: ent.entidad_nombre ?? "",
        cod_tipo_identificacion: ent.cod_tipo_identificacion ?? "",
        tipo_identificacion_desc: ent.tipo_identificacion_desc ?? "",
      }));

      return {
        entidades,
        list_cod_tipo: meta?.list_cod_tipo ?? [],
        success: meta?.success ?? true,
      };
    },
    enabled:
      Boolean(ref_busqueda) &&
      Array.isArray(list_descripcion_tipo) &&
      list_descripcion_tipo.length > 0 &&
      Boolean(tipo_busqueda),
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
