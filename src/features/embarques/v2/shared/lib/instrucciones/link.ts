/* ==========================================================================
 * LINK DEL CLIENTE DE LA CARTA DE INSTRUCCIONES (#385)
 *
 * El back (`crea_link_carta_instrucciones_2`) arma el link con su `URL_FRONT`
 * + `url_front` que manda el front + `?cli_inf=<token>`, y no lo genera si la
 * carta ya está Completada. Vencimiento: el link guarda `EXPIRA_TOKEN` a 6 horas,
 * pero los endpoints públicos v2 (`autenticaTokenPublicoV2`) solo validan el JWT
 * (3 días) y que la carta siga abierta; responden `cod_mensaje` 1003 (vencido o
 * inválido) o 1002 (gestión culminada). La página de esta ruta monta
 * `PaginaInstruccionesCliente` (`v2/public/instrucciones/`).
 * ========================================================================== */

/** Ruta pública de la vista del cliente de v2 (la de v1 es `/public/cts`). */
export const RUTA_PUBLICA_INSTRUCCIONES = "/public/cts-instrucciones";

/** Parámetro del link con el token del cliente. */
export const PARAM_TOKEN_CLIENTE = "cli_inf";

/** URL del link en la respuesta del back (`url_cliente`; en v1 también `link`). */
export function urlDeRespuesta(respuesta: unknown): string {
  const raiz = (respuesta ?? {}) as Record<string, unknown>;
  const datos = (raiz.data ?? {}) as Record<string, unknown>;
  const url = datos.url_cliente ?? datos.link ?? raiz.url_cliente ?? "";
  return String(url).replaceAll('"', "");
}
