// ============================================================================
// EXTRACTORES
// ============================================================================

function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return Boolean(valor) && typeof valor === "object" && !Array.isArray(valor);
}

function extraerPrimerObjeto(valor: unknown): Record<string, unknown> | null {
  if (Array.isArray(valor)) {
    return valor.find(esObjetoPlano) ?? null;
  }
  return esObjetoPlano(valor) ? valor : null;
}

function parsearJsonSerializado(valor: unknown): unknown {
  if (valor == null || valor === "") {
    return null;
  }

  if (esObjetoPlano(valor) || Array.isArray(valor)) {
    return valor;
  }

  if (typeof valor !== "string") {
    return null;
  }

  let actual = valor.trim();

  if (!actual) {
    return null;
  }

  for (let intento = 0; intento < 3; intento++) {
    try {
      const parseado = JSON.parse(actual);

      if (typeof parseado === "string") {
        actual = parseado.trim();
        continue;
      }

      return parseado;
    } catch {
      return null;
    }
  }

  return null;
}

export function extraerFilaCartaInstrucciones(
  response: Record<string, unknown> = {},
): Record<string, unknown> | null {
  const candidatos = [
    (response?.data as Record<string, unknown>)?.data,
    (response?.data as Record<string, unknown>)?.fila,
    (response?.data as Record<string, unknown>)?.row,
    (response?.data as Record<string, unknown>)?.resultado,
    response?.data,
    response?.fila,
    response?.row,
    response?.resultado,
    response,
  ];

  for (const candidato of candidatos) {
    const fila = extraerPrimerObjeto(candidato);

    if (fila) {
      return fila;
    }
  }

  return null;
}

function normalizarPropiedadConsign(json: Record<string, unknown>): void {
  const secciones = json.secciones as Record<string, unknown> | undefined;
  const entidades = secciones?.entidades as Record<string, unknown> | undefined;
  if (entidades && "consign" in entidades) {
    entidades.consignatario = entidades.consign;
    delete entidades.consign;
  }
}

/** Formato anterior de json_data_usuario: claves carta_* directamente en la raíz. */
function mergearFormatoAnterior(
  jsonUsuario: Record<string, unknown>,
  lc: Record<string, unknown>,
): void {
  for (const [key, value] of Object.entries(jsonUsuario)) {
    if (key.startsWith("carta_")) lc[key] = value;
  }
}

function mergearFormatoNuevo(
  nuevoJsonData: Record<string, unknown>,
  json: Record<string, unknown>,
  lc: Record<string, unknown>,
): void {
  const lcCambios = nuevoJsonData["lista-coordinacion"];
  if (esObjetoPlano(lcCambios)) {
    Object.assign(lc, lcCambios);
  }
  const cargasCambios = nuevoJsonData["lista-coordinacion-carga"];
  if (Array.isArray(cargasCambios)) {
    json["lista-coordinacion-carga"] = cargasCambios;
  }
  const fechasCambios = nuevoJsonData["lista-coordinacion-fecha-mov"];
  if (Array.isArray(fechasCambios)) {
    json["lista-coordinacion-fecha-mov"] = fechasCambios;
  }
}

/**
 * El backend devuelve dos formas de json_data según el estado de la fila: una
 * carta ya completada trae "lista-coordinacion", mientras que una carta en
 * curso trae el snapshot vivo de la coordinación ("coordinacion" y
 * "listar-coordinacion-fecha-mov"). Se normaliza a la forma de carta porque
 * "lista-coordinacion" es el contenedor donde se fusionan las secciones
 * carta_* del borrador: sin esto el merge abortaba y el asesor no veía nada de
 * lo que el cliente llevaba escrito hasta que pulsara "Completar".
 */
function normalizarSnapshotVivo(json: Record<string, unknown>): void {
  if (!esObjetoPlano(json["lista-coordinacion"])) {
    const coordinacion = json.coordinacion;
    json["lista-coordinacion"] = esObjetoPlano(coordinacion) ? { ...coordinacion } : {};
  }
  const fechas = json["listar-coordinacion-fecha-mov"];
  if (!Array.isArray(json["lista-coordinacion-fecha-mov"]) && Array.isArray(fechas)) {
    json["lista-coordinacion-fecha-mov"] = fechas;
  }
}

/**
 * Fusiona json_data_usuario (borrador del cliente) sobre json_data. Soporta el
 * formato anterior (carta_* en la raíz) y el nuevo que escribe buildCartaJson
 * ("lista-coordinacion"/"lista-coordinacion-carga"/… en la raíz o anidados bajo
 * `json_data`). Sin este merge, los cambios recién guardados (p.ej.
 * entidad_id_shipper al vincular una entidad nueva) no se reflejaban al recargar.
 */
function mergearJsonDataUsuario(
  fila: Record<string, unknown>,
  json: Record<string, unknown>,
): void {
  const rawUsuario = fila.json_data_usuario ?? fila.JSON_DATA_USUARIO ?? fila.jsonDataUsuario;
  const jsonUsuario = parsearJsonSerializado(rawUsuario);
  if (!esObjetoPlano(jsonUsuario)) return;

  const lc = json["lista-coordinacion"];
  if (!esObjetoPlano(lc)) return;

  mergearFormatoAnterior(jsonUsuario, lc);
  mergearFormatoNuevo(jsonUsuario, json, lc);
  const nuevoJsonData = jsonUsuario.json_data;
  if (esObjetoPlano(nuevoJsonData)) {
    mergearFormatoNuevo(nuevoJsonData, json, lc);
  }
  const entidadRelacionada = jsonUsuario["recuperar-datos-entidad-relacionada"];
  if (entidadRelacionada != null) {
    json["recuperar-datos-entidad-relacionada"] = entidadRelacionada;
  }
}

export function extraerJsonCartaInstrucciones(
  response: unknown = {},
): Record<string, unknown> | null {
  const fila = extraerFilaCartaInstrucciones(response as Record<string, unknown>);

  if (!fila) {
    return null;
  }

  const candidatos = [
    fila?.json_data,
    fila?.JSON_DATA,
    fila?.jsonData,
    (fila?.data as Record<string, unknown>)?.json_data,
    (fila?.data as Record<string, unknown>)?.JSON_DATA,
    fila?.data,
  ];

  for (const candidato of candidatos) {
    const json = parsearJsonSerializado(candidato);

    if (json && typeof json === "object") {
      const jsonObj = json as Record<string, unknown>;
      normalizarPropiedadConsign(jsonObj);
      normalizarSnapshotVivo(jsonObj);
      mergearJsonDataUsuario(fila, jsonObj);
      return jsonObj;
    }
  }

  return null;
}

/**
 * Extrae el `cod_estado` de la fila de carta de instrucciones, normalizando
 * el casing del backend en la capa API (los componentes nunca ven COD_ESTADO).
 */
export function extraerCodEstadoCartaInstrucciones(response: unknown = {}): number | null {
  const fila = extraerFilaCartaInstrucciones(response as Record<string, unknown>);
  const codEstado = fila?.cod_estado ?? fila?.COD_ESTADO;

  if (codEstado === null || codEstado === undefined || codEstado === "") {
    return null;
  }

  const numero = Number(codEstado);
  return Number.isFinite(numero) ? numero : null;
}
