type JsonRecord = Record<string, unknown>;

interface ResultadoByMovers {
  success: boolean;
  cod_mensaje?: number | string;
  mensaje?: string;
  error?: string;
  detalle?: string;
  parametros_faltantes?: string[];
}

export interface MensajesByMovers {
  /** Mensaje a mostrar cuando el servicio no devuelve uno propio y la operación fue exitosa. */
  exito: string;
  /** Mensaje a mostrar cuando el servicio no devuelve uno propio y la operación falló. */
  error: string;
}

export interface OpcionesParseoByMovers {
  /**
   * Para sincronizaciones secundarias: un 2xx con un cuerpo no reconocido se
   * considera exitoso (el servicio pudo actualizar sin devolver el sobre).
   */
  tolerarFormatoDesconocido?: boolean;
}

function esRegistro(valor: unknown): valor is JsonRecord {
  return valor !== null && typeof valor === "object" && !Array.isArray(valor);
}

function esResultadoByMovers(valor: JsonRecord): valor is JsonRecord & ResultadoByMovers {
  return typeof valor.success === "boolean" || "cod_mensaje" in valor;
}

/** La respuesta puede venir directa o envuelta por el appweb (`data`). */
function buscarResultado(respuesta: unknown, profundidad = 0): ResultadoByMovers | null {
  if (!esRegistro(respuesta) || profundidad > 3) return null;
  if (esResultadoByMovers(respuesta)) {
    return {
      success: respuesta.success === true,
      ...(respuesta.cod_mensaje !== undefined && {
        cod_mensaje: respuesta.cod_mensaje as string | number,
      }),
      ...(typeof respuesta.mensaje === "string" && { mensaje: respuesta.mensaje }),
      ...(typeof respuesta.error === "string" && { error: respuesta.error }),
      ...(typeof respuesta.detalle === "string" && { detalle: respuesta.detalle }),
      ...(Array.isArray(respuesta.parametros_faltantes) && {
        parametros_faltantes: respuesta.parametros_faltantes.filter(
          (item): item is string => typeof item === "string",
        ),
      }),
    };
  }

  return buscarResultado(respuesta.data, profundidad + 1);
}

function mensajeDeError(resultado: ResultadoByMovers, mensajePorDefecto: string): string {
  const base = resultado.mensaje || resultado.error || mensajePorDefecto;
  const detalle = resultado.detalle ? ` ${resultado.detalle}` : "";
  const faltantes =
    resultado.parametros_faltantes && resultado.parametros_faltantes.length > 0
      ? ` Parámetros faltantes: ${resultado.parametros_faltantes.join(", ")}.`
      : "";
  return `${base}${detalle}${faltantes}`;
}

export function parsearRespuestaByMovers(
  respuesta: unknown,
  mensajes: MensajesByMovers,
  opciones: OpcionesParseoByMovers = {},
): string {
  const resultado = buscarResultado(respuesta);

  if (!resultado) {
    // Compatibilidad con la respuesta anterior: { status, message, data: string }.
    if (esRegistro(respuesta) && typeof respuesta.data === "string") {
      if (respuesta.status === 200 && respuesta.message === "SUCCESS") return respuesta.data;
      throw new Error(
        respuesta.data ||
          (typeof respuesta.message === "string" ? respuesta.message : "") ||
          mensajes.error,
      );
    }
    if (opciones.tolerarFormatoDesconocido) return mensajes.exito;
    throw new Error("La respuesta de byMovers no tiene el formato esperado.");
  }

  if (!resultado.success) {
    throw new Error(mensajeDeError(resultado, mensajes.error));
  }

  return resultado.mensaje?.trim() || mensajes.exito;
}
