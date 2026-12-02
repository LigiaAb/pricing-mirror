import { formatearFechaHora } from "@/shared/lib/date";
import type { NodoRecursivo, RamaRecursiva } from "../definir-reporte";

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

/** Fila de la tabla "Actividades heredadas": una actividad o un resultado final, con su nivel. */
export interface FilaHeredada<TFila extends ActividadHistorico> {
  /** Ruta del nodo (única, sirve de `key`). */
  clave: string;
  /** 0 = actividad raíz; 1 = resultado de la raíz; 2 = resultado de esa relacionada… */
  nivel: number;
  /** Actividad de la fila; null = resultado final (o relacionada que no se encontró). */
  actividad: TFila | null;
  /** Resultado de la actividad de arriba que generó la fila; null en la raíz. */
  resultado: ResultadoHistorico | null;
}

/**
 * Árbol del histórico en filas planas (en orden, con su nivel) para la tabla "Actividades
 * heredadas". Las `extras` (relacionadas que no entraron por los filtros) se muestran sin sus
 * resultados: no se expanden, y una fila del reporte que solo colgaba de una extra queda como raíz.
 */
export function filasHeredadas<TFila extends ActividadHistorico>(
  filas: readonly TFila[],
  extras: readonly TFila[] = [],
): FilaHeredada<TFila>[] {
  const sinResultados = extras.map((extra) => ({ ...extra, resultados: [] }));
  const salida: FilaHeredada<TFila>[] = [];
  const recorrer = (nodos: readonly NodoResultado<TFila>[]) => {
    for (const { clave, nivel, actividad, resultado, hijos } of nodos) {
      salida.push({ clave, nivel, actividad, resultado });
      recorrer(hijos);
    }
  };
  for (const raiz of armarArbol(filas, sinResultados)) {
    salida.push({ clave: raiz.clave, nivel: 0, actividad: raiz.fila, resultado: null });
    recorrer(raiz.hijos);
  }
  return salida;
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
