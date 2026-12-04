/* ==========================================================================
 * SEGURO CON PROVEEDOR EXTERNO · OPS 9.4 (SOLO MAQUETA) (#412)
 *
 * El seguro ya no se genera desde el sistema: se emite en la plataforma de
 * una empresa externa. En la actividad se muestran los datos del embarque
 * para copiarlos y pegarlos allá, un botón «Redirección» a esa plataforma y
 * se sube el documento que entrega el proveedor (`lib/gestion-actividades.ts`).
 * ========================================================================== */

import type { CampoGestion } from "../../shared/lib/interacciones";

/** Dato para copiar en la plataforma del proveedor (por ahora, datos generales). */
export type DatoSeguro = Pick<CampoGestion, "label" | "key">;

export const DATOS_SEGURO: readonly DatoSeguro[] = [
  { label: "Cliente" },
  { key: "shipper.entidad_id", label: "Shipper" },
  { key: "consignatario.entidad_id", label: "Consignatario" },
  { label: "No. HAWB" },
  { label: "No. MAWB" },
  { label: "Aeropuerto Origen" },
  { key: "rutas.puertoIdDestino", label: "Aeropuerto Destino" },
  { key: "fechas.fecha_salida", label: "Fecha de vuelo" },
  { key: "cargas.descripcion", label: "Descripción de la mercancía" },
  { key: "cargas.cantidad", label: "Cantidad (bultos)" },
  { key: "cargas.pesoTotal", label: "Peso total (kg)" },
  { label: "Valor asegurable" },
  { label: "Moneda" },
];

/** Link de la plataforma del proveedor de seguros. Pendiente: vacío = botón deshabilitado. */
export const LINK_PROVEEDOR_SEGURO = "";
