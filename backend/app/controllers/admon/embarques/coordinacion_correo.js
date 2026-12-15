const { insertar_notificacion_correo_transaccion } = require("../notificaciones/notificacion_correo");
const { insertar_bitacora_coordinacion } = require("./bitacora_coordinacion");

/**
 * enviar_correo_coordinacion: envío de un correo desde una actividad de Embarques v2 con
 * destinatarios, asunto, cuerpo y adjuntos de la coordinación, y registro en el histórico.
 * Ruta: POST /enviar-correo-coordinacion (el usuario sale del token, req.user).
 *
 * Parámetros (body):
 *   - embarque_id (requerido): la coordinación.
 *   - destinatarios (requerido): arreglo de correos o texto separado por «,» o «;».
 *   - asunto (requerido) y cuerpo (requerido, texto plano: se escapa y los saltos de línea
 *     se respetan en el HTML).
 *   - documentos (opcional): DOCUMENTO_ID_COORD de COORDINACION_DOCUMENTOS que van como
 *     adjuntos; deben ser de la misma coordinación (si alguno no lo es, no se envía nada).
 *   - actividad (opcional): código de la actividad que envía (ej. "OPS 2.2"); la Bitácora
 *     del embarque la muestra con su nombre y paso.
 *   - copia_remitente (opcional, por defecto true): agrega el correo del usuario en sesión
 *     a la lista de distribución, como evidencia del envío.
 *
 * Notificaciones aún no habilitadas (#601): el correo solo se arma (formato, destinatarios y
 * adjuntos validados) y se devuelve; se envía únicamente con ENVIAR_CORREO_COORDINACION=1 en
 * el back (bandera verde cuando se habiliten). Al enviar se encola con
 * insertar_notificacion_correo_transaccion (mismo servicio que la cotización aprobada; los
 * adjuntos van como rutas del SFTP separadas por coma).
 * Histórico: COORDINACION_HISTORICO tipo ACTUALIZACION con
 *   { origen: "correo", actividad, formato: "Correo", enviado, valores: { Destinatarios,
 *     Asunto, Adjuntos }, cod_notificacion_correo }
 * (enviado = false mientras las notificaciones estén apagadas).
 * (mismo formato que las demás actividades de v2: `v2/general/lib/bitacora.ts`).
 */

/** Tipo del histórico (TIPO_TABLA HISTORICO_COORDINACION), el de las actividades de v2. */
const TIPO_HISTORICO = "ACTUALIZACION";
/** Marca de los registros del correo en JSON_MODIFICACIONES. */
const ORIGEN_HISTORICO = "correo";

/** Notificaciones habilitadas: solo con la bandera del entorno se envía el correo. */
const notificacionesHabilitadas = () => process.env.ENVIAR_CORREO_COORDINACION === "1";

const MAXIMO_DESTINATARIOS = 50;
const MAXIMO_ADJUNTOS = 20;
const MAXIMO_ASUNTO = 250;
const MAXIMO_CUERPO = 20000;

const PATRON_CORREO = /^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[A-Za-z]{2,}$/;

const texto = (valor) => (valor === undefined || valor === null ? "" : String(valor).trim());

/** Lista de valores desde un arreglo o un texto separado por «,» o «;». */
function lista(valor) {
  const partes = Array.isArray(valor) ? valor : texto(valor).split(/[,;]/);
  return partes.map(texto).filter((parte) => parte !== "");
}

function escaparHtml(valor) {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Cuerpo en HTML: párrafos por línea en blanco y <br> por salto de línea. */
function cuerpoHtml(cuerpo, firma) {
  const parrafos = cuerpo
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((parrafo) => `<p style="margin:0 0 12px">${escaparHtml(parrafo).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const pie = firma
    ? `<p style="margin:16px 0 0;color:#555">${escaparHtml(firma).replace(/\n/g, "<br>")}</p>`
    : "";
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#222;line-height:1.4">${parrafos}${pie}</div>`;
}

/** Nombre del empleado del usuario (USUARIO_EMPLEADO_PUESTO → EMPLEADO) o su correo. */
async function nombreRemitente(usuario) {
  const fila = await azureSqlClient({ UEP: "USUARIO_EMPLEADO_PUESTO" })
    .join({ E: "EMPLEADO" }, "E.EMPLEADO_ID", "UEP.EMPLEADO_ID")
    .where("UEP.USUARIO_ID", `${usuario.USUARIO_ID}`)
    .first("E.EMPLEADO_NOMBRES", "E.EMPLEADO_APELLIDOS");
  const nombre = fila ? `${texto(fila.EMPLEADO_NOMBRES)} ${texto(fila.EMPLEADO_APELLIDOS)}`.trim() : "";
  return nombre || texto(usuario.USUARIO_CORREO) || "CROPA";
}

/** Nombre del archivo a partir de su ruta (para el histórico). */
const nombreArchivo = (ruta) => texto(ruta).split(/[\\/]/).pop() || texto(ruta);

module.exports.enviar_correo_coordinacion = async (campos, usuario) => {
  const embarque_id = texto(campos?.embarque_id);
  const asunto = texto(campos?.asunto);
  const cuerpo = texto(campos?.cuerpo);
  const destinatarios = [...new Set(lista(campos?.destinatarios).map((correo) => correo.toLowerCase()))];
  const ids_documentos = [...new Set(lista(campos?.documentos))];
  const actividad = texto(campos?.actividad);
  const copia_remitente = campos?.copia_remitente !== false && campos?.copia_remitente !== "false";

  if (!usuario?.USUARIO_ID || !embarque_id || !asunto || !cuerpo || destinatarios.length === 0)
    return { success: false, cod_mensaje: 1043, mensaje: "faltan parametros requeridos, verifique" };

  const invalidos = destinatarios.filter((correo) => !PATRON_CORREO.test(correo));
  if (invalidos.length > 0)
    return { success: false, cod_mensaje: 1043, mensaje: `Correos no validos: ${invalidos.join(", ")}` };
  if (destinatarios.length > MAXIMO_DESTINATARIOS)
    return { success: false, cod_mensaje: 1043, mensaje: `Maximo ${MAXIMO_DESTINATARIOS} destinatarios` };
  if (asunto.length > MAXIMO_ASUNTO)
    return { success: false, cod_mensaje: 1043, mensaje: `El asunto admite hasta ${MAXIMO_ASUNTO} caracteres` };
  if (cuerpo.length > MAXIMO_CUERPO)
    return { success: false, cod_mensaje: 1043, mensaje: `El cuerpo admite hasta ${MAXIMO_CUERPO} caracteres` };
  if (ids_documentos.length > MAXIMO_ADJUNTOS)
    return { success: false, cod_mensaje: 1043, mensaje: `Maximo ${MAXIMO_ADJUNTOS} adjuntos` };
  if (ids_documentos.some((id) => !/^\d+$/.test(id)))
    return { success: false, cod_mensaje: 1043, mensaje: "Los documentos deben ser DOCUMENTO_ID_COORD" };

  try {
    const coordinacion = await azureSqlClient("COORDINACION")
      .where("EMBARQUE_ID", embarque_id)
      .first("EMBARQUE_ID");
    if (!coordinacion)
      return { success: false, cod_mensaje: 1058, mensaje: "Coordinacion no localizada, validar" };

    // ? Solo documentos de esta coordinación y con archivo.
    const documentos = ids_documentos.length
      ? await azureSqlClient("COORDINACION_DOCUMENTOS")
          .where("EMBARQUE_ID", embarque_id)
          .whereIn("DOCUMENTO_ID_COORD", ids_documentos)
          .select("DOCUMENTO_ID_COORD", "URL_ARCHIVO", "DESCRIPCION")
      : [];
    const con_archivo = documentos.filter((documento) => texto(documento.URL_ARCHIVO) !== "");
    const encontrados = new Set(con_archivo.map((documento) => String(documento.DOCUMENTO_ID_COORD)));
    const faltantes = ids_documentos.filter((id) => !encontrados.has(id));
    if (faltantes.length > 0)
      return {
        success: false,
        cod_mensaje: 1058,
        mensaje: `Documentos no localizados en la coordinacion o sin archivo: ${faltantes.join(", ")}`,
      };
    // ? El servicio recibe las rutas separadas por coma: una ruta con coma no se puede adjuntar.
    const con_coma = con_archivo.filter((documento) => texto(documento.URL_ARCHIVO).includes(","));
    if (con_coma.length > 0)
      return {
        success: false,
        cod_mensaje: 1043,
        mensaje: `No se puede adjuntar un archivo con coma en la ruta: ${con_coma
          .map((documento) => documento.DOCUMENTO_ID_COORD)
          .join(", ")}`,
      };

    const remitente = await nombreRemitente(usuario);
    const correo_usuario = texto(usuario.USUARIO_CORREO).toLowerCase();
    const lista_distribucion = [
      ...new Set([
        ...destinatarios,
        ...(copia_remitente && PATRON_CORREO.test(correo_usuario) ? [correo_usuario] : []),
      ]),
    ];
    const rutas = con_archivo.map((documento) => texto(documento.URL_ARCHIVO));
    const html_doc = cuerpoHtml(cuerpo, [remitente, correo_usuario].filter(Boolean).join("\n"));
    const enviado = notificacionesHabilitadas();

    // ? Notificaciones apagadas: solo se arma el formato (no se llama al servicio de correo).
    let cod_notificacion_correo = null;
    if (enviado) {
      const notificacion = await insertar_notificacion_correo_transaccion({
        autor: remitente,
        asunto,
        nombre: remitente,
        lista_distribucion: lista_distribucion.join(","),
        version: "0.0.1",
        html_doc,
        ...(rutas.length ? { attachments: rutas.join(",") } : {}),
      });
      if (notificacion?.success === false)
        return {
          success: false,
          cod_mensaje: 1042,
          mensaje: notificacion.mensaje || notificacion.error || "No fue posible enviar el correo",
        };
      cod_notificacion_correo =
        notificacion?.cod_notificacion_correo ?? notificacion?.cod_notificacion ?? null;
    }

    const historico = await insertar_bitacora_coordinacion({
      embarque_id,
      cod_tipo: TIPO_HISTORICO,
      json_modificacion: JSON.stringify({
        origen: ORIGEN_HISTORICO,
        actividad,
        formato: "Correo",
        enviado,
        valores: {
          Destinatarios: lista_distribucion.join(", "),
          Asunto: asunto,
          ...(con_archivo.length
            ? {
                Adjuntos: con_archivo
                  .map((documento) => texto(documento.DESCRIPCION) || nombreArchivo(documento.URL_ARCHIVO))
                  .join(", "),
              }
            : {}),
        },
        documentos: con_archivo.map((documento) => documento.DOCUMENTO_ID_COORD),
        cod_notificacion_correo,
      }),
    });

    return {
      success: true,
      cod_mensaje: 1041,
      mensaje: `${enviado ? "Correo enviado" : "Correo preparado (notificaciones desactivadas, no se envio)"}${
        historico?.success ? "" : "; no fue posible registrarlo en el historico"
      }`,
      cod_embarque: embarque_id,
      enviado,
      cod_notificacion_correo,
      asunto,
      html_doc,
      destinatarios: lista_distribucion,
      adjuntos: con_archivo.length,
      historico_registrado: Boolean(historico?.success),
    };
  } catch (error) {
    console_log(error.toString());
    return { success: false, cod_mensaje: 1042, error: error.toString() };
  }
};
