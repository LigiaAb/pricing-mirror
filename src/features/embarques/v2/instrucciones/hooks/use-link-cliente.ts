"use client";

import { useCallback, useState } from "react";
import { useGenerarLinkCartaInstruccionesPrivado } from "@/features/carta-instrucciones";
import { generarLinkCartaInstruccionesPrivado } from "@/features/carta-instrucciones/api/mutations";
import {
  COD_CC_EMBARQUES,
  COD_EMPRESA_EMBARQUES,
  COD_MODULO_EMBARQUES,
} from "@/features/embarques/lib/constantes";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import { RUTA_PUBLICA_INSTRUCCIONES, urlDeRespuesta } from "../../shared/lib/instrucciones/link";

type JsonRecord = Record<string, unknown>;

/** Lo que usa el link de `useDatosCartaPrivada` (módulo actual). */
export type FuenteLink = {
  /** `Coordinacion` del módulo actual: interfaz sin firma de índice, por eso `object`. */
  embarqueData: object | null | undefined;
  cotizacionCabeceraId: unknown;
  entidadIdCliente: unknown;
  jsonCartaCliente: JsonRecord | null;
  filaCartaCliente: JsonRecord | null;
  listaCoordinacion: JsonRecord;
  cargas: readonly unknown[];
  fechasMovData: readonly unknown[];
};

/**
 * Genera el link del cliente con el mismo endpoint y payload que v1
 * (`useLinkClienteCts`): la carta actual como `json_data` (o el armado inicial
 * si aún no hay carta) y `json_data_usuario` tal cual, para conservar el
 * borrador del cliente. Cambia solo la ruta: la vista del cliente de v2
 * (`RUTA_PUBLICA_INSTRUCCIONES`). El link no se guarda en la coordinación:
 * vence en 6 horas, se genera uno nuevo cada vez.
 */
export function useLinkCliente(fuente: FuenteLink, embarqueId: number | null) {
  const [link, setLink] = useState("");
  const { mutateAsync, isPending } = useGenerarLinkCartaInstruccionesPrivado({
    // El back responde HTTP 200 con `success: false` (ej. carta ya Completada).
    mutationFn: async (payload) => {
      const respuesta = await generarLinkCartaInstruccionesPrivado(payload);
      exigirExitoDeMutacion(respuesta, "Generar link del cliente");
      return respuesta;
    },
    meta: { successMessage: "Link del cliente generado" },
  });

  const generar = useCallback(
    async (enviarNotificacion: boolean) => {
      setLink("");
      if (fuente.cotizacionCabeceraId == null || embarqueId == null) return;
      const fila = fuente.filaCartaCliente ?? {};
      const datos: JsonRecord = { ...fuente.embarqueData };
      try {
        const respuesta = await mutateAsync({
          entidad_id: Number(fuente.entidadIdCliente ?? 0),
          cod_cotizacion_cabecera: Number(fuente.cotizacionCabeceraId),
          embarque_id: embarqueId,
          cod_modulo: COD_MODULO_EMBARQUES,
          cod_cc: Number(datos.cod_cc ?? datos.centroId ?? COD_CC_EMBARQUES),
          cod_empresa: Number(datos.cod_empresa ?? datos.empresaId ?? COD_EMPRESA_EMBARQUES),
          endpoint_front: globalThis.location.origin,
          url_front: RUTA_PUBLICA_INSTRUCCIONES,
          json_data: fuente.jsonCartaCliente ?? {
            "lista-coordinacion": fuente.listaCoordinacion,
            "lista-coordinacion-carga": fuente.cargas,
            "lista-coordinacion-fecha-mov": fuente.fechasMovData,
          },
          json_data_usuario:
            fila.json_data_usuario ?? fila.JSON_DATA_USUARIO ?? fila.jsonDataUsuario ?? null,
          enviar_notificacion: enviarNotificacion,
        });
        setLink(urlDeRespuesta(respuesta));
      } catch {
        // El toast de error lo pone el QueryClient.
      }
    },
    [fuente, embarqueId, mutateAsync],
  );

  return { link, generar, generando: isPending, limpiar: () => setLink("") };
}
