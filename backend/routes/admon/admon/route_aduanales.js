const {
  listar_coordinacion_carga_cabecera,
  crear_coordinacion_carga_cabecera,
} = require("../../app/controllers/admon/aduanales/coordinacion_carga_cabecera");
const {
  listar_coordinacion_carga_detalle,
  crear_coordinacion_carga_detalle,
} = require("../../app/controllers/admon/aduanales/coordinacion_carga_detalle");
const {
  listar_coordinacion_carga_salida_detalle,
  crear_coordinacion_carga_salida_detalle,
} = require("../../app/controllers/admon/aduanales/coordinacion_carga_salida_detalle");
const {
  reporte_galones_mes_combustible,
  reporte_salidas_aduanales,
  reporte_ventas_combustible_cliente,
  resumen_operaciones_aduanales,
} = require("../../app/controllers/admon/aduanales/coordinacion_reportes");

module.exports.route_aduanales = (app) => {
  app.get("/lista-coordinacion-carga-cabecera", (req, res) => {
    listar_coordinacion_carga_cabecera(req.query)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.post("/insertar-coordinacion-carga-cabecera", (req, res) => {
    crear_coordinacion_carga_cabecera(req.body)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.get("/lista-coordinacion-carga-detalle", (req, res) => {
    listar_coordinacion_carga_detalle(req.query)
      .then((i) => {
        res.apiResponse(i, undefined, 200);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.post("/insertar-coordinacion-carga-detalle", (req, res) => {
    crear_coordinacion_carga_detalle(req.body)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.get("/lista-coordinacion-carga-salida-detalle", (req, res) => {
    listar_coordinacion_carga_salida_detalle(req.query)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.post("/insertar-coordinacion-carga-salida-detalle", (req, res) => {
    crear_coordinacion_carga_salida_detalle(req.body)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.get("/reporte-salidas-aduanales", (req, res) => {
    reporte_salidas_aduanales(req.query)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.get("/reporte-operaciones-aduanales", (req, res) => {
    resumen_operaciones_aduanales(req.query)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.get("/reporte-ventas-combustible-cliente", (req, res) => {
    reporte_ventas_combustible_cliente(req.query)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.get("/reporte-galones-mes-combustible", (req, res) => {
    reporte_galones_mes_combustible(req.query)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });
};
