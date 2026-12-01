import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { CACHE_DYNAMIC } from "@/shared/api/cache";
import { http } from "@/shared/api/client";
import { parseEnvelope, parseEnvelopeObjeto } from "@/shared/api/envelope";
import { descargarExcelDesdeBase64 } from "@/shared/lib/excel";

// Las vistas del ERP pueden traer texto o número en cualquiera de estas columnas.
const zValor = z.union([z.string(), z.number()]).nullable();

// El cliente HTTP normaliza las claves a minúsculas.
const filaContenedorSchema = z.looseObject({
  ciamarit: zValor,
  ciamarit2: zValor,
  almacenado: zValor,
  puerto: zValor,
  descripcion: zValor,
  pais: zValor,
  proveedor: zValor,
});

export type FilaContenedor = z.infer<typeof filaContenedorSchema>;

export interface FiltrosReporteContenedores {
  cod_emp: string;
  tipo: string;
  fecha_inicio: string;
  fecha_fin: string;
}

export function useReporteContenedores(filtros: FiltrosReporteContenedores | null) {
  return useQuery({
    queryKey: ["embarques", "reporte-contenedores", filtros],
    queryFn: async () => {
      const respuesta = await http.get<unknown>("/api/appweb/listar-fcl-lcl-impo", {
        params: { ...filtros },
      });
      return parseEnvelope(respuesta, filaContenedorSchema, "listarFclLclImpo");
    },
    enabled: filtros !== null,
    ...CACHE_DYNAMIC,
  });
}

const excelContenedoresSchema = z.looseObject({
  success: z.boolean(),
  mensaje: z.string().nullable().optional(),
  registros: z.number().nullable().optional(),
  nombre_archivo: z.string().nullable().optional(),
  base64: z.string().nullable().optional(),
  base64pdf: z.string().nullable().optional(),
});

/** Genera el Excel del reporte con los mismos filtros de la tabla y lo descarga. */
export function useExportarReporteContenedores() {
  return useMutation({
    mutationFn: async (filtros: FiltrosReporteContenedores) => {
      const respuesta = await http.post<{ data?: unknown }>(
        "/api/appweb/excel-fcl-lcl-impo",
        filtros,
      );
      // Se valida el contenido del sobre (o la respuesta, si llega sin sobre).
      const excel = parseEnvelopeObjeto(
        respuesta?.data ?? respuesta,
        excelContenedoresSchema,
        "excelFclLclImpo",
      );
      const base64 = excel.base64pdf || excel.base64;
      if (!excel.success || !base64) {
        throw new Error(excel.mensaje || "No se pudo generar el Excel");
      }
      descargarExcelDesdeBase64(base64, excel.nombre_archivo || "Reporte_Contenedores.xlsx");
    },
    meta: { successMessage: "Excel descargado" },
  });
}
