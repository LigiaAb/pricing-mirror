const { listar_bpm_bitacora } = require("../../app/controllers/bpm/bpm_bitacora");
const { getlista_bpm_catalogos, insertar_bpm_catalogos, actualizar_bpm_procesos , eliminar_bpm_proceso, crear_nuevo_proceso, getlista_bpm_procesos, insertar_bpm_procesos } = require("../../app/controllers/bpm/bpm_proceso");
const { getlista_bpm_eventos, insertar_bpm_eventos, actualizar_bpm_eventos, eliminar_bpm_eventos } = require("../../app/controllers/bpm/bpm_evento");
const { getlista_bpm_nodo, insertar_bpm_nodo, actualizar_bpm_nodo, eliminar_bpm_nodo } = require("../../app/controllers/bpm/bpm_nodo");
const { getlista_bpm_permisos, getpermisos_efectivos_bpm, insertar_bpm_permisos, actualizar_bpm_permisos, eliminar_bpm_permisos } = require("../../app/controllers/bpm/bpm_permisos");
const { getlista_bpm_transiciones, insertar_bpm_transicion, actualizar_bpm_transicion, eliminar_bpm_transicion } = require("../../app/controllers/bpm/bpm_transiciones");
const { inicializar_proceso_bpm, obtener_transiciones_posibles, realizar_transicion, recuperar_bpm_instancia, realizar_accion } = require("../../app/controllers/bpm/bpm_motor");
const { getlista_bpm_tarea, insertar_bpm_tarea, actualizar_bpm_tarea, eliminar_bpm_tarea, realizar_tarea, test_tarea } = require("../../app/controllers/bpm/bpm_tarea");
const { insertar_bpm_nodo_detalle, actualizar_bpm_nodo_detalle, eliminar_bpm_nodo_detalle, getlista_bpm_nodo_detalle } = require("../../app/controllers/bpm/bpm_nodo_detalle");
const { listar_bitacora_gn } = require("../../app/controllers/admon/bitacora_general/bitacora_general");

module.exports.AppCloudRoutesBPM = (app) => {

    //Apis Transiciones BPM
    app.get("/lista-bpm-transiciones", (req, res) => {
        getlista_bpm_transiciones(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-bpm-transicion", (req, res) => {
        insertar_bpm_transicion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-bpm-transicion", (req, res) => {
        actualizar_bpm_transicion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-bpm-transicion", (req, res) => {
        eliminar_bpm_transicion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  


    //Apis Permisos BPM
    app.get("/lista-bpm-permisos", (req, res) => {
        getlista_bpm_permisos(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/lista-bpm-permisos-efectivos", (req, res) => {
        getpermisos_efectivos_bpm(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-bpm-permiso", (req, res) => {
        insertar_bpm_permisos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-bpm-permiso", (req, res) => {
        actualizar_bpm_permisos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-bpm-permiso", (req, res) => {
        eliminar_bpm_permisos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  


    //Apis Eventos BPM
    // app.get("/lista-bpm-eventos", (req, res) => {
    //     getlista_bpm_eventos(req.query)
    //     .then((i) => {res.apiResponse(i)})
    //     .catch(e => res.apiResponse(undefined,e.message,404));
    // });

    // app.post("/insertar-bpm-evento", (req, res) => {
    //     insertar_bpm_eventos(req.body)
    //     .then((i) => {res.apiResponse(i)})
    //     .catch(e => res.apiResponse(undefined,e.message,404));
    // });

    // app.post("/actualizar-bpm-evento", (req, res) => {
    //     actualizar_bpm_eventos(req.body)
    //     .then((i) => {res.apiResponse(i)})
    //     .catch(e => res.apiResponse(undefined,e.message,404));
    // });

    // app.post("/eliminar-bpm-evento", (req, res) => {
    //     eliminar_bpm_eventos(req.body)
    //     .then((i) => {res.apiResponse(i)})
    //     .catch(e => res.apiResponse(undefined,e.message,404));
    // });  


    //Apis Eventos BPM
    app.get("/lista-bpm-detalles", (req, res) => {
        getlista_bpm_nodo_detalle(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-bpm-detalle", (req, res) => {
        insertar_bpm_nodo_detalle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-bpm-detalle", (req, res) => {
        actualizar_bpm_nodo_detalle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-bpm-detalle", (req, res) => {
        eliminar_bpm_nodo_detalle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  


    //Apis Catalogos BPM
    app.get("/lista-bpm-proceso", (req, res) => {
        getlista_bpm_procesos(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-bpm-proceso", (req, res) => {
        insertar_bpm_procesos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-bpm-proceso", (req, res) => {
        actualizar_bpm_procesos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-bpm-proceso", (req, res) => {
        eliminar_bpm_proceso(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.post("/crear-proceso-bpm", (req, res) => {
        crear_nuevo_proceso(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.post("/realizar-accion-bpm", (req, res) => {
        realizar_accion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    //Apis Nodo BPM
    app.get("/lista-bpm-nodo", (req, res) => {
        getlista_bpm_nodo(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-bpm-nodo", (req, res) => {
        insertar_bpm_nodo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-bpm-nodo", (req, res) => {
        actualizar_bpm_nodo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-bpm-nodo", (req, res) => {
        eliminar_bpm_nodo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  


    //Apis Bitacora BPM
    app.get("/lista-bpm-bitacora", (req, res) => {
        listar_bpm_bitacora(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis Tareas BPM
    app.get("/lista-bpm-tarea", (req, res) => {
        getlista_bpm_tarea(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-bpm-tarea", (req, res) => {
        insertar_bpm_tarea(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-bpm-tarea", (req, res) => {
        actualizar_bpm_tarea(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-bpm-tarea", (req, res) => {
        eliminar_bpm_tarea(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.post("/realizar-bpm-tarea", (req, res) => {
        realizar_tarea(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    
    //Apis Motor BPM
    app.post("/inicializar-proceso-bpm", (req, res) => {
        inicializar_proceso_bpm(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.get("/recuperar-bpm-instancia", (req, res) => {
        recuperar_bpm_instancia(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/obtener-transiciones-posibles", (req, res) => {
        obtener_transiciones_posibles(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/realizar-bpm-transicion", (req, res) => {
        realizar_transicion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    //-------------------------------

    app.post("/test", (req, res) => {
        test_tarea(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });


    app.get("/obtener-bitacora-bpm", (req, res) => {
        listar_bitacora_gn(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
    
}