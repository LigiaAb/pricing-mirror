import type {
  EntidadBitacoraRaw,
  EntidadConfiguracionRaw,
  EntidadContactoRaw,
  EntidadCreditoRaw,
  EntidadDireccionKbRaw,
  EntidadDireccionRaw,
  EntidadIdentificacionRaw,
  EntidadImpuestoRaw,
  EntidadNombreRaw,
  EntidadPaisRaw,
  EntidadRaw,
  EntidadRelacionRaw,
  EntidadSimpleRaw,
} from "@/features/entidades/api/schemas";
import type {
  Entidad,
  EntidadBitacora,
  EntidadConfiguracion,
  EntidadContacto,
  EntidadContactoTipo,
  EntidadContactoTipoRaw,
  EntidadCredito,
  EntidadDireccion,
  EntidadDireccionKb,
  EntidadIdentificacion,
  EntidadImpuesto,
  EntidadNombre,
  EntidadPais,
  EntidadRelacion,
} from "./types-api";

/** Coacciona a número (la API puede entregar "5" o 5). */
const num = (v: string | number | null | undefined): number => Number(v ?? 0) || 0;
const numOrNull = (v: string | number | null | undefined): number | null =>
  v == null ? null : Number(v) || 0;
const str = (v: string | null | undefined): string => v ?? "";

export function mapEntidad(raw: EntidadRaw): Entidad {
  return {
    codigo_entidad: raw.codigo_entidad,
    entidad_id: raw.entidad_id,
    entidad_nombre: str(raw.entidad_nombre),
    cod_tipo: raw.cod_tipo,
    tipo_descripcion: str(raw.tipo_descripcion),
    entidad_clasificacion: str(raw.entidad_clasificacion),
    cod_industria: raw.cod_industria ?? 0,
    nom_industria_es: str(raw.nom_industria_es),
    cod_pais: raw.cod_pais ?? 0,
    nombre_pais: str(raw.nombre_pais),
    cod_ciudad: raw.cod_ciudad ?? 0,
    nombre_ciudad: str(raw.nombre_ciudad),
    moneda_credito_desc: str(raw.moneda_credito_desc),
    moneda_credito_simbolo: str(raw.moneda_credito_simbolo),
    cod_estado: raw.cod_estado,
    estado_desc: str(raw.estado_desc),
    limite_credito: raw.limite_credito ?? 0,
    cod_moneda_credito: raw.cod_moneda_credito ?? 0,
    utilizacion_credito: raw.utilizacion_credito ?? 0,
  };
}

/** Completa el contrato de la tabla con los campos que no trae el endpoint liviano. */
export function mapEntidadSimple(raw: EntidadSimpleRaw): Entidad {
  return {
    codigo_entidad: raw.codigo_entidad,
    codigo_cropa: str(raw.codigo_cropa),
    entidad_id: raw.entidad_id,
    entidad_nombre: str(raw.entidad_nombre),
    cod_tipo: 0,
    tipo_descripcion: "",
    entidad_clasificacion: "",
    cod_industria: 0,
    nom_industria_es: "",
    cod_pais: 0,
    nombre_pais: str(raw.nombre_pais),
    cod_ciudad: 0,
    nombre_ciudad: str(raw.nombre_ciudad),
    moneda_credito_desc: "",
    moneda_credito_simbolo: "",
    cod_estado: raw.cod_estado,
    estado_desc: str(raw.estado_desc),
    limite_credito: 0,
    cod_moneda_credito: 0,
    utilizacion_credito: 0,
  };
}

export function mapEntidadDireccion(raw: EntidadDireccionRaw): EntidadDireccion {
  return {
    codigo_entidad: raw.codigo_entidad,
    entidad_id: raw.entidad_id,
    entidad_nombre: str(raw.entidad_nombre),
    entidaddireccion_id: raw.entidaddireccion_id,
    cod_tipo: raw.cod_tipo,
    tipo_descripcion: str(raw.tipo_descripcion),
    cod_pais: raw.cod_pais,
    nombre_pais: str(raw.nombre_pais),
    cod_depto: raw.cod_depto ?? null,
    nombre_depto: raw.nombre_depto ?? null,
    cod_muni: raw.cod_muni ?? null,
    nombre_muni: raw.nombre_muni ?? null,
    cod_distrito: raw.cod_distrito ?? null,
    nombre_distrito: raw.nombre_distrito ?? null,
    entidaddireccion_zona: str(raw.entidaddireccion_zona),
    entidaddireccion_km: raw.entidaddireccion_km ?? "",
    direccion: raw.entidaddireccion_direccion ?? raw.direccion ?? "",
    cod_estado: raw.cod_estado,
    estado_desc: str(raw.estado_desc),
  };
}

export function mapEntidadDireccionKb(raw: EntidadDireccionKbRaw): EntidadDireccionKb {
  return {
    codigo: str(raw.cod_cropa),
    tipo: str(raw.tipo_dire),
    correlativo: raw.corre_dire,
    direccion: str(raw.dirclie_dir),
  };
}

function mapEntidadContactoTipo(raw: EntidadContactoTipoRaw): EntidadContactoTipo {
  // El JSON anidado `data_entidad_contacto_tipo` no pasa por normalizeKeys:
  // sus claves llegan en MAYÚSCULAS tal como las embebe el backend.
  return {
    tipo_descripcion: raw.TIPO_DESCRIPCION ?? "",
    tipo_id: raw.COD_TIPO ?? 0,
  };
}

function parseContactoTipos(value: string | undefined): EntidadContactoTipo[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.map((item: EntidadContactoTipoRaw) => mapEntidadContactoTipo(item));
    }
  } catch {
    return [];
  }
  return [];
}

export function mapEntidadContacto(raw: EntidadContactoRaw): EntidadContacto {
  return {
    entidadcontacto_id: num(raw.entidadcontacto_id),
    codigo_entidad: str(raw.codigo_entidad),
    entidad_nombre: str(raw.entidad_nombre),
    entidad_id: num(raw.entidad_id),
    cod_emp: num(raw.cod_emp),
    cod_cc: num(raw.cod_cc),
    nombre_emp: str(raw.nombre_emp),
    nombre_cc: str(raw.nombre_cc),
    entidadcontacto_nombre: str(raw.entidadcontacto_nombre),
    entidadcontacto_email: str(raw.entidadcontacto_email),
    entidadcontacto_telefono: str(raw.entidadcontacto_telefono),
    cod_estado: num(raw.cod_estado),
    estado_desc: str(raw.estado_desc),
    data_entidad_contacto_tipo: parseContactoTipos(raw.data_entidad_contacto_tipo),
    cod_tratamiento: numOrNull(raw.cod_tratamiento),
    tratamiento_descripcion: raw.tratamiento_descripcion ?? null,
    cod_temperamento: numOrNull(raw.cod_temperamento),
    temperamento_descripcion: raw.temperamento_descripcion ?? null,
  };
}

export function mapEntidadIdentificacion(raw: EntidadIdentificacionRaw): EntidadIdentificacion {
  return {
    entidadidentificacion_id: num(raw.entidadidentificacion_id),
    entidad_id: num(raw.entidad_id),
    entidad_nombre: str(raw.entidad_nombre),
    cod_identificacion: num(raw.cod_identificacion),
    nom_identificacion: str(raw.nom_identificacion),
    // El número de identificación llega con varios nombres de campo según el endpoint.
    entidadidentificacion_numero:
      raw.entidadidentificacion_numero ||
      raw.entidadidentificacio_numero ||
      raw.entidadidentificacio_num ||
      raw.identificacion_numero ||
      "",
    cod_estado: num(raw.cod_estado),
    estado_desc: str(raw.estado_desc),
    entidadidentificacion_fecha_inicio: raw.entidadidentificacion_fecha_inicio ?? null,
    entidadidentificacion_fecha_fin: raw.entidadidentificacion_fecha_fin ?? null,
    entidadidentificacion_ruta: raw.entidadidentificacion_ruta ?? null,
  };
}

export function mapEntidadRelacion(raw: EntidadRelacionRaw): EntidadRelacion {
  return {
    cod_entidadrelacion: num(raw.cod_entidadrelacion),
    entidad_id_1: num(raw.entidad_id_1),
    cod_tipo_e1: num(raw.cod_tipo_e1),
    tipo_descripcion_e1: str(raw.tipo_descripcion_e1),
    entidad_nombre_1: str(raw.entidad_nombre_1),
    entidad_id_2: num(raw.entidad_id_2),
    entidad_nombre_2: str(raw.entidad_nombre_2),
    cod_tipo_e2: num(raw.cod_tipo_e2),
    tipo_descripcion_e2: str(raw.tipo_descripcion_e2),
    fecha_inicial: raw.fecha_inicial ?? null,
    cod_tipo: num(raw.cod_tipo),
    cod_estado: num(raw.cod_estado),
  };
}

export function mapEntidadNombre(raw: EntidadNombreRaw): EntidadNombre {
  return {
    entidadnombre_id: num(raw.entidadnombre_id),
    entidad_id: num(raw.entidad_id),
    entidad_nombre: str(raw.entidad_nombre),
    entidadnombre_nombre: str(raw.entidadnombre_nombre),
    cod_tipo: num(raw.cod_tipo),
    tipo_descripcion: str(raw.tipo_descripcion),
    cod_pais: num(raw.cod_pais),
    nombre_pais: str(raw.nombre_pais),
    cod_estado: num(raw.cod_estado),
    estado_desc: str(raw.estado_desc),
  };
}

export function mapEntidadPais(raw: EntidadPaisRaw): EntidadPais {
  return {
    entidadpais_id: num(raw.entidadpais_id),
    entidad_id: num(raw.entidad_id),
    entidad_nombre: str(raw.entidad_nombre),
    cod_pais: num(raw.cod_pais),
    nombre_pais: str(raw.nombre_pais),
    cod_estado: num(raw.cod_estado),
    estado_desc: str(raw.estado_desc),
  };
}

export function mapEntidadCredito(raw: EntidadCreditoRaw): EntidadCredito {
  return {
    entidadcredito_id: num(raw.entidadcredito_id),
    entidad_id: num(raw.entidad_id),
    entidad_nombre: str(raw.entidad_nombre),
    cod_moneda: num(raw.cod_moneda),
    nom_moneda: str(raw.nom_moneda),
    cod_emp: num(raw.cod_emp),
    nombre_emp: str(raw.nombre_emp),
    cod_cc: num(raw.cod_cc),
    nombre_cc: str(raw.nombre_cc),
    cod_tipo: num(raw.cod_tipo),
    tipo_descripcion: str(raw.tipo_descripcion || raw.nom_tipo),
    entidadcredito_fecha_inicio: raw.entidadcredito_fecha_inicio ?? null,
    entidadcredito_fecha_fin: raw.entidadcredito_fecha_fin ?? null,
    entidadcredito_dias_credito: num(raw.entidadcredito_dias_credito),
    cod_estado: num(raw.cod_estado),
    estado_desc: str(raw.estado_desc),
  };
}

export function mapEntidadImpuesto(raw: EntidadImpuestoRaw): EntidadImpuesto {
  return {
    entidad_impuesto_id: num(raw.entidad_impuesto_id),
    entidad_id: num(raw.entidad_id),
    entidad_nombre: str(raw.entidad_nombre),
    cod_pais: num(raw.cod_pais),
    nombre_pais: str(raw.nombre_pais),
    impuestopais_id: num(raw.impuestopais_id),
    cod_impuesto: num(raw.cod_impuesto),
    nom_impuesto: str(raw.nom_impuesto),
    porcentaje_impuesto: numOrNull(raw.porcentaje_impuesto),
    aplica: raw.aplica ?? false,
    cod_estado: num(raw.cod_estado),
    estado_desc: str(raw.estado_desc),
  };
}

export function mapEntidadBitacora(raw: EntidadBitacoraRaw): EntidadBitacora {
  return {
    entidadbitacora_id: num(raw.entidadbitacora_id),
    entidad_id: num(raw.entidad_id),
    entidad_nombre: str(raw.entidad_nombre),
    entidadbitacora_tabla: str(raw.entidadbitacora_tabla),
    entidadbitacora_fecha: str(raw.entidadbitacora_fecha),
    entidadbitacora_accion: str(raw.entidadbitacora_accion),
    data_ultimo_estado: str(raw.data_ultimo_estado),
    usuario_id: num(raw.usuario_id),
    usuario_nombre: str(raw.usuario_nombre),
  };
}

export function mapEntidadConfiguracion(raw: EntidadConfiguracionRaw): EntidadConfiguracion {
  return {
    entidadconfiguracionId: raw.entidadconfiguracion_id ?? "",
    entidadId: raw.entidad_id ?? "",
    entidadNombre: str(raw.entidad_nombre),
    configuracionId: raw.configuracion_id ?? "",
    configuracionDescripcion: str(raw.configuracion_descripcion),
    fechaInicial: raw.entidadconfiguracion_fecha_inicial ?? raw.fecha_inicial ?? "",
    valor: raw.entidadconfiguracion_valor ?? raw.valor ?? "",
    codEstado: raw.cod_estado ?? "",
    estadoDesc: str(raw.estado_desc),
    codPais: raw.cod_pais ?? "",
    nombrePais: str(raw.nombre_pais),
    porcentajeRetencion: raw.porcentaje_retencion ?? "",
    cencosId: raw.cencos_id ?? "",
    monedaId: raw.moneda_id ?? "",
    raw: raw,
  };
}
