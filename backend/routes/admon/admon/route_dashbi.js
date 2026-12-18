const {getlista_bi_aduanas, getlista_bi_file_tipo, getLista_bi_cliente, getlista_bi_rubro, getlista_bi_tipo_documento, getlista_bi_files, getlista_bi_mes, getlista_bi_serie, getlista_bi_rango_fechas, getListaYCatalogos_bi_aduanas} = require("../../app/controllers/admon/dash_bi/bi_aduanas")
const { getListaYCatalogos_bi_cobros, getLista_creditos, getLista_usuarios_cobros, getlista_bi_cobros } = require("../../app/controllers/admon/dash_bi/bi_cobros")

module.exports.route_dashbi = (app) => {

    app.get("/bi-aduanas-completo", (req, res) => {
        getListaYCatalogos_bi_aduanas(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message, 404))
    } )

    app.get("/lista-bi-aduanas", (req, res) => {
        getlista_bi_aduanas(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404))
    })

    // app.get("/lista-bi-aduanas-tipos-file", (req, res) => {
    //     getlista_bi_file_tipo(req.query)
    //     .then((i) =>{res.apiResponse(i)})
    //     .catch(e => res.apiResponse(undefined,e.message, 404))
    // })

    // app.get("/lista-bi-aduanas-clientes", (req, res) => {
    //     getLista_bi_cliente(req.query)
    //     .then((i) => {res.apiResponse(i)})
    //     .catch(e => res.apiResponse(undefined,e.message,404))
    // })

    // app.get("/lista-bi-aduanas-rubros", (req, res) => {
    //     getlista_bi_rubro(req.query)
    //     .then((i) => {res.apiResponse(i)})
    //     .catch(e => res.apiResponse(undefined,e.message,404))
    // })

    // app.get("/lista-bi-aduanas-documentos", (req, res) => {
    //     getlista_bi_tipo_documento(req.query)
    //     .then((i) => {res.apiResponse(i)})
    //     .catch(e => res.apiResponse(undefined,e.message,404))
    // })

    // app.get("/lista-bi-files", (req, res) => {
    //     getlista_bi_files(req.query)
    //     .then((i) => {res.apiResponse(i)})
    //     .catch(e => res.apiResponse(undefined,e.message))
    // })

    // app.get("/lista-bi-aduanas-mes", (req,res) => {
    //     getlista_bi_mes(req.query)
    //     .then((i) => {res.apiResponse(i)})
    //     .catch(e => e.apiResponse(undefined,e.message))
    // })

    // app.get("/lista-bi-aduanas-series", (req, res) => {
    //     getlista_bi_serie(req.query)
    //     .then((i) => { res.apiResponse(i)})
    //     .catch(e => res.apiResponse(undefined,e.message,404))
    // })


    //---------------- COBROS--------------

    app.get("/bi-cobros-completo", (req, res) => {
        getListaYCatalogos_bi_cobros(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined, e.message,404))
    })

    app.get("/bi_cobros_dias_creditos",(req, res) => {
        getLista_creditos(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404))
    })
    app.get("/bi_cobros_listado",(req, res) => {
        getLista_usuarios_cobros(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404))
    })

    app.get("/bi_cobros_completo_v2",(req, res) => {
        getlista_bi_cobros(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined, e.message,404))
    })

}