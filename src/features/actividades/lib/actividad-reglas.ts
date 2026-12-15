const TIPOS_ACTIVIDAD_INMEDIATA = [34, 35, 36, 37, 38, 55, 56, 57, 58, 59] as const;
const TIPOS_RESULTADO_CIERRE_COTIZACION = [67, 68, 289] as const;
const ESTADO_ACTIVIDAD_EN_PROCESO = 23;
const ESTADO_ACTIVIDAD_FINALIZADA = 24;

export function fechaActividadValida(
  fecha: string,
  diasCreacion: number,
  ahora = new Date(),
): boolean {
  const programada = new Date(fecha);
  if (Number.isNaN(programada.getTime())) return false;
  const limite = new Date(ahora);
  limite.setDate(limite.getDate() - diasCreacion);
  return programada >= limite;
}

/** Día local `YYYY-MM-DD` de una fecha. */
function diaIso(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/**
 * Último día (`YYYY-MM-DD`) para registrar el resultado: día programado + días de cierre del tipo
 * (CONFIGURACION_ACTIVIDAD). `null` si no hay plazo (sin fecha o días en 0), igual que el back.
 */
export function fechaLimiteCierre(fechaProgramada: string, diasCierre: number): string | null {
  const dia = /^\d{4}-\d{2}-\d{2}/.exec(fechaProgramada)?.[0];
  if (!dia || diasCierre <= 0) return null;
  const limite = new Date(`${dia}T00:00:00`);
  if (Number.isNaN(limite.getTime())) return null;
  limite.setDate(limite.getDate() + diasCierre);
  return diaIso(limite);
}

/** `true` si ya pasó el último día para cerrar la actividad. */
export function plazoCierreVencido(limite: string | null, ahora = new Date()): boolean {
  return limite !== null && diaIso(ahora) > limite;
}

export function estadoInicialActividad(codTipo: string | number): number {
  return TIPOS_ACTIVIDAD_INMEDIATA.includes(Number(codTipo) as never)
    ? ESTADO_ACTIVIDAD_FINALIZADA
    : ESTADO_ACTIVIDAD_EN_PROCESO;
}

export function resultadoCierraCotizacion(codTipoResultado: string | number): boolean {
  return TIPOS_RESULTADO_CIERRE_COTIZACION.includes(Number(codTipoResultado) as never);
}
