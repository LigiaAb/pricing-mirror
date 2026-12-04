import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http, httpPublic } from "@/shared/api/client";

/**
 * Lecturas públicas del maestro de entidades (`/clientes/api/v2/*`) usadas por
 * la carta de instrucciones pública. Autenticación por token de interacción
 * (shared/api/public-session). Las claves llegan ya normalizadas a minúsculas
 * por el núcleo HTTP: los sub-registros (`data_direcciones`, `data_contactos`,
 * `data_identificaciones`, `data_nombres`) se consumen tal cual.
 */

type JsonRecord = Record<string, unknown>;

export interface DatosEntidadRelacionadaPublico {
  success?: boolean | undefined;
  cod_mensaje?: number | string | undefined;
  data: JsonRecord[];
}

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as JsonRecord) : {};
}

function asRecordArray(value: unknown): JsonRecord[] {
  return Array.isArray(value) ? (value as JsonRecord[]) : [];
}

async function fetchDatosEntidadRelacionadaPublico(
  params: JsonRecord,
): Promise<DatosEntidadRelacionadaPublico> {
  const response = await httpPublic.get<JsonRecord>(
    "/clientes/api/v2/recuperar-datos-entidad-relacionada",
    { params },
  );
  const responseData = asRecord(response.data);
  return {
    success: responseData.success as boolean | undefined,
    cod_mensaje: responseData.cod_mensaje as number | string | undefined,
    data: asRecordArray(responseData.data),
  };
}

/** Entidades relacionadas al cliente (shipper/consignatario/…), con sub-registros. */
export function useFetchDatosEntidadRelacionadaPublico(
  params: JsonRecord = {},
  options?: Partial<UseQueryOptions<DatosEntidadRelacionadaPublico>>,
) {
  return useQuery<DatosEntidadRelacionadaPublico>({
    queryKey: ["datos-entidad-relacionada-publico", params],
    queryFn: () => fetchDatosEntidadRelacionadaPublico(params),
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}

export async function fetchDatosEntidadRelacionadaPrivado(
  params: JsonRecord,
): Promise<DatosEntidadRelacionadaPublico> {
  const response = await http.get<JsonRecord>("/api/appweb/recuperar-datos-entidad-relacionada", {
    params,
  });
  // El appweb envuelve la lista un nivel más adentro que la variante pública:
  // body.data = { success, cod_mensaje, data: [...] }.
  const body = asRecord(response.data);
  const inner = asRecord(body.data);
  return {
    success: (inner.success ?? body.success) as boolean | undefined,
    cod_mensaje: (inner.cod_mensaje ?? body.cod_mensaje) as number | string | undefined,
    data: asRecordArray(inner.data ?? body.data),
  };
}

/** Variante privada (proxy con sesión) de las entidades relacionadas al cliente. */
export function useFetchDatosEntidadRelacionadaPrivado(
  params: JsonRecord = {},
  options?: Partial<UseQueryOptions<DatosEntidadRelacionadaPublico>>,
) {
  return useQuery<DatosEntidadRelacionadaPublico>({
    queryKey: ["datos-entidad-relacionada-privado", params],
    queryFn: () => fetchDatosEntidadRelacionadaPrivado(params),
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}

export interface DatosEntidadPublico {
  success?: boolean | undefined;
  cod_mensaje?: number | string | undefined;
  data_entidad: JsonRecord[];
  data_nombres: JsonRecord[];
  data_identificaciones: JsonRecord[];
  data_contactos: JsonRecord[];
  data_direcciones: JsonRecord[];
}

async function fetchDatosEntidadPublico(params: JsonRecord): Promise<DatosEntidadPublico> {
  const response = await httpPublic.get<JsonRecord>("/clientes/api/v2/recuperar-datos-entidad", {
    params,
  });
  const body = asRecord(response.data);
  // El endpoint público envuelve los sub-registros en `{ data: {...} }`, a
  // diferencia de la variante privada. Conservar el fallback plano permite
  // consumir respuestas anteriores sin dejar vacíos dirección/contactos/NIT.
  const responseData = Array.isArray(body.data_entidad) ? body : asRecord(body.data);
  return {
    success: (responseData.success ?? body.success) as boolean | undefined,
    cod_mensaje: (responseData.cod_mensaje ?? body.cod_mensaje) as number | string | undefined,
    data_entidad: asRecordArray(responseData.data_entidad),
    data_nombres: asRecordArray(responseData.data_nombres),
    data_identificaciones: asRecordArray(responseData.data_identificaciones),
    data_contactos: asRecordArray(responseData.data_contactos),
    data_direcciones: asRecordArray(responseData.data_direcciones),
  };
}

/** Maestro completo de una entidad puntual (por entidad_id). */
export function useFetchDatosEntidadPublico(
  params: JsonRecord = {},
  options?: Partial<UseQueryOptions<DatosEntidadPublico>>,
) {
  return useQuery<DatosEntidadPublico>({
    queryKey: ["datos-entidad-publico", params],
    queryFn: () => fetchDatosEntidadPublico(params),
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}

async function fetchDatosEntidadPrivado(params: JsonRecord): Promise<DatosEntidadPublico> {
  const response = await http.post<JsonRecord>("/api/appweb/recuperar-datos-entidad", {
    cod_tipo: 3,
    ...params,
  });
  const body = asRecord(response.data);
  // El proxy appweb responde con `{ status, message, data: { ...subregistros } }`.
  // Se conserva el fallback plano por compatibilidad con respuestas anteriores.
  const responseData = Array.isArray(body.data_entidad) ? body : asRecord(body.data);
  return {
    success: (responseData.success ?? body.success) as boolean | undefined,
    cod_mensaje: (responseData.cod_mensaje ?? body.cod_mensaje) as number | string | undefined,
    data_entidad: asRecordArray(responseData.data_entidad),
    data_nombres: asRecordArray(responseData.data_nombres),
    data_identificaciones: asRecordArray(responseData.data_identificaciones),
    data_contactos: asRecordArray(responseData.data_contactos),
    data_direcciones: asRecordArray(responseData.data_direcciones),
  };
}

/** Maestro completo de una entidad puntual vía proxy con sesión (cod_tipo default 3 = CLIENTE). */
export function useFetchDatosEntidadPrivado(
  params: JsonRecord = {},
  options?: Partial<UseQueryOptions<DatosEntidadPublico>>,
) {
  return useQuery<DatosEntidadPublico>({
    queryKey: ["datos-entidad", params],
    queryFn: () => fetchDatosEntidadPrivado(params),
    ...CACHE_SEMI_STATIC,
    ...options,
  });
}
