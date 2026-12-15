"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { http } from "@/shared/api/client";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import { cuerpoEnvioCorreo, type SolicitudCorreo } from "../lib/correo";

const ENDPOINT = "/api/appweb/enviar-correo-coordinacion";

/**
 * Envía el correo de una actividad (ver `lib/correo.ts`): el back lo manda con
 * los adjuntos de la coordinación y lo registra en el histórico; al terminar se
 * relee el histórico (Bitácora y estado de la actividad). Un solo toast.
 * La pantalla valida con `validarCorreo` antes de llamar a la mutación.
 */
export function useEnviarCorreo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (solicitud: SolicitudCorreo) => {
      const respuesta = await http.post<unknown>(ENDPOINT, cuerpoEnvioCorreo(solicitud));
      exigirExitoDeMutacion(respuesta, "Enviar el correo");
      return respuesta;
    },
    onSuccess: (_respuesta, solicitud) => {
      void queryClient.invalidateQueries({
        queryKey: ["historico-coordinacion", solicitud.embarqueId],
      });
    },
    meta: { successMessage: "Correo enviado" },
  });
}
