import { z } from "zod";

import { http } from "@/shared/api/client";
import { zId } from "@/shared/lib/zod-scalars";

import type { Id } from "../lib/tipos";

const spotInsertadoSchema = z
  .object({
    cod_tarifa_spot: zId,
  })
  .passthrough();

export type InsertarSpotPayload = {
  venta?: unknown;
  flete?: string | number | null;
  /** `TARIFASPOT_FLETE_ORIGINAL`: total original del flete (al rechazar, el back lo restaura). */
  flete_original?: unknown;
  costo?: unknown;

  url_documento: null;

  cod_usuario_tarifaspot: Id | null;

  cod_usuario_autoriza_tarifaspot: null;

  cod_estado: Id;

  venta_original: unknown;
  costo_original: unknown;

  reason_code: Id | null;

  /*
   * El backend actualmente recibe
   * este nombre escrito así.
   */
  jusificacion: string;

  cod_cotizaciondetalle: Id;

  /** `RUBRO_ID`: omitir o `null` para el spot de flete. */
  cod_rubro?: Id | null | undefined;
};

export async function insertarTarifaSpot(payload: InsertarSpotPayload) {
  const response = await http.post<unknown>("/api/appweb/insertar-tarifa-spot", payload);
  const source =
    response && typeof response === "object" && "data" in response ? response.data : response;

  // El back responde 200 con `success: false` si el insert falla: se corta el guardado.
  if (source && typeof source === "object" && "success" in source && source.success === false) {
    const detalle = "error" in source ? source.error : "mensaje" in source ? source.mensaje : null;
    throw new Error(`No se pudo guardar la tarifa Spot${detalle ? `: ${String(detalle)}` : "."}`);
  }

  return spotInsertadoSchema.parse(source).cod_tarifa_spot;
}

/** Deshace un Spot insertado cuando falla el guardado de la versión. */
export async function eliminarTarifaSpot(codTarifaSpot: Id) {
  await http.post("/api/appweb/eliminar-tarifa-spot", { cod_tarifa_spot: codTarifaSpot });
}

export async function cargarArchivoTarifaSpot({
  codTarifaSpot,
  archivo,
}: {
  codTarifaSpot: Id;
  archivo: File;
}) {
  const formData = new FormData();

  formData.append("cod_tarifa_spot", String(codTarifaSpot));

  formData.append("archivo", archivo);

  await http.post("/api/appweb/cargar-archivo-tarifa-spot", formData);
}
