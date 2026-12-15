import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { http } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import { zIdSafeNull } from "@/shared/lib/zod-scalars";
import { actividades, fechaActividad } from "./actividades";

const texto = z
  .string()
  .nullable()
  .optional()
  .transform((value) => value ?? "");

const resultadoActividadSchema = z.looseObject({
  cod_resultado: zIdSafeNull,
  cod_actividad: zIdSafeNull,
  cod_tipo_resultado: zIdSafeNull,
  nom_tipo_resultado: texto,
  nom_tipo: texto,
  descripcion: texto,
  fecha_creada: fechaActividad,
  fecha_programada: fechaActividad,
  referencia: texto,
});

export type ResultadoActividad = z.infer<typeof resultadoActividadSchema>;

const resultadosKeys = {
  all: ["resultados-actividad"] as const,
  lista: (codActividad: number) => ["resultados-actividad", codActividad] as const,
};

async function fetchResultados(codActividad: number): Promise<ResultadoActividad[]> {
  const respuesta = await http.get<unknown>("/api/appweb/lista-resultados", {
    params: { cod_actividad: codActividad },
  });
  return parseEnvelope(respuesta, resultadoActividadSchema, "lista-resultados");
}

export function useResultadosActividad(codActividad: number | null) {
  return useQuery({
    queryKey: resultadosKeys.lista(codActividad ?? 0),
    queryFn: () => fetchResultados(codActividad as number),
    enabled: codActividad !== null,
  });
}

export function useInsertarResultado() {
  const queryClient = useQueryClient();
  return useMutation<Record<string, unknown>, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      http
        .post<Record<string, unknown>>("/api/appweb/insertar-resultado", payload)
        .then((respuesta) => {
          exigirExitoDeMutacion(respuesta, "No se pudo guardar el resultado");
          return respuesta;
        }),
    meta: { successMessage: "Resultado registrado" },
    onSettled: async (_data, _error, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: resultadosKeys.lista(Number(variables.cod_actividad)),
        }),
        queryClient.invalidateQueries({ queryKey: actividades.keys.all }),
      ]);
    },
  });
}

/**
 * Cierra el seguimiento de cotización (tipo 65) según el resultado: 67 confirma la cotización,
 * 68 la rechaza y 289 confirma la cotización de la referencia y rechaza la de la actividad.
 * Igual que legacy (`VistaActividadCreada`): se llama después de guardar los resultados.
 */
export function useCerrarSeguimiento() {
  const queryClient = useQueryClient();
  return useMutation<Record<string, unknown>, Error, Record<string, unknown>>({
    mutationFn: (payload) =>
      http
        .post<Record<string, unknown>>("/api/appweb/cerrar-seguimiento", payload)
        .then((respuesta) => {
          exigirExitoDeMutacion(respuesta, "No se pudo actualizar la cotización");
          return respuesta;
        }),
    meta: { successMessage: "Cotización actualizada" },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: actividades.keys.all });
    },
  });
}
