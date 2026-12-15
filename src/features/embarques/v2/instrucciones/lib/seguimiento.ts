/**
 * Seguimiento del embarque (área Seguimiento del operador): lo mismo que
 * `SeguimientoSection` del módulo actual, sin React (se prueba con node).
 */

/** Asunto de la actividad: el historial la reconoce por «[embarque]». */
export function asuntoSeguimiento(embarqueId: number): string {
  return `Coordinación: [${embarqueId}]`;
}

/** La actividad es del embarque: su asunto trae «[embarque]» o trae su `embarque_id`. */
export function esDelEmbarque(
  actividad: { asunto: string } & Readonly<Record<string, unknown>>,
  embarqueId: number,
): boolean {
  const id = String(embarqueId);
  const propio = actividad.embarque_id ?? actividad.EMBARQUE_ID ?? actividad.embarqueId;
  return actividad.asunto.includes(`[${id}]`) || (propio != null && String(propio) === id);
}

/**
 * Fecha del campo (`yyyy-MM-ddTHH:mm:ss` o `yyyy-MM-dd`) a las 00:00 en hora de Guatemala y sin
 * zona, como crear actividad: `ACTIVIDAD_FECHA_PROGRAMACION` se guarda tal como llega (el módulo
 * actual manda un ISO en UTC y quedaba a las 06:00). Vacía → "".
 */
export function fechaSeguimiento(valor: string | undefined): string {
  const dia = (valor ?? "").slice(0, 10);
  return dia === "" ? "" : `${dia}T00:00:00`;
}

/** Nombres con que llega cada dato en la coordinación (los mismos que lee el módulo actual). */
const ALIAS = {
  empresa: ["empresa_id", "EMPRESA_ID", "empresaId", "cod_empresa"],
  centroCosto: [
    "cencos_id",
    "CENCOS_ID",
    "cencosId",
    "cencod_id",
    "CENCOD_ID",
    "cencodId",
    "centroId",
    "centro_id",
    "cod_cc",
    "COD_CC",
  ],
} as const;

/** Empresa o centro de costo de la coordinación (`null` si no viene). */
export function campoEmbarque(embarque: unknown, campo: keyof typeof ALIAS): unknown {
  if (embarque == null || typeof embarque !== "object") return null;
  const datos = embarque as Readonly<Record<string, unknown>>;
  for (const alias of ALIAS[campo]) {
    const valor = datos[alias];
    if (valor != null) return valor;
  }
  return null;
}
