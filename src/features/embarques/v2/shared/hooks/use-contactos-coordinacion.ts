"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { http } from "@/shared/api/client";
import { type ContactoCorreo, contactosDesdeServidor } from "../lib/correo";

const ENDPOINT = "/api/appweb/listar-coordinacion-contacto";

/** Filas de la respuesta (`{ data: { data: [...] } }` o `{ data: [...] }`). */
function filasDe(respuesta: unknown): unknown[] {
  const externo = (respuesta as { data?: unknown } | null)?.data;
  const interno = (externo as { data?: unknown } | null)?.data;
  if (Array.isArray(interno)) return interno;
  return Array.isArray(externo) ? externo : [];
}

/** Contactos de la coordinación con correo (para elegir destinatarios). */
export function useContactosCoordinacion(embarqueId: number | null): {
  contactos: ContactoCorreo[];
  cargando: boolean;
} {
  const consulta = useQuery({
    queryKey: ["contactos-coordinacion", embarqueId],
    queryFn: () => http.get<unknown>(ENDPOINT, { params: { embarque_id: embarqueId } }),
    enabled: embarqueId != null,
    staleTime: 60 * 1000,
  });
  const contactos = useMemo(() => contactosDesdeServidor(filasDe(consulta.data)), [consulta.data]);
  return { contactos, cargando: embarqueId != null && consulta.isLoading };
}
