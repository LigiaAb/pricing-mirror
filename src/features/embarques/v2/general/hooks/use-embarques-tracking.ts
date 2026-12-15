"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { tipos } from "@/features/catalogos";
import {
  type Coordinacion,
  coordinacionesQueryOptions,
  useUpdateCoordinacionEstado,
} from "@/features/coordinaciones";
import {
  COD_CC_EMBARQUES,
  COD_EMPRESA_EMBARQUES,
  ESTADO_CTS,
} from "@/features/embarques/lib/constantes";
import { useContextoOperativoStore } from "@/features/shell";
import type { ActualizarEstadoTrackingPayload } from "@/features/tracking";
import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http } from "@/shared/api/client";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import { pasoDeEstadoTracking } from "../../shared/lib/operacion";
import type { CoordinacionTracking, EmbarqueMaqueta } from "../../shared/lib/tipos";
import { operacionDeEmbarque } from "../lib/registro-operaciones";
import { type TramosEmbarque, useTramosEmbarques } from "./use-tramos-embarques";

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor);

/**
 * Fila de la vista general a partir de una coordinación real. Solo trae lo que
 * la lista de coordinaciones ya tiene (los mismos campos que la tabla de
 * tracking del módulo actual) más ETD, ETA y aerolínea de sus tramos.
 * `codCc` es el centro de costo con el que se pidió la lista (todas las filas
 * son de ese centro de costo): define exportación o importación (#551).
 * `pasoActual` sale del estado del tracking (`pasoDeEstadoTracking`).
 */
function embarqueDeCoordinacion(
  fila: Coordinacion,
  tramos: TramosEmbarque | undefined,
  codCc: number,
): EmbarqueMaqueta {
  const codFile = texto(fila.cod_file);
  const embarque: EmbarqueMaqueta = {
    coordinacion: fila.coordinacion,
    cod_file: codFile,
    estadoId: fila.estadoId,
    seg_coord_id: Number(fila.seg_coord_id),
    estado_id_tracking: Number(fila.estado_id_tracking ?? 0),
    id: Number(fila.coordinacion),
    codFile,
    cliente: texto(fila.cliente),
    tipoTransporte: texto(fila.tipoEmbarque),
    codCc,
    servicio: texto(fila.servicio),
    origen: texto(fila.paisOrigen),
    destino: texto(fila.paisDestino),
    carrier: tramos?.carrier || "—",
    etd: tramos?.etd ?? "",
    eta: tramos?.eta ?? "",
    estado: texto(fila.estado),
    fechaInicio: texto(fila.fechaInicio),
    pasoActual: 1,
  };
  const operacion = operacionDeEmbarque(embarque);
  if (!operacion) return embarque;
  const fin = fila.estado_fin_tracking;
  return {
    ...embarque,
    pasoActual: pasoDeEstadoTracking(
      operacion,
      embarque.estado_id_tracking ?? 0,
      Number(fin ?? 0) === 1,
    ),
  };
}

type Movimiento = { embarque: CoordinacionTracking; payload: ActualizarEstadoTrackingPayload };

/**
 * Embarques de la vista general y su tracking interactivo, con los mismos
 * endpoints que la pantalla de tracking del módulo actual (`TrackingVista`):
 *
 * - `embarques`: coordinaciones de la empresa y centro de costo con tracking
 *   (`seg_coord_id`) y con las instrucciones finalizadas: las que siguen en CTS
 *   (estado 75) no salen; «Crear coordinación» de Instrucciones las pasa a 40.
 *   ETD, ETA y aerolínea salen de los tramos (`useTramosEmbarques`).
 * - `codTipoDe`: tipo de tracking del embarque (catálogo
 *   `EMBARQUE_AEREO_EXPORTACIOES` del transporte, sin sufijo).
 * - `actualizar`: guarda el movimiento del tracking (estado del seguimiento y
 *   estado de tracking de la coordinación) y reconsulta. Un solo toast.
 */
export function useEmbarquesTracking() {
  const empresa = useContextoOperativoStore((state) => state.currentEmpresa);
  const centroCosto = useContextoOperativoStore((state) => state.currentCentroCosto);

  const codEmpresa = empresa?.cod_empresa ?? COD_EMPRESA_EMBARQUES;
  const codCc = centroCosto?.cod_cc ?? COD_CC_EMBARQUES;
  const query = useQuery(coordinacionesQueryOptions({ cod_empresa: codEmpresa, cod_cc: codCc }));
  const { refetch: recargarCoordinaciones } = query;
  const { porEmbarque, recargar: recargarTramos } = useTramosEmbarques(
    Number(codEmpresa),
    Number(codCc),
  );
  const refetch = useCallback(
    () => Promise.all([recargarCoordinaciones(), recargarTramos()]),
    [recargarCoordinaciones, recargarTramos],
  );

  const embarques = useMemo<EmbarqueMaqueta[]>(
    () =>
      ((query.data ?? []) as Coordinacion[])
        .filter((fila) => !!fila.seg_coord_id && Number(fila.estadoId) !== ESTADO_CTS)
        .map((fila) =>
          embarqueDeCoordinacion(fila, porEmbarque.get(Number(fila.coordinacion)), Number(codCc)),
        ),
    [query.data, porEmbarque, codCc],
  );

  const { data: tiposTracking } = tipos.useLista({ tipo_tabla: "EMBARQUE_AEREO_EXPORTACIOES" });
  const { data: tiposTransporte } = tipos.useLista({ tipo_tabla: "TRANSPORTE" });

  const codTipoDe = useCallback(
    (embarque: EmbarqueMaqueta | null): number => {
      if (!embarque) return 0;
      const transporte = tiposTransporte?.find(
        (tipo) => String(tipo.nomTipo) === embarque.tipoTransporte,
      );
      if (!transporte) return 0;
      const tracking = tiposTracking?.find((tipo) => {
        const [tipoTransporte, sufijo] = tipo.nomTipo.split("-");
        return transporte.nomTipo === (tipoTransporte ?? "") && !sufijo;
      });
      return tracking ? Number(tracking.codTipo) : 0;
    },
    [tiposTracking, tiposTransporte],
  );

  // Una acción = un toast: las mutaciones internas van en silencio. El seguimiento
  // se envía con `http.post` directo porque `useActualizarEstadoEmbKb` no acepta
  // opciones y siempre mostraría su propio toast de éxito.
  const { mutateAsync: actualizarEstadoCoordinacion } = useUpdateCoordinacionEstado({
    meta: { silent: true },
  });
  const { mutateAsync: mover } = useMutation({
    mutationFn: async ({ embarque, payload }: Movimiento) => {
      const respuesta = await http.post<ApiMutationResponse>(
        "/api/appweb/actualiza-estado-emb-kb",
        {
          cod_interno: embarque.seg_coord_id ?? 0,
          cod_estado: payload.codEstado,
          fecha_segui: payload.fechaSeguimiento,
          notificar_paso_actual: false,
          ...(payload.observacion ? { observacion: payload.observacion } : {}),
          ...(payload.descripcionPasoActual
            ? { paso_descripcion: payload.descripcionPasoActual }
            : {}),
          ...(payload.descripcionPasoNuevo
            ? { paso_descripcion_nuevo: payload.descripcionPasoNuevo }
            : {}),
          ...(payload.finalizando ? { estado_final: true } : {}),
        },
      );
      // El backend responde HTTP 200 con `success: false` si no guardó.
      exigirExitoDeMutacion(respuesta, "Actualizar tracking");
      await actualizarEstadoCoordinacion({
        embarque_id: Number(embarque.coordinacion),
        cod_file: String(embarque.cod_file),
        cod_estado_actual: Number(embarque.estadoId),
        cod_estado_siguiente: embarque.estadoId ?? 0,
        cod_estado_tracking: Number(payload.codEstado),
      });
    },
    meta: { successMessage: "Tracking actualizado" },
  });

  const actualizar = useCallback(
    async (embarque: CoordinacionTracking, payload: ActualizarEstadoTrackingPayload) => {
      try {
        await mover({ embarque, payload });
      } catch {
        // El toast de error lo pone el QueryClient; el tracking queda como estaba.
        return;
      }
      await refetch();
    },
    [mover, refetch],
  );

  return {
    embarques,
    cargando: query.isLoading,
    recargando: query.isFetching,
    recargar: refetch,
    codTipoDe,
    actualizar,
  };
}
