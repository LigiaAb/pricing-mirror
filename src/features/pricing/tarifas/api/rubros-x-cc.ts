import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";
import { zId, zIdSafeNull } from "@/shared/lib/zod-scalars";

/* ==========================================================================
 * RUBROS X CENTRO DE COSTO (tabla RUBRO_X_CC)
 *
 * Relación rubro ↔ empresa/centro de costo. Un rubro sin filas aplica a todos
 * los centros de costo; con filas, solo a los de esas filas. Se trae completa
 * (es pequeña) y el filtro se hace en memoria con `rubroPermitidoEnCc`.
 * ========================================================================== */

export const RUBROS_X_CC_QUERY_KEY = ["tarifas", "rubros-x-cc"] as const;

export const rubroXCcSchema = z.object({
  cod_rubro_x_cc: zId,
  cod_rubro: zId,
  cod_empresa: zIdSafeNull,
  cod_cc: zIdSafeNull,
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
