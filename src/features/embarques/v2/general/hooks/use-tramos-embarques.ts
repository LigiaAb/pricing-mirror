"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { http } from "@/shared/api/client";
import { formatearFecha, quitarZonaHoraria } from "@/shared/lib/date";

type JsonRecord = Record<string, unknown>;

const ENDPOINT = "/api/appweb/listar-coordinacion-legs-resumen";

/** Clave de la consulta (invalidarla cuando cambie un tramo, ej. OPS 2.3). */
export const CLAVE_TRAMOS_EMBARQUES = ["coordinacion-legs-resumen"] as const;

/** ETD, ETA y aerolíneas de los tramos de una coordinación (ya formateadas). */
export type TramosEmbarque = { etd: string; eta: string; carrier: string };

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor).trim();

/** Fecha guardada en hora local (sin la zona que agregue el back), como en Información. */
const fecha = (valor: unknown): string => {
  const crudo = texto(valor);
  return crudo === "" ? "" : formatearFecha(quitarZonaHoraria(crudo));
};

/** Filas de la respuesta (`{ data: { data: [...] } }` o `{ data: [...] }`). */
function filasDe(respuesta: unknown): readonly JsonRecord[] {
  const externo = (respuesta as { data?: unknown } | null)?.data;
  const interno = (externo as { data?: unknown } | null)?.data;
  if (Array.isArray(interno)) return interno;
  return Array.isArray(externo) ? externo : [];
}

/**
 * Tramos de todas las coordinaciones de la empresa y centro de costo en una
 * sola consulta (`listar-coordinacion-legs-resumen`): ETD = salida del primer
 * tramo, ETA = llegada del último y las aerolíneas (proveedor de transporte)
 * en el orden de los tramos. Mismo criterio que la tab Información.
 */
export function useTramosEmbarques(codEmpresa: number, codCc: number) {
  const query = useQuery({
    queryKey: [...CLAVE_TRAMOS_EMBARQUES, codEmpresa, codCc],
    queryFn: () =>
      http.get<unknown>(ENDPOINT, { params: { cod_empresa: codEmpresa, cod_cc: codCc } }),
  });

  const porEmbarque = useMemo(
    () =>
      new Map<number, TramosEmbarque>(
        filasDe(query.data).map((fila) => [
          Number(fila.EMBARQUE_ID ?? fila.embarque_id),
          {
            etd: fecha(fila.ETD ?? fila.etd),
            eta: fecha(fila.ETA ?? fila.eta),
            carrier: texto(fila.CARRIER ?? fila.carrier),
          },
        ]),
      ),
    [query.data],
  );

  return { porEmbarque, recargar: query.refetch };
}
