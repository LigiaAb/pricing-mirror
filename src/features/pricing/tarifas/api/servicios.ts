import {
  type MutationMeta,
  mutationOptions,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";
import { METODOS_QUERY_KEY } from "@/features/pricing/shared";
import { CACHE_DYNAMIC } from "@/shared/api/cache";
import { http } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import { zId } from "@/shared/lib/zod-scalars";

export const SERVICIOS_QUERY_KEY = ["tarifas", "servicios"] as const;

const texto = z
  .union([z.string(), z.number()])
  .nullable()
  .optional()
  .transform((valor) => (valor == null ? "" : String(valor)));

export const servicioSchema = z.object({
  cod_servicio: zId,
  nombre: texto.nullable(),
  siglas: texto.nullable(),
  cod_rubro: zId.nullable(),
  cod_tipo_servicio: zId.nullable(),
  cod_tipo_transporte: zId,
  entidad_id: zId.nullable(),
  entidad_nombre: texto,
  cod_empresa: zId.nullable(),
  cod_cc: zId.nullable(),
  cod_tipo_calculo: zId.nullable(),
  cod_tipo_aplicacion: zId.nullable(),
  cod_tipo_carga: zId.nullable(),
  cod_clasificacion_carga: zId.nullable(),
  incoterm_id: zId.nullable(),
  cod_tipo_pago: zId.nullable(),
  cod_estado: zId.nullable(),
  servicio_interno: z.boolean().nullable(),
  clasificacion: zId.nullable(),
  servicio_especial: z.boolean().nullable(),
  categoria_transporte: zId.nullable(),
  obligatorio: z.boolean().nullable(),
  ultima_fecha_modificacion: z.boolean().nullable().optional(),
});

export type Servicio = z.infer<typeof servicioSchema>;

export interface FiltrosServicios {
  codEstado?: string | number;
  codServicio?: string | number;
  entidadId?: string | number;
  codRubro?: string | number;
}

export const serviciosOptions = (filtros: FiltrosServicios = {}) =>
  queryOptions({
    queryKey: [...SERVICIOS_QUERY_KEY, filtros],

    queryFn: async () =>
      parseEnvelope(
        await http.get<unknown>("/api/appweb/lista-servicios", {
          params: {
            cod_estado: filtros.codEstado,
            cod_servicio: filtros.codServicio,
            entidad_id: filtros.entidadId,
            cod_rubro: filtros.codRubro,
          },
        }),
        servicioSchema,
        "lista-servicios",
      ),

    ...CACHE_DYNAMIC,
  });

export function useServicios(filtros: FiltrosServicios = {}) {
  return useQuery(serviciosOptions(filtros));
}

/* ==========================================================================
 * MUTATIONS
 * ========================================================================== */

export type ServicioMutationPayload = Record<string, unknown>;

export type ReplicarServicioPayload = {
  cod_servicio: string | number;
  cod_metodo: string | number;
  fecha_inicial: Date | string;
  fecha_final?: Date | string | null;
};

export type ReplicarServicioResultado = {
  codServicio: string | number;
  codMetodo: string | number;
};

/*
 * El código anterior recibía:
 *
 * response.data.data.success
 * response.data.data.cod_servicio
 *
 * http.post ya devuelve el body HTTP, por lo que aquí esperamos:
 *
 * {
 *   data: {
 *     success: true,
 *     cod_servicio: ...
 *   }
 * }
 */
const insertarServicioResponseSchema = z
  .object({
    data: z
      .object({
        success: z.boolean(),
        cod_servicio: zId,
      })
      .passthrough(),
  })
  .passthrough();

/*
 * INSERTAR
 *
 * IMPORTANTE:
 * este mutation devuelve directamente cod_servicio.
 *
 * Por lo tanto:
 *
 * const codServicio = await insertarServicio.mutateAsync(payload);
 */
export const insertarServicioOptions = () =>
  mutationOptions({
    mutationFn: async (payload: ServicioMutationPayload) => {
      const response = await http.post<unknown>("/api/appweb/insertar-servicio", payload);

      const resultado = insertarServicioResponseSchema.parse(response);

      return resultado.data.cod_servicio;
    },
  });

export function useInsertarServicio() {
  const queryClient = useQueryClient();

  return useMutation({
    ...insertarServicioOptions(),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: SERVICIOS_QUERY_KEY,
      });
    },
  });
}

/*
 * INSERTAR TARIFA (servicio + método)
 *
 * El back crea los dos en una sola transacción: si falla cualquiera no queda ninguno,
 * así no hay servicios sin método ("lo guardé pero no se muestra").
 */
export type InsertarTarifaPayload = {
  servicio: ServicioMutationPayload;
  metodo: Record<string, unknown>;
};

export type InsertarTarifaResultado = {
  codServicio: string | number;
  codMetodo: string | number;
};

const insertarTarifaResponseSchema = z
  .object({
    data: z
      .object({
        cod_servicio: zId,
        cod_metodo: zId,
      })
      .passthrough(),
  })
  .passthrough();

export const insertarTarifaOptions = () =>
  mutationOptions({
    mutationFn: async (payload: InsertarTarifaPayload): Promise<InsertarTarifaResultado> => {
      const response = await http.post<unknown>("/api/appweb/insertar-servicio-metodo", payload);

      exigirExitoDeMutacion(response, "No se creó la tarifa");

      const resultado = insertarTarifaResponseSchema.parse(response);

      return {
        codServicio: resultado.data.cod_servicio,
        codMetodo: resultado.data.cod_metodo,
      };
    },
  });

export function useInsertarTarifa() {
  const queryClient = useQueryClient();

  return useMutation({
    ...insertarTarifaOptions(),
    meta: { successMessage: "Tarifa creada" },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: SERVICIOS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: METODOS_QUERY_KEY }),
      ]);
    },
  });
}

/*
 * ACTUALIZAR
 */
export const actualizarServicioOptions = () =>
  mutationOptions({
    mutationFn: async (payload: ServicioMutationPayload) => {
      return await http.post<unknown>("/api/appweb/actualizar-servicio", payload);
    },
  });

/**
 * Sin mensaje propio: se usa junto con otra mutación (editar tarifa = servicio + método,
 * y el mensaje lo pone el método) o con un `meta` propio (anular tarifa).
 */
export function useActualizarServicio({ meta }: { meta?: MutationMeta } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    ...actualizarServicioOptions(),

    ...(meta ? { meta } : {}),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: SERVICIOS_QUERY_KEY,
      });
    },
  });
}

const replicarServicioResponseSchema = z
  .object({
    data: z
      .object({
        ids: z.object({
          servicio: zId,
          metodo: zId,
        }),
      })
      .passthrough(),
  })
  .passthrough();

export const replicarServicioOptions = () =>
  mutationOptions({
    mutationFn: async (payload: ReplicarServicioPayload): Promise<ReplicarServicioResultado> => {
      const response = await http.post<unknown>("/api/appweb/replicar-servicio", payload);

      // Con success:false el schema fallaba con un error técnico; así sale el motivo del back.
      exigirExitoDeMutacion(response, "No se copió la tarifa");

      const resultado = replicarServicioResponseSchema.parse(response);

      return {
        codServicio: resultado.data.ids.servicio,
        codMetodo: resultado.data.ids.metodo,
      };
    },
  });

export function useReplicarServicio() {
  const queryClient = useQueryClient();

  return useMutation({
    ...replicarServicioOptions(),
    meta: { successMessage: "Tarifa copiada" },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: SERVICIOS_QUERY_KEY,
      });
    },
  });
}
