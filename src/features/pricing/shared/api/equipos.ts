"use client";

import React from "react";

import { type Equipo, equipos } from "@/features/catalogos/api/equipos";

/* ==========================================================================
 * EQUIPOS OPERATIVOS
 *
 * Única consulta de equipos de pricing: catálogo `equipos` de
 * @/features/catalogos (GET lista-equipo) filtrado por `equipo_operativo`
 * y activos. La usan Tarifas (método Equipo) y Cotizaciones (criterio
 * cod_equipo) como opciones { value, label }.
 * ========================================================================== */

const FILTROS_OPERATIVOS = { equipo_operativo: true };

const COD_ESTADO_ACTIVO = 1;

export type EquipoOperativo = Equipo & {
  value: Equipo["cod_equipo"];
  label: string;
};

export const EQUIPOS_QUERY_KEY = equipos.keys.all;

export const equiposOperativosOptions = () => equipos.listaOptions(FILTROS_OPERATIVOS);

/** Etiqueta visible: "código - descripción" (o lo que haya de los dos). */
export function etiquetaEquipo(equipo: Pick<Equipo, "equipo_codigo" | "equipo_descripcion">) {
  return [equipo.equipo_codigo, equipo.equipo_descripcion]
    .map((parte) => parte.trim())
    .filter(Boolean)
    .join(" - ");
}

/** Equipos operativos y activos como opciones { value, label } (más los campos del API). */
export function useEquiposOperativos() {
  const consulta = equipos.useLista(FILTROS_OPERATIVOS);

  const opciones = React.useMemo<EquipoOperativo[]>(
    () =>
      (consulta.data ?? [])
        .filter((equipo) => Number(equipo.cod_estado) === COD_ESTADO_ACTIVO)
        .map((equipo) => ({ ...equipo, value: equipo.cod_equipo, label: etiquetaEquipo(equipo) })),
    [consulta.data],
  );

  return { ...consulta, opciones };
}
