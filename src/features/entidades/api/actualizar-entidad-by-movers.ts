import type { ActualizarByMoversPayload } from "@/features/entidades/lib/by-movers-payload";
import { esProveedorByMovers } from "@/features/entidades/lib/by-movers-payload";
import type { TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { http as api } from "@/shared/api/client";
import { logger } from "@/shared/lib/logger";
import { parsearRespuestaByMovers } from "./by-movers-response";

export interface ActualizarEntidadByMoversParams {
  tipo?: TipoEntidad | undefined;
  entidadId: number | string;
  cambios: ActualizarByMoversPayload;
}

const MENSAJES = {
  exito: "Entidad actualizada correctamente en byMovers.",
  error: "No fue posible actualizar la entidad en byMovers.",
};

/**
 * Sincronización secundaria con byMovers. Cada sección envía solo los campos
 * que cambió porque el endpoint de actualización no recibe el cliente completo.
 *
 * Los shippers usan `/actualizar-proveedor-bymovers` (en byMovers son el
 * proveedor) y los clientes usan `/actualizar-cliente-bymovers`.
 *
 * Un fallo de byMovers no debe revertir ni ocultar el guardado del ERP: se
 * registra en Sentry y el flujo principal continúa.
 */
export async function actualizarEntidadByMovers({
  tipo,
  entidadId,
  cambios,
}: ActualizarEntidadByMoversParams): Promise<void> {
  const cambiosDefinidos = Object.fromEntries(
    Object.entries(cambios).filter(([, valor]) => valor !== undefined),
  ) as ActualizarByMoversPayload;
  if (Object.keys(cambiosDefinidos).length === 0) return;

  const esProveedor = esProveedorByMovers(tipo);
  const endpoint = esProveedor
    ? `/api/appweb/actualizar-proveedor-bymovers/${encodeURIComponent(String(entidadId))}`
    : `/api/appweb/actualizar-cliente-bymovers/${encodeURIComponent(String(entidadId))}`;

  try {
    const respuesta = await api.post<unknown>(endpoint, cambiosDefinidos);
    parsearRespuestaByMovers(respuesta, MENSAJES, { tolerarFormatoDesconocido: true });
  } catch (error) {
    logger.error(
      esProveedor
        ? "No se pudo actualizar el proveedor en byMovers."
        : "No se pudo actualizar el cliente en byMovers.",
      error,
      {
        entidadId,
        cambios: cambiosDefinidos,
      },
    );
  }
}
