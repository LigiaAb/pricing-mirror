/* ==========================================================================
 * TIPOS DE LA VISTA GENERAL DE EMBARQUES (MAQUETA)
 *
 * Solo maquetado: estos tipos describen lo que la pantalla muestra hoy con
 * datos de ejemplo. Cuando exista la API, se reemplazan por los del backend
 * (o se adaptan en un `map` de la api), sin tocar los componentes.
 * ========================================================================== */

/** Pantallas que van a compartir esta vista (cada una ve sus pasos). */
export type PerfilEmbarque = "operaciones" | "bodegas" | "combex";

/** Nivel del puesto del usuario (PUESTO.TIPO_PUESTO_ID: 419, 420, 421). */
export type NivelPuesto = "operador" | "jefe" | "gerente";

/**
 * Lo que el usuario puede hacer en la vista general: sus perfiles (acciones
 * `permite-*` del menú; varios = ve la unión), si tiene la acción Editar y el
 * nivel de su puesto.
 */
export type AccesoEmbarque = {
  perfiles: readonly PerfilEmbarque[];
  puedeEditar: boolean;
  nivel: NivelPuesto;
};

/** Estado visual de un paso del tracking. */
export type EstadoPaso = "completado" | "actual" | "pendiente";

/** Áreas que ejecutan actividades del tracking (columna "Responsable" del Excel). */
export type ResponsableTracking = "OPS" | "Bodega" | "CBX" | "Jefe" | "Sistema";

/** Paso del tracking general (solo visual). */
export type PasoTracking = {
  id: number;
  /** Nombre corto para el círculo del tracking y la tabla. */
  corto: string;
  /** Estado consolidado (nombre completo del paso). */
  titulo: string;
  /** Alcance del paso. */
  alcance: string;
  /** Áreas con actividades en el paso. */
  responsables: readonly ResponsableTracking[];
};

/**
 * Datos de la coordinación que usa el tracking interactivo (`TrackingDetalle`).
 * Mismos nombres y tipos que `Coordinacion` del proyecto: una fila real de la
 * tabla se puede pasar tal cual.
 */
export type CoordinacionTracking = {
  coordinacion: string | number;
  cod_file: string;
  estadoId: string | number;
  seg_coord_id?: number;
  estado_id_tracking?: number;
};

/** Fila de la tabla de embarques. */
export type EmbarqueMaqueta = CoordinacionTracking & {
  codFile: string;
  id: number;
  cliente: string;
  tipoTransporte: string;
  /** Centro de costo de la coordinación: dice si es exportación o importación (#551). */
  codCc?: number | undefined;
  /** Tipo de servicio por nombre (tabla de tipos `SERVICIO`, ej. "CONSOLIDADO"). */
  servicio: string;
  origen: string;
  destino: string;
  carrier: string;
  etd: string;
  eta: string;
  /** Guía house y master (vacías hasta que se asignan). */
  hawb?: string;
  mawb?: string;
  /** Se cotizó el servicio de documentos de exportación (factura y packing list). */
  documentosExportacion?: boolean;
  estado: string;
  /** Fecha Inicio de la coordinación (columna de la lista del módulo actual). */
  fechaInicio?: string | undefined;
  /** Paso del tracking en el que va (1..6). */
  pasoActual: number;
};

/**
 * Valores de la tab Información por `key` de `shared/lib/campos-embarque.ts`
 * (mismo nombre del dato que en el módulo actual). Casillas = lista.
 */
export type ValoresEmbarque = Readonly<Record<string, string | readonly string[] | undefined>>;

/**
 * Información del embarque (tab Información), por paso de la CTS del módulo
 * actual. Producto y Rutas son listas (cada carga y cada tramo).
 */
export type InformacionEmbarque = {
  shipper: ValoresEmbarque;
  consignatario: ValoresEmbarque;
  notificacion: ValoresEmbarque;
  cargas: readonly ValoresEmbarque[];
  facturacion: ValoresEmbarque;
  detalles: ValoresEmbarque;
  /** Por `key` de `CAMPOS_FECHAS` (las que aún no hay quedan vacías). */
  fechas: ValoresEmbarque;
  rutas: readonly ValoresEmbarque[];
};

/**
 * Archivo del embarque (tab Archivos, solo consulta y descarga).
 * Se sube en la actividad que lo pide (`origen: "actividad"`) o en el
 * tracking interactivo (`origen: "tracking"`); no hay subida general.
 */
export type ArchivoEmbarque = {
  id: number;
  nombre: string;
  /** Tipo de documento (ej. "Guía aérea", "Fotografía"). */
  tipo: string;
  origen: "actividad" | "tracking";
  /** Id de la actividad (`ACTIVIDADES_TRACKING`) si `origen` es `"actividad"`. */
  actividad?: string | undefined;
  /** Paso del tracking (1..6) en que se subió. */
  paso: number;
  usuario: string;
  fecha: string;
};
