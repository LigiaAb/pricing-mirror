import { safeString } from "@/shared/lib/text";

// ============================================================================
// VALIDADORES
// ============================================================================

function validarNumero(
  nombre: string,
  valor: unknown,
  { requerido = true }: { requerido?: boolean } = {},
): number | undefined {
  if (valor === undefined || valor === null || valor === "") {
    if (!requerido) return undefined;
    throw new Error(`'${nombre}' es obligatorio`);
  }

  const numero = Number(valor);

  if (!Number.isInteger(numero) || numero < 0 || numero > 999999) {
    throw new Error(`'${nombre}' inválido: debe ser un número entero de 1 a 6 dígitos`);
  }

  return numero;
}

function validarJsonData(json_data: unknown): string | Record<string, unknown> {
  if (json_data === undefined || json_data === null || json_data === "") {
    throw new Error("'json_data' es obligatorio");
  }

  if (typeof json_data === "string") {
    const trimmed = json_data.trim();

    if (!trimmed) {
      throw new Error("'json_data' es obligatorio");
    }

    try {
      JSON.parse(trimmed);
    } catch {
      throw new Error("'json_data' debe ser un JSON válido");
    }

    return trimmed;
  }

  if (typeof json_data !== "object") {
    throw new TypeError("'json_data' debe ser un objeto o JSON serializado válido");
  }

  return json_data as Record<string, unknown>;
}

export function validarPayloadFilaCartaInstrucciones(
  payload: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    cod_cotizacion_cabecera: validarNumero(
      "cod_cotizacion_cabecera",
      payload.cod_cotizacion_cabecera,
    ),
    cod_modulo: validarNumero("cod_modulo", payload.cod_modulo),
    cod_cc: validarNumero("cod_cc", payload.cod_cc),
    cod_empresa: validarNumero("cod_empresa", payload.cod_empresa),
  };
}

export function validarPayloadFilaCartaInstruccionesPublico(
  payload: Record<string, unknown> = {},
): Record<string, unknown> {
  const embarqueId = validarNumero("embarque_id", payload.embarque_id);
  if (!embarqueId) throw new Error("'embarque_id' debe ser mayor que cero");
  return { embarque_id: embarqueId };
}

export function validarPayloadActualizarJsonCartaInstrucciones(
  payload: Record<string, unknown> = {},
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    json_data: validarJsonData(payload.json_data),
  };

  // El borrador del cliente viaja completo en json_data_usuario (ver
  // buildCartaJson): debe pasar al POST tal cual, incluido `null` explícito
  // (limpiar el overlay tras aplicar los cambios pendientes).
  if (payload.json_data_usuario !== undefined) {
    body.json_data_usuario =
      payload.json_data_usuario === null ? null : validarJsonData(payload.json_data_usuario);
  }

  // Guardado privado: el backend resuelve la fila por cod_cotizacion_cabecera.
  const cod_cotizacion_cabecera = validarNumero(
    "cod_cotizacion_cabecera",
    payload.cod_cotizacion_cabecera,
    { requerido: false },
  );
  if (cod_cotizacion_cabecera !== undefined) {
    body.cod_cotizacion_cabecera = cod_cotizacion_cabecera;
  }

  // Flujo "Completar" público: cod_estado 83 marca la carta como completada.
  const cod_estado = validarNumero("cod_estado", payload.cod_estado, { requerido: false });
  if (cod_estado !== undefined) {
    body.cod_estado = cod_estado;
  }

  // cod_link_publico es opcional en AMBOS modos: un guardado con ese campo
  // escribe sobre OTRO link_id y el cambio nunca se refleja al releer (la
  // lectura resuelve la fila por cod_cotizacion_cabecera) — workaround
  // documentado en el plan de paridad §4.A.2.5.
  const cod_link_publico = validarNumero("cod_link_publico", payload.cod_link_publico, {
    requerido: false,
  });

  if (cod_link_publico !== undefined) {
    body.cod_link_publico = cod_link_publico;
  }

  return body;
}

export function validarPayloadGenerarLinkCartaInstrucciones(
  payload: Record<string, unknown> = {},
): Record<string, unknown> {
  const endpoint_front = safeString(payload.endpoint_front).trim();
  const url_front = safeString(payload.url_front).trim();

  if (!endpoint_front) {
    throw new Error("'endpoint_front' es obligatorio");
  }
  if (!url_front) {
    throw new Error("'url_front' es obligatorio");
  }

  const body: Record<string, unknown> = {
    entidad_id: validarNumero("entidad_id", payload.entidad_id),
    cod_cotizacion_cabecera: validarNumero(
      "cod_cotizacion_cabecera",
      payload.cod_cotizacion_cabecera,
    ),
    cod_modulo: validarNumero("cod_modulo", payload.cod_modulo),
    cod_cc: validarNumero("cod_cc", payload.cod_cc),
    cod_empresa: validarNumero("cod_empresa", payload.cod_empresa),
    endpoint_front,
    url_front,
    json_data: validarJsonData(payload.json_data),
  };

  // Regenerar link desde el detalle CTS (plan de paridad §4.A.2.9): embarque_id
  // identifica la coordinación y json_data_usuario reenvía el borrador tal cual
  // está guardado para que el nuevo link no pierda las ediciones del cliente.
  const embarque_id = validarNumero("embarque_id", payload.embarque_id, { requerido: false });
  if (embarque_id !== undefined) {
    body.embarque_id = embarque_id;
  }

  if (payload.json_data_usuario !== undefined) {
    body.json_data_usuario =
      payload.json_data_usuario === null ? null : validarJsonData(payload.json_data_usuario);
  }

  // Notificación por correo al cliente opcional (plan §7.D.5): el checkbox
  // "Enviar correo al cliente" del diálogo de Link Cliente.
  if (payload.enviar_notificacion !== undefined) {
    body.enviar_notificacion = Boolean(payload.enviar_notificacion);
  }

  return body;
}
