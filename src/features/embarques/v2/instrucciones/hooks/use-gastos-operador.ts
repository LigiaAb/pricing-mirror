"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { monedas, servicios, tipos } from "@/features/catalogos";
import { useFetchEntidades } from "@/features/entidades";
import {
  useListarCoordinacionGastos,
  useObtenerUltimaVersionCoordinacionGastos,
} from "@/features/gastos";
import type { CatalogosGastosMaqueta, GastoMaqueta } from "../lib/datos-maqueta";
import { seccionesDeGastos } from "../lib/gastos";

type JsonRecord = Record<string, unknown>;

/**
 * Lista de la API leída como registros sueltos. Recibe `unknown` porque los
 * tipos de los hooks (`Entidad`, `CoordinacionGasto`, …) son interfaces sin
 * firma de índice y no se pueden convertir directo a `JsonRecord[]`.
 */
const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

const numero = (valor: unknown): number => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Gastos del embarque para la vista del operador: los de la última versión de la
 * coordinación, que el back copia de la cotización al crearla
 * (`COTIZACION_DETALLE_RUBRO` → `COORDINACION_GASTOS`,
 * `copiar_datos_cotizacion_embarque`). Mismas consultas y catálogos que
 * `useGastosCoordinacion` del módulo actual (solo lectura: sin «Añadir»).
 */
export function useGastosOperador(embarqueId: number | null) {
  const { data: ultimaVersion, isLoading: cargandoVersion } =
    useObtenerUltimaVersionCoordinacionGastos(embarqueId ?? undefined);
  const version = (ultimaVersion?.embarque_version ?? null) as number | null;
  const conVersion = embarqueId != null && version != null;
  const { data: gastos = [], isLoading: cargandoGastos } = useListarCoordinacionGastos({
    embarque_id: embarqueId ?? 0,
    embarque_version: version ?? 0,
    enabled: conVersion,
  });

  const { data: listaMonedas = [] } = monedas.useLista({ es_operativa: true });
  const { data: listaServicios = [] } = servicios.useLista();
  const { data: tiposPago = [] } = tipos.useLista({ tipo_tabla: "PAGO" });
  const { data: entidades = [] } = useFetchEntidades(
    { tipo_entidad: "PROVEEDOR" },
    { enabled: embarqueId != null },
  );

  const secciones = useMemo(() => {
    const catalogos: CatalogosGastosMaqueta = {
      monedas: listaMonedas.map((m) => ({
        cod_moneda: Number(m.cod_moneda),
        simbolo_moneda: m.simbolo_moneda,
      })),
      servicios: listaServicios.map((s) => ({
        cod_servicio: Number(s.cod_servicio),
        nombre: s.label || s.descripcion,
        siglas: s.siglas,
      })),
      tiposPago: tiposPago.map((t) => ({ value: Number(t.value), label: t.label })),
      entidades: registros(entidades).map((e) => ({
        entidad_id: Number(e.entidad_id),
        entidad_nombre: String(e.entidad_nombre ?? ""),
      })),
    };
    const filas: GastoMaqueta[] = registros(gastos).map((g) => ({
      embGastoId: numero(g.embGastoId),
      gruporubroNombre: String(g.gruporubroNombre ?? ""),
      codServicio: numero(g.codServicio),
      entidadId: numero(g.entidadId),
      codTipoPago: numero(g.codTipoPago),
      codMonedaCosto: numero(g.codMonedaCosto),
      codMonedaVenta: numero(g.codMonedaVenta),
      costoRubro: numero(g.costoRubro),
      ventaRubro: numero(g.ventaRubro),
      // El módulo actual no muestra detalle por gasto (`mapGastoToDueItem`).
      detalles: [],
    }));
    return seccionesDeGastos(filas, catalogos);
  }, [gastos, listaMonedas, listaServicios, tiposPago, entidades]);

  const queryClient = useQueryClient();
  /** «Recargar datos», como `handleRefresh` del módulo actual. */
  const recargar = useCallback(async () => {
    if (embarqueId == null) return;
    await queryClient.invalidateQueries({
      queryKey: ["ultima-version-coordinacion-gastos", embarqueId],
    });
    await queryClient.invalidateQueries({ queryKey: ["coordinacion-gastos", embarqueId] });
  }, [queryClient, embarqueId]);

  return {
    ...secciones,
    cargando: embarqueId != null && (cargandoVersion || (conVersion && cargandoGastos)),
    recargar,
  };
}

export type GastosOperador = ReturnType<typeof useGastosOperador>;
