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

const PESO_MEDIDAS: readonly CampoGestion[] = [
  { label: "Peso (kg)", tipo: "numero", requerido: true },
  { label: "Largo", tipo: "numero" },
  { label: "Alto", tipo: "numero" },
  { label: "Ancho", tipo: "numero" },
];

export const GESTION_BODEGAS: DefinicionesGestion = {
  /* ---------- Paso 1 · Coordinación y reserva · Recepción en bodega ---------- */
  "Bodega 3.2": {
    interaccion: "formulario",
    accion: "Programar recolección",
    campos: [
      {
        key: "shipper.direccion_recoleccion",
        label: "Dirección de Recolección",
        tipo: "area",
        requerido: true,
      },
      { key: "shipper.entidad_contacto_nombre", label: "Nombre Contacto" },
      {
        key: "fechas.fecha_recoleccion",
        label: "Fecha de Recolección",
        tipo: "fecha-hora",
        requerido: true,
      },
      { label: "Proveedor de transporte", tipo: "catalogo" },
      { label: "Unidad / placa" },
      { label: "Piloto" },
      { label: "Licencia" },
    ],
  },
  "Bodega 3.4": {
    interaccion: "formulario",
    accion: "Registrar cambio",
    requiere: ["Bodega 3.2"],
    campos: [
      { label: "Nuevo piloto", requerido: true },
      { label: "Licencia" },
      { label: "Nueva unidad / placa", requerido: true },
      { label: "Motivo del cambio", tipo: "area" },
    ],
  },
  "Bodega 3.5": {
    interaccion: "confirmacion",
    accion: "Recibir y validar",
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
  "Bodega 3.6": {
    interaccion: "dato-especial",
    accion: "Registrar repeso y medidas",
    compara: "Peso y medidas declarados",
    campos: PESO_MEDIDAS,
  },
  "Bodega 3.7": { interaccion: "evidencia" },
  "Bodega 3.8": {
    interaccion: "documento",
    accion: "Subir documentos",
    requiere: ["Bodega 3.6"],
    campos: [
      { label: "NRM", tipo: "archivo", requerido: true },
      { label: "Boletas de peso", tipo: "archivo", requerido: true },
    ],
  },
  "Bodega 3.10": {
    interaccion: "confirmacion",
    accion: "Cerrar recepción",
    requiere: ["Bodega 3.6", "Bodega 3.7", "Bodega 3.8"],
  },
  "Bodega 3.11": { interaccion: "orden-compra", accion: "Generar OC interna" },
  "Bodega 3.13": {
    interaccion: "confirmacion",
    accion: "Confirmar empaque",
    requiere: ["OPS 3.12"],
    campos: [
      {
        label: "Resultado de la revisión",
        tipo: "seleccion",
        requerido: true,
        opciones: ["Conforme", "Con observaciones", "No conforme"],
      },
    ],
  },
  "Bodega 3.14": {
    interaccion: "dato-especial",
    accion: "Actualizar e informar a OPS",
    compara: "Peso y medidas antes del empaque",
    requiere: ["Bodega 3.13"],
    campos: PESO_MEDIDAS,
  },
  "Bodega 3.15": {
    interaccion: "formulario",
    accion: "Solicitar material",
    pendiente: "En pausa: espera SAP. Se deja el espacio.",
  },
  "Bodega 3.16": {
    interaccion: "orden-compra",
    accion: "Generar OC de empaque",
    requiere: ["OPS 3.12"],
  },
  "Bodega 3.17": {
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
  "Bodega 3.18": {
    interaccion: "incidencia",
    accion: "Escalar caso",
    campos: [
      { label: "Fotografías del daño", tipo: "archivo", requerido: true, acepta: "image/*" },
    ],
  },

  /* ---------- Paso 3 · Liberación y despacho de bodega ---------- */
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
    accion: "Imprimir manifiesto",
    pendiente: "Manifiesto con los datos del piloto y un QR con todas las guías relacionadas.",
  },
  "Bodega 6.4": {
    interaccion: "documento",
    accion: "Imprimir etiquetas",
    campos: [{ label: "Cantidad de etiquetas", tipo: "numero" }],
  },
  "Bodega 6.5": {
    interaccion: "confirmacion",
    accion: "Descargar inventario",
    compara: "Piezas en inventario",
    requiere: ["Bodega 6.6"],
    campos: [{ label: "Piezas despachadas", tipo: "numero", requerido: true }],
  },
  "Bodega 6.6": {
    interaccion: "confirmacion",
    accion: "Confirmar despacho",
    requiere: ["Bodega 6.7"],
    campos: [
      { label: "Transportista" },
      { label: "Firma o evidencia de recepción", tipo: "archivo", requerido: true },
    ],
  },
  "Bodega 6.7": {
    interaccion: "documento",
    accion: "Generar pase de salida",
    requiere: ["OPS 6.1"],
    campos: [{ label: "No. de pase" }],
  },
};
