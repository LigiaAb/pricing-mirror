import { quitarZonaHoraria } from "@/shared/lib/date";

import type { CotizacionCabecera } from "./cabecera";
import type { Id } from "./tipos";
import { mismoId } from "./utils";

/** Conteos de las cards de resumen arriba del listado de cotizaciones (#538). */
export type ResumenCotizaciones = {
  /** Abiertas con un seguimiento pendiente programado para hoy o después. */
  enSeguimiento: number;
  /**
   * Abiertas sin seguimiento pendiente o con el seguimiento vencido (antes de hoy).
   * Incluye las cotizaciones en estado Vencida (ya no tienen versión válida activa).
   */
  sinSeguimiento: number;
  /** Cerradas como CTS (estado Confirmada; Finalizada cuenta igual, ya no se usa). */
  confirmadas: number;
  /** Cerradas como Rechazada. */
  rechazadas: number;
  total: number;
};

export type EstadosResumen = {
  CONFIRMADO: Id;
  RECHAZADO: Id;
  FINALIZADO: Id;
  VENCIDO: Id;
};

/** Card a la que pertenece una cotización (también el círculo de color de la tabla). */
export type SeguimientoCotizacion = "en-seguimiento" | "sin-seguimiento" | "cts" | "rechazada";

/** Fecha de hoy (AAAA-MM-DD) en hora de Guatemala. */
export function hoyGuatemala(ahora = new Date()): string {
  return ahora.toLocaleDateString("en-CA", { timeZone: "America/Guatemala" });
}

/**
 * Día (AAAA-MM-DD) del seguimiento pendiente que devuelve `lista-cotizacion-cabecera`
 * (`fecha_seguimiento`). El back lo guarda en hora de Guatemala y el driver le agrega "Z".
 */
export function diaSeguimiento(cotizacion: CotizacionCabecera): string | null {
  const fecha = cotizacion.fecha_seguimiento;
  if (typeof fecha !== "string" || fecha === "") return null;
  return quitarZonaHoraria(fecha).slice(0, 10);
}

/** Clasifica una cotización según su estado y su seguimiento pendiente. */
export function clasificarCotizacion(
  cotizacion: CotizacionCabecera,
  estados: EstadosResumen,
  hoy: string = hoyGuatemala(),
): SeguimientoCotizacion {
  const estado = cotizacion.cod_estado;
  if (mismoId(estado, estados.CONFIRMADO) || mismoId(estado, estados.FINALIZADO)) return "cts";
  if (mismoId(estado, estados.RECHAZADO)) return "rechazada";
  if (mismoId(estado, estados.VENCIDO)) return "sin-seguimiento";

  const dia = diaSeguimiento(cotizacion);
  return dia != null && dia >= hoy ? "en-seguimiento" : "sin-seguimiento";
}

/**
 * Inicio (AAAA-MM-DD) del periodo de las cards: el mismo día del mes anterior a `hoy`.
 * Si ese día no existe (ej. 31/03 → febrero), se usa el último día de ese mes.
 */
export function inicioUltimoMes(hoy: string): string {
  const [anio = 0, mes = 1, dia = 1] = hoy.split("-").map(Number);
  const anioInicio = mes === 1 ? anio - 1 : anio;
  const mesInicio = mes === 1 ? 12 : mes - 1;
  const ultimoDia = new Date(Date.UTC(anioInicio, mesInicio, 0)).getUTCDate();
  const diaInicio = Math.min(dia, ultimoDia);
  return `${anioInicio}-${String(mesInicio).padStart(2, "0")}-${String(diaInicio).padStart(2, "0")}`;
}

/** Día (AAAA-MM-DD) de creación de la cotización (`fecha_creacion`), en hora de Guatemala. */
export function diaCreacion(cotizacion: CotizacionCabecera): string | null {
  const fecha = cotizacion["fecha_creacion"];
  if (fecha instanceof Date) return Number.isNaN(fecha.getTime()) ? null : hoyGuatemala(fecha);
  if (typeof fecha !== "string" || fecha === "") return null;
  return quitarZonaHoraria(fecha).slice(0, 10);
}

/**
 * Cuenta las cotizaciones para las cards. Recibe la lista con los filtros del usuario
 * (sin los de Confirmados / Vencidas de la tabla). Solo cuenta las creadas en el último mes
 * (desde el mismo día del mes anterior hasta hoy), no el histórico. Total = suma de las cuatro.
 */
export function resumirCotizaciones(
  cotizaciones: readonly CotizacionCabecera[],
  estados: EstadosResumen,
  hoy: string = hoyGuatemala(),
): ResumenCotizaciones {
  const resumen: ResumenCotizaciones = {
    enSeguimiento: 0,
    sinSeguimiento: 0,
    confirmadas: 0,
    rechazadas: 0,
    total: 0,
  };
  const desde = inicioUltimoMes(hoy);

  for (const cotizacion of cotizaciones) {
    const creada = diaCreacion(cotizacion);
    if (creada == null || creada < desde) continue;
    resumen.total += 1;
    const clase = clasificarCotizacion(cotizacion, estados, hoy);
    if (clase === "cts") resumen.confirmadas += 1;
    else if (clase === "rechazada") resumen.rechazadas += 1;
    else if (clase === "en-seguimiento") resumen.enSeguimiento += 1;
    else resumen.sinSeguimiento += 1;
  }

  return resumen;
}
