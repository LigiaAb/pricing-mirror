const { insertar_campana, getdatos_campana, actualizar_campana, getclientes_campana, getclientes_campana2, getactividades_campana, get_estado_actividades_campana } = require("../../app/controllers/campana/campana");

module.exports.AppCloudRoutesCampanas = (app) => {
     // Apis para camapñas
     app.get("/lista-campanas", (req, res) => {
      getdatos_campana(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
      });

    app.post("/insertar-campana", (req, res) => {
      insertar_campana(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-campana", (req, res) => {
      actualizar_campana(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/lista-clientes-campanas", (req, res) => {
      getclientes_campana2(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/lista-actividades-campanas", (req, res) => {
      getactividades_campana(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/estado-actividades-campanas", (req, res) => {
      get_estado_actividades_campana(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

}