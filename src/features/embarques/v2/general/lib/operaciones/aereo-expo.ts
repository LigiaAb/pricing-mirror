/* ==========================================================================
 * OPERACIÓN · EXPORTACIÓN AÉREA
 *
 * Primera definición (ver `shared/lib/operacion.ts`). Fuente: revisión del
 * ERP Aéreo (#334), "flujo-aereo-expo-nuevo.xlsx"; desde aquí, esta
 * definición es la fuente de verdad (pasos, actividades y responsables pueden
 * cambiar sin Excel).
 *
 * - pasos: los 6 pasos del tracking general (hoja "Pasos generales").
 * - actividades: `ACTIVIDADES_TRACKING` (hoja "Flujo", 78 en 13 pestañas).
 * - tabs: cada tab agrupa actividades (en el orden en que se trabajan); de
 *   ellas salen su paso (`pasoDeTab`) y qué perfiles la ven (`perfilesDeTab`).
 *   Cada actividad está en exactamente una tab.
 * - responsables: perfil y gestión de cada área (OPS, Bodega, CBX; Jefe y
 *   Sistema se ven en Operaciones).
 * - formularios: los propios de OPS (guías y solicitud de reserva).
 * - conectadas: actividades que ya trabajan con el back (las demás, maqueta).
 *
 * Agregar una tab = 1 entrada en `tabs` (con su icono). Se muestra con la tab
 * genérica `pasos/paso-actividades.tsx` (salvo Información, Archivos y
 * Bitácora, que tienen la suya).
 * ========================================================================== */

import {
  Ban,
  ClipboardList,
  FileText,
  FolderOpen,
  History,
  Landmark,
  PackageCheck,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  Receipt,
  Scale,
  Send,
  Ship,
  Tags,
  Warehouse,
} from "lucide-react";
import { DespachoBodega } from "../../../bodegas/components/despacho-bodega";
import { RecepcionBodega } from "../../../bodegas/components/recepcion-bodega";
import { GESTION_BODEGAS } from "../../../bodegas/lib/gestion-actividades";
import { Complementaria } from "../../../combex/components/complementaria";
import { DespachoSalida } from "../../../combex/components/despacho-salida";
import { RecepcionCombex } from "../../../combex/components/recepcion-combex";
import { GESTION_COMBEX } from "../../../combex/lib/gestion-actividades";
import { ArriboCierre } from "../../../operaciones/components/arribo-cierre";
import { AsignacionGuias } from "../../../operaciones/components/asignacion-guias";
import { CorreoReserva } from "../../../operaciones/components/correo-reserva";
import { DraftGuia } from "../../../operaciones/components/draft-guia";
import { GestionAduanera } from "../../../operaciones/components/gestion-aduanera";
import { GuiaFinal } from "../../../operaciones/components/guia-final";
import { PreavisoDestino } from "../../../operaciones/components/preaviso-destino";
import { SolicitudReserva } from "../../../operaciones/components/solicitud-reserva";
import { TarifasCargos } from "../../../operaciones/components/tarifas-cargos";
import { ValidacionReserva } from "../../../operaciones/components/validacion-reserva";
import {
  GESTION_JEFE,
  GESTION_OPERACIONES,
  GESTION_SISTEMA,
} from "../../../operaciones/lib/gestion-actividades";
import { ACTIVIDADES_TRACKING } from "../../../shared/lib/actividades-tracking";
import { CAMPOS_FECHAS, CAMPOS_PRODUCTO, CAMPOS_RUTA } from "../../../shared/lib/campos-embarque";
import type { DefinicionOperacion, PasoEmbarque } from "../../../shared/lib/operacion";
import type { PasoTracking } from "../../../shared/lib/tipos";

/** Tracking de Exportación Aérea (6 pasos consolidados). */
const PASOS: readonly PasoTracking[] = [
  {
    id: 1,
    corto: "Reserva",
    titulo: "Coordinación y reserva",
    alcance: "Asignación de HAWB/MAWB, draft, reserva y confirmación al cliente.",
    responsables: ["OPS"],
  },
  {
    id: 2,
    corto: "Documentación",
    titulo: "Documentación y gestión aduanera",
    // Antes: "caja chica" (#409).
    alcance: "Preaviso a destino, Pago de DEPREX, servicio de aduana, pre-DUCA y DUCA.",
    responsables: ["OPS", "CBX"],
  },
  {
    id: 3,
    corto: "Bodega",
    titulo: "Recepción, liberación y despacho de bodega",
    alcance:
      "Recepción en bodega (orden de trabajo, recolección, repeso, medidas y empaque) y salida: HAWB + DUCA, etiquetas, manifiesto con QR, pase de salida, entrega e inventario.",
    responsables: ["OPS", "Bodega"],
  },
  {
    id: 4,
    corto: "COMBEX",
    titulo: "Recepción en COMBEX y documentación final",
    alcance:
      "Recepción y repeso en COMBEX, selectivo, tarifas y cargos, guía final y documentación.",
    responsables: ["OPS", "CBX"],
  },
  {
    id: 5,
    corto: "Salida",
    titulo: "Despacho, salida aérea y complementaria",
    alcance:
      "Fecha de salida, aviso de salida único, cambio de vuelo, complementaria y su seguimiento.",
    responsables: ["OPS", "CBX"],
  },
  {
    id: 6,
    corto: "Cierre",
    titulo: "Arribo y cierre de la operación",
    alcance:
      "Llegada, aviso al cliente, OC de pago a la línea aérea (NO CASS), Reporte CASS, facturación y OC.",
    responsables: ["OPS", "CBX"],
  },
];

const TABS: readonly PasoEmbarque[] = [
  {
    value: "informacion",
    label: "Información",
    detalle: "Datos del embarque",
    descripcion: "Datos generales, partes y carga.",
    icono: ClipboardList,
    actividades: [],
    grupo: "flujo",
    paraTodos: true,
  },
  /* ---------- Paso 1 · Coordinación y reserva ---------- */
  {
    value: "guias",
    label: "Asignación de guías",
    detalle: "HAWB, MAWB y draft",
    descripcion: "Asignación de HAWB y MAWB por sistema, draft de la guía y files exentos.",
    icono: Tags,
    actividades: ["OPS 1.1", "OPS 1.2", "OPS 1.3", "Jefe 1.4"],
    grupo: "flujo",
  },
  {
    value: "reservas",
    label: "Reservas",
    detalle: "Solicitud y confirmación",
    descripcion: "Solicitud de reserva a la línea aérea, validación y confirmación al cliente.",
    icono: Ship,
    actividades: ["OPS 2.1", "OPS 2.2", "OPS 2.3", "OPS 2.4"],
    grupo: "flujo",
  },
  /* ---------- Paso 2 · Documentación y gestión aduanera ---------- */
  {
    value: "draft",
    label: "Draft y preaviso",
    detalle: "Preaviso al destino",
    descripcion: "Preaviso de carga al destino (formato consolidado o directo).",
    icono: FileText,
    actividades: ["OPS 3.1"],
    grupo: "flujo",
  },
  {
    value: "aduana",
    label: "Gestión aduanera",
    // Antes: "Caja chica, aduana y DUCA" / "Depósito de caja chica, ..." (#409).
    detalle: "Pago de DEPREX, aduana y DUCA",
    descripcion: "Pago de DEPREX, servicio de aduana, pre-DUCA y seguimiento de la DUCA.",
    icono: Landmark,
    actividades: ["OPS 4.1", "OPS 4.2", "OPS 4.3", "OPS 4.4", "CBX 4.5"],
    grupo: "flujo",
  },
  /* ---------- Paso 3 · Recepción, liberación y despacho de bodega ---------- */
  {
    value: "recepcion-bodega",
    label: "Recepción en bodega",
    detalle: "Recolección, recepción y empaque",
    descripcion:
      "Orden de trabajo, recolección, recepción, repeso y medidas, fotografías, documentos y empaque.",
    icono: Warehouse,
    actividades: [
      "OPS 5.1",
      "Bodega 5.2",
      "OPS 5.3",
      "Bodega 5.4",
      "Bodega 5.5",
      "Bodega 5.6",
      "Bodega 5.7",
      "Bodega 5.8",
      "Sistema 5.9",
      "Bodega 5.10",
      "Bodega 5.11",
      "OPS 5.12",
      "Bodega 5.13",
      "Bodega 5.14",
      "Bodega 5.15",
      "Bodega 5.16",
      "Bodega 5.17",
      "Bodega 5.18",
    ],
    grupo: "flujo",
  },
  {
    value: "despacho-bodega",
    label: "Liberación y despacho",
    detalle: "Salida, etiquetas y manifiesto",
    descripcion:
      "Salida en sistema (HAWB + DUCA), unidad, manifiesto, etiquetas, inventario, entrega y pase de salida.",
    icono: PackageCheck,
    actividades: [
      "OPS 6.1",
      "Bodega 6.2",
      "Bodega 6.3",
      "Bodega 6.4",
      "Bodega 6.5",
      "Bodega 6.6",
      "Bodega 6.7",
    ],
    grupo: "flujo",
  },
  /* ---------- Paso 4 · Recepción en COMBEX y documentación final ---------- */
  {
    value: "combex",
    label: "Recepción en COMBEX",
    detalle: "Repeso, boleta y selectivo",
    descripcion:
      "Entrega en terminal, repeso, boleta, fotografías, aviso al cliente, documentos y selectivo.",
    icono: Scale,
    actividades: [
      "CBX 7.1",
      "CBX 7.2",
      "CBX 7.3",
      "CBX 7.4",
      "CBX 7.5",
      "CBX 7.6",
      "CBX 7.7",
      "CBX 7.8",
    ],
    grupo: "flujo",
  },
  {
    value: "tarifas",
    label: "Tarifas y cargos",
    detalle: "Confirmación de cotización",
    descripcion: "Tarifas y gastos reales contra la cotización, antes de la guía final.",
    icono: Receipt,
    actividades: ["OPS 8.1"],
    grupo: "flujo",
  },
  {
    value: "guia-final",
    label: "Guía final y documentación",
    detalle: "Guía final, impresión y ND / NC",
    descripcion:
      "Datos finales con el peso oficial, emisión y aviso de la guía, seguro y documentación final en COMBEX.",
    icono: Send,
    actividades: [
      "OPS 9.1",
      "OPS 9.2",
      "OPS 9.3",
      "OPS 9.4",
      "OPS 9.5",
      "CBX 9.6",
      "CBX 9.7",
      "CBX 9.8",
      "CBX 9.9",
      "CBX 9.10",
    ],
    grupo: "flujo",
  },
  /* ---------- Paso 5 · Despacho, salida aérea y complementaria ---------- */
  {
    value: "salida",
    label: "Despacho y salida",
    detalle: "Salida, avisos y cambios de vuelo",
    descripcion:
      "Fecha de salida, aviso de salida al cliente y destino, cambio de vuelo y excepciones.",
    icono: PlaneTakeoff,
    actividades: [
      "CBX 10.1",
      "CBX 10.2",
      "CBX 10.3",
      "OPS 10.4",
      "CBX 10.5",
      "CBX 10.6",
      "CBX 10.7",
    ],
    grupo: "flujo",
  },
  {
    value: "complementaria",
    label: "Complementaria",
    detalle: "Saldo, solicitud y seguimiento",
    descripcion:
      // Antes: "Saldo de caja chica, ..." (#409).
      "Saldo del Pago de DEPREX, solicitud, OC a la agencia, seguimiento y cierre de la complementaria.",
    icono: FileText,
    actividades: ["CBX 11.1", "CBX 11.2", "OPS 11.3", "CBX 11.4", "CBX 11.5"],
    grupo: "flujo",
  },
  /* ---------- Paso 6 · Arribo y cierre ---------- */
  {
    value: "cierre",
    label: "Arribo y cierre",
    detalle: "Llegada, CASS y facturación",
    descripcion:
      "Llegada y aviso al cliente, OC de pago a la línea aérea (NO CASS), Reporte CASS, facturación, estatus y OC.",
    icono: PlaneLanding,
    actividades: [
      "CBX 12.1",
      "CBX 12.2",
      "OPS 12.3",
      "OPS 12.4",
      "OPS 12.5",
      "OPS 12.6",
      "OPS 12.7",
    ],
    grupo: "flujo",
  },
  /* ---------- Separadas ---------- */
  {
    value: "archivos",
    label: "Archivos",
    detalle: "Consulta y descarga",
    descripcion:
      "Archivos del embarque para consulta y descarga. Se suben en la actividad que los pide o en el tracking.",
    icono: FolderOpen,
    actividades: [],
    grupo: "extra",
    paraTodos: true,
  },
  {
    value: "bitacora",
    label: "Bitácora",
    detalle: "Historial del embarque",
    descripcion: "Historial de lo que se hizo en el embarque: quién, qué y cuándo.",
    icono: History,
    actividades: [],
    grupo: "extra",
    paraTodos: true,
  },
  {
    value: "cancelacion",
    label: "Cancelación",
    detalle: "Opcional",
    descripcion: "Anulación de OC o reserva. Opcional: detiene el flujo del embarque.",
    icono: Ban,
    actividades: ["OPS 13.1"],
    grupo: "extra",
    destructiva: true,
    aviso:
      "Al cancelar o anular, el embarque deja de avanzar en el tracking y queda solo para consulta.",
  },
];

export const AEREO_EXPO: DefinicionOperacion = {
  clave: "aereo-expo",
  nombre: "Exportación Aérea",
  pasos: PASOS,
  actividades: ACTIVIDADES_TRACKING,
  tabs: TABS,
  responsables: {
    OPS: { perfil: "operaciones", gestion: GESTION_OPERACIONES },
    Bodega: { perfil: "bodegas", gestion: GESTION_BODEGAS },
    CBX: { perfil: "combex", gestion: GESTION_COMBEX },
    // El jefe y los avisos automáticos se ven en la pantalla de Operaciones.
    Jefe: { perfil: "operaciones", gestion: GESTION_JEFE },
    Sistema: { perfil: "operaciones", gestion: GESTION_SISTEMA },
  },
  formularios: {
    // Guías según el servicio; solicitud de reserva según la aerolínea.
    "OPS 1.1": AsignacionGuias,
    "OPS 1.2": AsignacionGuias,
    // Draft de la guía con el generador de la guía aérea del módulo actual.
    "OPS 1.3": DraftGuia,
    // Reserva (#456): solicitud y validación con datos reales; correos (2.2, 2.4) con el panel común.
    "OPS 2.1": SolicitudReserva,
    "OPS 2.2": CorreoReserva,
    "OPS 2.3": ValidacionReserva,
    "OPS 2.4": CorreoReserva,
    // Preaviso al destino: agente, formato, registro en el histórico y correo (panel común).
    "OPS 3.1": PreavisoDestino,
    // Gestión aduanera: histórico de la coordinación y documentos (DEPREX, factura, packing list, DUCA).
    "OPS 4.1": GestionAduanera,
    "OPS 4.2": GestionAduanera,
    "OPS 4.3": GestionAduanera,
    "OPS 4.4": GestionAduanera,
    "CBX 4.5": GestionAduanera,
    // Recepción en bodega: histórico de la coordinación; OPS 5.1 guarda la fecha de recolección.
    "OPS 5.1": RecepcionBodega,
    "Bodega 5.2": RecepcionBodega,
    "OPS 5.3": RecepcionBodega,
    "Bodega 5.4": RecepcionBodega,
    "Bodega 5.5": RecepcionBodega,
    "Bodega 5.6": RecepcionBodega,
    "Sistema 5.9": RecepcionBodega,
    "Bodega 5.10": RecepcionBodega,
    "Bodega 5.11": RecepcionBodega,
    "OPS 5.12": RecepcionBodega,
    "Bodega 5.13": RecepcionBodega,
    "Bodega 5.14": RecepcionBodega,
    "Bodega 5.16": RecepcionBodega,
    "Bodega 5.17": RecepcionBodega,
    "Bodega 5.18": RecepcionBodega,
    // Liberación y despacho: histórico de la coordinación; OPS 6.1 exige la DUCA y su PDF.
    "OPS 6.1": DespachoBodega,
    "Bodega 6.2": DespachoBodega,
    "Bodega 6.3": DespachoBodega,
    "Bodega 6.4": DespachoBodega,
    "Bodega 6.5": DespachoBodega,
    "Bodega 6.6": DespachoBodega,
    "Bodega 6.7": DespachoBodega,
    // Recepción en COMBEX: histórico de la coordinación; 7.8 arma el correo al cliente.
    "CBX 7.1": RecepcionCombex,
    "CBX 7.2": RecepcionCombex,
    "CBX 7.3": RecepcionCombex,
    "CBX 7.5": RecepcionCombex,
    "CBX 7.6": RecepcionCombex,
    "CBX 7.7": RecepcionCombex,
    "CBX 7.8": RecepcionCombex,
    // Tarifas y cargos: gastos reales contra la cotización; histórico de la coordinación.
    "OPS 8.1": TarifasCargos,
    // Guía final y documentación: histórico de la coordinación; PDF de la guía
    // final; seguro (#412, datos para copiar y redirección) y hoja de seguridad
    // como documentos de la coordinación.
    "OPS 9.1": GuiaFinal,
    "OPS 9.2": GuiaFinal,
    "OPS 9.3": GuiaFinal,
    "OPS 9.4": GuiaFinal,
    "OPS 9.5": GuiaFinal,
    "CBX 9.6": GuiaFinal,
    "CBX 9.7": GuiaFinal,
    "CBX 9.8": GuiaFinal,
    "CBX 9.9": GuiaFinal,
    "CBX 9.10": GuiaFinal,
    // Despacho y salida: histórico de la coordinación; el cambio de vuelo, en los tramos.
    "CBX 10.1": DespachoSalida,
    "CBX 10.2": DespachoSalida,
    "CBX 10.3": DespachoSalida,
    "OPS 10.4": DespachoSalida,
    "CBX 10.5": DespachoSalida,
    "CBX 10.6": DespachoSalida,
    "CBX 10.7": DespachoSalida,
    // Complementaria: histórico de la coordinación; la DUCA, como documento.
    "CBX 11.1": Complementaria,
    "CBX 11.2": Complementaria,
    "OPS 11.3": Complementaria,
    "CBX 11.4": Complementaria,
    "CBX 11.5": Complementaria,
    // Arribo y cierre: histórico de la coordinación.
    "CBX 12.1": ArriboCierre,
    "CBX 12.2": ArriboCierre,
    "OPS 12.3": ArriboCierre,
    "OPS 12.4": ArriboCierre,
    "OPS 12.5": ArriboCierre,
    "OPS 12.6": ArriboCierre,
    "OPS 12.7": ArriboCierre,
  },
  // Con el back: HAWB (crear coordinación), MAWB (seleccionar destino de v1) y
  // draft de la guía (PDF de la guía aérea de v1 con datos reales), solicitud y
  // validación de la reserva (histórico de la coordinación y tramo 1) y preaviso
  // al destino, gestión aduanera, recepción en bodega, liberación y despacho y
  // recepción en COMBEX, tarifas y cargos, guía final y documentación, despacho
  // y salida, complementaria y arribo y cierre (histórico de la coordinación; los PDF de aduana, el
  // seguro, la hoja de seguridad y la DUCA complementaria, como documentos de la
  // coordinación; el cambio de vuelo, en los tramos).
  conectadas: [
    "OPS 1.1",
    "OPS 1.2",
    "OPS 1.3",
    "OPS 2.1",
    "OPS 2.2",
    "OPS 2.3",
    "OPS 2.4",
    "OPS 3.1",
    "OPS 4.1",
    "OPS 4.2",
    "OPS 4.3",
    "OPS 4.4",
    "CBX 4.5",
    "OPS 5.1",
    "Bodega 5.2",
    "OPS 5.3",
    "Bodega 5.4",
    "Bodega 5.5",
    "Bodega 5.6",
    "Bodega 5.8",
    "Sistema 5.9",
    "Bodega 5.10",
    "Bodega 5.11",
    "OPS 5.12",
    "Bodega 5.13",
    "Bodega 5.14",
    "Bodega 5.16",
    "Bodega 5.17",
    "Bodega 5.18",
    "OPS 6.1",
    "Bodega 6.2",
    "Bodega 6.3",
    "Bodega 6.4",
    "Bodega 6.5",
    "Bodega 6.6",
    "Bodega 6.7",
    "CBX 7.1",
    "CBX 7.2",
    "CBX 7.3",
    "CBX 7.5",
    "CBX 7.6",
    "CBX 7.7",
    "CBX 7.8",
    "OPS 8.1",
    "OPS 9.1",
    "OPS 9.2",
    "OPS 9.3",
    "OPS 9.4",
    "OPS 9.5",
    "CBX 9.6",
    "CBX 9.7",
    "CBX 9.8",
    "CBX 9.9",
    "CBX 9.10",
    "CBX 10.1",
    "CBX 10.2",
    "CBX 10.3",
    "OPS 10.4",
    "CBX 10.5",
    "CBX 10.6",
    "CBX 10.7",
    "CBX 11.1",
    "CBX 11.2",
    "OPS 11.3",
    "CBX 11.4",
    "CBX 11.5",
    "CBX 12.1",
    "CBX 12.2",
    "OPS 12.3",
    "OPS 12.4",
    "OPS 12.5",
    "OPS 12.6",
    "OPS 12.7",
  ],
  informacion: {
    rutas: CAMPOS_RUTA,
    fechas: CAMPOS_FECHAS,
    producto: CAMPOS_PRODUCTO,
    iconoRutas: Plane,
    guias: { house: "HAWB", master: "MAWB" },
    confirmaReserva: "OPS 2.3",
  },
};
