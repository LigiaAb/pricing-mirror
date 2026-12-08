"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { ultimos, useDespachoBodega } from "../../bodegas/hooks/use-despacho-bodega";
import {
  insertarHistorico,
  useHistoricoCoordinacion,
} from "../../operaciones/hooks/use-reserva-embarque";
import { registroHistorico, registrosDeOrigen } from "../../operaciones/lib/reserva";
import { ACTIVIDADES_COMBEX, type ActividadCombex, ORIGEN_COMBEX } from "../lib/recepcion-combex";

/**
 * Recepción en COMBEX (CBX 7.1 a 7.8, ver `lib/recepcion-combex.ts`):
 * - `registro` / `registrosTab`: último registro de la actividad y de cada una
 *   de la tab en el histórico (`origen: "recepcion-combex"`).
 * - `datos` y `aduana`: los de la liberación y despacho (guías, DUCA y sus PDF,
 *   carga declarada y recepción en bodega), con las mismas consultas.
 * - `registrar`: guarda lo capturado en el histórico (un solo toast).
 */
export function useRecepcionCombex(
  embarqueId: number | null,
  codFile: string,
  actividad: ActividadCombex,
) {
  // Solo se usan sus datos (no registra): consultas compartidas por React Query.
  const despacho = useDespachoBodega(embarqueId, codFile, "OPS 6.1");
  const historico = useHistoricoCoordinacion(embarqueId);
  const { recargar } = historico;

  const todos = useMemo(
    () => registrosDeOrigen(historico.filas, ORIGEN_COMBEX, ACTIVIDADES_COMBEX),
    [historico.filas],
  );
  const registro = todos.find((r) => r.actividad === actividad) ?? null;
  const registrosTab = useMemo(() => ultimos(todos), [todos]);

  const mutacion = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      await insertarHistorico(registroHistorico(embarqueId, ORIGEN_COMBEX, { actividad, valores }));
      await recargar();
    },
    meta: { successMessage: "Recepción en COMBEX registrada" },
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
    datos: despacho.datos,
    aduana: despacho.aduana,
    cargando: despacho.cargando || historico.cargando,
    registrar,
    registrando: mutacion.isPending,
  };
}
