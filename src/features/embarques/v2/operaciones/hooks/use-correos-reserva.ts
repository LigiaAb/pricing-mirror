"use client";

import { useMutation } from "@tanstack/react-query";
import { useMemo } from "react";
import { correosDeActividad } from "../../shared/lib/correo";
import { ACTIVIDADES_CORREO_RESERVA, type ActividadCorreoReserva } from "../lib/correos-reserva";
import {
  ORIGEN_RESERVA,
  registroHistorico,
  registrosDeOrigen,
  ultimoRegistro,
} from "../lib/reserva";
import { insertarHistorico, useHistoricoCoordinacion } from "./use-reserva-embarque";

/**
 * Correos de la reserva (OPS 2.2 y 2.4, ver `lib/correos-reserva.ts`):
 * - `enviado`: hay un correo que el sistema sí envió (`origen: "correo"`).
 * - `registrado`: envío registrado a mano (`origen: "reserva"`).
 * - `registrarEnvio`: deja constancia de que salió desde el correo del usuario.
 */
export function useCorreosReserva(embarqueId: number | null, actividad: ActividadCorreoReserva) {
  const historico = useHistoricoCoordinacion(embarqueId);
  const { filas, recargar } = historico;
  const enviado = useMemo(
    () => correosDeActividad(filas, actividad).find((correo) => correo.enviado) ?? null,
    [filas, actividad],
  );
  const registrado = useMemo(
    () =>
      ultimoRegistro(
        registrosDeOrigen(filas, ORIGEN_RESERVA, ACTIVIDADES_CORREO_RESERVA),
        actividad,
      ),
    [filas, actividad],
  );

  const registro = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      await insertarHistorico(
        registroHistorico(embarqueId, ORIGEN_RESERVA, { actividad, valores }),
      );
      await recargar();
    },
    meta: { successMessage: "Envío registrado" },
  });

  return {
    enviado,
    registrado,
    cargando: historico.cargando,
    registrarEnvio: registro.mutate,
    registrando: registro.isPending,
  };
}
