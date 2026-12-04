export const TIPO_ENTIDAD = {
  SHIPPER: "SHIPPER",
  CONSIGNATARIO: "CONSIGNATARIO",
  CARRIER: "CARRIER",
  DSV: "DSV",
  CLIENTE: "CLIENTE",
  PRE_CLIENTE: "PRE-CLIENTE",
  CLIENTE_PARA_MANIFESTAR: "CLIENTE PARA MANIFESTAR",
  PROVEEDOR: "PROVEEDOR",
  PRE_PROVEEDOR: "PRE-PROVEEDOR",
  "CLIENTE-CLIENTE": "CLIENTE-CLIENTE",
  "CLIENTE-PROVEEDOR": "CLIENTE-PROVEEDOR",
} as const;

export type TipoEntidad = (typeof TIPO_ENTIDAD)[keyof typeof TIPO_ENTIDAD];

export const TIPO_ENTIDAD_LABEL: Record<TipoEntidad, string> = {
  SHIPPER: "Shipper",
  CONSIGNATARIO: "Consignatario",
  CARRIER: "Carrier",
  DSV: "DSV",
  CLIENTE: "Cliente",
  "PRE-CLIENTE": "Pre-cliente",
  "CLIENTE PARA MANIFESTAR": "Cliente para manifestar",
  PROVEEDOR: "Proveedor",
  "PRE-PROVEEDOR": "Pre-proveedor",
  "CLIENTE-CLIENTE": "Cliente cliente",
  "CLIENTE-PROVEEDOR": "Cliente proveedor",
};

const ENTIDAD_CATEGORIA_RUTA: Record<TipoEntidad, string> = {
  SHIPPER: "/entidades/entidades/shipper",
  CONSIGNATARIO: "/entidades/entidades/consignatario",
  CARRIER: "/entidades/entidades/carrier",
  DSV: "/entidades/entidades/dsv",
  CLIENTE: "/crm/clientes/cliente",
  "PRE-CLIENTE": "/crm/clientes/pre-cliente",
  "CLIENTE PARA MANIFESTAR": "/crm/clientes/cliente-para-manifestar",
  PROVEEDOR: "/proveedores/proveedor/proveedor",
  "PRE-PROVEEDOR": "/proveedores/proveedor/pre-proveedor",
  "CLIENTE-CLIENTE": "/entidades/entidades/cliente-cliente",
  "CLIENTE-PROVEEDOR": "/entidades/entidades/cliente-proveedor",
};

// Tipos cuyas reglas de crédito/estado del legacy no aplican a Shipper/Consignatario/DSV.
export const TIPOS_SIN_FILTRO_ESTADO_POR_DEFECTO = new Set<string>(["CLIENTE", "PROVEEDOR"]);

export function rutaListaEntidades(tipo: TipoEntidad): string {
  return ENTIDAD_CATEGORIA_RUTA[tipo];
}

export function rutaDetalleEntidad(tipo: TipoEntidad, idSegmento: string): string {
  return `${rutaListaEntidades(tipo)}/${idSegmento}`;
}
