"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { ultimos } from "../../bodegas/hooks/use-despacho-bodega";
import { useGestionAduanera } from "../../operaciones/hooks/use-gestion-aduanera";
import {
  insertarHistorico,
  useHistoricoCoordinacion,
} from "../../operaciones/hooks/use-reserva-embarque";
import { CAMPOS_ADUANA, ORIGEN_ADUANA } from "../../operaciones/lib/aduana";
import { registroHistorico, registrosDeOrigen } from "../../operaciones/lib/reserva";
import {
  ACTIVIDADES_COMPLEMENTARIA,
  type ActividadComplementaria,
  type DatosComplementaria,
  DOCUMENTO_COMPLEMENTARIA,
  hoyGuatemala,
  ORIGEN_COMPLEMENTARIA,
} from "../lib/complementaria";
import { ORIGEN_SALIDA } from "../lib/despacho-salida";

/**
 * Complementaria (CBX 11.1 a CBX 11.5, ver `lib/complementaria.ts`):
 * - `registro` / `registrosTab`: último registro de la actividad y de cada una
 *   de la tab en el histórico (`origen: "complementaria"`).
 * - `datos`: guías, DUCA simplificada (OPS 4.4), Pago de DEPREX (OPS 4.1),
 *   agencia de aduana (OPS 4.2), salida confirmada (CBX 10.1) y si la DUCA
 *   complementaria está subida.
 * - `aduana`: documentos de la coordinación (DUA Complementaria).
 * - `registrar`: guarda lo capturado en el histórico (un solo toast).
 * Usa las consultas de la gestión aduanera (React Query las comparte).
 */
export function useComplementaria(
  embarqueId: number | null,
  codFile: string,
  actividad: ActividadComplementaria,
) {
  const aduana = useGestionAduanera(embarqueId, codFile, "OPS 4.4");
  const historico = useHistoricoCoordinacion(embarqueId);
  const { filas, recargar } = historico;

  const todos = useMemo(
    () => registrosDeOrigen(filas, ORIGEN_COMPLEMENTARIA, ACTIVIDADES_COMPLEMENTARIA),
    [filas],
  );
  const registro = todos.find((r) => r.actividad === actividad) ?? null;
  const registrosTab = useMemo(() => ultimos(todos), [todos]);

  const subidos = aduana.documentos;
  const datos = useMemo<DatosComplementaria>(() => {
    const deAduana = ultimos(
      registrosDeOrigen(filas, ORIGEN_ADUANA, ["OPS 4.1", "OPS 4.2"] as const),
    );
    const salida = ultimos(registrosDeOrigen(filas, ORIGEN_SALIDA, ["CBX 10.1"] as const));
    return {
      hawb: aduana.guias.hawb,
      mawb: aduana.guias.mawb,
      noDuca: aduana.registro?.valores[CAMPOS_ADUANA.noDuca] ?? "",
      deprex: deAduana["OPS 4.1"]?.valores ?? null,
      agencia: deAduana["OPS 4.2"]?.valores[CAMPOS_ADUANA.agencia] ?? "",
      salida: salida["CBX 10.1"]?.valores ?? null,
      conDocumento: Boolean(subidos[DOCUMENTO_COMPLEMENTARIA]?.urlArchivo),
      hoy: hoyGuatemala(),
    };
  }, [filas, aduana.guias.hawb, aduana.guias.mawb, aduana.registro, subidos]);

  const mutacion = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      await insertarHistorico(
        registroHistorico(embarqueId, ORIGEN_COMPLEMENTARIA, { actividad, valores }),
      );
      await recargar();
    },
    meta: { successMessage: "Complementaria registrada" },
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
    aduana,
    cargando: aduana.cargando || historico.cargando,
    registrar,
    registrando: mutacion.isPending,
  };
}
