/* STUB del repo espejo: solo tipos para verificar pricing. NO copiar al proyecto real. */
/* Todo lo de @/shared y @/features que no tiene stub tipado arriba se trata como any. */
declare module "@/shared/*";
declare module "@/features/coordinaciones" {
  /** STUB (sin código real en el espejo): lo que importa embarques, todo `any`. */
  export type Coordinacion = any;
  export type CoordinacionCarga = any;
  export type CoordinacionDocumento = any;
  export type ResumenCoordinacionPublico = any;
  export const coordinacionesQueryOptions: any;
  export const useActualizarCoordinacionCarga: any;
  export const useActualizarCoordinacionLegs: any;
  export const useCoordinacion: any;
  export const useCoordinacionCargas: any;
  export const useCoordinacionDocumentos: any;
  export const useCoordinacionDocumentosPublico: any;
  export const useCoordinacionLegs: any;
  export const useCoordinaciones: any;
  export const useCreateCoordinacionDocumento: any;
  export const useCreateCoordinacionDocumentoPublico: any;
  export const useCreateCoordinacionFechaMov: any;
  export const useDeleteCoordinacionFechaMov: any;
  export const useEliminarCoordinacionCarga: any;
  export const useFetchCoordinacionFechaMov: any;
  export const useInsertarCoordinacionCarga: any;
  export const useInsertarCoordinacionLegs: any;
  export const useListarMasterDisponiblesCoordinacion: any;
  export const useResumenCoordinacionPublico: any;
  export const useUpdateCoordinacion: any;
  export const useUpdateCoordinacionDocumento: any;
  export const useUpdateCoordinacionDocumentoPublico: any;
  export const useUpdateCoordinacionEstado: any;
  export const useUpdateCoordinacionFechaMov: any;
}
/** STUB (sin código real en el espejo): correlativos de guías, todo `any`. */
declare module "@/features/correlativos" {
  export const useAsignarMasterCoordinacion: any;
  export const useAssignCorrelativoGuiaXCriterio: any;
  export const useFetchGuiasCoordinacion: any;
}
declare module "@/features/archivos" {
  /** STUB (sin código real en el espejo): lo que importa embarques, todo `any`. */
  export const useGuardarArchivo: any;
  export const useGuardarArchivoPublico: any;
  export const useRecuperarArchivo: any;
  export const useRecuperarArchivoPublico: any;
}
/** STUB (sin código real en el espejo): gastos de la coordinación, todo `any`. */
declare module "@/features/gastos" {
  export type CalcularTarifaParams = any;
  export type CoordinacionGasto = any;
  export type Rubro = any;
  export type RubroServicio = any;
  export const DUE_AGENT_ENTIDAD_ID: any;
  export const fetchCoordinacionGastosCriterio: any;
  export const fetchUltimaVersionCoordinacionGastos: any;
  export const mapCriteriosConValor: any;
  export const recalcularEmbarque: any;
  export const useCalcularTarifa: any;
  export const useInsertarCoordinacionGasto: any;
  export const useListarCoordinacionGastos: any;
  export const useListarCoordinacionGastosCriterio: any;
  export const useObtenerUltimaVersionCoordinacionGastos: any;
}
/**
 * STUB (sin código real en el espejo): seguimiento del tracking de embarques. El hook real
 * no recibe opciones (no admite `meta`), por eso se tipa sin parámetros.
 */
declare module "@/features/tracking-embarques/api/mutations" {
  export function useActualizarEstadoEmbKb(): import("@tanstack/react-query").UseMutationResult<
    import("@/shared/api/api-response").ApiMutationResponse,
    Error,
    Record<string, unknown>
  >;
}
declare module "@/features/wms-hn/*";
declare module "@/features/accesos/*";
// Imágenes del proyecto real (next/image-types): no están en el espejo.
declare module "@/assets/*";
