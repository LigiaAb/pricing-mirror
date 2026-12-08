"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { monedas, servicios } from "@/features/catalogos";
import { useFetchEntidades } from "@/features/entidades";
import {
  useListarCoordinacionGastos,
  useObtenerUltimaVersionCoordinacionGastos,
} from "@/features/gastos";
import { CAMPOS_COMBEX, ORIGEN_COMBEX } from "../../combex/lib/recepcion-combex";
import { registroHistorico, registrosDeOrigen } from "../lib/reserva";
import {
  ACTIVIDADES_TARIFAS,
  type CatalogosTarifas,
  compararTarifas,
  type GastoTarifa,
  ORIGEN_TARIFAS,
  VERSION_COTIZACION,
} from "../lib/tarifas-cargos";
import { insertarHistorico, useHistoricoCoordinacion } from "./use-reserva-embarque";

type JsonRecord = Record<string, unknown>;

/** Lista de la API leída como registros sueltos (los hooks de gastos no traen tipos). */
const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

const numero = (valor: unknown): number => {
  const n = Number(valor ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** Mismos campos que lee `useGastosOperador` de Instrucciones. */
const gastosDe = (valor: unknown): GastoTarifa[] =>
  registros(valor).map((g) => ({
    codServicio: numero(g.codServicio),
    entidadId: numero(g.entidadId),
    codMonedaVenta: numero(g.codMonedaVenta),
    costo: numero(g.costoRubro),
    venta: numero(g.ventaRubro),
  }));

/**
 * Tarifas y cargos (OPS 8.1, ver `lib/tarifas-cargos.ts`):
 * - `comparacion`: gastos de la cotización (versión 1) contra los de la última
 *   versión de la coordinación, con las mismas consultas que Instrucciones.
 * - `registro`: último registro de OPS 8.1 en el histórico (`origen: "tarifas"`);
 *   `pesoOficial`: el del repeso en COMBEX (CBX 7.2), si está registrado.
 * - `registrar`: guarda lo confirmado en el histórico (un solo toast).
 */
export function useTarifasCargos(embarqueId: number | null) {
  const { data: ultimaVersion, isLoading: cargandoVersion } =
    useObtenerUltimaVersionCoordinacionGastos(embarqueId ?? undefined);
  const version =
    ultimaVersion?.embarque_version == null ? null : numero(ultimaVersion.embarque_version);
  const conVersion = embarqueId != null && version != null;
  const { data: reales = [], isLoading: cargandoReales } = useListarCoordinacionGastos({
    embarque_id: embarqueId ?? 0,
    embarque_version: version ?? 0,
    enabled: conVersion,
  });
  const { data: cotizados = [], isLoading: cargandoCotizados } = useListarCoordinacionGastos({
    embarque_id: embarqueId ?? 0,
    embarque_version: VERSION_COTIZACION,
    enabled: conVersion,
  });

  const { data: listaMonedas = [] } = monedas.useLista({ es_operativa: true });
  const { data: listaServicios = [] } = servicios.useLista();
  const { data: entidades = [] } = useFetchEntidades(
    { tipo_entidad: "PROVEEDOR" },
    { enabled: embarqueId != null },
  );

  const gastosReales = useMemo(() => gastosDe(reales), [reales]);
  const comparacion = useMemo(() => {
    const catalogos: CatalogosTarifas = {
      monedas: new Map(listaMonedas.map((m) => [Number(m.cod_moneda), m.simbolo_moneda])),
      servicios: new Map(
        listaServicios.map((s) => [Number(s.cod_servicio), s.label || s.descripcion]),
      ),
      entidades: new Map(
        registros(entidades).map((e) => [Number(e.entidad_id), String(e.entidad_nombre ?? "")]),
      ),
    };
    return compararTarifas(gastosDe(cotizados), gastosReales, catalogos);
  }, [cotizados, gastosReales, listaMonedas, listaServicios, entidades]);

  const historico = useHistoricoCoordinacion(embarqueId);
  const { recargar: recargarHistorico } = historico;
  const registro = useMemo(
    () => registrosDeOrigen(historico.filas, ORIGEN_TARIFAS, ACTIVIDADES_TARIFAS)[0] ?? null,
    [historico.filas],
  );
  const repeso = useMemo(
    () => registrosDeOrigen(historico.filas, ORIGEN_COMBEX, ["CBX 7.2"])[0] ?? null,
    [historico.filas],
  );

  const queryClient = useQueryClient();
  /** «Recargar gastos», como «Recargar datos» de Instrucciones. */
  const recargarGastos = useCallback(async () => {
    if (embarqueId == null) return;
    await queryClient.invalidateQueries({
      queryKey: ["ultima-version-coordinacion-gastos", embarqueId],
    });
    await queryClient.invalidateQueries({ queryKey: ["coordinacion-gastos", embarqueId] });
  }, [queryClient, embarqueId]);

  const mutacion = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      await insertarHistorico(
        registroHistorico(embarqueId, ORIGEN_TARIFAS, { actividad: "OPS 8.1", valores }),
      );
      await recargarHistorico();
    },
    meta: { successMessage: "Tarifas y cargos confirmados" },
  });
  const { mutateAsync } = mutacion;

  /** `true` si quedó registrado (el toast de error lo pone el QueryClient). */
  const registrar = useCallback(
    async (valores: Record<string, string>): Promise<boolean> => {
      try {
        await mutateAsync(valores);
        return true;
      } catch {
        return false;
      }
    },
    [mutateAsync],
  );

  return {
    version,
    comparacion,
    reales: gastosReales.length,
    registro,
    repesoRegistrado: repeso != null,
    pesoOficial: repeso?.valores[CAMPOS_COMBEX.pesoOficial] ?? "",
    cargando:
      embarqueId != null &&
      (cargandoVersion ||
        historico.cargando ||
        (conVersion && (cargandoReales || cargandoCotizados))),
    recargarGastos,
    registrar,
    registrando: mutacion.isPending,
  };
}
