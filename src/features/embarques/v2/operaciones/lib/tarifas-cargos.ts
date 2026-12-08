/* ==========================================================================
 * TARIFAS Y CARGOS · OPS 8.1
 *
 * El back no tiene una confirmación de tarifas. Conexión:
 *   - Cotización: los gastos de la versión 1 de la coordinación, que el back
 *     copia de la cotización al crearla (`copiar_datos_cotizacion_embarque`,
 *     `COTIZACION_DETALLE_RUBRO` → `COORDINACION_GASTOS`).
 *   - Reales: los de la última versión (cada «Recalcular» del módulo actual
 *     crea una versión nueva con los criterios del embarque).
 *   - Se comparan por servicio y proveedor; costo y venta con la moneda de
 *     venta y los totales por moneda de venta, como `lib/gastos.ts` de
 *     Instrucciones (mismo criterio que `TablaDue` del módulo actual).
 *   - Con diferencias se exige «Autorizado por» (control: autorizar
 *     diferencias).
 *   - Lo confirmado y lo calculado (totales, profit, versión, rubros con
 *     diferencia) van al histórico de la coordinación (`origen: "tarifas"`);
 *     con su último registro la actividad queda «Hecha».
 * Requisito: repeso oficial registrado (CBX 7.2) y gastos en la coordinación.
 * ========================================================================== */

/** Marca de los registros de tarifas y cargos en el histórico de la coordinación. */
export const ORIGEN_TARIFAS = "tarifas";

export const ACTIVIDADES_TARIFAS = ["OPS 8.1"] as const;

export type ActividadTarifas = (typeof ACTIVIDADES_TARIFAS)[number];

export function esActividadTarifas(id: string): id is ActividadTarifas {
  return ACTIVIDADES_TARIFAS.some((actividad) => actividad === id);
}

/** Versión de los gastos que el back copia de la cotización. */
export const VERSION_COTIZACION = 1;

/** Etiquetas de lo que se captura o se calcula. */
export const CAMPOS_TARIFAS = {
  autorizadoPor: "Autorizado por",
  pesoOficial: "Peso oficial (kg)",
  totalCosto: "Total costo",
  totalVenta: "Total venta",
  profit: "Profit",
  profitCotizado: "Profit cotizado",
  version: "Versión de gastos",
  diferencias: "Rubros con diferencia",
} as const;

export const PENDIENTE_TARIFAS =
  "Los gastos se recalculan con el peso oficial en la coordinación del módulo actual («Recalcular»); aquí se confirman contra la cotización y se registra en el histórico del embarque.";

/** Gasto de la coordinación (una fila de `listar-coordinacion-gastos`). */
export type GastoTarifa = {
  codServicio: number;
  entidadId: number;
  codMonedaVenta: number;
  costo: number;
  venta: number;
};

/** Nombres de los catálogos (servicio, proveedor y símbolo de moneda). */
export type CatalogosTarifas = {
  servicios: ReadonlyMap<number, string>;
  entidades: ReadonlyMap<number, string>;
  monedas: ReadonlyMap<number, string>;
};

export type EstadoRubro = "igual" | "diferencia" | "nuevo" | "quitado";

export type FilaTarifa = {
  key: string;
  servicio: string;
  proveedor: string;
  simbolo: string;
  costoCotizado: number | null;
  costoReal: number | null;
  ventaCotizada: number | null;
  ventaReal: number | null;
  estado: EstadoRubro;
};

export type TotalTarifa = {
  codMoneda: number;
  simbolo: string;
  costoCotizado: number;
  ventaCotizada: number;
  costoReal: number;
  ventaReal: number;
};

export type ComparacionTarifas = {
  filas: FilaTarifa[];
  totales: TotalTarifa[];
  conDiferencia: number;
};

const CENTAVO = 0.005;
const distinto = (a: number, b: number) => Math.abs(a - b) >= CENTAVO;

type Acumulado = { codServicio: number; entidadId: number; moneda: number; c: number; v: number };

/** Suma por servicio y proveedor (un rubro puede venir en varias filas). */
function porRubro(gastos: readonly GastoTarifa[]): Map<string, Acumulado> {
  const mapa = new Map<string, Acumulado>();
  for (const gasto of gastos) {
    const key = `${gasto.codServicio}-${gasto.entidadId}`;
    const previo = mapa.get(key);
    mapa.set(key, {
      codServicio: gasto.codServicio,
      entidadId: gasto.entidadId,
      moneda: previo?.moneda ?? gasto.codMonedaVenta,
      c: (previo?.c ?? 0) + gasto.costo,
      v: (previo?.v ?? 0) + gasto.venta,
    });
  }
  return mapa;
}

function estadoDe(cotizado: Acumulado | undefined, real: Acumulado | undefined): EstadoRubro {
  if (cotizado == null) return "nuevo";
  if (real == null) return "quitado";
  return cotizado.moneda !== real.moneda ||
    distinto(cotizado.c, real.c) ||
    distinto(cotizado.v, real.v)
    ? "diferencia"
    : "igual";
}

/** Rubros cotizados contra los reales, con los totales por moneda de venta. */
export function compararTarifas(
  cotizados: readonly GastoTarifa[],
  reales: readonly GastoTarifa[],
  catalogos: CatalogosTarifas,
): ComparacionTarifas {
  const cotizacion = porRubro(cotizados);
  const actuales = porRubro(reales);
  const keys = [...new Set([...cotizacion.keys(), ...actuales.keys()])];
  const totales = new Map<number, TotalTarifa>();
  const simbolo = (moneda: number) => catalogos.monedas.get(moneda) ?? String(moneda);
  const sumar = (moneda: number, cambio: Partial<Omit<TotalTarifa, "codMoneda" | "simbolo">>) => {
    const total = totales.get(moneda) ?? {
      codMoneda: moneda,
      simbolo: simbolo(moneda),
      costoCotizado: 0,
      ventaCotizada: 0,
      costoReal: 0,
      ventaReal: 0,
    };
    totales.set(moneda, {
      ...total,
      costoCotizado: total.costoCotizado + (cambio.costoCotizado ?? 0),
      ventaCotizada: total.ventaCotizada + (cambio.ventaCotizada ?? 0),
      costoReal: total.costoReal + (cambio.costoReal ?? 0),
      ventaReal: total.ventaReal + (cambio.ventaReal ?? 0),
    });
  };

  const filas = keys.flatMap((key): FilaTarifa[] => {
    const cotizado = cotizacion.get(key);
    const real = actuales.get(key);
    const base = real ?? cotizado;
    if (base == null) return [];
    if (cotizado != null) {
      sumar(cotizado.moneda, { costoCotizado: cotizado.c, ventaCotizada: cotizado.v });
    }
    if (real != null) sumar(real.moneda, { costoReal: real.c, ventaReal: real.v });
    return [
      {
        key,
        servicio: catalogos.servicios.get(base.codServicio) ?? String(base.codServicio),
        proveedor: catalogos.entidades.get(base.entidadId) ?? String(base.entidadId),
        simbolo: simbolo(base.moneda),
        costoCotizado: cotizado?.c ?? null,
        costoReal: real?.c ?? null,
        ventaCotizada: cotizado?.v ?? null,
        ventaReal: real?.v ?? null,
        estado: estadoDe(cotizado, real),
      },
    ];
  });
  const orden: Record<EstadoRubro, number> = { diferencia: 0, nuevo: 1, quitado: 2, igual: 3 };
  filas.sort(
    (a, b) =>
      orden[a.estado] - orden[b.estado] ||
      a.servicio.localeCompare(b.servicio, "es", { sensitivity: "base" }),
  );
  return {
    filas,
    totales: [...totales.values()],
    conDiferencia: filas.filter((fila) => fila.estado !== "igual").length,
  };
}

const formato = new Intl.NumberFormat("es-GT", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const monto = (simbolo: string, valor: number) => `${simbolo} ${formato.format(valor)}`;

/** Un total por moneda, unidos con " · " (ej. "USD 1,480.00 · Q 350.00"). */
function porMoneda(totales: readonly TotalTarifa[], valor: (total: TotalTarifa) => number) {
  return totales.map((total) => monto(total.simbolo, valor(total))).join(" · ");
}

/** Datos calculados que se muestran y se registran con lo capturado. */
export function calculadosTarifas(
  comparacion: ComparacionTarifas,
  version: number | null,
  pesoOficial: string,
): Record<string, string> {
  const { totales } = comparacion;
  return {
    [CAMPOS_TARIFAS.pesoOficial]: pesoOficial,
    [CAMPOS_TARIFAS.totalCosto]: porMoneda(totales, (t) => t.costoReal),
    [CAMPOS_TARIFAS.totalVenta]: porMoneda(totales, (t) => t.ventaReal),
    [CAMPOS_TARIFAS.profit]: porMoneda(totales, (t) => t.ventaReal - t.costoReal),
    [CAMPOS_TARIFAS.profitCotizado]: porMoneda(totales, (t) => t.ventaCotizada - t.costoCotizado),
    [CAMPOS_TARIFAS.version]: version == null ? "" : String(version),
    [CAMPOS_TARIFAS.diferencias]: String(comparacion.conDiferencia),
  };
}

/** Requisitos que aún faltan para confirmar. */
export function requisitosTarifas(
  repesoRegistrado: boolean,
  reales: number,
  comparacion: ComparacionTarifas,
  valores: Record<string, string>,
): string[] {
  const faltan: string[] = [];
  if (!repesoRegistrado) faltan.push("repeso oficial (CBX 7.2)");
  if (reales === 0) faltan.push("gastos de la coordinación");
  if (
    comparacion.conDiferencia > 0 &&
    (valores[CAMPOS_TARIFAS.autorizadoPor] ?? "").trim() === ""
  ) {
    faltan.push(`${CAMPOS_TARIFAS.autorizadoPor} (hay diferencias con la cotización)`);
  }
  return faltan;
}
