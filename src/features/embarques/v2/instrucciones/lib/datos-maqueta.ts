/* ==========================================================================
 * DATOS DE EJEMPLO DE LAS ÁREAS DEL OPERADOR (MAQUETA)
 *
 * Gastos: mismas columnas que `TablaDue` (components/tablas/tabla-due.tsx):
 * Rubro, Tipo, Costo y Venta. Rutas: claves de `CAMPOS_RUTA`
 * (v2/shared/lib/campos-embarque.ts).
 * ========================================================================== */

export type GastoMaqueta = {
  rubro: string;
  tipo: string;
  costo: number;
  venta: number;
};

export const GASTOS_DUE_AGENT: readonly GastoMaqueta[] = [
  { rubro: "Flete aéreo", tipo: "Prepaid", costo: 1250, venta: 1480 },
  { rubro: "Recolección", tipo: "Prepaid", costo: 85, venta: 120 },
  { rubro: "Documentación", tipo: "Prepaid", costo: 25, venta: 40 },
];

export const GASTOS_DUE_CARRIER: readonly GastoMaqueta[] = [
  { rubro: "Fuel surcharge", tipo: "Prepaid", costo: 180, venta: 210 },
  { rubro: "Security fee", tipo: "Prepaid", costo: 35, venta: 45 },
];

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
