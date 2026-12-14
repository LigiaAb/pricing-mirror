import { quitarZonaHoraria } from "@/shared/lib/date";

import type { CotizacionCabecera } from "./cabecera";
import type { Id } from "./tipos";
import { mismoId } from "./utils";

/** Conteos de las cards de resumen arriba del listado de cotizaciones (#538). */
export type ResumenCotizaciones = {
  /** Abiertas con un seguimiento pendiente programado para hoy o después. */
  enSeguimiento: number;
  /** Abiertas sin seguimiento pendiente o con el seguimiento vencido (antes de hoy). */
  sinSeguimiento: number;
  /** Cerradas como CTS (estado Confirmada). */
  confirmadas: number;
  /** Cerradas como Rechazada. */
  rechazadas: number;
  total: number;
};

type EstadosResumen = {
  CONFIRMADO: Id;
  RECHAZADO: Id;
};

/** Fecha de hoy (AAAA-MM-DD) en hora de Guatemala. */
export function hoyGuatemala(ahora = new Date()): string {
  return ahora.toLocaleDateString("en-CA", { timeZone: "America/Guatemala" });
}

/**
 * Día (AAAA-MM-DD) del seguimiento pendiente que devuelve `lista-cotizacion-cabecera`
 * (`fecha_seguimiento`). El back lo guarda en hora de Guatemala y el driver le agrega "Z".
 */
export function diaSeguimiento(cotizacion: CotizacionCabecera): string | null {
  const fecha = cotizacion["fecha_seguimiento"];
  if (typeof fecha !== "string" || fecha === "") return null;
  return quitarZonaHoraria(fecha).slice(0, 10);
}

/**
 * Cuenta las cotizaciones para las cards. Recibe la lista con los filtros del usuario
 * (sin los de Confirmados / Vencidas de la tabla). Total = suma de las cuatro.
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
    total: cotizaciones.length,
  };

  for (const cotizacion of cotizaciones) {
    if (mismoId(cotizacion.cod_estado, estados.CONFIRMADO)) {
      resumen.confirmadas += 1;
    } else if (mismoId(cotizacion.cod_estado, estados.RECHAZADO)) {
      resumen.rechazadas += 1;
    } else {
      const dia = diaSeguimiento(cotizacion);
      if (dia != null && dia >= hoy) resumen.enSeguimiento += 1;
      else resumen.sinSeguimiento += 1;
    }
  }

  return resumen;
}
