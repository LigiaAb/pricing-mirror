/**
 * Info de la coordinación para la cabecera de la vista pública: resuelve país,
 * cliente y puntos de enlace con precedencia cotización → carta → embarque.
 * Ver carta-model.ts para la nota sobre grafías mixtas del JSON persistido.
 */

import { asRecord, type JsonRecord, obtenerTexto } from "./carta-model";

export function construirInfoCoordinacionPublica(
  embarqueData: JsonRecord = {},
  jsonCarta: JsonRecord = {},
): JsonRecord {
  const lc = asRecord(jsonCarta["lista-coordinacion"]);
  const datosAdicionales = asRecord(jsonCarta.datosAdicionales ?? lc.datosAdicionales);
  const datosCotizacion = asRecord(
    datosAdicionales.datosCompletosCotizacion ?? lc.datosCompletosCotizacion,
  );

  return {
    ...embarqueData,
    cod_file: obtenerTexto(lc.cod_file, lc.COD_FILE, embarqueData.cod_file, embarqueData.codFile),
    // nombre_pais_*: texto legible del país. NO se incluyen las variantes
    // "pais_origen"/"PAIS_ORIGEN" porque en la fila cruda ese campo puede
    // contener el ID numérico del país; usar pais_id_* (abajo) para resolver
    // el nombre real contra el catálogo de países.
    nombre_pais_origen: obtenerTexto(
      asRecord(datosCotizacion.origen).nombre_pais_origen,
      lc.nombre_pais_origen,
      lc.NOMBRE_PAIS_ORIGEN,
      datosAdicionales.paisOrigen,
      embarqueData.nombre_pais_origen,
    ),
    nombre_pais_destino: obtenerTexto(
      asRecord(datosCotizacion.destino).nombre_pais_destino,
      lc.nombre_pais_destino,
      lc.NOMBRE_PAIS_DESTINO,
      datosAdicionales.paisDestino,
      embarqueData.nombre_pais_destino,
    ),
    pais_id_origen:
      lc.pais_id_origen ??
      lc.PAIS_ID_ORIGEN ??
      lc.cod_pais_origen ??
      lc.COD_PAIS_ORIGEN ??
      embarqueData.pais_id_origen ??
      embarqueData.PAIS_ID_ORIGEN ??
      null,
    pais_id_destino:
      lc.pais_id_destino ??
      lc.PAIS_ID_DESTINO ??
      lc.cod_pais_destino ??
      lc.COD_PAIS_DESTINO ??
      embarqueData.pais_id_destino ??
      embarqueData.PAIS_ID_DESTINO ??
      null,
    entidad_nombre: obtenerTexto(
      asRecord(datosCotizacion.cliente).nombre_cliente,
      datosAdicionales.nombreEntidad,
      lc.entidad_nombre,
      lc.ENTIDAD_NOMBRE,
      lc.cliente,
      lc.CLIENTE,
      embarqueData.entidad_nombre,
      embarqueData.cliente,
    ),
    puntoenlace_nombre_origen: obtenerTexto(
      asRecord(datosCotizacion.origen).nombre_puntoenlace_origen,
      datosAdicionales.sitioRecoleccion,
      lc.puntoenlace_nombre_origen,
      lc.PUNTOENLACE_NOMBRE_ORIGEN,
      embarqueData.puntoenlace_nombre_origen,
      embarqueData.puntoEnlaceOrigen,
    ),
    puntoenlace_nombree_destino: obtenerTexto(
      asRecord(datosCotizacion.destino).nombre_puntoenlace_destino,
      datosAdicionales.ciudadDestino,
      lc.puntoenlace_nombree_destino,
      lc.PUNTOENLACE_NOMBREE_DESTINO,
      lc.puntoenlace_nombre_destino,
      lc.PUNTOENLACE_NOMBRE_DESTINO,
      embarqueData.puntoenlace_nombree_destino,
      embarqueData.puntoEnlaceDestino,
    ),
    observaciones: obtenerTexto(embarqueData.observaciones),
  };
}
