/**
 * Modelo compartido de la "carta de instrucciones".
 *
 * Única fuente de verdad para construir el payload canónico
 * `{ json_data, json_data_usuario }` que las vistas pública (cliente) y
 * privada (asesor) escriben de forma idéntica, y para extraer los cambios
 * reales de los formularios (`_modificados`).
 *
 * Las claves con grafías mixtas (snake_case / camelCase / MAYÚSCULAS) son
 * parte del dato persistido en `json_data` (filas crudas del backend
 * guardadas tal cual): leer ambas grafías aquí es comportamiento del modelo,
 * no un fallback de casing de UI.
 */

export type JsonRecord = Record<string, unknown>;

export function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as JsonRecord) : {};
}

/** Primer valor no vacío convertido a string, o "" si ninguno aplica. */
export function obtenerTexto(...valores: unknown[]): string {
  for (const valor of valores) {
    if (valor !== undefined && valor !== null && valor !== "") return String(valor);
  }
  return "";
}

/** Extrae el código de 3 letras de un texto de incoterm ("FOB (FREE ON BOARD)…" → "FOB"). */
export function extraerCodigoIncoterm(text: unknown): string {
  if (text === undefined || text === null || text === "") return "";
  const str = String(text).trim();
  const m = /^([A-Za-z]{3})/.exec(str);
  return m?.[1] ? m[1].toUpperCase() : (str.split(/\s+/)[0] ?? "");
}

export interface CamposModificados extends JsonRecord {
  _modificados: string[];
}

/**
 * De un objeto de formulario `{ _modificados: [...], campoA, campoB }` extrae
 * solo los campos realmente modificados. Devuelve null si no hubo cambios.
 */
export function extraerCamposModificados(values: JsonRecord = {}): CamposModificados | null {
  const campos = Array.isArray(values._modificados) ? (values._modificados as string[]) : [];
  if (campos.length === 0) return null;
  const out: CamposModificados = { _modificados: campos };
  for (const campo of campos) {
    if (Object.hasOwn(values, campo)) out[campo] = values[campo];
  }
  return out;
}

/**
 * Combina los cambios de cliente/detalles de facturación en un único objeto
 * (mismo shape que espera el display `carta_facturacion`), o null sin cambios.
 */
export function buildFacturacionMods(
  clienteMods: JsonRecord | null,
  detallesMods: JsonRecord | null,
): JsonRecord | null {
  if (!clienteMods && !detallesMods) return null;
  return {
    ...(clienteMods ? { cliente: clienteMods } : {}),
    ...(detallesMods ? { detalles: detallesMods } : {}),
  };
}

export type RolEntidad = "shipper" | "consignatario";

/**
 * Resuelve el entidad_id (shipper|consignatario) que debe mostrar el select:
 * prioriza la última selección guardada del cliente (`entidad_id_*` en la
 * carta), cae al original de la coordinación (admite ambas grafías).
 */
export function resolveEntidadId(
  jsonCarta: JsonRecord = {},
  listaCoordinacion: JsonRecord = {},
  rol: RolEntidad = "shipper",
): unknown {
  const lc = asRecord(jsonCarta["lista-coordinacion"]);
  if (rol === "consignatario") {
    return (
      lc.entidad_id_consignatario ??
      lc.entidadIdConsignatario ??
      listaCoordinacion.entidadIdConsignatario ??
      listaCoordinacion.entidad_id_consignatario ??
      null
    );
  }
  return (
    lc.entidad_id_shipper ??
    lc.entidadIdShipper ??
    listaCoordinacion.entidadIdShipper ??
    listaCoordinacion.entidad_id_shipper ??
    null
  );
}

/**
 * `explicito` = true cuando la sección trae "entidad_id" dentro de
 * `_modificados`: el cliente lo cambió a propósito, incluso si el nuevo valor
 * es "" (entidad recién creada vía "Nuevo", sin entidad_id todavía). Sin este
 * caso, una selección vacía nunca se persistía en
 * `lista-coordinacion.entidad_id_*` y el selector volvía a mostrar la entidad
 * anterior tras recargar.
 */
function idCambio(selected: unknown, original: unknown, explicito = false): boolean {
  if (explicito) return String(selected ?? "") !== String(original ?? "");
  return (
    selected !== undefined &&
    selected !== null &&
    selected !== "" &&
    String(selected) !== String(original ?? "")
  );
}

function unionListas(a: unknown, b: unknown): string[] {
  const listaA = Array.isArray(a) ? (a as string[]) : [];
  const listaB = Array.isArray(b) ? (b as string[]) : [];
  return Array.from(new Set([...listaA, ...listaB]));
}

interface SeccionesMods {
  shipperMods?: JsonRecord | null;
  consignatarioMods?: JsonRecord | null;
  facturacionMods?: JsonRecord | null;
  notificacionesMods?: JsonRecord | null;
  fechasMods?: JsonRecord | null;
  documentosMods?: JsonRecord | null;
  cargas?: JsonRecord[];
  cargasChanged?: boolean;
}

const SECCIONES_BASE = [
  "carta_shipper",
  "carta_consignatario",
  "carta_facturacion",
  "carta_notificaciones",
  "carta_fechas",
  "carta_documentos",
] as const;

function construirSeccionesBase(prevLc: JsonRecord, secciones: SeccionesMods): JsonRecord {
  const lc: JsonRecord = {};

  for (const key of SECCIONES_BASE) {
    if (prevLc[key]) lc[key] = prevLc[key];
  }

  const seccionesMod: Record<string, JsonRecord | null | undefined> = {
    carta_shipper: secciones.shipperMods,
    carta_consignatario: secciones.consignatarioMods,
    carta_facturacion: secciones.facturacionMods,
    carta_notificaciones: secciones.notificacionesMods,
    carta_fechas: secciones.fechasMods,
    carta_documentos: secciones.documentosMods,
  };

  // Fusionar (no reemplazar) los mods sobre lo ya guardado: `mods` puede traer
  // solo un subconjunto de los campos listados en `_modificados`. Reemplazar la
  // sección entera perdía silenciosamente los valores ya guardados que no
  // vinieran en `mods`, dejando el formulario vacío al recargar.
  for (const [key, mods] of Object.entries(seccionesMod)) {
    if (!mods) continue;
    const prevSection = asRecord(lc[key]);
    lc[key] = {
      ...prevSection,
      ...mods,
      _modificados: unionListas(prevSection._modificados, mods._modificados),
    };
  }

  return lc;
}

interface SeleccionEntidad {
  selected?: unknown;
  original?: unknown;
  explicito?: boolean;
}

interface EntidadesSeleccion {
  shipper?: SeleccionEntidad;
  consignatario?: SeleccionEntidad;
}

function aplicarEntidades(lc: JsonRecord, prevLc: JsonRecord, entidades: EntidadesSeleccion): void {
  const prevEntidadShipper = prevLc.entidad_id_shipper ?? prevLc.entidadIdShipper;
  const prevEntidadConsignatario = prevLc.entidad_id_consignatario ?? prevLc.entidadIdConsignatario;

  if (prevEntidadShipper != null) lc.entidad_id_shipper = prevEntidadShipper;
  if (prevEntidadConsignatario != null) lc.entidad_id_consignatario = prevEntidadConsignatario;

  const entidadesParaGuardar = [
    { key: "entidad_id_shipper", ...entidades.shipper },
    { key: "entidad_id_consignatario", ...entidades.consignatario },
  ];

  for (const { key, selected, original, explicito } of entidadesParaGuardar) {
    if (selected == null) continue;
    if (idCambio(selected, original, explicito)) {
      lc[key] = selected;
    }
  }
}

interface CartaOriginals {
  listaCoordinacion?: JsonRecord;
  cargas?: JsonRecord[];
  fechasMov?: JsonRecord[];
}

function construirJsonUsuario(
  lc: JsonRecord,
  secciones: SeccionesMods,
  originals: CartaOriginals,
): JsonRecord {
  const usuarioJsonData: JsonRecord = {};
  if (Object.keys(lc).length > 0) usuarioJsonData["lista-coordinacion"] = lc;
  if (secciones.cargasChanged && Array.isArray(secciones.cargas) && secciones.cargas.length > 0) {
    usuarioJsonData["lista-coordinacion-carga"] = secciones.cargas;
  } else if (Array.isArray(originals.cargas) && originals.cargas.length > 0) {
    // Conserva las cargas ya guardadas en una sección previa para que esta
    // sección no las borre al sobrescribir json_data_usuario.
    usuarioJsonData["lista-coordinacion-carga"] = originals.cargas;
  }
  return usuarioJsonData;
}

export interface BuildCartaJsonInput {
  /** Snapshot original (resumen-coordinacion en público; json_data previo en privado). */
  originals?: CartaOriginals;
  /** Mods ya extraídos por sección. */
  secciones?: SeccionesMods;
  /** Escribe entidad_id_* solo si la selección cambió. */
  entidades?: EntidadesSeleccion;
  /** Array slim (SOLO público) para sync de entidad en backend. */
  entidadRelacionada?: JsonRecord[] | null;
}

export interface CartaJsonPayload {
  json_data: JsonRecord;
  json_data_usuario: JsonRecord | null;
}

/**
 * Construye el payload canónico `{ json_data, json_data_usuario }` que
 * escriben AMBAS vistas (pública y privada) de forma idéntica.
 */
export function buildCartaJson({
  originals = {},
  secciones = {},
  entidades = {},
  entidadRelacionada = null,
}: BuildCartaJsonInput = {}): CartaJsonPayload {
  // Arranca desde lo ya guardado por otras secciones (originals.listaCoordinacion
  // es el overlay ya fusionado y recién refetcheado) para no perder esas
  // secciones al guardar solo la sección actual.
  const prevLc = originals.listaCoordinacion ?? {};
  const lc = construirSeccionesBase(prevLc, secciones);
  aplicarEntidades(lc, prevLc, entidades);

  const usuarioJsonData = construirJsonUsuario(lc, secciones, originals);

  const entidadRelArray = Array.isArray(entidadRelacionada) ? entidadRelacionada : [];
  const hasEntidadRel = entidadRelArray.length > 0;
  const hasChanges = Object.keys(usuarioJsonData).length > 0;

  const json_data: JsonRecord = {
    "lista-coordinacion": originals.listaCoordinacion ?? {},
    "lista-coordinacion-carga": originals.cargas ?? [],
    "lista-coordinacion-fecha-mov": originals.fechasMov ?? [],
  };

  const json_data_usuario =
    hasChanges || hasEntidadRel
      ? {
          json_data: usuarioJsonData,
          ...(hasEntidadRel ? { "recuperar-datos-entidad-relacionada": entidadRelArray } : {}),
        }
      : null;

  return { json_data, json_data_usuario };
}
