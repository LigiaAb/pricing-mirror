import { type UseMutationOptions, useMutation, useQuery } from "@tanstack/react-query";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { CACHE_DYNAMIC } from "@/shared/api/cache";
import { extraerFilaCartaInstrucciones, extraerJsonCartaInstrucciones } from "../api/extractores";
import {
  actualizarJsonCartaInstruccionesPrivado,
  actualizarJsonCartaInstruccionesPublico,
  generarLinkCartaInstruccionesPrivado,
  recuperarFilaCartaInstruccionesPrivado,
  recuperarFilaCartaInstruccionesPublico,
} from "../api/mutations";

// ============================================================================
// HOOKS
// ============================================================================

export function useActualizarJsonCartaInstruccionesPrivado(
  options?: UseMutationOptions<ApiMutationResponse, Error, Record<string, unknown>>,
) {
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: actualizarJsonCartaInstruccionesPrivado,
    ...options,
  });
}

export function useActualizarJsonCartaInstruccionesPublico(
  options?: UseMutationOptions<ApiMutationResponse, Error, Record<string, unknown>>,
) {
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: actualizarJsonCartaInstruccionesPublico,
    ...options,
  });
}

export function useGenerarLinkCartaInstruccionesPrivado(
  options?: UseMutationOptions<ApiMutationResponse, Error, Record<string, unknown>>,
) {
  return useMutation<ApiMutationResponse, Error, Record<string, unknown>>({
    mutationFn: generarLinkCartaInstruccionesPrivado,
    ...options,
  });
}

// Contexto operativo fijo del módulo de carta de instrucciones (CTS).
const COD_MODULO_CARTA = 12;
const COD_CC_CARTA = 16;
const COD_EMPRESA_CARTA = 1;

export interface UseCartaInstruccionesDataParams {
  cotizacionCabeceraId?: number | string | null;
  embarqueId?: number | string | null;
  apiMode?: "private" | "public";
  enabled?: boolean;
}

/**
 * Lectura UNIFICADA de la carta de instrucciones para ambas vistas.
 *
 * Recupera la fila (privado o público según `apiMode`) y la pasa por
 * `extraerJsonCartaInstrucciones`, que fusiona json_data + json_data_usuario
 * en un único `jsonCarta`: las dos vistas comparten exactamente la misma ruta
 * de lectura/fusión y muestran las modificaciones del cliente.
 *
 * En modo público el token va por header — el caller debe pasar
 * `enabled: tokenReady` para no disparar el fetch antes de tiempo.
 */
export function useCartaInstruccionesData({
  cotizacionCabeceraId,
  embarqueId,
  apiMode = "private",
  enabled = true,
}: UseCartaInstruccionesDataParams = {}) {
  const identificador = apiMode === "public" ? embarqueId : cotizacionCabeceraId;
  const habilitado =
    Boolean(enabled) &&
    identificador !== undefined &&
    identificador !== null &&
    identificador !== "";

  const query = useQuery({
    queryKey: ["carta-instrucciones-data", apiMode, identificador],
    queryFn: async () => {
      const recuperar =
        apiMode === "private"
          ? recuperarFilaCartaInstruccionesPrivado
          : recuperarFilaCartaInstruccionesPublico;

      const response = await recuperar(
        apiMode === "public"
          ? { embarque_id: Number(embarqueId) }
          : {
              cod_cotizacion_cabecera: Number(cotizacionCabeceraId),
              cod_modulo: COD_MODULO_CARTA,
              cod_cc: COD_CC_CARTA,
              cod_empresa: COD_EMPRESA_CARTA,
            },
      );

      return {
        jsonCarta: extraerJsonCartaInstrucciones(response) ?? null,
        filaCarta:
          extraerFilaCartaInstrucciones(response as unknown as Record<string, unknown>) ?? null,
      };
    },
    enabled: habilitado,
    ...CACHE_DYNAMIC,
    // El cliente edita desde el link público en una sesión aparte: si el
    // operador ya tenía esta carta en caché dentro del staleTime, React Query
    // no refetchea al montar y vería la carta desactualizada. Refetch siempre.
    refetchOnMount: "always",
  });

  const filaCarta = query.data?.filaCarta ?? null;
  const codLinkPublico = filaCarta?.cod_link_publico ?? filaCarta?.COD_LINK_PUBLICO ?? null;

  // El backend reutiliza `cod_mensaje: 1002` (token vencido) para indicar que
  // la gestión CTS ya culminó: la fila vuelve con success:false y sin
  // json_data. El caller muestra la pantalla de éxito en vez del formulario.
  const yaCulmino = Number(filaCarta?.cod_mensaje) === 1002;

  // `cod_mensaje: 1003`: el token de interacción del link público expiró. El
  // caller reemplaza el formulario por un aviso para solicitar un nuevo link.
  const tokenExpirado = Number(filaCarta?.cod_mensaje) === 1003;

  return {
    jsonCarta: query.data?.jsonCarta ?? null,
    filaCarta,
    codLinkPublico,
    yaCulmino,
    mensajeCulmino: yaCulmino ? String(filaCarta?.mensaje ?? "") : "",
    tokenExpirado,
    mensajeTokenExpirado: tokenExpirado ? String(filaCarta?.mensaje ?? "") : "",
    refetch: query.refetch,
    isFetched: query.isFetched,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
  };
}
