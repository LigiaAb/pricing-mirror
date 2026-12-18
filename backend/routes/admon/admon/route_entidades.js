const { getdatos_configuracion, inserta_configuracion, actualiza_configuracion, eliminar_configuracion } = require("../../app/controllers/admon/catalogos/configuracion");
const { getdatos_asignacion_entidad, insertar_asignacion_entidad, actualizar_asignacion_entidad, getentidad_sin_asignacion, trasladar_asignacion_entidad, crear_solicitud_asignacion_entidad, aprobar_solicitud } = require("../../app/controllers/admon/entidad/entidad_asignacion");
const { getlista_entidad_asesor, insertar_entidad_asesor } = require("../../app/controllers/admon/entidad/entidad_asesor");
const { listar_entidad_bitacora } = require("../../app/controllers/admon/entidad/entidad_bitacoras");
const { getdatos_entidad_confg, inserta_entidad_confg, actualiza_entidad_confg, eliminar_entidad_confg, procesar_monedafel_oracle, eliminar_monedafel_oracle} = require("../../app/controllers/admon/entidad/entidad_configuracion");
const { getdatos_entidad_contacto, inserta_contacto_entidad, actualizar_contacto_entidad, eliminar_contacto_entidad } = require("../../app/controllers/admon/entidad/entidad_contacto");
const { getdatos_entidad_credito, inserta_entidad_credito, actualiza_entidad_credito, eliminar_entidad_credito } = require("../../app/controllers/admon/entidad/entidad_credito");
const { getdatos_entidad_direccion, inserta_entidad_direccion, actualizar_entidad_direccion, eliminar_entidad_direccion, procesar_direccionkb_oracle, eliminar_direccionkb_oracle, lista_direccion_x_codcropa } = require("../../app/controllers/admon/entidad/entidad_direccion");
const { insert_entidades_externas, insert_entidades_externas2 } = require("../../app/controllers/admon/entidad/entidad_externas");
const { get_datos_entidad_identificacion, insertar_entidad_identificacion, actualiza_entidad_identificacion, eliminar_entidad_identificacion, listar_x_identificacion_sv } = require("../../app/controllers/admon/entidad/entidad_identificacion");
const { getdatos_entidad_impuesto, inserta_entidad_impuesto, actualiza_entidad_impuesto, eliminar_entidad_impuesto } = require("../../app/controllers/admon/entidad/entidad_impuesto");
const { getlista_entidad_moneda, insertar_entidad_moneda, actualizar_entidad_moneda, eliminar_entidad_moneda } = require("../../app/controllers/admon/entidad/entidad_moneda");
const { getdatos_entidad_nombre, inserta_entidad_nombre, actualizar_entidad_nombre, eliminar_entidad_nombre, replica_oracle_desde_azure, getdatos_entidad_nombre_x_tipo } = require("../../app/controllers/admon/entidad/entidad_nombre");
const { getdatos_entidad_paises, inserta_entidad_paises, eliminar_entidad_paises, actualiza_entidad_paises } = require("../../app/controllers/admon/entidad/entidad_paises");
const { getlista_entidad_preferencia_completa, carga_entidad_preferencia_completa } = require("../../app/controllers/admon/entidad/entidad_preferencia");
const { getdatos_relacion, insertar_relacion, actualizar_relacion, eliminar_relacion, traslado_relacion_entidad } = require("../../app/controllers/admon/entidad/entidad_relacion");
const { lista_entidad_usuario, insertar_entidad_usuario, lista_usuario_puesto_cliente, insertar_usuario_puesto_cliente } = require("../../app/controllers/admon/entidad/entidad_usuario");
const { getdatos_entidad, inserta_entidad, actualiza_entidad, eliminar_entidad, busquedaxcriterioEntidad, recupera_entidad_informacion, recupera_entidad_informacion_completo, recupera_entidad_informacion_resumen, test_entidades, inserta_entidad_transaction, getdatos_entidad_simplificada, getdatos_entidad_simplificada_paginada, recupera_entidad_relacionada_informacion, lista_entidad_filtro, recupera_entidad_x_cod_cropa, recupera_datos_facturacion_entidad } = require("../../app/controllers/admon/entidad/entidades");
const { procesar_entidades_oracle } = require("../../app/controllers/admon/entidad/entidades_oracle");
const { cambios_estado_manifiesto_a_pre_cliente } = require("../../app/controllers/admon/entidad/manifiesto-a-cliente");
const { verifica_identificaciones_procesadas_x_entidad, cambios_estado_pre_a_cliente, procesar_pre_a_cliente, secuencia_proceso_pre_cliente_a_cliente, procesar_pre_a_cliente_transaccion } = require("../../app/controllers/admon/entidad/pre-a-cliente");

module.exports.route_entidades = (app) => {   
    //Api para busqueda de entidad en pre y cliente
    
    app.get("/busqueda-entidad-x-criterio", (req, res) => {
        busquedaxcriterioEntidad(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para entidades
    app.get("/lista-entidad", (req, res) => {
        getdatos_entidad(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/lista-entidad-x-filtro", (req, res) => {
        lista_entidad_filtro(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/lista-entidad-simplificada", (req, res) => {
        getdatos_entidad_simplificada(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/lista-entidad-simplificada-paginada", (req, res) => {
        getdatos_entidad_simplificada_paginada(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-entidad", (req, res) => {
        inserta_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-entidad-transaccion", (req, res) => {
        inserta_entidad_transaction(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-entidad", (req, res) => {
        actualiza_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-entidad", (req, res) => {
        eliminar_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

     //Apis para entidades contacto
     app.get("/lista-entidad-contacto", (req, res) => {
        getdatos_entidad_contacto(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-entidad-contacto", (req, res) => {
        inserta_contacto_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-entidad-contacto", (req, res) => {
        actualizar_contacto_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-entidad-contacto", (req, res) => {
        eliminar_contacto_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    //Apis para entidades direccion
    app.get("/lista-entidad-direccion", (req, res) => {
        getdatos_entidad_direccion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-entidad-direccion", (req, res) => {
        inserta_entidad_direccion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-entidad-direccion", (req, res) => {
        actualizar_entidad_direccion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-entidad-direccion", (req, res) => {
        eliminar_entidad_direccion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  


    //Apis para entidades nombres
    app.get("/lista-entidad-nombres", (req, res) => {
        getdatos_entidad_nombre(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-entidad-nombres", (req, res) => {
        inserta_entidad_nombre(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-entidad-nombres", (req, res) => {
        actualizar_entidad_nombre(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-entidad-nombres", (req, res) => {
        eliminar_entidad_nombre(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

        //Apis para entidades nombres
    app.get("/lista-entidad-nombres", (req, res) => {
        getdatos_entidad_nombre(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-entidad-nombres", (req, res) => {
        inserta_entidad_nombre(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-entidad-nombres", (req, res) => {
        actualizar_entidad_nombre(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-entidad-nombres", (req, res) => {
        eliminar_entidad_nombre(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.get("/lista-entidad-nombres-x-tipo", (req, res) => {
        getdatos_entidad_nombre_x_tipo(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para entidades identificacion
    app.get("/lista-entidad-identificacion", (req, res) => {
        get_datos_entidad_identificacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-entidad-identificacion", (req, res) => {
        insertar_entidad_identificacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-entidad-identificacion", (req, res) => {
        actualiza_entidad_identificacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-entidad-identificacion", (req, res) => {
        eliminar_entidad_identificacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });    

    // Servicio para retornar lista segun identificacion
    app.get("/listar-identificacion-x-criterio", (req, res) => {
        listar_x_identificacion_sv(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/replicar-cliente-oracle-forzado", (req, res) => {
        replica_oracle_desde_azure(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });    
    
    //Api para bitacora de entidades
    
    app.get("/lista-entidad-bitacora", (req, res) => {
        listar_entidad_bitacora(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Api para gestionar entidad paises
    app.get("/lista-entidad-paises", (req, res) => {
        getdatos_entidad_paises(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-entidad-paises", (req, res) => {
        inserta_entidad_paises(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/actualizar-entidad-paises", (req, res) => {
        actualiza_entidad_paises(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/eliminar-entidad-paises", (req, res) => {
        eliminar_entidad_paises(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 


    //Apis para configuracion
    app.get("/lista-configuracion", (req, res) => {
        getdatos_configuracion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-configuracion", (req, res) => {
        inserta_configuracion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/actualizar-configuracion", (req, res) => {
        actualiza_configuracion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/eliminar-configuracion", (req, res) => {
        eliminar_configuracion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 


    //Apis para entidad-configuracion
    app.get("/lista-entidad-configuracion", (req, res) => {
        getdatos_entidad_confg(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
    
    app.post("/insertar-entidad-configuracion", (req, res) => {
        inserta_entidad_confg(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.post("/actualizar-entidad-configuracion", (req, res) => {
        actualiza_entidad_confg(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.post("/eliminar-entidad-configuracion", (req, res) => {
        eliminar_entidad_confg(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    //Apis para entidad-credito
    app.get("/lista-entidad-credito", (req, res) => {
        getdatos_entidad_credito(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
    
    app.post("/insertar-entidad-credito", (req, res) => {
        inserta_entidad_credito(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.post("/actualizar-entidad-credito", (req, res) => {
        actualiza_entidad_credito(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.post("/eliminar-entidad-credito", (req, res) => {
        eliminar_entidad_credito(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    // Apis para procesar pre cliente a cliente
    app.post("/verifica-identificacion-entidad", (req, res) => {
        verifica_identificaciones_procesadas_x_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/cambio-estado-depre-a-cliente", (req, res) => {
        cambios_estado_pre_a_cliente(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    app.post("/cambio-estado-manifiesto-a-precliente", (req, res) => {
        cambios_estado_manifiesto_a_pre_cliente(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/recuperar-estados-de-pre-a-cliente", (req, res) => {
        secuencia_proceso_pre_cliente_a_cliente(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/recuperar-estados-de-manifiesto-a-precliente", (req, res) => {
        secuencia_proceso_pre_cliente_a_cliente(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    // Api que retorna todo lo relacionado a una entidad
    app.post("/recuperar-datos-entidad", (req, res) => {
        recupera_entidad_informacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/recuperar-datos-entidad", (req, res) => {
        recupera_entidad_informacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/recuperar-datos-entidad-relacionada", (req, res) => {
        recupera_entidad_relacionada_informacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/recuperar-datos-entidad-resumen", (req, res) => {
        recupera_entidad_informacion_resumen(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    // Api para procesar de pre cliente a cliente
    app.post("/procesar-pre-cliente-a-cliente", (req, res) => {
        procesar_pre_a_cliente(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    // Api para asignar entidades
    app.get("/lista-asignacion-entidad", (req, res) => {
        getdatos_asignacion_entidad(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-asignacion-entidad", (req, res) => {
        insertar_asignacion_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-asignacion-entidad", (req, res) => {
        actualizar_asignacion_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/lista-entidades-sin-asignacion", (req, res) => {
        getentidad_sin_asignacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/crear-solicitud-asignacion-entidad", (req, res) => {
        crear_solicitud_asignacion_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/aprobar-solicitud-asignacion-entidad", (req, res) => {
        aprobar_solicitud(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/trasladar-asignacion-entidad", (req, res) => {
        trasladar_asignacion_entidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para entidad-impuesto
    app.get("/lista-entidad-impuesto", (req, res) => {
        getdatos_entidad_impuesto(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
    
    app.post("/insertar-entidad-impuesto", (req, res) => {
        inserta_entidad_impuesto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.post("/actualizar-entidad-impuesto", (req, res) => {
        actualiza_entidad_impuesto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.post("/eliminar-entidad-impuesto", (req, res) => {
        eliminar_entidad_impuesto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    //Apis para entidad-relacion
    app.get("/lista-entidad-relacion", (req, res) => {
        getdatos_relacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
    
    app.post("/insertar-entidad-relacion", (req, res) => {
        insertar_relacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.post("/actualizar-entidad-relacion", (req, res) => {
        actualizar_relacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.post("/eliminar-entidad-relacion", (req, res) => {
        eliminar_relacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    //Apis para entidad-moneda
    app.get("/lista-entidad-moneda", (req, res) => {
        getlista_entidad_moneda(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
    
    app.post("/insertar-entidad-moneda", (req, res) => {
        insertar_entidad_moneda(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.post("/actualizar-entidad-moneda", (req, res) => {
        actualizar_entidad_moneda(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 
    
    app.post("/eliminar-entidad-moneda", (req, res) => {
        eliminar_entidad_moneda(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    //Apis para entidad preferencias
    app.get("/lista-entidad-preferencias", (req, res) => {
        getlista_entidad_preferencia_completa(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
    
    app.post("/carga-entidad-preferencias", (req, res) => {
        carga_entidad_preferencia_completa(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.get("/lista-entidad-asesor", (req, res) => {
        getlista_entidad_asesor(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    })

    app.get("/recupera-entidad-x-cod-cropa", (req, res) => {
        recupera_entidad_x_cod_cropa(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e =>  res.apiResponse(undefined,e.message,404));
    })

    app.get("/recupera_datos_facturacion_entidad", (req, res) => {
        recupera_datos_facturacion_entidad(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e =>  res.apiResponse(undefined,e.message,404));
    })


    app.post("/insertar-entidad-asesor", (req, res) => {
        insertar_entidad_asesor(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e =>  res.apiResponse(undefined,e.message,404));
    })

    app.get("/lista-entidad-usuario", (req, res) => {
        lista_entidad_usuario(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e =>  res.apiResponse(undefined,e.message,404));
    })

    app.post("/insertar-entidad-usuario", (req, res) => {
        insertar_entidad_usuario(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e =>  res.apiResponse(undefined,e.message,404));
    })

    app.get("/lista-usuario-puesto-cliente",(req, res) => {
        lista_usuario_puesto_cliente(req.query)
        .then((i) =>{res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404))
    })

    app.post("/insertar-usuario-puesto-cliente",(req,res) => {
        insertar_usuario_puesto_cliente(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404))
    })
    

    //---------------------------------------------------------------

    app.post("/pre-a-cliente-transaccion", (req, res) => {
        procesar_pre_a_cliente_transaccion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    // ORACLE
    app.get("/procesar-entidades-oracle", (req, res) => {
        procesar_entidades_oracle(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-entidades-externas", (req, res) => {
        insert_entidades_externas2(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });


    // ---- servicio oracle -----------

    app.get("/procesar-monedafel-oracle", (req, res) => {
        procesar_monedafel_oracle(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined, e.message,404))
    });

    app.post("/eliminar-monedafel-oracle", (req, res) => {
        eliminar_monedafel_oracle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined, e.message,404))
    });

    app.get("/lista-direccionKb-oracle", (req, res) => {
        procesar_direccionkb_oracle(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message, 404))
    });

    app.post("/eliminar-direccionkb-oracle", (req, res) => {
        eliminar_direccionkb_oracle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message, 404))
    })

    app.get("/lista-direcciones-x-codcropa", (req, res) => {
        lista_direccion_x_codcropa(req.query)
        .then((i) =>{res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message, 404))
    })

}