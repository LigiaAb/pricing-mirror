import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchEntidadPorId } from "@/features/entidades/api/use-fetch-entidades";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api } from "@/shared/api/client";

export interface CrearEntidadPayload {
  entidad_nombre: string;
  cod_ciudad: number;
  cod_pais: number;
  cod_industria: number;
  limite_credito: number;
  cod_moneda: null;
  credito_utilizado: number;
  cod_estado: number;
  cod_tipo?: number;
  paises_asociados: string[];
  tipo_relacion?: number; // parametro para crear entidad-relacion
}

export interface CrearEntidadResultado {
  entidad_id: number;
  entidad_nombre: string;
}

/**
 * El proxy puede devolver la respuesta de `insertar-entidad` con o sin el
 * sobre histórico `{ success, data }`. El alta de nombres y países no debe
 * continuar si no se pudo identificar inequívocamente la nueva entidad.
 */
export function obtenerEntidadId(response: unknown): number {
  if (!response || typeof response !== "object") {
    throw new Error("La respuesta al crear la entidad no incluyó su identificador.");
  }

  const outer = response as Record<string, unknown>;
  const inner = outer.data;
  const payload =
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? ((inner as Record<string, unknown>).data ?? inner)
      : outer;
  const entidadId = Number(
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>).entidad_id
      : undefined,
  );

  if (!Number.isSafeInteger(entidadId) || entidadId <= 0) {
    throw new Error("La respuesta al crear la entidad no incluyó un identificador válido.");
  }

  return entidadId;
}

export function useInsertarEntidad() {
  const queryClient = useQueryClient();
  return useMutation<CrearEntidadResultado, Error, CrearEntidadPayload>({
    mutationFn: async ({ paises_asociados, ...dataAEnviar }) => {
      const { data } = await api.post<Record<string, unknown>>(
        "/api/appweb/insertar-entidad",
        dataAEnviar,
      );
      const entidadId = obtenerEntidadId(data);

      await Promise.all(
        paises_asociados.map(async (codPais) => {
          await api.post("/api/appweb/insertar-entidad-nombres", {
            entidad_id: entidadId,
            cod_pais: Number(codPais),
            cod_estado: 1,
            entidadnombre_nombre: dataAEnviar.entidad_nombre,
            cod_tipo: 26,
          });
          await api.post("/api/appweb/insertar-entidad-paises", {
            entidad_id: entidadId,
            cod_pais: Number(codPais),
          });
        }),
      );

      return { entidad_id: entidadId, entidad_nombre: dataAEnviar.entidad_nombre };
    },
    meta: { successMessage: "Entidad creada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidades"] });
      queryClient.invalidateQueries({ queryKey: ["entidad-nombres"] });
      queryClient.invalidateQueries({ queryKey: ["entidad-paises"] });
    },
  });
}

export function useActualizarEntidad() {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad", payload),
    meta: { successMessage: "Entidad actualizada correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidades"] });
    },
  });
}

/** Replica manualmente un cliente existente hacia Oracle, como en el legacy. */
export function useActualizarClienteOracle() {
  return useMutation<ApiMutationResponse, Error, number>({
    mutationFn: (entidadId) =>
      api.post<ApiMutationResponse>("/api/appweb/replicar-cliente-oracle-forzado", {
        entidad_id: entidadId,
      }),
    meta: { successMessage: "Cliente actualizado en Oracle correctamente." },
  });
}

interface CambiarEstadoEntidadPayload {
  entidadId: string | number;
  tipo: string;
  codEstado: number;
}

/**
 * Eliminar/anular desde la tabla principal no borra: reenvía la entidad con otro
 * `cod_estado` (como el legacy). La lista simplificada no trae ciudad/país/industria,
 * así que se consulta la entidad completa antes de actualizar.
 */
export function useCambiarEstadoEntidad(successMessage: string) {
  const queryClient = useQueryClient();
  return useMutation<ApiMutationResponse, Error, CambiarEstadoEntidadPayload>({
    mutationFn: async ({ entidadId, tipo, codEstado }) => {
      const entidad = await fetchEntidadPorId(entidadId, tipo);
      if (!entidad) throw new Error("No se encontró la entidad a actualizar.");
      return api.post<ApiMutationResponse>("/api/appweb/actualizar-entidad", {
        entidad_id: Number(entidad.entidad_id),
        entidad_nombre: entidad.entidad_nombre,
        cod_ciudad: Number(entidad.cod_ciudad),
        cod_pais: Number(entidad.cod_pais),
        cod_industria: Number(entidad.cod_industria),
        cod_estado: codEstado,
      });
    },
    meta: { successMessage },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidades"] });
      queryClient.invalidateQueries({ queryKey: ["entidad"] });
    },
  });
}
