
const { getdatoscentrocosto, insertcentrocosto, actualizacentrocosto, eliminarcentrocosto } = require("../../app/controllers/admon/catalogos/centrodcosto");
const { getdatosempresa, insertempresa, actualizaempresa, eliminarempresa } = require("../../app/controllers/admon/catalogos/empresas");
const { getdatosestados, insertestado, actualizaestado, eliminarestado } = require("../../app/controllers/admon/catalogos/estados");
const { getdatospaises, insertpais, actualizapais, eliminarpais, getPaisesConEmpresa } = require("../../app/controllers/admon/catalogos/paises");
const { getdatatipodocumentacion, creatipodocumentacion, actulizatipodocumentacion, eliminatipodocumentacion, getdataDettipodocumentacion, creaDettipodocumentacion, actulizaDettipodocumentacion, eliminaDettipodocumentacion } = require("../../app/controllers/admon/documentacion/documentacion");
const { getdatosaccion, insertaccion, actualizaaccion, eliminaraccion, getdatosOpcionAccion, insertaccionOpcionAccion, actualizaaccionOpcionAccion, eliminaraccionOpcionAccion } = require("../../app/controllers/admon/menu/accion");
const { getdatoscategoria, insertcategoria, actualizacategoria, eliminarcategoria } = require("../../app/controllers/admon/menu/categoria");
const { getdatoscategoriaMenu, insertcategoria_menu, actualizacategoria_menu, eliminarcategoria_menu } = require("../../app/controllers/admon/menu/categoria_menu");
const { getdatoscentrocostoxmodulo, insertcentrocostoxmodulo, actualizacentrocostoxmodulo, eliminarcentrocostoxmodulo } = require("../../app/controllers/admon/menu/centrodcostoxmodulo");
const { actualiza_json_rol, actualiza_json_puesto, actualiza_json_usuario } = require("../../app/controllers/admon/menu/json_menus");
const { getdatosmenu, insertmenu, actualizamenu, eliminarmenu } = require("../../app/controllers/admon/menu/menu");
const { getdatosmodulo, insertmodulo, actualizamodulo, eliminarmodulo } = require("../../app/controllers/admon/menu/modulo");
const { getdatosopcion, insertopcion, actualizaopcion, eliminaropcion } = require("../../app/controllers/admon/menu/opcion");
const { getdatos_rol_menu_cat_opc_accion, insertaccion_rol_menu_cat_opc_accion, actualizaaccion_rol_menu_cat_opc_accion, eliminaraccion_rol_menu_cat_opc_accion } = require("../../app/controllers/admon/menu/rol_menu_cat_opc_acc");
const { getdatosempleados, insertempleado, actualizaempleado, darbajaempleado } = require("../../app/controllers/admon/usuario/empleados");
const { getdatospuesto, insertpuesto, actualizapuesto, eliminarpuesto, getTipoPuesto } = require("../../app/controllers/admon/usuario/puesto");
const { getdatosroles, insertrol, actualizarol, eliminarrol } = require("../../app/controllers/admon/usuario/roles");
const { getdatarolxpuesto, insertrolxpuesto, actualizarrolxpuesto, eliminarrolxpuesto } = require("../../app/controllers/admon/usuario/rolxpuesto");
const { getdataempleadoPuesto, creaUsuarioEmpleadoPuesto, actulizaUsuarioEmpleadoPuesto, eliminaUsuarioEmpleadoPuesto } = require("../../app/controllers/admon/usuario/usuario_empleado_puesto");
const { getdatosusuarios, insertarUsuario, actualizausuario, actualizausuariopass } = require("../../app/controllers/admon/usuario/usuarios");
const { notificaTeamsFrontead } = require("../../app/controllers/notificador/teams/notifica_frontead");
const { AppCloudRoutesActividades } = require("./route_actividades");
const { AppCloudRoutesOportunidades } = require("./route_oportunidades");
const { AppCloudRoutesCampanas } = require("./route_campana");
const { route_archivosSftp } = require("./route_archivossftp");
const { route_catalogos } = require("./route_catalogos");
const { route_entidades } = require("./route_entidades");
const { AppCloudRoutesTarifas } = require("./route_tarifas");
const { getnewJson, getFullJson, getPermisosxRol, getPaisEmpresaCentroCostoxUsuario } = require("../../app/controllers/admon/usuario/usuario_json");
// const { listar_usuario_bitacora } = require("../../app/controllers/admon/usuario/usuario._bitacora");
const { AppCloudRoutesBPM } = require("./route_bpm");
const { route_coordinaciones } = require("./route_coordinacion");
const { AppCloudRoutesCotizacion } = require("../route_cotizacion");
const { getlista_notificacion, insertar_notificacion, actualizar_notificacion, aumentar_iteracion_notificacion, cola_notificaciones } = require("../../app/controllers/admon/notificaciones/notificacion");
const { getlista_notificacion_correo, insertar_notificacion_correo, actualizar_notificacion_correo, insertar_notificacion_correo_transaccion } = require("../../app/controllers/admon/notificaciones/notificacion_correo");
const { AppCloudRoutesWms } = require("./route_wms");
const { AppCloudRoutesReportes } = require("../route_reportes");
const { AppCloudRoutesDocumentos } = require("./route_documentos");
const { getlista_documentacion_rol, insertar_documentacion_rol, actualizar_documentacion_rol, eliminar_documentacion_rol } = require("../../app/controllers/admon/documentacion/documentacion_rol");
const { getdatoscontinente } = require("../../app/controllers/admon/catalogos/continente");
const { route_dashbi } = require("./route_dashbi");
const { route_gestionDocumentos } = require("./route_gestionDocumentos");
const { appEstadosdCuenta } = require("../cxc/route_estados_cuenta");
const { appHistoricoCartera } = require("../cxc/route_historico_cartera");
const { AppCloudRoutesWMSLogistica } = require("../wms/route_wms_logistica");
const { AppCloudRoutesWMSSeguridad } = require("../wms/route_wms_seguridad");
const { AppCloudRoutesWMSInventario } = require("../wms/route_wms_inventario");
const { AppCloudRoutesWMSProductos } = require("../wms/route_wms_productos");
const { AppCloudRoutesWMSOperaciones } = require("../wms/route_wms_operaciones");
const { fresh_route } = require("../fresh/fresh_route");
const { AppCloudRoutesWMSTransaction } = require("../wms/route_wms_transaction");
const { AppCloudRoutesWMSProceso } = require("../wms/route_wms_procesos");
const { route_aduanales } = require("./route_aduanales");
const { route_bymovers } = require("./route_bymovers");
const { route_seguros } = require("../seguros/route_seguros");
const { AppCloudRoutesModuloReportes } = require("./route_reportes");
const { route_avisos_sistema } = require("./route_avisos_sistema");

const { AppCloudRoutesVideoIngresos } = require("./route_video_ingresos");

module.exports.AppCloudRoutesAdmon = (app) => {
    AppCloudRoutesVideoIngresos(app);
    app.get("/", (req, res) => {
      res.apiResponse('USO EXCLUSIVO DE CROPA S.A.');
    });

    //Rutas para incluir rutas de catalgos, entidades, etc.
    route_catalogos(app);
    route_avisos_sistema(app);
    route_entidades(app);
    route_archivosSftp(app);
    AppCloudRoutesActividades(app);
    AppCloudRoutesOportunidades(app);
    AppCloudRoutesCampanas(app);
    AppCloudRoutesTarifas(app)
    AppCloudRoutesBPM(app)
    AppCloudRoutesCotizacion(app)
    AppCloudRoutesReportes(app)
    AppCloudRoutesModuloReportes(app);
    route_coordinaciones(app);
    AppCloudRoutesWms(app)
    AppCloudRoutesDocumentos(app)
    AppCloudRoutesWMSLogistica(app)
    AppCloudRoutesWMSSeguridad(app)
    AppCloudRoutesWMSInventario(app)
    AppCloudRoutesWMSTransaction(app)
    AppCloudRoutesWMSProductos(app)
    AppCloudRoutesWMSOperaciones(app)
    AppCloudRoutesWMSProceso(app)
    route_dashbi(app);
    route_gestionDocumentos(app);
    appEstadosdCuenta(app);
    appHistoricoCartera(app);
    fresh_route(app);
    route_aduanales(app);
    route_bymovers(app);
    route_seguros(app);

    //Apis para consumo empresas
    app.get("/listaempresas", (req, res) => {
        getdatosempresa(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertarempresas", (req, res) => {
        console.log(req.body);
        insertempresa(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizarempresas", (req, res) => {
      console.log(req.body);
      actualizaempresa(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    app.post("/eliminarempresas", (req, res) => {
      console.log(req.body);
      eliminarempresa(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
   
  
    //Apis para pais
    app.get("/listapaises", (req, res) => {        
        getdatospaises(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/getPaisesConEmpresa", (req, res) => {        
        getPaisesConEmpresa(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertarpaises", (req, res) => {        
        insertpais(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizarpaises", (req, res) => {      
      actualizapais(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminarpaises", (req, res) => {      
      eliminarpais(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/listacontinente", (req, res) => {        
        getdatoscontinente(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis Centro de Costo
    app.get("/listacentrocosto", (req, res) => {        
        getdatoscentrocosto(req.query)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertarcentrocosto", (req, res) => {        
        insertcentrocosto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizarcentrocosto", (req, res) => {      
      actualizacentrocosto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminarcentrocosto", (req, res) => {      
      eliminarcentrocosto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
 
    
    //Apis para gestion de estados
    
    app.get("/listaestados", (req, res) => {        
      getdatosestados(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertarestado", (req, res) => {        
        insertestado(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizarestado", (req, res) => {      
      actualizaestado(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminaestado", (req, res) => {      
      eliminarestado(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    //Apis para gestionar usuarios
    app.get("/listausuario", (req, res) => {        
      getdatosusuarios(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertarusuario", (req, res) => {        
        insertarUsuario(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizarusuario", (req, res) => {      
      actualizausuario(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizarusuariopass", (req, res) => {      
      actualizausuariopass(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    app.get("/get-json-usuario", (req, res) => {
      getnewJson(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/get-json-modulo-menu-cat-opc-acc", (req, res) => {
      getFullJson(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/getPermisosxRol", (req, res) => {
      getPermisosxRol(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,422));
    });

    app.get("/getPaisEmpresaCentroCostoxUsuario", (req, res) => {
      getPaisEmpresaCentroCostoxUsuario(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,422));
    });

    // Bitacora Usuario
    // app.get("/get-bitacora-usuario", (req, res) => {
    //   listar_usuario_bitacora(req.query)
    //   .then((i) => {res.apiResponse(i)})
    //   .catch(e => res.apiResponse(undefined,e.message,404));
    // });

    //Servicio para modulo
    app.get("/listamodulo", (req, res) => {        
      getdatosmodulo(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertarmodulo", (req, res) => {        
      insertmodulo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizarmodulo", (req, res) => {      
      actualizamodulo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminarmodulo", (req, res) => {      
      eliminarmodulo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });    

    //Servicio psra centro de costo por modulo
    app.get("/listaccxmodulo", (req, res) => {        
      getdatoscentrocostoxmodulo(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertarccxmodulo", (req, res) => {        
      insertcentrocostoxmodulo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizarccxmodulo", (req, res) => {      
      actualizacentrocostoxmodulo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminarccxmodulo", (req, res) => {      
      eliminarcentrocostoxmodulo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para gestion de empleados
    app.get("/lista-empleado", (req, res) => {        
      getdatosempleados(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-empleado", (req, res) => {        
      insertempleado(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-empleado", (req, res) => {      
      actualizaempleado(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/deshabilita-empleado", (req, res) => {      
      darbajaempleado(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para Roles
    app.get("/lista-rol", (req, res) => {        
      getdatosroles(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-rol", (req, res) => {        
      insertrol(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-rol", (req, res) => {      
      actualizarol(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-rol", (req, res) => {      
      eliminarrol(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para puesto
    app.get("/lista-puesto", (req, res) => {        
      getdatospuesto(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/getTipoPuesto", (req, res) => {        
      getTipoPuesto(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-puesto", (req, res) => {        
      insertpuesto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-puesto", (req, res) => {      
      actualizapuesto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-puesto", (req, res) => {      
      eliminarpuesto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });    

    //Apis para Relacion entre empleado-usuario-puesto
    app.get("/listaemp-usu-puesto", (req, res) => {        
      getdataempleadoPuesto(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertaremp-usu-puesto", (req, res) => {        
      creaUsuarioEmpleadoPuesto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizaremp-usu-puesto", (req, res) => {      
      actulizaUsuarioEmpleadoPuesto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminaremp-usu-puesto", (req, res) => {      
      eliminaUsuarioEmpleadoPuesto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });  
    
    //Apis para tipo de documentacion
    app.get("/lista-tipo-documentacion", (req, res) => {        
      getdatatipodocumentacion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-tipo-documentacion", (req, res) => {        
      creatipodocumentacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-tipo-documentacion", (req, res) => {      
      actulizatipodocumentacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-tipo-documentacion", (req, res) => {      
      eliminatipodocumentacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    //Apis para detalle de documentacion por tipo
    app.get("/lista-det-tipo-documentacion", (req, res) => {
      getdataDettipodocumentacion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-det-tipo-documentacion", (req, res) => {        
      creaDettipodocumentacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-det-tipo-documentacion", (req, res) => {      
      actulizaDettipodocumentacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-det-tipo-documentacion", (req, res) => {      
      eliminaDettipodocumentacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    //Apis para tipo de documentacion
    app.get("/lista-documentacion-rol", (req, res) => {        
      getlista_documentacion_rol(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-documentacion-rol", (req, res) => {        
      insertar_documentacion_rol(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-documentacion-rol", (req, res) => {      
      actualizar_documentacion_rol(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-documentacion-rol", (req, res) => {      
      eliminar_documentacion_rol(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });  
    

    //Rutas para gestion de tabla menu
    app.get("/lista-menu", (req, res) => {
      getdatosmenu(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-menu", (req, res) => {        
      insertmenu(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-menu", (req, res) => {      
      actualizamenu(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-menu", (req, res) => {      
      eliminarmenu(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    //Api para ROL_X_PUESTO
    app.get("/lista-rolxpuesto", (req, res) => {
      getdatarolxpuesto(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-rolxpuesto", (req, res) => {        
      insertrolxpuesto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-rolxpuesto", (req, res) => {      
      actualizarrolxpuesto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-rolxpuesto", (req, res) => {      
      eliminarrolxpuesto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });    
    
    //Apis para categoria
    app.get("/lista-categoria", (req, res) => {
      getdatoscategoria(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-categoria", (req, res) => {        
      insertcategoria(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-categoria", (req, res) => {        
      actualizacategoria(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-categoria", (req, res) => {        
      eliminarcategoria(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para categoria Menu
    app.get("/lista-categoria-menu", (req, res) => {
      getdatoscategoriaMenu(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-categoria-menu", (req, res) => {        
      insertcategoria_menu(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-categoria-menu", (req, res) => {      
      actualizacategoria_menu(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-categoria-menu", (req, res) => {      
      eliminarcategoria_menu(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });  
    
        //Servicios para opciones
    app.get("/lista-opcion", (req, res) => {
      getdatosopcion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-opcion", (req, res) => {        
      insertopcion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-opcion", (req, res) => {      
      actualizaopcion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-opcion", (req, res) => {      
      eliminaropcion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    //Servicios para opciones
    app.get("/lista-opcion", (req, res) => {
      getdatosopcion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-opcion", (req, res) => {        
      insertopcion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-opcion", (req, res) => {      
      actualizaopcion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-opcion", (req, res) => {      
      eliminaropcion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    }); 

    //Apis para acciones
    app.get("/lista-accion", (req, res) => {
      getdatosaccion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-accion", (req, res) => {        
      insertaccion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-accion", (req, res) => {
      actualizaaccion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-accion", (req, res) => {
      eliminaraccion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para relacion entre opcion-accion
    
    app.get("/lista-opcion-accion", (req, res) => {
      getdatosOpcionAccion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-opcion-accion", (req, res) => {        
      insertaccionOpcionAccion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-opcion-accion", (req, res) => {
      actualizaaccionOpcionAccion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-opcion-accion", (req, res) => {
      eliminaraccionOpcionAccion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis servicio rel rol-menu-categoria-opcion-accion
    
    app.get("/lista-rol-menu-cat-opc-acc", (req, res) => {
      getdatos_rol_menu_cat_opc_accion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-rol-menu-cat-opc-acc", (req, res) => {        
      insertaccion_rol_menu_cat_opc_accion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-rol-menu-cat-opc-acc", (req, res) => {
      actualizaaccion_rol_menu_cat_opc_accion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-rol-menu-cat-opc-acc", (req, res) => {
      eliminaraccion_rol_menu_cat_opc_accion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para json en rol, puesto y usuario

    app.post("/actualizar-json-rol", (req, res) => {
      actualiza_json_rol(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-json-puesto", (req, res) => {      
      actualiza_json_puesto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-json-usuario", (req, res) => {
      actualiza_json_usuario(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-rol-menu-cat-opc-acc", (req, res) => {        
      insertaccion_rol_menu_cat_opc_accion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-rol-menu-cat-opc-acc", (req, res) => {
      actualizaaccion_rol_menu_cat_opc_accion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-rol-menu-cat-opc-acc", (req, res) => {
      eliminaraccion_rol_menu_cat_opc_accion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Api notificar error frontead teams
    app.post("/crear-noti-teams-front", (req, res) => {
      notificaTeamsFrontead(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Notificaciones
    app.get("/lista-notificaciones", (req, res) => {
      getlista_notificacion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-notificacion", (req, res) => {
      insertar_notificacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-notificacion", (req, res) => {
      actualizar_notificacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/realizar-iteracion-notificacion", (req, res) => {
      aumentar_iteracion_notificacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Notificaciones Correo
    app.get("/lista-notificaciones-correo", (req, res) => {
      getlista_notificacion_correo(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-notificacion-correo", (req, res) => {
      insertar_notificacion_correo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-notificacion-correo", (req, res) => {
      actualizar_notificacion_correo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/agregar-correo-cola-notificaciones", (req, res) => {
      insertar_notificacion_correo_transaccion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/cola-notificaciones", (req, res) => {
      cola_notificaciones(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
}