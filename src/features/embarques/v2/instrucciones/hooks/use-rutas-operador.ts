"use client";

import { useCallback, useMemo } from "react";
import { paises, puntosEnlace } from "@/features/catalogos";
import {
  useActualizarCoordinacionLegs,
  useCoordinacion,
  useCoordinacionLegs,
  useInsertarCoordinacionLegs,
} from "@/features/coordinaciones";
import { useFetchEntidadConfiguracion } from "@/features/entidades";
import type { OpcionCatalogoCampo } from "../../shared/lib/instrucciones/tipos";
import { type FilaRuta, filasRutas, payloadRuta, type ValoresRuta } from "../lib/rutas";

type JsonRecord = Record<string, unknown>;

/**
 * Lista de la API leída como registros sueltos. Recibe `unknown` porque los
 * tipos de los hooks (`Entidad`, `CoordinacionGasto`, …) son interfaces sin
 * firma de índice y no se pueden convertir directo a `JsonRecord[]`.
 */
const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

/** Aerolíneas: entidades con la configuración 8, como `RutasSection`. */
const CONFIGURACION_AEROLINEAS = 8;

export type OpcionPuerto = OpcionCatalogoCampo & { codPais: string };

/**
 * Rutas del embarque para la vista del operador: los tramos migrados a la
 * coordinación (copiados del Scalling de la cotización, `useCoordinacionLegs`);
 * catálogos de aerolíneas, países y aeropuertos; `guardar`
 * inserta o actualiza el tramo, como `RutasSection` del módulo actual.
 */
export function useRutasOperador(embarqueId: number | null) {
  const { data: coordinacion } = useCoordinacion(embarqueId ?? undefined);
  const c = useMemo(() => (coordinacion ?? {}) as JsonRecord, [coordinacion]);
  const idEmbarque = (c.embarqueId ?? null) as number | null;
  const {
    data: legs = [],
    isLoading,
    refetch,
  } = useCoordinacionLegs(
    idEmbarque ?? undefined,
    (c.centroId ?? 16) as number,
    (c.empresaId ?? 1) as number,
  );
  const { mutateAsync: insertar, isPending: insertando } = useInsertarCoordinacionLegs({
    meta: { successMessage: "Ruta agregada correctamente" },
  });
  const { mutateAsync: actualizar, isPending: actualizando } = useActualizarCoordinacionLegs({
    meta: { successMessage: "Ruta actualizada correctamente" },
  });

  const { data: aerolineas = [] } = useFetchEntidadConfiguracion({
    configuracion_id: CONFIGURACION_AEROLINEAS,
  });
  const { data: listaPaises = [] } = paises.useLista({});
  const { data: listaPuertos = [] } = puntosEnlace.useLista({});

  const opciones = useMemo(
    () => ({
      aerolineas: registros(aerolineas).map((a) => ({
        value: String(a.entidadId ?? ""),
        label: String(a.entidadNombre ?? a.configuracionDescripcion ?? a.entidadId ?? ""),
      })),
      paises: listaPaises.map((p) => ({ value: String(p.cod_pais), label: p.nombre_pais })),
      puertos: listaPuertos.map(
        (p): OpcionPuerto => ({
          value: String(p.cod_puntoenlace),
          label: p.label,
          codPais: String(p.cod_pais),
        }),
      ),
    }),
    [aerolineas, listaPaises, listaPuertos],
  );

  const guardados = registros(legs);
  const filas = useMemo(() => filasRutas(guardados), [guardados]);

  const guardar = useCallback(
    async (fila: FilaRuta, indice: number, valores: ValoresRuta): Promise<boolean> => {
      const guardado = guardados.find((leg) => String(leg.embLegsId) === fila.id) ?? {};
      const payload = payloadRuta(
        valores,
        { id: fila.id, guardado, orden: Number(guardado.orden ?? indice + 1) },
        c,
      );
      try {
        await (fila.id == null ? insertar(payload) : actualizar(payload));
      } catch {
        // El toast de error lo pone el QueryClient; el diálogo queda abierto.
        return false;
      }
      await refetch();
      return true;
    },
    [guardados, c, insertar, actualizar, refetch],
  );

  return {
    filas,
    opciones,
    cargando: idEmbarque == null || isLoading,
    guardar,
    guardando: insertando || actualizando,
  };
}

export type RutasOperador = ReturnType<typeof useRutasOperador>;
