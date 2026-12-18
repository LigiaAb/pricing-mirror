import type { Id } from "./tipos";

/**
 * Archivo de respaldo por rubro con método Costo por porcentaje (#653).
 *
 * - Edición: un `File` por fila, con la clave `value` de la fila (Due Agent / Due Carrier).
 *   Al guardar, cada archivo se sube con el `COTDETRUB_ID` que devuelve el back.
 * - Lectura: los documentos guardados (`COTIZACION_DOCUMENTOS.COTDETRUB_ID`) por
 *   `cod_detallerubro` de la fila.
 */

/** Formatos permitidos (igual que el archivo del flete y el documento SPOT). */
export const ACCEPT_ARCHIVO_COSTO_RUBRO = "application/pdf,.pdf,image/*";

export type ArchivosCostoRubro = Record<string, File>;

export type DocumentoCostoRubro = {
  codDetalleRubro: string;
  urlDocumento: string;
};

/** Documentos guardados de la versión, por `cod_detallerubro`. */
export type DocumentosCostoRubro = Record<string, DocumentoCostoRubro>;

/** Lo que reciben Due Agent y Due Carrier para pintar la columna «Archivo». */
export type ControlArchivosCostoRubro = {
  archivos: ArchivosCostoRubro;
  cambiar: (clave: string, archivo: File | null) => void;
  guardados: DocumentosCostoRubro;
  ver: (documento: DocumentoCostoRubro) => void;
};

type RubroConArchivo = {
  clave_rubro?: string | null;
  costo_porcentaje?: boolean | null;
};

export function claveArchivoCostoRubro(value: Id | null | undefined) {
  return value == null ? "" : String(value);
}

/** Rubros Costo por porcentaje que aún no tienen archivo (sin ellos no se guarda). */
export function rubrosSinArchivoCostoRubro<T extends RubroConArchivo>(
  rubros: T[],
  archivos: ArchivosCostoRubro,
) {
  return rubros.filter(
    (rubro) =>
      rubro.costo_porcentaje === true &&
      archivos[claveArchivoCostoRubro(rubro.clave_rubro)] === undefined,
  );
}

/** Quita (`null`) o reemplaza el archivo de una fila. */
export function cambiarArchivoCostoRubro(
  archivos: ArchivosCostoRubro,
  clave: string,
  archivo: File | null,
): ArchivosCostoRubro {
  if (archivo) {
    return { ...archivos, [clave]: archivo };
  }

  const { [clave]: _quitado, ...resto } = archivos;
  return resto;
}
