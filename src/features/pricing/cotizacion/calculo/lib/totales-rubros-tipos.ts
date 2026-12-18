import type { DetalleTarifa, Id, MonedaCatalogo } from "./tipos";

export const IVA_DEFAULT = 0.12;

export type { Id };

export type MetodoTotal = {
  cod_metodo?: Id | null;

  costo?: string | number | null;
  venta?: string | number | null;

  cod_moneda_costo?: Id | null;
  cod_moneda_venta?: Id | null;

  cod_tipo_calculo?: Id | null;

  rate_costo?: string | number | null;
  rate_venta?: string | number | null;

  original_venta?: string | number | null;

  original_rate_costo?: string | number | null;
  original_rate_venta?: string | number | null;

  detalles?: DetalleTarifa[];

  [key: string]: unknown;
};

export type ServicioTotal = {
  cod_servicio?: Id | null;

  nombre?: string | null;

  entidad_id?: Id | null;
  entidad_nombre?: string | null;

  clasificacion?: Id | null;
  servicio_clasificacion?: Id | null;

  metodo?: MetodoTotal | null;

  [key: string]: unknown;
};

export type RubroTotal = {
  value?: Id | null;

  cod_detallerubro?: Id | null;
  cod_cotizaciondetalle?: Id | null;

  cod_rubro?: Id | null;

  nombre?: string | null;
  gruporubro_nombre?: string | null;

  es_tarifa_spot?: boolean | null;
  es_flete?: boolean | null;
  /** Spot de un rubro distinto al flete (ver lib/spot-rubros.ts). */
  es_spot_rubro?: boolean | null;

  entidad_id?: Id | null;

  clasificacion?: Id | null;
  servicio_clasificacion?: Id | null;

  cod_tipo_pago?: Id | null | undefined;

  cod_tipo_facturacion?: Id | null;

  /*
   * Algunas filas recuperadas (por ejemplo IVA)
   * pueden traer rates/detalle a nivel raíz.
   */
  rate_costo?: string | number | null;
  rate_venta?: string | number | null;
  detalle?: string | number | null;

  metodo?: MetodoTotal | null;
  servicio?: ServicioTotal | null;

  letra_tipo_pago?: "P" | "C";

  [key: string]: unknown;
};

export type MonedaTotal = MonedaCatalogo;

export type GrupoAsignado = {
  idDeGrupo: number;
  nombre: string;
};

export type GruposPorRubro = Record<string, GrupoAsignado>;

export type NombresGrupo = Record<string, string>;

export type TipoPagoPorRubro = Record<string, "P" | "C">;

export type TotalMoneda = {
  total: number;
  iva: number;
  totalConIVA: number;
  /** Total × factor del impuesto por rubro (marítimo expo, #539); igual a `total` si no aplica. */
  totalConPorcentaje: number;
  moneda: MonedaTotal;
};

export type TotalesPorMoneda = Record<string, TotalMoneda>;

export type EntidadTotal = {
  entidad_id?: Id | null;
  cod_entidad?: Id | null;
  id?: Id | null;

  [key: string]: unknown;
};

export type RubroAgrupadoPayload = {
  cod_detallerubro?: Id | null;
  cod_cotizaciondetalle?: Id | null;
  cod_rubro?: Id | null;

  /*
   * Se usa para ordenar grupos al guardar en la versión actual.
   * Las filas IVA pueden no pertenecer a un grupo visual.
   */
  idDeGrupo?: number | null;

  gruporubro_nombre?: string | null;

  costo_rubro: number;
  costo_grupo: number;

  venta_rubro: number;
  venta_grupo: number;

  es_tarifa_spot?: boolean | null;
  es_flete?: boolean | null;
  /** Spot de un rubro distinto al flete: se guarda en `TARIFA_SPOT` con `cod_rubro`. */
  es_spot_rubro?: boolean | null;

  /** `value` de la fila en Due Agent / Due Carrier: liga el archivo de respaldo (#653). */
  clave_rubro?: string | null;

  /** Método Costo por porcentaje: pide archivo de respaldo para guardar (#653). */
  costo_porcentaje?: boolean | null;

  original_venta?: string | number | null;

  cod_moneda_costo?: Id | null;
  cod_moneda_venta?: Id | null;

  cod_servicio?: Id | null;
  entidad_id?: Id | null;
  clasificacion?: Id | null;

  cod_tipo_pago?: Id | null;
  cod_tipo_facturacion?: Id | null;
  cod_tipo_calculo?: Id | null;
  cod_metodo?: Id | null;

  rate_costo?: string | number | null;
  rate_venta?: string | number | null;

  original_rate_costo?: string | number | null;
  original_rate_venta?: string | number | null;

  detalle: string;
};

export type ElementoAgrupado = RubroTotal & {
  __tipo?: "ITEM" | "GRUPO";

  __idDeGrupo?: number;

  __codMoneda?: Id | "SIN_MONEDA";
};
