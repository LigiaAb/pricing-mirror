"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { ultimos, useDespachoBodega } from "../../bodegas/hooks/use-despacho-bodega";
import { ORIGEN_COMBEX } from "../../combex/lib/recepcion-combex";
import {
  ACTIVIDADES_GUIA_FINAL,
  type ActividadGuiaFinal,
  type DatosGuiaFinal,
  ORIGEN_GUIA_FINAL,
} from "../lib/guia-final";
import { CAMPOS_PREAVISO, ORIGEN_PREAVISO } from "../lib/preaviso";
import { registroHistorico, registrosDeOrigen } from "../lib/reserva";
import { ACTIVIDADES_TARIFAS, ORIGEN_TARIFAS } from "../lib/tarifas-cargos";
import { insertarHistorico, useHistoricoCoordinacion } from "./use-reserva-embarque";

/**
 * Guía final y documentación (OPS 9.1 a CBX 9.10, ver `lib/guia-final.ts`):
 * - `registro` / `registrosTab`: último registro de la actividad y de cada una
 *   de la tab en el histórico (`origen: "guia-final"`).
 * - `datos`: los de la liberación y despacho (guías y carga declarada), el
 *   repeso oficial (CBX 7.2), los cargos confirmados (OPS 8.1), el agente en
 *   destino (OPS 3.1) y los documentos de la coordinación subidos.
 * - `aduana`: documentos de la coordinación (seguro y hoja de seguridad).
 * - `registrar`: guarda lo capturado en el histórico (un solo toast).
 */
export function useGuiaFinal(
  embarqueId: number | null,
  codFile: string,
  actividad: ActividadGuiaFinal,
) {
  // Solo se usan sus datos (no registra): consultas compartidas por React Query.
  const despacho = useDespachoBodega(embarqueId, codFile, "OPS 6.1");
  const historico = useHistoricoCoordinacion(embarqueId);
  const { recargar } = historico;
  const { filas } = historico;

  const todos = useMemo(
    () => registrosDeOrigen(filas, ORIGEN_GUIA_FINAL, ACTIVIDADES_GUIA_FINAL),
    [filas],
  );
  const registro = todos.find((r) => r.actividad === actividad) ?? null;
  const registrosTab = useMemo(() => ultimos(todos), [todos]);

  const subidos = despacho.aduana.documentos;
  const datos = useMemo<DatosGuiaFinal>(() => {
    const ultimo = (origen: string, actividades: readonly string[]) =>
      registrosDeOrigen(filas, origen, actividades)[0]?.valores ?? null;
    return {
      despacho: despacho.datos,
      repeso: ultimo(ORIGEN_COMBEX, ["CBX 7.2"]),
      tarifas: ultimo(ORIGEN_TARIFAS, ACTIVIDADES_TARIFAS),
      agenteDestino: ultimo(ORIGEN_PREAVISO, ["OPS 3.1"])?.[CAMPOS_PREAVISO.agente] ?? "",
      documentos: Object.entries(subidos)
        .filter(([, doc]) => Boolean(doc.urlArchivo))
        .map(([key]) => key),
    };
  }, [filas, despacho.datos, subidos]);

  const mutacion = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      await insertarHistorico(
        registroHistorico(embarqueId, ORIGEN_GUIA_FINAL, { actividad, valores }),
      );
      await recargar();
    },
    meta: { successMessage: "Guía final y documentación registrada" },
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
    aduana: despacho.aduana,
    cargando: despacho.cargando || historico.cargando,
    registrar,
    registrando: mutacion.isPending,
  };
}
