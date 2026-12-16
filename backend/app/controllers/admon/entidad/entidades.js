const { crea_warning_kb } = require("../../CxC/estados_cuenta.js/estados_cuenta_externos");
const { getdatos_identificacion } = require("../catalogos/identificacion");
const { insertar_notificacion } = require("../notificaciones/notificacion");
const { insertar_notificacion_correo } = require("../notificaciones/notificacion_correo");
const { recuperaAcualizaCorrelativoTabla, recuperaAcualizaCorrelativoEntidades } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");
const { insert_entidades_externas2, replicar_cliente_manifiesto, replicar_estado_cliente_oracle } = require("./entidad_externas");
const { insert_entidad_identificacion, insertar_entidad_identificacion } = require("./entidad_identificacion");
const { consultaTipoEntidad } = require("./servicios_tipo");
const { eliminar_cliente_bymovers } = require("../../bymovers/replicar-entidad-a-bymovers");
const jwt = require('jsonwebtoken');

// Agrega a la consulta de ENTIDAD (alias E) sus números de identificación, una fila por entidad:
// - ENI.CODIGO_ENTIDAD: código interno del tipo (CL… para clientes). Filtra las entidades que no lo tienen,
//   igual que el JOIN anterior.
// - ENC.NUMERO: COD_CROPA (identificación 12) y ENN.NUMERO: el NIT indicado, cuando se piden.
// Si una entidad tiene la misma identificación más de una vez, los números se unen en un solo texto en lugar
// de repetir la fila, como pasaba con el JOIN directo a ENTIDAD_IDENTIFICACION.
function aplicarCodigosEntidad(consulta, tipo_id, { cod_cropa = true, identificacion_nit } = {}) {
    const numeros = (filtro) => `(SELECT STRING_AGG(X.ENTIDADIDENTIFICACIO_NUMERO, ', ') WITHIN GROUP (ORDER BY X.ENTIDADIDENTIFICACION_ID) AS NUMERO
        FROM ENTIDAD_IDENTIFICACION X WHERE X.ENTIDAD_ID = E.ENTIDAD_ID AND ${filtro})`;

    consulta.joinRaw(`CROSS APPLY (SELECT STRING_AGG(X.ENTIDADIDENTIFICACIO_NUMERO, ', ') WITHIN GROUP (ORDER BY X.ENTIDADIDENTIFICACION_ID) AS CODIGO_ENTIDAD
        FROM ENTIDAD_IDENTIFICACION X
        JOIN IDENTIFICACION XI ON XI.IDENTIFICACION_ID = X.IDENTIFICACION_ID
        WHERE X.ENTIDAD_ID = E.ENTIDAD_ID AND XI.TIPO_ID = ? AND XI.IDENTIFICACION_TIPO <> ?) AS ENI`, [tipo_id, tipo_id]);
    if(cod_cropa){
        consulta.joinRaw(`OUTER APPLY ${numeros('X.IDENTIFICACION_ID = 12')} AS ENC`);
    }
    if(identificacion_nit){
        consulta.joinRaw(`OUTER APPLY ${numeros('X.IDENTIFICACION_ID = ?')} AS ENN`, [identificacion_nit]);
    }
    return consulta.whereNotNull('ENI.CODIGO_ENTIDAD');
}
module.exports.aplicarCodigosEntidad = aplicarCodigosEntidad;

module.exports.getdatos_entidad = async (campos) => {
    //Parametros para paginar datos
    const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
    const datosxpagina = ('datosxpagina' in campos) && campos.datosxpagina>0  ? parseInt(campos.datosxpagina) : 2000;
    
    if('tipo_entidad' in campos && campos.tipo_entidad.length>=3){
        //Recupera tipo de entida a procesar
        const clasificacion = ((campos.tipo_entidad).toUpperCase()).trim();
        
        //Lista de los permitidos a creacion
        const valids_creacion = ['PRE-CLIENTE', 'PRE-PROVEEDOR','DSV', 'CLIENTE PARA MANIFESTAR', 'PROVEEDOR','CONSIGNATARIO','SHIPPER','DSV'];
        
        // Verificar si aplica a creacion 
        const permite_crear = valids_creacion.indexOf(clasificacion) !=-1 ? true : false;

        // console_log("tipo permite crear", permite_crear);
        //Consulta un tipo en especifico
        const consultaEntidad =  await consultaTipoEntidad({"tipo_descripcion" : clasificacion});
        // console_log(consultaEntidad);
        if(consultaEntidad){
            try {

                //Lista de resultados de la entidad consultada
                const estructuraConsulta =  azureSqlClient({E:"ENTIDAD"})
                .leftJoin({ TI: "TIPO" }, function () {
                    this.on( 'TI.TIPO_ID', '=', 'E.TIPO_ID');
                })
                .leftJoin({ I: "INDUSTRIA" }, function () {
                    this.on( 'I.INDUSTRIA_ID', '=', 'E.INDUSTRIA_ID');
                })
                .leftJoin({ P: "PAIS" }, function () {
                    this.on( 'P.PAIS_ID', '=', 'E.PAIS_ID');
                })
                .leftJoin({ C: "CIUDAD" }, function () {
                    this.on( 'C.CIUDAD_ID', '=', 'E.CIUDAD_ID');
                })
                .leftJoin({ MO: "MONEDA" }, function () {
                    this.on( 'MO.MONEDA_ID', '=', 'E.MONEDA_ID');
                })
                .leftJoin({ ES: "ESTADO" }, function () {
                    this.on( 'ES.ESTADO_ID', '=', 'E.ESTADO_ID');
                });

                //Recupera solo el tipo cliente
                estructuraConsulta.where('E.TIPO_ID',consultaEntidad.TIPO_ID)
                aplicarCodigosEntidad(estructuraConsulta, consultaEntidad.TIPO_ID, { cod_cropa : false });
        
                if(('entidad_id' in campos)){
                    console.log("si ingresa a verificar id entidad",campos.entidad_id);
                    estructuraConsulta.where('E.ENTIDAD_ID',`${campos.entidad_id}`)
                }
                if(('cod_industria' in campos)){
                    estructuraConsulta.where('E.INDUSTRIA_ID',`${campos.cod_industria}`)
                }
                if(('cod_pais' in campos)){
                    estructuraConsulta.where('E.PAIS_ID',`${campos.cod_pais}`)
                }
                if(('cod_ciudad' in campos)){
                    estructuraConsulta.where('E.CIUDAD_ID',`${campos.cod_ciudad}`)
                }
                if(('cod_estado' in campos)){
                    estructuraConsulta.where('E.ESTADO_ID',`${campos.cod_estado}`)
                }

                const total = await estructuraConsulta.clone()
                    .count('E.ENTIDAD_ID as total').where("E.TIPO_ID",consultaEntidad.TIPO_ID);
                const totalPages = Math.ceil(total[0].total / datosxpagina);   

                var data = [];
                if(('entidad_id' in campos) || ('cod_industria' in campos) ||
                ('cod_pais' in campos) ||
                ('cod_ciudad' in campos)){
                    data = await estructuraConsulta.select(
                        "ENI.CODIGO_ENTIDAD",
                        "E.ENTIDAD_ID",
                        "E.ENTIDAD_NOMBRE",
                        "E.TIPO_ID AS COD_TIPO",
                        "TI.TIPO_DESCRIPCION",
                        "E.ENTIDAD_CLASIFICACION", 
                        "E.INDUSTRIA_ID AS COD_INDUSTRIA",
                        "I.INDUSTRIA_DESCRIPCION_ES AS NOM_INDUSTRIA_ES",
                        "E.PAIS_ID AS COD_PAIS",
                        "P.PAIS_NOMBRE AS NOMBRE_PAIS",
                        "C.CIUDAD_ID AS COD_CIUDAD",
                        "C.CIUDAD_NOMBRE AS NOMBRE_CIUDAD",
                        "MO.MONEDA_DESCRIPCION AS MONEDA_CREDITO_DESC",
                        "MO.MONEDA_SIMBOLO AS MONEDA_CREDITO_SIMBOLO",
                        "ES.ESTADO_ID AS COD_ESTADO",
                        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC", 
                        "E.ENTIDAD_LIMITE_CREDITO AS LIMITE_CREDITO",
                        "E.MONEDA_ID AS COD_MONEDA_CREDITO",
                        "E.ENTIDAD_UTILIZACION_CREDITO AS UTILIZACION_CREDITO",
                        "E.WARNING_CLI"
                    );
                }else{
                    data = await estructuraConsulta.select(
                        "ENI.CODIGO_ENTIDAD",
                        "E.ENTIDAD_ID",
                        "E.ENTIDAD_NOMBRE",
                        "E.TIPO_ID AS COD_TIPO",
                        "TI.TIPO_DESCRIPCION",
                        "E.ENTIDAD_CLASIFICACION", 
                        "E.INDUSTRIA_ID AS COD_INDUSTRIA",
                        "I.INDUSTRIA_DESCRIPCION_ES AS NOM_INDUSTRIA_ES",
                        "E.PAIS_ID AS COD_PAIS",
                        "P.PAIS_NOMBRE AS NOMBRE_PAIS",
                        "C.CIUDAD_ID AS COD_CIUDAD",
                        "C.CIUDAD_NOMBRE AS NOMBRE_CIUDAD",
                        "MO.MONEDA_DESCRIPCION AS MONEDA_CREDITO_DESC",
                        "MO.MONEDA_SIMBOLO AS MONEDA_CREDITO_SIMBOLO",
                        "ES.ESTADO_ID AS COD_ESTADO",
                        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                        "E.ENTIDAD_LIMITE_CREDITO AS LIMITE_CREDITO",
                        "E.MONEDA_ID AS COD_MONEDA_CREDITO",
                        "E.ENTIDAD_UTILIZACION_CREDITO AS UTILIZACION_CREDITO",
                        "E.WARNING_CLI"
                    )
                    .offset((pagina - 1) * datosxpagina)
                    .limit(datosxpagina)
                    .orderBy("E.ENTIDAD_ID","ASC");
                }     
                
                //Lista catalogos para el tipo de entidad            
                return {"permite_crear" : permite_crear ,"total_paginas" : totalPages, "total_registros": total[0].total,
                    'cod_tipo': consultaEntidad.TIPO_ID, "data" : data};
            } catch (error) {
                return {"success" : false, "error" : error.toString()};
            }
        }else{
            return {'data' : [] , 'mensaje' : 'Tipo entidad no localizada', "total_paginas" : 0};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo tipo_entidad'};
    }

}

module.exports.lista_entidad_filtro = async(campos) => {

     const rest_consulta = await azureSqlClient.transaction(async (trx) => {

        const lista_entidad =  await trx({E:"ENTIDAD"})
                            .leftJoin({ TEID: "ENTIDAD_IDENTIFICACION" }, function () {
                                this.on( 'TEID.ENTIDAD_ID', '=', 'E.ENTIDAD_ID');
                                this.on( 'TEID.IDENTIFICACION_ID', '=', 12);
                                this.on( 'TEID.ESTADO_ID', '=', 1);
                            })
                            .leftJoin({ TENIT: "ENTIDAD_IDENTIFICACION" }, function () {
                                this.on( 'TENIT.ENTIDAD_ID', '=', 'E.ENTIDAD_ID');
                                this.on( 'TENIT.IDENTIFICACION_ID', '=', 3);
                                this.on( 'TENIT.ESTADO_ID', '=', 1);
                            })
                             .where("E.TIPO_ID", campos.cod_tipo)
                             .whereIn("E.ESTADO_ID", [1,111])
                             .select(
                                    "E.ENTIDAD_ID" , 
                                    "E.ENTIDAD_NOMBRE AS NOMBRE_CLIENTE",
                                    trx.raw("CONCAT(TEID.ENTIDADIDENTIFICACIO_NUMERO,' - ', E.ENTIDAD_NOMBRE, ' - ', TENIT.ENTIDADIDENTIFICACIO_NUMERO) AS ENTIDAD_NOMBRE"),
                                    "TEID.ENTIDADIDENTIFICACIO_NUMERO AS COD_CROPA"
                            );
        return lista_entidad;
    });
    return {
        success : true,
        lista_entidades : rest_consulta
    };

}

module.exports.getdatos_entidad_simplificada = async (campos) => {
    //Parametros para paginar datos
    if('tipo_entidad' in campos && campos.tipo_entidad.length>=3){
        //Recupera tipo de entida a procesar
        const clasificacion = ((campos.tipo_entidad).toUpperCase()).trim();
        
        //Lista de los permitidos a creacion
        const valids_creacion = ['PRE-CLIENTE', 'PRE-PROVEEDOR','DSV', 'CLIENTE PARA MANIFESTAR', 'PROVEEDOR','CONSIGNATARIO','SHIPPER','DSV'];
        const permite_crear = valids_creacion.indexOf(clasificacion) != -1 ? true : false;
        const consultaEntidad =  await consultaTipoEntidad({"tipo_descripcion" : clasificacion});

        if(consultaEntidad){
            try {

                //Lista de resultados de la entidad consultada
                const estructuraConsulta =  azureSqlClient({E:"ENTIDAD"})
                .leftJoin({ P: "PAIS" }, function () {
                    this.on( 'P.PAIS_ID', '=', 'E.PAIS_ID');
                })
                .leftJoin({ ES: "ESTADO" }, function () {
                    this.on( 'ES.ESTADO_ID', '=', 'E.ESTADO_ID');
                });

                //Recupera solo el tipo cliente
                estructuraConsulta.where('E.TIPO_ID',consultaEntidad.TIPO_ID)
                aplicarCodigosEntidad(estructuraConsulta, consultaEntidad.TIPO_ID, { identificacion_nit : 3 });

                var data = await estructuraConsulta.select(
                        "ENI.CODIGO_ENTIDAD",
                        "E.ENTIDAD_ID",
                        "E.ENTIDAD_NOMBRE",
                        "E.TIPO_ID AS COD_TIPO",
                        "E.ENTIDAD_CLASIFICACION",
                        "P.PAIS_NOMBRE AS NOMBRE_PAIS",
                        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                        "E.WARNING_CLI",
                        "ENC.NUMERO AS CODIGO_CROPA",
                        "ENN.NUMERO AS NIT"
                    )
                
                //Lista catalogos para el tipo de entidad            
                return {"permite_crear" : permite_crear, 'cod_tipo': consultaEntidad.TIPO_ID, "data" : data};
            } catch (error) {
                return {"success" : false, "error" : error.toString()};
            }
        }else{
            return {'data' : [] , 'mensaje' : 'Tipo entidad no localizada', "total_paginas" : 0};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo tipo_entidad'};
    }

}

module.exports.getdatos_entidad_simplificada_paginada = async (campos) => {
    if (!('tipo_entidad' in campos) || campos.tipo_entidad.length < 3) {
        return { 'success': false, "cod_mensaje": 1048, 'mensaje': 'Debe enviar el atributo tipo_entidad' };
    }

    const clasificacion = campos.tipo_entidad.toUpperCase().trim();

    const pagina  = parseInt(campos.nopagina)  || 1;
    const limite  = parseInt(campos.datosxpagina)  || 2000;
    const offset  = (pagina - 1) * limite;

    const valids_creacion = ['PRE-CLIENTE', 'PRE-PROVEEDOR', 'DSV', 'CLIENTE PARA MANIFESTAR', 'PROVEEDOR', 'CONSIGNATARIO', 'SHIPPER'];
    const permite_crear = valids_creacion.includes(clasificacion);

    const consultaEntidad = await consultaTipoEntidad({ "tipo_descripcion": clasificacion });

    if (!consultaEntidad) {
        return { 'data': [], 'mensaje': 'Tipo entidad no localizada', "total_paginas": 0 };
    }

    try {
        const { TIPO_ID } = consultaEntidad;

        const estructuraConsulta =  azureSqlClient({E:"ENTIDAD"})
        .leftJoin({ P: "PAIS" }, function () {
            this.on( 'P.PAIS_ID', '=', 'E.PAIS_ID');
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'E.ESTADO_ID');
        })
        .where('E.TIPO_ID',consultaEntidad.TIPO_ID);
        aplicarCodigosEntidad(estructuraConsulta, consultaEntidad.TIPO_ID, { identificacion_nit : 9 });

        if(('entidad_id' in campos)){
            estructuraConsulta.where('E.ENTIDAD_ID',`${campos.entidad_id}`)
        }

        if(('entidad_nombre' in campos)){
            estructuraConsulta.whereILike('E.ENTIDAD_NOMBRE', `%${campos.entidad_nombre.trim()}%`)
        }

        const total = await estructuraConsulta.clone()
            .count('E.ENTIDAD_ID as total').where("E.TIPO_ID",consultaEntidad.TIPO_ID);
        const totalPages = Math.ceil(total[0].total / limite);   

        var data = await estructuraConsulta.select(
            "ENI.CODIGO_ENTIDAD",
            "E.ENTIDAD_ID",
            "E.ENTIDAD_NOMBRE",
            "E.TIPO_ID AS COD_TIPO",
            "E.ENTIDAD_CLASIFICACION",
            "P.PAIS_NOMBRE AS NOMBRE_PAIS",
            "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
            "ENC.NUMERO AS CODIGO_CROPA",
            "ENN.NUMERO AS NIT"
        )
        .offset(offset)
        .limit(limite)
        .orderBy("E.ENTIDAD_ID","ASC");

        return {
            "permite_crear"   : permite_crear,
            "cod_tipo"        : TIPO_ID,
            "pagina_actual"   : pagina,
            "total_paginas"   : totalPages,
            "total_registros" : total[0].total,
            "limite"          : limite,
            "data"            : data
        };

    } catch (error) {
        return { "success": false, "error": error.toString() };
    }
};

module.exports.inserta_entidad = async (campos) =>{

    if('cod_tipo' in campos && campos.cod_tipo > 0){
        
        //Recupera la llave primaria del tipo de entidad que se registra.
        const consultaEntidad =  await consultaTipoEntidad({"cod_tipo" : campos.cod_tipo});
        
        //Recupera tipo de entida a procesar
        const clasificacion = consultaEntidad.TIPO_DESCRIPCION;

        if(consultaEntidad){
            if(('entidad_nombre' in campos) && ('cod_pais' in campos) && ('cod_estado' in campos)
            ){
                campos.entidad_nombre = campos.entidad_nombre.trim();
                const busqueda = await azureSqlClient("ENTIDAD")
                                .where({
                                    TIPO_ID         : consultaEntidad.TIPO_ID,
                                    ENTIDAD_NOMBRE  : campos.entidad_nombre,
                                    PAIS_ID         : campos.cod_pais,
                                })
                                .first();
                if(!busqueda){
                    // Recupera el correlativo que corresponde al tipo de entidad y clasificacion (CLIENTE - PRE CLIENTE - PROVEEDOR - ETC).
                    const  data_correlativo = await recuperaAcualizaCorrelativoEntidades({'tabla' : 'ENTIDAD' , "correlativo_codigo" : clasificacion, 'tipo_id' : consultaEntidad.TIPO_ID });
                    
                    console.log(data_correlativo)

                    if(data_correlativo != undefined){
                        // Recupera el correlativo de la tabla entidad.
                        const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD'});
                        if(idnuevo>0){
                            try {
                                let resinsert = await azureSqlClient("ENTIDAD")
                                .insert({
                                            ENTIDAD_ID                  : idnuevo,
                                            TIPO_ID                     : consultaEntidad.TIPO_ID,
                                            ENTIDAD_NOMBRE              : campos.entidad_nombre,
                                            ENTIDAD_CLASIFICACION       : consultaEntidad.TIPO_DESCRIPCION,
                                            INDUSTRIA_ID                : campos.cod_industria,
                                            PAIS_ID                     : campos.cod_pais,
                                            CIUDAD_ID                   : campos.cod_ciudad,
                                            ESTADO_ID                   : campos.cod_estado,
                                            ENTIDAD_LIMITE_CREDITO      : campos.limite_credito,
                                            MONEDA_ID                   : campos.cod_moneda_credito,
                                            ENTIDAD_UTILIZACION_CREDITO : campos.utilizacion_credito,
                                            ENTIDAD_FECHA_REGISTRO      : await cropa_fecha_hora_actual()
                                }).then(async () => {
                                    await insertar_entidad_bitacora(idnuevo,global.usuario.USUARIO_ID,campos.cod_estado,'C', campos,'ENTIDAD');  
                                    //Crea registro en entidad identificacion
                                    let insert_enti_ident = await insert_entidad_identificacion({"cod_entidad" : idnuevo,"cod_regis" : `${data_correlativo.serie}${data_correlativo.correlativo_actual}`, "cod_tipo" : consultaEntidad.TIPO_ID});
                                    console_log("Proceso guarda Entidad Identificacion", insert_enti_ident);
                                    console.log(`Nuevo ${clasificacion} creado ID:` , idnuevo);

                                    if(consultaEntidad.TIPO_ID == 3){
                                        const response = await insert_entidades_externas2({
                                            entidad_id: idnuevo.toString()
                                        })
                             
                                    }else if(consultaEntidad.TIPO_ID == 72){
                                        campos.entidad_id = idnuevo.toString();
                                        await replicar_cliente_manifiesto(campos);
                                    }

                                    return {'success' : true,
                                            "cod_mensaje" : 1041,
                                            'mensaje' : `Nuevo ${clasificacion} creado correctamente` ,
                                            'entidad_id' : idnuevo.toString()};
     
                                }).catch((e) => {
                                    console_log(e.toString());
                                    return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                                });
                    
                                return resinsert;
                                        
                            } catch (error) {         
                                return {'success' : false, 
                                        "cod_mensaje" : 1044,
                                        'error' : error.toString()};
                            }
                        }else{
                            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT 1'};    
                        }
                        
                    }else{
                        return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT 2'};    
                    }                    
                }else{
                    return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Ya existe una entidad con esos datos, verifique'};    
                }
            }else{
                return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
            }
        }else{
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Tipo Entidad no fue localizada, intentar luego'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo cod_tipo'};
    }    
}

module.exports.inserta_entidad_transaction = async (campos) =>{
    if('cod_tipo' in campos && campos.cod_tipo > 0){
        
        //Recupera la llave primaria del tipo de entidad que se registra.
        const consultaEntidad =  await consultaTipoEntidad({"cod_tipo" : campos.cod_tipo});
        
        //Recupera tipo de entida a procesar
        const clasificacion = consultaEntidad.TIPO_DESCRIPCION;

        if(consultaEntidad){
            if(('entidad_nombre' in campos) && ('cod_pais' in campos) && ('cod_estado' in campos)){
                const busqueda = await azureSqlClient("ENTIDAD")
                                .where({
                                    TIPO_ID         : consultaEntidad.TIPO_ID,
                                    ENTIDAD_NOMBRE  : campos.entidad_nombre,
                                    PAIS_ID         : campos.cod_pais,
                                })
                                .first();
                if(!busqueda){
                    // Recupera el correlativo que corresponde al tipo de entidad y clasificacion (CLIENTE - PRE CLIENTE - PROVEEDOR - ETC).
                    const  data_correlativo = await recuperaAcualizaCorrelativoEntidades({'tabla' : 'ENTIDAD' , "correlativo_codigo" : clasificacion, 'tipo_id' : consultaEntidad.TIPO_ID });
                    
                    if(data_correlativo != undefined){
                    
                        // Recupera el correlativo de la tabla entidad.
                        const  idnuevo_entidad = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD'});
                        if(idnuevo_entidad>0){

                            try {
                                await azureSqlClient.transaction(async (trx) => {
                                    await trx("ENTIDAD").insert({
                                        ENTIDAD_ID                  : idnuevo_entidad,
                                        TIPO_ID                     : consultaEntidad.TIPO_ID,
                                        ENTIDAD_NOMBRE              : campos.entidad_nombre,
                                        ENTIDAD_CLASIFICACION       : consultaEntidad.TIPO_DESCRIPCION,
                                        INDUSTRIA_ID                : campos.cod_industria,
                                        PAIS_ID                     : campos.cod_pais,
                                        CIUDAD_ID                   : campos.cod_ciudad,
                                        ESTADO_ID                   : campos.cod_estado,
                                        ENTIDAD_LIMITE_CREDITO      : campos.limite_credito,
                                        MONEDA_ID                   : campos.cod_moneda_credito,
                                        ENTIDAD_UTILIZACION_CREDITO : campos.utilizacion_credito
                                    })

                                    // Cargar identificacion
                                    const idnuevo_identificacion = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_IDENTIFICACION'});
                                    const  no_identificacion = await getdatos_identificacion({cod_tipo : consultaEntidad.TIPO_ID, tipo_publico : 'S', cod_interno : 'S'});
                                    
                                    await trx("ENTIDAD_IDENTIFICACION")
                                    .insert({
                                        ENTIDADIDENTIFICACION_ID            : parseInt(idnuevo_identificacion),
                                        ENTIDAD_ID                          : parseInt(idnuevo_entidad),
                                        ENTIDADIDENTIFICACIO_NUMERO         : `${data_correlativo.serie}${data_correlativo.correlativo_actual}`,
                                        IDENTIFICACION_ID                   : parseInt(no_identificacion[0].COD_IDENTIFICACION),
                                        ESTADO_ID                           : 1,
                                        ENTIDADIDENTIFICACION_FECHA_INICIO  : await cropa_fecha_hora_actual()
                                    })

                                    if(campos.nit){
                                        const idnuevo_identificacion_nit = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_IDENTIFICACION'});
                                        const no_identificacion_nit = await getdatos_identificacion({cod_tipo : consultaEntidad.TIPO_ID, nom_identificacion: "NIT", tipo_publico : 'N', cod_interno : 'S'});

                                        console.log(no_identificacion_nit)
                                        

                                        await trx("ENTIDAD_IDENTIFICACION")
                                        .insert({
                                            ENTIDADIDENTIFICACION_ID            : parseInt(idnuevo_identificacion_nit),
                                            ENTIDAD_ID                          : parseInt(idnuevo_entidad),
                                            ENTIDADIDENTIFICACIO_NUMERO         : campos.nit,
                                            IDENTIFICACION_ID                   : parseInt(no_identificacion_nit[0].COD_IDENTIFICACION),
                                            ESTADO_ID                           : 1,
                                            ENTIDADIDENTIFICACION_FECHA_INICIO  : await cropa_fecha_hora_actual()
                                        })
                                    }

                                    // Cargar paises
                                    const paises = await Promise.all(
                                        campos.paises_asociados.map(async (pais) => {
                                            const  idnuevo_pais = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_PAIS'});
                                            return {
                                                ENTIDADPAIS_ID  : idnuevo_pais,
                                                ENTIDAD_ID      : idnuevo_entidad,
                                                PAIS_ID         : pais,
                                                ESTADO_ID       : 1
                                            }
                                        })
                                    )
                                    await trx("ENTIDAD_PAIS").insert(paises)

                                    // Cargar nombres
                                    const nombres = await Promise.all(
                                        campos.paises_asociados.map(async (pais) => {
                                            const  idnuevo_nombre = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_NOMBRE'});
                                            return {
                                                ENTIDADNOMBRE_ID         : idnuevo_nombre,
                                                ENTIDAD_ID               : idnuevo_entidad,
                                                ENTIDADNOMBRE_NOMBRE     : campos.entidad_nombre,
                                                TIPO_ID                  : 26,
                                                PAIS_ID                  : pais,
                                                ESTADO_ID                : 1
                                             }
                                        })
                                    )
                                    await trx("ENTIDAD_NOMBRE").insert(nombres)  

                                    if(campos.direccion){
                                        const idnuevo_direccion = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_DIRECCION'}); 
                                        await trx("ENTIDAD_DIRECCION")
                                        .insert({
                                            ENTIDADDIRECCION_ID         : idnuevo_direccion,
                                            ENTIDAD_ID                  : idnuevo_entidad,
                                            TIPO_ID                     : 11,
                                            ENTIDADDIRECCION_DIRECCION  : campos.direccion,
                                            PAIS_ID                     : campos.cod_pais,
                                            ESTADO_ID                   : campos.cod_estado,
                                        })
                                    }
                                })
                                return {'success' : true,
                                    "cod_mensaje" : 1041,
                                    'mensaje' : `Nuevo ${clasificacion} creado correctamente` ,
                                    'entidad_id' : idnuevo_entidad.toString()};
                            } catch (error) {
                                console.error(error);
                                return {'success' : false, 
                                    "cod_mensaje" : 1044,
                                    'error' : error.toString()};
                            }
                            

                        }else{
                            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT 1'};    
                        }
                        
                    }else{
                        return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT 2'};    
                    }                    
                }else{
                    return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Ya existe una entidad con esos datos, verifique'};    
                }
            }else{
                return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
            }
        }else{
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Tipo Entidad no fue localizada, intentar luego'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo cod_tipo'};
    }
}


module.exports.actualiza_entidad = async (campos) => {
     if(('entidad_nombre' in campos) && ('cod_estado' in campos) && ('cod_pais' in campos) && ('cod_industria' in campos) 
            && ('entidad_id' in campos)){

        const entidad_info = await azureSqlClient("ENTIDAD")
                        .where("ENTIDAD_ID", campos.entidad_id)
                        .first();
        if(entidad_info){
                try {
                    let resinsert = await azureSqlClient("ENTIDAD")
                    .where("ENTIDAD_ID", campos.entidad_id)                        
                    .update({
                        ENTIDAD_NOMBRE              : campos.entidad_nombre,
                        ESTADO_ID                   : campos.cod_estado !='' ? campos.cod_estado : null,
                        INDUSTRIA_ID                : campos.cod_industria !='' ? campos.cod_industria : null,
                        PAIS_ID                     : campos.cod_pais !='' ? campos.cod_pais : null,
                        CIUDAD_ID                   : campos.cod_ciudad !='' ? campos.cod_ciudad : null,
                        ENTIDAD_LIMITE_CREDITO      : campos.limite_credito,
                        MONEDA_ID                   : campos.cod_moneda_credito,
                        ENTIDAD_UTILIZACION_CREDITO : campos.utilizacion_credito
                    }).then(async () => {    
                        await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'U', entidad_info,'ENTIDAD');  
                        console_log(`${entidad_info["ENTIDAD_CLASIFICACION"]} actualizado  ID:` , campos.entidad_id);

                        //Actualizar datos de cabecera de la entidad nombre / estado en oracle
                        if(entidad_info.TIPO_ID==3 && entidad_info.PAIS_ID==1005){
                            console_log("Es un cliente y se actualiza RTN si es de Honduras")
                            await replicar_estado_cliente_oracle(campos);
                        }

                        // El servicio comprueba si la entidad tiene identificacion COD_MOVERS.
                        if(Number(campos.cod_estado) === 5){
                            const resultadoEliminacion = await eliminar_cliente_bymovers({
                                cliente_id: campos.entidad_id
                            });

                            if(resultadoEliminacion.success){
                                console_log(resultadoEliminacion.mensaje);
                            }else if(resultadoEliminacion.cod_mensaje == 1044){
                                console_log(
                                    `Cliente ${campos.entidad_id} no tiene identificación COD_MOVERS; se omite la eliminación`
                                );
                            }else{
                                console_error(
                                    `No se pudo eliminar cliente ${campos.entidad_id} de ByMovers: ${resultadoEliminacion.detalle || resultadoEliminacion.mensaje}`
                                );
                            }
                        }

                        return {'success' : true,
                            "cod_mensaje" : 1031,
                                'mensaje' : `${entidad_info["ENTIDAD_CLASIFICACION"]}  actualizado correctamente`,
                                'entidad_id' : campos.entidad_id.toString()};                        
                    }).catch((e) => {
                        console_log(e.toString());
                        return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                    });
        
                    return resinsert;
                            
                } catch (error) {         
                    return {'success' : false, 
                            "cod_mensaje" : 1034,
                            'error' : error.toString()};
                }                                
            
        }else{
            return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'No fue localizada la entidad'};
        }

    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
    
}

module.exports.eliminar_entidad = async (campos) => {
    if(('entidad_id' in campos)){
        try {
            var getimp = await azureSqlClient({C:"ENTIDAD"})
                    .where("C.ENTIDAD_ID", `${campos.entidad_id}`)
                    .first();
            if(getimp){
                //eliminar la entidad de identificacion
                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,null,'D', getimp,'ENTIDAD');  
                let del_entidad = await azureSqlClient('ENTIDAD_IDENTIFICACION')
                .where('ENTIDAD_ID', `${campos.entidad_id}`)
                .del()
                .then(async result => {
                    console_log(result);
                    let impelim = await azureSqlClient('ENTIDAD')
                    .where('ENTIDAD_ID', `${campos.entidad_id}`)
                    .del()
                    .then(async result => {                        
                        console_log(result);
                        return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                    }).catch((e) => {
                        console_log(e.toString());                    
                        return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                    });
                    return impelim;
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                });

                
                return del_entidad;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Entidad no fue localizada'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}

module.exports.busquedaxcriterioEntidad = async (campos) => {

    //Verifica que envien los campos
    if(!('ref_busqueda' in campos) && ('list_descripcion_tipo') && ('tipo_busqueda' in campos)){
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }

    const list_cod_tipo = [];
    const list_descripcion_tipo = campos.list_descripcion_tipo;
    const tipo_busqueda = (campos.tipo_busqueda.toUpperCase()).trim();
    const identificacion = (campos.identificacion?.toUpperCase())?.trim();

    const ref_busqueda = campos.ref_busqueda.toString();
    if((tipo_busqueda != "ID" && tipo_busqueda != "CODIGO") && ref_busqueda.length<3){
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'Debe de ser mayor la ref_busqueda enviada'};
    }

    //validar si es un array lo enviado
    if(Array.isArray(list_descripcion_tipo)){
        for (let index = 0; index < list_descripcion_tipo.length; index++) {
            const element = list_descripcion_tipo[index];
            const valor_busqueda = ((element).toUpperCase()).trim();
            //Recupera tipo de entida a procesar    
            const consultaEntidad =  await consultaTipoEntidad({"tipo_descripcion" : valor_busqueda});
            list_cod_tipo.push(consultaEntidad.TIPO_ID)
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Es requerido enviar un array en list_descripcion_tipo'};
    }    
    
    if(list_cod_tipo.length>0){
        var resultado_busqueda;
        try {            
            switch (tipo_busqueda) {
                case 'NIT':
                    resultado_busqueda = await busquedaxnit(list_cod_tipo, ref_busqueda);
                    break;
    
                case 'NOMBRE':
                    resultado_busqueda = await busqquexnombres(list_cod_tipo, ref_busqueda);
                    break;
    
                case 'CODIGO':
                    resultado_busqueda = await busquedaxcodigo(list_cod_tipo, ref_busqueda);
                    break;
                case 'ID':
                    resultado_busqueda = await busquedaxid(list_cod_tipo, ref_busqueda);
                    break;
                case 'IDENTIFICACION':
                    resultado_busqueda = await busquexidentificacion(list_cod_tipo, identificacion, ref_busqueda);
                    break;
                default:
                    break;
            }
            
            return {'success' : true, "data" : resultado_busqueda, "list_cod_tipo" : list_cod_tipo};
        } catch (error) {
            console_log(error.toString());
            return {'success' : true, "error" : error.toString()};
            
        }
        
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'No fue localizado el tipo entidad', list_descripcion_tipo};
    }


}

module.exports.warning_cliente = async(campos) => {
    if('cod_entidad' in campos ){
        const fila_entidad_cropa = await azureSqlClient("ENTIDAD_IDENTIFICACION")
               .where("IDENTIFICACION_ID", 12)
               .where("ENTIDAD_ID", campos.cod_entidad)
               .first();


        if(!fila_entidad_cropa){
            return {
                success : false,
                mensaje : "No existe el cliente en azure, revisa"
            };
        }

        const entidad_info = await azureSqlClient("ENTIDAD")
               .where("ENTIDAD_ID", campos.cod_entidad)
               .where("TIPO_ID", 3)
               .first("WARNING_CLI","ENTIDAD_NOMBRE");

        if(!entidad_info){
            return {
                success : false,
                mensaje : "No fue localizada la entidad cliente"
            };
        }

        const nuevo_warning_cli = entidad_info.WARNING_CLI === "S" ? "N" : "S";
        const nuevo_estado = entidad_info.WARNING_CLI === "S" ?  1: 111; 

        campos.warning_cli = nuevo_warning_cli;
        campos.cod_cliente = fila_entidad_cropa.ENTIDADIDENTIFICACIO_NUMERO;
        campos.cod_usuario = global.usuario.ORACLE_ID;

        try {
            await azureSqlClient("ENTIDAD")
            .where("ENTIDAD_ID", campos.cod_entidad)
            .update({
                WARNING_CLI : nuevo_warning_cli,
                ESTADO_ID: nuevo_estado
            });

            console_log("warning actualizado correctamente");

            //ir a actualizar a oracle
            await crea_warning_kb(campos);

            
            const cod_usu_actualiza = await azureSqlClient("USUARIO_EMPLEADO_PUESTO")
                .where("USUARIO_ID", global.usuario.USUARIO_ID)
                .first();

            let nombre_envia = 'Warning Cliente';

            if (cod_usu_actualiza) {
                const datos_empleado = await azureSqlClient("EMPLEADO")
                    .where("EMPLEADO_ID", cod_usu_actualiza.EMPLEADO_ID)
                    .first();
                if (datos_empleado) {
                    nombre_envia = `${datos_empleado.EMPLEADO_NOMBRES} ${datos_empleado.EMPLEADO_APELLIDOS}`
                }
            }

            //enviar notificacion de warning
             const notificacion = await insertar_notificacion({ cod_tipo: 245 }) // ? 245 = NOTIFICACION_CORREO
            const cod_notificacion = notificacion.cod_notificacion
            console.log({ cod_notificacion });


            const correos = [];
            let correos_envia = '';
            correos.push("jorge.gutierrez@cropa.com.gt");
            correos.push("sczfaduanas@cropa.com.gt");
            correos.push("warning.clientes@cropa.com.gt");
            correos.push("cobros@cropa.com.gt");
            correos.push("leslie.lemus@cropa.com.gt");
            correos.push("edgar.saban@cropa.com.gt");

            correos_envia = correos.join(", ");    
            
            const cuerpo = await formatoCorreoDigital( nuevo_warning_cli, campos.cod_cliente, entidad_info.ENTIDAD_NOMBRE);

            const notificacionCorreo = await insertar_notificacion_correo({
                        cod_notificacion,
                        autor: nombre_envia,
                        asunto: `Registro de advertencia - ${campos.cod_cliente } ${entidad_info.ENTIDAD_NOMBRE}`,
                        nombre: nombre_envia,
                        lista_distribucion: correos_envia,
                        version: "0.0.1",
                        html_doc: cuerpo
                    });
            
            console_log({ cod_notificacion_correo: notificacionCorreo.cod_notificacion_correo })

            return {
                success : true,
                mensaje : `Warning del cliente actualizado a ${nuevo_warning_cli}`,
                warning_cli : nuevo_warning_cli
            };
        } catch (error) {
            console_log("No se agrego el warning del cliente");
            console_log(error.toString());
            return {
                success : false,
                mensaje : "Ha ocurrido un error"
            };
        }

    }else{
        return {
            success : false,
            mensaje : "faltan parametros requeridos"
        }
    }
}

async function formatoCorreoDigital(tipo_noti ,cod_cliente, nomb_cliente) {

    let info = '';
    if(tipo_noti =='S'){
        info =  `
            <p>Por este medio se le notifica que la Gerencia Financiera ha colocado un aviso <br>
             de advertencia para el cliente  ${cod_cliente} - ${nomb_cliente}. <br>
            . Favor tenerlo en cuenta para todas las negociaciones que pudiese iniciar.</p>
        `;
    }else{
        info =  `
            <p>Por este medio se le notifica que la Gerencia Financiera ha levantado el aviso <br>
             de advertencia para el cliente  ${cod_cliente} - ${nomb_cliente}. <br>
            . Favor tenerlo en cuenta para todas las negociaciones que pudiese iniciar.</p>
        `;
    }


    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta http-equiv="content-type" content="text/html; charset=utf-8" />
        <title>Warning Cliente - ${cod_cliente}</title>
    </head>

    <body
        style="
        padding: 0;
        margin: 0;
        font-family: Arial, Helvetica, sans-serif;
        color: #000000;
        "
    >
        <table
        role="presentation"
        style="width: 100%; border-collapse: collapse; border: 0; color: #000000;"
        >
        <tbody>
            <tr>
            <td style="text-align: center; border: 0;">
                <img
                height="100"
                alt="CROPA"
                src="https://erp.cropa.com.gt/img/banner_pdf_blanco.jpg"
                style="border: 0;"
                />
            </td>
            </tr>
            <tr>
            <td style="text-align: left; border: 0; padding: 16px;">
                ${info}
            </td>
            <tr>
            <td style="text-align: left; border: 0; padding: 16px;">
                Atentamente:<br /><br />
                <b>Departamento de Cobros | <br />CROPA, S.A.</b>
            </td>
            </tr>
            <tr>
            <td
                style="
                text-align: left;
                border: 0;
                padding: 16px;
                font-size: 11px;
                color: #000000;
                "
            >
                Este correo tiene la funci&oacute;n de ser informativo; por favor, no responda a este correo.
                <br /><br />
                Aviso de Confidencialidad: La informaci&oacute;n contenida en este correo electr&oacute;nico
                es estrictamente confidencial, privilegiada y debe ser utilizada exclusivamente por el
                destinatario. Si usted no es el destinatario, por favor elim&iacute;nelo y notifique al
                remitente. Cualquier publicaci&oacute;n, revelaci&oacute;n, copia, distribuci&oacute;n o
                acci&oacute;n relacionada con el contenido de este correo est&aacute; estrictamente
                prohibida.
                <br /><br />
                Confidentiality Notice: The information contained in this email is strictly confidential
                and privileged, and should be used exclusively by the addressee. If you are not the
                addressee, please delete it and notify the sender. Any publication, disclosure, copying,
                distribution, or action related to the contents of this email is strictly prohibited.
                Cropa, S.A.
            </td>
            </tr>
            <tr>
            <td style="text-align: center; border: 0;">
                <img
                height="40"
                width="750"
                alt=""
                src="https://erp.cropa.com.gt/img/footer_pdf_blanco.jpg"
                style="border: 0; height: 40px; width: 750px;"
                />
            </td>
            </tr>
        </tbody>
        </table>
    </body>
    </html>
    `;
}

async function busqquexnombres(lista_cod_tipos, ref_busqueda){
    try {
        const data = await azureSqlClient({EN:"ENTIDAD_NOMBRE"})
                .leftJoin({ ENT: "ENTIDAD" }, function () {
                    this.on( 'ENT.ENTIDAD_ID', '=', 'EN.ENTIDAD_ID');
                })
                .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                    this.on( 'ENI.ENTIDAD_ID', '=', 'EN.ENTIDAD_ID');
                })
                .leftJoin({ IDEF: "IDENTIFICACION" }, function () {
                    this.on( 'IDEF.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
                })
                .where('IDEF.IDENTIFICACION_CONFIGURACION',"S")                
                .whereIn("ENT.TIPO_ID",lista_cod_tipos)
                .where("ENT.ENTIDAD_NOMBRE","LIKE",`%${ref_busqueda}%`)
                .select("ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD","EN.ENTIDAD_ID","EN.ENTIDADNOMBRE_NOMBRE","ENT.TIPO_ID AS COD_TIPO", "EN.ENTIDADNOMBRE_NOMBRE AS ENTIDAD_NOMBRE")
        return data;
    } catch (error) {
        console_log(error.toString());
        return [];
    }
}

async function busquedaxnit(lista_cod_tipos, ref_busqueda){
    try {
        const data = await azureSqlClient({EI:"ENTIDAD_IDENTIFICACION"})
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on('EN.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on('ENI.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
            })
            .leftJoin({ IDEF: "IDENTIFICACION" }, function () {
                this.on('IDEF.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
            })
            .whereIn("EN.TIPO_ID",lista_cod_tipos)
            .where('IDEF.IDENTIFICACION_CONFIGURACION',"S")
            .where("EI.IDENTIFICACION_ID",3)
            .where("EI.ENTIDADIDENTIFICACIO_NUMERO","LIKE",`%${ref_busqueda}%`)
            .select("ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                    "EN.ENTIDAD_ID",
                    "EI.ENTIDADIDENTIFICACIO_NUMERO",
                    "EN.ENTIDAD_NOMBRE",
                    "EN.TIPO_ID AS COD_TIPO"
                )
        return data;        
    } catch (error) {
        console_log(error.toString());
        return [];
    }

}

async function busquedaxcodigo(lista_cod_tipos, ref_busqueda){
    try {

        const data = await azureSqlClient({EI:"ENTIDAD_IDENTIFICACION"})
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on('EN.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
            })
            .leftJoin({ IDEF: "IDENTIFICACION" }, function () {
                this.on('IDEF.IDENTIFICACION_ID', '=', 'EI.IDENTIFICACION_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on('ENI.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on('IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
            })
            .where('IDE.IDENTIFICACION_CONFIGURACION',"S")
            .where("IDEF.IDENTIFICACION_CONFIGURACION","S")
            .whereIn("EN.TIPO_ID",lista_cod_tipos)            
            .where("EI.ENTIDADIDENTIFICACIO_NUMERO","LIKE",`%${ref_busqueda}%`)
            .select("ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                    "EN.ENTIDAD_ID",
                    "EI.ENTIDADIDENTIFICACIO_NUMERO",
                    "EN.ENTIDAD_NOMBRE",
                    "EN.TIPO_ID AS COD_TIPO"
                )
        return data;        
    } catch (error) {
        console_log(error.toString());
        return [];
    }

}

async function busquedaxid(lista_cod_tipos, ref_busqueda){
    try {
        const data = await azureSqlClient({EN:"ENTIDAD_NOMBRE"})
            .leftJoin({ ENT: "ENTIDAD" }, function () {
                this.on( 'ENT.ENTIDAD_ID', '=', 'EN.ENTIDAD_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on( 'ENI.ENTIDAD_ID', '=', 'EN.ENTIDAD_ID');
            })
            .leftJoin({ IDEF: "IDENTIFICACION" }, function () {
                this.on( 'IDEF.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
            })
            .leftJoin({ TP: "TIPO" }, function () {
                this.on( 'ENT.TIPO_ID', '=', 'TP.TIPO_ID');
            })
            .where('IDEF.IDENTIFICACION_CONFIGURACION',"S")                
            .whereIn("ENT.TIPO_ID",lista_cod_tipos)
            .where('ENT.ENTIDAD_ID',`${ref_busqueda}`)
            .select(
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "EN.ENTIDAD_ID",
                "EN.ENTIDADNOMBRE_NOMBRE",
                "ENT.TIPO_ID AS COD_TIPO", 
                "TP.TIPO_DESCRIPCION AS TIPO_DESC", 
                "EN.ENTIDADNOMBRE_NOMBRE AS ENTIDAD_NOMBRE",
                "IDEF.IDENTIFICACION_ID AS COD_TIPO_IDENTIFICACION",
                "IDEF.IDENTIFICACION_DESCRIPCION AS TIPO_IDENTIFICACION_DESC"
            )
        return data;
    } catch (error) {
        console_log(error.toString());
        return [];
    }
}

async function busquexidentificacion(lista_cod_tipos, identificacion, ref_busqueda){
     try {
        const data = await azureSqlClient({EI:"ENTIDAD_IDENTIFICACION"})
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on('EN.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on('IDE.IDENTIFICACION_ID', '=', 'EI.IDENTIFICACION_ID');
            })
            .whereIn("EN.TIPO_ID",lista_cod_tipos)            
            .whereILike("IDE.IDENTIFICACION_DESCRIPCION",`%${identificacion}%`)
            .whereILike("EI.ENTIDADIDENTIFICACIO_NUMERO",`%${ref_busqueda}%`)
            .select(
                "EN.ENTIDAD_ID",
                "EN.ENTIDAD_NOMBRE",
                "EN.TIPO_ID AS COD_TIPO",
                "EI.ENTIDADIDENTIFICACIO_NUMERO",
                "IDE.IDENTIFICACION_DESCRIPCION"
            )
        return data;        
    } catch (error) {
        console_log(error.toString());
        return [];
    }
}

module.exports.recupera_entidad_informacion = async (campos) => {

    if((('cod_tipo' in campos) && ('entidad_id' in campos)) || ('token' in campos)){

        if(!!campos.token){
            try {
                const payload = jwt.verify(campos.token, process.env.CLAVE_TOKEN_PUBLICO);
                if(!payload.entidad_id){
                    throw Error()
                }

                const entidad = await azureSqlClient({E:"ENTIDAD"})
                .where('E.ENTIDAD_ID',`${payload.entidad_id}`)
                .first("ENTIDAD_ID", "TIPO_ID")
                if(!entidad){
                    throw Error()
                }

                campos.entidad_id = payload.entidad_id
                campos.cod_tipo = entidad.TIPO_ID

              } catch (error) {
                 return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Datos del token invalidos'};
              }
        }

        //Recupera la cabecera de la entidad
        const estructuraConsulta =  azureSqlClient({E:"ENTIDAD"})
        .leftJoin({ TI: "TIPO" }, function () {
            this.on( 'TI.TIPO_ID', '=', 'E.TIPO_ID');
        })
        .leftJoin({ I: "INDUSTRIA" }, function () {
            this.on( 'I.INDUSTRIA_ID', '=', 'E.INDUSTRIA_ID');
        })
        .leftJoin({ P: "PAIS" }, function () {
            this.on( 'P.PAIS_ID', '=', 'E.PAIS_ID');
        })
        .leftJoin({ C: "CIUDAD" }, function () {
            this.on( 'C.CIUDAD_ID', '=', 'E.CIUDAD_ID');
        })
        .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
            this.on( 'ENI.ENTIDAD_ID', '=', 'E.ENTIDAD_ID');
            
        })
        .leftJoin({ IDE: "IDENTIFICACION" }, function () {
            this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID')
        })
        .leftJoin({ MO: "MONEDA" }, function () {
            this.on( 'MO.MONEDA_ID', '=', 'E.MONEDA_ID');
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'E.ESTADO_ID');
        });
    
        //Recupera solo el tipo cliente
        estructuraConsulta.where('E.TIPO_ID',campos.cod_tipo)
        estructuraConsulta.where('IDE.TIPO_ID',campos.cod_tipo)
        estructuraConsulta.where('IDE.IDENTIFICACION_TIPO',"!=",campos.cod_tipo)
    
        estructuraConsulta.where('E.ENTIDAD_ID',`${campos.entidad_id}`)
    
        const data_entidad = await estructuraConsulta.select(
            "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
            "E.ENTIDAD_ID",
            "E.ENTIDAD_NOMBRE",
            "E.TIPO_ID AS COD_TIPO",
            "TI.TIPO_DESCRIPCION",
            "E.ENTIDAD_CLASIFICACION", 
            "E.INDUSTRIA_ID AS COD_INDUSTRIA",
            "I.INDUSTRIA_DESCRIPCION_ES AS NOM_INDUSTRIA_ES",
            "E.PAIS_ID AS COD_PAIS",
            "P.PAIS_NOMBRE AS NOMBRE_PAIS",
            "C.CIUDAD_ID AS COD_CIUDAD",
            "C.CIUDAD_NOMBRE AS NOMBRE_CIUDAD",
            "ES.ESTADO_ID AS COD_ESTADO",
            "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
            "E.ENTIDAD_LIMITE_CREDITO AS LIMITE_CREDITO",
            "E.MONEDA_ID AS COD_MONEDA_CREDITO",
            "E.ENTIDAD_UTILIZACION_CREDITO AS UTILIZACION_CREDITO",
            "MO.MONEDA_DESCRIPCION AS MONEDA_CREDITO_DESC",
            "MO.MONEDA_SIMBOLO AS MONEDA_CREDITO_SIMBOLO",
        );

        // Recupera nombres para la entidad
        const estructuraConsultaNombres =  azureSqlClient({EN:"ENTIDAD_NOMBRE"})
            .leftJoin({ ENT: "ENTIDAD" }, function () {
                this.on( 'ENT.ENTIDAD_ID', '=', 'EN.ENTIDAD_ID');
            })
            .leftJoin({ TI: "TIPO" }, function () {
                this.on( 'TI.TIPO_ID', '=', 'EN.TIPO_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on( 'ENI.ENTIDAD_ID', '=', 'EN.ENTIDAD_ID');
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
            })
            .leftJoin({ ES: "ESTADO" }, function () {
                this.on( 'ES.ESTADO_ID', '=', 'EN.ESTADO_ID');
            })
            .leftJoin({ P: "PAIS" }, function () {
                this.on( 'P.PAIS_ID', '=', 'EN.PAIS_ID');
            });
    
            //Recupera solo el tipo de identidad                
            estructuraConsultaNombres.where('IDE.TIPO_ID',campos.cod_tipo)                
            estructuraConsultaNombres.where('IDE.IDENTIFICACION_TIPO',"!=",campos.cod_tipo)
            
            if(('entidad_id' in campos)){
                estructuraConsultaNombres.where('EN.ENTIDAD_ID',`${campos.entidad_id}`)
            }

            const data_nombres = await estructuraConsultaNombres.select(
                "EN.ENTIDADNOMBRE_ID",
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "ENT.ENTIDAD_NOMBRE",
                "EN.ENTIDAD_ID",                                
                "EN.ENTIDADNOMBRE_NOMBRE",                                
                "EN.TIPO_ID AS COD_TIPO",
                "TI.TIPO_DESCRIPCION",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                "EN.PAIS_ID AS COD_PAIS",
                "P.PAIS_NOMBRE AS NOMBRE_PAIS"
                );
            
            // Data para identificaciones
            const estructuraConsulta_identificaciones =  azureSqlClient({EI:"ENTIDAD_IDENTIFICACION"})
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on('EN.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on('ENI.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
            })
            .leftJoin({ IDEF: "IDENTIFICACION" }, function () {
                this.on('IDEF.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on('IDE.IDENTIFICACION_ID', '=', 'EI.IDENTIFICACION_ID');
            })
            .leftJoin({ ES: "ESTADO" }, function () {
                this.on('ES.ESTADO_ID', '=', 'EI.ESTADO_ID');
            });
    
            //Filtar solo los que son configuracion
            estructuraConsulta_identificaciones.where('IDEF.IDENTIFICACION_CONFIGURACION',"S")
            estructuraConsulta_identificaciones.where('IDE.IDENTIFICACION_TIPO',"=",campos.cod_tipo)
            //Filtar solo los que no son configuracion
            estructuraConsulta_identificaciones.where('IDE.IDENTIFICACION_CONFIGURACION',"=","N")
            
            estructuraConsulta_identificaciones.where('EI.ENTIDAD_ID',`${campos.entidad_id}`)

            const data_identificaciones = await estructuraConsulta_identificaciones.select(
                "EI.ENTIDADIDENTIFICACION_ID",                
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "EI.ENTIDAD_ID",               
                "EN.ENTIDAD_NOMBRE",
                "EI.IDENTIFICACION_ID AS COD_IDENTIFICACION",
                "IDE.IDENTIFICACION_DESCRIPCION AS NOM_IDENTIFICACION",
                "EI.ENTIDADIDENTIFICACIO_NUMERO",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                "EI.ENTIDADIDENTIFICACION_FECHA_INICIO",
                "EI.ENTIDADIDENTIFICACION_FECHA_FIN",
                "EI.ENTIDADIDENTIFICACION_RUTA"
                );

        // Recupera lista de contactos
        const estructuraConsulta_contactos =  azureSqlClient({EC:"ENTIDAD_CONTACTO"})
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on( 'EN.ENTIDAD_ID', '=', 'EC.ENTIDAD_ID');
            })
            .leftJoin({ E: "EMPRESA" }, function () {
                this.on( 'E.EMPRESA_ID', '=', 'EC.EMPRESA_ID');
            })
            .leftJoin({ CC: "CENTRO_COSTO" }, function () {
                this.on( 'CC.CENCOS_ID', '=', 'EC.CENCOS_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on( 'ENI.ENTIDAD_ID', '=', 'EC.ENTIDAD_ID');
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
            })
            .leftJoin({ ES: "ESTADO" }, function () {
                this.on( 'ES.ESTADO_ID', '=', 'EC.ESTADO_ID');
            });

            //Filtrar los contactos para el tipo enviado            
            estructuraConsulta_contactos.where('IDE.TIPO_ID',campos.cod_tipo)
            estructuraConsulta_contactos.where('IDE.IDENTIFICACION_TIPO',"!=",campos.cod_tipo)            

            estructuraConsulta_contactos.where('EC.ENTIDAD_ID',`${campos.entidad_id}`)

            const data_contactos = await estructuraConsulta_contactos.select(
                "EC.ENTIDADCONTACTO_ID",
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "EN.ENTIDAD_NOMBRE",
                "EC.ENTIDAD_ID",
                "EC.EMPRESA_ID AS COD_EMP",
                "EC.CENCOS_ID AS COD_CC",
                "E.EMPRESA_NOMBRE AS NOMBRE_EMP",
                "CC.CENCOD_NOMBRE AS NOMBRE_CC", 
                "EC.ENTIDADCONTACTO_NOMBRE",
                "EC.ENTIDADCONTACTO_EMAIL",
                "EC.ENTIDADCONTACTO_TELEFONO",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                azureSqlClient.raw(`
                        (
                        SELECT ect.ENTDADCONTACTO_ID, ect.TIPO_ID AS COD_TIPO, t.TIPO_DESCRIPCION FROM ENTIDAD_CONTACTO_TIPO ect 
                        LEFT JOIN  TIPO t ON t.TIPO_ID = ect.TIPO_ID 
                        WHERE ect.ENTDADCONTACTO_ID = EC.ENTIDADCONTACTO_ID
                        FOR JSON PATH
                        ) AS data_entidad_contacto_tipo`
                    )
                )

        //Entidad Direcciones
        const estructuraConsultaDirecciones =  azureSqlClient({ED:"ENTIDAD_DIRECCION"})
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on( 'EN.ENTIDAD_ID', '=', 'ED.ENTIDAD_ID');
            })
            .leftJoin({ TI: "TIPO" }, function () {
                this.on( 'TI.TIPO_ID', '=', 'ED.TIPO_ID');
            })
            .leftJoin({ MU: "MUNICIPIO" }, function () {
                this.on( 'MU.MUNICIPIO_ID', '=', 'ED.MUNICIPIO_ID');
            })
            .leftJoin({ DD: "DEPARTAMENTO" }, function () {
                this.on( 'DD.DEPARTAMENTO_ID', '=', 'ED.DEPARTAMENTO_ID');
            })
            .leftJoin({ PA: "PAIS" }, function () {
                this.on( 'PA.PAIS_ID', '=', 'ED.PAIS_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on( 'ENI.ENTIDAD_ID', '=', 'ED.ENTIDAD_ID');
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
            })
            .leftJoin({ ES: "ESTADO" }, function () {
                this.on( 'ES.ESTADO_ID', '=', 'ED.ESTADO_ID');
            });
    
            //Recupera solo el tipo de identidad
            estructuraConsultaDirecciones.where('IDE.TIPO_ID',campos.cod_tipo)
            estructuraConsultaDirecciones.where('IDE.IDENTIFICACION_TIPO',"!=",campos.cod_tipo)

            estructuraConsultaDirecciones.where('ED.ENTIDAD_ID',`${campos.entidad_id}`)
            const data_direcciones = await estructuraConsultaDirecciones.select(
                "ED.ENTIDADDIRECCION_ID",
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "EN.ENTIDAD_NOMBRE",
                "ED.ENTIDAD_ID",                    
                "ED.TIPO_ID AS COD_TIPO",
                "TI.TIPO_DESCRIPCION",
                "ED.ENTIDADDIRECCION_DIRECCION",
                "ED.ENTIDADDIRECCION_ZONA",
                "ED.ENTIDADDIRECCION_KM",
                "ED.MUNICIPIO_ID AS COD_MUNI",
                "MU.MUNICIPIO_NOMBRE AS NOMBRE_MUNI",
                "ED.DEPARTAMENTO_ID AS COD_DEPTO",
                "DD.DEPARTAMENTO_NOMBRE AS NOMBRE_DEPTO",
                "ED.PAIS_ID AS COD_PAIS",
                "PA.PAIS_NOMBRE AS NOMBRE_PAIS",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                );
            
            // respuesta de peticiones
            return {
                "success" : true,
                "cod_mensaje" : 1049,
                "data_entidad" : data_entidad,
                "data_nombres" : data_nombres,
                "data_identificaciones" :data_identificaciones,
                "data_contactos" : data_contactos,
                "data_direcciones" : data_direcciones
            };



    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar los atributos requeridos'};
    }
    

}

module.exports.recupera_entidad_informacion_resumen = async (campos) => {

    if('cod_entidad' in campos){
        try {
            //Lista de resultados de la entidad consultada
            const estructuraConsulta =  azureSqlClient({E:"ENTIDAD"})
            .leftJoin({ TI: "TIPO" }, function () {
                this.on( 'TI.TIPO_ID', '=', 'E.TIPO_ID');
            })
            .leftJoin({ I: "INDUSTRIA" }, function () {
                this.on( 'I.INDUSTRIA_ID', '=', 'E.INDUSTRIA_ID');
            })
            .leftJoin({ P: "PAIS" }, function () {
                this.on( 'P.PAIS_ID', '=', 'E.PAIS_ID');
            })
            .leftJoin({ C: "CIUDAD" }, function () {
                this.on( 'C.CIUDAD_ID', '=', 'E.CIUDAD_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on( 'ENI.ENTIDAD_ID', '=', 'E.ENTIDAD_ID');
                
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID')
            })
            .leftJoin({ ES: "ESTADO" }, function () {
                this.on( 'ES.ESTADO_ID', '=', 'E.ESTADO_ID');
            });
    
            estructuraConsulta.where('E.ENTIDAD_ID',`${campos.cod_entidad}`)

            const data = await estructuraConsulta.select(
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "ENI.IDENTIFICACION_ID AS TIPO_IDENTIFICACION",
                "E.ENTIDAD_ID AS COD_ENTIDAD",
                "E.ENTIDAD_NOMBRE",
                "E.TIPO_ID AS COD_TIPO",
                "TI.TIPO_DESCRIPCION", 
                "E.ENTIDAD_CLASIFICACION", 
                "E.INDUSTRIA_ID AS COD_INDUSTRIA",
                "I.INDUSTRIA_DESCRIPCION_ES AS NOM_INDUSTRIA_ES",
                "E.PAIS_ID AS COD_PAIS",
                "P.PAIS_NOMBRE AS NOMBRE_PAIS",
                "C.CIUDAD_ID AS COD_CIUDAD",
                "C.CIUDAD_NOMBRE AS NOMBRE_CIUDAD",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC")

            //Lista catalogos para el tipo de entidad            
            return data;
        } catch (error) {
            return {"success" : false, "error" : error.toString()};
        }

        
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo cod_entidad'};
    }

}

module.exports.recupera_entidad_relacionada_informacion = async (campos) => {

    if((('cod_tipo' in campos) && ('entidad_id' in campos)) || ('token' in campos)){

        if(!!campos.token){
            try {
                const payload = jwt.verify(campos.token, process.env.CLAVE_TOKEN_PUBLICO);
                console.log(payload)
                if(!payload.entidad_id){
                    throw Error()
                }

                const entidad = await azureSqlClient({E:"ENTIDAD"})
                .where('E.ENTIDAD_ID',`${payload.entidad_id}`)
                .first("ENTIDAD_ID", "TIPO_ID")
                if(!entidad){
                    throw Error()
                }

                campos.entidad_id = payload.entidad_id
                campos.cod_tipo = entidad.TIPO_ID
                
              } catch (error) {
                 return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Datos del token invalidos'};
              }
        }


        const entidades_relacionadas = await azureSqlClient({ER:"ENTIDAD_RELACION"})
            .leftJoin({ E1: "ENTIDAD" }, function () {
                this.on( 'E1.ENTIDAD_ID', '=', 'ER.ENTIDAD_ID_1');
            })
            .leftJoin({ E2: "ENTIDAD" }, function () {
                this.on( 'E2.ENTIDAD_ID', '=', 'ER.ENTIDAD_ID_2');
            })
            .leftJoin({ T1: "TIPO" }, function () {
                this.on( 'T1.TIPO_ID', '=', 'E1.TIPO_ID');
            })
            .leftJoin({ T2: "TIPO" }, function () {
                this.on( 'T2.TIPO_ID', '=', 'E2.TIPO_ID');
            })
            .leftJoin({ TR: "TIPO" }, function () {
                this.on( 'ER.TIPO_ID', '=', 'TR.TIPO_ID');
            })
            .where('ER.ENTIDAD_ID_1',`${campos.entidad_id}`)  
            .where('ER.ESTADO_ID', 1)  
            .select(
                "ER.ENTIDAD_ID_2 AS ENTIDAD_ID", 
                "E2.TIPO_ID AS COD_TIPO",
                "ER.TIPO_ID AS COD_TIPO_RELACION",
                "TR.TIPO_DESCRIPCION AS DESCRIPCION_TIPO_RELACION",
            );
    

        for await(let entidad of entidades_relacionadas){
            //Recupera la cabecera de la entidad
            const estructuraConsulta =  azureSqlClient({E:"ENTIDAD"})
            .leftJoin({ TI: "TIPO" }, function () {
                this.on( 'TI.TIPO_ID', '=', 'E.TIPO_ID');
            })
            .leftJoin({ I: "INDUSTRIA" }, function () {
                this.on( 'I.INDUSTRIA_ID', '=', 'E.INDUSTRIA_ID');
            })
            .leftJoin({ P: "PAIS" }, function () {
                this.on( 'P.PAIS_ID', '=', 'E.PAIS_ID');
            })
            .leftJoin({ C: "CIUDAD" }, function () {
                this.on( 'C.CIUDAD_ID', '=', 'E.CIUDAD_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on( 'ENI.ENTIDAD_ID', '=', 'E.ENTIDAD_ID');
                
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID')
            })
            .leftJoin({ MO: "MONEDA" }, function () {
                this.on( 'MO.MONEDA_ID', '=', 'E.MONEDA_ID');
            })
            .leftJoin({ ES: "ESTADO" }, function () {
                this.on( 'ES.ESTADO_ID', '=', 'E.ESTADO_ID');
            });
        
            //Recupera solo el tipo cliente
            estructuraConsulta.where('E.TIPO_ID',entidad.COD_TIPO)
            estructuraConsulta.where('IDE.TIPO_ID',entidad.COD_TIPO)
            estructuraConsulta.where('IDE.IDENTIFICACION_TIPO',"!=",entidad.COD_TIPO)
            estructuraConsulta.where('E.ENTIDAD_ID',`${entidad.ENTIDAD_ID}`)
        
            const data_entidad = await estructuraConsulta.first(
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "E.ENTIDAD_ID",
                "E.ENTIDAD_NOMBRE",
                "E.TIPO_ID AS COD_TIPO",
                "TI.TIPO_DESCRIPCION",
                "E.ENTIDAD_CLASIFICACION", 
                "E.INDUSTRIA_ID AS COD_INDUSTRIA",
                "I.INDUSTRIA_DESCRIPCION_ES AS NOM_INDUSTRIA_ES",
                "E.PAIS_ID AS COD_PAIS",
                "P.PAIS_NOMBRE AS NOMBRE_PAIS",
                "C.CIUDAD_ID AS COD_CIUDAD",
                "C.CIUDAD_NOMBRE AS NOMBRE_CIUDAD",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                "E.ENTIDAD_LIMITE_CREDITO AS LIMITE_CREDITO",
                "E.MONEDA_ID AS COD_MONEDA_CREDITO",
                "E.ENTIDAD_UTILIZACION_CREDITO AS UTILIZACION_CREDITO",
                "MO.MONEDA_DESCRIPCION AS MONEDA_CREDITO_DESC",
                "MO.MONEDA_SIMBOLO AS MONEDA_CREDITO_SIMBOLO",
            );
            // entidad = { ...entidad, ...data_entidad }
            Object.assign(entidad, data_entidad);

            // Recupera nombres para la entidad
            const estructuraConsultaNombres =  azureSqlClient({EN:"ENTIDAD_NOMBRE"})
                .leftJoin({ ENT: "ENTIDAD" }, function () {
                    this.on( 'ENT.ENTIDAD_ID', '=', 'EN.ENTIDAD_ID');
                })
                .leftJoin({ TI: "TIPO" }, function () {
                    this.on( 'TI.TIPO_ID', '=', 'EN.TIPO_ID');
                })
                .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                    this.on( 'ENI.ENTIDAD_ID', '=', 'EN.ENTIDAD_ID');
                })
                .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                    this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
                })
                .leftJoin({ ES: "ESTADO" }, function () {
                    this.on( 'ES.ESTADO_ID', '=', 'EN.ESTADO_ID');
                })
                .leftJoin({ P: "PAIS" }, function () {
                    this.on( 'P.PAIS_ID', '=', 'EN.PAIS_ID');
                })             
                .where('IDE.TIPO_ID',entidad.COD_TIPO)                
                .where('IDE.IDENTIFICACION_TIPO',"!=",entidad.COD_TIPO)
                .where('EN.ENTIDAD_ID',`${entidad.ENTIDAD_ID}`)

            const data_nombres = await estructuraConsultaNombres.select(
                "EN.ENTIDADNOMBRE_ID",
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "ENT.ENTIDAD_NOMBRE",
                "EN.ENTIDAD_ID",                                
                "EN.ENTIDADNOMBRE_NOMBRE",                                
                "EN.TIPO_ID AS COD_TIPO",
                "TI.TIPO_DESCRIPCION",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                "EN.PAIS_ID AS COD_PAIS",
                "P.PAIS_NOMBRE AS NOMBRE_PAIS"
            );
            entidad["DATA_NOMBRES"] = data_nombres
            
            // Data para identificaciones
            const estructuraConsulta_identificaciones =  azureSqlClient({EI:"ENTIDAD_IDENTIFICACION"})
                .leftJoin({ EN: "ENTIDAD" }, function () {
                    this.on('EN.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
                })
                .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                    this.on('ENI.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
                })
                .leftJoin({ IDEF: "IDENTIFICACION" }, function () {
                    this.on('IDEF.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
                })
                .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                    this.on('IDE.IDENTIFICACION_ID', '=', 'EI.IDENTIFICACION_ID');
                })
                .leftJoin({ ES: "ESTADO" }, function () {
                    this.on('ES.ESTADO_ID', '=', 'EI.ESTADO_ID');
                })
                .where('IDEF.IDENTIFICACION_CONFIGURACION',"S")
                .where('IDE.IDENTIFICACION_TIPO',"=",entidad.COD_TIPO)
                .where('IDE.IDENTIFICACION_CONFIGURACION',"=","N")
                .where('EI.ENTIDAD_ID',`${entidad.ENTIDAD_ID}`)

            const data_identificaciones = await estructuraConsulta_identificaciones.select(
                "EI.ENTIDADIDENTIFICACION_ID",                
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "EI.ENTIDAD_ID",               
                "EN.ENTIDAD_NOMBRE",
                "EI.IDENTIFICACION_ID AS COD_IDENTIFICACION",
                "IDE.IDENTIFICACION_DESCRIPCION AS NOM_IDENTIFICACION",
                "EI.ENTIDADIDENTIFICACIO_NUMERO",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                "EI.ENTIDADIDENTIFICACION_FECHA_INICIO",
                "EI.ENTIDADIDENTIFICACION_FECHA_FIN",
                "EI.ENTIDADIDENTIFICACION_RUTA"
            );
            entidad["DATA_IDENTIFICACIONES"] = data_identificaciones

            // Recupera lista de contactos
            const estructuraConsulta_contactos =  azureSqlClient({EC:"ENTIDAD_CONTACTO"})
                .leftJoin({ EN: "ENTIDAD" }, function () {
                    this.on( 'EN.ENTIDAD_ID', '=', 'EC.ENTIDAD_ID');
                })
                .leftJoin({ E: "EMPRESA" }, function () {
                    this.on( 'E.EMPRESA_ID', '=', 'EC.EMPRESA_ID');
                })
                .leftJoin({ CC: "CENTRO_COSTO" }, function () {
                    this.on( 'CC.CENCOS_ID', '=', 'EC.CENCOS_ID');
                })
                .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                    this.on( 'ENI.ENTIDAD_ID', '=', 'EC.ENTIDAD_ID');
                })
                .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                    this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
                })
                .leftJoin({ ES: "ESTADO" }, function () {
                    this.on( 'ES.ESTADO_ID', '=', 'EC.ESTADO_ID');
                })        
                .where('IDE.TIPO_ID',entidad.COD_TIPO)
                .where('IDE.IDENTIFICACION_TIPO',"!=",entidad.COD_TIPO)            
                .where('EC.ENTIDAD_ID',`${entidad.ENTIDAD_ID}`)

            const data_contactos = await estructuraConsulta_contactos.select(
                "EC.ENTIDADCONTACTO_ID",
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "EN.ENTIDAD_NOMBRE",
                "EC.ENTIDAD_ID",
                "EC.EMPRESA_ID AS COD_EMP",
                "EC.CENCOS_ID AS COD_CC",
                "E.EMPRESA_NOMBRE AS NOMBRE_EMP",
                "CC.CENCOD_NOMBRE AS NOMBRE_CC", 
                "EC.ENTIDADCONTACTO_NOMBRE",
                "EC.ENTIDADCONTACTO_EMAIL",
                "EC.ENTIDADCONTACTO_TELEFONO",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                azureSqlClient.raw(`
                    (
                        SELECT ect.ENTDADCONTACTO_ID, ect.TIPO_ID AS COD_TIPO, t.TIPO_DESCRIPCION FROM ENTIDAD_CONTACTO_TIPO ect 
                        LEFT JOIN  TIPO t ON t.TIPO_ID = ect.TIPO_ID 
                        WHERE ect.ENTDADCONTACTO_ID = EC.ENTIDADCONTACTO_ID
                        FOR JSON PATH
                    ) AS data_entidad_contacto_tipo`
                )
            )
            entidad["DATA_CONTACTOS"] = data_contactos

            //Entidad Direcciones
            const estructuraConsultaDirecciones =  azureSqlClient({ED:"ENTIDAD_DIRECCION"})
                .leftJoin({ EN: "ENTIDAD" }, function () {
                    this.on( 'EN.ENTIDAD_ID', '=', 'ED.ENTIDAD_ID');
                })
                .leftJoin({ TI: "TIPO" }, function () {
                    this.on( 'TI.TIPO_ID', '=', 'ED.TIPO_ID');
                })
                .leftJoin({ MU: "MUNICIPIO" }, function () {
                    this.on( 'MU.MUNICIPIO_ID', '=', 'ED.MUNICIPIO_ID');
                })
                .leftJoin({ DD: "DEPARTAMENTO" }, function () {
                    this.on( 'DD.DEPARTAMENTO_ID', '=', 'ED.DEPARTAMENTO_ID');
                })
                .leftJoin({ PA: "PAIS" }, function () {
                    this.on( 'PA.PAIS_ID', '=', 'ED.PAIS_ID');
                })
                .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                    this.on( 'ENI.ENTIDAD_ID', '=', 'ED.ENTIDAD_ID');
                })
                .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                    this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
                })
                .leftJoin({ ES: "ESTADO" }, function () {
                    this.on( 'ES.ESTADO_ID', '=', 'ED.ESTADO_ID');
                })
                .where('IDE.TIPO_ID',entidad.COD_TIPO)
                .where('IDE.IDENTIFICACION_TIPO',"!=",entidad.COD_TIPO)
                .where('ED.ENTIDAD_ID',`${entidad.ENTIDAD_ID}`)

            const data_direcciones = await estructuraConsultaDirecciones.select(
                "ED.ENTIDADDIRECCION_ID",
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "EN.ENTIDAD_NOMBRE",
                "ED.ENTIDAD_ID",                    
                "ED.TIPO_ID AS COD_TIPO",
                "TI.TIPO_DESCRIPCION",
                "ED.ENTIDADDIRECCION_DIRECCION",
                "ED.ENTIDADDIRECCION_ZONA",
                "ED.ENTIDADDIRECCION_KM",
                "ED.MUNICIPIO_ID AS COD_MUNI",
                "MU.MUNICIPIO_NOMBRE AS NOMBRE_MUNI",
                "ED.DEPARTAMENTO_ID AS COD_DEPTO",
                "DD.DEPARTAMENTO_NOMBRE AS NOMBRE_DEPTO",
                "ED.PAIS_ID AS COD_PAIS",
                "PA.PAIS_NOMBRE AS NOMBRE_PAIS",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
            );
            entidad["DATA_DIRECCIONES"] = data_direcciones
        }


            // respuesta de peticiones
        return {
            "success" : true,
            "cod_mensaje" : 1049,
            "data": entidades_relacionadas
            // "data_entidad" : {
            //     ...data_entidad,
            //     "DATA_NOMBRES" : data_nombres,
            //     "DATA_IDENTIFICACIONES" :data_identificaciones,
            //     "DATA_CONTACTOS" : data_contactos,
            //     "DATA_DIRECCIONES" : data_direcciones
            // },
        };



    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar los atributos requeridos'};
    }
    

}

module.exports.test_entidades = async (campos) => {

    const estructuraConsulta =  azureSqlClient({E:"ENTIDAD"})
        .leftJoin({ TI: "TIPO" }, function () {
            this.on( 'TI.TIPO_ID', '=', 'E.TIPO_ID');
        })
        .leftJoin({ I: "INDUSTRIA" }, function () {
            this.on( 'I.INDUSTRIA_ID', '=', 'E.INDUSTRIA_ID');
        })
        .leftJoin({ P: "PAIS" }, function () {
            this.on( 'P.PAIS_ID', '=', 'E.PAIS_ID');
        })
        .leftJoin({ C: "CIUDAD" }, function () {
            this.on( 'C.CIUDAD_ID', '=', 'E.CIUDAD_ID');
        })
        .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
            this.on( 'ENI.ENTIDAD_ID', '=', 'E.ENTIDAD_ID');
            
        })
        .leftJoin({ IDE: "IDENTIFICACION" }, function () {
            this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID')
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'E.ESTADO_ID');
        });

        estructuraConsulta.where('E.ENTIDAD_ID',`${campos.entidad_id}`)
        estructuraConsulta.where('E.TIPO_ID', 3)
        estructuraConsulta.where('IDE.TIPO_ID', 3)
        estructuraConsulta.where('IDE.IDENTIFICACION_TIPO',"!=",3)

        return await estructuraConsulta.select(
            "E.ENTIDAD_ID",
            "E.ENTIDAD_NOMBRE",
            "E.INDUSTRIA_ID AS COD_INDUSTRIA",
            "P.PAIS_CODIGO_2",
            "C.CIUDAD_NOMBRE AS NOMBRE_CIUDAD",
        ).first();
}

module.exports.recupera_datos_facturacion_entidad = async (campos) => {

    if('entidad_id' in campos){
        try {

            //Consultar nit
            const consultaIdentificacion = await azureSqlClient({EI:"ENTIDAD_IDENTIFICACION"})
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on('IDE.IDENTIFICACION_ID', '=', 'EI.IDENTIFICACION_ID');
            })
            .where('EI.ENTIDAD_ID',`${campos.entidad_id}`)
            .where('EI.ESTADO_ID', 1)
            .whereLike('IDE.IDENTIFICACION_DESCRIPCION', '%NIT%')
            .first(
                "EI.ENTIDADIDENTIFICACIO_NUMERO AS CLIENTE_NIT"
            )       
            
            const consultaDireccion = await azureSqlClient({ED:"ENTIDAD_DIRECCION"})
            .where('ED.ENTIDAD_ID',`${campos.entidad_id}`)
            .where('ED.ESTADO_ID', 1)
            .where(function() {
                this.where('ED.TIPO_ID', 11)
                .orWhere('ED.TIPO_ID', 12)
            })
            .first(
                "ED.ENTIDADDIRECCION_DIRECCION AS CLIENTE_DIRECCION"
            ) 

            const consultaNombre = await azureSqlClient({EN:"ENTIDAD_NOMBRE"})
            .where('EN.ENTIDAD_ID',`${campos.entidad_id}`)
            .where('EN.ESTADO_ID', 1)
            .where('EN.TIPO_ID', 13)
            .first(
                "EN.ENTIDADNOMBRE_NOMBRE AS CLIENTE_NOMBRE"
            ) 

            //Lista catalogos para el tipo de entidad            
            return { "success": true, ...consultaIdentificacion, ...consultaDireccion, ...consultaNombre };
        } catch (error) {
            return {"success" : false, "error" : error.toString()};
        }

        
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo cod_entidad'};
    }

}

module.exports.recuperar_datos_ordencompra_entidad =async(campos) => {
    
    if('entidad_id' in campos){
        
        try {
            const consultaNombre = await azureSqlClient({EN: 'ENTIDAD_NOMBRE'})
            .where('EN.ENTIDAD_ID', `${campos.entidad_id}`)
            .where('EN.ESTADO_ID',1)
            .where('EN.TIPO_ID',13)
            .first(
                "EN.ENTIDADNOMBRE_NOMBRE AS PROVEEDOR_NOMBRE"
            );

            // const consultaDireccion = await azureSqliClient({ED: "ENTIDAD_DIRECCION"})
            // .where('ED.ENTIDAD_ID', `${campos.entidad_id}`)
            // .where('ED.ESTADO_ID',1)
            // .where( function() {
            //     this.where('ED.TIPO_ID',11)
            //     .orWhere('ED.TIPO_ID',12)
            // })
            // .first(
            //     "ED.ENTIDADDIRECCION_DIRECCION AS PROVEEDOR_DIRECCION"
            // )

            // const consultaContacto = await azureSqlClient({EI:'ENTIDAD_IDENTIFICACION'})
            
            // .leftJoin({IDE: 'IDENTIFICACION'}, function() {
            //     this.on('IDE.IDENTIFICACION_ID', '=', 'EI.IDENTIFICACION_ID');
            // })
            // .where('EI.ENTIDAD_ID', `${campos.entidad_id}`)
            // .where('EI.ESTADO_ID',1)
            // .whereLike('IDE.IDENTIFICACION_DESCRIPCION', '%NIT%')
            // .first(
            //     "EI.ENTIDADIDENTIFICACIO_NUMERO AS PROVEEDOR_NIT"
            // )

            return {"success" : true, ...consultaNombre, /* ...consultaDireccion, */ /* ...consultaContacto */}

        } catch (error) {
            return {"success": false, "error": error.toString()}
            
        }
    }else{
        return{"success": false, "cod_mensaje": 1048, "mensaje": "Debe enviar el atributo de entidad_id"}
    }
}

module.exports.recupera_entidad_x_cod_cropa = async (campos) => {

    if('cod_cropa' in campos){
        try {
            const consultaIdentificacion = await azureSqlClient({EI:"ENTIDAD_IDENTIFICACION"})
            .whereILike('EI.ENTIDADIDENTIFICACIO_NUMERO',`${campos.cod_cropa.trim()}`)
            .where('EI.IDENTIFICACION_ID', 12)
            .where('EI.ESTADO_ID', 1)
            .first(
                "EI.ENTIDAD_ID"
            )      
            return { "success": true, entidad_id: consultaIdentificacion.ENTIDAD_ID};
        } catch (error) {
            return {"success" : false, "error" : error.toString()};
        }
        
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo cod_entidad'};
    }

}





module.exports.proceso_cli_warning = async(campos) => {

    const filas_procesos = [
        {cod_cliente : 2453 , cli_warning : 'S' }, 
{cod_cliente : 2455 , cli_warning : 'S' }, 
{cod_cliente : 2482 , cli_warning : 'S' }, 
{cod_cliente : 2486 , cli_warning : 'S' }, 
{cod_cliente : 805 , cli_warning : 'S' }, 
{cod_cliente : 852 , cli_warning : 'S' }, 
{cod_cliente : 9465 , cli_warning : 'S' }, 
{cod_cliente : 4154 , cli_warning : 'S' }, 
{cod_cliente : 36 , cli_warning : 'S' }, 
{cod_cliente : 48 , cli_warning : 'S' }, 
{cod_cliente : 5728 , cli_warning : 'S' }, 
{cod_cliente : 5763 , cli_warning : 'S' }, 
{cod_cliente : 5833 , cli_warning : 'S' }, 
{cod_cliente : 5835 , cli_warning : 'S' }, 
{cod_cliente : 2211 , cli_warning : 'S' }, 
{cod_cliente : 4679 , cli_warning : 'S' }, 
{cod_cliente : 3234 , cli_warning : 'S' }, 
{cod_cliente : 3380 , cli_warning : 'S' }, 
{cod_cliente : 3907 , cli_warning : 'S' }, 
{cod_cliente : 5184 , cli_warning : 'S' }, 
{cod_cliente : 5461 , cli_warning : 'S' }, 
{cod_cliente : 3106 , cli_warning : 'S' }, 
{cod_cliente : 2532 , cli_warning : 'S' }, 
{cod_cliente : 2552 , cli_warning : 'S' }, 
{cod_cliente : 4368 , cli_warning : 'S' }, 
{cod_cliente : 3983 , cli_warning : 'S' }, 
{cod_cliente : 5231 , cli_warning : 'S' }, 
{cod_cliente : 3140 , cli_warning : 'S' }, 
{cod_cliente : 4719 , cli_warning : 'S' }, 
{cod_cliente : 4722 , cli_warning : 'S' }, 
{cod_cliente : 5432 , cli_warning : 'S' }, 
{cod_cliente : 2737 , cli_warning : 'S' }, 
{cod_cliente : 2943 , cli_warning : 'S' }, 
{cod_cliente : 3683 , cli_warning : 'S' }, 
{cod_cliente : 2408 , cli_warning : 'S' }, 
{cod_cliente : 2426 , cli_warning : 'S' }, 
{cod_cliente : 4464 , cli_warning : 'S' }, 
{cod_cliente : 4963 , cli_warning : 'S' }, 
{cod_cliente : 4974 , cli_warning : 'S' }, 
{cod_cliente : 5284 , cli_warning : 'S' }, 
{cod_cliente : 3555 , cli_warning : 'S' }, 
{cod_cliente : 974 , cli_warning : 'S' }, 
{cod_cliente : 4352 , cli_warning : 'S' }, 
{cod_cliente : 3090 , cli_warning : 'S' }, 
{cod_cliente : 'SAP01854' , cli_warning : 'S' }, 
{cod_cliente : 3447 , cli_warning : 'S' }, 
{cod_cliente : 526 , cli_warning : 'S' }, 
{cod_cliente : 4574 , cli_warning : 'S' }, 
{cod_cliente : 1569 , cli_warning : 'S' }, 
{cod_cliente : 1593 , cli_warning : 'S' }, 
{cod_cliente : 'H00002' , cli_warning : 'S' }, 
{cod_cliente : 3967 , cli_warning : 'S' }, 
{cod_cliente : 4015 , cli_warning : 'S' }, 
{cod_cliente : 4194 , cli_warning : 'S' }, 
{cod_cliente : 'SAP01950' , cli_warning : 'S' }, 
{cod_cliente : 'SAP01988' , cli_warning : 'S' }, 
{cod_cliente : 325 , cli_warning : 'S' }, 
{cod_cliente : 4508 , cli_warning : 'S' }, 
{cod_cliente : 4530 , cli_warning : 'S' }, 
{cod_cliente : 4614 , cli_warning : 'S' }, 
{cod_cliente : 5449 , cli_warning : 'S' }, 
{cod_cliente : 5479 , cli_warning : 'S' }, 
{cod_cliente : 'T46' , cli_warning : 'S' }, 
{cod_cliente : 3882 , cli_warning : 'S' }, 
{cod_cliente : 597 , cli_warning : 'S' }, 
{cod_cliente : 700 , cli_warning : 'S' }, 
{cod_cliente : 3746 , cli_warning : 'S' }, 
{cod_cliente : 3759 , cli_warning : 'S' }, 
{cod_cliente : 1882 , cli_warning : 'S' }, 
{cod_cliente : 2966 , cli_warning : 'S' }, 
{cod_cliente : 2978 , cli_warning : 'S' }, 
{cod_cliente : 2989 , cli_warning : 'S' }, 
{cod_cliente : 4418 , cli_warning : 'S' }, 
{cod_cliente : 4570 , cli_warning : 'S' }, 
{cod_cliente : 1534 , cli_warning : 'S' }, 
{cod_cliente : 5597 , cli_warning : 'S' }, 
{cod_cliente : 5117 , cli_warning : 'S' }, 
{cod_cliente : 3044 , cli_warning : 'S' }, 
{cod_cliente : 3064 , cli_warning : 'S' }, 
{cod_cliente : 2594 , cli_warning : 'S' }, 
{cod_cliente : 5045 , cli_warning : 'S' }, 
{cod_cliente : 5047 , cli_warning : 'S' }, 
{cod_cliente : 'SAP02203' , cli_warning : 'S' }, 
{cod_cliente : 1315 , cli_warning : 'S' }, 
{cod_cliente : 4208 , cli_warning : 'S' }, 
{cod_cliente : 4166 , cli_warning : 'S' }, 
{cod_cliente : 4171 , cli_warning : 'S' }, 
{cod_cliente : 3551 , cli_warning : 'S' }, 
{cod_cliente : 3399 , cli_warning : 'S' }, 
{cod_cliente : 3407 , cli_warning : 'S' }, 
{cod_cliente : 3411 , cli_warning : 'S' }, 
{cod_cliente : 4797 , cli_warning : 'S' }, 
{cod_cliente : 4846 , cli_warning : 'S' }, 
{cod_cliente : 2115 , cli_warning : 'S' }, 
{cod_cliente : 2127 , cli_warning : 'S' }, 
{cod_cliente : 5514 , cli_warning : 'S' }, 
{cod_cliente : 5570 , cli_warning : 'S' }, 
{cod_cliente : 4453 , cli_warning : 'S' }, 
{cod_cliente : 4885 , cli_warning : 'S' }, 
{cod_cliente : 4909 , cli_warning : 'S' }, 
{cod_cliente : 2713 , cli_warning : 'S' }, 
{cod_cliente : 4717 , cli_warning : 'S' }, 
{cod_cliente : 715 , cli_warning : 'S' }, 
{cod_cliente : 741 , cli_warning : 'S' }, 
{cod_cliente : 4597 , cli_warning : 'S' }, 
{cod_cliente : 4619 , cli_warning : 'S' }, 
{cod_cliente : 5007 , cli_warning : 'S' }, 
{cod_cliente : 5008 , cli_warning : 'S' }, 
{cod_cliente : 4754 , cli_warning : 'S' }, 
{cod_cliente : 4790 , cli_warning : 'S' }, 
{cod_cliente : 'TGU00924' , cli_warning : 'S' }, 
{cod_cliente : 'TGU00951' , cli_warning : 'S' }, 
{cod_cliente : 1738 , cli_warning : 'S' }, 
{cod_cliente : 4643 , cli_warning : 'S' }, 
{cod_cliente : 'SAP00003' , cli_warning : 'S' }, 
{cod_cliente : 4975 , cli_warning : 'S' }, 
{cod_cliente : 7519 , cli_warning : 'S' }, 
{cod_cliente : 7524 , cli_warning : 'S' }, 
{cod_cliente : 7534 , cli_warning : 'S' }, 
{cod_cliente : 2131 , cli_warning : 'S' }, 
{cod_cliente : 4040 , cli_warning : 'S' }, 
{cod_cliente : 4062 , cli_warning : 'S' }, 
{cod_cliente : 3531 , cli_warning : 'S' }, 
{cod_cliente : 3460 , cli_warning : 'S' }, 
{cod_cliente : 3475 , cli_warning : 'S' }, 
{cod_cliente : 4186 , cli_warning : 'S' }, 
{cod_cliente : 4223 , cli_warning : 'S' }, 
{cod_cliente : 3657 , cli_warning : 'S' }, 
{cod_cliente : 5295 , cli_warning : 'S' }, 
{cod_cliente : 1019 , cli_warning : 'S' }, 
{cod_cliente : 1047 , cli_warning : 'S' }, 
{cod_cliente : 2791 , cli_warning : 'S' }, 
{cod_cliente : 2264 , cli_warning : 'S' }, 
{cod_cliente : 296 , cli_warning : 'S' }, 
{cod_cliente : 5933 , cli_warning : 'S' }, 
{cod_cliente : 7372 , cli_warning : 'S' }, 
{cod_cliente : 7374 , cli_warning : 'S' }, 
{cod_cliente : 6645 , cli_warning : 'S' }, 
{cod_cliente : 6610 , cli_warning : 'S' }, 
{cod_cliente : 6612 , cli_warning : 'S' }, 
{cod_cliente : 6664 , cli_warning : 'S' }, 
{cod_cliente : 7697 , cli_warning : 'S' }, 
{cod_cliente : 7711 , cli_warning : 'S' }, 
{cod_cliente : 7718 , cli_warning : 'S' }, 
{cod_cliente : 7720 , cli_warning : 'S' }, 
{cod_cliente : 6926 , cli_warning : 'S' }, 
{cod_cliente : 6989 , cli_warning : 'S' }, 
{cod_cliente : 7688 , cli_warning : 'S' }, 
{cod_cliente : 7698 , cli_warning : 'S' }, 
{cod_cliente : 1667 , cli_warning : 'S' }, 
{cod_cliente : 3105 , cli_warning : 'S' }, 
{cod_cliente : 130 , cli_warning : 'S' }, 
{cod_cliente : 5955 , cli_warning : 'S' }, 
{cod_cliente : 5957 , cli_warning : 'S' }, 
{cod_cliente : 6439 , cli_warning : 'S' }, 
{cod_cliente : 6562 , cli_warning : 'S' }, 
{cod_cliente : 6868 , cli_warning : 'S' }, 
{cod_cliente : 7005 , cli_warning : 'S' }, 
{cod_cliente : 5945 , cli_warning : 'S' }, 
{cod_cliente : 6469 , cli_warning : 'S' }, 
{cod_cliente : 390 , cli_warning : 'S' }, 
{cod_cliente : 6603 , cli_warning : 'S' }, 
{cod_cliente : 1258 , cli_warning : 'S' }, 
{cod_cliente : 7409 , cli_warning : 'S' }, 
{cod_cliente : 7415 , cli_warning : 'S' }, 
{cod_cliente : 7594 , cli_warning : 'S' }, 
{cod_cliente : 7722 , cli_warning : 'S' }, 
{cod_cliente : 7723 , cli_warning : 'S' }, 
{cod_cliente : 7731 , cli_warning : 'S' }, 
{cod_cliente : 7738 , cli_warning : 'S' }, 
{cod_cliente : 3046 , cli_warning : 'S' }, 
{cod_cliente : 4451 , cli_warning : 'S' }, 
{cod_cliente : 6058 , cli_warning : 'S' }, 
{cod_cliente : 6117 , cli_warning : 'S' }, 
{cod_cliente : 4816 , cli_warning : 'S' }, 
{cod_cliente : 1540 , cli_warning : 'S' }, 
{cod_cliente : 6848 , cli_warning : 'S' }, 
{cod_cliente : 2152 , cli_warning : 'S' }, 
{cod_cliente : 6285 , cli_warning : 'S' }, 
{cod_cliente : 6326 , cli_warning : 'S' }, 
{cod_cliente : 3364 , cli_warning : 'S' }, 
{cod_cliente : 6004 , cli_warning : 'S' }, 
{cod_cliente : 7746 , cli_warning : 'S' }, 
{cod_cliente : 7754 , cli_warning : 'S' }, 
{cod_cliente : 7756 , cli_warning : 'S' }, 
{cod_cliente : 7760 , cli_warning : 'S' }, 
{cod_cliente : 7769 , cli_warning : 'S' }, 
{cod_cliente : 7778 , cli_warning : 'S' }, 
{cod_cliente : 7782 , cli_warning : 'S' }, 
{cod_cliente : 7785 , cli_warning : 'S' }, 
{cod_cliente : 6144 , cli_warning : 'S' }, 
{cod_cliente : 6224 , cli_warning : 'S' }, 
{cod_cliente : 6247 , cli_warning : 'S' }, 
{cod_cliente : 6886 , cli_warning : 'S' }, 
{cod_cliente : 95 , cli_warning : 'S' }, 
{cod_cliente : 2365 , cli_warning : 'S' }, 
{cod_cliente : 6622 , cli_warning : 'S' }, 
{cod_cliente : 6759 , cli_warning : 'S' }, 
{cod_cliente : 3726 , cli_warning : 'S' }, 
{cod_cliente : 542 , cli_warning : 'S' }, 
{cod_cliente : 5534 , cli_warning : 'S' }, 
{cod_cliente : 6549 , cli_warning : 'S' }, 
{cod_cliente : 6640 , cli_warning : 'S' }, 
{cod_cliente : 3637 , cli_warning : 'S' }, 
{cod_cliente : 7802 , cli_warning : 'S' }, 
{cod_cliente : 7885 , cli_warning : 'S' }, 
{cod_cliente : 8214 , cli_warning : 'S' }, 
{cod_cliente : 8220 , cli_warning : 'S' }, 
{cod_cliente : 4119 , cli_warning : 'S' }, 
{cod_cliente : 3916 , cli_warning : 'S' }, 
{cod_cliente : 3917 , cli_warning : 'S' }, 
{cod_cliente : 3985 , cli_warning : 'S' }, 
{cod_cliente : 3979 , cli_warning : 'S' }, 
{cod_cliente : 4021 , cli_warning : 'S' }, 
{cod_cliente : 4061 , cli_warning : 'S' }, 
{cod_cliente : 4102 , cli_warning : 'S' }, 
{cod_cliente : 4919 , cli_warning : 'S' }, 
{cod_cliente : 6656 , cli_warning : 'S' }, 
{cod_cliente : 7144 , cli_warning : 'S' }, 
{cod_cliente : 3213 , cli_warning : 'S' }, 
{cod_cliente : 7252 , cli_warning : 'S' }, 
{cod_cliente : 6742 , cli_warning : 'S' }, 
{cod_cliente : 6755 , cli_warning : 'S' }, 
{cod_cliente : 6833 , cli_warning : 'S' }, 
{cod_cliente : 6870 , cli_warning : 'S' }, 
{cod_cliente : 5669 , cli_warning : 'S' }, 
{cod_cliente : 5782 , cli_warning : 'S' }, 
{cod_cliente : 5870 , cli_warning : 'S' }, 
{cod_cliente : 5875 , cli_warning : 'S' }, 
{cod_cliente : 5879 , cli_warning : 'S' }, 
{cod_cliente : 3597 , cli_warning : 'S' }, 
{cod_cliente : 'TGU00435' , cli_warning : 'S' }, 
{cod_cliente : 1414 , cli_warning : 'S' }, 
{cod_cliente : 5204 , cli_warning : 'S' }, 
{cod_cliente : 5368 , cli_warning : 'S' }, 
{cod_cliente : 5579 , cli_warning : 'S' }, 
{cod_cliente : 6466 , cli_warning : 'S' }, 
{cod_cliente : 702 , cli_warning : 'S' }, 
{cod_cliente : 5056 , cli_warning : 'S' }, 
{cod_cliente : 5154 , cli_warning : 'S' }, 
{cod_cliente : 6317 , cli_warning : 'S' }, 
{cod_cliente : 6321 , cli_warning : 'S' }, 
{cod_cliente : 7395 , cli_warning : 'S' }, 
{cod_cliente : 7399 , cli_warning : 'S' }, 
{cod_cliente : 520 , cli_warning : 'S' }, 
{cod_cliente : 2928 , cli_warning : 'S' }, 
{cod_cliente : 5477 , cli_warning : 'S' }, 
{cod_cliente : 6105 , cli_warning : 'S' }, 
{cod_cliente : 4120 , cli_warning : 'S' }, 
{cod_cliente : 5925 , cli_warning : 'S' }, 
{cod_cliente : 6992 , cli_warning : 'S' }, 
{cod_cliente : 6993 , cli_warning : 'S' }, 
{cod_cliente : 6995 , cli_warning : 'S' }, 
{cod_cliente : 7079 , cli_warning : 'S' }, 
{cod_cliente : 7086 , cli_warning : 'S' }, 
{cod_cliente : 2641 , cli_warning : 'S' }, 
{cod_cliente : 9382 , cli_warning : 'S' }, 
{cod_cliente : 6878 , cli_warning : 'S' }, 
{cod_cliente : 6912 , cli_warning : 'S' }, 
{cod_cliente : 1858 , cli_warning : 'S' }, 
{cod_cliente : 2845 , cli_warning : 'S' }, 
{cod_cliente : 'T12' , cli_warning : 'S' }, 
{cod_cliente : 6672 , cli_warning : 'S' }, 
{cod_cliente : 2473 , cli_warning : 'S' }, 
{cod_cliente : 6698 , cli_warning : 'S' }, 
{cod_cliente : 6699 , cli_warning : 'S' }, 
{cod_cliente : 7142 , cli_warning : 'S' }, 
{cod_cliente : 7496 , cli_warning : 'S' }, 
{cod_cliente : 7520 , cli_warning : 'S' }, 
{cod_cliente : 327 , cli_warning : 'S' }, 
{cod_cliente : 7193 , cli_warning : 'S' }, 
{cod_cliente : 2900 , cli_warning : 'S' }, 
{cod_cliente : 1516 , cli_warning : 'S' }, 
{cod_cliente : 7305 , cli_warning : 'S' }, 
{cod_cliente : 7357 , cli_warning : 'S' }, 
{cod_cliente : 5147 , cli_warning : 'S' }, 
{cod_cliente : 6052 , cli_warning : 'S' }, 
{cod_cliente : 6267 , cli_warning : 'S' }, 
{cod_cliente : 2758 , cli_warning : 'S' }, 
{cod_cliente : 'SAP00539' , cli_warning : 'S' }, 
{cod_cliente : 6764 , cli_warning : 'S' }, 
{cod_cliente : 3689 , cli_warning : 'S' }, 
{cod_cliente : 5170 , cli_warning : 'S' }, 
{cod_cliente : 5192 , cli_warning : 'S' }, 
{cod_cliente : 5200 , cli_warning : 'S' }, 
{cod_cliente : 5239 , cli_warning : 'S' }, 
{cod_cliente : 6336 , cli_warning : 'S' }, 
{cod_cliente : 7521 , cli_warning : 'S' }, 
{cod_cliente : 6802 , cli_warning : 'S' }, 
{cod_cliente : 3665 , cli_warning : 'S' }, 
{cod_cliente : 6745 , cli_warning : 'S' }, 
{cod_cliente : 2910 , cli_warning : 'S' }, 
{cod_cliente : 3094 , cli_warning : 'S' }, 
{cod_cliente : 6432 , cli_warning : 'S' }, 
{cod_cliente : 6066 , cli_warning : 'S' }, 
{cod_cliente : 5720 , cli_warning : 'S' }, 
{cod_cliente : 5721 , cli_warning : 'S' }, 
{cod_cliente : 5744 , cli_warning : 'S' }, 
{cod_cliente : 6157 , cli_warning : 'S' }, 
{cod_cliente : 5130 , cli_warning : 'S' }, 
{cod_cliente : 7111 , cli_warning : 'S' }, 
{cod_cliente : 4877 , cli_warning : 'S' }, 
{cod_cliente : 7216 , cli_warning : 'S' }, 
{cod_cliente : 7737 , cli_warning : 'S' }, 
{cod_cliente : 7741 , cli_warning : 'S' }, 
{cod_cliente : 7744 , cli_warning : 'S' }, 
{cod_cliente : 7745 , cli_warning : 'S' }, 
{cod_cliente : 7750 , cli_warning : 'S' }, 
{cod_cliente : 7752 , cli_warning : 'S' }, 
{cod_cliente : 7758 , cli_warning : 'S' }, 
{cod_cliente : 7759 , cli_warning : 'S' }, 
{cod_cliente : 2804 , cli_warning : 'S' }, 
{cod_cliente : 1833 , cli_warning : 'S' }, 
{cod_cliente : 1199 , cli_warning : 'S' }, 
{cod_cliente : 6319 , cli_warning : 'S' }, 
{cod_cliente : 6343 , cli_warning : 'S' }, 
{cod_cliente : 6345 , cli_warning : 'S' }, 
{cod_cliente : 6394 , cli_warning : 'S' }, 
{cod_cliente : 6770 , cli_warning : 'S' }, 
{cod_cliente : 7619 , cli_warning : 'S' }, 
{cod_cliente : 7568 , cli_warning : 'S' }, 
{cod_cliente : 7771 , cli_warning : 'S' }, 
{cod_cliente : 7779 , cli_warning : 'S' }, 
{cod_cliente : 7784 , cli_warning : 'S' }, 
{cod_cliente : 2377 , cli_warning : 'S' }, 
{cod_cliente : 2394 , cli_warning : 'S' }, 
{cod_cliente : 7593 , cli_warning : 'S' }, 
{cod_cliente : 4721 , cli_warning : 'S' }, 
{cod_cliente : 7177 , cli_warning : 'S' }, 
{cod_cliente : 7178 , cli_warning : 'S' }, 
{cod_cliente : 7362 , cli_warning : 'S' }, 
{cod_cliente : 11510 , cli_warning : 'S' }, 
{cod_cliente : 9906 , cli_warning : 'S' }, 
{cod_cliente : 10536 , cli_warning : 'S' }, 
{cod_cliente : 10549 , cli_warning : 'S' }, 
{cod_cliente : 10574 , cli_warning : 'S' }, 
{cod_cliente : 10591 , cli_warning : 'S' }, 
{cod_cliente : 10971 , cli_warning : 'S' }, 
{cod_cliente : 10187 , cli_warning : 'S' }, 
{cod_cliente : 10588 , cli_warning : 'S' }, 
{cod_cliente : 10669 , cli_warning : 'S' }, 
{cod_cliente : 10793 , cli_warning : 'S' }, 
{cod_cliente : 10986 , cli_warning : 'S' }, 
{cod_cliente : 11072 , cli_warning : 'S' }, 
{cod_cliente : 11369 , cli_warning : 'S' }, 
{cod_cliente : 11370 , cli_warning : 'S' }, 
{cod_cliente : 11528 , cli_warning : 'S' }, 
{cod_cliente : 9650 , cli_warning : 'S' }, 
{cod_cliente : 9811 , cli_warning : 'S' }, 
{cod_cliente : 7638 , cli_warning : 'S' }, 
{cod_cliente : 7664 , cli_warning : 'S' }, 
{cod_cliente : 7595 , cli_warning : 'S' }, 
{cod_cliente : 7596 , cli_warning : 'S' }, 
{cod_cliente : 10776 , cli_warning : 'S' }, 
{cod_cliente : 10783 , cli_warning : 'S' }, 
{cod_cliente : 3117 , cli_warning : 'S' }, 
{cod_cliente : 2367 , cli_warning : 'S' }, 
{cod_cliente : 10478 , cli_warning : 'S' }, 
{cod_cliente : 10493 , cli_warning : 'S' }, 
{cod_cliente : 10524 , cli_warning : 'S' }, 
{cod_cliente : 10480 , cli_warning : 'S' }, 
{cod_cliente : 10494 , cli_warning : 'S' }, 
{cod_cliente : 10865 , cli_warning : 'S' }, 
{cod_cliente : 10973 , cli_warning : 'S' }, 
{cod_cliente : 10974 , cli_warning : 'S' }, 
{cod_cliente : 11158 , cli_warning : 'S' }, 
{cod_cliente : 9842 , cli_warning : 'S' }, 
{cod_cliente : 'TGU01330' , cli_warning : 'S' }, 
{cod_cliente : 7721 , cli_warning : 'S' }, 
{cod_cliente : 7727 , cli_warning : 'S' }, 
{cod_cliente : 10943 , cli_warning : 'S' }, 
{cod_cliente : 10944 , cli_warning : 'S' }, 
{cod_cliente : 11185 , cli_warning : 'S' }, 
{cod_cliente : 11473 , cli_warning : 'S' }, 
{cod_cliente : 11068 , cli_warning : 'S' }, 
{cod_cliente : 11235 , cli_warning : 'S' }, 
{cod_cliente : 9974 , cli_warning : 'S' }, 
{cod_cliente : 7734 , cli_warning : 'S' }, 
{cod_cliente : 7354 , cli_warning : 'S' }, 
{cod_cliente : 10440 , cli_warning : 'S' }, 
{cod_cliente : 11673 , cli_warning : 'S' }, 
{cod_cliente : 10430 , cli_warning : 'S' }, 
{cod_cliente : 6467 , cli_warning : 'S' }, 
{cod_cliente : 10666 , cli_warning : 'S' }, 
{cod_cliente : 10667 , cli_warning : 'S' }, 
{cod_cliente : 11262 , cli_warning : 'S' }, 
{cod_cliente : 9927 , cli_warning : 'S' }, 
{cod_cliente : 2798 , cli_warning : 'S' }, 
{cod_cliente : 93 , cli_warning : 'S' }, 
{cod_cliente : 9908 , cli_warning : 'S' }, 
{cod_cliente : 10125 , cli_warning : 'S' }, 
{cod_cliente : 6981 , cli_warning : 'S' }, 
{cod_cliente : 10358 , cli_warning : 'S' }, 
{cod_cliente : 10911 , cli_warning : 'S' }, 
{cod_cliente : 10984 , cli_warning : 'S' }, 
{cod_cliente : 10280 , cli_warning : 'S' }, 
{cod_cliente : 10361 , cli_warning : 'S' }, 
{cod_cliente : 10551 , cli_warning : 'S' }, 
{cod_cliente : 10616 , cli_warning : 'S' }, 
{cod_cliente : 10969 , cli_warning : 'S' }, 
{cod_cliente : 11309 , cli_warning : 'S' }, 
{cod_cliente : 11346 , cli_warning : 'S' }, 
{cod_cliente : 9551 , cli_warning : 'S' }, 
{cod_cliente : 9569 , cli_warning : 'S' }, 
{cod_cliente : 9788 , cli_warning : 'S' }, 
{cod_cliente : 10226 , cli_warning : 'S' }, 
{cod_cliente : 10467 , cli_warning : 'S' }, 
{cod_cliente : 11159 , cli_warning : 'S' }, 
{cod_cliente : 'TGU01154' , cli_warning : 'S' }, 
{cod_cliente : 9770 , cli_warning : 'S' }, 
{cod_cliente : 10917 , cli_warning : 'S' }, 
{cod_cliente : 10918 , cli_warning : 'S' }, 
{cod_cliente : 10919 , cli_warning : 'S' }, 
{cod_cliente : 'SAP01020' , cli_warning : 'S' }, 
{cod_cliente : 1077 , cli_warning : 'S' }, 
{cod_cliente : 9985 , cli_warning : 'S' }, 
{cod_cliente : 10770 , cli_warning : 'S' }, 
{cod_cliente : 10823 , cli_warning : 'S' }, 
{cod_cliente : 11204 , cli_warning : 'S' }, 
{cod_cliente : 11166 , cli_warning : 'S' }, 
{cod_cliente : 11168 , cli_warning : 'S' }, 
{cod_cliente : 11551 , cli_warning : 'S' }, 
{cod_cliente : 11588 , cli_warning : 'S' }, 
{cod_cliente : 10029 , cli_warning : 'S' }, 
{cod_cliente : 10433 , cli_warning : 'S' }, 
{cod_cliente : 10434 , cli_warning : 'S' }, 
{cod_cliente : 10874 , cli_warning : 'S' }, 
{cod_cliente : 11521 , cli_warning : 'S' }, 
{cod_cliente : 11529 , cli_warning : 'S' }, 
{cod_cliente : 9727 , cli_warning : 'S' }, 
{cod_cliente : 11734 , cli_warning : 'S' }, 
{cod_cliente : 9887 , cli_warning : 'S' }, 
{cod_cliente : 10194 , cli_warning : 'S' }, 
{cod_cliente : 6512 , cli_warning : 'S' }, 
{cod_cliente : 6518 , cli_warning : 'S' }, 
{cod_cliente : 9862 , cli_warning : 'S' }, 
{cod_cliente : 9728 , cli_warning : 'S' }, 
{cod_cliente : 10263 , cli_warning : 'S' }, 
{cod_cliente : 10533 , cli_warning : 'S' }, 
{cod_cliente : 10277 , cli_warning : 'S' }, 
{cod_cliente : 10784 , cli_warning : 'S' }, 
{cod_cliente : 10812 , cli_warning : 'S' }, 
{cod_cliente : 10813 , cli_warning : 'S' }, 
{cod_cliente : 6448 , cli_warning : 'S' }, 
{cod_cliente : 10837 , cli_warning : 'S' }, 
{cod_cliente : 10939 , cli_warning : 'S' }, 
{cod_cliente : 10940 , cli_warning : 'S' }, 
{cod_cliente : 10941 , cli_warning : 'S' }, 
{cod_cliente : 10942 , cli_warning : 'S' }, 
{cod_cliente : 1136 , cli_warning : 'S' }, 
{cod_cliente : 9133 , cli_warning : 'S' }, 
{cod_cliente : 8210 , cli_warning : 'S' }, 
{cod_cliente : 10760 , cli_warning : 'S' }, 
{cod_cliente : 11124 , cli_warning : 'S' }, 
{cod_cliente : 9591 , cli_warning : 'S' }, 
{cod_cliente : 11390 , cli_warning : 'S' }, 
{cod_cliente : 11437 , cli_warning : 'S' }, 
{cod_cliente : 11461 , cli_warning : 'S' }, 
{cod_cliente : 2959 , cli_warning : 'S' }, 
{cod_cliente : 1596 , cli_warning : 'S' }, 
{cod_cliente : 10065 , cli_warning : 'S' }, 
{cod_cliente : 10323 , cli_warning : 'S' }, 
{cod_cliente : 10378 , cli_warning : 'S' }, 
{cod_cliente : 10792 , cli_warning : 'S' }, 
{cod_cliente : 10995 , cli_warning : 'S' }, 
{cod_cliente : 11419 , cli_warning : 'S' }, 
{cod_cliente : 8686 , cli_warning : 'S' }, 
{cod_cliente : 8636 , cli_warning : 'S' }, 
{cod_cliente : 9870 , cli_warning : 'S' }, 
{cod_cliente : 9915 , cli_warning : 'S' }, 
{cod_cliente : 10670 , cli_warning : 'S' }, 
{cod_cliente : 10927 , cli_warning : 'S' }, 
{cod_cliente : 11091 , cli_warning : 'S' }, 
{cod_cliente : 11148 , cli_warning : 'S' }, 
{cod_cliente : 9883 , cli_warning : 'S' }, 
{cod_cliente : 5863 , cli_warning : 'S' }, 
{cod_cliente : 5952 , cli_warning : 'S' }, 
{cod_cliente : 2049 , cli_warning : 'S' }, 
{cod_cliente : 11710 , cli_warning : 'S' }, 
{cod_cliente : 11751 , cli_warning : 'S' }, 
{cod_cliente : 10002 , cli_warning : 'S' }, 
{cod_cliente : 10003 , cli_warning : 'S' }, 
{cod_cliente : 6485 , cli_warning : 'S' }, 
{cod_cliente : 2756 , cli_warning : 'S' }, 
{cod_cliente : 10418 , cli_warning : 'S' }, 
{cod_cliente : 10456 , cli_warning : 'S' }, 
{cod_cliente : 10499 , cli_warning : 'S' }, 
{cod_cliente : 10697 , cli_warning : 'S' }, 
{cod_cliente : 11108 , cli_warning : 'S' }, 
{cod_cliente : 9772 , cli_warning : 'S' }, 
{cod_cliente : 10177 , cli_warning : 'S' }, 
{cod_cliente : 10580 , cli_warning : 'S' }, 
{cod_cliente : 11597 , cli_warning : 'S' }, 
{cod_cliente : 11741 , cli_warning : 'S' }, 
{cod_cliente : 3784 , cli_warning : 'S' }, 
{cod_cliente : 10947 , cli_warning : 'S' }, 
{cod_cliente : 10948 , cli_warning : 'S' }, 
{cod_cliente : 11101 , cli_warning : 'S' }, 
{cod_cliente : 10412 , cli_warning : 'S' }, 
{cod_cliente : 10853 , cli_warning : 'S' }, 
{cod_cliente : 10938 , cli_warning : 'S' }, 
{cod_cliente : 11069 , cli_warning : 'S' }, 
{cod_cliente : 11706 , cli_warning : 'S' }, 
{cod_cliente : 10001 , cli_warning : 'S' }, 
{cod_cliente : 10766 , cli_warning : 'S' }, 
{cod_cliente : 10236 , cli_warning : 'S' }, 
{cod_cliente : 10495 , cli_warning : 'S' }, 
{cod_cliente : 10557 , cli_warning : 'S' }, 
{cod_cliente : 10945 , cli_warning : 'S' }, 
{cod_cliente : 10960 , cli_warning : 'S' }, 
{cod_cliente : 10961 , cli_warning : 'S' }, 
{cod_cliente : 10962 , cli_warning : 'S' }, 
{cod_cliente : 10963 , cli_warning : 'S' }, 
{cod_cliente : 10964 , cli_warning : 'S' }, 
{cod_cliente : 10965 , cli_warning : 'S' }, 
{cod_cliente : 10966 , cli_warning : 'S' }, 
{cod_cliente : 9918 , cli_warning : 'S' }, 
{cod_cliente : 10062 , cli_warning : 'S' }, 
{cod_cliente : 10064 , cli_warning : 'S' }, 
{cod_cliente : 6852 , cli_warning : 'S' }, 
{cod_cliente : 6940 , cli_warning : 'S' }, 
{cod_cliente : 11314 , cli_warning : 'S' }, 
{cod_cliente : 10175 , cli_warning : 'S' }, 
{cod_cliente : 10267 , cli_warning : 'S' }, 
{cod_cliente : 10282 , cli_warning : 'S' }, 
{cod_cliente : 10340 , cli_warning : 'S' }, 
{cod_cliente : 11178 , cli_warning : 'S' }, 
{cod_cliente : 11223 , cli_warning : 'S' }, 
{cod_cliente : 9631 , cli_warning : 'S' }, 
{cod_cliente : 10836 , cli_warning : 'S' }, 
{cod_cliente : 10913 , cli_warning : 'S' }, 
{cod_cliente : 11475 , cli_warning : 'S' }, 
{cod_cliente : 9820 , cli_warning : 'S' }, 
{cod_cliente : 3814 , cli_warning : 'S' }, 
{cod_cliente : 9773 , cli_warning : 'S' }, 
{cod_cliente : 9796 , cli_warning : 'S' }, 
{cod_cliente : 1635 , cli_warning : 'S' }, 
{cod_cliente : 10214 , cli_warning : 'S' }, 
{cod_cliente : 10274 , cli_warning : 'S' }, 
{cod_cliente : 10370 , cli_warning : 'S' }, 
{cod_cliente : 10142 , cli_warning : 'S' }, 
{cod_cliente : 10128 , cli_warning : 'S' }, 
{cod_cliente : 10809 , cli_warning : 'S' }, 
{cod_cliente : 6631 , cli_warning : 'S' }, 
{cod_cliente : 6441 , cli_warning : 'S' }, 
{cod_cliente : 9877 , cli_warning : 'S' }, 
{cod_cliente : 9973 , cli_warning : 'S' }, 
{cod_cliente : 10561 , cli_warning : 'S' }, 
{cod_cliente : 10899 , cli_warning : 'S' }, 
{cod_cliente : 11559 , cli_warning : 'S' }, 
{cod_cliente : 11767 , cli_warning : 'S' }, 
{cod_cliente : 11799 , cli_warning : 'S' }, 
{cod_cliente : 11849 , cli_warning : 'S' }, 
{cod_cliente : 11853 , cli_warning : 'S' }, 
{cod_cliente : 6844 , cli_warning : 'S' }, 
{cod_cliente : 9749 , cli_warning : 'S' }, 
{cod_cliente : 9910 , cli_warning : 'S' }, 
{cod_cliente : 6916 , cli_warning : 'S' }, 
{cod_cliente : 10975 , cli_warning : 'S' }, 
{cod_cliente : 10976 , cli_warning : 'S' }, 
{cod_cliente : 10972 , cli_warning : 'S' }, 
{cod_cliente : 11180 , cli_warning : 'S' }, 
{cod_cliente : 11238 , cli_warning : 'S' }, 
{cod_cliente : 11311 , cli_warning : 'S' }, 
{cod_cliente : 10227 , cli_warning : 'S' }, 
{cod_cliente : 10420 , cli_warning : 'S' }, 
{cod_cliente : 7897 , cli_warning : 'S' }, 
{cod_cliente : 7898 , cli_warning : 'S' }, 
{cod_cliente : 8047 , cli_warning : 'S' }, 
{cod_cliente : 8155 , cli_warning : 'S' }, 
{cod_cliente : 7958 , cli_warning : 'S' }, 
{cod_cliente : 9449 , cli_warning : 'S' }, 
{cod_cliente : 9409 , cli_warning : 'S' }, 
{cod_cliente : 9038 , cli_warning : 'S' }, 
{cod_cliente : 9233 , cli_warning : 'S' }, 
{cod_cliente : 7848 , cli_warning : 'S' }, 
{cod_cliente : 7888 , cli_warning : 'S' }, 
{cod_cliente : 7905 , cli_warning : 'S' }, 
{cod_cliente : 7966 , cli_warning : 'S' }, 
{cod_cliente : 8216 , cli_warning : 'S' }, 
{cod_cliente : 4794 , cli_warning : 'S' }, 
{cod_cliente : 10994 , cli_warning : 'S' }, 
{cod_cliente : 7981 , cli_warning : 'S' }, 
{cod_cliente : 8337 , cli_warning : 'S' }, 
{cod_cliente : 8379 , cli_warning : 'S' }, 
{cod_cliente : 7818 , cli_warning : 'S' }, 
{cod_cliente : 7977 , cli_warning : 'S' }, 
{cod_cliente : 8016 , cli_warning : 'S' }, 
{cod_cliente : 9561 , cli_warning : 'S' }, 
{cod_cliente : 9564 , cli_warning : 'S' }, 
{cod_cliente : 9571 , cli_warning : 'S' }, 
{cod_cliente : 9609 , cli_warning : 'S' }, 
{cod_cliente : 5897 , cli_warning : 'S' }, 
{cod_cliente : 7864 , cli_warning : 'S' }, 
{cod_cliente : 7945 , cli_warning : 'S' }, 
{cod_cliente : 8163 , cli_warning : 'S' }, 
{cod_cliente : 10210 , cli_warning : 'S' }, 
{cod_cliente : 11320 , cli_warning : 'S' }, 
{cod_cliente : 11487 , cli_warning : 'S' }, 
{cod_cliente : 11523 , cli_warning : 'S' }, 
{cod_cliente : 8279 , cli_warning : 'S' }, 
{cod_cliente : 8408 , cli_warning : 'S' }, 
{cod_cliente : 8409 , cli_warning : 'S' }, 
{cod_cliente : 8863 , cli_warning : 'S' }, 
{cod_cliente : 9622 , cli_warning : 'S' }, 
{cod_cliente : 8005 , cli_warning : 'S' }, 
{cod_cliente : 238 , cli_warning : 'S' }, 
{cod_cliente : 9033 , cli_warning : 'S' }, 
{cod_cliente : 1178 , cli_warning : 'S' }, 
{cod_cliente : 7840 , cli_warning : 'S' }, 
{cod_cliente : 7894 , cli_warning : 'S' }, 
{cod_cliente : 8546 , cli_warning : 'S' }, 
{cod_cliente : 8584 , cli_warning : 'S' }, 
{cod_cliente : 8591 , cli_warning : 'S' }, 
{cod_cliente : 8596 , cli_warning : 'S' }, 
{cod_cliente : 8605 , cli_warning : 'S' }, 
{cod_cliente : 8627 , cli_warning : 'S' }, 
{cod_cliente : 8631 , cli_warning : 'S' }, 
{cod_cliente : 8919 , cli_warning : 'S' }, 
{cod_cliente : 8079 , cli_warning : 'S' }, 
{cod_cliente : 8158 , cli_warning : 'S' }, 
{cod_cliente : 8165 , cli_warning : 'S' }, 
{cod_cliente : 8575 , cli_warning : 'S' }, 
{cod_cliente : 8630 , cli_warning : 'S' }, 
{cod_cliente : 1330 , cli_warning : 'S' }, 
{cod_cliente : 4976 , cli_warning : 'S' }, 
{cod_cliente : 5233 , cli_warning : 'S' }, 
{cod_cliente : 7962 , cli_warning : 'S' }, 
{cod_cliente : 7984 , cli_warning : 'S' }, 
{cod_cliente : 8193 , cli_warning : 'S' }, 
{cod_cliente : 8323 , cli_warning : 'S' }, 
{cod_cliente : 8406 , cli_warning : 'S' }, 
{cod_cliente : 8673 , cli_warning : 'S' }, 
{cod_cliente : 8690 , cli_warning : 'S' }, 
{cod_cliente : 8710 , cli_warning : 'S' }, 
{cod_cliente : 9064 , cli_warning : 'S' }, 
{cod_cliente : 7841 , cli_warning : 'S' }, 
{cod_cliente : 7930 , cli_warning : 'S' }, 
{cod_cliente : 7965 , cli_warning : 'S' }, 
{cod_cliente : 8084 , cli_warning : 'S' }, 
{cod_cliente : 8236 , cli_warning : 'S' }, 
{cod_cliente : 8388 , cli_warning : 'S' }, 
{cod_cliente : 8187 , cli_warning : 'S' }, 
{cod_cliente : 8515 , cli_warning : 'S' }, 
{cod_cliente : 'SAP00746' , cli_warning : 'S' }, 
{cod_cliente : 7825 , cli_warning : 'S' }, 
{cod_cliente : 7844 , cli_warning : 'S' }, 
{cod_cliente : 7974 , cli_warning : 'S' }, 
{cod_cliente : 1376 , cli_warning : 'S' }, 
{cod_cliente : 7918 , cli_warning : 'S' }, 
{cod_cliente : 8007 , cli_warning : 'S' }, 
{cod_cliente : 8051 , cli_warning : 'S' }, 
{cod_cliente : 8265 , cli_warning : 'S' }, 
{cod_cliente : 2578 , cli_warning : 'S' }, 
{cod_cliente : 9633 , cli_warning : 'S' }, 
{cod_cliente : 9664 , cli_warning : 'S' }, 
{cod_cliente : 3045 , cli_warning : 'S' }, 
{cod_cliente : 2926 , cli_warning : 'S' }, 
{cod_cliente : 4333 , cli_warning : 'S' }, 
{cod_cliente : 7807 , cli_warning : 'S' }, 
{cod_cliente : 7963 , cli_warning : 'S' }, 
{cod_cliente : 8396 , cli_warning : 'S' }, 
{cod_cliente : 3254 , cli_warning : 'S' }, 
{cod_cliente : 3747 , cli_warning : 'S' }, 
{cod_cliente : 3796 , cli_warning : 'S' }, 
{cod_cliente : 7881 , cli_warning : 'S' }, 
{cod_cliente : 8002 , cli_warning : 'S' }, 
{cod_cliente : 8012 , cli_warning : 'S' }, 
{cod_cliente : 8014 , cli_warning : 'S' }, 
{cod_cliente : 8072 , cli_warning : 'S' }, 
{cod_cliente : 8184 , cli_warning : 'S' }, 
{cod_cliente : 8122 , cli_warning : 'S' }, 
{cod_cliente : 7839 , cli_warning : 'S' }, 
{cod_cliente : 7866 , cli_warning : 'S' }, 
{cod_cliente : 9701 , cli_warning : 'S' }, 
{cod_cliente : 8067 , cli_warning : 'S' }, 
{cod_cliente : 8068 , cli_warning : 'S' }, 
{cod_cliente : 8131 , cli_warning : 'S' }, 
{cod_cliente : 8175 , cli_warning : 'S' }, 
{cod_cliente : 8223 , cli_warning : 'S' }, 
{cod_cliente : 4293 , cli_warning : 'S' }, 
{cod_cliente : 8634 , cli_warning : 'S' }, 
{cod_cliente : 3878 , cli_warning : 'S' }, 
{cod_cliente : 7824 , cli_warning : 'S' }, 
{cod_cliente : 7868 , cli_warning : 'S' }, 
{cod_cliente : 8004 , cli_warning : 'S' }, 
{cod_cliente : 8030 , cli_warning : 'S' }, 
{cod_cliente : 1211 , cli_warning : 'S' }, 
{cod_cliente : 8245 , cli_warning : 'S' }, 
{cod_cliente : 8319 , cli_warning : 'S' }, 
{cod_cliente : 8568 , cli_warning : 'S' }, 
{cod_cliente : 8712 , cli_warning : 'S' }, 
{cod_cliente : 8136 , cli_warning : 'S' }, 
{cod_cliente : 7904 , cli_warning : 'S' }, 
{cod_cliente : 8031 , cli_warning : 'S' }, 
{cod_cliente : 8045 , cli_warning : 'S' }, 
{cod_cliente : 8091 , cli_warning : 'S' }, 
{cod_cliente : 8269 , cli_warning : 'S' }, 
{cod_cliente : 8372 , cli_warning : 'S' }, 
{cod_cliente : 8440 , cli_warning : 'S' }, 
{cod_cliente : 9273 , cli_warning : 'S' }, 
{cod_cliente : 7810 , cli_warning : 'S' }, 
{cod_cliente : 8050 , cli_warning : 'S' }, 
{cod_cliente : 5573 , cli_warning : 'S' }, 
{cod_cliente : 5938 , cli_warning : 'S' }, 
{cod_cliente : 9926 , cli_warning : 'S' }, 
{cod_cliente : 8531 , cli_warning : 'S' }, 
{cod_cliente : 8532 , cli_warning : 'S' }, 
{cod_cliente : 7797 , cli_warning : 'S' }, 
{cod_cliente : 8226 , cli_warning : 'S' }, 
{cod_cliente : 8277 , cli_warning : 'S' }, 
{cod_cliente : 8317 , cli_warning : 'S' }, 
{cod_cliente : 8506 , cli_warning : 'S' }, 
{cod_cliente : 1528 , cli_warning : 'S' }, 
{cod_cliente : 7871 , cli_warning : 'S' }, 
{cod_cliente : 7980 , cli_warning : 'S' }, 
{cod_cliente : 61 , cli_warning : 'S' }, 
{cod_cliente : 9715 , cli_warning : 'S' }, 
{cod_cliente : 856 , cli_warning : 'S' }, 
{cod_cliente : 10172 , cli_warning : 'S' }, 
{cod_cliente : 10981 , cli_warning : 'S' }, 
{cod_cliente : 7901 , cli_warning : 'S' }, 
{cod_cliente : 8152 , cli_warning : 'S' }, 
{cod_cliente : 8202 , cli_warning : 'S' }, 
{cod_cliente : 8413 , cli_warning : 'S' }, 
{cod_cliente : 8554 , cli_warning : 'S' }, 
{cod_cliente : 3354 , cli_warning : 'S' }, 
{cod_cliente : 8168 , cli_warning : 'S' }, 
{cod_cliente : 2221 , cli_warning : 'S' }, 
{cod_cliente : 2428 , cli_warning : 'S' }, 
{cod_cliente : 1346 , cli_warning : 'S' }, 
{cod_cliente : 8496 , cli_warning : 'S' }, 
{cod_cliente : 8565 , cli_warning : 'S' }, 
{cod_cliente : 10982 , cli_warning : 'S' }, 
{cod_cliente : 11594 , cli_warning : 'S' }, 
{cod_cliente : 10599 , cli_warning : 'S' }, 
{cod_cliente : 10934 , cli_warning : 'S' }, 
{cod_cliente : 10936 , cli_warning : 'S' }, 
{cod_cliente : 8166 , cli_warning : 'S' }, 
{cod_cliente : 8497 , cli_warning : 'S' }, 
{cod_cliente : 8590 , cli_warning : 'S' }, 
{cod_cliente : 8480 , cli_warning : 'S' }, 
{cod_cliente : 'SAP01042' , cli_warning : 'S' }, 
{cod_cliente : 8164 , cli_warning : 'S' }, 
{cod_cliente : 8221 , cli_warning : 'S' }, 
{cod_cliente : 8222 , cli_warning : 'S' }, 
{cod_cliente : 11396 , cli_warning : 'S' }, 
{cod_cliente : 10180 , cli_warning : 'S' }, 
{cod_cliente : 11095 , cli_warning : 'S' }, 
{cod_cliente : 7899 , cli_warning : 'S' }, 
{cod_cliente : 7994 , cli_warning : 'S' }, 
{cod_cliente : 8201 , cli_warning : 'S' }, 
{cod_cliente : 8386 , cli_warning : 'S' }, 
{cod_cliente : 8614 , cli_warning : 'S' }, 
{cod_cliente : 8787 , cli_warning : 'S' }, 
{cod_cliente : 9015 , cli_warning : 'S' }, 
{cod_cliente : 9174 , cli_warning : 'S' }, 
{cod_cliente : 8167 , cli_warning : 'S' }, 
{cod_cliente : 8361 , cli_warning : 'S' }, 
{cod_cliente : 8454 , cli_warning : 'S' }, 
{cod_cliente : 7544 , cli_warning : 'S' }, 
{cod_cliente : 7757 , cli_warning : 'S' }, 
{cod_cliente : 7761 , cli_warning : 'S' }, 
{cod_cliente : 7773 , cli_warning : 'S' }, 
{cod_cliente : 6937 , cli_warning : 'S' }, 
{cod_cliente : 9547 , cli_warning : 'S' }, 
{cod_cliente : 11109 , cli_warning : 'S' }, 
{cod_cliente : 11549 , cli_warning : 'S' }, 
{cod_cliente : 6295 , cli_warning : 'S' }, 
{cod_cliente : 8135 , cli_warning : 'S' }, 
{cod_cliente : 8156 , cli_warning : 'S' }, 
{cod_cliente : 8294 , cli_warning : 'S' }, 
{cod_cliente : 8314 , cli_warning : 'S' }, 
{cod_cliente : 6402 , cli_warning : 'S' }, 
{cod_cliente : 6212 , cli_warning : 'S' }, 
{cod_cliente : 8438 , cli_warning : 'S' }, 
{cod_cliente : 8439 , cli_warning : 'S' }, 
{cod_cliente : 8456 , cli_warning : 'S' }, 
{cod_cliente : 8328 , cli_warning : 'S' }, 
{cod_cliente : 962 , cli_warning : 'S' }, 
{cod_cliente : 8144 , cli_warning : 'S' }, 
{cod_cliente : 4452 , cli_warning : 'S' }, 
{cod_cliente : 8490 , cli_warning : 'S' }, 
{cod_cliente : 10366 , cli_warning : 'S' }, 
{cod_cliente : 8040 , cli_warning : 'S' }, 
{cod_cliente : 8054 , cli_warning : 'S' }, 
{cod_cliente : 8056 , cli_warning : 'S' }, 
{cod_cliente : 8154 , cli_warning : 'S' }, 
{cod_cliente : 8362 , cli_warning : 'S' }, 
{cod_cliente : 8397 , cli_warning : 'S' }, 
{cod_cliente : 8479 , cli_warning : 'S' }, 
{cod_cliente : 8536 , cli_warning : 'S' }, 
{cod_cliente : 8571 , cli_warning : 'S' }, 
{cod_cliente : 9043 , cli_warning : 'S' }, 
{cod_cliente : 8008 , cli_warning : 'S' }, 
{cod_cliente : 8157 , cli_warning : 'S' }, 
{cod_cliente : 8266 , cli_warning : 'S' }, 
{cod_cliente : 8444 , cli_warning : 'S' }, 
{cod_cliente : 8880 , cli_warning : 'S' }, 
{cod_cliente : 9116 , cli_warning : 'S' }, 
{cod_cliente : 9167 , cli_warning : 'S' }, 
{cod_cliente : 7875 , cli_warning : 'S' }, 
{cod_cliente : 7922 , cli_warning : 'S' }, 
{cod_cliente : 'TGU01094' , cli_warning : 'S' }, 
{cod_cliente : 11641 , cli_warning : 'S' }, 
{cod_cliente : 11660 , cli_warning : 'S' }, 
{cod_cliente : 11672 , cli_warning : 'S' }, 
{cod_cliente : 10021 , cli_warning : 'S' }, 
{cod_cliente : 10148 , cli_warning : 'S' }, 
{cod_cliente : 10200 , cli_warning : 'S' }, 
{cod_cliente : 8052 , cli_warning : 'S' }, 
{cod_cliente : 869 , cli_warning : 'S' }, 
{cod_cliente : 7865 , cli_warning : 'S' }, 
{cod_cliente : 8120 , cli_warning : 'S' }, 
{cod_cliente : 8484 , cli_warning : 'S' }, 
{cod_cliente : 8588 , cli_warning : 'S' }, 
{cod_cliente : 4540 , cli_warning : 'S' }, 
{cod_cliente : 9472 , cli_warning : 'S' }, 
{cod_cliente : 6145 , cli_warning : 'S' }, 
{cod_cliente : 6178 , cli_warning : 'S' }, 
{cod_cliente : 7960 , cli_warning : 'S' }, 
{cod_cliente : 8488 , cli_warning : 'S' }, 
{cod_cliente : 8703 , cli_warning : 'S' }, 
{cod_cliente : 9950 , cli_warning : 'S' }, 
{cod_cliente : 10239 , cli_warning : 'S' }, 
{cod_cliente : 10484 , cli_warning : 'S' }, 
{cod_cliente : 11583 , cli_warning : 'S' }, 
{cod_cliente : 8763 , cli_warning : 'S' }, 
{cod_cliente : 8853 , cli_warning : 'S' }, 
{cod_cliente : 9220 , cli_warning : 'S' }, 
{cod_cliente : 7804 , cli_warning : 'S' }, 
{cod_cliente : 7863 , cli_warning : 'S' }, 
{cod_cliente : 8042 , cli_warning : 'S' }, 
{cod_cliente : 9482 , cli_warning : 'S' }, 
{cod_cliente : 9505 , cli_warning : 'S' }, 
{cod_cliente : 9533 , cli_warning : 'S' }, 
{cod_cliente : 9117 , cli_warning : 'S' }, 
{cod_cliente : 2783 , cli_warning : 'S' }, 
{cod_cliente : 7820 , cli_warning : 'S' }, 
{cod_cliente : 8146 , cli_warning : 'S' }, 
{cod_cliente : 8358 , cli_warning : 'S' }, 
{cod_cliente : 8468 , cli_warning : 'S' }, 
{cod_cliente : 8527 , cli_warning : 'S' }, 
{cod_cliente : 8823 , cli_warning : 'S' }, 
{cod_cliente : 11602 , cli_warning : 'S' }, 
{cod_cliente : 7748 , cli_warning : 'S' }, 
{cod_cliente : 7725 , cli_warning : 'S' }, 
{cod_cliente : 8326 , cli_warning : 'S' }, 
{cod_cliente : 8195 , cli_warning : 'S' }, 
{cod_cliente : 8498 , cli_warning : 'S' }, 
{cod_cliente : 8508 , cli_warning : 'S' }, 
{cod_cliente : 8519 , cli_warning : 'S' }, 
{cod_cliente : 8585 , cli_warning : 'S' }, 
{cod_cliente : 8615 , cli_warning : 'S' }, 
{cod_cliente : 8616 , cli_warning : 'S' }, 
{cod_cliente : 8695 , cli_warning : 'S' }, 
{cod_cliente : 8700 , cli_warning : 'S' }, 
{cod_cliente : 7817 , cli_warning : 'S' }, 
{cod_cliente : 8001 , cli_warning : 'S' }, 
{cod_cliente : 8026 , cli_warning : 'S' }, 
{cod_cliente : 9153 , cli_warning : 'S' }, 
{cod_cliente : 7799 , cli_warning : 'S' }, 
{cod_cliente : 8006 , cli_warning : 'S' }, 
{cod_cliente : 8022 , cli_warning : 'S' }, 
{cod_cliente : 8104 , cli_warning : 'S' }, 
{cod_cliente : 8111 , cli_warning : 'S' }, 
{cod_cliente : 8283 , cli_warning : 'S' }, 
{cod_cliente : 8598 , cli_warning : 'S' }, 
{cod_cliente : 7800 , cli_warning : 'S' }, 
{cod_cliente : 7816 , cli_warning : 'S' }, 
{cod_cliente : 8235 , cli_warning : 'S' }, 
{cod_cliente : 8582 , cli_warning : 'S' }, 
{cod_cliente : 8659 , cli_warning : 'S' }, 
{cod_cliente : 8660 , cli_warning : 'S' }, 
{cod_cliente : 8966 , cli_warning : 'S' }, 
{cod_cliente : 8967 , cli_warning : 'S' }, 
{cod_cliente : 7803 , cli_warning : 'S' }, 
{cod_cliente : 10357 , cli_warning : 'S' }, 
{cod_cliente : 10978 , cli_warning : 'S' }, 
{cod_cliente : 10979 , cli_warning : 'S' }, 
{cod_cliente : 11009 , cli_warning : 'S' }, 
{cod_cliente : 8325 , cli_warning : 'S' }, 
{cod_cliente : 8572 , cli_warning : 'S' }, 
{cod_cliente : 8610 , cli_warning : 'S' }, 
{cod_cliente : 11928 , cli_warning : 'S' }, 
{cod_cliente : 8485 , cli_warning : 'S' }, 
{cod_cliente : 8540 , cli_warning : 'S' }, 
{cod_cliente : 9196 , cli_warning : 'S' }, 
{cod_cliente : 5956 , cli_warning : 'S' }, 
{cod_cliente : 6383 , cli_warning : 'S' }, 
{cod_cliente : 16845 , cli_warning : 'S' }, 
{cod_cliente : 17091 , cli_warning : 'S' }, 
{cod_cliente : 17006 , cli_warning : 'S' }, 
{cod_cliente : 649 , cli_warning : 'S' }, 
{cod_cliente : 6237 , cli_warning : 'S' }, 
{cod_cliente : 5309 , cli_warning : 'S' }, 
{cod_cliente : 3996 , cli_warning : 'S' }, 
{cod_cliente : 3240 , cli_warning : 'S' }, 
{cod_cliente : 8826 , cli_warning : 'S' }, 
{cod_cliente : 8039 , cli_warning : 'S' }, 
{cod_cliente : 8252 , cli_warning : 'S' }, 
{cod_cliente : 9055 , cli_warning : 'S' }, 
{cod_cliente : 9129 , cli_warning : 'S' }, 
{cod_cliente : 7939 , cli_warning : 'S' }, 
{cod_cliente : 8063 , cli_warning : 'S' }, 
{cod_cliente : 8260 , cli_warning : 'S' }, 
{cod_cliente : 2588 , cli_warning : 'S' }, 
{cod_cliente : 17114 , cli_warning : 'S' }, 
{cod_cliente : 3815 , cli_warning : 'S' }, 
{cod_cliente : 2020 , cli_warning : 'S' }, 
{cod_cliente : 5503 , cli_warning : 'S' }, 
{cod_cliente : 1756 , cli_warning : 'S' }, 
{cod_cliente : 5961 , cli_warning : 'S' }, 
{cod_cliente : 7927 , cli_warning : 'S' }, 
{cod_cliente : 7967 , cli_warning : 'S' }, 
{cod_cliente : 8134 , cli_warning : 'S' }, 
{cod_cliente : 8145 , cli_warning : 'S' }, 
{cod_cliente : 8209 , cli_warning : 'S' }, 
{cod_cliente : 8301 , cli_warning : 'S' }, 
{cod_cliente : 17067 , cli_warning : 'S' }, 
{cod_cliente : 8683 , cli_warning : 'S' }, 
{cod_cliente : 8684 , cli_warning : 'S' }, 
{cod_cliente : 7853 , cli_warning : 'S' }, 
{cod_cliente : 8000 , cli_warning : 'S' }, 
{cod_cliente : 8071 , cli_warning : 'S' }, 
{cod_cliente : 8332 , cli_warning : 'S' }, 
{cod_cliente : 8537 , cli_warning : 'S' }, 
{cod_cliente : 9430 , cli_warning : 'S' }, 
{cod_cliente : 8833 , cli_warning : 'S' }, 
{cod_cliente : 8865 , cli_warning : 'S' }, 
{cod_cliente : 8879 , cli_warning : 'S' }, 
{cod_cliente : 8888 , cli_warning : 'S' }, 
{cod_cliente : 13943 , cli_warning : 'S' }, 
{cod_cliente : 7870 , cli_warning : 'S' }, 
{cod_cliente : 9306 , cli_warning : 'S' }, 
{cod_cliente : 4052 , cli_warning : 'S' }, 
{cod_cliente : 5819 , cli_warning : 'S' }, 
{cod_cliente : 16856 , cli_warning : 'S' }, 
{cod_cliente : 16887 , cli_warning : 'S' }, 
{cod_cliente : 12445 , cli_warning : 'S' }, 
{cod_cliente : 8003 , cli_warning : 'S' }, 
{cod_cliente : 8160 , cli_warning : 'S' }, 
{cod_cliente : 8264 , cli_warning : 'S' }, 
{cod_cliente : 4069 , cli_warning : 'S' }, 
{cod_cliente : 7874 , cli_warning : 'S' }, 
{cod_cliente : 7938 , cli_warning : 'S' }, 
{cod_cliente : 16866 , cli_warning : 'S' }, 
{cod_cliente : 17022 , cli_warning : 'S' }, 
{cod_cliente : 17089 , cli_warning : 'S' }, 
{cod_cliente : 7995 , cli_warning : 'S' }, 
{cod_cliente : 8499 , cli_warning : 'S' }, 
{cod_cliente : 8545 , cli_warning : 'S' }, 
{cod_cliente : 8581 , cli_warning : 'S' }, 
{cod_cliente : 7860 , cli_warning : 'S' }, 
{cod_cliente : 8106 , cli_warning : 'S' }, 
{cod_cliente : 8180 , cli_warning : 'S' }, 
{cod_cliente : 8239 , cli_warning : 'S' }, 
{cod_cliente : 8618 , cli_warning : 'S' }, 
{cod_cliente : 8619 , cli_warning : 'S' }, 
{cod_cliente : 8620 , cli_warning : 'S' }, 
{cod_cliente : 9034 , cli_warning : 'S' }, 
{cod_cliente : 16823 , cli_warning : 'S' }, 
{cod_cliente : 16917 , cli_warning : 'S' }, 
{cod_cliente : 8153 , cli_warning : 'S' }, 
{cod_cliente : 8272 , cli_warning : 'S' }, 
{cod_cliente : 8129 , cli_warning : 'S' }, 
{cod_cliente : 8207 , cli_warning : 'S' }, 
{cod_cliente : 7968 , cli_warning : 'S' }, 
{cod_cliente : 7969 , cli_warning : 'S' }, 
{cod_cliente : 7793 , cli_warning : 'S' }, 
{cod_cliente : 7831 , cli_warning : 'S' }, 
{cod_cliente : 8038 , cli_warning : 'S' }, 
{cod_cliente : 8117 , cli_warning : 'S' }, 
{cod_cliente : 8446 , cli_warning : 'S' }, 
{cod_cliente : 17207 , cli_warning : 'S' }, 
{cod_cliente : 8259 , cli_warning : 'S' }, 
{cod_cliente : 8307 , cli_warning : 'S' }, 
{cod_cliente : 8617 , cli_warning : 'S' }, 
{cod_cliente : 8635 , cli_warning : 'S' }, 
{cod_cliente : 1919 , cli_warning : 'S' }, 
{cod_cliente : 7819 , cli_warning : 'S' }, 
{cod_cliente : 'T22' , cli_warning : 'S' }, 
{cod_cliente : 8290 , cli_warning : 'S' }, 
{cod_cliente : 8324 , cli_warning : 'S' }, 
{cod_cliente : 8339 , cli_warning : 'S' }, 
{cod_cliente : 17073 , cli_warning : 'S' }, 
{cod_cliente : 8428 , cli_warning : 'S' }, 
{cod_cliente : 8429 , cli_warning : 'S' }, 
{cod_cliente : 8065 , cli_warning : 'S' }, 
{cod_cliente : 9349 , cli_warning : 'S' }, 
{cod_cliente : 2956 , cli_warning : 'S' }, 
{cod_cliente : 2998 , cli_warning : 'S' }, 
{cod_cliente : 16915 , cli_warning : 'S' }, 
{cod_cliente : 3101 , cli_warning : 'S' }, 
{cod_cliente : 7884 , cli_warning : 'S' }, 
{cod_cliente : 8292 , cli_warning : 'S' }, 
{cod_cliente : 8355 , cli_warning : 'S' }, 
{cod_cliente : 8970 , cli_warning : 'S' }, 
{cod_cliente : 2523 , cli_warning : 'S' }, 
{cod_cliente : 2556 , cli_warning : 'S' }, 
{cod_cliente : 7931 , cli_warning : 'S' }, 
{cod_cliente : 8053 , cli_warning : 'S' }, 
{cod_cliente : 8273 , cli_warning : 'S' }, 
{cod_cliente : 8732 , cli_warning : 'S' }, 
{cod_cliente : 8969 , cli_warning : 'S' }, 
{cod_cliente : 9094 , cli_warning : 'S' }, 
{cod_cliente : 9275 , cli_warning : 'S' }, 
{cod_cliente : 9302 , cli_warning : 'S' }, 
{cod_cliente : 17076 , cli_warning : 'S' }, 
{cod_cliente : 16516 , cli_warning : 'S' }, 
{cod_cliente : 9356 , cli_warning : 'S' }, 
{cod_cliente : 7859 , cli_warning : 'S' }, 
{cod_cliente : 7908 , cli_warning : 'S' }, 
{cod_cliente : 1821 , cli_warning : 'S' }, 
{cod_cliente : 8366 , cli_warning : 'S' }, 
{cod_cliente : 8458 , cli_warning : 'S' }, 
{cod_cliente : 7902 , cli_warning : 'S' }, 
{cod_cliente : 7997 , cli_warning : 'S' }, 
{cod_cliente : 17016 , cli_warning : 'S' }, 
{cod_cliente : 17143 , cli_warning : 'S' }, 
{cod_cliente : 16890 , cli_warning : 'S' }, 
{cod_cliente : 17615 , cli_warning : 'S' }, 
{cod_cliente : 17748 , cli_warning : 'S' }, 
{cod_cliente : 17789 , cli_warning : 'S' }, 
{cod_cliente : 17793 , cli_warning : 'S' }, 
{cod_cliente : 17808 , cli_warning : 'S' }, 
{cod_cliente : 17830 , cli_warning : 'S' }, 
{cod_cliente : 17777 , cli_warning : 'S' }, 
{cod_cliente : 17918 , cli_warning : 'S' }, 
{cod_cliente : 11948 , cli_warning : 'S' }, 
{cod_cliente : 17949 , cli_warning : 'S' }, 
{cod_cliente : 17221 , cli_warning : 'S' }, 
{cod_cliente : 17230 , cli_warning : 'S' }, 
{cod_cliente : 17268 , cli_warning : 'S' }, 
{cod_cliente : 17276 , cli_warning : 'S' }, 
{cod_cliente : 17290 , cli_warning : 'S' }, 
{cod_cliente : 17295 , cli_warning : 'S' }, 
{cod_cliente : 14417 , cli_warning : 'S' }, 
{cod_cliente : 17412 , cli_warning : 'S' }, 
{cod_cliente : 17425 , cli_warning : 'S' }, 
{cod_cliente : 11954 , cli_warning : 'S' }, 
{cod_cliente : 17477 , cli_warning : 'S' }, 
{cod_cliente : 14238 , cli_warning : 'S' }, 
{cod_cliente : 12676 , cli_warning : 'S' }, 
{cod_cliente : 17540 , cli_warning : 'S' }, 
{cod_cliente : 13502 , cli_warning : 'S' }, 
{cod_cliente : 14443 , cli_warning : 'S' }, 
{cod_cliente : 13754 , cli_warning : 'S' }, 
{cod_cliente : 17593 , cli_warning : 'S' }, 
{cod_cliente : 17595 , cli_warning : 'S' }, 
{cod_cliente : 11944 , cli_warning : 'S' }, 
{cod_cliente : 17609 , cli_warning : 'S' }, 
{cod_cliente : 17674 , cli_warning : 'S' }, 
{cod_cliente : 18612 , cli_warning : 'S' }, 
{cod_cliente : 19800 , cli_warning : 'S' }, 
{cod_cliente : 19801 , cli_warning : 'S' }, 
{cod_cliente : 19802 , cli_warning : 'S' }, 
{cod_cliente : 19803 , cli_warning : 'S' }, 
{cod_cliente : 19922 , cli_warning : 'S' }, 
{cod_cliente : 20533 , cli_warning : 'S' }, 
{cod_cliente : 18070 , cli_warning : 'S' }, 
{cod_cliente : 19633 , cli_warning : 'S' }, 
{cod_cliente : 19392 , cli_warning : 'S' }, 
{cod_cliente : 20771 , cli_warning : 'S' }, 
{cod_cliente : 18672 , cli_warning : 'S' }, 
{cod_cliente : 19488 , cli_warning : 'S' }, 
{cod_cliente : 18293 , cli_warning : 'S' }, 
{cod_cliente : 18347 , cli_warning : 'S' }, 
{cod_cliente : 18348 , cli_warning : 'S' }, 
{cod_cliente : 19055 , cli_warning : 'S' }, 
{cod_cliente : 19349 , cli_warning : 'S' }, 
{cod_cliente : 18971 , cli_warning : 'S' }, 
{cod_cliente : 20122 , cli_warning : 'S' }, 
{cod_cliente : 20088 , cli_warning : 'S' }, 
{cod_cliente : 17981 , cli_warning : 'S' }, 
{cod_cliente : 19320 , cli_warning : 'S' }, 
{cod_cliente : 19527 , cli_warning : 'S' }, 
{cod_cliente : 18288 , cli_warning : 'S' }, 
{cod_cliente : 18289 , cli_warning : 'S' }, 
{cod_cliente : 18649 , cli_warning : 'S' }, 
{cod_cliente : 18873 , cli_warning : 'S' }, 
{cod_cliente : 18437 , cli_warning : 'S' }, 
{cod_cliente : 18738 , cli_warning : 'S' }, 
{cod_cliente : 19452 , cli_warning : 'S' }, 
{cod_cliente : 20810 , cli_warning : 'S' }, 
{cod_cliente : 18580 , cli_warning : 'S' }, 
{cod_cliente : 18833 , cli_warning : 'S' }, 
{cod_cliente : 19064 , cli_warning : 'S' }, 
{cod_cliente : 20046 , cli_warning : 'S' }, 
{cod_cliente : 19658 , cli_warning : 'S' }, 
{cod_cliente : 18690 , cli_warning : 'S' }, 
{cod_cliente : 18779 , cli_warning : 'S' }, 
{cod_cliente : 19071 , cli_warning : 'S' }, 
{cod_cliente : 19657 , cli_warning : 'S' }, 
{cod_cliente : 18756 , cli_warning : 'S' }, 
{cod_cliente : 19246 , cli_warning : 'S' }, 
{cod_cliente : 18735 , cli_warning : 'S' }, 
{cod_cliente : 18777 , cli_warning : 'S' }, 
{cod_cliente : 18387 , cli_warning : 'S' }, 
{cod_cliente : 18510 , cli_warning : 'S' }, 
{cod_cliente : 18806 , cli_warning : 'S' }, 
{cod_cliente : 18750 , cli_warning : 'S' }, 
{cod_cliente : 19079 , cli_warning : 'S' }, 
{cod_cliente : 19474 , cli_warning : 'S' }, 
{cod_cliente : 20757 , cli_warning : 'S' }, 
{cod_cliente : 18416 , cli_warning : 'S' }, 
{cod_cliente : 18636 , cli_warning : 'S' }, 
{cod_cliente : 18789 , cli_warning : 'S' }, 
{cod_cliente : 20718 , cli_warning : 'S' }, 
{cod_cliente : 18632 , cli_warning : 'S' }, 
{cod_cliente : 18739 , cli_warning : 'S' }, 
{cod_cliente : 18740 , cli_warning : 'S' }, 
{cod_cliente : 18980 , cli_warning : 'S' }, 
{cod_cliente : 18674 , cli_warning : 'S' }, 
{cod_cliente : 18247 , cli_warning : 'S' }, 
{cod_cliente : 18407 , cli_warning : 'S' }, 
{cod_cliente : 18630 , cli_warning : 'S' }, 
{cod_cliente : 19216 , cli_warning : 'S' }, 
{cod_cliente : 20548 , cli_warning : 'S' }, 
{cod_cliente : 18061 , cli_warning : 'S' }, 
{cod_cliente : 18205 , cli_warning : 'S' }, 
{cod_cliente : 18540 , cli_warning : 'S' }, 
{cod_cliente : 19181 , cli_warning : 'S' }, 
{cod_cliente : 18208 , cli_warning : 'S' }, 
{cod_cliente : 20228 , cli_warning : 'S' }, 
{cod_cliente : 20754 , cli_warning : 'S' }, 
{cod_cliente : 18446 , cli_warning : 'S' }, 
{cod_cliente : 18520 , cli_warning : 'S' }, 
{cod_cliente : 19195 , cli_warning : 'S' }, 
{cod_cliente : 20216 , cli_warning : 'S' }, 
{cod_cliente : 20333 , cli_warning : 'S' }, 
{cod_cliente : 18597 , cli_warning : 'S' }, 
{cod_cliente : 18706 , cli_warning : 'S' }, 
{cod_cliente : 19082 , cli_warning : 'S' }, 
{cod_cliente : 20295 , cli_warning : 'S' }, 
{cod_cliente : 18303 , cli_warning : 'S' }, 
{cod_cliente : 18729 , cli_warning : 'S' }, 
{cod_cliente : 18337 , cli_warning : 'S' }, 
{cod_cliente : 18466 , cli_warning : 'S' }, 
{cod_cliente : 19991 , cli_warning : 'S' }, 
{cod_cliente : 18209 , cli_warning : 'S' }, 
{cod_cliente : 18479 , cli_warning : 'S' }, 
{cod_cliente : 18480 , cli_warning : 'S' }, 
{cod_cliente : 19150 , cli_warning : 'S' }, 
{cod_cliente : 19183 , cli_warning : 'S' }, 
{cod_cliente : 18225 , cli_warning : 'S' }, 
{cod_cliente : 18578 , cli_warning : 'S' }, 
{cod_cliente : 19424 , cli_warning : 'S' }, 
{cod_cliente : 19256 , cli_warning : 'S' }, 
{cod_cliente : 19257 , cli_warning : 'S' }, 
{cod_cliente : 20618 , cli_warning : 'S' }, 
{cod_cliente : 18966 , cli_warning : 'S' }, 
{cod_cliente : 18588 , cli_warning : 'S' }, 
{cod_cliente : 18227 , cli_warning : 'S' }, 
{cod_cliente : 18512 , cli_warning : 'S' }, 
{cod_cliente : 19914 , cli_warning : 'S' }, 
{cod_cliente : 20185 , cli_warning : 'S' }, 
{cod_cliente : 20427 , cli_warning : 'S' }, 
{cod_cliente : 17979 , cli_warning : 'S' }, 
{cod_cliente : 18113 , cli_warning : 'S' }, 
{cod_cliente : 18114 , cli_warning : 'S' }, 
{cod_cliente : 18482 , cli_warning : 'S' }, 
{cod_cliente : 19300 , cli_warning : 'S' }, 
{cod_cliente : 18978 , cli_warning : 'S' }, 
{cod_cliente : 19277 , cli_warning : 'S' }, 
{cod_cliente : 20325 , cli_warning : 'S' }, 
{cod_cliente : 20585 , cli_warning : 'S' }, 
{cod_cliente : 19739 , cli_warning : 'S' }, 
{cod_cliente : 18298 , cli_warning : 'S' }, 
{cod_cliente : 19236 , cli_warning : 'S' }, 
{cod_cliente : 19267 , cli_warning : 'S' }, 
{cod_cliente : 19272 , cli_warning : 'S' }, 
{cod_cliente : 20422 , cli_warning : 'S' }, 
{cod_cliente : 20475 , cli_warning : 'S' }, 
{cod_cliente : 18214 , cli_warning : 'S' }, 
{cod_cliente : 18230 , cli_warning : 'S' }, 
{cod_cliente : 18260 , cli_warning : 'S' }, 
{cod_cliente : 18823 , cli_warning : 'S' }, 
{cod_cliente : 18866 , cli_warning : 'S' }, 
{cod_cliente : 19934 , cli_warning : 'S' }, 
{cod_cliente : 19935 , cli_warning : 'S' }, 
{cod_cliente : 18127 , cli_warning : 'S' }, 
{cod_cliente : 18776 , cli_warning : 'S' }, 
{cod_cliente : 18029 , cli_warning : 'S' }, 
{cod_cliente : 18168 , cli_warning : 'S' }, 
{cod_cliente : 18189 , cli_warning : 'S' }, 
{cod_cliente : 18253 , cli_warning : 'S' }, 
{cod_cliente : 18178 , cli_warning : 'S' }, 
{cod_cliente : 19057 , cli_warning : 'S' }, 
{cod_cliente : 19360 , cli_warning : 'S' }, 
{cod_cliente : 19644 , cli_warning : 'S' }, 
{cod_cliente : 19768 , cli_warning : 'S' }, 
{cod_cliente : 17995 , cli_warning : 'S' }, 
{cod_cliente : 18381 , cli_warning : 'S' }, 
{cod_cliente : 19759 , cli_warning : 'S' }, 
{cod_cliente : 18300 , cli_warning : 'S' }, 
{cod_cliente : 19872 , cli_warning : 'S' }, 
{cod_cliente : 19873 , cli_warning : 'S' }, 
{cod_cliente : 20656 , cli_warning : 'S' }, 
{cod_cliente : 18181 , cli_warning : 'S' }, 
{cod_cliente : 18816 , cli_warning : 'S' }, 
{cod_cliente : 18817 , cli_warning : 'S' }, 
{cod_cliente : 20187 , cli_warning : 'S' }, 
{cod_cliente : 19829 , cli_warning : 'S' }, 
{cod_cliente : 18151 , cli_warning : 'S' }, 
{cod_cliente : 19372 , cli_warning : 'S' }, 
{cod_cliente : 19206 , cli_warning : 'S' }, 
{cod_cliente : 20745 , cli_warning : 'S' }, 
{cod_cliente : 17974 , cli_warning : 'S' }, 
{cod_cliente : 18157 , cli_warning : 'S' }, 
{cod_cliente : 19143 , cli_warning : 'S' }, 
{cod_cliente : 18544 , cli_warning : 'S' }, 
{cod_cliente : 19184 , cli_warning : 'S' }, 
{cod_cliente : 18728 , cli_warning : 'S' }, 
{cod_cliente : 20265 , cli_warning : 'S' }, 
{cod_cliente : 20960 , cli_warning : 'S' }, 
{cod_cliente : 19373 , cli_warning : 'S' }, 
{cod_cliente : 19593 , cli_warning : 'S' }, 
{cod_cliente : 19594 , cli_warning : 'S' }, 
{cod_cliente : 19595 , cli_warning : 'S' }, 
{cod_cliente : 20493 , cli_warning : 'S' }, 
{cod_cliente : 20557 , cli_warning : 'S' }, 
{cod_cliente : 18749 , cli_warning : 'S' }, 
{cod_cliente : 18881 , cli_warning : 'S' }, 
{cod_cliente : 18882 , cli_warning : 'S' }, 
{cod_cliente : 18883 , cli_warning : 'S' }, 
{cod_cliente : 20675 , cli_warning : 'S' }, 

    ]

    const resultados = [];

    console_log("INICIO DEL PROCESO DE ACTUALIAR WARNING")
    for (const fila of filas_procesos) {
        const cod_cliente = `${fila.cod_cliente}`.trim();

        try {
            const fila_identificacion = await azureSqlClient({EI:"ENTIDAD_IDENTIFICACION"})
                .where("EI.IDENTIFICACION_ID", 12)
                .where("EI.ENTIDADIDENTIFICACIO_NUMERO", cod_cliente)
                .first();

            if(!fila_identificacion){
                resultados.push({ cod_cliente, success: false, mensaje: "No fue localizada la entidad" });
                continue;
            }

            await azureSqlClient("ENTIDAD")
                .where("TIPO_ID", 3)
                .where("ENTIDAD_ID", fila_identificacion.ENTIDAD_ID)
                .update({ WARNING_CLI: fila.cli_warning });

            resultados.push({ cod_cliente, success: true, entidad_id: fila_identificacion.ENTIDAD_ID.toString() });
            console_log("SE ACTUALIZO EL CLIENTE", cod_cliente, "ENTIDAD_ID", fila_identificacion.ENTIDAD_ID);

        } catch (error) {
            resultados.push({ cod_cliente, success: false, error: error.toString() });
        }
    }

    const no_procesados = resultados.filter((r) => !r.success);

    console_log("FINALIZO EL PROCESO DE ACTUALIZAR WARNING", "total_procesados:", filas_procesos.length, "total_actualizados:", resultados.filter((r) => r.success).length);
    console_log("CLIENTES NO PROCESADOS:", no_procesados);

    return {
        success: true,
        total_procesados: filas_procesos.length,
        total_actualizados: resultados.filter((r) => r.success).length,
        resultados
    };
}