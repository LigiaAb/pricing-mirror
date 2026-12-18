const { listar_bitacora_cotizacion } = require("../app/controllers/cotizaciones/cotizacion_bitacora");
const { getlista_cotizacion_cabecera, insertar_cotizacion_cabecera, actualizar_cotizacion_cabecera, eliminar_cotizacion_cabecera, getdetalles_cotizacion, getrubros_opcionales, cambio_estado_cotizacion, seguimiento_cts_cotizacion, listar_seguimiento_cts_cotizacion, confirmar_cotizacion_cabecera, rechazar_cotizacion_cabecera, validar_elegibilidad_cotizacion, cambio_de_estado_de_cotizacion_a_vencida, cambio_de_estado_de_versiones_vencidas, listar_actividades_finales_cotizacion } = require("../app/controllers/cotizaciones/cotizacion_cabecera");
const { getlista_cotizacion_detalle, insertar_cotizacion_detalle, actualizar_cotizacion_detalle, eliminar_cotizacion_detalle, agregar_actividad_cotizacion, activar_cotizacion_detalle } = require("../app/controllers/cotizaciones/cotizacion_detalle");
const { getlista_cotizacion_detalle_criterio, insertar_cotizacion_detalle_criterio, actualizar_cotizacion_detalle_criterio, eliminar_cotizacion_detalle_criterio } = require("../app/controllers/cotizaciones/cotizacion_detalle_criterio");
const { getlista_cotizacion_detalle_dimension, insertar_cotizacion_detalle_dimension, actualizar_cotizacion_detalle_dimension, eliminar_cotizacion_detalle_dimension } = require("../app/controllers/cotizaciones/cotizacion_detalle_dimension");
const { getlista_cotizacion_detalle_rubro, insertar_cotizacion_detalle_rubro, actualizar_cotizacion_detalle_rubro, eliminar_cotizacion_detalle_rubro } = require("../app/controllers/cotizaciones/cotizacion_detalle_rubro");
const { listar_cotizacion_documentos, actualizar_cotizacion_documento, crear_cotizacion_documento, generar_pdf_cotizacion_detalle, enviar_cotizacion, cargar_archivo_costo_rubro } = require("../app/controllers/cotizaciones/cotizacion_documentosj");
const { listar_cotizacion_legs, crear_cotizacion_legs, actualizar_cotizacion_legs } = require("../app/controllers/cotizaciones/cotizacion_legs");

module.exports.AppCloudRoutesCotizacion = (app) => {

    //Apis cotizacion cabecera
    app.get("/lista-cotizacion-cabecera", (req, res) => {
        getlista_cotizacion_cabecera(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-cotizacion-cabecera", (req, res) => {
        insertar_cotizacion_cabecera(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-cotizacion-cabecera", (req, res) => {
        actualizar_cotizacion_cabecera(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-cotizacion-cabecera", (req, res) => {
        eliminar_cotizacion_cabecera(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.get("/lista-actividades-finales-cotizacion", (req, res) => {
        listar_actividades_finales_cotizacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/confirmar-cotizacion-cabecera", (req, res) => {
        confirmar_cotizacion_cabecera(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.post("/rechazar-cotizacion-cabecera", (req, res) => {
        rechazar_cotizacion_cabecera(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.post("/validar-elegibilidad-cotizacion", (req, res) => {
        validar_elegibilidad_cotizacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  



    //Apis cotizacion detalle
    app.get("/lista-cotizacion-detalle", (req, res) => {
        getlista_cotizacion_detalle(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-cotizacion-detalle", (req, res) => {
        insertar_cotizacion_detalle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-cotizacion-detalle", (req, res) => {
        actualizar_cotizacion_detalle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-cotizacion-detalle", (req, res) => {
        eliminar_cotizacion_detalle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.post("/agregar-actividad-cotizacion-detalle", (req, res) => {
        agregar_actividad_cotizacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/activar-cotizacion-detalle", (req, res) => {
        activar_cotizacion_detalle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis cotizacion detalle rubro
    app.get("/lista-cotizacion-detalle-rubro", (req, res) => {
        getlista_cotizacion_detalle_rubro(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-cotizacion-detalle-rubro", (req, res) => {
        insertar_cotizacion_detalle_rubro(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-cotizacion-detalle-rubro-especial", (req, res) => {
        insertar_cotizacion_detalle_rubro(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-cotizacion-detalle-rubro", (req, res) => {
        actualizar_cotizacion_detalle_rubro(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-cotizacion-detalle-rubro", (req, res) => {
        eliminar_cotizacion_detalle_rubro(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  


    //Apis cotizacion detalle criterio
    app.get("/lista-cotizacion-detalle-criterio", (req, res) => {
        getlista_cotizacion_detalle_criterio(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-cotizacion-detalle-criterio", (req, res) => {
        insertar_cotizacion_detalle_criterio(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-cotizacion-detalle-criterio", (req, res) => {
        actualizar_cotizacion_detalle_criterio(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-cotizacion-detalle-criterio", (req, res) => {
        eliminar_cotizacion_detalle_criterio(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  
  
    //Servicio para registrar cotizacion_documentos
    app.get("/lista-cotizacion-documentos", (req, res) => {
        listar_cotizacion_documentos(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-cotizacion-documento", (req, res) => {
        crear_cotizacion_documento(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    // Archivo de respaldo de un rubro con costo por porcentaje (#653)
    app.post("/cargar-archivo-costo-rubro", (req, res) => {
        cargar_archivo_costo_rubro(req, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-cotizacion-documento", (req, res) => {
        actualizar_cotizacion_documento(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/generar-pdf-cotizacion-detalle", (req, res) => {
        generar_pdf_cotizacion_detalle(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis cotizacion detalle dimension
    app.get("/lista-cotizacion-detalle-dimension", (req, res) => {
        getlista_cotizacion_detalle_dimension(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-cotizacion-detalle-dimension", (req, res) => {
        insertar_cotizacion_detalle_dimension(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-cotizacion-detalle-dimension", (req, res) => {
        actualizar_cotizacion_detalle_dimension(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-cotizacion-detalle-dimension", (req, res) => {
        eliminar_cotizacion_detalle_dimension(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 


    //Apis cotizacion legs
    app.get("/lista-cotizacion-detalle-legs", (req, res) => {
        listar_cotizacion_legs(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-cotizacion-detalle-legs", (req, res) => {
        crear_cotizacion_legs(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-cotizacion-detalle-legs", (req, res) => {
        actualizar_cotizacion_legs(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
  
    //------------------------------------------------

    app.get("/obtener-detalles-cotizacion", (req, res) => {
        getdetalles_cotizacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //-------------------------------------------------------

    app.post("/generar-pdf-cotizacion-detalle", (req, res) => {
        generar_pdf_cotizacion_detalle(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/enviar-cotizacion", (req, res) => {
        enviar_cotizacion(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //-------------------------------------------------------

    app.get("/rubros-opcionales", (req, res) => {
        getrubros_opcionales(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualiza-estado-cotizacion", (req, res) => {
        cambio_estado_cotizacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/seguimiento-cts-cotizacion", (req, res) => {
        seguimiento_cts_cotizacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/listar-seguimiento-cts-cotizacion", (req, res) => {
        listar_seguimiento_cts_cotizacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

     // BITACORA -------------------------------------------------------
    app.get("/listar-bitacora-cotizacion", (req, res) => {
        listar_bitacora_cotizacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    
    app.get("/cambio_de_estado_de_cotizacion_a_vencida", (req, res) => {
        cambio_de_estado_de_cotizacion_a_vencida(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.get("/cambio_de_estado_de_versiones_vencidas", (req, res) => {
        cambio_de_estado_de_versiones_vencidas(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

        
}