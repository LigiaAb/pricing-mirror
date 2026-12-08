"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { monedas } from "@/features/catalogos";
import { useDocumentosOperador } from "../../instrucciones/hooks/use-documentos-operador";
import { DOCUMENTOS_CARTA } from "../../shared/lib/instrucciones/documentos";
import { ACTIVIDADES_ADUANA, type ActividadAduana, ORIGEN_ADUANA } from "../lib/aduana";
import { registroHistorico, registrosDeOrigen, ultimoRegistro } from "../lib/reserva";
import { useGuiasEmbarque } from "./use-guias-embarque";
import { insertarHistorico, useHistoricoCoordinacion } from "./use-reserva-embarque";

/**
 * Gestión aduanera de una actividad (OPS 4.1–4.4 y CBX 4.5, ver `lib/aduana.ts`):
 * - `registro`: su último registro en el histórico (`origen: "aduana"`).
 * - `registrar`: guarda lo capturado en el histórico (un solo toast).
 * - `documentos` / `subirDocumento` / `verDocumento`: PDF de la coordinación
 *   (mismos endpoints que los documentos de Instrucciones).
 * - `guias` y `monedas`: datos reales para la referencia, la comparación y la moneda.
 * Las consultas se comparten entre las actividades (React Query).
 */
export function useGestionAduanera(
  embarqueId: number | null,
  codFile: string,
  actividad: ActividadAduana,
) {
  const historico = useHistoricoCoordinacion(embarqueId);
  const guias = useGuiasEmbarque(embarqueId);
  const documentos = useDocumentosOperador(embarqueId, codFile);
  const { data: listaMonedas = [], isLoading: cargandoMonedas } = monedas.useLista({
    es_operativa: true,
  });
  const { recargar } = historico;
  const { guardar, ver } = documentos.acciones;

  const registro = useMemo(
    () =>
      ultimoRegistro(
        registrosDeOrigen(historico.filas, ORIGEN_ADUANA, ACTIVIDADES_ADUANA),
        actividad,
      ),
    [historico.filas, actividad],
  );

  const opcionesMoneda = useMemo(
    () =>
      [
        ...new Set(
          listaMonedas
            .map((m) => (m.moneda_abreviatura || m.simbolo_moneda || m.nom_moneda).trim())
            .filter((texto) => texto !== ""),
        ),
      ].sort(),
    [listaMonedas],
  );

  const mutacion = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      await insertarHistorico(registroHistorico(embarqueId, ORIGEN_ADUANA, { actividad, valores }));
      await recargar();
    },
    meta: { successMessage: "Gestión aduanera registrada" },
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

  const subida = useMutation({
    mutationFn: async ({ key, archivo }: { key: string; archivo: File }) => {
      const doc = DOCUMENTOS_CARTA.find((d) => d.key === key);
      if (doc == null) throw new Error(`Documento desconocido: ${key}.`);
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      await guardar(doc, archivo, "");
    },
    meta: { successMessage: "Documento guardado" },
  });
  const { mutate: subir, variables: subiendo, isPending: subiendoDocumento } = subida;

  // Sin mensaje de éxito: solo abre el PDF (el error sí lleva toast).
  const verDocumento = useMutation({ mutationFn: (urlArchivo: string) => ver(urlArchivo) });

  return {
    registro,
    cargando: historico.cargando || guias.cargando || cargandoMonedas,
    registrar,
    registrando: mutacion.isPending,
    guias: { codFile, hawb: guias.hawb, mawb: guias.mawb },
    opcionesMoneda,
    documentos: documentos.subidos,
    cargandoDocumentos: documentos.acciones.cargando,
    subirDocumento: (key: string, archivo: File) => subir({ key, archivo }),
    /** Documento que se está subiendo (`key`), o null. */
    subiendoDocumento: subiendoDocumento ? (subiendo?.key ?? null) : null,
    verDocumento: (urlArchivo: string) => verDocumento.mutate(urlArchivo),
  };
}
