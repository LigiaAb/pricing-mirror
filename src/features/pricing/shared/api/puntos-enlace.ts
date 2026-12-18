import { useQuery } from "@tanstack/react-query";
import React from "react";
import { z } from "zod";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";
import type { PuntoEnlaceCatalog } from "../hooks/use-catalogos-pricing";

/*
 * Puntos de enlace sin descargar el catálogo completo (14 000+ puntos, ~3.4 MB):
 * - `buscarPuntosEnlace`: por código o nombre al escribir (mín. 3 letras; país y tipo opcionales).
 * - `usePuntosEnlacePorId`: solo los puntos que se muestran (guardados en rutas, scalling, legs…).
 * Mismo formato que el catálogo: `value` = cod_puntoenlace, `label` = "CÓDIGO - NOMBRE".
 */

const ENDPOINT = "/api/appweb/busqueda-punto-enlace-tarifa";

export const MIN_BUSQUEDA_PUNTO_ENLACE = 3;

const puntoEnlaceSchema = z.object({
  cod_puntoenlace: z.number(),
  codigo: z.string().catch(""),
  nombre: z.string().catch(""),
  cod_pais: z.number(),
  nombre_pais: z.string().catch(""),
  cod_tipo: z.number(),
  tipo_descripcion: z.string().catch(""),
  cod_estado: z.number(),
  estado_desc: z.string().catch(""),
});

type Id = string | number;

/** Arreglo vacío estable (evita recalcular memos en cada render). */
const SIN_PUNTOS: PuntoEnlaceCatalog[] = [];

async function consultar(params: Record<string, unknown>, nombre: string) {
  const registros = parseEnvelope(
    await http.get<unknown>(ENDPOINT, { params }),
    puntoEnlaceSchema,
    nombre,
  );

  // Un punto puede venir más de una vez (varias identificaciones): se deja el primero.
  const porId = new Map<number, PuntoEnlaceCatalog>();
  for (const punto of registros) {
    if (porId.has(punto.cod_puntoenlace)) continue;
    porId.set(punto.cod_puntoenlace, {
      ...punto,
      value: punto.cod_puntoenlace,
      label: `${punto.codigo} - ${punto.nombre}`,
    });
  }
  return [...porId.values()];
}

/** Busca puntos por código o nombre; `codPais` / `codTipo` acotan la búsqueda. */
export async function buscarPuntosEnlace(
  texto: string,
  filtros: { codPais?: Id | null | undefined; codTipo?: Id | null | undefined } = {},
): Promise<PuntoEnlaceCatalog[]> {
  const busqueda = texto.trim();
  if (busqueda.length < MIN_BUSQUEDA_PUNTO_ENLACE) return [];

  return consultar(
    {
      ref_busqueda: busqueda,
      ...(filtros.codPais == null ? {} : { cod_pais: filtros.codPais }),
      ...(filtros.codTipo == null ? {} : { cod_tipo: filtros.codTipo }),
    },
    "buscarPuntosEnlace",
  );
}

/** Solo los puntos indicados (ids repetidos o vacíos se ignoran); sin ids no consulta. */
export function usePuntosEnlacePorId(ids: ReadonlyArray<Id | null | undefined>): {
  puntos: PuntoEnlaceCatalog[];
  cargando: boolean;
} {
  const clave = React.useMemo(
    () =>
      [...new Set(ids.filter((id): id is Id => id != null && id !== "").map(String))]
        .sort()
        .join(","),
    [ids],
  );

  const { data, isLoading } = useQuery({
    queryKey: ["pricing", "puntos-enlace", "por-id", clave],
    queryFn: () => consultar({ cod_puntoenlace: clave }, "usePuntosEnlacePorId"),
    enabled: clave !== "",
    ...CACHE_SEMI_STATIC,
  });

  return {
    puntos: clave === "" ? SIN_PUNTOS : (data ?? SIN_PUNTOS),
    cargando: clave !== "" && isLoading,
  };
}
