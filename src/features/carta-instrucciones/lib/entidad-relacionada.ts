/**
 * Helpers SOLO de la vista pública (cliente) para construir el array slim
 * `recuperar-datos-entidad-relacionada`: lo usa el backend para sincronizar
 * los datos maestros de la entidad (shipper/consignatario) al crear la
 * coordinación. El display NO depende de esto (usa carta_shipper/carta_consignatario).
 */

import type { JsonRecord } from "./carta-model";

/**
 * La API de recuperar-datos-entidad-relacionada devuelve claves en MAYÚSCULAS;
 * se normalizan a minúsculas recursivamente para trabajar con claves consistentes.
 */
export function normalizeKeys<T>(obj: T): T {
  if (Array.isArray(obj)) return obj.map(normalizeKeys) as T;
  if (obj !== null && typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj as JsonRecord).map(([k, v]) => [k.toLowerCase(), normalizeKeys(v)]),
    ) as T;
  }
  return obj;
}

interface EntidadRelFieldDef {
  code: string;
  rawCode?: string;
  label?: string;
  rawLabel?: string;
  src?: "entidad" | "direccion" | "contacto" | "identificacion";
}

/** Tipo de dirección "recolección" en el maestro de direcciones de la entidad. */
const DIRECCION_TIPO_RECOLECCION = 145;

/**
 * Mapea cada campo de formulario al campo con naming "raw" que espera
 * recuperar-datos-entidad-relacionada.
 */
export const ENTIDAD_REL_FIELD_MAP: Record<string, EntidadRelFieldDef> = {
  entidad_nombre: { code: "entidad_nombre" },
  entidad_industria: { code: "cod_industria", label: "nom_industria_es", src: "entidad" },
  entidad_pais: { code: "cod_pais", label: "nombre_pais", src: "entidad" },
  direccion_recoleccion_ciudad: { code: "cod_ciudad", label: "nombre_ciudad", src: "entidad" },
  direccion_recoleccion: { code: "entidaddireccion_direccion", src: "direccion" },
  direccion_recoleccion_pais: {
    code: "direccion_cod_pais",
    rawCode: "cod_pais",
    label: "direccion_nombre_pais",
    rawLabel: "nombre_pais",
    src: "direccion",
  },
  direccion_recoleccion_depto: { code: "cod_depto", label: "nombre_depto", src: "direccion" },
  direccion_recoleccion_muni: { code: "cod_muni", label: "nombre_muni", src: "direccion" },
  entidad_nit: { code: "entidadidentificacio_numero", src: "identificacion" },
  entidadcontacto_id: { code: "entidadcontacto_id", src: "contacto" },
  entidad_contacto_nombre: { code: "entidadcontacto_nombre", src: "contacto" },
  entidad_contacto_telefono: { code: "entidadcontacto_telefono", src: "contacto" },
  entidad_contacto_email: { code: "entidadcontacto_email", src: "contacto" },
};

/** Localiza, dentro del snapshot raw, el sub-registro del que sale la etiqueta. */
export function getEntidadRelSource(
  raw: JsonRecord | null | undefined,
  src: EntidadRelFieldDef["src"],
  modVals?: JsonRecord,
): JsonRecord | null {
  if (!raw) return null;
  switch (src) {
    case "direccion": {
      const direcciones = Array.isArray(raw.data_direcciones)
        ? (raw.data_direcciones as JsonRecord[])
        : [];
      return direcciones.find((d) => d.cod_tipo === DIRECCION_TIPO_RECOLECCION) ?? null;
    }
    case "contacto": {
      const contactos = Array.isArray(raw.data_contactos)
        ? (raw.data_contactos as JsonRecord[])
        : [];
      return (
        contactos.find(
          (c) => String(c.entidadcontacto_id) === String(modVals?.entidadcontacto_id),
        ) ??
        contactos[0] ??
        null
      );
    }
    case "identificacion": {
      const identificaciones = Array.isArray(raw.data_identificaciones)
        ? (raw.data_identificaciones as JsonRecord[])
        : [];
      return (
        identificaciones.find((i) => String(i.nom_identificacion ?? "").toLowerCase() === "nit") ??
        null
      );
    }
    default:
      return raw;
  }
}

function contactoTiposDiff(
  raw: JsonRecord | null | undefined,
  formVals: JsonRecord,
  esNueva: boolean,
) {
  const tipoList = formVals._contacto_tipo_list;
  if (!Array.isArray(tipoList) || tipoList.length === 0) return null;
  const contacto = esNueva ? null : getEntidadRelSource(raw, "contacto", formVals);
  const rawTiposData = Array.isArray(contacto?.data_entidad_contacto_tipo)
    ? (contacto.data_entidad_contacto_tipo as JsonRecord[])
    : [];
  const rawTipos = rawTiposData.map((t) => String(t.cod_tipo)).sort();
  const formTipos = tipoList.map(String).sort();
  if (esNueva || JSON.stringify(rawTipos) !== JSON.stringify(formTipos)) {
    return tipoList.map((c) => ({ cod_tipo: Number(c) }));
  }
  return null;
}

/**
 * Construye un registro slim de entidad-relacionada: entidad_id + SOLO los
 * campos cuyo valor del formulario difiere del snapshot raw (cambios reales
 * del cliente). Devuelve null si no hay ningún cambio. No depende de
 * `_modificados` (que se contamina al unir con la carta persistida).
 *
 * Caso "entidad nueva": sin `raw` (la entidad no existe todavía — se creó vía
 * el modal "Nuevo" en público, sin endpoint disponible sin sesión) pero con
 * `entidad_nombre` y sin `entidad_id`, se envían TODOS los campos presentes y
 * sin `entidad_id`: el backend la crea al procesar actualizar-json-link.
 */
export function buildEntidadRelacionadaSlim(
  raw: JsonRecord | null | undefined,
  formVals: JsonRecord = {},
  ctx: { industriaLabel?: (value: unknown) => string | null | undefined } = {},
): JsonRecord | null {
  const esNueva = !raw && !formVals.entidad_id && Boolean(formVals.entidad_nombre);
  if (!raw && !esNueva) return null;
  const slim: JsonRecord = {};

  for (const [formKey, def] of Object.entries(ENTIDAD_REL_FIELD_MAP)) {
    const value = formVals[formKey];
    if (value === undefined || value === null || value === "") continue;
    if (!esNueva) {
      const source = getEntidadRelSource(raw, def.src, formVals);
      const rawValue = source?.[def.rawCode ?? def.code];
      if (String(rawValue ?? "") === String(value)) continue; // sin cambio
    }
    slim[def.code] = value;
    if (formKey === "entidad_industria" && typeof ctx.industriaLabel === "function" && def.label) {
      const label = ctx.industriaLabel(value);
      if (label != null) slim[def.label] = label;
    }
  }

  const tiposContacto = contactoTiposDiff(raw, formVals, esNueva);
  if (tiposContacto) slim.data_entidad_contacto_tipo = tiposContacto;

  if (Object.keys(slim).length === 0) return null; // ningún cambio real
  if (esNueva) {
    return {
      ...(formVals._tipoEntidad != null ? { cod_tipo: formVals._tipoEntidad } : {}),
      ...slim,
    };
  }
  return { entidad_id: raw?.entidad_id ?? formVals.entidad_id, ...slim };
}
