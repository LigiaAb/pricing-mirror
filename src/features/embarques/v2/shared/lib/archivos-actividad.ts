/* ==========================================================================
 * ARCHIVOS DE LAS ACTIVIDADES Y DEL EMBARQUE
 *
 * El back no tiene tabla de archivos del tracking. Conexión:
 *   - Cada archivo de un campo `archivo` de una actividad se sube (como los
 *     documentos de Instrucciones) y se crea como documento de la coordinación
 *     con el tipo del campo (`tipoDocumento`, por nombre; sin él «OTRAS», ver
 *     `tipos-documento.ts`); la descripción guarda la actividad, el campo y el
 *     nombre: `[CBX 7.3] Comprobante: boleta.pdf`.
 *   - Siempre se crea un documento nuevo (una actividad puede pedir varios);
 *     Instrucciones no los toma como su documento «Otros».
 *   - Los campos con `comoDocumento` (DUCA, DEPREX, MSDS…) ya se suben como el
 *     documento de la carta de su tipo en la tarjeta conectada: no van aquí.
 *   - La tab Archivos lista todos los documentos de la coordinación (los de
 *     las actividades y los de Instrucciones).
 * ========================================================================== */

import type { CampoGestion } from "./interacciones";
import { TIPO_DOCUMENTO } from "./tipos-documento";

/** Tipo de documento (nombre) con que se suben los archivos de un campo: el suyo o «OTRAS». */
export function tipoDeCampo(campo: CampoGestion): string {
  return campo.tipoDocumento ?? TIPO_DOCUMENTO.otras;
}

/** `[CBX 7.3] Comprobante: boleta.pdf` */
const PATRON_DESCRIPCION = /^\[([^\]]+)\] (.+?): (.*)$/;

export function descripcionArchivo(actividad: string, campo: string, nombre: string): string {
  return `[${actividad}] ${campo}: ${nombre}`;
}

export type ArchivoDeActividad = { actividad: string; campo: string; nombre: string };

/** Actividad, campo y nombre de un archivo subido en una actividad; null si es otro documento. */
export function leerDescripcion(descripcion: string): ArchivoDeActividad | null {
  const partes = PATRON_DESCRIPCION.exec(descripcion);
  if (partes == null) return null;
  const [, actividad = "", campo = "", nombre = ""] = partes;
  return { actividad, campo, nombre };
}

/** Campos `archivo` que se suben como archivos de la actividad (sin los `comoDocumento`). */
export function camposArchivo(campos: readonly CampoGestion[]): CampoGestion[] {
  return campos.filter((campo) => campo.tipo === "archivo" && campo.comoDocumento !== true);
}

/** Documento de la coordinación como lo da el servidor (`useCoordinacionDocumentos`). */
export type DocumentoCoordinacion = {
  documentoIdCoord?: unknown;
  tipoIdDocumento?: unknown;
  tipoDescripcion?: unknown;
  urlArchivo?: unknown;
  descripcion?: unknown;
  fechaCarga?: unknown;
  usuarioCrea?: unknown;
};

/** Archivo del embarque (tab Archivos y campos de las actividades). */
export type ArchivoCoordinacion = {
  id: number;
  nombre: string;
  /** Tipo de documento («Otros», «DUA Definitiva»…). */
  tipo: string;
  /** Id del tipo de documento; 0 si no viene (para reconocerlo usar `tipo`, el nombre). */
  tipoId: number;
  /** Actividad y campo en que se subió; null = documento de Instrucciones o de otra tarjeta. */
  actividad: string | null;
  campo: string | null;
  urlArchivo: string;
  descripcion: string;
  usuario: string;
  /** Fecha de carga tal como viene del back (se formatea al mostrar). */
  fecha: string;
};

function texto(valor: unknown): string {
  return valor == null ? "" : String(valor).trim();
}

/** Último tramo de la ruta del archivo (sin carpetas ni parámetros). */
export function nombreDeRuta(ruta: string): string {
  const limpia = ruta.split("?")[0] ?? "";
  const nombre = limpia.split(/[\\/]/).pop() ?? "";
  try {
    return decodeURIComponent(nombre);
  } catch {
    return nombre;
  }
}

/** Documentos de la coordinación → archivos (sin los que no tienen ruta), del más reciente al más antiguo. */
export function archivosDesdeServidor(
  docs: readonly DocumentoCoordinacion[],
): ArchivoCoordinacion[] {
  return docs
    .flatMap((doc): ArchivoCoordinacion[] => {
      const urlArchivo = texto(doc.urlArchivo);
      if (urlArchivo === "") return [];
      const descripcion = texto(doc.descripcion);
      const deActividad = leerDescripcion(descripcion);
      const id = Number(doc.documentoIdCoord);
      const tipoId = Number(doc.tipoIdDocumento);
      return [
        {
          id: Number.isFinite(id) ? id : 0,
          nombre: deActividad?.nombre || nombreDeRuta(urlArchivo) || "Archivo",
          tipo: texto(doc.tipoDescripcion) || `Documento ${texto(doc.tipoIdDocumento)}`,
          tipoId: Number.isFinite(tipoId) ? tipoId : 0,
          actividad: deActividad?.actividad ?? null,
          campo: deActividad?.campo ?? null,
          urlArchivo,
          descripcion,
          usuario: texto(doc.usuarioCrea),
          fecha: texto(doc.fechaCarga),
        },
      ];
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
}

/** Archivos de un campo de una actividad. */
export function archivosDeCampo(
  archivos: readonly ArchivoCoordinacion[],
  actividad: string,
  campo: string,
): ArchivoCoordinacion[] {
  return archivos.filter((archivo) => archivo.actividad === actividad && archivo.campo === campo);
}
