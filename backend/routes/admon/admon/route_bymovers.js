const {
  actualizar_cliente_bymovers,
  actualizar_proveedor_bymovers,
  eliminar_cliente_bymovers,
  eliminar_proveedor_bymovers,
  replicar_cliente_a_bymovers,
  replicar_proveedor_a_bymovers,
} = require("../../app/controllers/bymovers/replicar-entidad-a-bymovers");
const {
  replicar_facturas_de_bymovers,
} = require("../../app/controllers/bymovers/replicar-facturas-de-bymover");

module.exports.route_bymovers = (app) => {
  // --------------- ENTIDADES ---------------

  app.post("/replicar-a-bymovers", (req, res) => {
    replicar_cliente_a_bymovers(req.body)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.post("/replicar-proveedor-a-bymovers", (req, res) => {
    replicar_proveedor_a_bymovers(req.body)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.post("/actualizar-cliente-bymovers/:cliente_id", (req, res) => {
    actualizar_cliente_bymovers({
      ...req.body,
      cliente_id: req.params.cliente_id,
    })
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.post("/actualizar-proveedor-bymovers/:proveedor_id", (req, res) => {
    actualizar_proveedor_bymovers({
      ...req.body,
      proveedor_id: req.params.proveedor_id,
    })
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.post("/eliminar-cliente-bymovers", (req, res) => {
    eliminar_cliente_bymovers(req.body)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  app.post("/eliminar-proveedor-bymovers", (req, res) => {
    eliminar_proveedor_bymovers(req.body)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });

  // --------------- FACTURAS ---------------

  app.get("/replicar-facturas-de-bymovers", (req, res) => {
    replicar_facturas_de_bymovers(req.params)
      .then((i) => {
        res.apiResponse(i);
      })
      .catch((e) => res.apiResponse(undefined, e.message, 404));
  });
};
