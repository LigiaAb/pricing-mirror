import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { mapEntidad, mapEntidadSimple } from "@/features/entidades/api/mappers";
import { entidadRawSchema, entidadSimpleRawSchema } from "@/features/entidades/api/schemas";
import { TIPOS_SIN_FILTRO_ESTADO_POR_DEFECTO } from "@/features/entidades/lib/entidad-tipos";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";
export interface Entidad {
  codigo_entidad: string | number;
  codigo_cropa?: string;
  entidad_id: string | number;
  entidad_nombre: string;
  cod_tipo: string | number;
  tipo_descripcion: string;
  entidad_clasificacion: string;
  cod_industria: string | number;
  nom_industria_es: string;
  cod_pais: string | number;
  nombre_pais: string;
  cod_ciudad: string | number;
  nombre_ciudad: string;
  moneda_credito_desc: string;
  moneda_credito_simbolo: string;
  cod_estado: string | number;
  estado_desc: string;
  limite_credito: number;
  cod_moneda_credito: string | number;
  utilizacion_credito: number;
  warning_cli?: "S" | "N";
}

export function useFetchEntidades(
  filters: Record<string, unknown> = {},
  options?: Partial<UseQueryOptions<Entidad[]>>,
  fuente: "completa" | "simplificada" = "completa",
) {
  return useQuery<Entidad[]>({
    queryKey: ["entidades", fuente, filters],
    queryFn: async () => {
      if (fuente === "simplificada") {
        const response = await api.get<unknown>("/api/appweb/lista-entidad-simplificada", {
          params: filters,
        });
        return parseEnvelope(
          response,
          entidadSimpleRawSchema,
          "useFetchEntidadesSimplificadas",
        ).map(mapEntidadSimple);
      }

      const response = await api.get<unknown>("/api/appweb/lista-entidad", { params: filters });
      return parseEnvelope(response, entidadRawSchema, "useFetchEntidades").map(mapEntidad);
    },
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}

export interface EntidadSimple {
  entidad_id: number;
  codigo_entidad: string;
  entidad_nombre: string;
  nombre_pais: string;
  nombre_ciudad: string;
  estado_desc: string;
  cod_estado: number;
  [key: string]: unknown;
}

interface EntidadApiResponse {
  status: number;
  message: string;
  data: {
    permite_crear?: boolean;
    cod_tipo?: number;
    data?: EntidadSimple[];
  };
}

export const useEntidadesSimple = (
  tipo: string,
  options?: UseQueryOptions<EntidadSimple[], Error>,
) => {
  return useQuery<EntidadSimple[]>({
    queryKey: ["entidades-simple", tipo],
    queryFn: async () => {
      const params: Record<string, string | number | undefined> = { tipo_entidad: tipo };
      if (!TIPOS_SIN_FILTRO_ESTADO_POR_DEFECTO.has(tipo)) params.cod_estado = 1;

      const response = await api.get<EntidadApiResponse>(
        "/api/appweb/lista-entidad-simplificada-paginada",
        { params },
      );

      const payload = response?.data?.data as unknown;
      if (Array.isArray(payload)) return payload as EntidadSimple[];
      if (payload && typeof payload === "object") {
        const inner = (payload as Record<string, unknown>).data;
        if (Array.isArray(inner)) return inner as EntidadSimple[];
      }
      return [];
    },
    ...options,
  });
};

export async function fetchEntidadPorId(
  entidadId: string | number,
  tipo: string,
): Promise<Entidad | null> {
  const params: Record<string, string | number | undefined> = {
    entidad_id: entidadId,
    tipo_entidad: tipo,
  };
  const response = await api.get<EntidadApiResponse>("/api/appweb/lista-entidad", { params });

  const listPayload = response?.data?.data as unknown;
  let list: Entidad[] = [];
  if (Array.isArray(listPayload)) {
    list = listPayload as Entidad[];
  } else if (listPayload && typeof listPayload === "object") {
    const inner = (listPayload as Record<string, unknown>).data;
    if (Array.isArray(inner)) list = inner as Entidad[];
  }
  return list[0] || null;
}

export const useEntidad = (
  entidadId: string | number,
  tipo: string,
  options?: Partial<UseQueryOptions<Entidad | null, Error>>,
) => {
  return useQuery<Entidad | null>({
    queryKey: ["entidad", entidadId, tipo],
    queryFn: () => fetchEntidadPorId(entidadId, tipo),
    enabled: !!entidadId,
    ...options,
  });
};

export interface EntidadXCli {
  ENTIDAD_ID: string | number;
  ENTIDAD_NOMBRE: string;
  NOMBRE_CLIENTE: string;
  COD_CROPA: string | number;
}

export const useEntidadXFiltroCli = (cod_tipo: string | number) => {
  return useQuery<EntidadXCli[]>({
    queryKey: ["entidad-x-filtro", cod_tipo],
    queryFn: async () => {
      const params: Record<string, string | number | undefined> = { cod_tipo };

      const response = await api.get<{
        data?: { success?: boolean; lista_entidades?: EntidadXCli[] };
      }>("/api/appweb/lista-entidad-x-filtro", { params });

      return response?.data?.lista_entidades ?? [];
    },
    enabled: cod_tipo !== undefined && cod_tipo !== null && cod_tipo !== "",
  });
};
