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
  /** SPOT, flete o ninguno (columna Tipo de Cotizaciones). */
  tipo: "spot" | "flete" | null;
  simbolo: string;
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
      tipo: "flete",
      simbolo: "$",
      venta: 1480,
      detalles: [{ tipo: "Método", descripcion: "Por kilo (CW 320 kg)" }],
    },
    {
      codServicio: 112,
      siglas: "REC",
      servicio: "Recolección",
      tipo: null,
      simbolo: "$",
      venta: 120,
      detalles: [{ tipo: "Método", descripcion: "Fijo" }],
    },
    {
      codServicio: 127,
      siglas: "DOC",
      servicio: "Documentos de exportación",
      tipo: "spot",
      simbolo: "$",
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
      tipo: null,
      simbolo: "$",
      venta: 210,
      detalles: [{ tipo: "Método", descripcion: "Por kilo" }],
    },
    {
      codServicio: 206,
      siglas: "SCC",
      servicio: "Security fee",
      tipo: null,
      simbolo: "$",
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
