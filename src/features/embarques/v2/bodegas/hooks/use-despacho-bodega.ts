"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { useCoordinacionCargas } from "@/features/coordinaciones";
import { useGestionAduanera } from "../../operaciones/hooks/use-gestion-aduanera";
import {
  insertarHistorico,
  useHistoricoCoordinacion,
} from "../../operaciones/hooks/use-reserva-embarque";
import { CAMPOS_ADUANA } from "../../operaciones/lib/aduana";
import { registroHistorico, registrosDeOrigen } from "../../operaciones/lib/reserva";
import { DOCUMENTOS_CARTA } from "../../shared/lib/instrucciones/documentos";
import {
  ACTIVIDADES_DESPACHO,
  type ActividadDespacho,
  type DatosDespacho,
  DOCUMENTOS_DUCA,
  ORIGEN_DESPACHO,
} from "../lib/despacho";
import { ACTIVIDADES_RECEPCION, ORIGEN_RECEPCION } from "../lib/recepcion";

type JsonRecord = Record<string, unknown>;

const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

const numero = (valor: unknown): number => {
  const n = Number(valor ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** Último registro de cada actividad (los registros llegan del más reciente al más antiguo). */
export function ultimos<A extends string>(
  lista: readonly { actividad: A; fecha: string; valores: Record<string, string> }[],
): Partial<Record<A, { fecha: string; valores: Record<string, string> }>> {
  const porActividad: Partial<Record<A, { fecha: string; valores: Record<string, string> }>> = {};
  for (const r of lista) {
    if (porActividad[r.actividad] == null) {
      porActividad[r.actividad] = { fecha: r.fecha, valores: r.valores };
    }
  }
  return porActividad;
}

/**
 * Liberación y despacho (OPS 6.1 y Bodega 6.2 a 6.7, ver `lib/despacho.ts`):
 * - `registro`: último registro de la actividad (`origen: "despacho-bodega"`).
 * - `datos`: guías, DUCA de OPS 4.4 y sus PDF, carga declarada, recepción y
 *   lo registrado en la tab.
 * - `registrar`: guarda lo capturado en el histórico (un solo toast).
 * - `aduana`: documentos de la coordinación (la DUCA escaneada de OPS 6.1).
 * Usa las consultas de la gestión aduanera (histórico, guías y documentos),
 * compartidas por React Query.
 */
export function useDespachoBodega(
  embarqueId: number | null,
  codFile: string,
  actividad: ActividadDespacho,
) {
  // OPS 4.4 trae el histórico, las guías, la DUCA registrada y los documentos.
  const aduana = useGestionAduanera(embarqueId, codFile, "OPS 4.4");
  const historico = useHistoricoCoordinacion(embarqueId);
  const { data: cargasData, isLoading: cargandoCargas } = useCoordinacionCargas(
    embarqueId == null ? undefined : String(embarqueId),
  );
  const { recargar } = historico;

  const todos = useMemo(
    () => registrosDeOrigen(historico.filas, ORIGEN_DESPACHO, ACTIVIDADES_DESPACHO),
    [historico.filas],
  );
  const registro = todos.find((r) => r.actividad === actividad) ?? null;

  const recepcion = useMemo(
    () => ultimos(registrosDeOrigen(historico.filas, ORIGEN_RECEPCION, ACTIVIDADES_RECEPCION)),
    [historico.filas],
  );
  const despacho = useMemo(() => ultimos(todos), [todos]);

  const documentos = aduana.documentos;
  const datos = useMemo<DatosDespacho>(() => {
    const cargas = registros(cargasData);
    return {
      hawb: aduana.guias.hawb,
      mawb: aduana.guias.mawb,
      noDuca: aduana.registro?.valores[CAMPOS_ADUANA.noDuca] ?? "",
      ducasEscaneadas: DOCUMENTOS_CARTA.filter(
        (doc) => DOCUMENTOS_DUCA.some((key) => key === doc.key) && documentos[doc.key]?.urlArchivo,
      ).map((doc) => doc.nombre),
      piezasDeclaradas: cargas.reduce((total, carga) => total + numero(carga.bultos), 0),
      pesoDeclarado: cargas.reduce((total, carga) => total + numero(carga.peso), 0),
      recepcion,
      despacho,
    };
  }, [
    aduana.guias.hawb,
    aduana.guias.mawb,
    aduana.registro,
    documentos,
    cargasData,
    recepcion,
    despacho,
  ]);

  const mutacion = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      await insertarHistorico(
        registroHistorico(embarqueId, ORIGEN_DESPACHO, { actividad, valores }),
      );
      await recargar();
    },
    meta: { successMessage: "Liberación y despacho registrado" },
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
    datos,
    aduana,
    cargando: aduana.cargando || historico.cargando || cargandoCargas,
    registrar,
    registrando: mutacion.isPending,
  };
}
