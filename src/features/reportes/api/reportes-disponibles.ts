import { z } from "zod";
import { createCatalogo } from "@/features/catalogos";
import { zId } from "@/shared/lib/zod-scalars";

/**
 * Reportes que puede ver el usuario en un módulo según su rol y el contexto (empresa y CC).
 * Sale de `REPORTE_X_CC_X_MDULO_X_ROL` + `TIPO` (`TIPO_TABLA = 'REPORTE'`). Sin módulo no se
 * consulta.
 * Backend: `lista_reportes_disponibles` (`app/controllers/reportes/reportes.js` de `backend_cloud`).
 */
const reporteDisponibleSchema = z.object({
  cod_reporte: zId,
  nom_reporte: z.string().catch(""),
  nomenclatura: z.string().catch(""),
});

export interface ReporteDisponible {
  codReporte: string | number;
  nombre: string;
  /** Une con la definición del front (`definirReporte({ nomenclatura })`). */
  nomenclatura: string;
}

export const reportesDisponibles = createCatalogo({
  nombre: "lista-reportes-disponibles",
  schema: reporteDisponibleSchema,
  endpoints: { lista: "/api/appweb/lista-reportes-disponibles" },
  map: (raw): ReporteDisponible => ({
    codReporte: raw.cod_reporte,
    nombre: raw.nom_reporte,
    nomenclatura: raw.nomenclatura.trim().toUpperCase(),
  }),
  habilitado: (filtros) =>
    filtros.cod_usuario != null && filtros.cod_empresa != null && Boolean(filtros.cod_modulo),
});
