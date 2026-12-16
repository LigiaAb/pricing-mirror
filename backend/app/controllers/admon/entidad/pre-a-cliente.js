const { recuperaAcualizaCorrelativoEntidades } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");
const { insert_entidades_externas, insert_entidades_externas2 } = require("./entidad_externas");
const { insert_entidad_identificacion, get_datos_entidad_identificacion, insertar_entidad_identificacion, get_codigo_interno_entidad } = require("./entidad_identificacion");
const  axios = require("axios");
const { consultaTipoEntidad } = require("./servicios_tipo");

module.exports.verifica_identificaciones_procesadas_x_entidad = async (campos) =>{
    if(('entidad_id' in campos) && ('cod_pais' in campos)){
        // Buscar la entidad
        const entidad_id = campos.entidad_id;
        const cod_pais =  campos.cod_pais;
        const busqueda_entidad = await azureSqlClient("ENTIDAD")
        .where("ENTIDAD_ID", entidad_id)
        .first();

        if(busqueda_entidad){
            //Recupera el registro de entidad pais
            const busqueda_pais = await azureSqlClient("ENTIDAD_PAIS")
            .where("ENTIDAD_ID", entidad_id)
            .where("PAIS_ID", cod_pais)
            .first();

            if(busqueda_pais){
                
                //Recupera los documentos requeridos para el pais consultado
                const busqueda_ide = await azureSqlClient({I :"IDENTIFICACION"})
                .leftJoin({ TI: "TIPO" }, function () {
                    this.on( 'TI.TIPO_ID', '=', 'I.TIPO_ID');
                })
                .where("I.PAIS_ID", cod_pais)
                .where("TI.TIPO_ID", busqueda_entidad.TIPO_ID)
                .where("I.IDENTIFICACION_OBLIGATORIO", "S")
                .select(
                    "I.IDENTIFICACION_ID AS COD_IDENTIFICACION",
                    "I.IDENTIFICACION_DESCRIPCION AS NOM_IDENTIFICACION",
                    "TI.TIPO_ID AS COD_TIPO",
                    "TI.TIPO_DESCRIPCION AS NOM_TIPO",
                    "I.IDENTIFICACION_CONFIGURACION AS TIPO_PUBLICO",
                    "I.IDENTIFICACION_DOCUMENTACION",
                    "I.ESTADO_ID",
                    "I.IDENTIFICACION_VALOR",
                    "I.IDENTIFICACION_OBLIGATORIO"
                );
    
                if(busqueda_ide.length>0){
                    console_log("Cantidad documentos requeridos por la entidad Y Pais", busqueda_ide.length);
                    var cantidad_pendientes = 0;
                    var resultado_revision = false;
                    // Estado siguiente segun la revision de identificaciones
                    var estado_siguiente = 11;
                    var descris_estado_siguiente = '';                    
                    var estado_anterior = 11;
                    var descri_estado_anterior = "RETORNAR A INGRESADO";
                    //Recuperar lista de las identificaciones registradas
                    const busqueda_entidad_identificacion = await azureSqlClient({EI: "ENTIDAD_IDENTIFICACION"})
                    .leftJoin({ ES: "ESTADO" }, function () {
                        this.on('ES.ESTADO_ID', '=', 'EI.ESTADO_ID');
                    })
                    .where("EI.ENTIDAD_ID", entidad_id)
                    .where("EI.ESTADO_ID",1)
                    .select("EI.ENTIDADIDENTIFICACION_ID",                        
                        "EI.ENTIDAD_ID",       
                        "EI.IDENTIFICACION_ID AS COD_IDENTIFICACION",
                        "EI.ENTIDADIDENTIFICACIO_NUMERO",
                        "ES.ESTADO_ID AS COD_ESTADO",
                        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                        "EI.ENTIDADIDENTIFICACION_FECHA_INICIO",
                        "EI.ENTIDADIDENTIFICACION_FECHA_FIN",
                        "EI.ENTIDADIDENTIFICACION_RUTA"
                    );

                    if(busqueda_entidad_identificacion.length >0){
                        const lista_identificaciones = [];                        
                        for (let index = 0; index < busqueda_ide.length; index++) {
                            let element = busqueda_ide[index];                            
                            let  cod_identificacion = element.COD_IDENTIFICACION;
                            var ide_existe = false;
                            var ruta_doc = '';
                            var no_doc= '';
                            var cod_estado = '';
                            var nom_estado = '';
                            
                            for (let index2 = 0; index2 < busqueda_entidad_identificacion.length; index2++) {
                                const fila = busqueda_entidad_identificacion[index2];                                             
                                if(fila.COD_IDENTIFICACION == cod_identificacion){                                    
                                    ide_existe = true;
                                    ruta_doc = fila.ENTIDADIDENTIFICACION_RUTA;
                                    no_doc = fila.ENTIDADIDENTIFICACIO_NUMERO;
                                    nom_estado = fila.ESTADO_DESC;
                                    cod_estado = fila.COD_ESTADO;
                                }
                            }
                            if(element.IDENTIFICACION_OBLIGATORIO =='S' && ide_existe==false){

                                cantidad_pendientes +=1;
                            } 
                            const _valida_identificacion = {
                                COD_IDENTIFICACION          : element.COD_IDENTIFICACION,
                                NOM_IDENTIFICACION          : element.NOM_IDENTIFICACION,
                                IDENTIFICACION_OBLIGATORIO  : element.IDENTIFICACION_OBLIGATORIO,
                                IDENTIFICACION_VALOR        : element.IDENTIFICACION_VALOR,
                                IDENTIFICACION_DOCUMENTACION : element.IDENTIFICACION_DOCUMENTACION,
                                IDENTIFICACION_PROCESADA    : ide_existe,
                                ENTIDADIDENTIFICACIO_NUMERO : no_doc,
                                ENTIDADIDENTIFICACION_RUTA  : ruta_doc,
                                ESTADO_DESCRIPCION          : nom_estado,
                                ESTADO_ID                   : cod_estado
                                
                            };
                            lista_identificaciones.push(_valida_identificacion);
                        }
                        
                        resultado_revision = cantidad_pendientes>0 ? false : true;


                        switch (busqueda_pais.ESTADO_ID) {
                            case 11:
                                if(cantidad_pendientes>0){
                                    estado_siguiente = 12 ;
                                    descris_estado_siguiente = 'SOLICITAR AUTORIZACION';
                                }else{
                                    estado_siguiente = 14 ;
                                    descris_estado_siguiente = 'SOLICITAR VALIDACION';
                                }
                                break;
                            case 12:
                                if(cantidad_pendientes>0){
                                    estado_siguiente = 14;
                                    descris_estado_siguiente = 'SOLICITAR VALIDACION';
                                }                                
                                break;
                            case 14:
                                if(cantidad_pendientes>0){
                                    estado_siguiente = 16 ;
                                    descris_estado_siguiente = 'PROCESAR PRE CLIENTE A CLIENTE';
                                }                                
                                break;
                            default:
                                break;
                        }
                        return {                 
                            "mensaje" : "Identificaciones pendientes por registrar",           
                            "cod_estado_siguiente" : estado_siguiente,
                            "descris_estado_siguiente" : descris_estado_siguiente,
                            "estado_anterior" : estado_anterior,
                            "descri_estado_anterior" : descri_estado_anterior,
                            "success" : resultado_revision,
                            "cantidad_pendientes" : cantidad_pendientes,
                            "cod_mensaje" : 1055, 
                            "identificaciones" : lista_identificaciones                            
                        };

                    }else{
                        const lista_pendientes = [];
                        for (let index = 0; index < busqueda_ide.length; index++) {
                            const element = busqueda_ide[index];
                            if(element.IDENTIFICACION_OBLIGATORIO =='S'){

                                cantidad_pendientes +=1;
                            }
                            var fila = {
                                COD_IDENTIFICACION          : element.COD_IDENTIFICACION,
                                NOM_IDENTIFICACION          : element.NOM_IDENTIFICACION,
                                IDENTIFICACION_OBLIGATORIO  : element.IDENTIFICACION_OBLIGATORIO,
                                IDENTIFICACION_VALOR        : element.IDENTIFICACION_VALOR,
                                IDENTIFICACION_DOCUMENTACION : element.IDENTIFICACION_DOCUMENTACION,
                                IDENTIFICACION_PROCESADA    : false,
                                ENTIDADIDENTIFICACIO_NUMERO : '',
                                ENTIDADIDENTIFICACION_RUTA  : '',
                                ESTADO_DESCRIPCION          : '',
                                ESTADO_ID                   : ''
                            };
                            lista_pendientes.push(fila);
                        }
                        resultado_revision = cantidad_pendientes>0 ? false : true;

                        switch (busqueda_pais.ESTADO_ID) {
                            case 11:
                                if(cantidad_pendientes>0){
                                    estado_siguiente = 12 ;
                                    descris_estado_siguiente = 'SOLICITAR AUTORIZACION';
                                }else{
                                    estado_siguiente = 14 ;
                                    descris_estado_siguiente = 'SOLICITAR VALIDACION';
                                }
                                break;
                            case 12:
                                if(cantidad_pendientes>0){
                                    estado_siguiente = 14;
                                    descris_estado_siguiente = 'SOLICITAR VALIDACION';
                                }                                
                                break;
                            case 14:
                                if(cantidad_pendientes>0){
                                    estado_siguiente = 16 ;
                                    descris_estado_siguiente = 'PROCESAR PRE CLIENTE A CLIENTE';
                                }                                
                                break;
                            default:
                                break;
                        }
                        return {

                            "success" : resultado_revision,
                            "cantidad_pendientes" : cantidad_pendientes, 
                            "cod_mensaje" : 1055, 
                            "identificaciones" : lista_pendientes,
                            "mensaje" : "Identificaciones pendientes por registrar"};
                    }
                    
                }else{
                    return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "Sin identificaciones registradas para el pais"};
                }
            }else{
                return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "La entidad no tiene registro para el pais consultado"};
            }

        }else{
            return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No fue localizada la entidad, verifique"};
        }

    }else{
        return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "Faltan parametros, verifique"};
    }
}

module.exports.cambios_estado_pre_a_cliente = async (campos) => { 

    //Verifica si llegan los parametros
    if(('entidad_id' in campos) && ('cod_pais' in campos) && ('cod_estado_siguiente' in campos)){
        const entidad_id    = campos.entidad_id;
        const cod_pais      = campos.cod_pais;
        const observacion ='';
        if(campos.cod_siguiente_estado == 12){
            if(!('observacion' in campos)){
                return {"success" : false, "cod_mensaje" : 1051, "mensaje" : "Para cambiar de estado es necesario enviar una observacion"};
            }
            observacion   = campos.observacion;
        }


        // Buscar la entidad
        const busqueda_entidad = await azureSqlClient("ENTIDAD")
        .where("ENTIDAD_ID", entidad_id)
        .where("TIPO_ID ",5)
        .first();

        if(busqueda_entidad){
            //Busqueda de pais que se esta gestionando el cambio de estado
            const consulta_pais = await azureSqlClient({EP:"ENTIDAD_PAIS"})            
                .where("EP.ENTIDAD_ID", entidad_id)
                .where("EP.PAIS_ID", cod_pais)            
                .first();
            if(consulta_pais){

                //Verifica que todos los documentos ya se encuentres completos
                var data_verificacion_identificaciones = await this.verifica_identificaciones_procesadas_x_entidad(campos);
                //console_log(data_verificacion_identificaciones);
                const revision_documentos = data_verificacion_identificaciones.cantidad_pendientes;
                console_log("Documentos pendientes",revision_documentos);
                //if(revision_documentos>0 && campos.cod_estado_siguiente){                    
                //    return data_verificacion_identificaciones;
                //}
                
                switch (campos.cod_estado_siguiente) {
                    case 11:                                
                        await azureSqlClient("ENTIDAD_PAIS")
                        .where("PAIS_ID", campos.cod_pais)
                        .where("ENTIDAD_ID", campos.entidad_id)                                        
                        .update({
                            ESTADO_ID       : campos.cod_estado_siguiente,
                        });

                        await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado_siguiente,'U', consulta_pais,'ENTIDAD_PAIS');  

                        console_log("ingresa a procesar a rechazado");

                        return {
                            success : true,
                            cod_mensaje : 1051,
                            mensaje : "Actualizado correctamente",
                            estado_actual : campos.cod_estado_siguiente,
                            documentos_pendientes: revision_documentos
                        }                                                        
                        break;
                    case 12:
                        
                        if(campos.cod_estado_siguiente==12){
                            // Insertar comentario en alguna tabla                            
                        } 

                        await azureSqlClient("ENTIDAD_PAIS")
                        .where("PAIS_ID", campos.cod_pais)
                        .where("ENTIDAD_ID", campos.entidad_id)                                        
                        .update({
                            ESTADO_ID       : campos.cod_estado_siguiente,
                        });

                        await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado_siguiente,'U', consulta_pais,'ENTIDAD_PAIS');  

                        console_log("ingresa a procesar a cambio pendiente de autorizacion");

                        return {
                            success : true,
                            cod_mensaje : 1051,
                            mensaje : "Actualizado correctamente",
                            estado_actual : campos.cod_estado_siguiente,
                            documentos_pendientes: revision_documentos
                        }                    

                        break;
                    case 14:
                        await azureSqlClient("ENTIDAD_PAIS")
                        .where("PAIS_ID", campos.cod_pais)
                        .where("ENTIDAD_ID", campos.entidad_id)                                        
                        .update({
                            ESTADO_ID       : campos.cod_estado_siguiente,
                        });

                        await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado_siguiente,'U', consulta_pais,'ENTIDAD_PAIS');  

                        console_log("ingresa a procesar a cambio pendiente de autorizacion");

                        return {
                            success : true,
                            cod_mensaje : 1051,
                            mensaje : "Actualizado correctamente",
                            estado_actual : campos.cod_estado_siguiente,
                            documentos_pendientes: revision_documentos
                        } 
                        break;
                    case 16:
                        // se agrega validacion de datos requeridos para procesar de pre a cliente
                        console_log("Inicia la revision de que exitan los requisitos minimos para procesar");
                        //revisar que ya exista identificacion entidad_id
                        const fila_identificacion =  
                        await azureSqlClient({ENI: "ENTIDAD_IDENTIFICACION"})
                        .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                            this.on('IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
                        })
                        // .whereIn("ENI.IDENTIFICACION_ID", [9,18,10,39,37,28,32])
                        .where("ENI.ENTIDAD_ID", entidad_id)
                        .where("IDE.PAIS_ID", campos.cod_pais)
                        .where("IDE.IDENTIFICACION_OBLIGATORIO", "S")
                        .first();

                        if(!fila_identificacion){
                            return {"success" : false, "cod_mensaje" : 1051, "mensaje" : "Debes de crear al menos una identificacion tributaria para el cliente"};
                        }
                        
                        //revisar que ya exista direccion fiscal
                        const buscqueda_entidad_dire = await azureSqlClient("ENTIDAD_DIRECCION")
                                                    .where("ENTIDAD_ID", entidad_id)
                                                    .where("TIPO_ID",11)
                                                    .first();
                        if(!buscqueda_entidad_dire){
                            return {"success" : false, "cod_mensaje" : 1051, "mensaje" : "Debes de crear al menos una direccion fiscal para el cliente"};
                        }

                        //revisar que ya exista contacto
                        const fila_contacto_cli = await azureSqlClient("ENTIDAD_CONTACTO")            
                                                .where("ENTIDAD_ID", entidad_id)
                                                .first();
                        if(!fila_contacto_cli){
                            return {"success" : false, "cod_mensaje" : 1051, "mensaje" : "Debes de crear al menos un contacto para el cliente"};
                        }

                        console_log("Finaliza la revision de que exitan los requisitos minimos para procesar");

                        // de pasar las validaciones procesa lo que corresponde de pasar de pre a clinte
                        console_log("Procesa el cambio de validado a finalizado, aca ocurre de pre a cliente");
                        return this.procesar_pre_a_cliente(campos)

                        break;
                
                    default:
                        console_log("Ya no es posible actualizar el estado, verifique el pais");
                        return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "La entidad para el pais ya finalizo su ciclo, verifique."};
                        break;
                }

            }else{
                return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No fue localizada la entidad en el pais de referencia"};
            }

        }else{
            return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No fue localizada la entidad, o ya no procesada verifique"};
        }
    }else{
        return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "Faltan parametros para procesar la accion"};
    }
}

module.exports.secuencia_proceso_pre_cliente_a_cliente = async (campos) =>{
    if(('entidad_id' in campos) && ('cod_pais' in campos)){

        // Recuperar lista de procesos disponibles
        const detalle_proceso = await azureSqlClient({PD: "PROCESO_DETALLE"})
            .leftJoin({ P: "PROCESO" }, function () {
                this.on( 'P.PROCESO_ID', '=', 'PD.PROCESO_ID');
            })
            .where("PD.PROCESO_ID", 1)
            .select(
                "PD.PROCESO_ID",
                "P.PROCESO_DESCRIPCION",
                "PD.PROCESO_DETALLE_ESTADO_ACTUAL",
                "PD.PROCESO_DETALLE_ESTADO_SIGUIENTE",
                "PD.PROCESO_DETALLE_ESTADO_OR",
                "PD.ESTADO_ID"
            );
        if(detalle_proceso.length>0){
            return {"success" : false, "cod_mensaje" : 1051, "lista_estados_proceso" : detalle_proceso};
        }else{
            return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No existe una lista de procesos disponible"};    
        }
    }
}

module.exports.procesar_pre_a_cliente = async (campos) => {

    // Verifica si envian los parametros requeridos
    if(('entidad_id' in campos) && ('cod_pais' in campos) && ("cod_estado_siguiente") in campos){
        const entidad_id    = campos.entidad_id;
        const cod_pais      = campos.cod_pais;

        // Buscar la entidad
        const busqueda_entidad = await azureSqlClient("ENTIDAD")
        .where("ENTIDAD_ID", entidad_id)
        .first();

        //return { fila_entidad : busqueda_entidad};

        if(busqueda_entidad){            
            // Buscar el pais que se esta haciendo referencia para identificar si ya se completaron
            // los documentos requeridos
            const consulta_pais = await azureSqlClient({EP:"ENTIDAD_PAIS"})            
            .where("EP.ENTIDAD_ID", entidad_id)
            .where("EP.PAIS_ID", cod_pais)            
            .first();
            if(consulta_pais){

                try {                
                    const detalle_proceso = await azureSqlClient({PD: "PROCESO_DETALLE"})
                        .leftJoin({ P: "PROCESO" }, function () {
                            this.on( 'P.PROCESO_ID', '=', 'PD.PROCESO_ID');
                        })
                        .where("PD.PROCESO_ID", 1)
                        .select(
                            "PD.PROCESO_ID",
                            "P.PROCESO_DESCRIPCION",
                            "PD.PROCESO_DETALLE_ESTADO_ACTUAL",
                            "PD.PROCESO_DETALLE_ESTADO_SIGUIENTE",
                            "PD.PROCESO_DETALLE_ESTADO_OR",
                            "PD.ESTADO_ID"
                        );
                    if(detalle_proceso.length>0){
                        var procesa_cambio = false;
                        var proces_actual = 0;
                        var cod_cliente = '';
                        console_log("Si inicia el proceso de pre cliente a cliente");
                        for (let index = 0; index < detalle_proceso.length; index++) {
                            const fila_estado_proceso = detalle_proceso[index];
                            if(fila_estado_proceso.PROCESO_DETALLE_ESTADO_ACTUAL === campos.cod_estado_siguiente){
                                if(fila_estado_proceso.PROCESO_DETALLE_ESTADO_SIGUIENTE ==null){
                                    
                                    // Actualizar pais
                                    await azureSqlClient("ENTIDAD_PAIS")
                                            .where("PAIS_ID", campos.cod_pais)
                                            .where("ENTIDAD_ID", campos.entidad_id)                                        
                                            .update({
                                                ESTADO_ID       : 16,
                                            });
                                
                                    // LOCALIZAR LA ENTIDAD
                                    const entidad_info = await azureSqlClient("ENTIDAD")
                                    .where("ENTIDAD_ID", campos.entidad_id)
                                    .where("TIPO_ID", 5)
                                    .first();
                                    if(entidad_info){
    
                                        //Recupera la informo de la clasificacion
                                        const consultaEntidad =  await consultaTipoEntidad({"cod_tipo" : 3});

                                        // Reclama la entidad de forma atómica: el UPDATE solo pasa si sigue como pre-cliente (TIPO_ID 5).
                                        // Si dos solicitudes llegan a la vez (doble clic), solo una afecta la fila; la otra se detiene
                                        // aquí, antes de consumir correlativo o crear un código de cliente.
                                        const filas_reclamadas = await azureSqlClient("ENTIDAD")
                                        .where("ENTIDAD_ID", campos.entidad_id)
                                        .where("TIPO_ID", 5)
                                        .update({
                                            TIPO_ID : consultaEntidad.TIPO_ID,
                                            ENTIDAD_CLASIFICACION : consultaEntidad.TIPO_DESCRIPCION
                                        });
                                        if(Number(filas_reclamadas) !== 1){
                                            return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "La entidad ya fue procesada por otra solicitud, verifica"};
                                        }


                                        // Inserta en bitacora como estaba
                                        await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,16,'U', entidad_info,'ENTIDAD');

                                        //Recupera tipo de entida a procesar
                                        const clasificacion = consultaEntidad.TIPO_DESCRIPCION;

                                        // Recuperar los registros que tiene como pre-cliente en identificacion y insertarlos como cliente en entidad_identificacion 
                                        const lista_identificaciones_preCliente = await get_datos_entidad_identificacion({entidad_id : campos.entidad_id, cod_tipo : 5});

                                        if(lista_identificaciones_preCliente.data.length>0){
                                            try {
                                                
                                                console_log("Si localiza identificaciones para entidad como tipo pre cliente");
                                                for (let index_2 = 0; index_2 < lista_identificaciones_preCliente.data.length; index_2++) {
                                                    console_log("Ingresa al for");
                                                    console_log(lista_identificaciones_preCliente.data[index_2]);
                                                    const fila_iden_pre_cli = lista_identificaciones_preCliente.data[index_2];                                                
                                                    //Recuperar el id de la identificacion como cliente
                                                    const fila_identificacion = await azureSqlClient({ID: "IDENTIFICACION"})
                                                                                .where("ID.IDENTIFICACION_DESCRIPCION", fila_iden_pre_cli.NOM_IDENTIFICACION)
                                                                                .where("ID.TIPO_ID", 3)
                                                                                .first();
                                                    console_log(fila_identificacion);
                                                    if(fila_identificacion){
                                                        console_log("Si ingresa a crear la nueva identificacion");
                                                         // enviar a insertar en entidad_identificacion
                                                         try {
                                                            
                                                            console_log( fila_identificacion.IDENTIFICACION_ID);
                                                        const resutlado =     await insertar_entidad_identificacion({
                                                                 cod_identificacion          : fila_identificacion.IDENTIFICACION_ID,
                                                                 entidad_id                  : parseInt(fila_iden_pre_cli.ENTIDAD_ID),
                                                                 cod_estado                  : parseInt(fila_iden_pre_cli.COD_ESTADO), 
                                                                 entidadidentificacio_numero : fila_iden_pre_cli.ENTIDADIDENTIFICACIO_NUMERO,
                                                                 entidadidentificacion_ruta  : fila_iden_pre_cli.ENTIDADIDENTIFICACION_RUTA,
                                                                 entidadidentificacion_fecha_inicio : fila_iden_pre_cli.ENTIDADIDENTIFICACION_FECHA_INICIO,
                                                                 entidadidentificacion_fecha_fin : fila_iden_pre_cli.ENTIDADIDENTIFICACION_FECHA_FIN
                                                                 
                                                             });
                                                             console_log(resutlado);
                                                         } catch (error) {
                                                            console_log(error);
                                                         }
                                                    }else{
                                                        console_log("No existe para el tipo de identificacion");
                                                    }
    
                                                   
                                                }
                                            } catch (error) {
                                                console_log(error.toString());
                                            }
                                        }else{
                                            console_log("No se identificacion identificaciones para la entidad como tipo pre cliente");
                                        }
    
    
                                        // Reutiliza el código de cliente si la entidad ya tiene uno: pasa cuando se reprocesa una
                                        // entidad que se regresó a pre-cliente (por ejemplo, para reintentar la réplica a Oracle).
                                        const codigo_existente = await get_codigo_interno_entidad({entidad_id : campos.entidad_id, cod_tipo : consultaEntidad.TIPO_ID});
                                        if(codigo_existente){
                                            console_log("La entidad ya tiene codigo de cliente, se reutiliza", codigo_existente);
                                            cod_cliente = codigo_existente;
                                        }else{
                                            // Recupera el correlativo que corresponde al tipo de entidad y clasificacion (CLIENTE - PRE CLIENTE - PROVEEDOR - ETC).
                                            const  data_correlativo = await recuperaAcualizaCorrelativoEntidades({'tabla' : 'ENTIDAD' , "correlativo_codigo" : clasificacion, 'tipo_id' : consultaEntidad.TIPO_ID });
                                            const codigo_nuevo = data_correlativo ? `${data_correlativo.serie}${data_correlativo.correlativo_actual}` : null;

                                            // Inserta en identificacion -- el codigo que se asigna como pre-cliente a cliente
                                            const insert_enti_ident = codigo_nuevo
                                                ? await insert_entidad_identificacion({"cod_entidad" : campos.entidad_id,"cod_regis" : codigo_nuevo, "cod_tipo" : consultaEntidad.TIPO_ID})
                                                : false;

                                            if(!insert_enti_ident){
                                                // Sin código de cliente la entidad no queda usable: se regresa a pre-cliente para poder reintentar.
                                                await azureSqlClient("ENTIDAD")
                                                .where("ENTIDAD_ID", campos.entidad_id)
                                                .where("TIPO_ID", consultaEntidad.TIPO_ID)
                                                .update({
                                                    TIPO_ID : entidad_info.TIPO_ID,
                                                    ENTIDAD_CLASIFICACION : entidad_info.ENTIDAD_CLASIFICACION
                                                });
                                                return {"success" : false, "cod_mensaje" : 1042, "mensaje" : "No se pudo crear el codigo del cliente, intenta de nuevo"};
                                            }

                                            //  codigo de cliente qsue fue creado
                                            cod_cliente = codigo_nuevo;
                                        }

                                        procesa_cambio = true;
                                        proces_actual = 16;
                                        console_log("Finaliza el proceso de pre cliente a cliente");
                                        break;
                                    }else{
                                        return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No existe la entidad enviada o ya fue procesada, verifica"};
                                        break;
                                    }
                                }else{
                                    procesa_cambio=false;
                                    proces_actual = fila_estado_proceso.PROCESO_DETALLE_ESTADO_ACTUAL;
                                    break;
                                }
                            }else{
                                proces_actual = fila_estado_proceso.PROCESO_DETALLE_ESTADO_ACTUAL;
                            }
                        }
                        if(process.env.RE_PLICA_KB=='true'){
                            console_log("Si Se debe de replicar en oracle, porque estamos en produccion");
                            if(procesa_cambio){
                                try {
                                    // insert_entidades_externas({cod_cliente})
                                    insert_entidades_externas2({
                                        entidad_id: campos.entidad_id
                                    })
                                } catch (e){
                                    console_log("ERROR AL PROPAGAR CREACION DEL CLIENTE: ", e.toString())
                                }
                                console_log("PROCESO EXITOSO DE PRE CLIENTE A CLIENTE", cod_cliente);
                                return  {"success" : true, "cod_mensaje" : 1051, "mensaje" : "Fue actualizado el Pre-Cliente a Cliente", proceso_detalle_estado_actual: 16, cod_cliente_asignado: cod_cliente, cod_tipo: 3, tipo_desc: "CLIENTE"};
                            }else{
                                return  {"success" : false, "cod_mensaje" : 1052, "mensaje" : "Aun existe un proceos antes para procesar de pre cliente a cliente, verifique", proceso_detalle_estado_actual : proces_actual};    
                            }
                        }else{
                            console_log("No se replica en oracle porque es pruebas");
                            return  {"success" : true, "cod_mensaje" : 1051, "mensaje" : "Fue actualizado el Pre-Cliente a Cliente", proceso_detalle_estado_actual: 16, cod_cliente_asignado: cod_cliente, cod_tipo: 3, tipo_desc: "CLIENTE"};
                        }
                    }else{
                        return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No existe una lista de procesos disponible para el enviado"};    
                    }
                } catch (error) {
                    return {success :false, mensaje : "A ocurrido un error" , error : error.toString()};
                }


            }else{
                return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No fue localizado el pais que intenta procesar de precliente a cliente"};
            }
            
        }else{
            return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No fue localizada la entidad, verifique la enviada"};
        }   

    }else{
        return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "Faltan parametros para procesar la accion"};
    }

}

module.exports.procesar_pre_a_cliente_transaccion = async (campos) => {

    // Verifica si envian los parametros requeridos
    if(('entidad_id' in campos)){
        const entidad_id    = campos.entidad_id;
        const cod_pais      = campos.cod_pais;

        try {
            const resultado = await azureSqlClient.transaction(async (trx) => {

                const busqueda_entidad = await trx("ENTIDAD")
                .where("ENTIDAD_ID", entidad_id)
                .first();
    
                if(busqueda_entidad){            
                    const consulta_pais = await trx({EP:"ENTIDAD_PAIS"})            
                    .where("EP.ENTIDAD_ID", entidad_id)
                    .where("EP.PAIS_ID", cod_pais)            
                    .first();

                    if(consulta_pais){
                        try {                
                            const detalle_proceso = await trx({PD: "PROCESO_DETALLE"})
                                .leftJoin({ P: "PROCESO" }, function () {
                                    this.on( 'P.PROCESO_ID', '=', 'PD.PROCESO_ID');
                                })
                                .where("PD.PROCESO_ID", 1)
                                .select(
                                    "PD.PROCESO_ID",
                                    "P.PROCESO_DESCRIPCION",
                                    "PD.PROCESO_DETALLE_ESTADO_ACTUAL",
                                    "PD.PROCESO_DETALLE_ESTADO_SIGUIENTE",
                                    "PD.PROCESO_DETALLE_ESTADO_OR",
                                    "PD.ESTADO_ID"
                                );

                            if(detalle_proceso.length > 0){
                                var procesa_cambio = false;
                                var proces_actual = 0;
                                var cod_cliente = '';
                                console_log("Si inicia el proceso de pre cliente a cliente");

                                for (let index = 0; index < detalle_proceso.length; index++) {
                                    const fila_estado_proceso = detalle_proceso[index];
                                    if(fila_estado_proceso.PROCESO_DETALLE_ESTADO_ACTUAL === campos.cod_estado_siguiente){
                                        if(fila_estado_proceso.PROCESO_DETALLE_ESTADO_SIGUIENTE ==null){
                                            
                                            // Actualizar pais

                                            await trx("ENTIDAD_PAIS")
                                                .where("PAIS_ID", campos.cod_pais)
                                                .where("ENTIDAD_ID", campos.entidad_id)                                        
                                                .update({
                                                    ESTADO_ID: 16,
                                                });
                                        
                                            // LOCALIZAR LA ENTIDAD
                                            const entidad_info = await trx("ENTIDAD")
                                                .where("ENTIDAD_ID", campos.entidad_id)
                                                .where("TIPO_ID", 5)
                                                .first();
                                                
                                            if(entidad_info){
            
                                                //Recupera la informo de la clasificacion
                                                const consultaEntidad =  await consultaTipoEntidad({"cod_tipo" : 3});
            
                                                // Actualiza tipo entidad
                                                const resultado_entidad = await trx("ENTIDAD")
                                                .where("ENTIDAD_ID", campos.entidad_id)                        
                                                .update({
                                                    TIPO_ID : consultaEntidad.TIPO_ID,
                                                    ENTIDAD_CLASIFICACION : consultaEntidad.TIPO_DESCRIPCION
                                                })
                                                .then(async (respuesta) => {
                                                    console.log('Cliente Actualizado ID:' , respuesta);
                                                    return {'success' : true,
                                                            "cod_mensaje" : 1041,
                                                            'mensaje' : 'entidad actualizada correctamente' ,
                                                            'res' : respuesta};
                                                })
                                                
                                                console_log("Resultado entidad de pre a cliente");
                                                console_log(resultado_entidad);

            
                                                // Inserta en bitacora como estaba 
                                                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,16,'U', entidad_info,'ENTIDAD');  
            
                                                //Recupera tipo de entida a procesar
                                                const clasificacion = consultaEntidad.TIPO_DESCRIPCION;
            
            
                                                // Recupera el correlativo que corresponde al tipo de entidad y clasificacion (CLIENTE - PRE CLIENTE - PROVEEDOR - ETC).
                                                const  data_correlativo = await recuperaAcualizaCorrelativoEntidades({'tabla' : 'ENTIDAD' , "correlativo_codigo" : clasificacion, 'tipo_id' : consultaEntidad.TIPO_ID });

                                                // Recuperar los registros que tiene como pre-cliente en identificacion y insertarlos como cliente en entidad_identificacion 
                                                const lista_identificaciones_preCliente = await get_datos_entidad_identificacion({entidad_id : campos.entidad_id, cod_tipo : 5});

                                                if(lista_identificaciones_preCliente.data.length>0){
                                                    try {
                                                        
                                                        console_log("Si localiza identificaciones para entidad como tipo pre cliente");
                                                        for (let index_2 = 0; index_2 < lista_identificaciones_preCliente.data.length; index_2++) {
                                                            console_log("Ingresa al for");
                                                            console_log(lista_identificaciones_preCliente.data[index_2]);
                                                            const fila_iden_pre_cli = lista_identificaciones_preCliente.data[index_2];                                                
                                                            //Recuperar el id de la identificacion como cliente
                                                            const fila_identificacion = await trx({ID: "IDENTIFICACION"})
                                                                                        .where("ID.IDENTIFICACION_DESCRIPCION", fila_iden_pre_cli.NOM_IDENTIFICACION)
                                                                                        .where("ID.TIPO_ID", 3)
                                                                                        .first();
                                                                                
                                                            if(fila_identificacion){
                                                                // enviar a insertar en entidad_identificacion
                                                                try {
                                                                    
                                                                    const resutlado =     await insertar_entidad_identificacion({
                                                                            cod_identificacion          : fila_identificacion.IDENTIFICACION_ID,
                                                                            entidad_id                  : parseInt(fila_iden_pre_cli.ENTIDAD_ID),
                                                                            cod_estado                  : parseInt(fila_iden_pre_cli.COD_ESTADO), 
                                                                            entidadidentificacio_numero : fila_iden_pre_cli.ENTIDADIDENTIFICACIO_NUMERO,
                                                                            entidadidentificacion_ruta  : fila_iden_pre_cli.ENTIDADIDENTIFICACION_RUTA,
                                                                            entidadidentificacion_fecha_inicio : fila_iden_pre_cli.ENTIDADIDENTIFICACION_FECHA_INICIO,
                                                                            entidadidentificacion_fecha_fin : fila_iden_pre_cli.ENTIDADIDENTIFICACION_FECHA_FIN
                                                                            
                                                                        });
                                                                        console_log(resutlado);
                                                                    } catch (error) {
                                                                        console_log(error);
                                                                    }
                                                            }else{
                                                                console_log("No existe para el tipo de identificacion");
                                                            }
            
                                                        
                                                        }
                                                    } catch (error) {
                                                        console_log(error.toString());
                                                    }
                                                }else{
                                                    console_log("No se identificacion identificaciones para la entidad como tipo pre cliente");
                                                }
            
            
                                                // Inserta en identificacion -- el codigo que se asigna como pre-cliente a cliente
                                                let insert_enti_ident = await insert_entidad_identificacion({"cod_entidad" : campos.entidad_id,"cod_regis" : `${data_correlativo.serie}${data_correlativo.correlativo_actual}`, "cod_tipo" : consultaEntidad.TIPO_ID});                                                                            
                                                if(!insert_enti_ident){
                                                    throw new Error(`No se pudo insertar la identificacion`);
                                                }


                                                //  codigo de cliente qsue fue creado
                                                cod_cliente =`${data_correlativo.serie}${data_correlativo.correlativo_actual}`;

                                                procesa_cambio = true;
                                                proces_actual = 16;
                                                console_log("Finaliza el proceso de pre cliente a cliente");
                                                break;
                                            }else{
                                                // return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No existe la entidad enviada o ya fue procesada, verifica"};  
                                                throw new Error(`No existe la entidad enviada o ya fue procesada, verifica`);  
                                                break;
                                            }                                                            
                                        }else{
                                            procesa_cambio=false;
                                            proces_actual = fila_estado_proceso.PROCESO_DETALLE_ESTADO_ACTUAL;
                                            break;
                                        }
                                    }else{
                                        proces_actual = fila_estado_proceso.PROCESO_DETALLE_ESTADO_ACTUAL;
                                    }
                                }
                                if(procesa_cambio){
                                    try {
                                        // insert_entidades_externas({cod_cliente})
                                        // insert_entidades_externas2({
                                        //     entidad_id: campos.entidad_id
                                        // })
                                    } catch (e){
                                        console_log("ERROR AL PROPAGAR CREACION DEL CLIENTE: ", e.toString())
                                    }
                                    console_log("PROCESO EXITOSO DE PRE CLIENTE A CLIENTE", cod_cliente);
                                    return  {"success" : true, "cod_mensaje" : 1051, "mensaje" : "Fue actualizado el cliente a Pre-Cliente", proceso_detalle_estado_actual: 16, cod_cliente_asignado: cod_cliente};
                                }else{
                                    // return  {"success" : false, "cod_mensaje" : 1052, "mensaje" : "Aun existe un proceos antes para procesar de pre cliente a cliente, verifique", proceso_detalle_estado_actual : proces_actual};  
                                    throw new Error(`Aun existe un proceso antes para procesar de pre cliente a cliente, verifique`);    
                                }
                            }else{
                                // return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No existe una lista de procesos disponible para el enviado"};   
                                throw new Error(`No existe una lista de procesos disponible para el enviado`);  
                            }
                        } catch (error) {
                            // return {success :false, mensaje : "A ocurrido un error" , error : error.toString()};
                             throw new Error(`A ocurrido un error: ${error.toString()}`);  
                        }


                    }else{
                        // return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No fue localizado el pais que intenta procesar de precliente a cliente"};
                        throw new Error(`No fue localizado el pais que intenta procesar de precliente a cliente`);  
                    }
                    
                }else{
                    // return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "No fue localizada la entidad, verifique la enviada"};
                    throw new Error(`No fue localizada la entidad, verifique la enviada`);  
                }   
            })
        } catch(e){
            console_log(e.toString());
            return {"success" : false, "cod_mensaje" : 1042, "error" : e.toString()};
        }

    

    }else{
        return {"success" : false, "cod_mensaje" : 1052, "mensaje" : "Faltan parametros para procesar la accion"};
    }

}