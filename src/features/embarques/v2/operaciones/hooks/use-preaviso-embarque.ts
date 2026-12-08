"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { type ActividadPreaviso, type DatosPreaviso, ORIGEN_PREAVISO } from "../lib/preaviso";
import { registroHistorico, registrosDeOrigen, ultimoRegistro } from "../lib/reserva";
import { useDraftGuia } from "./use-draft-guia";
import {
  insertarHistorico,
  useHistoricoCoordinacion,
  useReservaEmbarque,
} from "./use-reserva-embarque";

const ACTIVIDADES: readonly ActividadPreaviso[] = ["OPS 3.1"];

/**
 * Preaviso al destino (OPS 3.1, ver `lib/preaviso.ts`):
 * - `datos`: guías, vuelo, ruta, piezas y peso reales (mismas consultas que la
 *   reserva y el draft; React Query las comparte).
 * - `preaviso`: último preaviso registrado en el histórico.
 * - `registrar`: lo guarda en el histórico (un solo toast).
 * - `verDraft`: abre el draft de la guía (OPS 1.3) para adjuntarlo.
 */
export function usePreavisoEmbarque(embarqueId: number | null, servicio: string) {
  const reserva = useReservaEmbarque(embarqueId, servicio);
  const draft = useDraftGuia(embarqueId);
  const historico = useHistoricoCoordinacion(embarqueId);
  const { recargar } = historico;

  const preaviso = useMemo(
    () =>
      ultimoRegistro(registrosDeOrigen(historico.filas, ORIGEN_PREAVISO, ACTIVIDADES), "OPS 3.1"),
    [historico.filas],
  );

  const mutacion = useMutation({
    mutationFn: async (registro: { formato: string; valores: Record<string, string> }) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      await insertarHistorico(
        registroHistorico(embarqueId, ORIGEN_PREAVISO, { actividad: "OPS 3.1", ...registro }),
      );
      await recargar();
    },
    meta: { successMessage: "Preaviso registrado" },
  });
  const { mutateAsync } = mutacion;

  /** `true` si quedó registrado (el toast de error lo pone el QueryClient). */
  const registrar = useCallback(
    async (formato: string, valores: Record<string, string>): Promise<boolean> => {
      try {
        await mutateAsync({ formato, valores });
        return true;
      } catch {
        return false;
      }
    },
    [mutateAsync],
  );

  const datos: DatosPreaviso = { ...reserva.datos, vuelo: reserva.vuelo };

  return {
    datos,
    preaviso,
    cargando: reserva.cargando || historico.cargando,
    registrar,
    registrando: mutacion.isPending,
    verDraft: () => void draft.generar(),
    generandoDraft: draft.generando,
  };
}
