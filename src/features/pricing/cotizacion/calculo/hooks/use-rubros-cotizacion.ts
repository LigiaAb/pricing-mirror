"use client";

import React from "react";
import type { RubroCalculo } from "../api/calculo-cotizacion";
import { procesarRubrosCalculados } from "../lib/procesar-rubros-calculados";
import {
  normalizarRubrosGuardados,
  type RubroGuardado,
  separarRubrosGuardados,
} from "../lib/rubros-guardados";
import type { SpotsRechazados } from "../lib/spot-rubros";

import type { Id } from "../lib/tipos";
import { useCatalogosCotizacion } from "./use-catalogos-cotizacion";

type Props = {
  lectura: boolean;

  /* ===========================
   * CÁLCULO VIVO
   * =========================== */

  rubrosCalculados?: RubroCalculo[];

  entidadSeleccionadaId?: Id | null;

  categoriaSeleccionada?: string | null;

  codRubroFleteSeleccionado?: Id | null;

  codServicioFleteSeleccionado?: Id | null;

  valorCw?: unknown;

  /* ===========================
   * LECTURA
   * =========================== */

  rubrosGuardados?: RubroGuardado[];

  /** `es_spot` (ES_SPOT) de la versión abierta: marca el flete guardado como SPOT. */
  versionSpot?: boolean;

  /** Spot rechazados de la versión abierta: vuelven a su venta original. */
  spotsRechazados?: SpotsRechazados | undefined;

  /** Define el texto del detalle de flete (ver lib/detalle-flete.ts). */
  codTipoTransporte?: Id | null;
};

export function useRubrosCotizacion({
  lectura,

  rubrosCalculados = [],

  entidadSeleccionadaId,

  categoriaSeleccionada,

  codRubroFleteSeleccionado,

  codServicioFleteSeleccionado,

  valorCw,

  rubrosGuardados = [],

  versionSpot = false,

  spotsRechazados,

  codTipoTransporte,
}: Props) {
  const catalogos = useCatalogosCotizacion();

  const {
    categoriasTransporte: categorias,
    monedas,
    rubros: rubrosCatalogo,
    servicios: serviciosCatalogo,
    proveedores: entidades,
  } = catalogos.calculo;

  const { codigosFletes } = catalogos;

  const rubrosLectura = React.useMemo(() => {
    if (!lectura) {
      return null;
    }

    const normalizados = normalizarRubrosGuardados({
      rubros: rubrosGuardados,

      rubrosCatalogo,

      serviciosCatalogo,

      monedas,

      entidades,

      versionSpot,

      codigosFletes,

      spotsRechazados,
    });

    return separarRubrosGuardados(normalizados);
  }, [
    lectura,
    rubrosGuardados,
    rubrosCatalogo,
    serviciosCatalogo,
    monedas,
    entidades,
    versionSpot,
    codigosFletes,
    spotsRechazados,
  ]);

  const rubrosCalculo = React.useMemo(() => {
    if (lectura) {
      return null;
    }

    return procesarRubrosCalculados({
      rubros: rubrosCalculados,

      entidadSeleccionadaId: entidadSeleccionadaId ?? null,

      categoriaSeleccionada: categoriaSeleccionada ?? null,

      codRubroFleteSeleccionado: codRubroFleteSeleccionado ?? null,

      codServicioFleteSeleccionado: codServicioFleteSeleccionado ?? null,

      valorCw,

      categorias,

      monedas,

      serviciosCatalogo,

      codTipoTransporte: codTipoTransporte ?? null,
    });
  }, [
    lectura,
    rubrosCalculados,
    codTipoTransporte,
    entidadSeleccionadaId,
    categoriaSeleccionada,
    codRubroFleteSeleccionado,
    codServicioFleteSeleccionado,
    valorCw,
    categorias,
    monedas,
    serviciosCatalogo,
  ]);

  const resultado = lectura ? rubrosLectura : rubrosCalculo;

  return {
    rubrosDueCarrier: resultado?.rubrosDueCarrier ?? [],

    rubrosDueAgent: resultado?.rubrosDueAgent ?? [],

    rubrosScalling: resultado?.rubrosScalling ?? [],
  };
}
