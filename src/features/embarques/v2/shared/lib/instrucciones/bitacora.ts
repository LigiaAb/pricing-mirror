/* ==========================================================================
 * BITÁCORA DE CAMBIOS DE LA CARTA (MAQUETA)
 *
 * Quién (cliente u operador), qué (área, acción y campos: antes → después) y
 * cuándo. El módulo actual no tiene una bitácora: lo más cercano es el panel
 * «Historial de cambios» de la entidad (`entidad-compare-panel.tsx`, valor del
 * maestro contra el del cliente). Se maqueta con datos de ejemplo.
 *
 * Solo la ve el operador (`VE_BITACORA`); el cliente no tiene bitácora. Se
 * registra todo: cada acción (guardar, agregar, editar, eliminar, subir,
 * completar) con todos los campos que cambiaron, de los dos actores.
 * ========================================================================== */

import { areasDe } from "./areas";
import type { ActorInstrucciones, IdAreaInstruccion } from "./tipos";

/** Actores que ven la bitácora (validado en #336: el cliente no). */
export const VE_BITACORA: readonly ActorInstrucciones[] = ["operador"];

export type AccionBitacora = "guardo" | "agrego" | "edito" | "elimino" | "subio" | "completo";

/** Texto de cada acción (va antes del nombre del área: «Guardó Shipper»). */
export const ACCIONES_BITACORA: Record<AccionBitacora, string> = {
  guardo: "Guardó",
  agrego: "Agregó en",
  edito: "Editó en",
  elimino: "Eliminó en",
  subio: "Subió en",
  completo: "Completó",
};

export type CambioCampo = { campo: string; antes: string; despues: string };

export type EntradaBitacora = {
  id: string;
  /** ISO. */
  fecha: string;
  actor: ActorInstrucciones;
  usuario: string;
  /** Área del cambio; sin área = la carta (ej. «Completó la carta»). */
  area?: IdAreaInstruccion;
  accion: AccionBitacora;
  cambios: readonly CambioCampo[];
};

export const BITACORA_MAQUETA: readonly EntradaBitacora[] = [
  {
    id: "1",
    fecha: "2026-11-27T15:10:00.000Z",
    actor: "operador",
    usuario: "Ana Pérez",
    area: "rutas",
    accion: "agrego",
    cambios: [{ campo: "Tramo", antes: "", despues: "GUA → SAL (AV 625)" }],
  },
  {
    id: "2",
    fecha: "2026-11-27T15:12:00.000Z",
    actor: "operador",
    usuario: "Ana Pérez",
    area: "rutas",
    accion: "agrego",
    cambios: [{ campo: "Tramo", antes: "", despues: "SAL → MIA (AV 580)" }],
  },
  {
    id: "3",
    fecha: "2026-11-28T14:05:00.000Z",
    actor: "cliente",
    usuario: "María López",
    area: "shipper",
    accion: "guardo",
    cambios: [
      { campo: "Dirección de Recolección", antes: "", despues: "Km 52 carretera a Puerto Quetzal" },
      { campo: "Teléfono contacto", antes: "+502 5555 0100", despues: "+502 5555 0101" },
    ],
  },
  {
    id: "4",
    fecha: "2026-11-28T14:20:00.000Z",
    actor: "cliente",
    usuario: "María López",
    area: "producto",
    accion: "agrego",
    cambios: [{ campo: "Producto", antes: "", despues: "Muestras de café tostado (2 cajas)" }],
  },
  {
    id: "5",
    fecha: "2026-11-28T14:31:00.000Z",
    actor: "cliente",
    usuario: "María López",
    area: "documentos",
    accion: "subio",
    cambios: [{ campo: "Hoja de Seguridad", antes: "", despues: "msds-cafe.pdf" }],
  },
  {
    id: "6",
    fecha: "2026-11-28T15:00:00.000Z",
    actor: "operador",
    usuario: "Ana Pérez",
    area: "seguimiento",
    accion: "agrego",
    cambios: [{ campo: "Seguimiento", antes: "", despues: "Llamada para confirmar datos" }],
  },
  {
    id: "7",
    fecha: "2026-11-30T16:40:00.000Z",
    actor: "operador",
    usuario: "Ana Pérez",
    area: "rutas",
    accion: "edito",
    cambios: [{ campo: "Nro. Vuelo (tramo 2)", antes: "AV 582", despues: "AV 580" }],
  },
  {
    id: "8",
    fecha: "2026-12-01T13:15:00.000Z",
    actor: "cliente",
    usuario: "María López",
    area: "detalles",
    accion: "guardo",
    cambios: [
      {
        campo: "Tipo de servicio",
        antes: "Aeropuerto a aeropuerto",
        despues: "Puerta a aeropuerto",
      },
      { campo: "Clasificación de carga", antes: "General", despues: "Peligrosa" },
    ],
  },
];

/** Entradas de la bitácora (de la más reciente a la más antigua), de un área o de todas. */
export function bitacoraDe({
  actor,
  area,
  de,
  entradas = BITACORA_MAQUETA,
}: {
  actor: ActorInstrucciones;
  /** Solo las de esta área. */
  area?: IdAreaInstruccion | undefined;
  /** Solo las de este actor (filtro del operador). */
  de?: ActorInstrucciones | undefined;
  entradas?: readonly EntradaBitacora[];
}): EntradaBitacora[] {
  const visibles = new Set(areasDe(actor).map((a) => a.id));
  return entradas
    .filter(
      (entrada) =>
        (entrada.area == null || visibles.has(entrada.area)) &&
        (area == null || entrada.area === area) &&
        (de == null || entrada.actor === de),
    )
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}
