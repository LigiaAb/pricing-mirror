const { getLista_tipo_documentos_centro_costo, getLista_serie_tipo_documento_centro_costo, getDocumentoCobroExterno, getLista_documentos_reason_code, getLista_documentos_soportes_requeridos, getLista_facturas, getDetallesFactura, getLista_documentos_correlacion, validaYCreaDocumentoCobro, getOracleClientes, getListaSoportesCargados, getGestionSoportesDocumento, getDocumentosAplicados, getDocumentosAplicadosLote, getSoporteCargado, validaYCambiaEstadoSolicitudDocumento, rechazaSolicitudDocumentoCobro, auditaNotaDocumentoCobro, corrigeNotaAuditoria, cargarSoporteDocumentoCobro, getLista_tipo_documentos_cobro, imprimirPDFDocumentoCobro, getBandejaAprobacionDocumentos } = require("../../app/controllers/CxC/gestionDocumentos/gestionDocumentos");
const mime = require("mime-types");
const { SFTP_NO_SUCH_FILE } = require("../../app/config/sftp/azure_sftp");
const { imprimirPDFDocumentoCobroBinario } = require("../../app/controllers/CxC/gestionDocumentos/gestionDocumentos");

module.exports.route_gestionDocumentos = async (app) => {
  app.get("/getLista_tipo_documentos_centro_costo", (req, res) => {
    getLista_tipo_documentos_centro_costo(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getLista_tipo_documentos_cobro", (req, res) => {
    getLista_tipo_documentos_cobro(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getLista_serie_tipo_documento_centro_costo", (req, res) => {
    getLista_serie_tipo_documento_centro_costo(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getDocumentoCobroExterno", (req, res) => {
    getDocumentoCobroExterno(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  // Bandeja de aprobaciones: los permisos y el alcance salen de la sesión, no de la query.
  app.get("/getBandejaAprobacionDocumentos", (req, res) => {
    getBandejaAprobacionDocumentos(req.user)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getLista_documentos_reason_code", (req, res) => {
    getLista_documentos_reason_code(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getLista_documentos_soportes_requeridos", (req, res) => {
    getLista_documentos_soportes_requeridos(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getLista_documentos_correlacion", (req, res) => {
    getLista_documentos_correlacion(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getLista_facturas", (req, res) => {
    getLista_facturas(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getDetallesFactura", (req, res) => {
    getDetallesFactura(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.post("/validaYCreaDocumentoCobro", (req, res) => {
    const campos = { ...req.body };

    if (req.files && req.files.archivos && Array.isArray(campos.archivos)) {
      campos.archivos = campos.archivos.map((archivo, index) => ({
        ...archivo,
        archivo: req.files.archivos[index]?.archivo?.data,
      }));
    }

    validaYCreaDocumentoCobro(campos, req.user)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.post("/refacturacionDocumentoCobro", (req, res) => {
    refacturacionDocumentoCobro(req.body)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getOracleClientes", (req, res) => {
    getOracleClientes(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getGestionSoportesDocumento", (req, res) => {
    getGestionSoportesDocumento(req.query, req.user)
      .then((i) => res.apiResponse(i))
      .catch((e) => res.apiResponse({ success: false, mensaje: e.message }));
  });

  app.get("/getListaSoportesCargados", (req, res) => {
    getListaSoportesCargados(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getDocumentosAplicados", (req, res) => {
    getDocumentosAplicados(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.post("/getDocumentosAplicadosLote", (req, res) => {
    getDocumentosAplicadosLote(req.body)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/getSoporteCargado", (req, res) => {
    getSoporteCargado(req.query)
      .then((i) => {
        // res.attachment entrecomilla y codifica el nombre: sin comillas, una coma en el nombre
        // hace que Chrome rechace la respuesta (ERR_RESPONSE_HEADERS_MULTIPLE_CONTENT_DISPOSITION).
        res.attachment(req.query.nombre_archivo);
        res.set("Content-Type", mime.lookup(`${req.query.ruta_archivo}/${req.query.nombre_archivo}`) || "application/octet-stream");
        return res.end(i);
      })
      // 404 solo si el archivo no existe en el SFTP: el frontend ofrece volver a subirlo.
      .catch((e) => res.apiResponse({ success: false, mensaje: e.message }, e.message, e.code === SFTP_NO_SUCH_FILE ? 404 : 422));
  });

  app.post("/validaYCambiaEstadoSolicitudDocumento", (req, res) => {
    validaYCambiaEstadoSolicitudDocumento(req.body, req.user)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.post("/cargarSoporteDocumentoCobro", (req, res) => {
    const archivo = req.files?.archivo;
    cargarSoporteDocumentoCobro({ ...req.body, archivo: archivo?.data, nombre: archivo?.name }, req.user)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse({ success: false, mensaje: e.message }));
  });

  app.put("/rechazaSolicitudDocumentoCobro", (req, res) => {
    rechazaSolicitudDocumentoCobro(req.body, req.user)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.put("/auditaNotaDocumentoCobro", (req, res) => {
    auditaNotaDocumentoCobro(req.body, req.user)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.post("/corrigeNotaAuditoria", (req, res) => {
    corrigeNotaAuditoria(req.body, req.files, req.user)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });

  app.get("/imprimirPDFDocumentoCobroBinario", (req, res) => {
    imprimirPDFDocumentoCobroBinario(req.query)
      .then((pdf) => {
        res.set("Content-Type", "application/pdf");
        res.set("Cache-Control", "no-store");
        res.send(pdf);
      })
      .catch((e) => res.status(422).json({ success: false, message: e.response?.data ? "No fue posible generar el PDF del documento." : e.message }));
  });

  app.get("/imprimirPDFDocumentoCobro", (req, res) => {
    imprimirPDFDocumentoCobro(req.query)
      .then((i) => { res.apiResponse(i) })
      .catch((e) => res.apiResponse(undefined, e.message, 422));
  });
};
