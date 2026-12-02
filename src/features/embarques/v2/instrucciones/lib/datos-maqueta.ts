/* ==========================================================================
 * DATOS DE EJEMPLO DE LAS ÁREAS DEL OPERADOR (MAQUETA)
 *
 * Gastos: forma de los gastos guardados de la coordinación y sus catálogos;
 * `lib/gastos.ts` los separa en Due Agent y Due Carrier como el módulo actual.
 * Rutas: claves de `CAMPOS_RUTA` (v2/shared/lib/campos-embarque.ts).
 * ========================================================================== */

/**
 * Gasto guardado de la coordinación, con los campos que usa el módulo actual
 * (`listar-coordinacion-gastos` en `hooks/use-gastos-coordinacion.ts`).
 * `detalles` son los del método (`json_calculo`). Sin `costoRubro`/`ventaRubro`
 * calculados aquí: llegan guardados (rubros manuales fijos por ahora, #373).
 */
export type GastoMaqueta = {
  embGastoId: number;
  gruporubroNombre: string;
  codServicio: number;
  entidadId: number;
  codTipoPago: number;
  codMonedaCosto: number;
  codMonedaVenta: number;
  costoRubro: number;
  ventaRubro: number;
  detalles: readonly { tipo: string; descripcion: string }[];
};

/** Catálogos que el módulo actual usa para dar nombre a cada gasto. */
export type CatalogosGastosMaqueta = {
  monedas: readonly { cod_moneda: number; simbolo_moneda: string }[];
  servicios: readonly { cod_servicio: number; nombre: string; siglas: string }[];
  tiposPago: readonly { value: number; label: string }[];
  entidades: readonly { entidad_id: number; entidad_nombre: string }[];
};

export const CATALOGOS_GASTOS_MAQUETA: CatalogosGastosMaqueta = {
  monedas: [{ cod_moneda: 1, simbolo_moneda: "$" }],
  servicios: [
    { cod_servicio: 101, nombre: "Flete aéreo", siglas: "FLT" },
    { cod_servicio: 112, nombre: "Recolección", siglas: "REC" },
    { cod_servicio: 127, nombre: "Documentos de exportación", siglas: "DOC" },
    { cod_servicio: 205, nombre: "Fuel surcharge", siglas: "FSC" },
    { cod_servicio: 206, nombre: "Security fee", siglas: "SCC" },
  ],
  tiposPago: [
    { value: 127, label: "Collect" },
    { value: 128, label: "Prepaid" },
  ],
  entidades: [
    { entidad_id: 13624, entidad_nombre: "CROPA, S.A." },
    { entidad_id: 5010, entidad_nombre: "Avianca" },
  ],
};

/** Gastos de la última versión de la coordinación (Due Agent y Due Carrier juntos). */
export const GASTOS_MAQUETA: readonly GastoMaqueta[] = [
  {
    embGastoId: 1,
    gruporubroNombre: "FLETE",
    codServicio: 101,
    entidadId: 13624,
    codTipoPago: 128,
    codMonedaCosto: 1,
    codMonedaVenta: 1,
    costoRubro: 1150,
    ventaRubro: 1480,
    detalles: [{ tipo: "Método", descripcion: "Por kilo (CW 320 kg)" }],
  },
  {
    embGastoId: 2,
    gruporubroNombre: "RECOLECCION",
    codServicio: 112,
    entidadId: 13624,
    codTipoPago: 128,
    codMonedaCosto: 1,
    codMonedaVenta: 1,
    costoRubro: 80,
    ventaRubro: 120,
    detalles: [{ tipo: "Método", descripcion: "Fijo" }],
  },
  {
    embGastoId: 3,
    gruporubroNombre: "DOCUMENTOS",
    codServicio: 127,
    entidadId: 13624,
    codTipoPago: 128,
    codMonedaCosto: 1,
    codMonedaVenta: 1,
    costoRubro: 25,
    ventaRubro: 40,
    detalles: [],
  },
  {
    embGastoId: 4,
    gruporubroNombre: "FUEL",
    codServicio: 205,
    entidadId: 5010,
    codTipoPago: 128,
    codMonedaCosto: 1,
    codMonedaVenta: 1,
    costoRubro: 210,
    ventaRubro: 210,
    detalles: [{ tipo: "Método", descripcion: "Por kilo" }],
  },
  {
    embGastoId: 5,
    gruporubroNombre: "SECURITY",
    codServicio: 206,
    entidadId: 5010,
    codTipoPago: 127,
    codMonedaCosto: 1,
    codMonedaVenta: 1,
    costoRubro: 45,
    ventaRubro: 45,
    detalles: [],
  },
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
