"use client";

import {
  type MutationMeta,
  mutationOptions,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";

import { CACHE_DYNAMIC } from "@/shared/api/cache";
import { http } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import { zId } from "@/shared/lib/zod-scalars";

import {
  CAMPOS_FILTRO_API,
  type CotizacionCabeceraPayload,
  cotizacionCabeceraSchema,
  type FiltrosCotizacionesCabecera,
} from "../lib/cabecera";
import type { Id } from "../lib/tipos";

/* ==========================================================================
 * SCHEMAS
 * ========================================================================== */

/*
 * El esquema y los tipos de la cabecera se generan en lib/cabecera.ts
 * (definición única de campos). Se re-exportan aquí por compatibilidad.
 */
export {
  type CotizacionCabecera,
  type CotizacionCabeceraPayload,
  cotizacionCabeceraSchema,
  type FiltrosCotizacionesCabecera,
} from "../lib/cabecera";

const insertarCotizacionCabeceraResponseSchema = z
  .object({
    cod_cotizacion_cabecera: zId,
  })
  .passthrough();

const accionCotizacionResponseSchema = z
  .object({
    success: z.boolean(),
  })
  .passthrough();

/* ==========================================================================
 * HELPERS DE RESPUESTA
 * ========================================================================== */

const objectEnvelopeSchema = z
  .object({
    data: z.unknown(),
  })
  .passthrough();

/**
 * Las consultas de listas usan parseEnvelope.
 *
 * Las mutaciones del legado, en cambio, leen:
 *
 * response.data.data.cod_cotizacion_cabecera
 * response.data.data.success
 *
 * El nuevo http ya devuelve el body, por lo que aquí solamente quitamos
 * el envelope externo y validamos el objeto contenido en `data`.
 */
function parseObjectEnvelope<TSchema extends z.ZodTypeAny>(
  payload: unknown,
  schema: TSchema,
  label: string,
): z.infer<TSchema> {
  const envelope = objectEnvelopeSchema.safeParse(payload);

  const source = envelope.success ? envelope.data.data : payload;

  const parsed = schema.safeParse(source);

  if (!parsed.success) {
    throw new Error(`Respuesta inválida en ${label}: ${parsed.error.message}`);
  }

  return parsed.data;
}

/** Opciones de las mutaciones que se usan con distinto `meta` según la pantalla. */
interface OpcionesMutacion {
  meta?: MutationMeta;
}

/* ==========================================================================
 * QUERY
 * ========================================================================== */

export const COTIZACIONES_CABECERA_QUERY_KEY = ["cotizaciones", "cabecera"] as const;

/** Condiciones del listado de Gestión de Cotizaciones que no son campos del formulario de filtros. */
export type CondicionesListadoCotizaciones = {
  /** Usuario de la versión activa; las cotizaciones sin usuario se listan siempre. */
  cod_usuario?: Id | null | undefined;
  /** Estados que no se listan (activas = sin confirmadas, vencidas, rechazadas ni finalizadas). */
  cod_estados_excluir?: readonly Id[] | undefined;
  /** Una sola cotización (p. ej. al entrar con su código en la ruta). */
  cod_cotizacion_cabecera?: Id | null | undefined;
};

export const cotizacionesCabeceraOptions = (
  filtros: FiltrosCotizacionesCabecera = {},
  condiciones: CondicionesListadoCotizaciones = {},
) =>
  queryOptions({
    queryKey: [...COTIZACIONES_CABECERA_QUERY_KEY, filtros, condiciones],

    queryFn: async () =>
      parseEnvelope(
        await http.get<unknown>("/api/appweb/lista-cotizacion-cabecera", {
          params: {
            // Solo los campos marcados con `filtroApi` en lib/cabecera.ts.
            ...Object.fromEntries(CAMPOS_FILTRO_API.map((cod) => [cod, filtros[cod]])),
            cod_usuario: condiciones.cod_usuario ?? undefined,
            cod_estados_excluir:
              condiciones.cod_estados_excluir == null ||
              condiciones.cod_estados_excluir.length === 0
                ? undefined
                : condiciones.cod_estados_excluir.join(","),
            cod_cotizacion_cabecera: condiciones.cod_cotizacion_cabecera ?? undefined,
          },
        }),
        cotizacionCabeceraSchema,
        "lista-cotizacion-cabecera",
      ),

    ...CACHE_DYNAMIC,
  });

export function useCotizacionesCabecera(
  filtros: FiltrosCotizacionesCabecera = {},
  condiciones: CondicionesListadoCotizaciones = {},
  enabled = true,
) {
  return useQuery({ ...cotizacionesCabeceraOptions(filtros, condiciones), enabled });
}

/* ==========================================================================
 * INSERTAR
 * ========================================================================== */

export const insertarCotizacionCabeceraOptions = () =>
  mutationOptions({
    mutationFn: async (payload: CotizacionCabeceraPayload) => {
      const response = await http.post<unknown>(
        "/api/appweb/insertar-cotizacion-cabecera",
        payload,
      );

      exigirExitoDeMutacion(response, "Crear cotización");

      return parseObjectEnvelope(
        response,
        insertarCotizacionCabeceraResponseSchema,
        "insertar-cotizacion-cabecera",
      );
    },
  });

export function useInsertarCotizacionCabecera() {
  const queryClient = useQueryClient();

  return useMutation({
    ...insertarCotizacionCabeceraOptions(),

    meta: { successMessage: "Cotización creada" },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: COTIZACIONES_CABECERA_QUERY_KEY,
      });
    },
  });
}

/* ==========================================================================
 * ACTUALIZAR
 * ========================================================================== */

export const actualizarCotizacionCabeceraOptions = () =>
  mutationOptions({
    mutationFn: async (payload: CotizacionCabeceraPayload) => {
      if (payload.cod_cotizacion_cabecera == null) {
        throw new Error("cod_cotizacion_cabecera es requerido para actualizar la cotización");
      }

      const response = await http.post<unknown>(
        "/api/appweb/actualizar-cotizacion-cabecera",
        payload,
      );

      /*
       * El backend responde HTTP 200 con `data.success: false` si rechaza el
       * UPDATE (p. ej. "Campos inválidos"): pasa a error para no mostrar el toast
       * de éxito sin haber guardado.
       */
      exigirExitoDeMutacion(response, "Actualizar cotización");

      return response;
    },
  });

/**
 * Por defecto muestra "Cotización actualizada". La reactivación de la cabecera al
 * guardar una versión pasa `{ meta: { silent: true } }`: el cálculo ya muestra su
 * propio aviso si falla y el éxito lo anuncia "Versión guardada".
 */
export function useActualizarCotizacionCabecera({
  meta = { successMessage: "Cotización actualizada" },
}: OpcionesMutacion = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    ...actualizarCotizacionCabeceraOptions(),

    meta,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: COTIZACIONES_CABECERA_QUERY_KEY,
      });
    },
  });
}

/* ==========================================================================
 * RECHAZAR
 * ========================================================================== */

export type RechazarCotizacionVariables = {
  codCotizacionCabecera: Id;
  /** Actividad del árbol que recibe el resultado COTIZACION RECHAZADA (sin ella: la más reciente). */
  codActividadFinal?: Id | undefined;
};

export const rechazarCotizacionCabeceraOptions = () =>
  mutationOptions({
    mutationFn: async ({
      codCotizacionCabecera,
      codActividadFinal,
    }: RechazarCotizacionVariables) => {
      const response = await http.post<unknown>("/api/appweb/rechazar-cotizacion-cabecera", {
        cod_cotizacion_cabecera: codCotizacionCabecera,
        ...(codActividadFinal == null ? {} : { cod_actividad_final: codActividadFinal }),
      });

      /*
       * `data.success: false` (HTTP 200) pasa a error: así se notifica y el
       * `successMessage` solo sale cuando la acción sí se hizo.
       */
      exigirExitoDeMutacion(response, "Rechazar cotización");

      return parseObjectEnvelope(
        response,
        accionCotizacionResponseSchema,
        "rechazar-cotizacion-cabecera",
      );
    },
  });

export function useRechazarCotizacionCabecera() {
  const queryClient = useQueryClient();

  return useMutation({
    ...rechazarCotizacionCabeceraOptions(),

    meta: { successMessage: "Cotización rechazada" },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: COTIZACIONES_CABECERA_QUERY_KEY,
      });
    },
  });
}

/* ==========================================================================
 * ELEGIBILIDAD
 * ========================================================================== */

export const validarElegibilidadCotizacionOptions = () =>
  mutationOptions({
    mutationFn: async (codCotizacionCabecera: Id) => {
      const response = await http.post<unknown>("/api/appweb/validar-elegibilidad-cotizacion", {
        cod_cotizacion_cabecera: codCotizacionCabecera,
      });

      exigirExitoDeMutacion(response, "Validar elegibilidad de la cotización");

      return parseObjectEnvelope(
        response,
        accionCotizacionResponseSchema,
        "validar-elegibilidad-cotizacion",
      );
    },
  });

export function useValidarElegibilidadCotizacion() {
  return useMutation(validarElegibilidadCotizacionOptions());
}

/* ==========================================================================
 * CONFIRMAR
 * ========================================================================== */

/** Actividad del árbol de actividades de la cotización disponible: activa, no vencida y sin resultado. */
const actividadFinalCotizacionSchema = z.looseObject({
  cod_actividad: zId,
  asunto: z.string().nullish().catch(null),
  nom_tipo: z.string().nullish().catch(null),
  fecha_programada: z.string().nullish().catch(null),
  estado_desc: z.string().nullish().catch(null),
});

export type ActividadFinalCotizacion = z.infer<typeof actividadFinalCotizacionSchema>;

/** Actividades disponibles del árbol de la cotización (confirmar / rechazar), la más reciente primero (sin caché: se pide al confirmar). */
export async function fetchActividadesFinalesCotizacion(
  codCotizacionCabecera: Id,
): Promise<ActividadFinalCotizacion[]> {
  const response = await http.get<unknown>("/api/appweb/lista-actividades-finales-cotizacion", {
    params: { cod_cotizacion_cabecera: codCotizacionCabecera },
  });
  return parseEnvelope(
    response,
    actividadFinalCotizacionSchema,
    "lista-actividades-finales-cotizacion",
  );
}

export type ConfirmarCotizacionVariables = {
  codCotizacionCabecera: Id;
  /** Actividad del árbol que recibe el resultado COTIZACION CONFIRMADA (sin ella: la más reciente). */
  codActividadFinal?: Id | undefined;
};

export const confirmarCotizacionCabeceraOptions = () =>
  mutationOptions({
    mutationFn: async ({
      codCotizacionCabecera,
      codActividadFinal,
    }: ConfirmarCotizacionVariables) => {
      const response = await http.post<unknown>("/api/appweb/confirmar-cotizacion-cabecera", {
        cod_cotizacion_cabecera: codCotizacionCabecera,
        ...(codActividadFinal == null ? {} : { cod_actividad_final: codActividadFinal }),
      });

      exigirExitoDeMutacion(response, "Confirmar cotización");

      return parseObjectEnvelope(
        response,
        accionCotizacionResponseSchema,
        "confirmar-cotizacion-cabecera",
      );
    },
  });

export function useConfirmarCotizacionCabecera() {
  const queryClient = useQueryClient();

  return useMutation({
    ...confirmarCotizacionCabeceraOptions(),

    meta: { successMessage: "Cotización confirmada" },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: COTIZACIONES_CABECERA_QUERY_KEY,
      });
    },
  });
}
