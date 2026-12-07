import { useQuery } from "@tanstack/react-query";
import {
  TIPOS_SIN_FILTRO_ESTADO_POR_DEFECTO,
  type TipoEntidad,
} from "@/features/entidades/lib/entidad-tipos";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";

export interface EntidadTipoMeta {
  codTipo: number | null;
  permiteCrear: boolean;
}

interface EntidadSimplificadaMetaResponse {
  data?: {
    cod_tipo?: number;
    permite_crear?: boolean;
  };
}

/**
 * Resuelve `tipo_entidad` (string) → `cod_tipo` (numérico) reutilizando la
 * respuesta de `lista-entidad-simplificada-paginada`, que ya trae `cod_tipo` y
 * `permite_crear` a nivel de metadata. Reemplaza al `EntidadLayout` legacy,
 * que encriptaba esta misma resolución en la URL.
 * Pide `datosxpagina: 1` porque solo se necesita la metadata, no el listado.
 */
export function useFetchCodTipo(tipo: TipoEntidad) {
  return useQuery<EntidadTipoMeta>({
    queryKey: ["entidad-cod-tipo", tipo],
    queryFn: async () => {
      const params: Record<string, string | number> = { tipo_entidad: tipo, datosxpagina: 1 };
      if (!TIPOS_SIN_FILTRO_ESTADO_POR_DEFECTO.has(tipo)) params.cod_estado = 1;

      const response = await api.get<EntidadSimplificadaMetaResponse>(
        "/api/appweb/lista-entidad-simplificada-paginada",
        { params },
      );

      return {
        codTipo: response?.data?.cod_tipo ?? null,
        permiteCrear: response?.data?.permite_crear ?? true,
      };
    },
    ...CACHE_SEMI_STATIC,
  });
}
