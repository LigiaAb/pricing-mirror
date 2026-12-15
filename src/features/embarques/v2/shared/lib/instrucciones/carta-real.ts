/* ==========================================================================
 * CARTA DE INSTRUCCIONES REAL (#385): CARTA GUARDADA ↔ VALORES DE LAS ÁREAS
 *
 * La carta vive en `LINK_PUBLICO` (JSON_INTERACCION + JSON_USUARIO), igual que
 * en el módulo actual. Aquí no se lee ni se guarda: se traduce.
 *
 *   - Lectura: lo que arma `useDatosCartaPrivada` (módulo actual: coordinación
 *     + carta del cliente ya fusionadas con los constructores de
 *     `@/features/carta-instrucciones`) → valores de cada área de v2
 *     (`ValoresArea`, texto por clave), filas de Producto y encabezado.
 *   - Guardado: los valores de un área → `{ json_data, json_data_usuario }` con
 *     `buildCartaJson` (el mismo payload que escribe el módulo actual), con
 *     `_modificados` = las claves que cambiaron respecto a lo guardado. La
 *     vista del cliente lee con `useDatosCartaPublica` (misma forma). Las dos
 *     vistas mandan además la entidad relacionada (`entidadesRelacionadas`,
 *     como v1 público), para que el JSON sea el mismo (#533).
 *   - Completar: la carta tal cual está guardada (`payloadCompletar`).
 *
 * Las claves de los campos de v2 (`campos-embarque.ts`) son las mismas que usa
 * la carta en `lista-coordinacion.carta_*` y en las cargas.
 *
 * Áreas de la carta: Shipper, Consignatario, Notificación, Producto,
 * Facturación (solo consulta), Detalles y Fechas (solo con gasto de recolección,
 * `showFechas`). Gastos, Rutas, Documentos y Seguimiento tienen su propia
 * consulta (hooks de cada vista).
 * ========================================================================== */

import {
  buildCartaJson,
  buildFacturacionMods,
  type CartaJsonPayload,
  resolveEntidadId,
} from "@/features/carta-instrucciones/lib/carta-model";
import { buildEntidadRelacionadaSlim } from "@/features/carta-instrucciones/lib/entidad-relacionada";
import {
  type CargaData,
  normalizeCargaRows,
} from "@/features/embarques/components/public/secciones/cargas-publicas-model";
import { buildDetalleFromData } from "@/features/embarques/components/public/secciones/detalles-publica-model";
import type { UnidadMedidaCatalogo } from "@/features/embarques/lib/cargas-calculos";
import {
  CLASIFICACION_CARGA_PELIGROSA,
  CROPA_DOCS,
  TIPO_ENTIDAD,
} from "@/features/embarques/lib/constantes";
import { SEPARADOR_CASILLAS } from "../../components/campos";
import type { CartaInstrucciones } from "./datos-maqueta";
import type { ValoresArea } from "./estado";
import type {
  AreaInstruccion,
  CondicionInstruccion,
  IdAreaInstruccion,
  OpcionesArea,
} from "./tipos";

type JsonRecord = Record<string, unknown>;
type PorArea<T> = Partial<Record<IdAreaInstruccion, T>>;

/** Estado «Completada» de la carta (`COD_ESTADO_CARTA_COMPLETADA`, lib/constantes.ts). */
const COD_ESTADO_COMPLETADA = 83;

/**
 * Peligrosidad: código guardado ↔ opción de v2 (`PELIGROSIDAD_OPTIONS` de
 * `detalles-publica-model.ts`, que no se exporta).
 */
const PELIGROSIDAD: readonly { value: string; label: string }[] = [
  { value: "V", label: "Carga Valiosa" },
  { value: "C", label: "Cobertura de Seguro" },
];

/** Lo que usa este archivo de `useDatosCartaPrivada` (módulo actual). */
export type FuenteCarta = {
  jsonCartaCliente: JsonRecord | null;
  filaCartaCliente: JsonRecord | null;
  cotizacionCabeceraId: unknown;
  cartaListaCoordinacionGuardada: JsonRecord;
  listaCoordinacion: JsonRecord;
  esClientePreCliente: boolean;
  entidadIdShipperCoord: unknown;
  entidadIdConsignatarioCoord: unknown;
  entidadesPublicas: { exportador: JsonRecord; consignatario: JsonRecord };
  facturacionPublica: JsonRecord;
  notificacionesPublica: JsonRecord;
  detallesData: JsonRecord;
  cargasCarta: JsonRecord[];
  /** Unidades de medida de la carga (volumen y CW de las cargas de BD sin ellos). */
  unidadesMedida?: UnidadMedidaCatalogo[] | undefined;
  showCropaDocs: boolean;
  /** Algún gasto es de recolección (rubro 12): se muestra Fechas. */
  showFechas: boolean;
  codFile: string;
  /** Coordinación (vista del operador): su `tipoEmbarque` es el transporte. */
  embarqueData?: unknown;
  /** Catálogos de la carta (vista del cliente: `transportes`, opciones `value` / `label`). */
  catalogos?: unknown;
};

/**
 * Transporte del embarque para el encabezado: la descripción que trae la
 * coordinación (`tipoEmbarque`, la misma de la lista) o, en la vista del
 * cliente, `tipoIdEmbarque` buscado en el catálogo TRANSPORTE. Sin dato, «—».
 */
export function transporteDe(
  fuente: Pick<FuenteCarta, "embarqueData" | "catalogos" | "listaCoordinacion">,
): string {
  const embarque = (fuente.embarqueData ?? {}) as Readonly<Record<string, unknown>>;
  const descripcion = texto(embarque.tipoEmbarque);
  if (descripcion !== "") return descripcion;
  const id = texto(fuente.listaCoordinacion.tipoIdEmbarque);
  const catalogos = (fuente.catalogos ?? {}) as Readonly<Record<string, unknown>>;
  const transportes = Array.isArray(catalogos.transportes) ? catalogos.transportes : [];
  const opcion = transportes.find(
    (item: unknown) =>
      item != null && typeof item === "object" && texto((item as JsonRecord).value) === id,
  ) as JsonRecord | undefined;
  return id === "" ? "—" : texto(opcion?.label) || "—";
}

export type CartaReal = {
  carta: CartaInstrucciones;
  /** Lo guardado por área (las áreas que aún son de ejemplo no vienen). */
  guardados: PorArea<ValoresArea>;
  /** Filas guardadas de las áreas de filas (Producto). */
  filas: PorArea<readonly ValoresArea[]>;
};

/** Áreas que ya se leen y se guardan en la carta real. */
export const AREAS_CARTA_REAL: readonly IdAreaInstruccion[] = [
  "shipper",
  "consignatario",
  "notificacion",
  "producto",
  "facturacion",
  "detalles",
  "fechas",
];

/**
 * Áreas que no bloquean «Crear coordinación» del operador: Fechas y Seguimiento
 * (como `STEPS_NO_BLOQUEANTES` del módulo actual). Se ven incompletas, pero no frenan.
 */
export const AREAS_NO_BLOQUEAN_COORDINACION: readonly IdAreaInstruccion[] = [
  "fechas",
  "seguimiento",
];

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor);

const lista = (valor: unknown): string[] => (Array.isArray(valor) ? valor.map(String) : []);

const unir = (valores: readonly string[]): string => valores.join(SEPARADOR_CASILLAS);

const separar = (valor: string | undefined): string[] =>
  (valor ?? "").split(SEPARADOR_CASILLAS).filter(Boolean);

function asRecord(valor: unknown): JsonRecord {
  return valor && typeof valor === "object" && !Array.isArray(valor) ? (valor as JsonRecord) : {};
}

/** Sección `carta_*` guardada en `lista-coordinacion`. */
function seccionCarta(fuente: FuenteCarta, seccion: string): JsonRecord {
  return asRecord(fuente.cartaListaCoordinacionGuardada[seccion]);
}

/* ------------------------------- Lectura -------------------------------- */

/**
 * Shipper y Consignatario: lo que muestra el módulo actual
 * (`construirEntidadesPublicas`: carta → coordinación → cotización), con las
 * claves de los campos de v2.
 */
function valoresEntidad(entidad: JsonRecord, carta: JsonRecord, entidadId: unknown): ValoresArea {
  return {
    entidad_id: texto(entidad.entidad_id ?? entidadId),
    entidad_nombre: texto(entidad.nombre),
    entidad_pais: texto(entidad.paisDestino),
    direccion_recoleccion_ciudad: texto(entidad.ciudadDestino),
    entidad_industria: texto(entidad.industria),
    direccion_recoleccion: texto(entidad.direccionRecoleccion ?? entidad.direccion),
    direccion_recoleccion_pais: texto(carta.direccion_recoleccion_pais),
    direccion_recoleccion_depto: texto(entidad.departamentoDestino),
    direccion_recoleccion_muni: texto(entidad.municipioDestino),
    entidadcontacto_id: texto(entidad.entidadcontacto_id),
    _contacto_tipo_list: unir(lista(entidad._contacto_tipo_list)),
    entidad_contacto_nombre: texto(entidad.contacto),
    entidad_contacto_email: texto(entidad.email),
    entidad_contacto_telefono: texto(entidad.telefono ?? entidad.telefonos),
    entidad_nit: texto(entidad.nit),
  };
}

/** Detalles: `buildDetalleFromData` del módulo actual, con las opciones de v2. */
function valoresDetalles(fuente: FuenteCarta): ValoresArea {
  const detalles = buildDetalleFromData(fuente.detallesData);
  return {
    tipoPago: detalles.tipoPago,
    tipoCarga: detalles.tipoCarga,
    incoterm: detalles.incoterm,
    servicio: detalles.servicio,
    clasificacionCarga: detalles.clasificacionCarga,
    peligrosidad: unir(
      PELIGROSIDAD.filter((p) => detalles.peligrosidad.includes(p.value)).map((p) => p.label),
    ),
    documentosCropa: unir(
      CROPA_DOCS.filter((doc) => detalles.documentosCropa.includes(doc.key)).map(
        (doc) => doc.label,
      ),
    ),
    instruccionesManejo: detalles.instruccionesManejo,
  };
}

/**
 * Cargas de la carta o, si no hay, las de la coordinación (`listar-coordinacion-carga`,
 * en MAYÚSCULAS: `BULTOS`, `PESO`, `DESCRIPCION_CARGA`…) con las claves de la carta
 * (`cantidad`, `pesoTotal`, `descripcion`, `embCargaId`…), como `cargas.tsx` del
 * módulo actual (`normalizeCargaRows`). Sin esto, Producto salía vacío con las
 * cargas de BD y «Crear coordinación» no reconocía su `embCargaId`.
 */
function cargasDe(fuente: FuenteCarta): JsonRecord[] {
  const normalizadas = normalizeCargaRows(
    fuente.cargasCarta as CargaData[],
    fuente.unidadesMedida ?? [],
  );
  return fuente.cargasCarta.map((original, indice) => {
    const normalizada = normalizadas[indice];
    if (normalizada == null) return original;
    const { _gridId, ...carga } = normalizada;
    // Se conservan las claves extra de la carta; las crudas de BD (MAYÚSCULAS) no:
    // con ellas, un campo vaciado volvería a leerse con el valor de BD.
    const extra = Object.entries(original).filter(([clave]) => !/^[A-Z0-9_]+$/.test(clave));
    return { ...Object.fromEntries(extra), ...carga };
  });
}

/** Fila de Producto: posición de su carga guardada (no es un campo; al eliminar filas se corren). */
const INDICE_CARGA = "_indiceCarga";

/** Una carga guardada con las claves de Producto (las demás se conservan al guardar). */
function valoresCarga(
  carga: JsonRecord,
  indice: number,
  area: AreaInstruccion | undefined,
): ValoresArea {
  const claves = area?.grupos.flatMap((grupo) => grupo.campos.map((campo) => campo.key)) ?? [];
  return {
    ...Object.fromEntries(claves.map((clave) => [clave, texto(carga[clave])])),
    [INDICE_CARGA]: String(indice),
  };
}

/** Condiciones de la carta, con los mismos criterios que el módulo actual. */
function condicionesDe(fuente: FuenteCarta, detalles: ValoresArea): CondicionInstruccion[] {
  return [
    ...(fuente.showCropaDocs ? (["documentos-cropa"] as const) : []),
    ...(fuente.showFechas ? (["recoleccion"] as const) : []),
    ...(Number(detalles.clasificacionCarga) === CLASIFICACION_CARGA_PELIGROSA
      ? (["carga-peligrosa"] as const)
      : []),
    ...(separar(detalles.peligrosidad).includes("Cobertura de Seguro")
      ? (["cobertura-seguro"] as const)
      : []),
  ];
}

/** La carta guardada → encabezado, valores por área y filas de Producto. */
export function cartaDesdeFuente(
  fuente: FuenteCarta,
  areaProducto: AreaInstruccion | undefined,
): CartaReal {
  const { exportador, consignatario } = fuente.entidadesPublicas;
  const notificacion = fuente.notificacionesPublica;
  const facturacion = fuente.facturacionPublica;
  const detalles = valoresDetalles(fuente);
  const fila = fuente.filaCartaCliente ?? {};
  const codEstado = Number(fila.cod_estado ?? fila.COD_ESTADO ?? fila.ESTADO_ID);

  return {
    carta: {
      codFile: fuente.codFile,
      cliente: texto(facturacion.cliente) || texto(fuente.listaCoordinacion.cliente),
      transporte: transporteDe(fuente),
      // La coordinación no trae la operación (Exportación / Importación): no se muestra.
      operacion: "",
      estado: codEstado === COD_ESTADO_COMPLETADA ? "completada" : "incompleta",
      preCliente: fuente.esClientePreCliente,
      condiciones: condicionesDe(fuente, detalles),
    },
    guardados: {
      shipper: valoresEntidad(
        exportador,
        seccionCarta(fuente, "carta_shipper"),
        fuente.entidadIdShipperCoord,
      ),
      consignatario: valoresEntidad(
        consignatario,
        seccionCarta(fuente, "carta_consignatario"),
        fuente.entidadIdConsignatarioCoord,
      ),
      notificacion: {
        nombre: texto(notificacion.nombre),
        email: texto(notificacion.email),
        telefono: texto(notificacion.telefono),
        telefonoEmergencia: texto(notificacion.telefonoEmergencia),
      },
      // Facturación nunca parte de la carta: `construirFacturacionPublica` cae a
      // datos del exportador (`contactoExportador`, `nit`…), o sea, del shipper.
      // Como `facturacion-publica.tsx`, solo el maestro de la entidad cliente
      // (`CatalogosFacturacion` → `facturacionDelMaestro`), o el shipper elegido
      // (`facturacionDelShipper`); sin ninguno, vacía.
      facturacion: {
        cliente: "",
        direccionFiscal: "",
        clienteContacto: "",
        clienteContactoEmail: "",
        clienteContactoTelefono: "",
        numero: "",
      },
      detalles,
      fechas: { fecha_recoleccion: texto(exportador.fechaRecoleccion) },
    },
    filas: {
      producto: cargasDe(fuente).map((carga, indice) => valoresCarga(carga, indice, areaProducto)),
    },
  };
}

/* ------------------------------- Guardado ------------------------------- */

/** Claves cuyo valor cambió respecto a lo guardado. */
export function clavesModificadas(valores: ValoresArea, guardados: ValoresArea): string[] {
  return Object.keys(valores).filter(
    (clave) => (valores[clave] ?? "") !== (guardados[clave] ?? ""),
  );
}

/** Solo lo que cambió, con `_modificados` (lo que espera `buildCartaJson`). */
function cambiosDe(
  valores: ValoresArea,
  guardados: ValoresArea,
  convertir: (clave: string, valor: string) => unknown = (_clave, valor) => valor,
): JsonRecord | null {
  const claves = clavesModificadas(valores, guardados);
  if (claves.length === 0) return null;
  return {
    _modificados: claves,
    ...Object.fromEntries(claves.map((clave) => [clave, convertir(clave, valores[clave] ?? "")])),
  };
}

/** Casillas de la entidad: la carta guarda arreglos. */
const convertirEntidad = (clave: string, valor: string): unknown =>
  clave === "_contacto_tipo_list" ? separar(valor) : valor;

/** Detalles: casillas de v2 → códigos que guarda la carta. */
function convertirDetalles(clave: string, valor: string): unknown {
  if (clave === "peligrosidad") {
    return PELIGROSIDAD.filter((p) => separar(valor).includes(p.label)).map((p) => p.value);
  }
  if (clave === "documentosCropa") {
    return CROPA_DOCS.filter((doc) => separar(valor).includes(doc.label)).map((doc) => doc.key);
  }
  return valor;
}

/**
 * Filas de Producto → cargas de la carta: cada fila conserva lo que la carga
 * guardada (`INDICE_CARGA`) trae fuera de los campos de v2 (ids, CW); las
 * nuevas, solo sus campos. Los números van como número.
 */
function cargasDesdeFilas(
  filas: readonly ValoresArea[],
  cargasGuardadas: readonly JsonRecord[],
  area: AreaInstruccion,
): JsonRecord[] {
  const numericos = new Set(
    area.grupos.flatMap((grupo) =>
      grupo.campos.filter((campo) => campo.tipo === "numero").map((campo) => campo.key),
    ),
  );
  return filas.map(({ [INDICE_CARGA]: indice, ...fila }) => {
    const guardada = (indice == null ? undefined : cargasGuardadas[Number(indice)]) ?? {};
    return {
      ...guardada,
      ...Object.fromEntries(
        Object.entries(fila)
          // Vacío en una clave que la carga no traía: no se agrega.
          .filter(([clave, valor]) => valor !== "" || Object.hasOwn(guardada, clave))
          .map(([clave, valor]) => [
            clave,
            numericos.has(clave) && valor !== "" ? Number(valor) : valor,
          ]),
      ),
    };
  });
}

export type GuardadoArea = {
  area: AreaInstruccion;
  valores: ValoresArea;
  guardados: ValoresArea;
  /** Filas en pantalla (Producto). */
  filas?: readonly ValoresArea[] | undefined;
  /** Opciones de los selects del área: etiquetas de los cambios en la bitácora. */
  opciones?: OpcionesArea | undefined;
};

/** Lo ya guardado en la carta: base de cada guardado (no se pierden las otras áreas). */
function originalesDe(fuente: FuenteCarta) {
  const carta = fuente.jsonCartaCliente ?? {};
  return {
    listaCoordinacion: fuente.cartaListaCoordinacionGuardada,
    cargas: Array.isArray(carta["lista-coordinacion-carga"])
      ? (carta["lista-coordinacion-carga"] as JsonRecord[])
      : [],
    fechasMov: Array.isArray(carta["lista-coordinacion-fecha-mov"])
      ? (carta["lista-coordinacion-fecha-mov"] as JsonRecord[])
      : [],
  };
}

/**
 * La entidad elegida (o nueva) con lo que el usuario cambió
 * de sus datos (`buildEntidadRelacionadaSlim`, como `guardar-seccion-publica-payload.ts`);
 * el back la usa para actualizar el maestro de la entidad.
 */
function entidadRelacionadaDe(
  rol: "shipper" | "consignatario",
  valores: ValoresArea,
  entidades: readonly JsonRecord[],
): JsonRecord[] | null {
  const formulario: JsonRecord = {
    ...Object.fromEntries(
      Object.entries(valores).map(([clave, valor]) => [clave, convertirEntidad(clave, valor)]),
    ),
    _tipoEntidad: rol === "shipper" ? TIPO_ENTIDAD.shipper : TIPO_ENTIDAD.consignatario,
  };
  const id = valores.entidad_id ?? "";
  const raw = id === "" ? null : entidades.find((e) => String(e.entidad_id) === id);
  const slim = buildEntidadRelacionadaSlim(raw, formulario);
  return slim ? [slim] : null;
}

/**
 * Entidad guardada en la carta o en la coordinación (`resolveEntidadId`), sin
 * la preselección del shipper (`entidadIdShipperCoord` cae a la primera entidad
 * relacionada cuando no hay ninguna guardada).
 */
function entidadPersistida(fuente: FuenteCarta, rol: "shipper" | "consignatario"): string {
  return texto(resolveEntidadId(fuente.jsonCartaCliente ?? {}, fuente.listaCoordinacion, rol));
}

/** Campos del contacto de Shipper / Consignatario. */
const CLAVES_CONTACTO = [
  "entidadcontacto_id",
  "_contacto_tipo_list",
  "entidad_contacto_nombre",
  "entidad_contacto_email",
  "entidad_contacto_telefono",
] as const;

/** El contacto tal como está guardado en la carta (vacío si no hay). */
function contactoEnCarta(fuente: FuenteCarta, rol: "shipper" | "consignatario"): ValoresArea {
  const { exportador, consignatario } = fuente.entidadesPublicas;
  const seccion = rol === "shipper" ? "carta_shipper" : "carta_consignatario";
  const leidos = valoresEntidad(
    rol === "shipper" ? exportador : consignatario,
    seccionCarta(fuente, seccion),
    null,
  );
  return Object.fromEntries(CLAVES_CONTACTO.map((clave) => [clave, leidos[clave] ?? ""]));
}

/** Contacto nuevo de Shipper / Consignatario a registrar en el maestro (#471). */
export type ContactoNuevo = {
  entidad_id: number;
  entidadcontacto_nombre: string;
  entidadcontacto_email: string;
  entidadcontacto_telefono: string;
  lista_cod_tipo: string[];
};

/**
 * Contacto capturado con «Nuevo» (sin `entidadcontacto_id`) en una entidad que ya
 * existe: hay que registrarlo en el maestro para que tenga id y se pueda consultar
 * (sin id, `lista-entidad-contacto` no lo devuelve y el select no lo muestra).
 * `null` si no aplica (otra área, entidad nueva, contacto elegido o vacío).
 */
export function contactoNuevoDe({ area, valores }: GuardadoArea): ContactoNuevo | null {
  if (area.id !== "shipper" && area.id !== "consignatario") return null;
  const entidadId = Number(valores.entidad_id ?? "");
  if (!Number.isInteger(entidadId) || entidadId <= 0) return null;
  if ((valores.entidadcontacto_id ?? "") !== "") return null;
  const nombre = (valores.entidad_contacto_nombre ?? "").trim();
  const email = (valores.entidad_contacto_email ?? "").trim();
  const telefono = (valores.entidad_contacto_telefono ?? "").trim();
  if (nombre === "" && email === "" && telefono === "") return null;
  return {
    entidad_id: entidadId,
    entidadcontacto_nombre: nombre,
    entidadcontacto_email: email,
    entidadcontacto_telefono: telefono,
    lista_cod_tipo: separar(valores._contacto_tipo_list),
  };
}

/** El guardado con el id del contacto ya registrado (se guarda en la carta). */
export const conContactoId = (guardado: GuardadoArea, id: string): GuardadoArea => ({
  ...guardado,
  valores: { ...guardado.valores, entidadcontacto_id: id },
});

/**
 * Vista del cliente: id del contacto nuevo que el back registró al guardar
 * (`contactos_registrados: [{ entidad_id, entidadcontacto_id }]` de
 * `actualizar-json-link`, #471) para la entidad del área; `null` si no hay.
 */
export function contactoRegistradoDe(respuesta: unknown, guardado: GuardadoArea): string | null {
  if (contactoNuevoDe(guardado) == null) return null;
  const cuerpo = asRecord(asRecord(respuesta).data);
  const lista = cuerpo.contactos_registrados ?? asRecord(respuesta).contactos_registrados;
  const registro = (Array.isArray(lista) ? lista : [])
    .map(asRecord)
    .find((r) => String(r.entidad_id) === (guardado.valores.entidad_id ?? ""));
  const id = registro?.entidadcontacto_id;
  return id == null || id === "" ? null : String(id);
}

/**
 * Los valores de un área → payload de la carta (`buildCartaJson`, como
 * `useGuardarSeccionPrivada` del módulo actual), o `null` si no cambió nada.
 * Con `entidadesRelacionadas` (las dos vistas), Shipper y Consignatario
 * mandan también la entidad relacionada.
 */
export function payloadDeArea(
  fuente: FuenteCarta,
  { area, valores, guardados, filas }: GuardadoArea,
  { entidadesRelacionadas }: { entidadesRelacionadas?: readonly JsonRecord[] | undefined } = {},
): CartaJsonPayload | null {
  const originals = originalesDe(fuente);

  switch (area.id) {
    case "shipper":
    case "consignatario": {
      // Se compara contra la entidad que la carta ya tiene guardada, no contra
      // la que se preseleccionó al abrir (el shipper cae a la primera entidad
      // relacionada si la carta no trae ninguna): así la preselección también
      // se guarda y la otra vista la ve elegida.
      const persistida = entidadPersistida(fuente, area.id);
      // El contacto también se compara contra la carta (no contra el llenado al
      // cargar): el que se llenó solo con la entidad se guarda con el área, o la
      // carta quedaba sin contacto y las demás vistas y documentos no lo veían.
      const enCarta = contactoEnCarta(fuente, area.id);
      const mods = cambiosDe(
        valores,
        { ...guardados, ...enCarta, entidad_id: persistida },
        convertirEntidad,
      );
      if (mods == null) return null;
      const esShipper = area.id === "shipper";
      return buildCartaJson({
        originals,
        secciones: esShipper ? { shipperMods: mods } : { consignatarioMods: mods },
        entidades: {
          [esShipper ? "shipper" : "consignatario"]: {
            selected: valores.entidad_id,
            original: persistida,
            explicito: (mods._modificados as string[]).includes("entidad_id"),
          },
        },
        entidadRelacionada:
          entidadesRelacionadas == null
            ? null
            : entidadRelacionadaDe(area.id, valores, entidadesRelacionadas),
      });
    }
    case "notificacion": {
      const mods = cambiosDe(valores, guardados);
      if (mods == null) return null;
      // Como el módulo actual: la sección completa (no hay original en la coordinación).
      return buildCartaJson({
        originals,
        secciones: { notificacionesMods: { ...valores, ...mods } },
      });
    }
    case "fechas": {
      if (clavesModificadas(valores, guardados).length === 0) return null;
      return buildCartaJson({
        originals,
        secciones: { fechasMods: { fecha_recoleccion: valores.fecha_recoleccion ?? "" } },
      });
    }
    case "detalles": {
      const mods = cambiosDe(valores, guardados, convertirDetalles);
      if (mods == null) return null;
      // `buildCartaJson` reemplaza `carta_facturacion.detalles` completo: se
      // parte de lo ya guardado para no perder lo que no cambió.
      const previos = asRecord(seccionCarta(fuente, "carta_facturacion").detalles);
      const detalles = {
        ...previos,
        ...mods,
        _modificados: Array.from(
          new Set([...lista(previos._modificados), ...lista(mods._modificados)]),
        ),
      };
      const cropa = (mods._modificados as string[]).includes("documentosCropa")
        ? {
            cropa: Object.fromEntries(
              CROPA_DOCS.map((doc) => [
                doc.key,
                (mods.documentosCropa as string[]).includes(doc.key),
              ]),
            ),
          }
        : null;
      return buildCartaJson({
        originals,
        secciones: {
          facturacionMods: buildFacturacionMods(null, detalles),
          documentosMods: cropa,
        },
      });
    }
    case "producto": {
      const actuales = filas ?? [];
      return buildCartaJson({
        originals,
        secciones: {
          // Mismas cargas que se leyeron (las de la carta o, si no hay, las del embarque).
          cargas: cargasDesdeFilas(actuales, cargasDe(fuente), area),
          cargasChanged: true,
        },
      });
    }
    default:
      // Facturación es de consulta; las demás áreas aún no se guardan aquí.
      return null;
  }
}

/** «Completar» (cliente): la carta tal cual está guardada, para guardarla con estado Completada. */
export function payloadCompletar(fuente: FuenteCarta): CartaJsonPayload {
  return buildCartaJson({ originals: originalesDe(fuente) });
}
