// ============================================================================
// VALIDADORES
// ============================================================================

export {
  validarPayloadActualizarJsonCartaInstrucciones,
  validarPayloadGenerarLinkCartaInstrucciones,
} from "./api/validadores";

// ============================================================================
// EXTRACTORES
// ============================================================================

export {
  extraerCodEstadoCartaInstrucciones,
  extraerJsonCartaInstrucciones,
} from "./api/extractores";

// ============================================================================
// FUNCIONES ASYNC
// ============================================================================

export {
  actualizarJsonCartaInstruccionesPrivado,
  recuperarFilaCartaInstruccionesPrivado,
} from "./api/mutations";

// ============================================================================
// HOOKS
// ============================================================================

export {
  useActualizarJsonCartaInstruccionesPrivado,
  useActualizarJsonCartaInstruccionesPublico,
  useCartaInstruccionesData,
  useGenerarLinkCartaInstruccionesPrivado,
} from "./hooks/use-carta-instrucciones";

// ============================================================================
// MODELO DE CARTA (lib) — payload canónico y constructores de display
// ============================================================================

export {
  construirEntidadesPublicas,
  construirFacturacionPublica,
  construirNotificacionesPublica,
  type EntidadesPublicas,
} from "./lib/carta-display";
export { construirInfoCoordinacionPublica } from "./lib/carta-info-coordinacion";
export {
  buildCartaJson,
  buildFacturacionMods,
  extraerCamposModificados,
  extraerCodigoIncoterm,
  obtenerTexto,
  resolveEntidadId,
} from "./lib/carta-model";

export {
  buildEntidadRelacionadaSlim,
  ENTIDAD_REL_FIELD_MAP,
  getEntidadRelSource,
  normalizeKeys,
} from "./lib/entidad-relacionada";
