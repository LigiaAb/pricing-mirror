import { TIPO_ENTIDAD, type TipoEntidad } from "@/features/entidades/lib/entidad-tipos";

/** Estados del catálogo "ENTIDAD PAIS ESTADOS" (cod_tipo 22) que recorre el proceso. */
export const ESTADO_PAIS = {
  INGRESADO: 11,
  PENDIENTE_AUTORIZACION: 12,
  PENDIENTE_VALIDACION: 14,
  FINALIZADO: 16,
} as const;

const TIPOS_CON_PROCESO = new Set<TipoEntidad>([
  TIPO_ENTIDAD.PRE_CLIENTE,
  TIPO_ENTIDAD.CLIENTE_PARA_MANIFESTAR,
]);

export type TipoConProcesoPais =
  | typeof TIPO_ENTIDAD.PRE_CLIENTE
  | typeof TIPO_ENTIDAD.CLIENTE_PARA_MANIFESTAR;

/** Solo pre-cliente y cliente para manifestar pasan cada país por el proceso de estados. */
export function tieneProcesoPais(tipo: TipoEntidad | undefined): tipo is TipoConProcesoPais {
  return tipo != null && TIPOS_CON_PROCESO.has(tipo);
}

/** El backend manda los estados siguientes como arreglo de Postgres: "{12,14}". */
export function parsearEstadosSiguientes(valor: string | null | undefined): number[] {
  if (!valor) return [];
  return valor
    .replace(/[{}]/g, "")
    .split(",")
    .map((codigo) => Number(codigo.trim()))
    .filter((codigo) => Number.isFinite(codigo) && codigo > 0);
}

interface ReglasAvance {
  estadoActual: number | undefined;
  /** `null` mientras no se conoce la verificación de identificaciones. */
  identificacionesPendientes: number | null;
  puedeValidar: boolean;
}

/**
 * Reglas del legacy para habilitar el paso a un estado:
 * - Pendiente autorización: siempre (el legacy dejó la acción "autorizar" abierta a todos).
 * - Pendiente validación: se permite después de autorizar el país. Si se intenta
 *   llegar desde otra etapa y no hay identificaciones pendientes, exige el
 *   permiso "validar".
 * - Cualquier otro: permitido.
 */
export function puedeAvanzarA(destino: number, reglas: ReglasAvance): boolean {
  if (destino === ESTADO_PAIS.PENDIENTE_VALIDACION) {
    if (reglas.estadoActual === ESTADO_PAIS.PENDIENTE_AUTORIZACION) return true;
    return reglas.identificacionesPendientes === 0 && reglas.puedeValidar;
  }
  return true;
}
