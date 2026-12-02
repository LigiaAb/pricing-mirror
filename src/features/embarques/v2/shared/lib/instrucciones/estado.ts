/* ==========================================================================
 * ESTADO DE CADA ÁREA DE LA CARTA (MAQUETA)
 *
 * Las mismas marcas, textos y tooltips que el stepper del módulo actual
 * (components/stepper/index.tsx: `StatusIndicator` y `buildTooltipText`):
 *   completa    → ✓ verde
 *   sin-guardar → reloj ámbar: «Sin guardar» / «Datos completos pero no guardados»
 *   incompleta  → triángulo ámbar: «N pendientes» / «Faltan N campos»
 *   pre-cliente → triángulo rojo: «Aún es Pre-Cliente». Solo Facturación en la
 *                 vista del operador, cuando la entidad del cliente sigue como
 *                 Pre-Cliente en el maestro (`facturacion-publica.tsx`)
 * Un área sin campos (Gastos, Rutas) no lleva marca. Documentos: faltan sus
 * obligatorios sin subir (`documentosFaltantes`).
 * ========================================================================== */

import type { AreaInstruccion, CampoInstruccion, CondicionInstruccion } from "./tipos";

/** Valores de los campos de un área (o de una fila), por clave (texto; ver `CampoPorTipo`). */
export type ValoresArea = Readonly<Record<string, string>>;

export type EstadoArea = "completa" | "sin-guardar" | "incompleta" | "pre-cliente";

/** Nomenclatura: texto corto de cada marca (leyenda y texto bajo el nombre de la tab). */
export const ESTADOS_AREA: Record<EstadoArea, string> = {
  completa: "Completa",
  "sin-guardar": "Sin guardar",
  incompleta: "Faltan campos",
  "pre-cliente": "Aún es Pre-Cliente",
};

export type ResultadoEstado = {
  estado: EstadoArea;
  /** Lo que falta (etiquetas de los campos; en un área de filas, con el número de fila). */
  faltan: readonly string[];
  /** Qué falta: campos (por omisión) o documentos. */
  unidad?: "documento";
};

/** Si el campo va en la carta: sin `condicion`, siempre; con ella, si la carta la cumple. */
export function campoVisible(
  campo: CampoInstruccion,
  condiciones: readonly CondicionInstruccion[],
): boolean {
  return campo.condicion == null || condiciones.includes(campo.condicion);
}

/**
 * Obligatorios sin valor. No cuentan los que no van en la carta (`campoVisible`),
 * los que tienen `aplica` sin `condicion` (dependen de algo que la maqueta no
 * evalúa) ni un selector en modo «Nuevo» (como en el módulo actual, ahí deja
 * de ser obligatorio).
 */
export function faltantes(
  campos: readonly CampoInstruccion[],
  valores: ValoresArea,
  nuevos: readonly string[] = [],
  condiciones: readonly CondicionInstruccion[] = [],
): CampoInstruccion[] {
  return campos.filter(
    (campo) =>
      campo.obligatorio &&
      campoVisible(campo, condiciones) &&
      (campo.aplica == null || campo.condicion != null) &&
      !nuevos.includes(campo.key) &&
      !valores[campo.key],
  );
}

/** Mensaje del tooltip, como `buildTooltipText` del stepper actual (más la lista de lo que falta). */
export function mensajeEstado({ estado, faltan, unidad }: ResultadoEstado): string {
  switch (estado) {
    case "completa":
      return "Completa";
    case "sin-guardar":
      return "Datos completos pero no guardados";
    case "pre-cliente":
      return "Aún es Pre-Cliente: el cliente no está creado en el maestro de entidades";
    case "incompleta": {
      const plural = faltan.length > 1 ? "s" : "";
      return `Faltan ${faltan.length} ${unidad ?? "campo"}${plural}: ${faltan.join(", ")}`;
    }
  }
}

export function estadoArea({
  area,
  valores,
  guardados,
  nuevos,
  filas,
  filasGuardadas,
  preCliente = false,
  condiciones = [],
  registros = 0,
}: {
  area: AreaInstruccion;
  valores: ValoresArea;
  /** Valores al cargar (lo guardado): si difieren, hay cambios sin guardar. */
  guardados: ValoresArea;
  nuevos: readonly string[];
  /** Área de filas (`area.filas`): las filas y las que había al cargar. */
  filas?: readonly ValoresArea[] | undefined;
  filasGuardadas?: readonly ValoresArea[] | undefined;
  /** Facturación en la vista del operador: la entidad del cliente es Pre-Cliente. */
  preCliente?: boolean | undefined;
  /** Condiciones que cumple la carta (`CampoInstruccion.condicion`). */
  condiciones?: readonly CondicionInstruccion[] | undefined;
  /** Área de registro (`area.registro`): registros en el historial. */
  registros?: number | undefined;
}): ResultadoEstado | null {
  const campos = area.grupos.flatMap((grupo) => grupo.campos);
  if (campos.length === 0) return null;
  // Como el módulo actual: con al menos un registro, el área está completa.
  if (area.registro && registros > 0) return { estado: "completa", faltan: [] };

  let faltan: string[];
  let cambio: boolean;
  if (area.filas) {
    const lista = filas ?? [];
    faltan =
      lista.length === 0
        ? [`Al menos un ${area.filas.singular}`]
        : lista.flatMap((fila, indice) =>
            faltantes(campos, fila, [], condiciones).map(
              (campo) => `${campo.label} (fila ${indice + 1})`,
            ),
          );
    cambio = JSON.stringify(lista) !== JSON.stringify(filasGuardadas ?? []);
  } else {
    faltan = faltantes(campos, valores, nuevos, condiciones).map((campo) => campo.label);
    cambio =
      nuevos.length > 0 ||
      campos.some((campo) => (valores[campo.key] ?? "") !== (guardados[campo.key] ?? ""));
  }

  if (faltan.length > 0) return { estado: "incompleta", faltan };
  if (cambio) return { estado: "sin-guardar", faltan };
  if (preCliente) return { estado: "pre-cliente", faltan };
  return { estado: "completa", faltan };
}
