import { CAMPOS_FILTRO, type FiltrosCotizacionesCabecera } from "./cabecera";
import type { Id } from "./tipos";
import { mismoId } from "./utils";

/**
 * Filtros de Gestión de Cotizaciones en la URL (query): los del sheet «Filtrar» (mismos nombres
 * que el backend: `entidad_id`, `cod_tipo_transporte`, ...), el usuario y la vista de la tabla.
 * Así la consulta se puede recargar o compartir con los mismos filtros.
 */

/** Cotizaciones que lista la tabla. Las cards de resumen cuentan todos los estados. */
export type VistaCotizaciones = "activas" | "vencidas" | "confirmadas";

export const PARAM_USUARIO = "usuario";
export const PARAM_VISTA = "vista";
/** Valor de `usuario` para no filtrar por usuario. Sin el parámetro: el usuario en sesión. */
export const USUARIO_TODOS = "todos";

export type EstadoUrlCotizaciones = {
  /**
   * Solo los filtros presentes en la URL. `null` = el usuario quitó un filtro inicial
   * (empresa o centro de costo del contexto): en la URL va vacío (`cod_empresa=`).
   */
  filtros: FiltrosCotizacionesCabecera;
  /** `undefined` = sin parámetro (usuario en sesión); `null` = todos los usuarios. */
  usuario: Id | null | undefined;
  vista: VistaCotizaciones;
};

type LectorParams = { get(nombre: string): string | null };

/** Códigos numéricos como número (los catálogos usan números); el resto, tal cual. */
function aId(valor: string): Id {
  return /^\d+$/.test(valor) ? Number(valor) : valor;
}

export function leerUrlCotizaciones(params: LectorParams): EstadoUrlCotizaciones {
  const filtros: FiltrosCotizacionesCabecera = {};

  for (const cod of CAMPOS_FILTRO) {
    const valor = params.get(cod);
    if (valor == null) continue;
    filtros[cod] = valor.trim() === "" ? null : aId(valor.trim());
  }

  const usuario = params.get(PARAM_USUARIO);
  const vista = params.get(PARAM_VISTA);

  return {
    filtros,
    usuario:
      usuario == null || usuario === ""
        ? undefined
        : usuario === USUARIO_TODOS
          ? null
          : aId(usuario),
    vista: vista === "vencidas" || vista === "confirmadas" ? vista : "activas",
  };
}

function mismoValor(a: Id | null | undefined, b: Id | null | undefined) {
  return (a == null && b == null) || mismoId(a, b);
}

/**
 * Escribe los filtros del sheet. Lo que coincide con los iniciales (empresa y centro de costo
 * del contexto) no se escribe: así siguen al contexto si este cambia.
 */
export function escribirFiltrosUrl(
  params: URLSearchParams,
  filtros: FiltrosCotizacionesCabecera,
  iniciales: FiltrosCotizacionesCabecera,
) {
  for (const cod of CAMPOS_FILTRO) {
    const valor = filtros[cod] ?? null;
    if (mismoValor(valor, iniciales[cod] ?? null)) params.delete(cod);
    else params.set(cod, valor == null ? "" : String(valor));
  }
}

/** Usuario elegido; el usuario en sesión no se escribe (es el valor por defecto). */
export function escribirUsuarioUrl(
  params: URLSearchParams,
  usuario: Id | null,
  usuarioActual: Id | null,
) {
  if (usuario != null && mismoId(usuario, usuarioActual)) params.delete(PARAM_USUARIO);
  else params.set(PARAM_USUARIO, usuario == null ? USUARIO_TODOS : String(usuario));
}

export function escribirVistaUrl(params: URLSearchParams, vista: VistaCotizaciones) {
  if (vista === "activas") params.delete(PARAM_VISTA);
  else params.set(PARAM_VISTA, vista);
}

/**
 * Reemplaza la query de la URL actual (sin navegar ni agregar historial).
 * El estado va en `null`: si se pasa `window.history.state` (interno de Next, `__NA`), Next no
 * sincroniza `useSearchParams` y los filtros no se aplican.
 */
export function actualizarUrlCotizaciones(cambiar: (params: URLSearchParams) => void) {
  const params = new URLSearchParams(window.location.search);
  cambiar(params);
  const query = params.toString();
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${query === "" ? "" : `?${query}`}${window.location.hash}`,
  );
}
