import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  recuperarEstadosProcesoPaisRawSchema,
  verificacionIdentificacionPaisRawSchema,
} from "@/features/entidades/api/schemas";
import {
  parsearEstadosSiguientes,
  type TipoConProcesoPais,
} from "@/features/entidades/lib/proceso-pais";
import { http as api } from "@/shared/api/client";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";

const ENDPOINTS_PROCESO: Record<TipoConProcesoPais, { recuperar: string; cambiar: string }> = {
  "PRE-CLIENTE": {
    recuperar: "/api/appweb/recuperar-estados-de-pre-a-cliente",
    cambiar: "/api/appweb/cambio-estado-depre-a-cliente",
  },
  "CLIENTE PARA MANIFESTAR": {
    recuperar: "/api/appweb/recuperar-estados-de-manifiesto-a-precliente",
    cambiar: "/api/appweb/cambio-estado-manifiesto-a-precliente",
  },
};

export interface PasoProcesoPais {
  codEstado: number;
  siguientes: number[];
}

export interface IdentificacionRequeridaPais {
  codIdentificacion: number;
  nombre: string;
  numero: string;
  ruta: string;
  ingresada: boolean;
}

export interface VerificacionIdentificacionPais {
  mensaje: string;
  cantidadPendientes: number;
  identificaciones: IdentificacionRequeridaPais[];
}

interface ProcesoPaisParams {
  entidadId: number;
  codPais: number;
}

/**
 * Estas consultas responden `success: false` junto con los datos (cod_mensaje
 * 1051/1055 son informativos), así que no pasan por `parseEnvelope`, que trata
 * ese flag como fallo: se valida el objeto interno del sobre directamente.
 */
function objetoInterno(response: unknown): unknown {
  return (response as { data?: unknown } | null)?.data;
}

export function useEstadosProcesoPais(
  tipo: TipoConProcesoPais,
  { entidadId, codPais }: ProcesoPaisParams,
) {
  return useQuery<PasoProcesoPais[]>({
    queryKey: ["entidad-pais-proceso", "estados", tipo, entidadId, codPais],
    queryFn: async () => {
      const response = await api.post<unknown>(ENDPOINTS_PROCESO[tipo].recuperar, {
        entidad_id: entidadId,
        cod_pais: codPais,
      });
      return recuperarEstadosProcesoPaisRawSchema
        .parse(objetoInterno(response))
        .lista_estados_proceso.map((paso) => ({
          codEstado: Number(paso.proceso_detalle_estado_actual),
          siguientes: parsearEstadosSiguientes(paso.proceso_detalle_estado_siguiente),
        }));
    },
  });
}

export function useVerificacionIdentificacionPais({ entidadId, codPais }: ProcesoPaisParams) {
  return useQuery<VerificacionIdentificacionPais>({
    queryKey: ["entidad-pais-proceso", "identificaciones", entidadId, codPais],
    queryFn: async () => {
      const response = await api.post<unknown>("/api/appweb/verifica-identificacion-entidad", {
        entidad_id: entidadId,
        cod_pais: codPais,
      });
      const raw = verificacionIdentificacionPaisRawSchema.parse(objetoInterno(response));
      return {
        mensaje: raw.mensaje ?? "",
        cantidadPendientes: Number(raw.cantidad_pendientes ?? 0),
        identificaciones: raw.identificaciones.map((i) => ({
          codIdentificacion: Number(i.cod_identificacion),
          nombre: i.nom_identificacion ?? "",
          numero: i.entidadidentificacio_numero ?? "",
          ruta: i.entidadidentificacion_ruta ?? "",
          ingresada: Number(i.estado_id) === 1,
        })),
      };
    },
  });
}

interface CambiarEstadoPaisPayload extends ProcesoPaisParams {
  codEstadoSiguiente: number;
  observacion: string;
}

export function useCambiarEstadoPais(tipo: TipoConProcesoPais) {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, CambiarEstadoPaisPayload>({
    mutationFn: async ({ entidadId, codPais, codEstadoSiguiente, observacion }) => {
      const response = await api.post<unknown>(ENDPOINTS_PROCESO[tipo].cambiar, {
        entidad_id: entidadId,
        cod_pais: codPais,
        observacion,
        cod_estado_siguiente: codEstadoSiguiente,
      });
      exigirExitoDeMutacion(response, "Cambio de estado del país");
      return response;
    },
    meta: { successMessage: "Estado del país actualizado correctamente." },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["entidad-paises"] });
      queryClient.invalidateQueries({ queryKey: ["entidad-pais-proceso"] });
      queryClient.invalidateQueries({ queryKey: ["entidad-bitacora"] });
    },
  });
}
