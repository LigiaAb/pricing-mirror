import { entidadCriterioRawSchema } from "@/features/entidades/api/schemas";
import { http } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

export interface EntidadEncontrada {
  entidadId: number;
  codigoEntidad: string;
  nombre: string;
}

/** El backend responde 1033 ("Debe de ser mayor la ref_busqueda enviada") con menos de 3. */
export const MIN_CARACTERES_BUSQUEDA_ENTIDAD = 3;

/**
 * Búsqueda puntual por nombre para selectores asíncronos (`AsyncComboboxInput`),
 * que piden una promesa por término en vez de un hook.
 *
 * El backend exige `list_descripcion_tipo` como array (error 1048 si llega como
 * string), por eso se serializa indexada, igual que `useBusquedaEntidadCriterio`.
 *
 * `busqueda-entidad-x-criterio` devuelve una fila por identificación de la
 * entidad (código interno, NIT, …): se deduplica por `entidad_id` y se conserva
 * la primera, que trae el código `CL…`/`PC…`.
 */
export async function buscarEntidadesPorNombre(
  termino: string,
  tipos: readonly string[],
): Promise<EntidadEncontrada[]> {
  const busqueda = termino.trim();
  if (busqueda.length < MIN_CARACTERES_BUSQUEDA_ENTIDAD) return [];

  const respuesta = await http.get<unknown>("/api/appweb/busqueda-entidad-x-criterio", {
    params: {
      ref_busqueda: busqueda,
      ...Object.fromEntries(tipos.map((tipo, i) => [`list_descripcion_tipo[${i}]`, tipo])),
      tipo_busqueda: "NOMBRE",
    },
  });
  const filas = parseEnvelope(respuesta, entidadCriterioRawSchema, "buscarEntidadesPorNombre");

  const porId = new Map<number, EntidadEncontrada>();
  for (const fila of filas) {
    const entidadId = Number(fila.entidad_id);
    if (!Number.isFinite(entidadId) || porId.has(entidadId)) continue;
    porId.set(entidadId, {
      entidadId,
      codigoEntidad: String(fila.codigo_entidad ?? ""),
      nombre: fila.entidad_nombre ?? fila.entidadnombre_nombre ?? "",
    });
  }
  return [...porId.values()];
}
