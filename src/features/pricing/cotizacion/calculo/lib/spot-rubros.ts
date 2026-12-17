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

/** Solo rubros que no son flete (el flete tiene su propio Spot) y con venta calculada. */
export function puedeTenerSpotRubro(item: RubroTotal) {
  return item.es_flete !== true && item.es_tarifa_spot !== true && getMetodo(item) != null;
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
