/* ==========================================================================
 * FORMULARIOS DE OPERACIONES (OPS) (SOLO MAQUETA)
 *
 * Cómo se trabaja en pantalla cada actividad de OPS de `ACTIVIDADES_TRACKING`
 * (hoja "Flujo" de "flujo-aereo-expo-nuevo.xlsx"): tipo de interacción, campos propios,
 * texto del botón, referencia contra la que se compara y de qué actividades
 * depende. Los campos `base` del tipo se agregan después de los propios
 * (ver `shared/lib/gestion-actividades.ts`).
 *
 * Todas las actividades de OPS del Excel deben tener entrada aquí (sin
 * entrada se muestra como formulario genérico).
 * ========================================================================== */

import type { DefinicionesGestion } from "../../shared/lib/gestion-actividades";

export const GESTION_OPERACIONES: DefinicionesGestion = {
  /* ---------- Paso 1 · Coordinación y reserva · Asignación de guías ---------- */
  "OPS 1.1": {
    interaccion: "formulario",
    accion: "Asignar HAWB",
    // Sin Observaciones: «Asignar HAWB» no las guarda (correlativo del sistema).
    sinBase: true,
    campos: [
      { label: "No. HAWB", requerido: true },
      { label: "Fecha de asignación", tipo: "fecha" },
    ],
  },
  "OPS 1.2": {
    interaccion: "formulario",
    accion: "Registrar MAWB",
    // Sin Observaciones: la asignación de la master no las guarda.
    sinBase: true,
    campos: [
      { label: "No. MAWB", requerido: true },
      { key: "rutas.codEntidadProv", label: "Aerolínea", tipo: "catalogo", requerido: true },
      { label: "Booking" },
    ],
  },
  "OPS 1.3": {
    interaccion: "documento",
    accion: "Generar draft",
    campos: [
      { key: "shipper.entidad_id", label: "Shipper", tipo: "catalogo" },
      { key: "consignatario.entidad_id", label: "Consignatario", tipo: "catalogo" },
      { key: "cargas.cantidad", label: "Cantidad (bultos)", tipo: "numero" },
      { key: "cargas.pesoTotal", label: "Peso total (kg)", tipo: "numero" },
      { key: "rutas.puertoIdDestino", label: "Aeropuerto Destino", tipo: "catalogo" },
    ],
    pendiente: "Vista previa del draft. Se genera después de la instrucción de embarque.",
  },

  /* ---------- Paso 1 · Coordinación y reserva · Reservas ---------- */
  "OPS 2.1": {
    interaccion: "formulario",
    accion: "Preparar solicitud",
    campos: [
      { key: "rutas.codEntidadProv", label: "Aerolínea", tipo: "catalogo", requerido: true },
      {
        key: "rutas.puertoIdDestino",
        label: "Aeropuerto Destino",
        tipo: "catalogo",
        requerido: true,
      },
      { label: "Fecha de vuelo", tipo: "fecha", requerido: true },
      { key: "cargas.cantidad", label: "Cantidad (bultos)", tipo: "numero", requerido: true },
      { key: "cargas.pesoTotal", label: "Peso total (kg)", tipo: "numero", requerido: true },
      { key: "cargas.largo", label: "Largo", tipo: "numero" },
      { key: "cargas.alto", label: "Alto", tipo: "numero" },
      { key: "cargas.ancho", label: "Ancho", tipo: "numero" },
    ],
  },
  "OPS 2.2": {
    interaccion: "notificacion",
    accion: "Enviar solicitud",
    requiere: ["OPS 2.1"],
    campos: [
      { label: "Tarifa", tipo: "numero" },
      { label: "PP / CC", tipo: "seleccion", requerido: true, opciones: ["PP", "CC"] },
      { label: "EORI" },
      { key: "cargas.partidaArancelaria", label: "Partida arancelaria" },
      { key: "cargas.descripcion", label: "Descripción", tipo: "area" },
    ],
  },
  "OPS 2.3": {
    interaccion: "confirmacion",
    accion: "Validar reserva",
    compara: "Solicitud de reserva",
    requiere: ["OPS 2.2"],
    campos: [
      { key: "rutas.flightNumber", label: "Nro. Vuelo", requerido: true },
      { key: "fechas.fecha_salida", label: "Fecha de vuelo", tipo: "fecha", requerido: true },
      { label: "No. de booking" },
      { label: "Condiciones", tipo: "area" },
    ],
  },
  "OPS 2.4": {
    interaccion: "notificacion",
    accion: "Enviar confirmación al cliente",
    requiere: ["OPS 2.3"],
  },

  /* ---------- Paso 2 · Documentación y gestión aduanera ---------- */
  "OPS 3.1": {
    interaccion: "notificacion",
    accion: "Enviar preaviso",
    requiere: ["OPS 1.3"],
    campos: [
      { label: "Agente en destino", tipo: "catalogo", requerido: true },
      {
        label: "Formato",
        tipo: "seleccion",
        requerido: true,
        opciones: ["Consolidado", "Directo"],
      },
    ],
  },
  "OPS 4.1": {
    interaccion: "formulario",
    accion: "Solicitar depósito",
    campos: [
      {
        label: "Asociado a",
        tipo: "seleccion",
        requerido: true,
        opciones: ["File", "HAWB", "MAWB"],
      },
      { label: "Monto", tipo: "numero", requerido: true },
      { label: "Moneda", tipo: "catalogo" },
      { label: "Saldo disponible", tipo: "numero" },
      { label: "Comprobante", tipo: "archivo" },
    ],
  },
  "OPS 4.2": {
    interaccion: "notificacion",
    accion: "Solicitar servicio de aduana",
    requiere: ["OPS 4.1"],
    campos: [
      { label: "Agencia de aduana", tipo: "catalogo", requerido: true },
      { label: "Factura, packing list y otros documentos", tipo: "archivo" },
    ],
  },
  "OPS 4.3": {
    interaccion: "aviso",
    requiere: ["OPS 4.2"],
  },
  "OPS 4.4": {
    interaccion: "seguimiento",
    compara: "Guía (HAWB / MAWB)",
    requiere: ["OPS 4.3"],
    campos: [{ label: "No. DUCA" }, { label: "DUCA", tipo: "archivo" }],
  },

  /* ---------- Paso 3 · Recepción en bodega ---------- */
  "OPS 5.1": {
    interaccion: "formulario",
    accion: "Enviar orden de trabajo",
    requiere: ["OPS 2.3"],
    campos: [
      {
        label: "Entrega de la carga",
        tipo: "seleccion",
        requerido: true,
        opciones: ["Recolección", "Cliente entrega en bodega", "Cliente entrega en aeropuerto"],
      },
      { key: "shipper.direccion_recoleccion", label: "Dirección de Recolección", tipo: "area" },
      { key: "fechas.fecha_recoleccion", label: "Fecha de Recolección", tipo: "fecha-hora" },
      {
        label: "Condición especial",
        tipo: "casillas",
        opciones: ["Fianza", "Temperatura controlada"],
      },
      { label: "Piloto que entrega (cliente)" },
      { label: "Licencia" },
      { label: "Placa" },
      { label: "Va directo a COMBEX", tipo: "seleccion", opciones: ["Sí", "No"] },
    ],
  },
  "OPS 5.3": {
    interaccion: "aviso",
    accion: "Ver correo",
    requiere: ["Bodega 5.2"],
  },
  "OPS 5.12": {
    interaccion: "formulario",
    accion: "Solicitar empaque",
    campos: [
      {
        label: "Quién empaca",
        tipo: "seleccion",
        requerido: true,
        opciones: ["Bodega", "SGM (Swiss Global Movers)"],
      },
      { label: "Tipo de empaque" },
      {
        label: "Autorización del cliente",
        tipo: "seleccion",
        requerido: true,
        opciones: ["Autorizado", "No autorizado"],
      },
    ],
  },

  /* ---------- Paso 3 · Liberación y despacho ---------- */
  "OPS 6.1": {
    interaccion: "confirmacion",
    accion: "Liberar en sistema",
    requiere: ["OPS 4.4"],
    campos: [
      { label: "No. DUCA autorizada", requerido: true },
      { label: "DUCA escaneada", tipo: "archivo", requerido: true },
    ],
  },

  /* ---------- Paso 4 · Recepción en COMBEX y documentación final ---------- */
  "OPS 8.1": {
    interaccion: "confirmacion",
    accion: "Confirmar tarifas",
    compara: "Cotización",
    requiere: ["CBX 7.2"],
    campos: [
      { label: "Total costo", tipo: "numero" },
      { label: "Total venta", tipo: "numero" },
      { label: "Profit", tipo: "numero" },
    ],
    pendiente: "Tabla de rubros cotizados (costo / venta) y su confirmación.",
  },
  "OPS 9.1": {
    interaccion: "dato-especial",
    accion: "Actualizar datos finales",
    compara: "Draft",
    requiere: ["CBX 7.2", "OPS 8.1"],
    campos: [
      { label: "Peso oficial (kg)", tipo: "numero", requerido: true },
      { label: "Peso cobrable (kg)", tipo: "numero" },
      { key: "cargas.cantidad", label: "Cantidad (bultos)", tipo: "numero" },
      { label: "Misceláneos", tipo: "numero" },
      {
        label: "Cargos de la línea aérea",
        tipo: "seleccion",
        opciones: ["Recálculo automático", "Recálculo manual"],
      },
    ],
  },
  "OPS 9.2": {
    interaccion: "documento",
    accion: "Emitir guía final",
    requiere: ["OPS 9.1"],
    campos: [{ label: "No. de guía final" }],
    pendiente: "PDF de MAWB y HAWB, y el proceso de descartes (lógica por definir).",
  },
  "OPS 9.3": { interaccion: "notificacion", accion: "Notificar al cliente", requiere: ["OPS 9.2"] },
  // Seguro con proveedor externo (#412): datos para copiar y «Redirección» en
  // `components/gestion-seguro.tsx`; aquí se sube el documento del proveedor.
  "OPS 9.4": {
    interaccion: "formulario",
    accion: "Subir documento",
    campos: [
      {
        label: "Documento del seguro",
        tipo: "archivo",
        requerido: true,
        acepta: "application/pdf,image/*",
      },
      { label: "No. de póliza o certificado" },
      { label: "Valor asegurado", tipo: "numero" },
    ],
    pendiente: "Link de la plataforma del proveedor (botón Redirección) y datos definitivos.",
  },
  "OPS 9.5": {
    interaccion: "incidencia",
    accion: "Solicitar CCA",
    campos: [
      { label: "Dato original", requerido: true },
      { label: "Dato corregido", requerido: true },
    ],
  },

  /* ---------- Paso 5 · Despacho, salida aérea y complementaria ---------- */
  "OPS 10.4": {
    interaccion: "incidencia",
    accion: "Coordinar nueva reserva",
    campos: [
      { label: "Nueva fecha de vuelo", tipo: "fecha", requerido: true },
      { label: "Nuevo booking" },
    ],
  },
  "OPS 11.3": {
    interaccion: "orden-compra",
    accion: "Generar OC de aduana",
    requiere: ["CBX 11.2"],
  },

  /* ---------- Paso 6 · Arribo y cierre ---------- */
  "OPS 12.3": {
    interaccion: "orden-compra",
    accion: "Generar OC de pago aéreo",
    compara: "Tarifa negociada",
    requiere: ["OPS 8.1"],
  },
  "OPS 12.4": {
    interaccion: "documento",
    accion: "Generar reporte CASS",
    requiere: ["OPS 8.1"],
  },
  "OPS 12.5": {
    interaccion: "confirmacion",
    accion: "Enviar a facturación",
    campos: [
      { label: "¿Cargos pendientes?", tipo: "seleccion", requerido: true, opciones: ["Sí", "No"] },
    ],
  },
  "OPS 12.6": {
    interaccion: "seguimiento",
    accion: "Actualizar estatus",
    campos: [{ label: "Fecha real del paso", tipo: "fecha" }],
  },
  "OPS 12.7": {
    interaccion: "orden-compra",
    accion: "Gestionar OC",
    pendiente: "Listado de OC del embarque (recolección, empaque, pago aéreo, aduana).",
  },

  /* ---------- Cancelación ---------- */
  "OPS 13.1": {
    interaccion: "incidencia",
    accion: "Solicitar anulación",
    campos: [
      {
        label: "Qué se anula",
        tipo: "seleccion",
        requerido: true,
        opciones: ["OC", "Reserva", "OC y reserva"],
      },
    ],
  },
};

/** Jefe de Operaciones: lo trabaja en la pantalla de Operaciones. */
export const GESTION_JEFE: DefinicionesGestion = {
  "Jefe 1.4": {
    interaccion: "confirmacion",
    accion: "Marcar como exento",
    requiere: ["OPS 1.1"],
    campos: [{ label: "Motivo", tipo: "area", requerido: true }],
  },
};

/** Avisos automáticos del sistema que ve Operaciones. */
export const GESTION_SISTEMA: DefinicionesGestion = {
  "Sistema 5.9": {
    interaccion: "aviso",
    requiere: ["Bodega 5.5"],
  },
};
