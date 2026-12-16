/* ==========================================================================
 * DOCUMENTOS DE LA CARTA DE INSTRUCCIONES (MAQUETA)
 *
 * Los mismos documentos que el módulo actual, que el cliente y el operador ven
 * distinto:
 *   - cliente (`documentos-publicas.tsx`): solo los obligatorios condicionales,
 *     Hoja de Seguridad (carga peligrosa) y Factura Cobertura Seguro (cobertura
 *     de seguro);
 *   - operador (`secciones/documentos.tsx` y `use-documentos-coordinacion.ts`):
 *     «Documentos Subidos» (todo lo que está en servidor), «Documentos
 *     Obligatorios» pendientes (los condicionales que aplican y el Formulario
 *     Instructivo firmado) y «Documentos Pendientes» de CROPA (los elegidos en
 *     Detalles que aún no se suben).
 * Tipos de documento por nombre (`TIPO_DESCRIPCION`, ver `tipos-documento.ts`):
 * los mismos de `DOCUMENTOS_INICIALES` y `CROPA_DOCS` del módulo actual, salvo
 * «Otros», que pasa del 157 (en la base es «CUENTA AJENA») a «OTRAS».
 * ========================================================================== */

import { leerDescripcion } from "../archivos-actividad";
import { esTipo, nombreTipoDe, TIPO_DOCUMENTO, type TiposDocumento } from "../tipos-documento";
import type { ResultadoEstado } from "./estado";
import type { ActorInstrucciones, CondicionInstruccion } from "./tipos";

export type DocumentoCarta = {
  key: string;
  /** Nombre en la vista del operador. */
  nombre: string;
  /** Nombre en la vista del cliente, si cambia. */
  nombreCliente?: string;
  /** Tipo de documento de la coordinación por nombre (`TIPO_DESCRIPCION`). */
  tipo: string;
  /** Id del tipo, solo en los documentos en servidor fuera de esta lista (ya traen su id). */
  tipoDocumentoId?: number;
  /** Obligatorio solo si la carta cumple la condición (y solo entonces lo ve el cliente). */
  condicion?: CondicionInstruccion;
  /** Obligatorio siempre (solo el operador lo ve). */
  obligatorio?: boolean;
  /** Mensaje del aviso «Documento obligatorio pendiente» del cliente. */
  mensaje?: string;
  /** Opción de «Documentos CROPA» (Detalles) a la que corresponde. */
  cropa?: string;
};

export const DOCUMENTOS_CARTA: readonly DocumentoCarta[] = [
  {
    key: "documento_peligrosidad",
    nombre: "Hoja de Seguridad MSDS",
    nombreCliente: "Hoja de Seguridad",
    tipo: "Hoja de Datos de Seguridad",
    condicion: "carga-peligrosa",
    mensaje: "Al tratarse de una carga peligrosa, debe cargar la Hoja de Seguridad (MSDS).",
  },
  {
    key: "factura_cobertura_seguro",
    nombre: "Factura Cobertura Seguro",
    tipo: "FACTURA COBERTURA SEGURO",
    condicion: "cobertura-seguro",
    mensaje: "Al tener cobertura de seguro, debe cargar la Factura de Cobertura de Seguro.",
  },
  { key: "factura_electronica", nombre: "Factura Electrónica", tipo: "FACTURA ELECTRONICA" },
  { key: "lista_empaque", nombre: "Copia Lista de Empaque", tipo: "LISTA DE EMPAQUE" },
  { key: "eur1", nombre: "EUR1", tipo: "EUR1" },
  { key: "otros", nombre: "Otros", tipo: TIPO_DOCUMENTO.otras, cropa: "Otros" },
  { key: "deprex", nombre: "DEPREX", tipo: "DEPREX", cropa: "Deprex" },
  {
    key: "formulario_instructivo",
    nombre: "Formulario Instructivo Firmado por el cliente",
    tipo: TIPO_DOCUMENTO.instructivoFirmado,
    obligatorio: true,
  },
  {
    key: "dua_complementaria",
    nombre: "DUA Complementaria",
    tipo: "DUCA COMPLEMENTARIA",
    cropa: "DUA Complementaria",
  },
  {
    key: "dua_simplificada",
    nombre: "DUA Simplificada",
    tipo: "DUCA SIMPLIFICADA",
    cropa: "DUA Simplificada",
  },
  {
    key: "dua_definitiva",
    nombre: "DUA Definitiva",
    tipo: "DUCA DEFINITIVA",
    cropa: "DUA Definitiva",
  },
];

/** Documento en servidor (por `key`): su descripción y, con la carta real (#385), el archivo. */
export type DocumentoSubido = {
  descripcion: string;
  /** Ruta del archivo (Ver PDF). */
  urlArchivo?: string;
  /** Id del documento de la coordinación (reemplazar el archivo). */
  documentoIdCoord?: number;
  /** Tipo que no está en `DOCUMENTOS_CARTA`: su nombre (se lista en «Documentos Subidos»). */
  nombre?: string;
  tipoDocumentoId?: number;
};
export type DocumentosSubidos = Readonly<Record<string, DocumentoSubido>>;

/** Documento de la coordinación como lo da el servidor (`useCoordinacionDocumentos`). */
export type DocumentoServidor = {
  tipoIdDocumento?: unknown;
  tipoDescripcion?: unknown;
  urlArchivo?: unknown;
  documentoIdCoord?: unknown;
  descripcion?: unknown;
};

/**
 * Documentos de la coordinación → `DocumentosSubidos` (como `mergeServerDocs` y
 * `combinarConServidor` del módulo actual): por tipo de documento (nombre), y
 * los tipos que no están en `DOCUMENTOS_CARTA` con su propio nombre.
 */
export function subidosDesdeServidor(
  docs: readonly DocumentoServidor[],
  tipos: TiposDocumento,
): DocumentosSubidos {
  const subidos: Record<string, DocumentoSubido> = {};
  docs.forEach((doc, indice) => {
    const urlArchivo = String(doc.urlArchivo ?? "");
    // Los archivos de las actividades no son documentos de la carta.
    if (urlArchivo === "" || leerDescripcion(String(doc.descripcion ?? "")) != null) return;
    const tipoDocumentoId = Number(doc.tipoIdDocumento);
    const nombreTipo = nombreTipoDe(doc, tipos);
    const conocido = DOCUMENTOS_CARTA.find((d) => esTipo(nombreTipo, d.tipo));
    const documentoIdCoord = Number(doc.documentoIdCoord);
    subidos[conocido?.key ?? `servidor_${tipoDocumentoId}_${indice}`] = {
      descripcion: String(doc.descripcion ?? ""),
      urlArchivo,
      ...(Number.isFinite(documentoIdCoord) ? { documentoIdCoord } : {}),
      ...(conocido
        ? {}
        : {
            nombre: String(doc.tipoDescripcion ?? `Documento ${tipoDocumentoId}`),
            tipoDocumentoId,
          }),
    };
  });
  return subidos;
}

/** Tipos de documento en servidor que no están en `DOCUMENTOS_CARTA`. */
function extrasDe(subidos: DocumentosSubidos): DocumentoCarta[] {
  return Object.entries(subidos).flatMap(([key, doc]) =>
    doc.nombre == null || DOCUMENTOS_CARTA.some((d) => d.key === key)
      ? []
      : [
          {
            key,
            nombre: doc.nombre,
            tipo: doc.nombre,
            ...(doc.tipoDocumentoId == null ? {} : { tipoDocumentoId: doc.tipoDocumentoId }),
          },
        ],
  );
}

export type DocumentosPorSeccion = {
  /** Cliente: los condicionales que aplican, subidos o no. Operador: vacío. */
  cliente: readonly DocumentoCarta[];
  subidos: readonly DocumentoCarta[];
  obligatorios: readonly DocumentoCarta[];
  cropa: readonly DocumentoCarta[];
};

function esObligatorio(doc: DocumentoCarta, condiciones: readonly CondicionInstruccion[]) {
  return doc.obligatorio === true || (doc.condicion != null && condiciones.includes(doc.condicion));
}

/** Documentos que ve cada actor, como en el módulo actual. */
export function documentosDe({
  actor,
  condiciones,
  subidos,
  cropaElegidos,
}: {
  actor: ActorInstrucciones;
  condiciones: readonly CondicionInstruccion[];
  subidos: DocumentosSubidos;
  /** Opciones marcadas en «Documentos CROPA» (Detalles). */
  cropaElegidos: readonly string[];
}): DocumentosPorSeccion {
  if (actor === "cliente") {
    return {
      cliente: DOCUMENTOS_CARTA.filter(
        (doc) => doc.condicion != null && condiciones.includes(doc.condicion),
      ),
      subidos: [],
      obligatorios: [],
      cropa: [],
    };
  }
  return {
    cliente: [],
    // Un documento en servidor se lista siempre, aunque ya no sea obligatorio.
    subidos: [...DOCUMENTOS_CARTA.filter((doc) => subidos[doc.key] != null), ...extrasDe(subidos)],
    obligatorios: DOCUMENTOS_CARTA.filter(
      (doc) => esObligatorio(doc, condiciones) && subidos[doc.key] == null,
    ),
    cropa: DOCUMENTOS_CARTA.filter(
      (doc) => doc.cropa != null && cropaElegidos.includes(doc.cropa) && subidos[doc.key] == null,
    ),
  };
}

/** Obligatorios sin subir (marca de la tab y aviso). Los de CROPA no cuentan, como en el módulo actual. */
export function documentosFaltantes(
  actor: ActorInstrucciones,
  condiciones: readonly CondicionInstruccion[],
  subidos: DocumentosSubidos,
): DocumentoCarta[] {
  return DOCUMENTOS_CARTA.filter(
    (doc) =>
      (actor === "cliente"
        ? doc.condicion != null && condiciones.includes(doc.condicion)
        : esObligatorio(doc, condiciones)) && subidos[doc.key] == null,
  );
}

/** Marca de la tab de Documentos: completa o faltan sus obligatorios. */
export function estadoDocumentos(
  actor: ActorInstrucciones,
  condiciones: readonly CondicionInstruccion[],
  subidos: DocumentosSubidos,
): ResultadoEstado {
  const faltan = documentosFaltantes(actor, condiciones, subidos).map((doc) =>
    actor === "cliente" ? (doc.nombreCliente ?? doc.nombre) : doc.nombre,
  );
  return { estado: faltan.length > 0 ? "incompleta" : "completa", faltan, unidad: "documento" };
}
