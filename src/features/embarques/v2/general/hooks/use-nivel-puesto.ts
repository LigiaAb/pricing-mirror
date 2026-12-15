"use client";

import { useQuery } from "@tanstack/react-query";
import { COD_CC_EMBARQUES, COD_EMPRESA_EMBARQUES } from "@/features/embarques/lib/constantes";
import { useContextoOperativoStore } from "@/features/shell";
import { http } from "@/shared/api/client";
import type { NivelPuesto } from "../../shared/lib/tipos";

/* ==========================================================================
 * NIVEL DEL PUESTO (SEGUNDO NIVEL DE PERMISOS)
 *
 * `obtener-nivel-puesto` devuelve el TIPO_PUESTO_ID más alto de los puestos
 * activos del usuario en sesión para la empresa y el centro de costo actuales
 * (USUARIO_EMPLEADO_PUESTO → PUESTO). Sin puesto = operador.
 * ========================================================================== */

const ENDPOINT = "/api/appweb/obtener-nivel-puesto";

/** TIPO_PUESTO_ID (tabla TIPO, TIPO_TABLA = 'PUESTO') → nivel. */
const NIVEL_POR_TIPO_PUESTO: Readonly<Record<number, NivelPuesto>> = {
  419: "operador",
  420: "jefe",
  421: "gerente",
};

/** Primera fila de la respuesta (`{ data: { data: [...] } }` o `{ data: [...] }`). */
function primeraFila(respuesta: unknown): Record<string, unknown> | undefined {
  const externo = (respuesta as { data?: unknown } | null)?.data;
  const interno = (externo as { data?: unknown } | null)?.data;
  const filas: unknown = Array.isArray(interno) ? interno : externo;
  if (!Array.isArray(filas)) return undefined;
  const fila: unknown = filas[0];
  return typeof fila === "object" && fila !== null ? (fila as Record<string, unknown>) : undefined;
}

/** Nivel del usuario (`null` mientras carga). Si falla la consulta, operador. */
export function useNivelPuesto(): NivelPuesto | null {
  const empresa = useContextoOperativoStore((state) => state.currentEmpresa);
  const centroCosto = useContextoOperativoStore((state) => state.currentCentroCosto);
  const codEmpresa = empresa?.cod_empresa ?? COD_EMPRESA_EMBARQUES;
  const codCc = centroCosto?.cod_cc ?? COD_CC_EMBARQUES;

  const query = useQuery({
    queryKey: ["nivel-puesto", codEmpresa, codCc],
    queryFn: () =>
      http.get<unknown>(ENDPOINT, { params: { cod_empresa: codEmpresa, cod_cc: codCc } }),
    staleTime: 5 * 60 * 1000,
  });

  if (query.isPending) return null;
  const codTipo = Number(primeraFila(query.data)?.COD_TIPO_PUESTO);
  return NIVEL_POR_TIPO_PUESTO[codTipo] ?? "operador";
}
