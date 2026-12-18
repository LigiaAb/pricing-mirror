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
 * Cuenta las cotizaciones para las cards. Recibe la lista con los filtros del sheet y el
 * usuario (sin los de Confirmados / Vencidas de la tabla). Sin periodo: cuenta todas las que
 * devuelve la consulta (el periodo se definirá después). Total = suma de las cuatro.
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

  for (const cotizacion of cotizaciones) {
    resumen.total += 1;
    const clase = clasificarCotizacion(cotizacion, estados, hoy);
    if (clase === "cts") resumen.confirmadas += 1;
    else if (clase === "rechazada") resumen.rechazadas += 1;
    else if (clase === "en-seguimiento") resumen.enSeguimiento += 1;
    else resumen.sinSeguimiento += 1;
  }

  return resumen;
}
