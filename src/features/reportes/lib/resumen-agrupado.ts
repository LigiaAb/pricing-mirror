import type { ColumnaTabla, TreeNode } from "@/features/pricing/shared";
import type { CampoConfig } from "@/shared/components/tabla-double/niveles-builder";
import type { ColumnaReporte, NodoRecursivo, RamaRecursiva } from "./definir-reporte";

/**
 * RESUMEN AGRUPADO (tabla dinámica genérica, igual que la de Reportes de pricing)
 *
 * Arma el árbol que dibuja `TablaDouble` (mismo formato que `construirTablaKpi` de pricing):
 * un nodo raíz "TOTAL GENERAL" con las filas agrupadas por los niveles elegidos en
 * "Personaliza tu reporte" (`NivelesBuilder`) y columnas por un campo (o ninguna).
 * Medidas: cantidad de registros, la suma de cada columna `sumable` y, al final, cada columna
 * `calculada` (con las sumas de su grupo, ej. HR %).
 */

export interface ConfiguracionResumen {
  /** Niveles de filas, en el orden en que se agrupan. */
  niveles: CampoConfig[];
  /** Campo de columnas; "" = sin columnas (solo el total). */
  columna: string;
  /** Agrupación recursiva del reporte (`recursivo` de la definición) encendida. */
  recursivo?: boolean | undefined;
}

const SIN_DATO = "SIN DATO";

/** Grupo de columnas del total (siempre al final). */
const CLAVE_TOTAL = "__total__";

/** Campos de una definición que se pueden agrupar (filas o columnas). */
export const camposAgrupables = <TFila>(columnas: readonly ColumnaReporte<TFila>[]) =>
  columnas.filter((c) => c.agrupable).map<CampoConfig>((c) => ({ campo: c.id, etiqueta: c.label }));

interface Medida<TFila> {
  key: string;
  etiqueta: string;
  valor: (fila: TFila) => number;
}

function medidasDe<TFila>(columnas: readonly ColumnaReporte<TFila>[]): Medida<TFila>[] {
  return [
    { key: "cantidad", etiqueta: "Cantidad", valor: () => 1 },
    ...columnas
      .filter((c) => c.sumable)
      .map((c) => ({
        key: c.id,
        etiqueta: c.label,
        valor: (fila: TFila) => {
          const n = Number(c.valor(fila));
          return Number.isFinite(n) ? n : 0;
        },
      })),
  ];
}

type Nodo = {
  id: string;
  label: string;
  sumas: Map<string, number[]>;
  hijos: Map<string, Nodo>;
};

const nuevoNodo = (id: string, label: string): Nodo => ({
  id,
  label,
  sumas: new Map(),
  hijos: new Map(),
});

export interface Resumen {
  /** Un nodo raíz "TOTAL GENERAL" con los niveles debajo (vacío sin filas). */
  data: TreeNode[];
  columnas: ColumnaTabla[];
}

export function calcularResumen<TFila>(
  filas: readonly TFila[],
  columnas: readonly ColumnaReporte<TFila>[],
  config: ConfiguracionResumen,
  /** Ramas de la agrupación recursiva: cada fila dentro de una rama se agrupa con su raíz. */
  ramas?: readonly RamaRecursiva<TFila>[],
): Resumen {
  const porId = new Map(columnas.map((c) => [c.id, c]));
  const texto = (campo: string, fila: TFila) => {
    const valor = porId.get(campo)?.valor(fila);
    const limpio = valor == null ? "" : String(valor).trim();
    return limpio || SIN_DATO;
  };
  const medidas = medidasDe(columnas);
  const calculadas = columnas.filter((c) => c.calculada);
  const raiz = nuevoNodo("total", "TOTAL GENERAL");
  const valoresColumna = new Set<string>();

  const sumarEn = (nodo: Nodo, grupo: string, valores: number[]) => {
    for (const clave of grupo === CLAVE_TOTAL ? [CLAVE_TOTAL] : [grupo, CLAVE_TOTAL]) {
      const suma = nodo.sumas.get(clave) ?? medidas.map(() => 0);
      valores.forEach((v, i) => {
        suma[i] = (suma[i] ?? 0) + v;
      });
      nodo.sumas.set(clave, suma);
    }
  };

  // Recursivo: cada fila de una rama se agrupa por los niveles de su fila raíz.
  const raizDe = new Map<TFila, TFila>();
  const marcarRama = (raizRama: TFila, nodos: readonly NodoRecursivo<TFila>[]) => {
    for (const n of nodos) {
      if (n.contar && n.fila !== null) raizDe.set(n.fila, raizRama);
      marcarRama(raizRama, n.hijos);
    }
  };
  for (const rama of ramas ?? []) {
    raizDe.set(rama.fila, rama.fila);
    marcarRama(rama.fila, rama.hijos);
  }

  /** Nodo hoja (último nivel) de la fila; lo crea si no existe y suma en el camino. */
  const hojaDe = (filaNiveles: TFila, grupo: string, valores: number[] | null) => {
    let nodo = raiz;
    if (valores) sumarEn(nodo, grupo, valores);
    for (const nivel of config.niveles) {
      const valor = texto(nivel.campo, filaNiveles);
      let hijo = nodo.hijos.get(valor);
      if (!hijo) {
        hijo = nuevoNodo(`${nodo.id}|${nivel.campo}:${valor}`, valor);
        nodo.hijos.set(valor, hijo);
      }
      nodo = hijo;
      if (valores) sumarEn(nodo, grupo, valores);
    }
    return nodo;
  };
  const grupoDe = (fila: TFila) => (config.columna ? texto(config.columna, fila) : CLAVE_TOTAL);

  for (const fila of filas) {
    const valores = medidas.map((m) => m.valor(fila));
    const grupo = grupoDe(fila);
    if (grupo !== CLAVE_TOTAL) valoresColumna.add(grupo);
    hojaDe(raizDe.get(fila) ?? fila, grupo, valores);
  }

  // Ramas debajo de la hoja de su raíz; cada nodo con las medidas de su subárbol.
  const nodoRama = (
    padre: Nodo,
    id: string,
    label: string,
    fila: TFila | null,
    contar: boolean,
    hijos: readonly NodoRecursivo<TFila>[],
  ): Nodo => {
    const nodo = nuevoNodo(`${padre.id}|r:${id}`, label);
    padre.hijos.set(nodo.id, nodo);
    for (const hijo of hijos) {
      const nuevo = nodoRama(nodo, hijo.id, hijo.label, hijo.fila, hijo.contar, hijo.hijos);
      for (const [clave, suma] of nuevo.sumas) {
        const actual = nodo.sumas.get(clave) ?? medidas.map(() => 0);
        nodo.sumas.set(
          clave,
          actual.map((v, i) => v + (suma[i] ?? 0)),
        );
      }
    }
    if (contar && fila !== null)
      sumarEn(
        nodo,
        grupoDe(fila),
        medidas.map((m) => m.valor(fila)),
      );
    return nodo;
  };
  for (const rama of ramas ?? []) {
    const hoja = hojaDe(rama.fila, CLAVE_TOTAL, null);
    nodoRama(hoja, rama.label, rama.label, rama.fila, true, rama.hijos);
  }

  const grupos = [...[...valoresColumna].sort(), CLAVE_TOTAL];
  const etiquetaCampo = porId.get(config.columna)?.label ?? config.columna;

  const columnasTabla: ColumnaTabla[] = grupos.flatMap((grupo) =>
    [...medidas, ...calculadas.map((c) => ({ key: c.id, etiqueta: c.label }))].map((medida) => ({
      key: `${grupo}__${medida.key}`,
      label:
        grupo === CLAVE_TOTAL
          ? config.columna
            ? `Total · ${medida.etiqueta}`
            : medida.etiqueta
          : `${etiquetaCampo} ${grupo} · ${medida.etiqueta}`,
      entero: medida.key === "cantidad",
      excluirTotal: true,
    })),
  );

  const aTreeNode = (nodo: Nodo): TreeNode => {
    const values: Record<string, number | string> = {};
    for (const grupo of grupos) {
      const suma = nodo.sumas.get(grupo);
      const sumas: Record<string, number> = {};
      medidas.forEach((medida, i) => {
        sumas[medida.key] = suma?.[i] ?? 0;
        values[`${grupo}__${medida.key}`] = suma?.[i] ?? 0;
      });
      // Calculadas: con las sumas del grupo ("" = no se puede calcular).
      for (const c of calculadas) {
        const valor = c.calculada?.(sumas);
        values[`${grupo}__${c.id}`] = valor == null || !Number.isFinite(valor) ? "" : valor;
      }
    }
    return {
      id: nodo.id,
      label: nodo.label,
      values,
      children: [...nodo.hijos.values()]
        .sort((a, b) => a.label.localeCompare(b.label))
        .map(aTreeNode),
    };
  };

  return { data: filas.length ? [aTreeNode(raiz)] : [], columnas: columnasTabla };
}
