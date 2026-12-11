/* ==========================================================================
 * CÓDIGOS DE NEGOCIO DE COTIZACIONES
 *
 * Valores fijos de la base de datos que el código usa para tomar decisiones.
 * Antes estaban escritos como números sueltos (127, 134, 356...) en muchos
 * archivos. Si un código cambia o necesitas uno nuevo, se cambia AQUÍ.
 * ========================================================================== */

/** cod_tipo_transporte y unidades por defecto: corporativos, viven en pricing/shared. */
export { NOMBRE_TRANSPORTE, TIPO_TRANSPORTE, UNIDAD_DEFAULT } from "@/features/pricing/shared";

/** cod_tipo_pago */
export const TIPO_PAGO = {
  /** Collect (letra "C"). También exige estación en el formulario. */
  COLLECT: 127,
  /** Prepaid (letra "P"). */
  PREPAID: 128,
  /** Todos / ambos: cada rubro elige Prepaid o Collect. */
  TODOS: 131,
} as const;

/** cod_tipo_calculo del método */
export const TIPO_CALCULO = {
  /** Due Carrier calculado a partir del total de Due Agent. */
  DUE_AGENT: 90,
  /** Abierto: el usuario ingresa el valor manualmente. */
  ABIERTO: 340,
  /** Cobertura de mercadería (usa valor_factura). */
  COBERTURA_MERCADERIA: 356,
} as const;

/** cod_tipo_metodo */
export const TIPO_METODO = {
  COSTO_PORCENTAJE: 504,
} as const;

/** cod_rubro */
export const RUBRO = {
  IVA: 133,
  SCALLING: 134,
} as const;

/**
 * Nombres de rubro con los que se toman decisiones (se comparan con `esNombre` /
 * `normalizarNombre` de `@/features/pricing/shared`): el código de IVA se busca por nombre en
 * el catálogo porque puede cambiar entre ambientes.
 */
export const NOMBRE_RUBRO = {
  IVA: "IVA",
  /** Rubro de flete: su nombre contiene este texto (además de `es_flete`). */
  FLETE: "FLETE",
} as const;

/** cod_cc de Exportaciones: con transporte marítimo, la cotización va sin IVA (#539). */
export const COD_CC_EXPORTACION = 16;

/** Impuesto por rubro de las cotizaciones marítimas de exportación (#539): total × 1.0526. */
export const PORCENTAJE_IMPUESTO_MARITIMO_EXPO = 0.0526;

/** cod_tipo_servicio que maneja estación y PDFs prepaid/collect. */
export const COD_TIPO_SERVICIO_ESTACION = 81;

/** cod_criterio que solo se muestra cuando el servicio es express. */
export const COD_CRITERIO_EXPRESS = 13;

/** Entidad (proveedor) con la que se consultan las tarifas de Due Agent: vive en pricing/shared. */
export { COD_ENTIDAD_DUE_AGENT } from "@/features/pricing/shared";

/** Estado de cabecera que el sistema anterior ocultaba en el listado. */
export const COD_ESTADO_OCULTO_LEGADO = 67;

/** Ubicación por defecto para aeropuertos en Guatemala. */
export const COD_PAIS_GUATEMALA = 1001;
export const COD_PUNTO_ENLACE_GUA = 2227;
