import type { ColumnaTabla, TreeNode } from "@/features/pricing/shared";
import type { CampoConfig } from "@/shared/components/tabla-double/niveles-builder";
import { formatearFechaHora } from "@/shared/lib/date";
import type { ColumnaReporte, NodoRecursivo, RamaRecursiva } from "../definir-reporte";
import type { Resumen } from "../resumen-agrupado";

/**
 * Histórico de actividades agrupado por resultados (#360): árbol actividad → resultados →
 * resultados de la actividad relacionada → …
 *
 * La consulta no trae la actividad padre: la relación sale de `resultados[].COD_ACTIVIDAD`
 * (la actividad de seguimiento que creó ese resultado). Un resultado sin `COD_ACTIVIDAD` es
 * un resultado final (no generó actividad).
 */

/** Elemento del JSON `resultado` de `lista-actividades-filtrable`. */
export interface ResultadoHistorico {
  COD_ACTIVIDAD?: string | number | null;
  NOM_TIPO?: string;
  DESCRIPCION?: string;
  FECHA_PROGRAMADA?: string;
  REFERENCIA?: string | null;
}

/** Lo que el árbol necesita de cada actividad. */
export interface ActividadHistorico {
  cod_actividad: string | number;
  resultados: readonly ResultadoHistorico[];
}

export interface NodoResultado<TFila extends ActividadHistorico> {
  /** Ruta del nodo (única): sirve de `key` y para recordar si está abierto. */
  clave: string;
  nivel: number;
  resultado: ResultadoHistorico;
  /** Actividad relacionada (seguimiento); null si es resultado final o no se encontró. */
  actividad: TFila | null;
  hijos: NodoResultado<TFila>[];
}

export interface NodoActividad<TFila extends ActividadHistorico> {
  clave: string;
  fila: TFila;
  hijos: NodoResultado<TFila>[];
}

/** Máximo de niveles de seguimiento que se recorren (corta cadenas anómalas). */
export const MAX_NIVELES = 10;

/** Código de la actividad relacionada del resultado, o null. */
export function codigoRelacionado(resultado: ResultadoHistorico): string | null {
  const codigo = resultado.COD_ACTIVIDAD;
  return codigo == null || codigo === "" ? null : String(codigo);
}

/** Códigos de actividades relacionadas que no están en `conocidas`. */
export function codigosFaltantes(
  filas: readonly ActividadHistorico[],
  conocidas: ReadonlySet<string>,
): string[] {
  const faltantes = new Set<string>();
  for (const fila of filas) {
    for (const resultado of fila.resultados) {
      const codigo = codigoRelacionado(resultado);
      if (codigo && !conocidas.has(codigo)) faltantes.add(codigo);
    }
  }
  return [...faltantes];
}

/**
 * Arma el árbol. Raíces: las `filas` del reporte que no son seguimiento de otra fila.
 * `extras`: actividades relacionadas que no entraron por los filtros (no son raíz).
 */
export function armarArbol<TFila extends ActividadHistorico>(
  filas: readonly TFila[],
  extras: readonly TFila[] = [],
): NodoActividad<TFila>[] {
  const porCodigo = new Map<string, TFila>();
  for (const fila of [...extras, ...filas]) porCodigo.set(String(fila.cod_actividad), fila);

  const hijas = new Set<string>();
  for (const fila of porCodigo.values()) {
    for (const resultado of fila.resultados) {
      const codigo = codigoRelacionado(resultado);
      if (codigo && codigo !== String(fila.cod_actividad)) hijas.add(codigo);
    }
  }

  const resultadosDe = (
    fila: TFila,
    clavePadre: string,
    nivel: number,
    ancestros: ReadonlySet<string>,
  ): NodoResultado<TFila>[] =>
    fila.resultados.map((resultado, indice) => {
      const clave = `${clavePadre}/${indice}`;
      const codigo = codigoRelacionado(resultado);
      const actividad = codigo ? (porCodigo.get(codigo) ?? null) : null;
      // Un ciclo (la actividad ya está arriba en la rama) o demasiados niveles: sin hijos.
      const seguir =
        actividad !== null && codigo !== null && !ancestros.has(codigo) && nivel < MAX_NIVELES;
      return {
        clave,
        nivel,
        resultado,
        actividad,
        hijos:
          seguir && actividad
            ? resultadosDe(actividad, clave, nivel + 1, new Set([...ancestros, String(codigo)]))
            : [],
      };
    });

  const nodoRaiz = (fila: TFila): NodoActividad<TFila> => {
    const clave = String(fila.cod_actividad);
    return { clave, fila, hijos: resultadosDe(fila, clave, 1, new Set([clave])) };
  };
  const raices = filas.filter((fila) => !hijas.has(String(fila.cod_actividad))).map(nodoRaiz);

  // Una fila que no quedó en ningún árbol (p. ej. un ciclo de seguimientos) también es raíz.
  const enArbol = new Set<string>();
  const marcar = (nodos: readonly NodoResultado<TFila>[]) => {
    for (const nodo of nodos) {
      if (nodo.actividad) enArbol.add(String(nodo.actividad.cod_actividad));
      marcar(nodo.hijos);
    }
  };
  for (const raiz of raices) {
    enArbol.add(raiz.clave);
    marcar(raiz.hijos);
  }
  for (const fila of filas) {
    const codigo = String(fila.cod_actividad);
    if (enArbol.has(codigo)) continue;
    const raiz = nodoRaiz(fila);
    raices.push(raiz);
    enArbol.add(codigo);
    marcar(raiz.hijos);
  }
  return raices;
}

/** Claves de todos los nodos con hijos (para "Expandir todo"). */
export function clavesExpandibles<TFila extends ActividadHistorico>(
  arbol: readonly NodoActividad<TFila>[],
): string[] {
  const claves: string[] = [];
  const recorrer = (nodos: readonly NodoResultado<TFila>[]) => {
    for (const nodo of nodos) {
      if (nodo.hijos.length) {
        claves.push(nodo.clave);
        recorrer(nodo.hijos);
      }
    }
  };
  for (const raiz of arbol) {
    if (raiz.hijos.length) {
      claves.push(raiz.clave);
      recorrer(raiz.hijos);
    }
  }
  return claves;
}

/** Códigos por consulta (van en la URL). */
const CODIGOS_POR_CONSULTA = 200;

/**
 * Actividades relacionadas que no entraron por los filtros, nivel por nivel (máximo
 * `niveles`, por defecto `MAX_NIVELES`), pedidas por código en lotes.
 */
export async function buscarRelacionadas<TFila extends ActividadHistorico>(
  filas: readonly TFila[],
  consultarPorCodigos: (codigos: readonly string[]) => Promise<TFila[]>,
  niveles = MAX_NIVELES,
): Promise<TFila[]> {
  const conocidas = new Set(filas.map((f) => String(f.cod_actividad)));
  const extras: TFila[] = [];
  let pendientes = codigosFaltantes(filas, conocidas);
  for (let nivel = 0; pendientes.length && nivel < niveles; nivel++) {
    const lotes: string[][] = [];
    for (let i = 0; i < pendientes.length; i += CODIGOS_POR_CONSULTA) {
      lotes.push(pendientes.slice(i, i + CODIGOS_POR_CONSULTA));
    }
    const nuevas = (await Promise.all(lotes.map(consultarPorCodigos))).flat();
    for (const codigo of pendientes) conocidas.add(codigo);
    const vistas = new Set(extras.map((e) => String(e.cod_actividad)));
    const agregadas = nuevas.filter((f) => !vistas.has(String(f.cod_actividad)));
    extras.push(...agregadas);
    pendientes = codigosFaltantes(agregadas, conocidas);
  }
  return extras;
}

/** Datos de la actividad que se muestran en el texto de la rama. */
export interface ActividadEtiqueta extends ActividadHistorico {
  nom_tipo: string;
  nombre_cliente: string;
  estado_desc: string;
  fecha_programada: string;
}

const LARGO_DESCRIPCION = 60;

const unir = (partes: readonly (string | undefined | null)[]) =>
  partes.filter((p) => p?.trim()).join(" · ");

function recortar(texto: string | undefined): string {
  const limpio = (texto ?? "").replace(/\s+/g, " ").trim();
  return limpio.length > LARGO_DESCRIPCION ? `${limpio.slice(0, LARGO_DESCRIPCION)}…` : limpio;
}

/**
 * Árbol → ramas del Resumen agrupado. Raíz: `#123 · VISITA · CLIENTE · ESTADO`. Resultado con
 * actividad: `LLAMADA → #124 · EN PROCESO · fecha` (la actividad relacionada en la misma
 * línea). Resultado final: `TIPO (resultado final) · descripción`. Solo cuentan en las medidas
 * las actividades que son filas del reporte.
 */
export function ramasPorResultados<TFila extends ActividadEtiqueta>(
  arbol: readonly NodoActividad<TFila>[],
  filasReporte: readonly TFila[],
): RamaRecursiva<TFila>[] {
  const delReporte = new Set<TFila>(filasReporte);
  const convertir = (nodos: readonly NodoResultado<TFila>[]): NodoRecursivo<TFila>[] =>
    nodos.map((nodo) => {
      const { resultado, actividad } = nodo;
      const tipo = resultado.NOM_TIPO?.trim() || "RESULTADO";
      const label = actividad
        ? unir([
            `${tipo} → #${actividad.cod_actividad}`,
            actividad.estado_desc,
            actividad.fecha_programada ? formatearFechaHora(actividad.fecha_programada) : "",
          ])
        : codigoRelacionado(resultado)
          ? unir([`${tipo} → #${codigoRelacionado(resultado)}`, recortar(resultado.DESCRIPCION)])
          : unir([`${tipo} (resultado final)`, recortar(resultado.DESCRIPCION)]);
      return {
        id: nodo.clave,
        label,
        fila: actividad,
        contar: actividad !== null && delReporte.has(actividad),
        hijos: convertir(nodo.hijos),
      };
    });
  return arbol.map(({ fila, hijos }) => ({
    fila,
    label: unir([`#${fila.cod_actividad}`, fila.nom_tipo, fila.nombre_cliente, fila.estado_desc]),
    hijos: convertir(hijos),
  }));
}

// ── Actividades heredadas (#379): el formato del Resumen agrupado, con información ──

/** Lo que la tabla "Actividades heredadas" muestra de cada actividad. */
export interface ActividadHeredada extends ActividadEtiqueta {
  asesor: string;
  fecha_creada: string;
  objetivo_actividad_desc: string;
}

const fecha = (valor: string | undefined | null) => (valor ? formatearFechaHora(valor) : "");

/** Columnas de información (texto) de "Actividades heredadas": las del detalle del reporte. */
const COLUMNAS_HEREDADAS: {
  key: string;
  label: string;
  actividad?: (a: ActividadHeredada) => string;
  resultado?: (r: ResultadoHistorico) => string;
}[] = [
  { key: "tipo", label: "Tipo", actividad: (a) => a.nom_tipo },
  { key: "asesor", label: "Asesor", actividad: (a) => a.asesor },
  { key: "cliente", label: "Cliente", actividad: (a) => a.nombre_cliente },
  { key: "estado", label: "Estado", actividad: (a) => a.estado_desc },
  { key: "programacion", label: "Fecha de programación", actividad: (a) => fecha(a.fecha_creada) },
  { key: "ejecucion", label: "Fecha de ejecución", actividad: (a) => fecha(a.fecha_programada) },
  { key: "objetivo", label: "Objetivo", actividad: (a) => a.objetivo_actividad_desc },
  { key: "resultado", label: "Tipo de resultado", resultado: (r) => r.NOM_TIPO ?? "" },
  { key: "comentarios", label: "Comentarios", resultado: (r) => r.DESCRIPCION ?? "" },
  {
    key: "reprogramacion",
    label: "Fecha de reprogramación",
    resultado: (r) => fecha(r.FECHA_PROGRAMADA),
  },
];

const SIN_DATO = "SIN DATO";

/**
 * "Actividades heredadas" en el formato del Resumen agrupado (`TablaDouble`): TOTAL GENERAL →
 * niveles de "Personaliza tu reporte" → cada actividad del reporte → sus resultados con la
 * actividad que generaron → … En lugar de cantidades, las columnas son la información de la
 * actividad (y del resultado que la generó). Las `extras` (relacionadas que no entraron por los
 * filtros) van sin sus resultados (no se expanden); una fila del reporte que solo colgaba de una
 * de ellas queda como actividad raíz.
 */
export function resumenHeredado<TFila extends ActividadHeredada>(
  filas: readonly TFila[],
  extras: readonly TFila[],
  niveles: readonly CampoConfig[],
  columnas: readonly ColumnaReporte<TFila>[],
): Resumen {
  const columnasTabla: ColumnaTabla[] = COLUMNAS_HEREDADAS.map(({ key, label }) => ({
    key,
    label,
    texto: true,
    excluirTotal: true,
  }));
  if (!filas.length) return { data: [], columnas: columnasTabla };

  const porId = new Map(columnas.map((c) => [c.id, c]));
  const textoNivel = (campo: string, fila: TFila) => {
    const valor = porId.get(campo)?.valor(fila);
    const limpio = valor == null ? "" : String(valor).trim();
    return limpio || SIN_DATO;
  };
  const valores = (actividad: TFila | null, resultado: ResultadoHistorico | null) =>
    Object.fromEntries(
      COLUMNAS_HEREDADAS.map((c) => [
        c.key,
        (actividad && c.actividad?.(actividad)) || (resultado && c.resultado?.(resultado)) || "",
      ]),
    );
  const nodoResultado = (nodo: NodoResultado<TFila>, idPadre: string): TreeNode => {
    const { resultado, actividad } = nodo;
    const tipo = resultado.NOM_TIPO?.trim() || "RESULTADO";
    const codigo = actividad ? String(actividad.cod_actividad) : codigoRelacionado(resultado);
    const id = `${idPadre}/${nodo.clave}`;
    return {
      id,
      label: codigo ? `${tipo} → #${codigo}` : `${tipo} (resultado final)`,
      values: valores(actividad, resultado),
      children: nodo.hijos.map((hijo) => nodoResultado(hijo, id)),
    };
  };

  type Grupo = { id: string; label: string; hijos: Map<string, Grupo>; actividades: TreeNode[] };
  const nuevoGrupo = (id: string, label: string): Grupo => ({
    id,
    label,
    hijos: new Map(),
    actividades: [],
  });
  const raiz = nuevoGrupo("total", "TOTAL GENERAL");

  const sinResultados = extras.map((extra) => ({ ...extra, resultados: [] }));
  const arbol = [...armarArbol(filas, sinResultados)].sort(
    (a, b) => Number(a.fila.cod_actividad) - Number(b.fila.cod_actividad),
  );
  for (const { clave, fila, hijos } of arbol) {
    let grupo = raiz;
    for (const nivel of niveles) {
      const valor = textoNivel(nivel.campo, fila);
      let hijo = grupo.hijos.get(valor);
      if (!hijo) {
        hijo = nuevoGrupo(`${grupo.id}|${nivel.campo}:${valor}`, valor);
        grupo.hijos.set(valor, hijo);
      }
      grupo = hijo;
    }
    const id = `${grupo.id}|a:${clave}`;
    grupo.actividades.push({
      id,
      label: `#${fila.cod_actividad}`,
      values: valores(fila, null),
      children: hijos.map((hijo) => nodoResultado(hijo, id)),
    });
  }

  const vacios = valores(null, null);
  const aTreeNode = (grupo: Grupo): TreeNode => ({
    id: grupo.id,
    label: grupo.label,
    values: vacios,
    children: [
      ...[...grupo.hijos.values()].sort((a, b) => a.label.localeCompare(b.label)).map(aTreeNode),
      ...grupo.actividades,
    ],
  });
  return { data: [aTreeNode(raiz)], columnas: columnasTabla };
}
