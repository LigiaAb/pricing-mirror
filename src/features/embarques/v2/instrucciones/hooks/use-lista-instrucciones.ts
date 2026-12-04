"use client";

import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  extraerCodEstadoCartaInstrucciones,
  recuperarFilaCartaInstruccionesPrivado,
} from "@/features/carta-instrucciones";
import { type Coordinacion, useCoordinaciones } from "@/features/coordinaciones";
import {
  COD_CC_EMBARQUES,
  COD_EMPRESA_EMBARQUES,
  COD_MODULO_EMBARQUES,
  ESTADO_CTS,
} from "@/features/embarques/lib/constantes";
import { CACHE_DYNAMIC } from "@/shared/api/cache";
import { ESTADOS_CARTA } from "../../shared/lib/instrucciones/datos-maqueta";

/** Estado de la carta en la lista: «sin-carta» = el embarque no tiene cotización o la carta aún no existe. */
export type EstadoCartaLista = "completada" | "incompleta" | "sin-carta";

export type FilaInstrucciones = {
  embarqueId: number;
  cotizacionCabeceraId: number | null;
  codFile: string;
  cliente: string;
  origen: string;
  destino: string;
  tipoEmbarque: string;
  fechaInicio: string;
  responsable: string;
  /** `null` mientras se consulta su carta. */
  estadoCarta: EstadoCartaLista | null;
};

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor);

function estadoDe(codEstado: number | null): EstadoCartaLista {
  if (codEstado === ESTADOS_CARTA.completada.codigo) return "completada";
  return codEstado == null ? "sin-carta" : "incompleta";
}

/**
 * Embarques en CTS (estado 75) con el estado de su carta de instrucciones
 * (#419). Mismos endpoints que la lista del módulo actual: `useCoordinaciones`
 * y la fila de la carta por cotización (una consulta por cotización).
 */
export function useListaInstrucciones() {
  const {
    data = [],
    isLoading,
    isFetching,
    refetch,
  } = useCoordinaciones({
    cod_empresa: COD_EMPRESA_EMBARQUES,
    cod_cc: COD_CC_EMBARQUES,
    estado_id: ESTADO_CTS,
  });

  const coordinaciones = useMemo(
    () =>
      (data as Coordinacion[]).filter(
        (fila) => fila.estadoId === ESTADO_CTS && fila.embarqueId != null,
      ),
    [data],
  );

  const cotizaciones = useMemo(
    () => [
      ...new Set(
        coordinaciones
          .filter((fila) => fila.cotizacionCabeceraId != null)
          .map((fila) => Number(fila.cotizacionCabeceraId)),
      ),
    ],
    [coordinaciones],
  );

  const cartas = useQueries({
    queries: cotizaciones.map((cotizacionCabeceraId) => ({
      queryKey: ["carta-instrucciones-cod-estado", cotizacionCabeceraId],
      queryFn: async () =>
        extraerCodEstadoCartaInstrucciones(
          await recuperarFilaCartaInstruccionesPrivado({
            cod_cotizacion_cabecera: cotizacionCabeceraId,
            cod_modulo: COD_MODULO_EMBARQUES,
            cod_cc: COD_CC_EMBARQUES,
            cod_empresa: COD_EMPRESA_EMBARQUES,
          }),
        ),
      ...CACHE_DYNAMIC,
    })),
  });

  // Estado por cotización; `undefined` = aún consultando.
  const estadoPorCotizacion = new Map<number, EstadoCartaLista | undefined>(
    cotizaciones.map((cotizacion, indice) => {
      const consulta = cartas[indice];
      return [
        cotizacion,
        consulta?.isFetched
          ? estadoDe(consulta.isSuccess ? (consulta.data ?? null) : null)
          : undefined,
      ];
    }),
  );
  const claveEstados = cotizaciones
    .map((cotizacion) => `${cotizacion}:${estadoPorCotizacion.get(cotizacion) ?? "?"}`)
    .join(",");

  // biome-ignore lint/correctness/useExhaustiveDependencies: `claveEstados` resume `estadoPorCotizacion` (useQueries devuelve un arreglo nuevo en cada render).
  const filas = useMemo<FilaInstrucciones[]>(
    () =>
      coordinaciones.map((fila) => {
        const cotizacion =
          fila.cotizacionCabeceraId == null ? null : Number(fila.cotizacionCabeceraId);
        return {
          embarqueId: Number(fila.embarqueId),
          cotizacionCabeceraId: cotizacion,
          codFile: texto(fila.cod_file),
          cliente: texto(fila.cliente),
          origen: texto(fila.paisOrigen),
          destino: texto(fila.paisDestino),
          tipoEmbarque: texto(fila.tipoEmbarque),
          fechaInicio: texto(fila.fechaInicio),
          responsable: texto(fila.responsable),
          estadoCarta:
            cotizacion == null ? "sin-carta" : (estadoPorCotizacion.get(cotizacion) ?? null),
        };
      }),
    [coordinaciones, claveEstados],
  );

  return {
    filas,
    cargando: isLoading,
    clasificando: cartas.some((consulta) => !consulta.isFetched),
    recargando: isFetching,
    recargar: refetch,
  };
}
