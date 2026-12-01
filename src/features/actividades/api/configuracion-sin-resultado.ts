import { useQuery } from "@tanstack/react-query";
import { tipos } from "@/features/catalogos";
import { http } from "@/shared/api/client";
import { unwrapEnvelope } from "@/shared/api/envelope";

/**
 * Tipo de resultado "sin resultado" (cerrar una actividad sin resultados, #359).
 *
 * Sale de Configuración de actividades del CC: la fila activa cuyo tipo de actividad (los
 * resultados son tipos con `TIPO_TABLA = 'ACTIVIDAD'`, porque los no finales generan una
 * actividad) se llama como uno de `NOMBRES_SIN_RESULTADO`; si ninguna, la de su tipo de
 * resultado.
 * Consulta propia y tolerante: el catálogo `configuracionActividades` valida cada fila con un
 * schema estricto y en producción descarta en silencio las que no cumplen (un `null`, un
 * número como texto), así que la fila configurada podía no llegar.
 */

export const NOMBRES_SIN_RESULTADO = [
  "FINALIZADO SIN RESULTADOS",
  "FINALIZADO SIN RESULTADO",
  "SIN RESULTADO",
];

export interface TipoSinResultado {
  cod_tipo_actividad: number;
  nom_tipo_actividad: string;
}

interface FilaConfiguracion extends TipoSinResultado {
  cod_tipo_resultado: number;
  nom_tipo_resultado: string;
}

/** Mayúsculas, sin acentos y con un solo espacio entre palabras. */
export function normalizarNombre(texto: unknown): string {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .trim();
}

const NOMBRES = new Set(NOMBRES_SIN_RESULTADO.map(normalizarNombre));
export const esNombreSinResultado = (nombre: unknown) => NOMBRES.has(normalizarNombre(nombre));

/** Lee una fila del back sin descartarla (números como texto, nulls). */
export function leerFilaConfiguracion(raw: unknown): FilaConfiguracion | null {
  if (!raw || typeof raw !== "object") return null;
  const fila = raw as Record<string, unknown>;
  const cod = Number(fila.cod_tipo_actividad);
  if (!Number.isFinite(cod) || cod <= 0) return null;
  return {
    cod_tipo_actividad: cod,
    nom_tipo_actividad: String(fila.nom_tipo_actividad ?? ""),
    cod_tipo_resultado: Number(fila.cod_tipo_resultado) || 0,
    nom_tipo_resultado: String(fila.nom_tipo_resultado ?? ""),
  };
}

/** Códigos de los tipos con nombre "sin resultado", por `TIPO_TABLA`. */
export interface CodigosSinResultado {
  actividad: ReadonlySet<number>;
  resultado: ReadonlySet<number>;
}

const SIN_CODIGOS: CodigosSinResultado = { actividad: new Set(), resultado: new Set() };

/**
 * Busca el tipo, en este orden: por el nombre del tipo de actividad de la fila, por el nombre
 * de su tipo de resultado y, si el back no manda los nombres, por sus códigos contra los
 * tipos (`codigos`).
 */
export function buscarTipoSinResultado(
  filas: readonly FilaConfiguracion[],
  codigos: CodigosSinResultado = SIN_CODIGOS,
): TipoSinResultado | null {
  const fila =
    filas.find((f) => esNombreSinResultado(f.nom_tipo_actividad)) ??
    filas.find((f) => esNombreSinResultado(f.nom_tipo_resultado)) ??
    filas.find((f) => codigos.actividad.has(f.cod_tipo_actividad)) ??
    filas.find((f) => codigos.resultado.has(f.cod_tipo_resultado));
  return fila
    ? { cod_tipo_actividad: fila.cod_tipo_actividad, nom_tipo_actividad: fila.nom_tipo_actividad }
    : null;
}

async function fetchTipoSinResultado(codCc: number): Promise<TipoSinResultado | null> {
  const respuesta = await http.get<unknown>("/api/appweb/lista-configuracion-actividad", {
    params: { cod_cc: codCc, cod_estado: 1 },
  });
  const filas = unwrapEnvelope<unknown>(respuesta)
    .map(leerFilaConfiguracion)
    .filter((f): f is FilaConfiguracion => f !== null);
  const porNombre = buscarTipoSinResultado(filas);
  if (porNombre || !filas.length) return porNombre;
  const codigosDe = async (tipoTabla: string) =>
    new Set(
      (await tipos.fetchLista({ tipo_tabla: tipoTabla }))
        .filter((t) => esNombreSinResultado(t.nomTipo))
        .map((t) => Number(t.codTipo)),
    );
  const [actividad, resultado] = await Promise.all([
    codigosDe("ACTIVIDAD"),
    codigosDe("RESULTADO"),
  ]);
  return buscarTipoSinResultado(filas, { actividad, resultado });
}

export function useTipoSinResultado(codCc: number, habilitado: boolean) {
  return useQuery({
    queryKey: ["actividades", "tipo-sin-resultado", codCc] as const,
    queryFn: () => fetchTipoSinResultado(codCc),
    enabled: habilitado && Number.isFinite(codCc) && codCc > 0,
    staleTime: 0,
  });
}
