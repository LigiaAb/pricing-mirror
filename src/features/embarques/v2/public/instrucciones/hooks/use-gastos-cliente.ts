"use client";

import { useMemo } from "react";
import { useResumenCoordinacionPublico } from "@/features/coordinaciones";
import type { CliInfo } from "@/features/embarques/lib/cli-info";
import type { GastoVenta } from "../lib/gastos-agrupados";

type JsonRecord = Record<string, unknown>;

const registros = (valor: unknown): readonly JsonRecord[] =>
  Array.isArray(valor) ? (valor as JsonRecord[]) : [];

const numero = (valor: unknown): number => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Gastos del embarque para la vista del cliente: los del resumen público de la
 * coordinación (`resumen-coordinacion`, la misma consulta y caché que
 * `useDatosCartaPublica`), que solo trae la venta. El back agrega la versión y
 * el símbolo de la moneda de venta (no hay catálogo público de monedas).
 */
export function useGastosCliente({
  cliInfo,
  tokenReady,
}: {
  cliInfo: CliInfo;
  tokenReady: boolean;
}) {
  const { data: resumen, isLoading } = useResumenCoordinacionPublico(
    { embarque_id: cliInfo.embarque_id },
    { enabled: tokenReady && Boolean(cliInfo.embarque_id) },
  );

  const lista = useMemo<GastoVenta[]>(
    () =>
      registros((resumen as JsonRecord | undefined)?.gastos).map((g) => ({
        codRubro: numero(g.codRubro),
        gruporubroNombre: String(g.gruporubroNombre ?? ""),
        codTipoPago: numero(g.codTipoPago),
        codMonedaVenta: numero(g.codMonedaVenta),
        simbolo: String(g.simboloMonedaVenta ?? ""),
        ventaRubro: numero(g.ventaRubro),
        embarqueVersion: g.embarqueVersion == null ? null : numero(g.embarqueVersion),
      })),
    [resumen],
  );

  return { lista, cargando: !tokenReady || Boolean(isLoading) };
}
