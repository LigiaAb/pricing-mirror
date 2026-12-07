"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { http } from "@/shared/api/client";
import {
  entradasDesdeHistorico,
  type RegistroBitacora,
  registroBitacora,
} from "../../shared/lib/instrucciones/bitacora";

const ENDPOINTS = {
  lista: "/api/appweb/lista-historico-coordinacion",
  insertar: "/api/appweb/insertar-historico-coordinacion",
} as const;

/** Filas de la respuesta (`{ data: { data: [...] } }` o `{ data: [...] }`). */
function filasDe(respuesta: unknown): unknown[] {
  const externo = (respuesta as { data?: unknown } | null)?.data;
  const interno = (externo as { data?: unknown } | null)?.data;
  if (Array.isArray(interno)) return interno;
  return Array.isArray(externo) ? externo : [];
}

/**
 * Bitácora de la carta del embarque (vista del operador, #385): las entradas
 * de la carta en el histórico de la coordinación y `registrar`, que agrega una
 * tras cada guardado. Registrar no muestra errores: si falla, lo guardado en la
 * carta queda igual (solo falta esa entrada).
 */
export function useBitacoraOperador(embarqueId: number | null) {
  const consulta = useQuery({
    queryKey: ["historico-coordinacion", embarqueId],
    queryFn: () => http.get<unknown>(ENDPOINTS.lista, { params: { embarque_id: embarqueId } }),
    enabled: embarqueId != null,
  });
  const entradas = useMemo(
    () => (consulta.data == null ? undefined : entradasDesdeHistorico(filasDe(consulta.data))),
    [consulta.data],
  );

  const { refetch } = consulta;
  const registrar = useCallback(
    async (registro: Omit<RegistroBitacora, "origen" | "actor">) => {
      if (embarqueId == null || registro.cambios.length === 0) return;
      try {
        await http.post<unknown>(
          ENDPOINTS.insertar,
          registroBitacora(embarqueId, { ...registro, actor: "operador" }),
        );
      } catch {
        return;
      }
      await refetch();
    },
    [embarqueId, refetch],
  );

  return { entradas, registrar };
}

export type BitacoraOperador = ReturnType<typeof useBitacoraOperador>;
