export interface Entidad {
  codigo_entidad: string | number;
  /** Solo lo trae `lista-entidad-simplificada`. */
  codigo_cropa?: string;
  entidad_id: string | number;
  entidad_nombre: string;
  cod_tipo: string | number;
  tipo_descripcion: string;
  entidad_clasificacion: string;
  cod_industria: string | number;
  nom_industria_es: string;
  cod_pais: string | number;
  nombre_pais: string;
  cod_ciudad: string | number;
  nombre_ciudad: string;
  moneda_credito_desc: string;
  moneda_credito_simbolo: string;
  cod_estado: string | number;
  estado_desc: string;
  limite_credito: number;
  cod_moneda_credito: string | number;
  utilizacion_credito: number;
}

export interface EntidadDireccion {
  codigo_entidad: string | number;
  entidad_id: string | number;
  entidad_nombre: string;
  entidaddireccion_id: string | number;
  cod_tipo: string | number;
  tipo_descripcion: string;
  cod_pais: string | number;
  nombre_pais: string;
  cod_depto: string | number | null;
  nombre_depto: string | null;
  cod_muni: string | number | null;
  nombre_muni: string | null;
  cod_distrito: string | number | null;
  nombre_distrito: string | null;
  entidaddireccion_zona: string;
  entidaddireccion_km: string | null;
  direccion: string;
  cod_estado: string | number;
  estado_desc: string;
}

export interface EntidadDireccionKb {
  codigo: string;
  tipo: string;
  correlativo: string | number;
  direccion: string;
}

export interface EntidadContactoTipoRaw {
  ENTDADCONTACTO_ID?: number;
  COD_TIPO?: number;
  TIPO_DESCRIPCION?: string;
}

export interface EntidadContactoTipo {
  tipo_descripcion: string;
  tipo_id: number;
}

export interface EntidadContacto {
  entidadcontacto_id: number;
  codigo_entidad: string;
  entidad_nombre: string;
  entidad_id: number;
  cod_emp: number;
  cod_cc: number;
  nombre_emp: string;
  nombre_cc: string;
  entidadcontacto_nombre: string;
  entidadcontacto_email: string;
  entidadcontacto_telefono: string;
  cod_estado: number;
  estado_desc: string;
  data_entidad_contacto_tipo: EntidadContactoTipo[];
  cod_tratamiento: number | null;
  tratamiento_descripcion: string | null;
  cod_temperamento: number | null;
  temperamento_descripcion: string | null;
}

export interface EntidadContactoResponse {
  total_paginas: number;
  total_registros: number;
  data: EntidadContacto[];
}

export interface EntidadIdentificacion {
  entidadidentificacion_id: number;
  entidad_id: number;
  entidad_nombre: string;
  cod_identificacion: number;
  nom_identificacion: string;
  entidadidentificacion_numero: string;
  cod_estado: number;
  estado_desc: string;
  entidadidentificacion_fecha_inicio: string | null;
  entidadidentificacion_fecha_fin: string | null;
  entidadidentificacion_ruta: string | null;
}

export interface EntidadIdentificacionResponse {
  total_paginas: number;
  total_registros: number;
  data: EntidadIdentificacion[];
}

export interface EntidadRelacion {
  cod_entidadrelacion: number;
  entidad_id_1: number;
  cod_tipo_e1: number;
  tipo_descripcion_e1: string;
  entidad_nombre_1: string;
  entidad_id_2: number;
  entidad_nombre_2: string;
  cod_tipo_e2: number;
  tipo_descripcion_e2: string;
  fecha_inicial: string | null;
  cod_tipo: number;
  cod_estado: number;
}

export interface EntidadNombre {
  entidadnombre_id: number;
  entidad_id: number;
  entidad_nombre: string;
  entidadnombre_nombre: string;
  cod_tipo: number;
  tipo_descripcion: string;
  cod_pais: number;
  nombre_pais: string;
  cod_estado: number;
  estado_desc: string;
}

export interface EntidadPais {
  entidadpais_id: number;
  entidad_id: number;
  entidad_nombre: string;
  cod_pais: number;
  nombre_pais: string;
  cod_estado: number;
  estado_desc: string;
}

export interface EntidadCredito {
  entidadcredito_id: number;
  entidad_id: number;
  entidad_nombre: string;
  cod_moneda: number;
  nom_moneda: string;
  cod_emp: number;
  nombre_emp: string;
  cod_cc: number;
  nombre_cc: string;
  cod_tipo: number;
  tipo_descripcion: string;
  entidadcredito_fecha_inicio: string | null;
  entidadcredito_fecha_fin: string | null;
  entidadcredito_dias_credito: number;
  cod_estado: number;
  estado_desc: string;
}

export interface EntidadImpuesto {
  entidad_impuesto_id: number;
  entidad_id: number;
  entidad_nombre: string;
  cod_pais: number;
  nombre_pais: string;
  impuestopais_id: number;
  cod_impuesto: number;
  nom_impuesto: string;
  porcentaje_impuesto: number | null;
  aplica: boolean;
  cod_estado: number;
  estado_desc: string;
}

export interface EntidadBitacora {
  entidadbitacora_id: number;
  entidad_id: number;
  entidad_nombre: string;
  entidadbitacora_tabla: string;
  entidadbitacora_fecha: string;
  entidadbitacora_accion: string;
  data_ultimo_estado: string;
  usuario_id: number;
  usuario_nombre: string;
}

export interface EntidadConfiguracion {
  entidadconfiguracionId: string | number;
  entidadId: string | number;
  entidadNombre: string;
  configuracionId: string | number;
  configuracionDescripcion: string;
  fechaInicial: string;
  valor: string | number;
  codEstado: string | number;
  estadoDesc: string;
  codPais: string | number;
  nombrePais: string;
  porcentajeRetencion: string | number;
  cencosId: string | number;
  monedaId: string | number;
  raw: Record<string, unknown>;
}
