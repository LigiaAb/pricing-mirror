const { getlista_documento_archivo, insertar_documento_archivo, actualizar_documento_archivo, eliminar_documentoo_archivo } = require("../../app/controllers/admon/documentos/documento_archivo");
const { getlista_documento_coordinacion, insertar_documento_coordinacion, actualizar_documento_coordinacion, eliminar_documento_coordinacion, solicitud_facturacion, generar_documento_solicitud_facturacion, getlista_documento_preordencompra, generar_documento_solicitud_ordenCompra, insertar_documento_ordenCompra } = require("../../app/controllers/admon/documentos/documento_coordinacion");
const { getlista_documento_detalle, insertar_documento_detalle, actualizar_documento_detalle, eliminar_documento_detalle, insertar_documento_detalle_masivo } = require("../../app/controllers/admon/documentos/documento_detalle");
const { getlista_documento_detalle_facturacion, insertar_documento_detalle_facturacion, actualizar_documento_detalle_facturacion, eliminar_documento_detalle_facturacion } = require("../../app/controllers/admon/documentos/documento_detalle_facturacion");
const { getlista_documento_encabezado, insertar_documento_encabezado, actualizar_documento_encabezado, eliminar_documento_encabezado, cambio_estado_documento_encabezado, generar_pdf_documento, generar_pdf_nota_debito, generar_pdf_factura, generar_pdf_ordencompra } = require("../../app/controllers/admon/documentos/documento_encabezado");
const { getlista_documento_entidad, insertar_documento_entidad, actualizar_documento_entidad, eliminar_documento_entidad } = require("../../app/controllers/admon/documentos/documento_entidad");
const { getlista_documento_impuesto, insertar_documento_impuesto, actualizar_documento_impuesto, eliminar_documento_impuesto } = require("../../app/controllers/admon/documentos/documento_impuesto");
const { getlista_documento_relacion, insertar_documento_relacion, actualizar_documento_relacion, eliminar_documento_relacion } = require("../../app/controllers/admon/documentos/documento_relacion");
const { getlista_documento_filexrubro, insertar_documento_filexrubro} = require("../../app/controllers/admon/documentos/documento_filexrubro");


module.exports.AppCloudRoutesDocumentos = (app) => {

    //DOCUMENTO ENCABEZADOS
    app.get("/lista-documento-encabezado", (req, res) => {
        getlista_documento_encabezado(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-documento-encabezado", (req, res) => {
        insertar_documento_encabezado(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-documento-encabezado", (req, res) => {
        actualizar_documento_encabezado(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-documento-encabezado", (req, res) => {
        eliminar_documento_encabezado(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.post("/cambio-estado-documento-encabezado", (req, res) => {
        cambio_estado_documento_encabezado(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.post("/generar-pdf-documento", (req, res) => {
        generar_pdf_documento(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/generar-pdf-notadebito", (req, res) => {
        generar_pdf_nota_debito(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/generar-pdf-factura", (req, res) => {
        generar_pdf_factura(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    //DOCUMENTO DETALLE
    app.get("/lista-documento-detalle", (req, res) => {
        getlista_documento_detalle(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-documento-detalle", (req, res) => {
        insertar_documento_detalle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-documento-detalle", (req, res) => {
        actualizar_documento_detalle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-documento-detalle", (req, res) => {
        eliminar_documento_detalle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.post("/insertar-documento-detalle-masivo", (req, res) => {
        insertar_documento_detalle_masivo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  


    //DOCUMENTO_DETALLE_FACTURACION
    app.get("/lista-documento-detalle-facturacion", (req, res) => {
        getlista_documento_detalle_facturacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-documento-detalle-facturacion", (req, res) => {
        insertar_documento_detalle_facturacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-documento-detalle-facturacion", (req, res) => {
        actualizar_documento_detalle_facturacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-documento-detalle-facturacion", (req, res) => {
        eliminar_documento_detalle_facturacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.get("/solicitud-facturacion", (req, res) => {
        solicitud_facturacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/generar-documentos-solicitud-facturacion", (req, res) => {
        generar_documento_solicitud_facturacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //DOCUMENTO_ENTIDAD
    app.get("/lista-documento-entidad", (req, res) => {
        getlista_documento_entidad(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-documento-entidad", (req, res) => {
        insertar_documento_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-documento-entidad", (req, res) => {
        actualizar_documento_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-documento-entidad", (req, res) => {
        eliminar_documento_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    
    //COORDINACION
    app.get("/lista-documento-coordinacion", (req, res) => {
        getlista_documento_coordinacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-documento-coordinacion", (req, res) => {
        insertar_documento_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-documento-coordinacion", (req, res) => {
        actualizar_documento_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-documento-coordinacion", (req, res) => {
        eliminar_documento_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    

    //IMPUESTO
    app.get("/lista-documento-impuesto", (req, res) => {
        getlista_documento_impuesto(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-documento-impuesto", (req, res) => {
        insertar_documento_impuesto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-documento-impuesto", (req, res) => {
        actualizar_documento_impuesto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-documento-impuesto", (req, res) => {
        eliminar_documento_impuesto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  


    //ARCHIVO
    app.get("/lista-documento-archivo", (req, res) => {
        getlista_documento_archivo(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-documento-archivo", (req, res) => {
        insertar_documento_archivo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-documento-archivo", (req, res) => {
        actualizar_documento_archivo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-documento-archivo", (req, res) => {
        eliminar_documentoo_archivo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  


    //RELACION
    app.get("/lista-documento-relacion", (req, res) => {
        getlista_documento_relacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-documento-relacion", (req, res) => {
        insertar_documento_relacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-documento-relacion", (req, res) => {
        actualizar_documento_relacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-documento-relacion", (req, res) => {
        eliminar_documento_relacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    //--------------------
    
    app.get("/listar-documento-filexrubro", (req, res) => {
        getlista_documento_filexrubro(req.query)
        .then((i)=> {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    })
    
    app.post("/insertar-documento-filexrubro", (req, res) => {
        insertar_documento_filexrubro(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined, e.message,404));
    })

     app.get("/listar-documento-preordencompra", (req,res) => {
        getlista_documento_preordencompra(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404))
    })

    app.post("/insertar-documento-solicitud-ordencompra", (req,res) => {
        generar_documento_solicitud_ordenCompra(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    })

    app.post("/generar-pdf-ordencompra", (req, res) => {
        generar_pdf_ordencompra(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/insertar-documento-ordencompra", (req, res) => {
        insertar_documento_ordenCompra(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    })


}

