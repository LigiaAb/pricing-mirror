import type { Entidad } from "@/features/entidades/api/use-fetch-entidades";
import { TIPO_ENTIDAD, type TipoEntidad } from "@/features/entidades/lib/entidad-tipos";

type JsonRecord = Record<string, unknown>;

/** Tipos soportados por la integración con byMovers. */
export function esEntidadSoportadaByMovers(tipo: TipoEntidad | null | undefined): boolean {
  return tipo === TIPO_ENTIDAD.CLIENTE || tipo === TIPO_ENTIDAD.SHIPPER;
}

/** En este módulo el shipper se trata como proveedor en byMovers. */
export function esProveedorByMovers(tipo: TipoEntidad | null | undefined): boolean {
  return tipo === TIPO_ENTIDAD.SHIPPER;
}

/** `nom_opcion` de la categoría que habilita la integración con byMovers. */
export const NOMBRE_OPCION_BYMOVERS = "ByMovers";

/** `tipo_descripcion` de la dirección que se envía a byMovers. */
export const TIPO_DIRECCION_BYMOVERS = "BYMOVERS";

/** `tipo_descripcion` del contacto que se envía a byMovers. */
export const TIPO_CONTACTO_BYMOVERS = "BYMOVERS";

/** `nom_identificacion` de las identificaciones que se envían a byMovers. */
export const TIPO_IDENTIFICACION_CROPA = "COD_CROPA";
export const TIPO_IDENTIFICACION_SHIPPER = "CODIGO_SHIPPER";
export const TIPO_IDENTIFICACION_NIT = "NIT";

/** Los shippers usan `CODIGO_SHIPPER` como `ref_customer` en byMovers. */
export function tipoIdentificacionCropaByMovers(
  tipoEntidad: TipoEntidad | null | undefined,
): string {
  return tipoEntidad === TIPO_ENTIDAD.SHIPPER
    ? TIPO_IDENTIFICACION_SHIPPER
    : TIPO_IDENTIFICACION_CROPA;
}

/** Identificaciones que byMovers exige en su configuración actual. */
export function identificacionesRequeridasByMovers(
  tipoEntidad: TipoEntidad | null | undefined,
): readonly string[] {
  return [TIPO_IDENTIFICACION_NIT, tipoIdentificacionCropaByMovers(tipoEntidad)];
}

/** Tipos requeridos por byMovers que no llegaron en el payload. */
export function identificacionesFaltantesByMovers(
  payload: Pick<ReplicarByMoversPayload, "nit" | "cropa_id"> | null | undefined,
  tipoEntidad?: TipoEntidad,
): string[] {
  const requeridas = identificacionesRequeridasByMovers(tipoEntidad);
  if (!payload) return [...requeridas];
  return requeridas.filter((tipo) => {
    const valor = tipo === TIPO_IDENTIFICACION_NIT ? payload.nit : payload.cropa_id;
    return valor == null || valor === "";
  });
}

/** Mensaje de validación cuando faltan identificaciones requeridas. */
export function mensajeIdentificacionesRequeridas(faltantes: readonly string[]): string {
  if (faltantes.length === 0) return "";
  if (faltantes.length === 1) {
    return `No se puede replicar: falta la identificación ${faltantes[0]}.`;
  }
  return `No se puede replicar: faltan las identificaciones ${faltantes.join(" y ")}.`;
}

/** Payload que espera `/api/appweb/replicar-a-bymovers`. */
export interface ReplicarByMoversPayload {
  cliente_id: number;
  cliente_nombre: string;
  cropa_id: string | undefined;
  nit: string | undefined;
  telefono: string | undefined;
  correo: string | undefined;
  ubicacion: string | undefined;
  ubicacion_fiscal: string | undefined;
  ciudad_fiscal: string | undefined;
  estado_fiscal: string | undefined;
  codigo_postal_fiscal: string | undefined;
  ubicacion_postal: string | undefined;
  ciudad_postal: string | undefined;
  estado_postal: string | undefined;
  codigo_postal: string | undefined;
  codigo_region: string | undefined;
  idioma: string | undefined;
  zona_horaria: string | undefined;
}

export interface FuenteDatosByMovers {
  entidadId: number;
  /** Tipo de entidad, para elegir las identificaciones requeridas. */
  tipo?: TipoEntidad | undefined;
  /** Entidad ya tipada (`useEntidad`), usada como respaldo del maestro. */
  entidad?: Entidad | null | undefined;
  /** Sub-registros de `recuperar-datos-entidad`. */
  dataEntidad?: JsonRecord[] | undefined;
  identificaciones?: JsonRecord[] | undefined;
  contactos?: JsonRecord[] | undefined;
  direcciones?: JsonRecord[] | undefined;
}

/**
 * Payload de `/api/appweb/actualizar-cliente-bymovers/:cliente_id`.
 * Todos los campos son opcionales: cada sección envía solo los que cambió.
 */
export interface ActualizarByMoversPayload {
  cliente_nombre?: string | undefined;
  cropa_id?: string | undefined;
  nit?: string | undefined;
  telefono?: string | undefined;
  correo?: string | undefined;
  ubicacion?: string | undefined;
  ubicacion_fiscal?: string | undefined;
  ciudad_fiscal?: string | undefined;
  estado_fiscal?: string | undefined;
  codigo_postal_fiscal?: string | undefined;
  ubicacion_postal?: string | undefined;
  ciudad_postal?: string | undefined;
  estado_postal?: string | undefined;
  codigo_postal?: string | undefined;
  codigo_region?: string | undefined;
  idioma?: string | undefined;
  zona_horaria?: string | undefined;
}

function texto(valor: unknown): string {
  return valor === null || valor === undefined ? "" : String(valor).trim();
}

function textoOpcional(valor: unknown): string | undefined {
  const valorTexto = texto(valor);
  return valorTexto === "" ? undefined : valorTexto;
}

function primerTexto(registros: readonly JsonRecord[], claves: readonly string[]): string {
  for (const registro of registros) {
    for (const clave of claves) {
      const valor = texto(registro[clave]);
      if (valor !== "") return valor;
    }
  }
  return "";
}

function normalizar(valor: unknown): string {
  return texto(valor)
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function soloActivos(registros: readonly JsonRecord[]): JsonRecord[] {
  return registros.filter(
    (registro) => registro.cod_estado == null || Number(registro.cod_estado) === 1,
  );
}

function normalizarTipo(valor: unknown): string {
  return normalizar(valor).replaceAll(/[\s_-]+/g, "");
}

function coincideTipo(valor: unknown, esperado: string): boolean {
  const tipo = normalizarTipo(valor);
  return tipo !== "" && tipo === normalizarTipo(esperado);
}

function esDireccionByMovers(direccion: JsonRecord): boolean {
  const tipo = primerTexto([direccion], ["tipo_descripcion", "nom_tipo", "tipo"]);
  return coincideTipo(tipo, TIPO_DIRECCION_BYMOVERS);
}

function numeroIdentificacion(identificacion: JsonRecord): string {
  return primerTexto(
    [identificacion],
    [
      "entidadidentificacion_numero",
      "entidadidentificacion_num",
      "entidadidentificacio_numero",
      "entidadidentificacio_num",
      "identificacion_numero",
    ],
  );
}

function codigoPostal(direccion: JsonRecord | undefined): string | undefined {
  if (!direccion) return undefined;
  return textoOpcional(
    primerTexto(
      [direccion],
      ["codigo_postal", "cod_postal", "codigo_zip", "zip_code", "postal_code"],
    ),
  );
}

function ciudadDe(direccion: JsonRecord | undefined): string | undefined {
  if (!direccion) return undefined;
  return textoOpcional(
    primerTexto([direccion], ["nombre_muni", "nombre_ciudad", "municipio", "ciudad"]),
  );
}

function estadoDe(direccion: JsonRecord | undefined): string | undefined {
  if (!direccion) return undefined;
  return textoOpcional(
    primerTexto([direccion], ["nombre_depto", "nombre_estado", "departamento", "estado"]),
  );
}

/**
 * Cada dato se toma únicamente de la identificación de su tipo: `NIT` para
 * `nit` y `COD_CROPA` (o `CODIGO_SHIPPER` en shippers) para `cropa_id`. Sin
 * registro activo coincide, queda `undefined`; no se usan otros códigos como
 * respaldo.
 */
function resolverIdentificacionPorTipo(
  identificaciones: readonly JsonRecord[],
  tipo: string,
): string | undefined {
  const identificacion = soloActivos(identificaciones).find((item) =>
    coincideTipo(item.nom_identificacion, tipo),
  );
  return identificacion ? textoOpcional(numeroIdentificacion(identificacion)) : undefined;
}

function resolverCropaId(
  identificaciones: readonly JsonRecord[],
  tipoEntidad?: TipoEntidad,
): string | undefined {
  return resolverIdentificacionPorTipo(
    identificaciones,
    tipoIdentificacionCropaByMovers(tipoEntidad),
  );
}

function resolverNit(identificaciones: readonly JsonRecord[]): string | undefined {
  return resolverIdentificacionPorTipo(identificaciones, TIPO_IDENTIFICACION_NIT);
}

function tiposDeContacto(contacto: JsonRecord): JsonRecord[] {
  const raw = contacto.data_entidad_contacto_tipo;
  if (Array.isArray(raw)) return raw.filter((item): item is JsonRecord => item != null);
  if (typeof raw !== "string" || raw.trim() === "") return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is JsonRecord => item != null) : [];
  } catch {
    return [];
  }
}

function esContactoByMovers(contacto: JsonRecord): boolean {
  const tipos = tiposDeContacto(contacto).flatMap((tipo) => [
    tipo.tipo_descripcion,
    tipo.TIPO_DESCRIPCION,
    tipo.nom_tipo,
    tipo.nombre_tipo,
    tipo.descripcion,
  ]);
  return [contacto.tipo_descripcion, contacto.nom_tipo, ...tipos].some((tipo) =>
    coincideTipo(tipo, TIPO_CONTACTO_BYMOVERS),
  );
}

function resolverContacto(contactos: readonly JsonRecord[]): JsonRecord | undefined {
  return soloActivos(contactos).find(esContactoByMovers);
}

/**
 * byMovers usa una única dirección (tipo "BYMOVERS") para todos sus campos de
 * ubicación: la misma dirección alimenta las variantes base, fiscal y postal.
 */
function resolverDireccionByMovers(direcciones: readonly JsonRecord[]): JsonRecord | undefined {
  return soloActivos(direcciones).find(esDireccionByMovers);
}

/** Campos de ubicación que byMovers comparte entre creación y actualización. */
function camposUbicacionByMovers(direccion: JsonRecord | undefined) {
  const ubicacion = textoOpcional(direccion?.entidaddireccion_direccion ?? direccion?.direccion);

  return {
    ubicacion,
    ubicacion_fiscal: ubicacion,
    ciudad_fiscal: ciudadDe(direccion),
    estado_fiscal: estadoDe(direccion),
    codigo_postal_fiscal: codigoPostal(direccion),
    ubicacion_postal: ubicacion,
    ciudad_postal: ciudadDe(direccion),
    estado_postal: estadoDe(direccion),
    codigo_postal: codigoPostal(direccion),
  };
}

/**
 * Construye el cuerpo de replicar-a-bymovers a partir del maestro de la entidad
 * (`recuperar-datos-entidad`). Los campos sin dato viajan como `undefined`.
 */
export function construirPayloadByMovers({
  entidadId,
  tipo,
  entidad,
  dataEntidad = [],
  identificaciones = [],
  contactos = [],
  direcciones = [],
}: FuenteDatosByMovers): ReplicarByMoversPayload {
  const maestro = dataEntidad[0] ?? {};
  const registrosEntidad: JsonRecord[] = [
    maestro,
    entidad as unknown as JsonRecord | null | undefined,
  ].filter((registro): registro is JsonRecord => registro != null);

  const clienteNombre = primerTexto(registrosEntidad, [
    "entidad_nombre",
    "entidadnombre_nombre",
    "nombre",
  ]);
  const cropaId = resolverCropaId(identificaciones, tipo);

  const contacto = resolverContacto(contactos);
  const direccion = resolverDireccionByMovers(direcciones);

  return {
    cliente_id: entidadId,
    cliente_nombre: clienteNombre,
    cropa_id: cropaId,
    nit: resolverNit(identificaciones),
    telefono: textoOpcional(contacto?.entidadcontacto_telefono),
    correo: textoOpcional(contacto?.entidadcontacto_email),
    ...camposUbicacionByMovers(direccion),
    codigo_region: textoOpcional(
      primerTexto(registrosEntidad, ["codigo_region", "region_code", "cod_region"]),
    ),
    idioma: textoOpcional(
      primerTexto(registrosEntidad, ["idioma", "locale", "cod_idioma", "language"]),
    ),
    zona_horaria: textoOpcional(
      primerTexto(registrosEntidad, ["zona_horaria", "timezone_name", "timezone"]),
    ),
  };
}

/** Cambios de byMovers cuando se guarda la dirección tipo BYMOVERS. */
export function construirActualizacionDireccionByMovers(
  direccion: JsonRecord | null | undefined,
): ActualizarByMoversPayload {
  if (!direccion || !esDireccionByMovers(direccion)) return {};
  return camposUbicacionByMovers(direccion);
}

/** Cambios de byMovers cuando se guarda el contacto tipo BYMOVERS. */
export function construirActualizacionContactoByMovers(
  contacto: JsonRecord | null | undefined,
): ActualizarByMoversPayload {
  if (!contacto || !esContactoByMovers(contacto)) return {};
  return {
    telefono: textoOpcional(contacto.entidadcontacto_telefono),
    correo: textoOpcional(contacto.entidadcontacto_email),
  };
}

/** Cambios de byMovers cuando se guarda la identificación NIT o la de cropa. */
export function construirActualizacionIdentificacionByMovers(
  identificacion: JsonRecord | null | undefined,
  tipoEntidad?: TipoEntidad,
): ActualizarByMoversPayload {
  if (!identificacion) return {};
  const valor = textoOpcional(numeroIdentificacion(identificacion));
  if (!valor) return {};

  if (coincideTipo(identificacion.nom_identificacion, TIPO_IDENTIFICACION_NIT)) {
    return { nit: valor };
  }
  if (
    coincideTipo(identificacion.nom_identificacion, tipoIdentificacionCropaByMovers(tipoEntidad))
  ) {
    return { cropa_id: valor };
  }
  return {};
}
