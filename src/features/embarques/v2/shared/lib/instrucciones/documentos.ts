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
 * Códigos de tipo de documento: `DOCUMENTOS_INICIALES` (lib/documentos-coordinacion.ts)
 * y `CROPA_DOCS` (lib/constantes.ts) del módulo actual.
 * ========================================================================== */

import type { ResultadoEstado } from "./estado";
import type { ActorInstrucciones, CondicionInstruccion } from "./tipos";

export type DocumentoCarta = {
  key: string;
  /** Nombre en la vista del operador. */
  nombre: string;
  /** Nombre en la vista del cliente, si cambia. */
  nombreCliente?: string;
  tipoDocumentoId: number;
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
    tipoDocumentoId: 343,
    condicion: "carga-peligrosa",
    mensaje: "Al tratarse de una carga peligrosa, debe cargar la Hoja de Seguridad (MSDS).",
  },
  {
    key: "factura_cobertura_seguro",
    nombre: "Factura Cobertura Seguro",
    tipoDocumentoId: 315,
    condicion: "cobertura-seguro",
    mensaje: "Al tener cobertura de seguro, debe cargar la Factura de Cobertura de Seguro.",
  },
  { key: "factura_electronica", nombre: "Factura Electrónica", tipoDocumentoId: 254 },
  { key: "lista_empaque", nombre: "Copia Lista de Empaque", tipoDocumentoId: 217 },
  { key: "eur1", nombre: "EUR1", tipoDocumentoId: 257 },
  { key: "otros", nombre: "Otros", tipoDocumentoId: 157, cropa: "Otros" },
  { key: "deprex", nombre: "DEPREX", tipoDocumentoId: 219, cropa: "Deprex" },
  {
    key: "formulario_instructivo",
    nombre: "Formulario Instructivo Firmado por el cliente",
    tipoDocumentoId: 256,
    obligatorio: true,
  },
  {
    key: "dua_complementaria",
    nombre: "DUA Complementaria",
    tipoDocumentoId: 263,
    cropa: "DUA Complementaria",
  },
  {
    key: "dua_simplificada",
    nombre: "DUA Simplificada",
    tipoDocumentoId: 264,
    cropa: "DUA Simplificada",
  },
  {
    key: "dua_definitiva",
    nombre: "DUA Definitiva",
    tipoDocumentoId: 265,
    cropa: "DUA Definitiva",
  },
];

/** Documento en servidor (por `key`): su descripción. */
export type DocumentosSubidos = Readonly<Record<string, { descripcion: string }>>;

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
    subidos: DOCUMENTOS_CARTA.filter((doc) => subidos[doc.key] != null),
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
