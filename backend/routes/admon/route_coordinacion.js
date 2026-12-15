const { actualizar_coordinacion_administrativa } = require("../../app/controllers/admon/aduanales/coordinacion_actualizacion_administrativa");
const { getlista_asignacion_cts, insertar_asignacion_cts, actualizar_asignacion_cts, eliminar_asignacion_cts, obtener_mejor_asignacion_cts } = require("../../app/controllers/admon/embarques/asignacion_cts");
const { listar_bitacora_coordinacion, insertar_bitacora_coordinacion } = require("../../app/controllers/admon/embarques/bitacora_coordinacion");
const { listar_coordinacion_carga, crea_coordinacion_carga, actualizar_coordinacion_carga, eliminar_coordinacion_carga, marcar_repeso_carga } = require("../../app/controllers/admon/embarques/coordinacion_carga");
const { listar_coordinacion_contactos, crea_coordinacion_contacto, actualiza_coordinacion_contacto, eliminar_coordinacion_contacto } = require("../../app/controllers/admon/embarques/coordinacion_contactos");
const { listar_coordinacion_documentos, crea_coordinacion_documentos, actualiza_coordinacion_documentos, eliminar_coordinacion_documentos, listar_coordinacion_etiquetas, generar_etiquetas, recuperar_etiquetas_oracle, generar_etiquetas_oracle } = require("../../app/controllers/admon/embarques/coordinacion_documentos");
const { listar_coordinacion, crear_coordinacion, actualizar_coordinacion, cambio_estado_coordinacion, crear_coordinacion_cotizacion, get_resumen_coordinacion, actualizar_estado_tracking_coordinacion, anular_coordinacion, actualizar_json_atributos_opcionales } = require("../../app/controllers/admon/embarques/coordinacion_embarque");
const { listar_coordinacion_equipos, crea_coordinacion_equipos, actualiza_coordinacion_equipos, eliminar_coordinacion_equipos } = require("../../app/controllers/admon/embarques/coordinacion_equipos");
const { lista_coordinacion_fechas_mov, crea_coordinacion_fechas_mov, actualiza_coordinacion_fechas_mov, elimina_coordinacion_fechas_mov } = require("../../app/controllers/admon/embarques/coordinacion_fecha_movimientos");
const { getlista_coordinacion_gastos, insertar_coordinacion_gastos, actualizar_coordinacion_gastos, eliminar_coordinacion_gastos, copiar_datos_cotizacion_embarque, recalcular_embarque, getultima_version_coordinacion, recalcular_nuevos_rubros_embarque, recalcular_embarque_v2 } = require("../../app/controllers/admon/embarques/coordinacion_gastos");
const { getlista_coordinacion_gastos_criterio, insertar_coordinacion_gastos_criterio, actualizar_coordinacion_gastos_criterio, eliminar_coordinacion_gastos_criterio } = require("../../app/controllers/admon/embarques/coordinacion_gastos_criterios");
const { crear_correlativo_guias_x_criterio, listar_correlativos_guias, asignar_guia_coordinacion, listar_detalle_correlativo_guia, listar_guias_master_para_consolidaR_x_criterio_disp, actualiza_atd_coordinacion_guia_asignada, listar_guia_coordinacion, asignar_master_coordinacion } = require("../../app/controllers/admon/embarques/coordinacion_gestion_guias");
const { listar_coordinacion_legs, crear_coordinacion_legs, actualizar_coordinacion_legs, listar_resumen_coordinacion_legs } = require("../../app/controllers/admon/embarques/coordinacion_legs");
const { crea_link_carta_instrucciones, retorna_json_carta_instrucciones, actualiza_json_carta_instrucciones, cambio_estado_carta_instrucciones, detalle_estados_carta_instrucciones, crea_link_carta_instrucciones_2 } = require("../../app/controllers/admon/embarques/coordinacion_link_carta_instrucciones");
const { crea_tipo_fecha_coordinacion, lista_tipo_fecha_coordinacion, actualizar_tipo_fecha_coordinacion, eliminar_tipo_fecha_coordinacion } = require("../../app/controllers/admon/embarques/coordinacion_tipo_fechas");
const { listar_embarques_kb, detalle_x_seguimiento_embarque_kb, inserta_proceso_x_emp, actualiza_proceso_x_emp, actualiza_orden_proceso_x_emp, actualiza_estado_cod_interno } = require("../../app/controllers/admon/embarques_kb/embarques_kb");
const { pruebas_entidad } = require("../../app/controllers/admon/entidad/prueba_entidad");
const { obtener_nivel_puesto } = require("../../app/controllers/admon/embarques/nivel_puesto");
const { enviar_correo_coordinacion } = require("../../app/controllers/admon/embarques/coordinacion_correo");

module.exports.route_coordinaciones = (app) => {

    //recursos para historico coordinacion
    app.get("/lista-historico-coordinacion", (req, res) => {
        listar_bitacora_coordinacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-historico-coordinacion", (req, res) => {
        insertar_bitacora_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    //Apis para coordinaciones
    app.get("/lista-coordinacion", (req, res) => {
        listar_coordinacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-coordinacion", (req, res) => {
        crear_coordinacion(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-coordinacion2", (req, res) => {
        crear_coordinacion_cotizacion(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion", (req, res) => {
        actualizar_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion-administrativa", (req, res) => {
        actualizar_coordinacion_administrativa(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-json-atributos-opcionales", (req, res) => {
        actualizar_json_atributos_opcionales(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion-estado", (req, res) => {
        cambio_estado_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-tracking-coordinacion-estado", (req, res) => {
        actualizar_estado_tracking_coordinacion(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/anular-coordinacion", (req, res) => {
        anular_coordinacion(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/resumen-coordinacion", (req, res) => {
        get_resumen_coordinacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //apis para coordinacion carga
    app.get("/listar-coordinacion-carga", (req, res) => {
        listar_coordinacion_carga(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-coordinacion-carga", (req, res) => {
        crea_coordinacion_carga(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion-carga", (req, res) => {
        actualizar_coordinacion_carga(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-coordinacion-carga", (req, res) => {
        eliminar_coordinacion_carga(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/repeso-carga", (req, res) => {
        marcar_repeso_carga(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Api coordinacion contactos
    app.get("/listar-coordinacion-contacto", (req, res) => {
        listar_coordinacion_contactos(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-coordinacion-contacto", (req, res) => {
        crea_coordinacion_contacto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion-contacto", (req, res) => {
        actualiza_coordinacion_contacto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-coordinacion-contacto", (req, res) => {
        eliminar_coordinacion_contacto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Api coordinacion documentos
    app.get("/listar-coordinacion-documento", (req, res) => {
        listar_coordinacion_documentos(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-coordinacion-documento", (req, res) => {
        crea_coordinacion_documentos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion-documento", (req, res) => {
        actualiza_coordinacion_documentos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-coordinacion-documento", (req, res) => {
        eliminar_coordinacion_documentos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Api coordinacion equipos
    app.get("/listar-coordinacion-equipo", (req, res) => {
        listar_coordinacion_equipos(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-coordinacion-equipo", (req, res) => {
        crea_coordinacion_equipos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion-equipo", (req, res) => {
        actualiza_coordinacion_equipos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-coordinacion-equipo", (req, res) => {
        eliminar_coordinacion_equipos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //apis coordinacion fecha movimiento
    app.get("/listar-coordinacion-fecha-mov", (req, res) => {
        lista_coordinacion_fechas_mov(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-coordinacion-fecha-mov", (req, res) => {
        crea_coordinacion_fechas_mov(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion-fecha-mov", (req, res) => {
        actualiza_coordinacion_fechas_mov(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-coordinacion-fecha-mov", (req, res) => {
        elimina_coordinacion_fechas_mov(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    
    //api coordinacion legs
    app.get("/listar-coordinacion-legs", (req, res) => {
        listar_coordinacion_legs(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    // ? ETD, ETA y aerolineas de los tramos por coordinacion (vista general v2)
    //Nivel del puesto del usuario en sesion (Embarques v2 / General)
    app.get("/obtener-nivel-puesto", (req, res) => {
        obtener_nivel_puesto(req.query, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    // Embarques v2: correo de una actividad con adjuntos de la coordinacion y registro en el historico
    app.post("/enviar-correo-coordinacion", (req, res) => {
        enviar_correo_coordinacion(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/listar-coordinacion-legs-resumen", (req, res) => {
        listar_resumen_coordinacion_legs(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-coordinacion-legs", (req, res) => {
        crear_coordinacion_legs(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion-legs", (req, res) => {
        actualizar_coordinacion_legs(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Servicios para tipo fecha coordinacion
    app.get("/listar-tipo-fecha-coordinacion", (req, res) => {
        lista_tipo_fecha_coordinacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-tipo-fecha-coordinacion", (req, res) => {
        crea_tipo_fecha_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-tipo-fecha-coordinacion", (req, res) => {
        actualizar_tipo_fecha_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-tipo-fecha-coordinacion", (req, res) => {
        eliminar_tipo_fecha_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });    

    //Servicios para coordinacion gastos
    app.get("/listar-coordinacion-gastos", (req, res) => {
        getlista_coordinacion_gastos(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-coordinacion-gasto", (req, res) => {
        insertar_coordinacion_gastos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion-gasto", (req, res) => {
        actualizar_coordinacion_gastos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-coordinacion-gasto", (req, res) => {
        eliminar_coordinacion_gastos(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });   

    app.get("/obtener-ultima-version-coordinacion-gastos", (req, res) => {
        getultima_version_coordinacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
    
    app.post("/copiar-cotizacion-a-embarque", (req, res) => {
        copiar_datos_cotizacion_embarque(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/re-calcular-embarque", (req, res) => {
        recalcular_embarque(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/re-calcular-embarque-v2", (req, res) => {
        recalcular_embarque_v2(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/re-calcular-nuevos-rubros-embarque", (req, res) => {
        recalcular_nuevos_rubros_embarque(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Servicios para coordinacion gastos criterios
    app.get("/listar-coordinacion-gastos-criterio", (req, res) => {
        getlista_coordinacion_gastos_criterio(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-coordinacion-gasto-criterio", (req, res) => {
        insertar_coordinacion_gastos_criterio(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-coordinacion-gasto-criterio", (req, res) => {
        actualizar_coordinacion_gastos_criterio(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-coordinacion-gasto-criterio", (req, res) => {
        eliminar_coordinacion_gastos_criterio(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });   

    // Servicios cambio de estado coordinacion
    app.post("/actualiza-coordinacion-estado", (req, res) => {
        cambio_estado_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    // Servicio para gestion de carta instrucciones y link publicos
    app.post("/fila-carta-instrucciones", (req, res) => {
        retorna_json_carta_instrucciones(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/genera-link-carta-instrucciones", (req, res) => {
        crea_link_carta_instrucciones(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/genera-link-carta-instrucciones-v2", (req, res) => {
        crea_link_carta_instrucciones_2(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-json-link", (req, res) => {
      actualiza_json_carta_instrucciones(req.body, undefined, { privado: true })
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/cambio-estado-carta-instrucciones", (req, res) => {
      cambio_estado_carta_instrucciones(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/detalle-estados-carta-instrucciones", (req, res) => {
      detalle_estados_carta_instrucciones(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    
    app.get("/listar-correlativo-guias", (req, res) => {
        listar_correlativos_guias(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/listar-detalle-correlativo-guias", (req, res) => {
        listar_detalle_correlativo_guia(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });


    app.post("/crear-correlativo-guias-x-criterio", (req, res) => {
      crear_correlativo_guias_x_criterio(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/listar-guia-coordinacion", (req, res) => {
      listar_guia_coordinacion(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });


    app.post("/asignar-correlativo-guia-x-criterio", (req, res) => {
        asignar_guia_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/asignar-master-coordinacion", (req, res) => {
        asignar_master_coordinacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/listar-master_disponibles-coordinacion", (req, res) => {
        listar_guias_master_para_consolidaR_x_criterio_disp(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-atd-coordinacion-asignada", (req, res) => {
        actualiza_atd_coordinacion_guia_asignada(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //--------------------------------------------

    // ASIGNACION CLIENTE CTS
    app.get("/listar-asignacion-cliente-cts", (req, res) => {
        getlista_asignacion_cts(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-asignacion-cliente-cts", (req, res) => {
        insertar_asignacion_cts(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-asignacion-cliente-cts", (req, res) => {
        actualizar_asignacion_cts(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-asignacion-cliente-cts", (req, res) => {
        eliminar_asignacion_cts(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });   

    app.post("/obtener-mejor-asignacion-cts", (req, res) => {
        obtener_mejor_asignacion_cts(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });   

    //--------------------------------------------

    app.get("/listar-coordinacion-etiquetas", (req, res) => {
        listar_coordinacion_etiquetas(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/generar-etiquetas", (req, res) => {
        generar_etiquetas(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/recupera-etiquetas-oracle", (req, res) => {
        recuperar_etiquetas_oracle(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/generar-etiquetas-oracle", (req, res) => {
        generar_etiquetas_oracle(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/listar-embarques-imp", (req, res) => {
        listar_embarques_kb(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/detalle-embarques-imp", (req, res) => {
        detalle_x_seguimiento_embarque_kb(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/crear-proceso-x-emp", (req, res) => {
        inserta_proceso_x_emp(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualiza-proceso-x-emp", (req, res) => {
        actualiza_proceso_x_emp(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-estado-x-emp", (req, res) => {
        actualiza_proceso_x_emp(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualiza-orden-x-emp", (req, res) => {
        actualiza_orden_proceso_x_emp(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualiza-estado-emb-kb", (req, res) => {
        actualiza_estado_cod_interno(req.body, req.user)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

}
