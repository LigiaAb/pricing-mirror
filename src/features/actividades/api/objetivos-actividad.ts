import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";
import { zId } from "@/shared/lib/zod-scalars";

const texto = z
  .string()
  .nullable()
  .optional()
  .transform((value) => value ?? "");

/**
 * Objetivo de actividad (`TIPO` con `TIPO_TABLA = 'OBJETIVO_ACTIVIDAD'`).
 * `descripcion` = `TIPO_DETALLE`: texto que define el usuario y se muestra bajo el nombre (#401).
 * Consulta propia porque el schema de `tipos` (catálogos) descarta las columnas que no declara.
 */
const objetivoActividadSchema = z.looseObject({
  cod_tipo: zId,
  nom_tipo: texto,
  descripcion: texto,
  cod_estado: zId.optional(),
});

export type ObjetivoActividad = z.infer<typeof objetivoActividadSchema>;

const objetivosActividadOptions = () =>
  queryOptions({
    queryKey: ["actividades", "objetivos-actividad"],
    queryFn: async () =>
      parseEnvelope(
        await http.get<unknown>("/api/appweb/lista-tipo", {
          params: { tipo_tabla: "OBJETIVO_ACTIVIDAD" },
        }),
        objetivoActividadSchema,
        "lista-tipo",
      ),
    ...CACHE_SEMI_STATIC,
  });

export function useObjetivosActividad() {
  return useQuery({
    ...objetivosActividadOptions(),
    // Solo objetivos activos (estado 1).
    select: (objetivos) => objetivos.filter((objetivo) => String(objetivo.cod_estado) === "1"),
  });
}
