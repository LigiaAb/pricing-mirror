/* ==========================================================================
 * DATOS DE EJEMPLO DE LAS ÁREAS DEL OPERADOR (MAQUETA)
 *
 * Gastos: mismo formato que Due Agent y Due Carrier de Cotizaciones en lectura
 * (pricing/cotizacion/calculo/components/due-agent.tsx y due-carrier.tsx).
 * Rutas: claves de `CAMPOS_RUTA` (v2/shared/lib/campos-embarque.ts).
 * ========================================================================== */

/** Un servicio de Due Agent o Due Carrier, como lo muestra Cotizaciones en lectura. */
export type GastoMaqueta = {
  codServicio: number;
  siglas: string;
  servicio: string;
  /** Tipo de pago (columna Tipo del módulo actual, `tipo_pago_label`). */
  tipoPago: "Prepaid" | "Collect";
  simbolo: string;
  costo: number;
  venta: number;
  /** Detalles del método de la tarifa (`tipo_desc: descripción`). */
  detalles: readonly { tipo: string; descripcion: string }[];
};

export const DUE_AGENT_MAQUETA = {
  entidad: "CROPA, S.A.",
  gastos: [
    {
      codServicio: 101,
      siglas: "FLT",
      servicio: "Flete aéreo",
      tipoPago: "Prepaid",
      simbolo: "$",
      costo: 1150,
      venta: 1480,
      detalles: [{ tipo: "Método", descripcion: "Por kilo (CW 320 kg)" }],
    },
    {
      codServicio: 112,
      siglas: "REC",
      servicio: "Recolección",
      tipoPago: "Prepaid",
      simbolo: "$",
      costo: 80,
      venta: 120,
      detalles: [{ tipo: "Método", descripcion: "Fijo" }],
    },
    {
      codServicio: 127,
      siglas: "DOC",
      servicio: "Documentos de exportación",
      tipoPago: "Prepaid",
      simbolo: "$",
      costo: 25,
      venta: 40,
      detalles: [],
    },
  ] satisfies readonly GastoMaqueta[],
};

export const DUE_CARRIER_MAQUETA = {
  entidad: "Avianca",
  gastos: [
    {
      codServicio: 205,
      siglas: "FSC",
      servicio: "Fuel surcharge",
      tipoPago: "Prepaid",
      simbolo: "$",
      costo: 210,
      venta: 210,
      detalles: [{ tipo: "Método", descripcion: "Por kilo" }],
    },
    {
      codServicio: 206,
      siglas: "SCC",
      servicio: "Security fee",
      tipoPago: "Collect",
      simbolo: "$",
      costo: 45,
      venta: 45,
      detalles: [],
    },
  ] satisfies readonly GastoMaqueta[],
};

export const RUTAS_MAQUETA: readonly Record<string, string>[] = [
  {
    codEntidadProv: "Avianca",
    codPaisOrigen: "Guatemala",
    puertoIdOrigen: "GUA - La Aurora",
    codPaisDestino: "El Salvador",
    puertoIdDestino: "SAL - Monseñor Romero",
    flightNumber: "AV 625",
  },
  {
    codEntidadProv: "Avianca",
    codPaisOrigen: "El Salvador",
    puertoIdOrigen: "SAL - Monseñor Romero",
    codPaisDestino: "Estados Unidos",
    puertoIdDestino: "MIA - Miami",
    flightNumber: "AV 580",
  },
];
