/** Datos de la coordinación (`useCoordinacion`), que llegan con distintos nombres. */

/** Primer valor no vacío de `alias` en la coordinación, como texto ("" si no viene). */
export function campoTexto(embarque: unknown, alias: readonly string[]): string {
  if (embarque == null || typeof embarque !== "object") return "";
  const datos = embarque as Readonly<Record<string, unknown>>;
  for (const clave of alias) {
    const valor = datos[clave];
    if (valor != null && valor !== "") return String(valor);
  }
  return "";
}
