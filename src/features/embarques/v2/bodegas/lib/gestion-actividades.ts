/* ==========================================================================
 * FORMULARIOS DE BODEGAS (SOLO MAQUETA)
 *
 * Cómo se trabaja en pantalla cada actividad de Bodega de `ACTIVIDADES_TRACKING`
 * (hoja "Flujo" de "flujo-aereo-expo-nuevo.xlsx"): tipo de interacción, campos propios,
 * texto del botón, referencia contra la que se compara y de qué actividades
 * depende. Los campos `base` del tipo se agregan después de los propios
 * (ver `shared/lib/gestion-actividades.ts`).
 *
 * Todas las actividades de Bodega del Excel deben tener entrada aquí (sin
 * entrada se muestra como formulario genérico).
 * ========================================================================== */

import type { DefinicionesGestion } from "../../shared/lib/gestion-actividades";
import type { CampoGestion } from "../../shared/lib/interacciones";
import { TIPO_DOCUMENTO } from "../../shared/lib/tipos-documento";

const PESO_MEDIDAS: readonly CampoGestion[] = [
  { label: "Peso (kg)", tipo: "numero", requerido: true },
  { label: "Largo", tipo: "numero" },
  { label: "Alto", tipo: "numero" },
  { label: "Ancho", tipo: "numero" },
];

export const GESTION_BODEGAS: DefinicionesGestion = {
  /* ---------- Paso 3 · Recepción en bodega ---------- */
  "Bodega 5.2": {
    interaccion: "formulario",
    accion: "Programar recolección",
    requiere: ["OPS 5.1"],
    campos: [
      { label: "Proveedor de transporte", tipo: "catalogo" },
      { label: "Unidad / placa" },
      { label: "Piloto" },
      { label: "Licencia" },
    ],
  },
  "Bodega 5.4": {
    interaccion: "formulario",
    accion: "Registrar cambio",
    requiere: ["Bodega 5.2"],
    campos: [
      { label: "Nuevo piloto", requerido: true },
      { label: "Licencia" },
      { label: "Nueva unidad / placa", requerido: true },
      { label: "Motivo del cambio", tipo: "area" },
    ],
  },
  "Bodega 5.5": {
    interaccion: "confirmacion",
    accion: "Recibir y validar",
    requiere: ["OPS 5.1"],
    campos: [
      { label: "Piezas recibidas", tipo: "numero", requerido: true },
      {
        label: "Estado físico",
        tipo: "seleccion",
        requerido: true,
        opciones: ["Buen estado", "Con daños"],
      },
    ],
  },
  "Bodega 5.6": {
    interaccion: "dato-especial",
    accion: "Registrar repeso y medidas",
    compara: "Peso y medidas declarados",
    requiere: ["Bodega 5.5"],
    campos: PESO_MEDIDAS,
  },
  "Bodega 5.7": { interaccion: "evidencia", requiere: ["Bodega 5.5"] },
  "Bodega 5.8": {
    interaccion: "documento",
    accion: "Subir documentos",
    requiere: ["Bodega 5.6"],
    campos: [
      { label: "NRM", tipo: "archivo", requerido: true },
      { label: "Boletas de peso", tipo: "archivo", requerido: true },
    ],
  },
  "Bodega 5.10": {
    interaccion: "confirmacion",
    accion: "Cerrar recepción",
    requiere: ["Bodega 5.6", "Bodega 5.7", "Bodega 5.8"],
  },
  "Bodega 5.11": {
    interaccion: "orden-compra",
    accion: "Generar OC interna",
    requiere: ["Bodega 5.2"],
  },
  "Bodega 5.13": {
    interaccion: "confirmacion",
    accion: "Confirmar empaque",
    requiere: ["OPS 5.12"],
    campos: [
      {
        label: "Resultado de la revisión",
        tipo: "seleccion",
        requerido: true,
        opciones: ["Conforme", "Con observaciones", "No conforme"],
      },
    ],
  },
  "Bodega 5.14": {
    interaccion: "dato-especial",
    accion: "Actualizar e informar a OPS",
    compara: "Peso y medidas antes del empaque",
    requiere: ["Bodega 5.13"],
    campos: PESO_MEDIDAS,
  },
  "Bodega 5.15": {
    interaccion: "formulario",
    accion: "Solicitar material",
    requiere: ["OPS 5.12"],
    campos: [
      { label: "Material", requerido: true },
      { label: "Cantidad", tipo: "numero", requerido: true },
      { label: "Unidad de medida" },
    ],
  },
  "Bodega 5.16": {
    interaccion: "orden-compra",
    accion: "Generar OC de empaque",
    requiere: ["OPS 5.12"],
  },
  "Bodega 5.17": {
    interaccion: "incidencia",
    accion: "Detener despacho e informar a OPS",
    campos: [
      {
        label: "Diferencia en",
        tipo: "seleccion",
        requerido: true,
        opciones: ["Piezas", "Peso", "Medidas"],
      },
    ],
  },
  "Bodega 5.18": {
    interaccion: "incidencia",
    accion: "Escalar caso",
    campos: [
      {
        label: "Fotografías del daño",
        tipo: "archivo",
        requerido: true,
        acepta: "image/*",
        tipoDocumento: TIPO_DOCUMENTO.fotografias,
      },
    ],
  },

  /* ---------- Paso 3 · Liberación y despacho ---------- */
  "Bodega 6.2": {
    interaccion: "formulario",
    accion: "Asignar unidad",
    campos: [
      { label: "Proveedor", tipo: "catalogo", requerido: true },
      { label: "Placa", requerido: true },
      { label: "Piloto", requerido: true },
      { label: "Fecha y hora", tipo: "fecha-hora" },
    ],
  },
  "Bodega 6.3": {
    interaccion: "documento",
    accion: "Imprimir etiquetas",
    campos: [{ label: "Cantidad de etiquetas", tipo: "numero" }],
  },
  "Bodega 6.4": {
    interaccion: "documento",
    accion: "Imprimir manifiesto",
    requiere: ["Bodega 6.2"],
    pendiente: "Manifiesto con los datos del piloto y un QR con todas las guías relacionadas.",
  },
  "Bodega 6.5": {
    interaccion: "documento",
    accion: "Generar pase de salida",
    requiere: ["OPS 6.1"],
    campos: [{ label: "No. de pase" }],
  },
  "Bodega 6.6": {
    interaccion: "confirmacion",
    accion: "Confirmar despacho",
    requiere: ["Bodega 6.5"],
    campos: [
      { label: "Transportista" },
      {
        label: "Firma o evidencia de recepción",
        tipo: "archivo",
        requerido: true,
        tipoDocumento: TIPO_DOCUMENTO.pruebaEntrega,
      },
    ],
  },
  "Bodega 6.7": {
    interaccion: "confirmacion",
    accion: "Descargar inventario",
    compara: "Piezas en inventario",
    requiere: ["Bodega 6.6"],
    campos: [{ label: "Piezas despachadas", tipo: "numero", requerido: true }],
  },
};
