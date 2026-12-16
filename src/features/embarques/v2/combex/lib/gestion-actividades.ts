/* ==========================================================================
 * FORMULARIOS DE COMBEX (CBX) (SOLO MAQUETA)
 *
 * Cómo se trabaja en pantalla cada actividad de CBX de `ACTIVIDADES_TRACKING`
 * (hoja "Flujo" de "flujo-aereo-expo-nuevo.xlsx"): tipo de interacción, campos propios,
 * texto del botón, referencia contra la que se compara y de qué actividades
 * depende. Los campos `base` del tipo se agregan después de los propios
 * (ver `shared/lib/gestion-actividades.ts`).
 *
 * Todas las actividades de CBX del Excel deben tener entrada aquí (sin
 * entrada se muestra como formulario genérico).
 * ========================================================================== */

import type { DefinicionesGestion } from "../../shared/lib/gestion-actividades";
import { TIPO_DOCUMENTO } from "../../shared/lib/tipos-documento";

export const GESTION_COMBEX: DefinicionesGestion = {
  /* ---------- Paso 2 · Documentación y gestión aduanera ---------- */
  "CBX 4.5": {
    interaccion: "incidencia",
    accion: "Solicitar saldo",
    campos: [{ label: "Monto", tipo: "numero", requerido: true }],
  },

  /* ---------- Paso 4 · Recepción en COMBEX y documentación final · Recepción en COMBEX ---------- */
  "CBX 7.1": {
    interaccion: "confirmacion",
    accion: "Confirmar entrega en terminal",
    campos: [{ label: "Código de barras de las etiquetas", requerido: true }],
  },
  "CBX 7.2": {
    interaccion: "dato-especial",
    accion: "Registrar repeso",
    compara: "Peso de bodega",
    requiere: ["CBX 7.1"],
    campos: [
      { label: "Peso oficial (kg)", tipo: "numero", requerido: true },
      { label: "Volumen (m³)", tipo: "numero" },
    ],
  },
  "CBX 7.3": {
    interaccion: "formulario",
    accion: "Registrar pago de boleta",
    requiere: ["CBX 7.2"],
    campos: [
      { label: "No. de boleta de peso", requerido: true },
      { label: "Monto", tipo: "numero" },
      {
        label: "Comprobante",
        tipo: "archivo",
        requerido: true,
        tipoDocumento: TIPO_DOCUMENTO.pagoCombex,
      },
    ],
  },
  "CBX 7.4": { interaccion: "evidencia", requiere: ["CBX 7.1"] },
  "CBX 7.5": {
    interaccion: "documento",
    accion: "Imprimir manifiesto y etiquetas",
    requiere: ["CBX 7.1"],
  },
  "CBX 7.6": {
    interaccion: "documento",
    accion: "Subir documentos",
    campos: [
      { label: "NRM", tipo: "archivo", requerido: true },
      { label: "Largo", tipo: "numero", requerido: true },
      { label: "Alto", tipo: "numero", requerido: true },
      { label: "Ancho", tipo: "numero", requerido: true },
      { label: "DUCA", tipo: "archivo", requerido: true, comoDocumento: true },
      { label: "Documentos de cierre", tipo: "archivo" },
    ],
  },
  "CBX 7.7": {
    interaccion: "formulario",
    accion: "Registrar selectivo",
    requiere: ["CBX 7.2"],
    campos: [
      { label: "Selectivo", tipo: "seleccion", requerido: true, opciones: ["Verde", "Rojo"] },
      {
        label: "Boleta de pago del selectivo",
        tipo: "archivo",
        requerido: true,
        tipoDocumento: TIPO_DOCUMENTO.pagoCombex,
      },
      { label: "Boletas de repeso", tipo: "archivo", requerido: true },
    ],
  },
  "CBX 7.8": {
    interaccion: "notificacion",
    accion: "Informar al cliente",
    requiere: ["CBX 7.2", "CBX 7.3", "CBX 7.4", "CBX 7.7"],
  },

  /* ---------- Paso 4 · Recepción en COMBEX y documentación final · Guía final y documentación ---------- */
  "CBX 9.6": {
    interaccion: "documento",
    accion: "Adjuntar hojas de seguridad",
    campos: [
      { label: "Hojas de seguridad", tipo: "archivo", requerido: true, comoDocumento: true },
      { label: "Vigencia", tipo: "fecha" },
    ],
  },
  "CBX 9.7": {
    interaccion: "documento",
    accion: "Imprimir guías",
    requiere: ["OPS 9.2"],
    campos: [{ label: "Copias", tipo: "numero" }],
  },
  "CBX 9.8": { interaccion: "documento", accion: "Imprimir manifiestos", requiere: ["OPS 9.2"] },
  "CBX 9.9": {
    interaccion: "documento",
    accion: "Imprimir ND de destino",
    requiere: ["OPS 8.1"],
    campos: [{ label: "Destinatario" }, { label: "Monto", tipo: "numero" }],
  },
  "CBX 9.10": {
    interaccion: "documento",
    accion: "Imprimir NC de profit",
    requiere: ["OPS 8.1"],
    campos: [{ label: "Monto", tipo: "numero" }],
  },

  /* ---------- Paso 5 · Despacho, salida aérea y complementaria · Despacho y salida ---------- */
  "CBX 10.1": {
    interaccion: "confirmacion",
    accion: "Confirmar salida",
    compara: "Reserva confirmada",
    campos: [
      { label: "Vuelo real", requerido: true },
      {
        key: "fechas.fecha_salida_real",
        label: "Fecha y hora de salida real",
        tipo: "fecha-hora",
        requerido: true,
      },
    ],
  },
  "CBX 10.2": {
    interaccion: "notificacion",
    accion: "Enviar aviso de salida",
    requiere: ["CBX 10.1"],
  },
  "CBX 10.3": {
    interaccion: "formulario",
    accion: "Registrar cambio de vuelo",
    requiere: ["OPS 2.3"],
    campos: [
      { key: "rutas.flightNumber", label: "Nro. Vuelo", requerido: true },
      { key: "fechas.fecha_salida", label: "ETD", tipo: "fecha", requerido: true },
      { key: "fechas.fecha_llegada", label: "ETA", tipo: "fecha", requerido: true },
    ],
  },
  "CBX 10.5": {
    interaccion: "incidencia",
    accion: "Informar no salida",
    campos: [{ key: "fechas.fecha_nueva_salida", label: "Nueva fecha", tipo: "fecha" }],
  },
  "CBX 10.6": {
    interaccion: "incidencia",
    accion: "Informar incidencia",
    campos: [
      {
        label: "Tipo",
        tipo: "seleccion",
        requerido: true,
        opciones: ["Cambio", "Cancelación", "Descarga"],
      },
    ],
  },
  "CBX 10.7": {
    interaccion: "seguimiento",
    requiere: ["OPS 9.5"],
    campos: [{ label: "Confirmación de recepción en destino", tipo: "fecha" }],
  },

  /* ---------- Paso 5 · Despacho, salida aérea y complementaria · Complementaria ---------- */
  "CBX 11.1": {
    interaccion: "formulario",
    accion: "Solicitar saldo",
    campos: [{ label: "Monto", tipo: "numero", requerido: true }],
  },
  "CBX 11.2": {
    interaccion: "notificacion",
    accion: "Solicitar complementaria",
    requiere: ["CBX 10.1"],
    campos: [
      { label: "No. de documento", requerido: true },
      { label: "DUCA complementaria escaneada", tipo: "archivo", comoDocumento: true },
    ],
  },
  "CBX 11.4": { interaccion: "seguimiento", requiere: ["CBX 11.2"] },
  "CBX 11.5": {
    interaccion: "notificacion",
    accion: "Notificar conclusión",
    requiere: ["CBX 11.4"],
    campos: [
      { label: "DUCA complementaria", tipo: "archivo", requerido: true, comoDocumento: true },
    ],
  },

  /* ---------- Paso 6 · Arribo y cierre ---------- */
  "CBX 12.1": {
    interaccion: "confirmacion",
    accion: "Confirmar arribo",
    campos: [
      {
        key: "fechas.fecha_llegada_real",
        label: "Fecha y hora de llegada",
        tipo: "fecha-hora",
        requerido: true,
      },
    ],
  },
  "CBX 12.2": {
    interaccion: "notificacion",
    accion: "Enviar aviso de llegada",
    requiere: ["CBX 12.1"],
  },
};
