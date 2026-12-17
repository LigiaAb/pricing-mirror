"use client";

import { useCallback, useMemo } from "react";
import {
  actualizarJsonCartaInstruccionesPrivado,
  useActualizarJsonCartaInstruccionesPrivado,
} from "@/features/carta-instrucciones";
import { relacionTipo } from "@/features/catalogos";
import { useCommitContextCts } from "@/features/embarques/components/cts-detalle/use-commit-context-cts";
import { useDatosCartaPrivada } from "@/features/embarques/components/cts-detalle/use-datos-carta-privada";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import type { FuenteCatalogos } from "../../shared/components/instrucciones/catalogos-carta";
import { areasDe } from "../../shared/lib/instrucciones/areas";
import { cambiosDeArea } from "../../shared/lib/instrucciones/bitacora";
import {
  type CartaReal,
  cartaDesdeFuente,
  conContactoId,
  contactoNuevoDe,
  type GuardadoArea,
  payloadDeArea,
} from "../../shared/lib/instrucciones/carta-real";
import { serviciosDeTransporte } from "../../shared/lib/instrucciones/catalogos";
import type { ValoresArea } from "../../shared/lib/instrucciones/estado";
import { useBitacoraOperador } from "./use-bitacora-operador";
import { useDocumentosOperador } from "./use-documentos-operador";
import { useLinkCliente } from "./use-link-cliente";
import { useRegistrarContacto } from "./use-registrar-contacto";
import { useSeguimientoOperador } from "./use-seguimiento-operador";

const AREA_PRODUCTO = areasDe("operador").find((area) => area.id === "producto");

/**
 * Link de la fila de la carta que se leyó (`fila-carta-instrucciones`: cotización +
 * módulo + centro de costo + empresa). El guardado privado lo manda para escribir
 * en esa misma fila: solo con la cotización, el back buscaba por `LLAVE` y podía
 * tomar la fila de otro módulo con la misma llave; se guardaba ahí y al recargar
 * el consignatario no aparecía (#533).
 */
function linkDeFila(fila: Record<string, unknown> | null): { cod_link_publico?: number } {
  const id = Number(fila?.cod_link_publico ?? fila?.COD_LINK_PUBLICO ?? fila?.LINK_ID);
  return Number.isInteger(id) && id > 0 ? { cod_link_publico: id } : {};
}

/**
 * Carta de instrucciones real del embarque para la vista del operador (#385).
 *
 * Lee con `useDatosCartaPrivada` (el mismo camino que el detalle CTS del
 * módulo actual: coordinación + carta del cliente) y la traduce a las áreas de
 * v2 (`cartaDesdeFuente`). `guardar` escribe un área en la carta con el mismo
 * endpoint privado que el módulo actual y el mismo payload que la vista del
 * cliente (con la entidad relacionada, #533), en la misma fila que leyó
 * (`cod_link_publico`, #533), y vuelve a leerla.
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
  const registrarContacto = useRegistrarContacto(fuente.embarqueData);
  const guardar = useCallback(
    async (inicial: GuardadoArea): Promise<ValoresArea | undefined> => {
      // Contacto nuevo («Nuevo», sin id): primero al maestro, para que tenga id y
      // se pueda consultar; la carta guarda ese id (#471).
      const nuevo = contactoNuevoDe(inicial);
      const id = nuevo == null ? null : await registrarContacto(nuevo);
      const guardado = id == null ? inicial : conContactoId(inicial, id);
      // Mismo JSON que la vista del cliente: Shipper y Consignatario llevan también
      // la entidad relacionada (`recuperar-datos-entidad-relacionada`, #533).
      const payload = payloadDeArea(fuente, guardado, {
        entidadesRelacionadas: fuente.allEntidades,
      });
      if (payload == null) return undefined;
      try {
        await mutateAsync({
          ...payload,
          cod_cotizacion_cabecera: fuente.cotizacionCabeceraId,
          ...linkDeFila(fuente.filaCartaCliente),
        });
      } catch {
        // El toast de error lo pone el QueryClient; lo escrito queda en pantalla.
        return undefined;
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
      return id == null ? undefined : guardado.valores;
    },
    [fuente, mutateAsync, refetchCartaCliente, registrarBitacora, registrarContacto],
  );

  // Tipo de servicio: el del transporte del embarque, como Cotizaciones (el de
  // `useDatosCartaPrivada` sale de la tabla de tipos y no tiene esos códigos).
  const { data: relaciones } = relacionTipo.useLista({ cod_estado: 1 });
  const codTransporte = fuente.embarqueData?.tipo_id_embarque ?? null;
  const catalogos = useMemo(
    () => ({
      ...fuente.catalogos,
      servicios: serviciosDeTransporte(relaciones, codTransporte),
    }),
    [fuente.catalogos, relaciones, codTransporte],
  );
  const { entidadIdCliente, entidadIdClienteFacturacion, contactoIdCliente, entidadesPublicas } =
    fuente;
  const fuenteCatalogos = useMemo<FuenteCatalogos>(
    () => ({
      apiMode: "private",
      tokenReady: true,
      entidadIdCliente,
      entidadIdFacturacion: entidadIdClienteFacturacion,
      contactoIdFacturacion: contactoIdCliente,
      catalogos,
      transporte: datos?.carta.transporte,
      modificadosEntidad: {
        shipper: entidadesPublicas.exportador._modificados,
        consignatario: entidadesPublicas.consignatario._modificados,
      },
    }),
    [
      datos?.carta.transporte,
      entidadIdCliente,
      entidadIdClienteFacturacion,
      contactoIdCliente,
      catalogos,
      entidadesPublicas,
    ],
  );

  const link = useLinkCliente(fuente, embarqueId);
  const documentos = useDocumentosOperador(embarqueId, fuente.codFile);
  const commitContextBase = useCommitContextCts({ datos: fuente, embarqueId });
  // «Crear coordinación» resuelve el servicio elegido con el mismo catálogo.
  const commitContext = useMemo(
    () => ({
      ...commitContextBase,
      catalogos: { ...commitContextBase.catalogos, tiposServicioCatalog: catalogos.servicios },
    }),
    [commitContextBase, catalogos.servicios],
  );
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
