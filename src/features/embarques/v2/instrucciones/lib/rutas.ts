/* ==========================================================================
 * RUTAS DEL EMBARQUE: TRAMOS ↔ FILAS
 *
 * Los tramos del embarque son los de la cotización: al crear la coordinación el
 * back copia los legs del Scalling de la versión activa (`COTIZACION_LEGS` →
 * `COORDINACION_LEGS`, `copiar_datos_cotizacion_embarque`). Se leen y guardan
 * con los mismos hooks que `RutasSection` del módulo actual
 * (`useCoordinacionLegs`: la API de las rutas ya migradas al embarque),
 * insertar / actualizar. Lo usan Reserva (operaciones), Despacho de salida
 * (combex) y la vista general; la carta del operador ya no muestra Rutas (#554).
 * ========================================================================== */

type JsonRecord = Record<string, unknown>;

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor);

/** Primer valor no vacío, como texto. */
function primero(...valores: unknown[]): string {
  for (const valor of valores) {
    if (valor !== undefined && valor !== null && valor !== "") return String(valor);
  }
  return "";
}

/** Claves de `CAMPOS_RUTA` (ids de catálogo y vuelo). */
export type ValoresRuta = Record<string, string>;

export type FilaRuta = {
  /** `embLegsId`; `null` si aún no existe en el embarque (tramo de la cotización). */
  id: string | null;
  valores: ValoresRuta;
  /** Nombres que trae el registro (por si el catálogo aún no carga). */
  nombres: ValoresRuta;
};

/** Un tramo guardado (`lista-coordinacion-legs`) → fila. */
function filaDeLeg(leg: JsonRecord): FilaRuta {
  return {
    id: primero(leg.embLegsId, leg.emb_legs_id) || null,
    valores: {
      codEntidadProv: primero(leg.codEntidadProv, leg.entidadIdProvTrans),
      codPaisOrigen: primero(leg.codPaisOrigen, leg.paisIdOrigen),
      puertoIdOrigen: primero(leg.puntoenlaceIdOrigen, leg.puertoIdOrigen),
      codPaisDestino: primero(leg.codPaisDestino, leg.paisIdDestino),
      puertoIdDestino: primero(leg.puntoenlaceIdDestino, leg.puertoIdDestino),
      flightNumber: primero(leg.flightNumber, leg.flight_number),
    },
    nombres: {
      codEntidadProv: texto(leg.entidadNombreProv),
      codPaisOrigen: texto(leg.nombrePaisOrigen),
      puertoIdOrigen: texto(leg.puntoenlaceNombreOrigen),
      codPaisDestino: texto(leg.nombrePaisDestino),
      puertoIdDestino: primero(leg.puntoenlaceNombreDestino, leg.puntoenlaceNombreeDestino),
    },
  };
}

/** Tramos migrados al embarque (`lista-coordinacion-legs`), en orden. */
export function filasRutas(legs: readonly JsonRecord[]): FilaRuta[] {
  return [...legs].sort((a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0)).map(filaDeLeg);
}

const decimal = (valor: unknown): number => {
  const numero = Number(valor);
  return Number.isFinite(numero) ? Number(numero.toFixed(2)) : 0;
};

/**
 * Fila editada → payload de insertar / actualizar tramo (`buildPayload` de
 * `RutasSection` del módulo actual). Conserva lo del tramo guardado que la tabla
 * no edita (fechas, costos, estado).
 */
export function payloadRuta(
  valores: ValoresRuta,
  { id, guardado, orden }: { id: string | null; guardado: JsonRecord; orden: number },
  coordinacion: JsonRecord,
): JsonRecord {
  return {
    embarque_id: coordinacion.embarqueId,
    ...(id == null ? {} : { emb_legs_id: id }),
    cod_file: primero(guardado.codFile, guardado.cod_file, coordinacion.cod_file),
    cod_tipo_transporte: primero(coordinacion.tipo_id_embarque, guardado.codTipoTransporte),
    cod_entidad_prov: valores.codEntidadProv || 1,
    cod_pais_origen: valores.codPaisOrigen,
    cod_pais_destino: valores.codPaisDestino,
    puerto_id_origen: valores.puertoIdOrigen,
    puerto_id_destino: valores.puertoIdDestino,
    cod_servicio: primero(guardado.codServicio, coordinacion.id_servicio) || 1,
    cod_tipo_carga: primero(coordinacion.tipo_id_carga, guardado.codTipoCarga),
    estado_cod: primero(guardado.estadoCod, guardado.estado_cod) || "1",
    orden,
    flight_number: valores.flightNumber ?? "",
    url_documento_soporte: texto(guardado.urlDocumentoSoporte),
    fecha_salida: guardado.fechaSalida ?? guardado.fecha_salida ?? null,
    fecha_llegada: guardado.fechaLlegada ?? guardado.fecha_llegada ?? null,
    costo_estimado: decimal(guardado.costoEstimado),
    costo_real: decimal(guardado.costoReal),
  };
}
