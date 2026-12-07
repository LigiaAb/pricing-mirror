/* ==========================================================================
 * BITÁCORA DE CAMBIOS DE LA CARTA
 *
 * Quién (cliente u operador), qué (área, acción y campos: antes → después) y
 * cuándo. Real (#385): se guarda en el histórico de la coordinación
 * (`COORDINACION_HISTORICO`, rutas `insertar-historico-coordinacion` y
 * `lista-historico-coordinacion`) con el tipo `ACTUALIZA` y
 * `origen: "carta-instrucciones"` (`registroBitacora` / `entradasDesdeHistorico`);
 * sin datos reales, ejemplo (`BITACORA_MAQUETA`). El cliente no tiene usuario
 * para esas rutas: lo suyo (guardar y «Completar») viaja en el mismo guardado de
 * la carta (`bitacora_carta`, `jsonBitacora`) y el back lo registra en el
 * histórico del embarque del link.
 *
 * Solo la ve el operador (`VE_BITACORA`); el cliente no tiene bitácora. Se
 * registra todo: cada acción (guardar, agregar, editar, eliminar, subir,
 * completar) con todos los campos que cambiaron, de los dos actores.
 * ========================================================================== */

import { areasDe } from "./areas";
import type { GuardadoArea } from "./carta-real";
import type { ValoresArea } from "./estado";
import type { ActorInstrucciones, AreaInstruccion, IdAreaInstruccion, OpcionesArea } from "./tipos";

/** Actores que ven la bitácora (validado en #336: el cliente no). */
export const VE_BITACORA: readonly ActorInstrucciones[] = ["operador"];

export type AccionBitacora = "guardo" | "agrego" | "edito" | "elimino" | "subio" | "completo";

/** Texto de cada acción (va antes del nombre del área: «Guardó Shipper»). */
export const ACCIONES_BITACORA: Record<AccionBitacora, string> = {
  guardo: "Guardó",
  agrego: "Agregó en",
  edito: "Editó en",
  elimino: "Eliminó en",
  subio: "Subió en",
  completo: "Completó",
};

export type CambioCampo = { campo: string; antes: string; despues: string };

export type EntradaBitacora = {
  id: string;
  /** ISO. */
  fecha: string;
  actor: ActorInstrucciones;
  usuario: string;
  /** Área del cambio; sin área = la carta (ej. «Completó la carta»). */
  area?: IdAreaInstruccion;
  accion: AccionBitacora;
  cambios: readonly CambioCampo[];
};

export const BITACORA_MAQUETA: readonly EntradaBitacora[] = [
  {
    id: "1",
    fecha: "2026-11-27T15:10:00.000Z",
    actor: "operador",
    usuario: "Ana Pérez",
    area: "rutas",
    accion: "agrego",
    cambios: [{ campo: "Tramo", antes: "", despues: "GUA → SAL (AV 625)" }],
  },
  {
    id: "2",
    fecha: "2026-11-27T15:12:00.000Z",
    actor: "operador",
    usuario: "Ana Pérez",
    area: "rutas",
    accion: "agrego",
    cambios: [{ campo: "Tramo", antes: "", despues: "SAL → MIA (AV 580)" }],
  },
  {
    id: "3",
    fecha: "2026-11-28T14:05:00.000Z",
    actor: "cliente",
    usuario: "María López",
    area: "shipper",
    accion: "guardo",
    cambios: [
      { campo: "Dirección de Recolección", antes: "", despues: "Km 52 carretera a Puerto Quetzal" },
      { campo: "Teléfono contacto", antes: "+502 5555 0100", despues: "+502 5555 0101" },
    ],
  },
  {
    id: "4",
    fecha: "2026-11-28T14:20:00.000Z",
    actor: "cliente",
    usuario: "María López",
    area: "producto",
    accion: "agrego",
    cambios: [{ campo: "Producto", antes: "", despues: "Muestras de café tostado (2 cajas)" }],
  },
  {
    id: "5",
    fecha: "2026-11-28T14:31:00.000Z",
    actor: "cliente",
    usuario: "María López",
    area: "documentos",
    accion: "subio",
    cambios: [{ campo: "Hoja de Seguridad", antes: "", despues: "msds-cafe.pdf" }],
  },
  {
    id: "6",
    fecha: "2026-11-28T15:00:00.000Z",
    actor: "operador",
    usuario: "Ana Pérez",
    area: "seguimiento",
    accion: "agrego",
    cambios: [{ campo: "Seguimiento", antes: "", despues: "Llamada para confirmar datos" }],
  },
  {
    id: "7",
    fecha: "2026-11-30T16:40:00.000Z",
    actor: "operador",
    usuario: "Ana Pérez",
    area: "rutas",
    accion: "edito",
    cambios: [{ campo: "Nro. Vuelo (tramo 2)", antes: "AV 582", despues: "AV 580" }],
  },
  {
    id: "8",
    fecha: "2026-12-01T13:15:00.000Z",
    actor: "cliente",
    usuario: "María López",
    area: "detalles",
    accion: "guardo",
    cambios: [
      {
        campo: "Tipo de servicio",
        antes: "Aeropuerto a aeropuerto",
        despues: "Puerta a aeropuerto",
      },
      { campo: "Clasificación de carga", antes: "General", despues: "Peligrosa" },
    ],
  },
];

/** Entradas de la bitácora (de la más reciente a la más antigua), de un área o de todas. */
export function bitacoraDe({
  actor,
  area,
  de,
  entradas = BITACORA_MAQUETA,
}: {
  actor: ActorInstrucciones;
  /** Solo las de esta área. */
  area?: IdAreaInstruccion | undefined;
  /** Solo las de este actor (filtro del operador). */
  de?: ActorInstrucciones | undefined;
  entradas?: readonly EntradaBitacora[];
}): EntradaBitacora[] {
  const visibles = new Set(areasDe(actor).map((a) => a.id));
  return entradas
    .filter(
      (entrada) =>
        (entrada.area == null || visibles.has(entrada.area)) &&
        (area == null || entrada.area === area) &&
        (de == null || entrada.actor === de),
    )
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/** Marca de las entradas de la carta en el histórico de la coordinación. */
export const ORIGEN_BITACORA = "carta-instrucciones";

/** Tipo del histórico (`TIPO_TABLA` HISTORICO_COORDINACION) con que se registra. */
export const TIPO_HISTORICO_BITACORA = "ACTUALIZA";

/** Separador de las casillas (como `SEPARADOR_CASILLAS` de `campos.tsx`; aquí sin React). */
const SEPARADOR = "|";

/**
 * Campos que cambiaron en un guardado: etiqueta del campo y valores antes →
 * después (con la etiqueta de su opción si es un select o casillas).
 */
export function cambiosDeArea(
  area: AreaInstruccion,
  valores: ValoresArea,
  guardados: ValoresArea,
  opciones: OpcionesArea = {},
): CambioCampo[] {
  const etiqueta = (clave: string, valor: string) =>
    valor
      .split(SEPARADOR)
      .filter(Boolean)
      .map((parte) => opciones[clave]?.find((opcion) => opcion.value === parte)?.label ?? parte)
      .join(", ");
  return area.grupos
    .flatMap((grupo) => grupo.campos)
    .filter((campo) => (valores[campo.key] ?? "") !== (guardados[campo.key] ?? ""))
    .map((campo) => ({
      campo: campo.label,
      antes: etiqueta(campo.key, guardados[campo.key] ?? ""),
      despues: etiqueta(campo.key, valores[campo.key] ?? ""),
    }));
}

/** Lo que se guarda en `json_modificacion` del histórico. */
export type RegistroBitacora = {
  origen: typeof ORIGEN_BITACORA;
  actor: ActorInstrucciones;
  area?: IdAreaInstruccion | undefined;
  accion: AccionBitacora;
  cambios: readonly CambioCampo[];
};

/**
 * Cambios de un guardado: los campos que cambiaron o, en Producto (filas), cuántos
 * productos quedaron (`productosAntes` = los guardados).
 */
export function cambiosDeGuardado(guardado: GuardadoArea, productosAntes: number): CambioCampo[] {
  const { area, valores, guardados, filas, opciones } = guardado;
  return filas == null
    ? cambiosDeArea(area, valores, guardados, opciones)
    : [{ campo: "Productos", antes: String(productosAntes), despues: String(filas.length) }];
}

/** `json_modificacion` del histórico (texto). */
export function jsonBitacora(registro: Omit<RegistroBitacora, "origen">): string {
  return JSON.stringify({ origen: ORIGEN_BITACORA, ...registro });
}

/** Cuerpo de `insertar-historico-coordinacion` (el JSON va como texto). */
export function registroBitacora(
  embarqueId: number,
  registro: Omit<RegistroBitacora, "origen">,
): Record<string, unknown> {
  return {
    embarque_id: embarqueId,
    cod_tipo: TIPO_HISTORICO_BITACORA,
    json_previo: "{}",
    json_modificacion: jsonBitacora(registro),
  };
}

const ACCIONES = Object.keys(ACCIONES_BITACORA) as AccionBitacora[];
const texto = (valor: unknown) => (valor == null ? "" : String(valor));

/** JSON del histórico: llega como texto o ya como objeto. */
function json(valor: unknown): Record<string, unknown> | null {
  if (valor != null && typeof valor === "object") return valor as Record<string, unknown>;
  if (typeof valor !== "string" || valor === "") return null;
  try {
    const leido: unknown = JSON.parse(valor);
    return leido != null && typeof leido === "object" ? (leido as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Filas de `lista-historico-coordinacion` → entradas de la bitácora. Solo las
 * de la carta (`origen`); las demás del histórico (creación, cambios de estado
 * de la coordinación) no van aquí. La fecha llega con «Z» pero es hora de
 * Guatemala (como las actividades): se le quita la zona.
 */
export function entradasDesdeHistorico(filas: readonly unknown[]): EntradaBitacora[] {
  const areas = new Set<string>(areasDe("operador").map((area) => area.id));
  return filas.flatMap((fila): EntradaBitacora[] => {
    if (fila == null || typeof fila !== "object") return [];
    const datos = fila as Record<string, unknown>;
    const registro = json(datos.JSON_MODIFICACIONES ?? datos.json_modificaciones);
    if (registro?.origen !== ORIGEN_BITACORA) return [];
    const accion = ACCIONES.find((a) => a === registro.accion);
    if (accion == null) return [];
    const actor: ActorInstrucciones = registro.actor === "cliente" ? "cliente" : "operador";
    const area = texto(registro.area);
    const cambios = Array.isArray(registro.cambios)
      ? registro.cambios.flatMap((cambio: unknown): CambioCampo[] => {
          if (cambio == null || typeof cambio !== "object") return [];
          const c = cambio as Record<string, unknown>;
          return [{ campo: texto(c.campo), antes: texto(c.antes), despues: texto(c.despues) }];
        })
      : [];
    return [
      {
        id: texto(datos.HISTORICO_EMB_ID ?? datos.historico_emb_id),
        fecha: texto(datos.FECHA_EVENTO ?? datos.fecha_evento).replace(/(Z|[+-]\d{2}:\d{2})$/, ""),
        actor,
        usuario:
          texto(datos.USUARIO_EVENTO ?? datos.usuario_evento) ||
          (actor === "cliente" ? "Cliente" : "Operador"),
        ...(areas.has(area) ? { area: area as IdAreaInstruccion } : {}),
        accion,
        cambios,
      },
    ];
  });
}
