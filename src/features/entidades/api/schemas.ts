import { z } from "zod";
import {
  zBoolOpt,
  zId,
  zIdNullOpt,
  zIdOpt,
  zIdSafe,
  zStrNullOpt,
  zStrOpt,
} from "@/shared/lib/zod-scalars";

const idField = zId;

export const entidadRawSchema = z.looseObject({
  codigo_entidad: idField,
  entidad_id: idField,
  entidad_nombre: zStrNullOpt,
  cod_tipo: idField,
  tipo_descripcion: zStrNullOpt,
  entidad_clasificacion: zStrNullOpt,
  cod_industria: zIdNullOpt,
  nom_industria_es: zStrNullOpt,
  cod_pais: zIdNullOpt,
  nombre_pais: zStrNullOpt,
  cod_ciudad: zIdNullOpt,
  nombre_ciudad: zStrNullOpt,
  moneda_credito_desc: zStrNullOpt,
  moneda_credito_simbolo: zStrNullOpt,
  cod_estado: idField,
  estado_desc: zStrNullOpt,
  limite_credito: z.number().nullable().optional(),
  cod_moneda_credito: zIdNullOpt,
  utilizacion_credito: z.number().nullable().optional(),
});

/** Campos que entrega `lista-entidad-simplificada` para los listados. */
export const entidadSimpleRawSchema = z.looseObject({
  codigo_entidad: zIdSafe,
  codigo_cropa: zStrNullOpt,
  entidad_id: zIdSafe,
  entidad_nombre: zStrNullOpt,
  nombre_pais: zStrNullOpt,
  nombre_ciudad: zStrNullOpt,
  estado_desc: zStrNullOpt,
  cod_estado: zIdSafe,
});

/**
 * lista-entidad-direccion devuelve nulls en cualquier columna descriptiva
 * (direcciones cargadas sin país, sin tipo o sin descripción de estado), por lo
 * que los strings son nullable y los ids caen a un valor seguro en vez de
 * tumbar la query. `mapEntidadDireccion` ya normaliza null → "" / null.
 */
export const entidadDireccionRawSchema = z.looseObject({
  codigo_entidad: zIdSafe,
  entidad_id: zIdSafe,
  entidad_nombre: zStrNullOpt,
  entidaddireccion_id: zIdSafe,
  cod_tipo: zIdSafe,
  tipo_descripcion: zStrNullOpt,
  cod_pais: zIdSafe,
  nombre_pais: zStrNullOpt,
  cod_depto: zIdNullOpt,
  nombre_depto: zStrNullOpt,
  cod_muni: zIdNullOpt,
  nombre_muni: zStrNullOpt,
  cod_distrito: zIdNullOpt,
  nombre_distrito: zStrNullOpt,
  entidaddireccion_zona: zStrNullOpt,
  entidaddireccion_km: zStrNullOpt,
  entidaddireccion_direccion: zStrNullOpt,
  direccion: zStrNullOpt,
  cod_estado: zIdSafe,
  estado_desc: zStrNullOpt,
});

/** lista-direccionKb-oracle: tabla de solo lectura (Oracle) mostrada solo para clientes. */
export const entidadDireccionKbRawSchema = z.looseObject({
  cod_cropa: zStrNullOpt,
  tipo_dire: zStrNullOpt,
  corre_dire: zIdSafe,
  dirclie_dir: zStrNullOpt,
});

const entidadContactoRawSchema = z.looseObject({
  entidadcontacto_id: idField,
  codigo_entidad: zStrOpt,
  entidad_nombre: zStrOpt,
  entidad_id: idField,
  cod_emp: zIdOpt,
  cod_cc: zIdOpt,
  nombre_emp: zStrOpt,
  nombre_cc: zStrOpt,
  entidadcontacto_nombre: zStrOpt,
  entidadcontacto_email: zStrOpt,
  entidadcontacto_telefono: zStrOpt,
  cod_estado: zIdOpt,
  estado_desc: zStrOpt,
  data_entidad_contacto_tipo: zStrOpt,
  cod_tratamiento: zIdNullOpt,
  tratamiento_descripcion: zStrNullOpt,
  cod_temperamento: zIdNullOpt,
  temperamento_descripcion: zStrNullOpt,
});

const entidadIdentificacionRawSchema = z.looseObject({
  entidadidentificacion_id: zIdOpt,
  entidad_id: zIdOpt,
  entidad_nombre: zStrOpt,
  cod_identificacion: zIdOpt,
  nom_identificacion: zStrOpt,
  cod_tipo: zIdOpt,
  tipo_descripcion: zStrOpt,
  entidadidentificacion_numero: zStrOpt,
  entidadidentificacio_numero: zStrOpt,
  entidadidentificacio_num: zStrOpt,
  identificacion_numero: zStrOpt,
  cod_estado: zIdOpt,
  estado_desc: zStrOpt,
  entidadidentificacion_fecha_inicio: zStrNullOpt,
  entidadidentificacion_fecha_fin: zStrNullOpt,
  entidadidentificacion_ruta: zStrNullOpt,
});

export const entidadRelacionRawSchema = z.looseObject({
  cod_entidadrelacion: zIdOpt,
  entidad_id_1: zIdOpt,
  cod_tipo_e1: zIdOpt,
  tipo_descripcion_e1: zStrOpt,
  entidad_nombre_1: zStrOpt,
  entidad_id_2: zIdOpt,
  entidad_nombre_2: zStrOpt,
  cod_tipo_e2: zIdOpt,
  tipo_descripcion_e2: zStrOpt,
  fecha_inicial: zStrNullOpt,
  cod_tipo: zIdOpt,
  cod_estado: zIdOpt,
});

export const entidadConfiguracionRawSchema = z.looseObject({
  entidadconfiguracion_id: zIdOpt,
  entidad_id: zIdOpt,
  entidad_nombre: zStrOpt,
  configuracion_id: zIdOpt,
  configuracion_descripcion: zStrOpt,
  entidadconfiguracion_fecha_inicial: zStrOpt,
  fecha_inicial: zStrOpt,
  entidadconfiguracion_valor: zIdOpt,
  valor: zIdOpt,
  cod_estado: zIdOpt,
  estado_desc: zStrOpt,
  cod_pais: zIdOpt,
  nombre_pais: zStrOpt,
  porcentaje_retencion: zIdNullOpt,
  cencos_id: zIdNullOpt,
  moneda_id: zIdNullOpt,
});

export const entidadNombreRawSchema = z.looseObject({
  entidadnombre_id: zIdOpt,
  entidad_id: zIdOpt,
  entidad_nombre: zStrOpt,
  entidadnombre_nombre: zStrOpt,
  cod_tipo: zIdOpt,
  tipo_descripcion: zStrOpt,
  cod_pais: zIdOpt,
  nombre_pais: zStrOpt,
  cod_estado: zIdOpt,
  estado_desc: zStrOpt,
});

export const entidadPaisRawSchema = z.looseObject({
  entidadpais_id: zIdOpt,
  entidad_id: zIdOpt,
  entidad_nombre: zStrOpt,
  cod_pais: zIdOpt,
  nombre_pais: zStrOpt,
  cod_estado: zIdOpt,
  estado_desc: zStrOpt,
});

/**
 * Paso del proceso de estados de un país de la entidad (`recuperar-estados-de-*`).
 * `proceso_detalle_estado_siguiente` llega como arreglo de Postgres: "{12,14}".
 */
export const estadoProcesoPaisRawSchema = z.looseObject({
  proceso_descripcion: zStrNullOpt,
  proceso_detalle_estado_actual: zId,
  proceso_detalle_estado_siguiente: zStrNullOpt,
});

export const recuperarEstadosProcesoPaisRawSchema = z.looseObject({
  lista_estados_proceso: z.array(estadoProcesoPaisRawSchema).catch([]),
});

export const identificacionRequeridaPaisRawSchema = z.looseObject({
  cod_identificacion: zId,
  nom_identificacion: zStrNullOpt,
  entidadidentificacio_numero: zStrNullOpt,
  entidadidentificacion_ruta: zStrNullOpt,
  estado_id: zIdNullOpt,
});

export const verificacionIdentificacionPaisRawSchema = z.looseObject({
  mensaje: zStrNullOpt,
  cantidad_pendientes: zIdNullOpt,
  identificaciones: z.array(identificacionRequeridaPaisRawSchema).catch([]),
});

export const entidadCreditoRawSchema = z.looseObject({
  entidadcredito_id: zIdOpt,
  entidad_id: zIdOpt,
  entidad_nombre: zStrOpt,
  cod_moneda: zIdOpt,
  nom_moneda: zStrOpt,
  cod_emp: zIdOpt,
  nombre_emp: zStrOpt,
  cod_cc: zIdOpt,
  nombre_cc: zStrOpt,
  cod_tipo: zIdOpt,
  tipo_descripcion: zStrOpt,
  nom_tipo: zStrOpt,
  entidadcredito_fecha_inicio: zStrNullOpt,
  entidadcredito_fecha_fin: zStrNullOpt,
  entidadcredito_dias_credito: zIdOpt,
  cod_estado: zIdOpt,
  estado_desc: zStrOpt,
});

export const entidadImpuestoRawSchema = z.looseObject({
  entidad_impuesto_id: zIdOpt,
  entidad_id: zIdOpt,
  entidad_nombre: zStrOpt,
  cod_pais: zIdOpt,
  nombre_pais: zStrOpt,
  impuestopais_id: zIdOpt,
  cod_impuesto: zIdOpt,
  nom_impuesto: zStrOpt,
  porcentaje_impuesto: zIdNullOpt,
  aplica: zBoolOpt,
  cod_estado: zIdOpt,
  estado_desc: zStrOpt,
});

export const entidadBitacoraRawSchema = z.looseObject({
  entidadbitacora_id: zIdNullOpt,
  entidad_id: zIdNullOpt,
  entidad_nombre: zStrNullOpt,
  entidadbitacora_tabla: zStrNullOpt,
  entidadbitacora_fecha: zStrNullOpt,
  entidadbitacora_accion: zStrNullOpt,
  data_ultimo_estado: zStrNullOpt,
  usuario_id: zIdNullOpt,
  usuario_nombre: zStrNullOpt,
});

export const entidadCriterioRawSchema = z.looseObject({
  codigo_entidad: zIdOpt,
  entidad_id: zIdOpt,
  entidadnombre_nombre: zStrOpt,
  cod_tipo: zIdOpt,
  tipo_desc: zStrOpt,
  entidad_nombre: zStrOpt,
  cod_tipo_identificacion: zIdOpt,
  tipo_identificacion_desc: zStrOpt,
});

export type EntidadRaw = z.infer<typeof entidadRawSchema>;
export type EntidadSimpleRaw = z.infer<typeof entidadSimpleRawSchema>;
export type EntidadDireccionRaw = z.infer<typeof entidadDireccionRawSchema>;
export type EntidadDireccionKbRaw = z.infer<typeof entidadDireccionKbRawSchema>;
export type EntidadContactoRaw = z.infer<typeof entidadContactoRawSchema>;
export type EntidadIdentificacionRaw = z.infer<typeof entidadIdentificacionRawSchema>;
export type EntidadRelacionRaw = z.infer<typeof entidadRelacionRawSchema>;
export type EntidadConfiguracionRaw = z.infer<typeof entidadConfiguracionRawSchema>;
export type EntidadNombreRaw = z.infer<typeof entidadNombreRawSchema>;
export type EntidadPaisRaw = z.infer<typeof entidadPaisRawSchema>;
export type EstadoProcesoPaisRaw = z.infer<typeof estadoProcesoPaisRawSchema>;
export type VerificacionIdentificacionPaisRaw = z.infer<
  typeof verificacionIdentificacionPaisRawSchema
>;
export type EntidadCreditoRaw = z.infer<typeof entidadCreditoRawSchema>;
export type EntidadImpuestoRaw = z.infer<typeof entidadImpuestoRawSchema>;
export type EntidadBitacoraRaw = z.infer<typeof entidadBitacoraRawSchema>;
