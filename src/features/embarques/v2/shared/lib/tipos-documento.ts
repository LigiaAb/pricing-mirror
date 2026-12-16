/* ==========================================================================
 * TIPOS DE DOCUMENTO DE LA COORDINACIÓN (POR NOMBRE)
 *
 * Los tipos están en la tabla `TIPO` con `TIPO_TABLA = 'COORDINACION DOCUMENTOS'`.
 * Los ids cambian entre ambientes (ej. 212 y 306 en pruebas y en producción),
 * así que v2 los identifica por su nombre (`TIPO_DESCRIPCION`):
 *   - al subir, el id sale del catálogo por nombre (`useTiposDocumento`);
 *   - al leer, el documento se reconoce por su `tipoDescripcion` (o, si no
 *     viene, por el nombre que tiene su id en el catálogo).
 * Los nombres se comparan sin mayúsculas, acentos ni espacios repetidos.
 * ========================================================================== */

export const TIPO_TABLA_DOCUMENTOS = "COORDINACION DOCUMENTOS";

/** Nombres (`TIPO_DESCRIPCION`) que usa v2 además de los de `DOCUMENTOS_CARTA`. */
export const TIPO_DOCUMENTO = {
  /** Genérico: archivos sin tipo propio (adjuntos, NRM, boletas de peso…) y «Otros» de Instrucciones. */
  otras: "OTRAS",
  pagoCombex: "PAGO COMBEX",
  fotografias: "FOTOGRAFIAS CARGA",
  pruebaEntrega: "PRUEBA ENTREGA",
  instructivoFirmado: "Formulario Instructivo Firmado por el cliente",
} as const;

/** `" Factura  electrónica"` → `"FACTURA ELECTRONICA"`. */
export function normalizarTipo(nombre: unknown): string {
  return String(nombre ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

/** Catálogo de tipos de documento: nombre normalizado ↔ id. */
export type TiposDocumento = {
  porNombre: ReadonlyMap<string, number>;
  porId: ReadonlyMap<number, string>;
};

/** Tipo del catálogo (`tipos` o `tiposPublico` de `@/features/catalogos`). */
type TipoCatalogo = { codTipo: unknown; nomTipo: unknown; codEstado?: unknown };

/**
 * Catálogo → mapas. Se omiten los inactivos (si el catálogo trae el estado); si
 * un nombre se repite (ej. «BILL OF LADING»), se queda el id menor.
 */
export function mapaTipos(lista: readonly TipoCatalogo[]): TiposDocumento {
  const porNombre = new Map<string, number>();
  const porId = new Map<number, string>();
  for (const tipo of lista) {
    const id = Number(tipo.codTipo);
    const nombre = normalizarTipo(tipo.nomTipo);
    if (!Number.isFinite(id) || nombre === "") continue;
    if (tipo.codEstado != null && Number(tipo.codEstado) !== 1) continue;
    porId.set(id, nombre);
    const anterior = porNombre.get(nombre);
    if (anterior == null || id < anterior) porNombre.set(nombre, id);
  }
  return { porNombre, porId };
}

/** Id del tipo por su nombre; error (con toast en la mutación) si no está en el catálogo. */
export function idDeTipo(tipos: TiposDocumento, nombre: string): number {
  const id = tipos.porNombre.get(normalizarTipo(nombre));
  if (id == null) {
    throw new Error(`No existe el tipo de documento «${nombre}» en ${TIPO_TABLA_DOCUMENTOS}.`);
  }
  return id;
}

/** Nombre normalizado del tipo de un documento del servidor (descripción o, si no viene, por su id). */
export function nombreTipoDe(
  doc: { tipoIdDocumento?: unknown; tipoDescripcion?: unknown },
  tipos: TiposDocumento,
): string {
  const descripcion = normalizarTipo(doc.tipoDescripcion);
  if (descripcion !== "") return descripcion;
  return tipos.porId.get(Number(doc.tipoIdDocumento)) ?? "";
}

/** ¿El nombre normalizado corresponde al tipo? */
export function esTipo(nombreNormalizado: string, tipo: string): boolean {
  return nombreNormalizado !== "" && nombreNormalizado === normalizarTipo(tipo);
}
