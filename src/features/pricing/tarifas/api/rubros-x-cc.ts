import {
  mutationOptions,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import { zId, zIdSafeNull, zStrNull } from "@/shared/lib/zod-scalars";

/* ==========================================================================
 * RUBROS X CENTRO DE COSTO (tabla RUBRO_X_CC)
 *
 * Relación rubro ↔ empresa/centro de costo. Un rubro sin filas aplica a todos
 * los centros de costo; con filas, solo a los de esas filas. Se trae completa
 * (es pequeña) y el filtro se hace en memoria con `rubroPermitidoEnCc`.
 * Mantenimiento: insertar / eliminar (no hay actualizar) desde `RubrosXCcDialog`.
 * ========================================================================== */

export const RUBROS_X_CC_QUERY_KEY = ["tarifas", "rubros-x-cc"] as const;

export const rubroXCcSchema = z.object({
  cod_rubro_x_cc: zId,
  cod_rubro: zId,
  cod_empresa: zIdSafeNull,
  cod_cc: zIdSafeNull,
  fecha_registro: zStrNull.optional().catch(null),
});

export type RubroXCc = z.infer<typeof rubroXCcSchema>;

export const rubrosXCcOptions = () =>
  queryOptions({
    queryKey: RUBROS_X_CC_QUERY_KEY,
    queryFn: async () =>
      parseEnvelope(
        await http.get<unknown>("/api/appweb/lista-rubros-x-cc"),
        rubroXCcSchema,
        "lista-rubros-x-cc",
      ),
    ...CACHE_SEMI_STATIC,
  });

export function useRubrosXCc() {
  return useQuery(rubrosXCcOptions());
}

export type RubroXCcInsertar = {
  cod_rubro: string | number;
  cod_empresa: string | number;
  cod_cc: string | number;
};

export const insertarRubroXCcOptions = () =>
  mutationOptions({
    mutationFn: async (payload: RubroXCcInsertar) => {
      const respuesta = await http.post<unknown>("/api/appweb/insertar-rubros-x-cc", payload);
      exigirExitoDeMutacion(respuesta, "Relacionar rubro");
      return respuesta;
    },
  });

export const eliminarRubroXCcOptions = () =>
  mutationOptions({
    mutationFn: async (codRubroXCc: string | number) => {
      const respuesta = await http.post<unknown>("/api/appweb/eliminar-rubros-x-cc", {
        cod_rubro_x_cc: codRubroXCc,
      });
      exigirExitoDeMutacion(respuesta, "Quitar relación");
      return respuesta;
    },
  });

export function useInsertarRubroXCc() {
  const queryClient = useQueryClient();

  return useMutation({
    ...insertarRubroXCcOptions(),
    meta: { successMessage: "Rubro relacionado con el centro de costo" },
    onSettled: () => queryClient.invalidateQueries({ queryKey: RUBROS_X_CC_QUERY_KEY }),
  });
}

export function useEliminarRubroXCc() {
  const queryClient = useQueryClient();

  return useMutation({
    ...eliminarRubroXCcOptions(),
    meta: { successMessage: "Relación eliminada" },
    onSettled: () => queryClient.invalidateQueries({ queryKey: RUBROS_X_CC_QUERY_KEY }),
  });
}
