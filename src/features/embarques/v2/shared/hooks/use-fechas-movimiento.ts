"use client";

import { useCallback } from "react";
import {
  useCreateCoordinacionFechaMov,
  useFetchCoordinacionFechaMov,
  useUpdateCoordinacionFechaMov,
} from "@/features/coordinaciones";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";

/**
 * `id_tipo_fecha` de la salida real (ATD) y la llegada real (ATA) en
 * `coordinacion-fecha-mov`: los mismos que usan el Libro de Actas y los
 * manifiestos del módulo actual.
 */
export const TIPO_FECHA_ATD = 158;
export const TIPO_FECHA_ATA = 160;

type JsonRecord = Record<string, unknown>;

const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor).trim();

/** Fecha de movimiento de un tipo entre las del embarque. */
export function fechaMovDeTipo(filas: unknown, tipo: number): JsonRecord | undefined {
  return registros(filas).find(
    (f) => Number(f.id_tipo_fecha ?? f.id_fecha_tipo ?? f.ID_FECHA_TIPO) === tipo,
  );
}

/** Valor de la fecha de movimiento de un tipo (vacío si no está registrada). */
export function valorFechaMov(filas: unknown, tipo: number): string {
  const fila = fechaMovDeTipo(filas, tipo);
  return texto(fila?.fecha ?? fila?.FECHA);
}

/**
 * Fechas de movimiento del embarque (`listar-coordinacion-fecha-mov`):
 * - `fechaDe(tipo)`: la registrada de ese tipo (vacía si no hay).
 * - `guardar(tipo, fecha, observacion)`: la crea o, si ya existe, la
 *   actualiza (el back no admite dos del mismo tipo). En silencio: el toast
 *   lo pone la acción que la guarda.
 * La consulta se comparte entre las tabs (React Query).
 */
export function useFechasMovimiento(embarqueId: number | null) {
  const {
    data: fechasMovData = [],
    isLoading: cargando,
    refetch: recargar,
  } = useFetchCoordinacionFechaMov({ embarque_id: embarqueId }, { enabled: embarqueId != null });
  const { mutateAsync: crearFecha } = useCreateCoordinacionFechaMov({ meta: { silent: true } });
  const { mutateAsync: actualizarFecha } = useUpdateCoordinacionFechaMov({
    meta: { silent: true },
  });

  const fechaDe = useCallback(
    (tipo: number): string => valorFechaMov(fechasMovData, tipo),
    [fechasMovData],
  );

  const guardar = useCallback(
    async (tipo: number, fecha: string, observacion: string): Promise<void> => {
      if (embarqueId == null || fecha === "") return;
      const payload = { estado_cod: 1, fecha, id_tipo_fecha: tipo, observacion };
      const fila = fechaMovDeTipo(fechasMovData, tipo);
      const idFecha = texto(
        fila?.id_fecha_reg_embarque ?? fila?.ID_FECHA_REG_EMBARQUE ?? fila?.idFechaRegEmbarque,
      );
      const respuesta =
        idFecha === ""
          ? await crearFecha({ embarqueId, ...payload })
          : await actualizarFecha({
              id_fecha_reg_embarque: idFecha,
              embarque_id: embarqueId,
              ...payload,
            });
      exigirExitoDeMutacion(respuesta, "Guardar la fecha de movimiento");
      await recargar();
    },
    [embarqueId, fechasMovData, crearFecha, actualizarFecha, recargar],
  );

  return { fechaDe, guardar, cargando };
}
