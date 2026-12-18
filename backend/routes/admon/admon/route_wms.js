const { obtener_almacenes, crear_almacen } = require("../../app/controllers/wms/almacen")
const { obtener_articulos, crear_articulo } = require("../../app/controllers/wms/articulos")
const { prepaSinSalidas, getPrepaSinSalida, crearDespacho, obtenerSalidas, getDetalleDespachoById } = require("../../app/controllers/wms/despachos")
const { getIngresoTipo, getIngresoDoc, crearIngreso, obtener_ingresos, getListaEnlaceAduana, getEstadoDocumentoIngreso, obtener_ingresoDetalle, reporte_inventario, getListaEnlacePuerto } = require("../../app/controllers/wms/ingreso")
const { crearPase, validaSolicitud, listarPaseSalida } = require("../../app/controllers/wms/pase_salida")
const { crearPiloto, listaPilotos } = require("../../app/controllers/wms/piloto")
const { crearPreparacion, obtenerPreparaciones, obtenerLineasDePreparacion } = require("../../app/controllers/wms/preparacion")
const { obtener_racks, crear_rack, obtener_localizaciones, crear_rackcompleto } = require("../../app/controllers/wms/rack")
const { getRegimenes } = require("../../app/controllers/wms/regimen")
const { crearSolicitud, getSolititudes } = require("../../app/controllers/wms/solicitud")

module.exports.AppCloudRoutesWms = (app) => {

    app.get("/lista-almacenes", (req, res) => {
        obtener_almacenes(req.query).then((i) => {
            res.apiResponse(i)
        }).catch(e => res.apiResponse(undefined, e.message, 501))
    })
    app.post("/crear-almacen", async (req, res) => {

        crear_almacen(req.body).then((i) => {
            res.apiResponse(i)
        }).catch((error) => {
            res.apiResponse(undefined, error.message, 501)
        })
    })

    app.get("/lista-racks", async (req, res) => {
        obtener_racks(req.query).then((i) => {
            res.apiResponse(i)
        }).catch(e => res.apiResponse(undefined, e.message, 501))
    })
    app.post("/crear-rack", async (req, res) => {
        crear_rack(req.body).then((i) => {
            res.apiResponse(i)
        }).catch(e => res.apiResponse(undefined, e.message, 501))

    })
    app.get("/obtener-racks", async (req, res) => {
        obtener_localizaciones(req.query).then((i) => {
            res.apiResponse(i)

        }).catch(e => res.apiResponse(undefined, e.message, 501))

    })
    app.post("/crear-rackcompleto", async (req, res) => {
        crear_rackcompleto(req.body).then((i) => {
            res.apiResponse(i)

        }).catch(e => res.apiResponse(undefined, e.message, 404))

    })

    app.get("/lista-articulos", async (req, res) => {
        obtener_articulos().then((i) => {
            res.apiResponse(i)
        }).catch((error) => {
            res.apiResponse(undefined, e.message, 404)
        })
    })

    app.post("/crear-articulo", async (req, res) => {
        crear_articulo(req.body).then((i) => {
            res.apiResponse(i)
        }).catch((error) => {
            res.apiResponse(undefined, e.message, 404)
        })
    })

    app.get("/lista-regimen", async (req, res) => {
        getRegimenes(req.query).then((i) => {
            res.apiResponse(i)
        }).catch((error) => {
            res.apiResponse(undefined, error.message, 404)
        })
    })

    app.get("/lista-ingresotipo", async (req, res) => {
        getIngresoTipo().then((i) => {
            res.apiResponse(i)
        }).catch((error) => {
            res.apiResponse(undefined, error.message, 404)
        })
    })

    app.get("/lista-ingresodoc", async (req, res) => {
        getIngresoDoc().then((i) => {
            res.apiResponse(i)
        }).catch((error) => {
            res.apiResponse(undefined, error.message, 404)
        })
    })
    app.post("/crear-ingreso", async (req, res) => {
        crearIngreso(req.body).then((i) => {
            res.apiResponse(i)
        }).catch((error) => {

            res.apiResponse(undefined, error.message, 404)
        })
    })

    app.get("/lista-punto_enlace_aduana", (req, res) => {
        getListaEnlaceAduana(req.query).then((i) => {
            return res.apiResponse(i)
        }).catch(err => {
            res.apiResponse(undefined, err.message, 404)
        })
    })

    app.get("/lista-punto_enlace_puerto", (req, res) => {
        getListaEnlacePuerto(req.query).then((i) => {
            return res.apiResponse(i)
        }).catch(err => {
            res.apiResponse(undefined, err.message, 404)
        })
    })

    app.get("/obtener-ingresos", async (req, res) => {
        obtener_ingresos(req).then((i) => {
            res.apiResponse(i)
        }).catch((error) => {
            console.log(error)
            res.apiResponse(undefined, error.message, 404)
        })
    })

    app.get("/lista-estadodocing", async (req, res) => {
        getEstadoDocumentoIngreso().then((i) => {
            res.apiResponse(i)
        }).catch((error) => {
            res.apiResponse(undefined, error.message, 404)
        })
    })


    app.post("/crear-solicitud", async (req, res) => {
        crearSolicitud(req.body, req.user).then((i) => {
            res.apiResponse(i)
        }).catch((error) => {
            console.log(error)
            return res.apiResponse(undefined, error.message, 404)
        })
    })

    app.get('/lista-solicitudes', async (req, res) => {
        getSolititudes().then((i) => {
            res.apiResponse(i)
        }).catch((err) => {
            res.apiResponse(undefined, err.message, 404)

        })
    })

    app.post("/crear-preparacion", async (req, res) => {

        crearPreparacion(req.body).then((i) => {
            return res.apiResponse(i)
        }).catch((err) => {
            return res.apiResponse(undefined, err.message, 404)
        })

    })

    app.get("/lista-preparacion", async (req, res) => {
        obtenerPreparaciones(req.query).then((i) => {
            return res.apiResponse(i)
        }).catch((err) => {
            return res.apiResponse(undefined, err.messgage, 404)
        })
    })

    app.get("/lista-prepassinsalidas", async (req, res) => {
        prepaSinSalidas().then(i => {
            return res.apiResponse(i)
        }).catch((err) => {
            return res.apiResponse(undefined, err.message, 404)

        })
    })

    app.get("/prepasinsalida/:solicitud_id", async (req, res) => {

        getPrepaSinSalida(req.params).then(i => {
            return res.apiResponse(i)
        }).catch((err) => {
            return res.apiResponse(undefined, err.message, 404)
        })
    })

    app.post("/enviar-despacho", async (req, res) => {
        crearDespacho(req.body, req.user).then(i => {
            return res.apiResponse(i)
        }).catch((err) => {
            console.log(err)
            return res.apiResponse(undefined, err.message, 404)
        })
    })

    app.get("/obtener-ingreso/:ingreso_id", async (req, res) => {
        obtener_ingresoDetalle(req.params.ingreso_id).then(i => {
            return res.apiResponse(i)
        }).catch((err) => {
            return res.apiResponse(undefined, err.message, 404)
        })
    })

    app.get("/obtener-lineasprepa/:solicitud_id", async (req, res) => {
        obtenerLineasDePreparacion(req.params.solicitud_id).then(i => {
            return res.apiResponse(i)
        }).catch((err) => {
            console.log(err)
            return res.apiResponse(undefined, err.message, 404)
        })
    })

    app.get("/lista-salidas", async (req, res) => {
        obtenerSalidas().then(i => {
            return res.apiResponse(i)
        }).catch((err) => {
            return res.apiResponse(undefined, err.message, 404)
        })
    })

    app.get("/obtener-salida/:salida_id", async (req, res) => {
        getDetalleDespachoById(req.params.salida_id).then(i => {
            return res.apiResponse(i)
        }).catch((err) => {
            return res.apiResponse(undefined, err.message, 404)
        })
    })

    app.get("/reporte-inventario", async(req,res)=>{
        reporte_inventario(req.query).then(i =>{
            return res.apiResponse(i)
        }).catch((err)=>{
            console.log(err)
            return res.apiResponse(undefined,err.message,404)
        })
    })
    
    app.post("/crear-piloto", async(req,res)=>{
        crearPiloto(req.body)
        .then(i=>{
            res.apiResponse(i)
        })
        .catch((err)=>{
            res.apiResponse(undefined,err.message,404)
        })
    })

    app.get("/listar-pilotos", (req,res)=>{
        listaPilotos().then((i)=>{
            res.apiResponse(i)
        })
        .catch((err)=>{
            res.apiResponse(undefined, err.message, 404)
        })
    })

    app.post("/crear-pase",(req,res)=>{
        crearPase(req.body).then(i=>{
            res.apiResponse(i)
        })
        .catch((err)=>{
            res.apiResponse(undefined,err.message, 404)
        })
       })

    app.get("/validar-solicitudsal", (req,res)=>{
        validaSolicitud(req.query)
        .then((i)=>{
            res.apiResponse(i)
        })
        .catch((err)=>{
            res.apiResponse(undefined, err.message, 404)
        })

    })

    app.get("/listar-pasessalidas", async (req, res) => {
        listarPaseSalida(req.query).then(i => {
            return res.apiResponse(i)
        }).catch((err) => {
            console.log(err)
            return res.apiResponse(undefined, err.message, 404)
        })
    })

}