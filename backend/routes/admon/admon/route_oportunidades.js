const { lista_contactos_oportunidad, getdatos_oportunidad, insertar_oportunidad, actualizar_oportunidad, agregar_actividad_oportunidad, get_actividades_oportunidad } = require("../../app/controllers/oportunidades/oportunidades")

// Apis para oportunidades
module.exports.AppCloudRoutesOportunidades = (app) => {

  app.get("/lista-oportunidades", (req, res) => {
      getdatos_oportunidad(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

  app.post("/insertar-oportunidad", (req, res) => {
      insertar_oportunidad(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

  app.post("/actualizar-oportunidad", (req, res) => {
      actualizar_oportunidad(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

  app.post("/insertar-actividad-oportunidad", (req, res) => {
    agregar_actividad_oportunidad(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

  app.get("/lista-actividad-oportunidad", (req, res) => {
    get_actividades_oportunidad(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

  app.get("/lista-contactos-oportunidad", (req, res) => {
    lista_contactos_oportunidad(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
}