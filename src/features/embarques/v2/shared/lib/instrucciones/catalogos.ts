/* ==========================================================================
 * CATÁLOGOS DE LA CARTA DE INSTRUCCIONES (OPERADOR Y CLIENTE, #385)
 *
 * Funciones puras: opciones de los selects, llenado automático y CW. Los
 * catálogos y lo que se guarda son los del módulo actual (mismo valor en v1 y
 * v2: la carta es la misma):
 *   - Shipper / Consignatario: entidades relacionadas al cliente, filtradas por
 *     rol (`aliases` de `shipper-publicas.tsx` y `consignatario-publicas.tsx`);
 *     país, ciudad, departamento, municipio, industria y tipos de contacto de
 *     `useEntidadPublicCatalogos`; contactos de la entidad elegida. Elegir
 *     entidad o contacto llena sus datos y cambiar país o departamento limpia
 *     lo que depende de él (`construirParcheCambioCampo` de `autofill.ts`).
 *     Al cargar, los dos llenan sus campos vacíos con la entidad elegida
 *     (`rellenoEntidad`, como el módulo actual).
 *   - Detalles: tipo de pago, tipo de carga y servicio guardan la etiqueta
 *     (`buildCatalogOptions`); incoterm y clasificación, el id. Lo guardado
 *     como id (o código de incoterm) se pasa al valor del select al cargar
 *     (`detallesResueltos`, como `buildInitValues` del módulo actual).
 *   - Facturación: el maestro de la empresa a facturar (`recuperar-datos-entidad`,
 *     `facturacionDelMaestro`): la entidad cliente, como `facturacion-publica.tsx`,
 *     o una empresa de su grupo (relación GRUPO EMPRESA, `empresasDelGrupo`).
 *   - Producto: unidad de medida de la calculadora corporativa
 *     (`useUnidadesEmbarque`; en la vista del cliente, la de
 *     `useCatalogosPdfCargas`, `unidadesPublicas`), país, embalaje y régimen
 *     aduanal; el CW lo calcula la calculadora (`producto.ts`).
 * Los catálogos de cada vista (privados o públicos) los consulta
 * `CatalogosCarta` (`v2/shared/components/instrucciones/catalogos-carta.tsx`).
 * ========================================================================== */

import {
  encontrarShipperFallbackId,
  resolverFacturacionEntidad,
} from "@/features/embarques/components/public/entidad-resolvers";
import {
  type OpcionCatalogo,
  resolveIncotermValue,
} from "@/features/embarques/components/public/secciones/detalles-publica-model";
import {
  construirAutofillPatch,
  construirParcheCambioCampo,
} from "@/features/embarques/components/public/secciones/entidad-public-form/autofill";
import {
  normalizeLabel,
  resolveEntidadNombre,
} from "@/features/embarques/components/public/secciones/entidad-public-form/model";
import { esNombre, NOMBRE_UNIDAD, type Unidad } from "@/features/pricing/shared";
import { SEPARADOR_CASILLAS } from "../../components/campos";
import type { UnidadesCalculadora } from "./producto";
import type { AlCambiarCampo, OpcionCatalogoCampo } from "./tipos";

type JsonRecord = Record<string, unknown>;

/** Roles de entidad: `aliases` de `SHIPPER_CONFIG` y `CONSIGNATARIO_CONFIG` del módulo actual. */
export const ALIASES_ROL = {
  shipper: new Set(["SHIPPER", "CONSIGNOR", "REMITENTE", "EXPORTADOR", "CLIENTE"]),
  consignatario: new Set(["CONSIGNATARIO", "CONSIGNEE", "DESTINATARIO"]),
} as const;

export type RolEntidad = keyof typeof ALIASES_ROL;

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor);

/** `{ value, label }` en texto, sin vacíos ni repetidos. */
export function opcionesDe(
  lista: readonly unknown[] | undefined,
  value: (item: JsonRecord) => unknown,
  label: (item: JsonRecord) => unknown,
): OpcionCatalogoCampo[] {
  const vistos = new Set<string>();
  return (lista ?? []).flatMap((item) => {
    const registro = (item ?? {}) as JsonRecord;
    const opcion = { value: texto(value(registro)), label: texto(label(registro)) };
    if (opcion.value === "" || vistos.has(opcion.value)) return [];
    vistos.add(opcion.value);
    return [{ ...opcion, label: opcion.label || opcion.value }];
  });
}

/** Opciones `{ value, label }` de un catálogo ya mapeado (value = id). */
export const opcionesPorId = (lista: readonly unknown[] | undefined) =>
  opcionesDe(
    lista,
    (o) => o.value,
    (o) => o.label,
  );

/** Opciones con la etiqueta como valor (lo que guarda Detalles en v1). */
export const opcionesPorEtiqueta = (lista: readonly unknown[] | undefined) =>
  opcionesDe(
    lista,
    (o) => o.label,
    (o) => o.label,
  );

/** Catálogos de `tipos`/`relacionTipo` crudos o mapeados (mismas claves que `cargas-publicas.tsx`). */
export const opcionesTipo = (lista: readonly unknown[] | undefined) =>
  opcionesDe(
    lista,
    (t) => t.value ?? t.codTipo ?? t.cod_tipo,
    (t) => t.label ?? t.nomTipo ?? t.nom_tipo ?? t.tipo_desc,
  );

/** Entidades relacionadas al cliente con ese rol (como `useEntidadPublicForm`). */
export function entidadesDeRol(entidades: readonly JsonRecord[], rol: RolEntidad): JsonRecord[] {
  const aliases: ReadonlySet<string> = ALIASES_ROL[rol];
  return entidades.filter((entidad) => {
    const clasificacion = normalizeLabel(entidad.entidad_clasificacion);
    if (clasificacion) return aliases.has(clasificacion);
    return aliases.has(normalizeLabel(entidad.descripcion_tipo_relacion));
  });
}

export const opcionesEntidades = (entidades: readonly JsonRecord[]) =>
  opcionesDe(
    entidades,
    (e) => e.entidad_id,
    (e) => resolveEntidadNombre(e),
  );

/** Contacto de `lista-entidad-contacto` ya mapeado (`useFetchEntidadContacto`). */
type ContactoDeLista = {
  entidadcontacto_id: number;
  entidadcontacto_nombre: string;
  entidadcontacto_email: string;
  entidadcontacto_telefono: string;
  data_entidad_contacto_tipo: readonly { tipo_id: number }[];
};

/**
 * Contactos de la lista aparte → forma de `data_contactos` (la que leen el
 * llenado y el select): los tipos pasan de `{ tipo_id }` a `{ cod_tipo }`
 * (`extractContactoTipoList`).
 */
export const contactosDeLista = (contactos: readonly ContactoDeLista[]): JsonRecord[] =>
  contactos.map((c) => ({
    entidadcontacto_id: c.entidadcontacto_id,
    entidadcontacto_nombre: c.entidadcontacto_nombre,
    entidadcontacto_email: c.entidadcontacto_email,
    entidadcontacto_telefono: c.entidadcontacto_telefono,
    data_entidad_contacto_tipo: c.data_entidad_contacto_tipo.map((t) => ({ cod_tipo: t.tipo_id })),
  }));

/**
 * Contactos de la entidad elegida. Si la entidad no trae contactos (la relación
 * puede llegar sin sub-registros), el contacto guardado en la carta como única
 * opción, como `contactoOptions` de `use-entidad-public-opciones.ts` (v1): sin
 * él, el select quedaba vacío aunque la carta tuviera contacto.
 */
export function opcionesContactos(
  entidad: JsonRecord | null,
  valores: Readonly<Record<string, string>> = {},
): OpcionCatalogoCampo[] {
  const contactos = Array.isArray(entidad?.data_contactos)
    ? (entidad.data_contactos as JsonRecord[])
    : [];
  const opciones = opcionesDe(
    contactos,
    (c) => c.entidadcontacto_id,
    (c) => c.entidadcontacto_nombre,
  );
  if (opciones.length > 0) return opciones;
  const id = valores.entidadcontacto_id ?? "";
  if (id === "") return [];
  return [{ value: id, label: valores.entidad_contacto_nombre || id }];
}

/** Parche de `autofill.ts` → texto (las casillas van unidas con `SEPARADOR_CASILLAS`). */
function aTexto(parche: JsonRecord): Record<string, string> {
  return Object.fromEntries(
    Object.entries(parche).map(([clave, valor]) => [
      clave,
      Array.isArray(valor) ? valor.map(String).join(SEPARADOR_CASILLAS) : texto(valor),
    ]),
  );
}

/**
 * Llenado automático de Shipper / Consignatario: `buscar(id)` da la entidad
 * (relación + detalle); `actual` es la entidad elegida ahora (sus contactos).
 */
export function alCambiarEntidad(
  buscar: (id: string) => JsonRecord | null,
  actual: JsonRecord | null,
): AlCambiarCampo {
  return (clave, valor) => {
    const parche = construirParcheCambioCampo(
      clave,
      valor,
      clave === "entidad_id" ? buscar(valor) : null,
      actual,
    );
    return Object.keys(parche).length === 0 ? null : aTexto(parche);
  };
}

/**
 * Llenado al cargar de Shipper / Consignatario (como `useEntidadPublicForm` del
 * módulo actual): los campos vacíos con los datos de la entidad elegida
 * (`construirAutofillPatch`), salvo los de `excluir`; `null` si no hay entidad
 * o nada que llenar.
 */
export function rellenoEntidad(
  valores: Readonly<Record<string, string>>,
  entidad: JsonRecord | null,
  excluir: readonly string[] = [],
): Record<string, string> | null {
  if (entidad == null) return null;
  const parche = construirAutofillPatch(valores, entidad, (clave) => !excluir.includes(clave));
  return Object.keys(parche).length === 0 ? null : aTexto(parche);
}

/**
 * Shipper sin entidad guardada (la carta no trae `entidad_id_shipper` ni la
 * coordinación): la entidad que preselecciona el módulo actual
 * (`encontrarShipperFallbackId`). Primero la del nombre que ya muestra la
 * carta (puede venir de lo que el cliente guardó con esa preselección), si no la
 * primera relacionada con rol shipper; `null` si no hay.
 */
export function shipperPorDefecto(
  entidades: readonly JsonRecord[],
  nombre: string | undefined,
): string | null {
  const buscado = normalizeLabel(nombre);
  const porNombre =
    buscado === ""
      ? undefined
      : entidades.find((entidad) => normalizeLabel(resolveEntidadNombre(entidad)) === buscado);
  const id = texto(porNombre?.entidad_id ?? encontrarShipperFallbackId([...entidades]));
  return id === "" ? null : id;
}

/**
 * Tipos de servicio del tipo de transporte del embarque, como Cotizaciones
 * (`tiposServicio` de `useCatalogosPricing` filtrado por `cod_tipo_padre` en
 * `use-formulario-cotizacion-reglas.ts`): relaciones activas `SERVICIO` con padre
 * `TRANSPORTE`. `value` es el `cod_relacion_tipo`: la coordinación guarda en
 * `ID_SERVICIO` el `TIPORELACION_ID` que el back busca con el `cod_tipo` de la
 * cotización y su transporte (`coordinacion_embarque.js`); `codTipo` es ese
 * `cod_tipo` y `label` su descripción. Sin transporte, ninguno.
 */
export function serviciosDeTransporte(
  relaciones: readonly unknown[] | undefined,
  codTransporte: unknown,
): { value: string; codTipo: string; label: string }[] {
  if (codTransporte == null || codTransporte === "") return [];
  return (relaciones ?? []).flatMap((item) => {
    const relacion = (item ?? {}) as JsonRecord;
    const delTransporte =
      relacion.tipo_tabla === "SERVICIO" &&
      relacion.tipo_padre_tabla === "TRANSPORTE" &&
      Number(relacion.cod_estado) === 1 &&
      String(relacion.cod_tipo_padre) === String(codTransporte);
    const value = texto(relacion.cod_relacion_tipo);
    const codTipo = texto(relacion.cod_tipo);
    if (!delTransporte || value === "") return [];
    return [{ value, codTipo, label: texto(relacion.tipo_desc) || codTipo || value }];
  });
}

/** Catálogos de Detalles tal como llegan (`useCatalogosCartaPrivada` / pública). */
export type CatalogosDetallesCarta = {
  tipoPago?: readonly unknown[] | undefined;
  tipoCarga?: readonly unknown[] | undefined;
  servicios?: readonly unknown[] | undefined;
  incoterm?: readonly unknown[] | undefined;
};

/**
 * Detalles guardados como id (la coordinación guarda el id del tipo de pago,
 * carga y servicio; el incoterm puede venir como código «FOB»): el valor que
 * usa cada select, como `buildInitValues` del módulo actual. Solo las claves
 * que cambian y con su catálogo ya cargado; `null` si no hay nada que cambiar.
 */
export function detallesResueltos(
  valores: Readonly<Record<string, string>>,
  catalogos: CatalogosDetallesCarta,
): Record<string, string> | null {
  const porEtiqueta: readonly [string, readonly unknown[] | undefined][] = [
    ["tipoPago", catalogos.tipoPago],
    ["tipoCarga", catalogos.tipoCarga],
    ["servicio", catalogos.servicios],
  ];
  const parche: Record<string, string> = {};
  for (const [clave, catalogo] of porEtiqueta) {
    const actual = valores[clave] ?? "";
    if (actual === "" || catalogo == null) continue;
    // Servicio: la coordinación guarda el id de la relación (`value`, como
    // `relacionTipoPublico`); si no empata, el `cod_tipo` de la cotización.
    const opciones = catalogo as JsonRecord[];
    const opcion =
      opciones.find((o) => o.value != null && String(o.value) === actual) ??
      opciones.find((o) =>
        [o.codTipo, o.cod_tipo].some((id) => id != null && String(id) === actual),
      );
    const etiqueta = texto(opcion?.label);
    if (etiqueta !== "" && etiqueta !== actual) parche[clave] = etiqueta;
  }
  const incoterm = valores.incoterm ?? "";
  if (incoterm !== "" && catalogos.incoterm != null && catalogos.incoterm.length > 0) {
    const resuelto = resolveIncotermValue(incoterm, catalogos.incoterm as OpcionCatalogo[]);
    if (resuelto !== incoterm) parche.incoterm = resuelto;
  }
  return Object.keys(parche).length === 0 ? null : parche;
}

/**
 * Facturación desde el maestro de la entidad cliente (respuesta de
 * `recuperar-datos-entidad`): nombre, dirección fiscal (facturación → fiscal),
 * contacto (el de la coordinación o el primero) y NIT. `null` sin entidad.
 */
export function facturacionDelMaestro(
  maestro: unknown,
  contactoId: unknown,
): Record<string, string> | null {
  const datos = (maestro ?? null) as Parameters<typeof resolverFacturacionEntidad>[0];
  if (datos?.data_entidad?.[0] == null) return null;
  const { nit, direccionFiscal, nombre, contacto } = resolverFacturacionEntidad(datos, contactoId);
  return {
    cliente: nombre,
    direccionFiscal,
    clienteContacto: contacto.nombre,
    clienteContactoEmail: contacto.email,
    clienteContactoTelefono: contacto.telefono,
    numero: nit,
  };
}

/** Descripción de la relación de las empresas del grupo del cliente (`ENTIDAD_RELACION`). */
export const RELACION_GRUPO_EMPRESA = "GRUPO EMPRESA";

/** Entidades relacionadas al cliente como GRUPO EMPRESA (empresas a las que se puede facturar). */
export const empresasDelGrupo = (entidades: readonly JsonRecord[]): JsonRecord[] =>
  entidades.filter(
    (entidad) => normalizeLabel(entidad.descripcion_tipo_relacion) === RELACION_GRUPO_EMPRESA,
  );

/**
 * Una entidad relacionada (`recupera-entidad-relacionada-informacion`, ya con
 * sus identificaciones, direcciones y contactos) → forma de
 * `recuperar-datos-entidad`, la que lee `facturacionDelMaestro`.
 */
export function maestroDeRelacionada(entidad: JsonRecord | null): JsonRecord | null {
  if (entidad == null) return null;
  const lista = (valor: unknown) => (Array.isArray(valor) ? valor : []);
  return {
    data_entidad: [entidad],
    data_identificaciones: lista(entidad.data_identificaciones),
    data_direcciones: lista(entidad.data_direcciones),
    data_contactos: lista(entidad.data_contactos),
  };
}

/** Unidad del catálogo público de relación de tipos (`relacionTipoPublico`). */
type UnidadPublica = { codTipo?: unknown; label?: unknown };

const PESOS = [NOMBRE_UNIDAD.KILOGRAMOS, NOMBRE_UNIDAD.LIBRAS, NOMBRE_UNIDAD.TONELADAS];

/**
 * Unidades de la calculadora en la vista del cliente (catálogo público, sin
 * sesión). El valor es `cod_tipo` (lo que guarda `tipo_id_unidad_medida`, como
 * `cargas-publicas.tsx`), igual que `useUnidadesEmbarque` del operador. Las de
 * medida son las de `useCatalogosPdfCargas`; las de peso, las de la relación
 * COORDINACION_CARGA con nombre de peso que convierte la calculadora.
 */
export function unidadesPublicas(
  medida: readonly UnidadPublica[] | undefined,
  todas: readonly UnidadPublica[] | undefined,
): UnidadesCalculadora {
  const unidad = (u: UnidadPublica): Unidad[] => {
    const value = u.codTipo;
    if (typeof value !== "string" && typeof value !== "number") return [];
    const nombre = u.label == null ? "" : String(u.label);
    return [{ value, label: nombre, tipo_desc: nombre }];
  };
  return {
    unidadesMedida: (medida ?? []).flatMap(unidad),
    unidadesPeso: (todas ?? [])
      .flatMap(unidad)
      .filter((u) => PESOS.some((peso) => esNombre(u.tipo_desc, peso))),
  };
}
