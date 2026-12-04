"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import {
  extraerJsonCartaInstrucciones,
  useActualizarJsonCartaInstruccionesPublico,
  useCartaInstruccionesData,
} from "@/features/carta-instrucciones";
import { actualizarJsonCartaInstruccionesPublico } from "@/features/carta-instrucciones/api/mutations";
import type { CartaJsonPayload } from "@/features/carta-instrucciones/lib/carta-model";
import { useDatosCartaPublica } from "@/features/embarques/components/public/use-datos-carta-publica";
import type { CliInfo } from "@/features/embarques/lib/cli-info";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import type { FuenteCatalogos } from "../../../shared/components/instrucciones/catalogos-carta";
import { areasDe } from "../../../shared/lib/instrucciones/areas";
import {
  type CartaReal,
  cartaDesdeFuente,
  type FuenteCarta,
  type GuardadoArea,
  payloadCompletar,
  payloadDeArea,
} from "../../../shared/lib/instrucciones/carta-real";
import { ESTADOS_CARTA } from "../../../shared/lib/instrucciones/datos-maqueta";

type JsonRecord = Record<string, unknown>;

const AREA_PRODUCTO = areasDe("cliente").find((area) => area.id === "producto");

/** Respuesta del guardado: `cod_mensaje` 1002 = la gestión ya culminó (carta Completada). */
function mensajeCulminada(respuesta: unknown): string | null {
  const datos = ((respuesta ?? {}) as { data?: JsonRecord }).data ?? {};
  const mensaje = String(datos.mensaje ?? "");
  if (Number(datos.cod_mensaje) === 1002 || /culmin/i.test(mensaje)) {
    return mensaje || "La gestión ya culminó de manera satisfactoria";
  }
  return null;
}

/**
 * Carta de instrucciones de la vista del cliente (#385), con el token del link.
 *
 * Lee con `useDatosCartaPublica` (el mismo camino que la vista pública del
 * módulo actual) y la traduce a las áreas de v2 (`cartaDesdeFuente`, igual que
 * el operador). `guardar` escribe un área con el endpoint público
 * (`actualizar-json-link`) y el payload de `payloadDeArea` (más la entidad
 * relacionada, como v1); `completar` guarda la carta tal cual con estado
 * Completada (83). Como v1: el back responde 1002 si la carta ya se completó
 * (pantalla «Formulario registrado») y, tras guardar, se escribe la carta
 * nueva en la caché (el back puede tardar en reflejarla al releer).
 */
export function useCartaCliente({
  embarqueId,
  cliInfo,
  tokenReady,
}: {
  embarqueId: number;
  cliInfo: CliInfo;
  tokenReady: boolean;
}) {
  const queryClient = useQueryClient();
  const publica = useDatosCartaPublica({ embarqueId, cliInfo, tokenReady });
  // Misma consulta que usa `useDatosCartaPublica` (caché): da la fila (estado de la carta).
  const { filaCarta } = useCartaInstruccionesData({
    apiMode: "public",
    embarqueId,
    enabled: tokenReady,
  });

  const fuente = useMemo<FuenteCarta>(
    () => ({
      jsonCartaCliente: publica.jsonCartaCliente,
      filaCartaCliente: filaCarta,
      cotizacionCabeceraId: null,
      cartaListaCoordinacionGuardada: publica.cartaListaCoordinacionGuardada,
      listaCoordinacion: publica.listaCoordinacion,
      // El aviso de Pre-Cliente solo lo ve el operador.
      esClientePreCliente: false,
      entidadIdShipperCoord: publica.entidadIdShipperCoord,
      entidadIdConsignatarioCoord: publica.entidadIdConsignatarioCoord,
      entidadesPublicas: publica.entidadesPublicas,
      facturacionPublica: publica.facturacionPublica,
      notificacionesPublica: publica.notificacionesPublica,
      detallesData: publica.detallesData,
      cargasCarta: publica.cargas,
      showCropaDocs: publica.showCropaDocs,
      codFile: String(publica.listaCoordinacion.codFile ?? publica.codFile ?? ""),
    }),
    [publica, filaCarta],
  );

  const datos = useMemo<CartaReal | null>(
    () => (publica.seccionesLoading ? null : cartaDesdeFuente(fuente, AREA_PRODUCTO)),
    [publica.seccionesLoading, fuente],
  );

  const fuenteCatalogos = useMemo<FuenteCatalogos>(
    () => ({
      apiMode: "public",
      tokenReady,
      entidadIdCliente: cliInfo.entidad_id,
      catalogos: publica.catalogos,
    }),
    [tokenReady, cliInfo.entidad_id, publica.catalogos],
  );

  /** El back responde HTTP 200 con `success: false` si no guardó; 1002 no es error. */
  const mutationFn = async (payload: Record<string, unknown>) => {
    const respuesta = await actualizarJsonCartaInstruccionesPublico(payload);
    if (mensajeCulminada(respuesta) == null) {
      exigirExitoDeMutacion(respuesta, "Guardar instrucciones");
    }
    return respuesta;
  };
  const guardado = useActualizarJsonCartaInstruccionesPublico({
    mutationFn,
    meta: {
      successMessage: (respuesta) =>
        mensajeCulminada(respuesta) == null ? "Instrucciones guardadas" : "",
    },
  });
  // Completar: el resultado lo da la pantalla «Formulario registrado» (sin toast de éxito).
  const completado = useActualizarJsonCartaInstruccionesPublico({ mutationFn });

  /** Mensaje de la pantalla «Formulario registrado» tras completar (o si ya estaba completada). */
  const [culmino, setCulmino] = useState<string | null>(null);

  const { refetchCarta, refetchFilaCarta, refetchEntidadesRelacionadas } = publica;
  const enviar = useCallback(
    async (
      mutar: (payload: Record<string, unknown>) => Promise<unknown>,
      payload: CartaJsonPayload,
      codEstado?: number,
    ): Promise<"ok" | "culmino" | "error"> => {
      let respuesta: unknown;
      try {
        respuesta = await mutar({
          ...payload,
          token_interaccion: cliInfo.token_interaccion,
          version_app: String(cliInfo.version_app ?? cliInfo.app_version ?? "0.0.2"),
          ...(codEstado === undefined ? {} : { cod_estado: codEstado }),
        });
      } catch {
        // El toast de error lo pone el QueryClient; lo escrito queda en pantalla.
        return "error";
      }
      const mensaje = mensajeCulminada(respuesta);
      if (mensaje != null) {
        setCulmino(mensaje);
        return "culmino";
      }
      await Promise.all([refetchCarta(), refetchFilaCarta(), refetchEntidadesRelacionadas()]);
      const jsonCarta = extraerJsonCartaInstrucciones({ data: payload });
      if (jsonCarta) {
        queryClient.setQueryData(
          ["carta-instrucciones-data", "public", embarqueId],
          (previo: { filaCarta?: unknown } | undefined) => ({
            jsonCarta,
            filaCarta: previo?.filaCarta ?? null,
          }),
        );
      }
      return "ok";
    },
    [
      cliInfo,
      embarqueId,
      queryClient,
      refetchCarta,
      refetchFilaCarta,
      refetchEntidadesRelacionadas,
    ],
  );

  const { mutateAsync: guardarJson } = guardado;
  const guardar = useCallback(
    async (area: GuardadoArea) => {
      const payload = payloadDeArea(fuente, area, {
        entidadesRelacionadas: publica.allEntidades,
      });
      if (payload == null) return;
      await enviar(guardarJson, payload);
    },
    [fuente, publica.allEntidades, enviar, guardarJson],
  );

  const { mutateAsync: completarJson } = completado;
  /** Guarda la carta con estado Completada; `true` si quedó completada. */
  const completar = useCallback(async (): Promise<boolean> => {
    const resultado = await enviar(
      completarJson,
      payloadCompletar(fuente),
      ESTADOS_CARTA.completada.codigo,
    );
    if (resultado === "ok") setCulmino("");
    return resultado !== "error";
  }, [enviar, completarJson, fuente]);

  return {
    datos,
    /** Para `ProveedorCatalogos` (selects de la carta, endpoints públicos). */
    fuenteCatalogos,
    cargando: !tokenReady || publica.seccionesLoading,
    /** Carta Completada: al abrir el link (1002 o estado 83) o tras «Completar». */
    completada:
      culmino != null ||
      publica.yaCulmino ||
      Number(filaCarta?.cod_estado ?? filaCarta?.COD_ESTADO) === ESTADOS_CARTA.completada.codigo,
    mensajeCompletada: culmino || publica.mensajeCulmino,
    tokenExpirado: publica.tokenExpirado,
    guardar,
    guardando: guardado.isPending,
    completar,
    completando: completado.isPending,
  };
}
