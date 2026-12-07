"use client";

import { useCallback, useMemo } from "react";
import {
  actualizarJsonCartaInstruccionesPrivado,
  useActualizarJsonCartaInstruccionesPrivado,
} from "@/features/carta-instrucciones";
import { useCommitContextCts } from "@/features/embarques/components/cts-detalle/use-commit-context-cts";
import { useDatosCartaPrivada } from "@/features/embarques/components/cts-detalle/use-datos-carta-privada";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import type { FuenteCatalogos } from "../../shared/components/instrucciones/catalogos-carta";
import { areasDe } from "../../shared/lib/instrucciones/areas";
import { cambiosDeArea } from "../../shared/lib/instrucciones/bitacora";
import {
  type CartaReal,
  cartaDesdeFuente,
  type GuardadoArea,
  payloadDeArea,
} from "../../shared/lib/instrucciones/carta-real";
import { useBitacoraOperador } from "./use-bitacora-operador";
import { useDocumentosOperador } from "./use-documentos-operador";
import { useLinkCliente } from "./use-link-cliente";
import { useSeguimientoOperador } from "./use-seguimiento-operador";

const AREA_PRODUCTO = areasDe("operador").find((area) => area.id === "producto");

/**
 * Carta de instrucciones real del embarque para la vista del operador (#385).
 *
 * Lee con `useDatosCartaPrivada` (el mismo camino que el detalle CTS del
 * módulo actual: coordinación + carta del cliente) y la traduce a las áreas de
 * v2 (`cartaDesdeFuente`). `guardar` escribe un área en la carta con el mismo
 * endpoint privado y payload que el módulo actual, y vuelve a leerla.
 * `documentos`: los de la coordinación (área Documentos); `seguimiento`: las
 * actividades del embarque (área Seguimiento); `crear`: lo que usa «Crear
 * coordinación» (el mismo contexto del motor de commit que el módulo actual).
 */
export function useCartaInstrucciones(embarqueId: number | null) {
  const fuente = useDatosCartaPrivada({ embarqueId });
  const { mutateAsync, isPending } = useActualizarJsonCartaInstruccionesPrivado({
    // El backend responde HTTP 200 con `success: false` si no guardó.
    mutationFn: async (payload) => {
      const respuesta = await actualizarJsonCartaInstruccionesPrivado(payload);
      exigirExitoDeMutacion(respuesta, "Guardar instrucciones");
      return respuesta;
    },
    meta: { successMessage: "Instrucciones guardadas" },
  });

  const datos = useMemo<CartaReal | null>(
    () => (fuente.seccionesLoading ? null : cartaDesdeFuente(fuente, AREA_PRODUCTO)),
    [fuente],
  );

  const bitacora = useBitacoraOperador(embarqueId);
  const { registrar: registrarBitacora } = bitacora;
  const { refetchCartaCliente } = fuente;
  const guardar = useCallback(
    async (guardado: GuardadoArea) => {
      const payload = payloadDeArea(fuente, guardado);
      if (payload == null) return;
      try {
        await mutateAsync({ ...payload, cod_cotizacion_cabecera: fuente.cotizacionCabeceraId });
      } catch {
        // El toast de error lo pone el QueryClient; lo escrito queda en pantalla.
        return;
      }
      await refetchCartaCliente();
      // Bitácora: Producto, cuántos productos quedaron; las demás áreas, cada campo que cambió.
      const { area, valores, guardados: antes, filas, opciones } = guardado;
      void registrarBitacora({
        area: area.id,
        accion: "guardo",
        cambios:
          filas == null
            ? cambiosDeArea(area, valores, antes, opciones)
            : [
                {
                  campo: "Productos",
                  antes: String(fuente.cargasCarta.length),
                  despues: String(filas.length),
                },
              ],
      });
    },
    [fuente, mutateAsync, refetchCartaCliente, registrarBitacora],
  );

  const {
    entidadIdCliente,
    entidadIdClienteFacturacion,
    contactoIdCliente,
    catalogos,
    entidadesPublicas,
  } = fuente;
  const fuenteCatalogos = useMemo<FuenteCatalogos>(
    () => ({
      apiMode: "private",
      tokenReady: true,
      entidadIdCliente,
      entidadIdFacturacion: entidadIdClienteFacturacion,
      contactoIdFacturacion: contactoIdCliente,
      catalogos,
      modificadosEntidad: {
        shipper: entidadesPublicas.exportador._modificados,
        consignatario: entidadesPublicas.consignatario._modificados,
      },
    }),
    [
      entidadIdCliente,
      entidadIdClienteFacturacion,
      contactoIdCliente,
      catalogos,
      entidadesPublicas,
    ],
  );

  const link = useLinkCliente(fuente, embarqueId);
  const documentos = useDocumentosOperador(embarqueId, fuente.codFile);
  const commitContext = useCommitContextCts({ datos: fuente, embarqueId });
  const seguimiento = useSeguimientoOperador({
    embarqueId,
    embarqueData: fuente.embarqueData,
    entidadIdCliente: entidadIdCliente == null ? null : Number(entidadIdCliente),
    esPreCliente: fuente.esClientePreCliente,
  });

  return {
    datos,
    /** Link del cliente (vista pública de v2). */
    link,
    /** Para `ProveedorCatalogos` (selects de la carta). */
    fuenteCatalogos,
    /** Sin cotización no hay carta que leer ni guardar. */
    sinCarta: !fuente.loadingEmbarque && fuente.cotizacionCabeceraId == null,
    cargando: fuente.seccionesLoading,
    guardar,
    guardando: isPending,
    documentos,
    seguimiento,
    /** Bitácora de la carta (histórico de la coordinación). */
    bitacora,
    crear: {
      commitContext,
      embarqueData: fuente.embarqueData,
      idServicio: fuente.idServicio,
    },
  };
}
