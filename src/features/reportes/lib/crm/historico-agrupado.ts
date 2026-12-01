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
