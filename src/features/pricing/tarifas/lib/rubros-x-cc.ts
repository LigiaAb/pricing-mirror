import type { RubroXCc } from "../api/rubros-x-cc";

/** Relaciones RUBRO_X_CC agrupadas por rubro. */
export type RelacionesRubroCc = ReadonlyMap<string, readonly RubroXCc[]>;

export const agruparRelacionesRubroCc = (relaciones: readonly RubroXCc[]): RelacionesRubroCc => {
  const indice = new Map<string, RubroXCc[]>();

  relaciones.forEach((relacion) => {
    const clave = String(relacion.cod_rubro);
    const lista = indice.get(clave);

    if (lista) lista.push(relacion);
    else indice.set(clave, [relacion]);
  });

  return indice;
};

const vacio = (valor: unknown) => valor === undefined || valor === null || valor === "";

/**
 * ¿El rubro aplica a la empresa/centro de costo?
 * - Sin centro de costo elegido (o "TODOS"): no se filtra.
 * - Rubro sin relación en RUBRO_X_CC: aplica a todos.
 * - Rubro con relación: solo si alguna fila coincide con el centro de costo
 *   (y con la empresa, si viene en la fila y hay empresa elegida).
 */
export const rubroPermitidoEnCc = (
  codRubro: unknown,
  relaciones: RelacionesRubroCc,
  codEmpresa: unknown,
  codCc: unknown,
): boolean => {
  if (vacio(codCc)) return true;

  const filas = relaciones.get(String(codRubro));

  if (!filas || filas.length === 0) return true;

  return filas.some(
    (fila) =>
      String(fila.cod_cc) === String(codCc) &&
      (vacio(codEmpresa) ||
        vacio(fila.cod_empresa) ||
        String(fila.cod_empresa) === String(codEmpresa)),
  );
};
