import { esMetodoCostoPorcentaje } from "./rubros-manuales";
import { getMetodo } from "./totales-rubros-helpers";
import type { MetodoTotal, RubroTotal } from "./totales-rubros-tipos";

/**
 * Spot de rubros distintos al flete (#656). Se guarda en `TARIFA_SPOT` con `RUBRO_ID`;
 * el spot de flete sigue su propio flujo (`es_tarifa_spot`, Due Carrier).
 *
 * Clave: `value` del rubro en Totales. Valor: venta Spot (sin impuesto, igual que
 * `metodo.venta`).
 */
export type SpotsRubro = Record<string, number>;

/** Spot de rubros ya guardados en la versión: `cod_rubro` → venta original (con impuesto). */
export type SpotsRubroGuardados = Record<string, number>;

/**
 * Spot rechazados de una versión guardada (la venta guardada ya es la del Spot):
 * - `rubros`: `cod_rubro` → venta original (`TARIFASPOT_VENTA_ORIGINAL`, el total original).
 * - `flete`: factor `tarifa original / tarifa Spot`; del flete `TARIFA_SPOT` guarda tarifas
 *   por unidad y el total Spot, no el total original.
 */
export type SpotsRechazados = { flete: number | null; rubros: Record<string, number> };

export type SpotDetalleVersion = {
  cod_rubro: string | null;
  cod_estado: string | number | null;
  venta: number;
  venta_original: number;
};

/** Spot con estado rechazado; uno sin monto válido se deja como está. */
export function spotsRechazadosVersion(
  detalle: SpotDetalleVersion[],
  codRechazado: string | number | null | undefined,
): SpotsRechazados {
  const rechazados: SpotsRechazados = { flete: null, rubros: {} };
  if (codRechazado == null) return rechazados;

  for (const spot of detalle) {
    if (String(spot.cod_estado) !== String(codRechazado)) continue;
    if (!Number.isFinite(spot.venta_original)) continue;
    if (spot.cod_rubro != null) rechazados.rubros[spot.cod_rubro] = spot.venta_original;
    else if (spot.venta > 0) rechazados.flete = spot.venta_original / spot.venta;
  }
  return rechazados;
}

/**
 * Acciones de Spot por rubro para las secciones (Due Carrier, Due Agent): `id` es el
 * `value` del rubro (`cod_rubro-cod_servicio`), el mismo de Totales.
 */
export type AccionesSpotRubro = {
  puede: (id: string) => boolean;
  tiene: (id: string) => boolean;
  /** Venta Spot aplicada y su original (sin impuesto), o `null` si el rubro no tiene Spot. */
  ventaSpot: (id: string) => { venta: number; original: number | null } | null;
  abrir: (id: string) => void;
  quitar: (id: string) => void;
};

/**
 * Solo rubros que no son flete (el flete tiene su propio Spot) y con venta calculada.
 * Igual que el flete, un rubro con método Costo por porcentaje no lleva Spot: su venta
 * ya sale del costo que se ingresa.
 */
export function puedeTenerSpotRubro(item: RubroTotal) {
  return (
    item.es_flete !== true &&
    item.es_tarifa_spot !== true &&
    getMetodo(item) != null &&
    !esMetodoCostoPorcentaje(item)
  );
}

/**
 * Versión guardada: la venta guardada ya es la del Spot; se marca el rubro y se
 * recupera su original de `TARIFA_SPOT`. Si se quitó el Spot (`quitados`), vuelve
 * la venta original. `factorImpuesto` deja el original igual que la venta guardada.
 */
export function marcarSpotsGuardados({
  lista,
  guardados,
  quitados,
  factorImpuesto,
}: {
  lista: RubroTotal[];
  guardados: SpotsRubroGuardados;
  quitados: string[];
  factorImpuesto: number;
}): RubroTotal[] {
  if (!Object.keys(guardados).length) return lista;

  return lista.map((item) => {
    const ventaOriginal = guardados[String(item.cod_rubro ?? "")];
    const metodo = getMetodo(item);

    if (ventaOriginal == null || !metodo || !puedeTenerSpotRubro(item)) return item;

    const original = ventaOriginal / (factorImpuesto || 1);
    const quitado = quitados.includes(String(item.value ?? ""));
    const metodoMarcado: MetodoTotal = quitado
      ? { ...metodo, venta: original }
      : { ...metodo, original_venta: original };

    return {
      ...item,
      ...(quitado ? {} : { es_spot_rubro: true }),
      ...(item.servicio?.metodo
        ? { servicio: { ...item.servicio, metodo: metodoMarcado } }
        : { metodo: metodoMarcado }),
    };
  });
}

/**
 * Reemplaza la venta de los rubros con Spot y conserva la original en
 * `original_venta`, igual que el Spot de flete, para que el payload y la
 * comparación «mayor al original» no cambien.
 */
export function aplicarSpotsRubro(lista: RubroTotal[], spots: SpotsRubro): RubroTotal[] {
  if (!Object.keys(spots).length) return lista;

  return lista.map((item) => {
    const valor = spots[String(item.value ?? "")];
    const metodo = getMetodo(item);

    if (valor == null || !metodo || !puedeTenerSpotRubro(item)) return item;

    const metodoSpot: MetodoTotal = {
      ...metodo,
      venta: valor,
      original_venta: metodo.original_venta ?? metodo.venta ?? null,
    };

    return {
      ...item,
      es_spot_rubro: true,
      ...(item.servicio?.metodo
        ? { servicio: { ...item.servicio, metodo: metodoSpot } }
        : { metodo: metodoSpot }),
    };
  });
}
