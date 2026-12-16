"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { ultimos } from "../../bodegas/hooks/use-despacho-bodega";
import { ORIGEN_RECEPCION } from "../../bodegas/lib/recepcion";
import { useDespachoSalida } from "../../combex/hooks/use-despacho-salida";
import { ORIGEN_COMPLEMENTARIA } from "../../combex/lib/complementaria";
import { CAMPOS_SALIDA } from "../../combex/lib/despacho-salida";
import {
  TIPO_FECHA_ATA,
  TIPO_FECHA_ATD,
  useFechasMovimiento,
} from "../../shared/hooks/use-fechas-movimiento";
import {
  ACTIVIDADES_CIERRE,
  type ActividadCierre,
  ARRIBO,
  CAMPOS_CIERRE,
  type DatosCierre,
  ORIGEN_CIERRE,
} from "../lib/arribo-cierre";
import { registroHistorico, registrosDeOrigen } from "../lib/reserva";
import { ORIGEN_TARIFAS } from "../lib/tarifas-cargos";
import {
  insertarHistorico,
  useHistoricoCoordinacion,
  useReservaEmbarque,
} from "./use-reserva-embarque";

/**
 * Arribo y cierre (CBX 12.1 a OPS 12.7, ver `lib/arribo-cierre.ts`):
 * - `registro` / `registrosTab`: último registro de la actividad y de cada una
 *   de la tab en el histórico (`origen: "arribo-cierre"`).
 * - `datos`: guías, carga, vuelo y ETA del despacho y salida (con la salida
 *   confirmada, CBX 10.1), línea aérea de la reserva, tarifas y cargos
 *   (OPS 8.1), las OC registradas en otras tabs y la ATD y la ATA de las
 *   fechas de movimiento (158 y 160).
 * - `registrar`: guarda lo capturado en el histórico; antes, en CBX 12.1, la
 *   ATA como fecha de movimiento (160). Un solo toast.
 * Usa las consultas del despacho y salida y de la reserva (React Query las comparte).
 */
export function useArriboCierre(
  embarqueId: number | null,
  servicio: string,
  actividad: ActividadCierre,
) {
  const salida = useDespachoSalida(embarqueId, servicio, "CBX 10.1");
  const reserva = useReservaEmbarque(embarqueId, servicio);
  const historico = useHistoricoCoordinacion(embarqueId);
  const { filas, recargar } = historico;
  const fechasMov = useFechasMovimiento(embarqueId);
  const { fechaDe, guardar: guardarFechaMov } = fechasMov;

  const todos = useMemo(() => registrosDeOrigen(filas, ORIGEN_CIERRE, ACTIVIDADES_CIERRE), [filas]);
  const registro = todos.find((r) => r.actividad === actividad) ?? null;
  const registrosTab = useMemo(() => ultimos(todos), [todos]);

  const otros = useMemo(() => {
    const bodega = ultimos(
      registrosDeOrigen(filas, ORIGEN_RECEPCION, ["Bodega 5.11", "Bodega 5.16"] as const),
    );
    const aduana = ultimos(registrosDeOrigen(filas, ORIGEN_COMPLEMENTARIA, ["OPS 11.3"] as const));
    const tarifas = ultimos(registrosDeOrigen(filas, ORIGEN_TARIFAS, ["OPS 8.1"] as const));
    return {
      tarifas: tarifas["OPS 8.1"]?.valores ?? null,
      ocs: {
        "Bodega 5.11": bodega["Bodega 5.11"]?.fecha ?? "",
        "Bodega 5.16": bodega["Bodega 5.16"]?.fecha ?? "",
        "OPS 11.3": aduana["OPS 11.3"]?.fecha ?? "",
      },
    };
  }, [filas]);

  const { datos: s } = salida;
  const confirmada = salida.registrosTab["CBX 10.1"]?.valores ?? null;
  const datos: DatosCierre = {
    consolidado: s.consolidado,
    hawb: s.hawb,
    mawb: s.mawb,
    destino: s.destino,
    piezas: s.piezas,
    peso: s.peso,
    aerolinea: reserva.datos.aerolinea,
    vuelo: confirmada?.[CAMPOS_SALIDA.vueloReal] || s.vuelo,
    eta: s.eta,
    salida: confirmada,
    atd: fechaDe(TIPO_FECHA_ATD),
    ata: fechaDe(TIPO_FECHA_ATA),
    tarifas: otros.tarifas,
    ocs: otros.ocs,
  };

  const mutacion = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      if (actividad === ARRIBO) {
        await guardarFechaMov(
          TIPO_FECHA_ATA,
          valores[CAMPOS_CIERRE.llegada] ?? "",
          "Arribo confirmado (CBX 12.1)",
        );
      }
      await insertarHistorico(registroHistorico(embarqueId, ORIGEN_CIERRE, { actividad, valores }));
      await recargar();
    },
    meta: { successMessage: "Arribo y cierre registrado" },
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
    registro,
    registrosTab,
    datos,
    cargando: salida.cargando || reserva.cargando || historico.cargando || fechasMov.cargando,
    registrar,
    registrando: mutacion.isPending,
  };
}
