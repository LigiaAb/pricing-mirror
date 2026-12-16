const { recuperaAcualizaCorrelativoTabla, recuperaAcualizaCorrelativoEntidades } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");
const { consultaTipoEntidad } = require("./servicios_tipo");

module.exports.getdatos_asignacion_entidad = async (campos) => {
    const estructuraConsulta =azureSqlClient({A:"ASIGNACION_ENTIDAD"})
    .leftJoin({ UE: "USUARIO_EMPLEADO_PUESTO" }, function () {
        this.on( 'UE.USUARIO_ID', '=', 'A.USUARIO_ID');
    })
    .leftJoin({ E: "EMPLEADO" }, function () {
        this.on( 'E.EMPLEADO_ID', '=', 'UE.EMPLEADO_ID');
    })
    .leftJoin({ EM: "EMPRESA" }, function () {
        this.on( 'EM.EMPRESA_ID', '=', 'A.EMPRESA_ID');
    })
    .leftJoin({ CC: "CENTRO_COSTO" }, function () {
        this.on( 'CC.CENCOS_ID', '=', 'A.CENCOS_ID');
    })
    .leftJoin({ CL: "ENTIDAD" }, function () {
        this.on( 'CL.ENTIDAD_ID', '=', 'A.ENTIDAD_ID');
    }) 
    .leftJoin({ TI: "TIPO" }, function () {
        this.on( 'TI.TIPO_ID', '=', 'A.TIPO_ID');
    })
    .leftJoin({ I: "INDUSTRIA" }, function () {
        this.on( 'I.INDUSTRIA_ID', '=', 'CL.INDUSTRIA_ID');
    })
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'A.ESTADO_ID');
    })
    .leftJoin({ TE: "TIPO" }, function () {
        this.on( 'TE.TIPO_ID', '=', 'CL.TIPO_ID');
    })

    if(('cod_asignacion' in campos)){
        estructuraConsulta.where('A.ASIGNACIONXENTIDAD_ID',`${campos.cod_asignacion}`);
    } 
    if(('entidad_id' in campos)){
        estructuraConsulta.where('A.ENTIDAD_ID',`${campos.entidad_id}`);
    } 
    if(('cod_usuario' in campos)){
        estructuraConsulta.where('A.USUARIO_ID',`${campos.cod_usuario}`);
    } 
    if(('cod_cc' in campos)){                
        estructuraConsulta.where('A.CENCOS_ID',`${campos.cod_cc}`);
    }
    if(('cod_empresa' in campos)){                
        estructuraConsulta.where('A.EMPRESA_ID',`${campos.cod_empresa}`);
    }
    if(('cod_estado' in campos)){                
        estructuraConsulta.where('A.ESTADO_ID',`${campos.cod_estado}`);
    }

    estructuraConsulta.groupBy(
        'A.ASIGNACIONXENTIDAD_ID',
        "A.USUARIO_ID",
        "A.EMPRESA_ID", 
        "A.CENCOS_ID",
        "A.ENTIDAD_ID", 
        "A.TIPO_ID", 
        "A.ESTADO_ID", 
        "E.EMPLEADO_NOMBRES",
        "E.EMPLEADO_APELLIDOS", 
        "A.ASIGNACIONXENTIDAD_FECHA_INICIAL", 
        "A.ASIGNACIONXENTIDAD_FECHA_FINAL", 
        "ES.ESTADO_DESCRIPCION",
        "EM.EMPRESA_NOMBRE",
        "CC.CENCOD_NOMBRE",
        "CL.ENTIDAD_NOMBRE",
        "TI.TIPO_DESCRIPCION",
        "I.INDUSTRIA_DESCRIPCION_EN",
        "TE.TIPO_DESCRIPCION",
        "A.ASIGNACIONXENTIDAD_COMMENTARIO"
    )     

    const consulta = await estructuraConsulta.select(
        "A.ASIGNACIONXENTIDAD_ID AS COD_ASIGNACION", 
        "A.USUARIO_ID AS COD_USUARIO",
        "E.EMPLEADO_NOMBRES AS NOM_EMPLEADO",
        "E.EMPLEADO_APELLIDOS AS APELLIDO_EMP", 
        "CL.ENTIDAD_NOMBRE AS NOMBRE_CLIENTE",
        "A.ENTIDAD_ID AS COD_ENTIDAD", 
        "A.TIPO_ID AS COD_TIPO", 
        "TI.TIPO_DESCRIPCION AS NOM_TIPO",
        "A.ASIGNACIONXENTIDAD_FECHA_INICIAL AS FECHA_INICIAL", 
        "A.ASIGNACIONXENTIDAD_FECHA_FINAL AS FECHA_FINAL", 
        "A.ESTADO_ID AS COD_ESTADO", 
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "A.EMPRESA_ID AS COD_EMPRESA", 
        "EM.EMPRESA_NOMBRE AS NOMBRE_EMP",
        "A.CENCOS_ID AS COD_CC",
        "CC.CENCOD_NOMBRE AS NOMBRE_CC",
        "I.INDUSTRIA_DESCRIPCION_EN AS INDUSTRIA",
        "TE.TIPO_DESCRIPCION AS TIPO_ENTIDAD",
        "A.ASIGNACIONXENTIDAD_COMMENTARIO AS COMENTARIO"  
    );
    
    return consulta;   

}

module.exports.insertar_asignacion_entidad = async (campos) => {
    if('cod_usuario' in campos && 'cod_cliente' in campos && 'fecha_inicial' in campos 
        && 'cod_emp' in campos && 'cod_cc' in campos && 'cod_estado' in campos && 'cod_tipo' in campos 
    ){

        const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ASIGNACION_ENTIDAD'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("ASIGNACION_ENTIDAD")
                 .insert({
                    "ASIGNACIONXENTIDAD_ID"             : idnuevo,
                    "USUARIO_ID"                        : campos.cod_usuario, 
                    "ENTIDAD_ID"                        : campos.cod_cliente, 
                    "TIPO_ID"                           : campos.cod_tipo, 
                    "ASIGNACIONXENTIDAD_FECHA_INICIAL"  : campos.fecha_inicial, 
                    "ASIGNACIONXENTIDAD_FECHA_FINAL"    : campos.fecha_final,
                    "EMPRESA_ID"                        : campos.cod_emp, 
                    "CENCOS_ID"                         : campos.cod_cc, 
                    "ESTADO_ID"                         : campos.cod_estado,
                    "ASIGNACIONXENTIDAD_COMMENTARIO"    : campos.comentario,
                 }).then(async () => {
                    console_log('Nueva asignacion realizada, ID:' , idnuevo);
                    return {'success' : true, 
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Nueva asignacion realizada' ,
                            'cod_asignacion' : idnuevo.toString()};   

                 }).catch((e) => {
                     console_log(e);                    
                     return { "success" : false, "cod_mensaje" : 1042,"error" : e.toString() };
                 });
                 return resinsert;
                 
            } catch (error) {
                 return {
                    'success'       : false, 
                    'cod_mensaje'   : 1044,
                    'mensaje'       : error
                };                        
            }  
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
        }


    } else {
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizar_asignacion_entidad = async (campos) => {
    if('cod_asignacion' in campos && 'cod_usuario' in campos && 'cod_cliente' in campos && 'fecha_final' in campos && 'fecha_inicial' in campos 
        && 'cod_emp' in campos && 'cod_cc' in campos && 'cod_estado' in campos && 'cod_tipo' in campos 
    ){
        
        let busqueda = await azureSqlClient("ASIGNACION_ENTIDAD")
        .where("ASIGNACIONXENTIDAD_ID",  campos.cod_asignacion)  

        if(busqueda){
            try {
                let resinsert = await azureSqlClient("ASIGNACION_ENTIDAD")
                    .where("ASIGNACIONXENTIDAD_ID",  campos.cod_asignacion)  
                    .update({
                        "USUARIO_ID"                        : campos.cod_usuario, 
                        "ENTIDAD_ID"                        : campos.cod_cliente, 
                        "TIPO_ID"                           : campos.cod_tipo, 
                        "ASIGNACIONXENTIDAD_FECHA_INICIAL"  : campos.fecha_inicial, 
                        "ASIGNACIONXENTIDAD_FECHA_FINAL"    : campos.fecha_final,
                        "EMPRESA_ID"                        : campos.cod_emp, 
                        "CENCOS_ID"                         : campos.cod_cc, 
                        "ESTADO_ID"                         : campos.cod_estado,
                        "ASIGNACIONXENTIDAD_COMMENTARIO"    : campos.comentario,
                    }).then(async () => {
                        console_log('Asignacion actualizada:' , campos.cod_asignacion);
                        return {'success' : true, 
                                "cod_mensaje" : 1041,
                                'mensaje' : 'Asignacion actualizada' ,
                                'cod_asignacion' : campos.cod_asignacion.toString()};   

                    }).catch((e) => {
                        console_log(e);                    
                        return { "success" : false, "cod_mensaje" : 1042,"error" : e.toString() };
                    });
                    return resinsert;
                 
            } catch (error) {
                 return {
                    'success'       : false, 
                    'cod_mensaje'   : 1044,
                    'mensaje'       : error
                };                        
            }  
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
        }


    } else {
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.getentidad_sin_asignacion = async (campos) => {
    //Parametros para paginar datos
    const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
    const datosxpagina = ('datosxpagina' in campos) && campos.datosxpagina>0  ? parseInt(campos.datosxpagina) : 2000;

    if(!campos.cod_tipo){
        return {"total_paginas" : 0, "total_registros": 0, "data" : []};
    }
    
    if('tipo_entidad' in campos && campos.tipo_entidad.length>=3){
        //Recupera tipo de entida a procesar
        const clasificacion = ((campos.tipo_entidad).toUpperCase()).trim();
        
        //Consulta un tipo en especifico
        const consultaEntidad =  await consultaTipoEntidad({"tipo_descripcion" : clasificacion});
        // console_log(consultaEntidad);
        if(consultaEntidad){
            try {
                //Lista de resultados de la entidad consultada
                const estructuraConsulta =  azureSqlClient({E:"ENTIDAD"})
                .leftJoin({ A: "ASIGNACION_ENTIDAD" }, function () {
                    this.on( 'A.ENTIDAD_ID', '=', 'E.ENTIDAD_ID')
                    .andOn('A.CENCOS_ID', "=",azureSqlClient.raw('?', [campos.cod_cc]))
                    .andOn('A.TIPO_ID', "=",azureSqlClient.raw('?', [campos.cod_tipo]))
                })
                .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                    this.on( 'ENI.ENTIDAD_ID', '=', 'E.ENTIDAD_ID');
                })
                .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                    this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID')
                })
        
                //Recupera solo el tipo cliente
                estructuraConsulta.where('E.TIPO_ID',consultaEntidad.TIPO_ID)
                estructuraConsulta.where('IDE.TIPO_ID',consultaEntidad.TIPO_ID)
                estructuraConsulta.where('IDE.IDENTIFICACION_TIPO',"!=",consultaEntidad.TIPO_ID)
                estructuraConsulta.where('E.ESTADO_ID',1)
                
                // estructuraConsulta.where("A.CENCOS_ID", Number(campos.cod_cc))
                // estructuraConsulta.where('A.CENCOS_ID', campos.cod_cc)
                estructuraConsulta.where("A.ASIGNACIONXENTIDAD_ID",null)

                const total = await estructuraConsulta.clone()
                    .count('E.ENTIDAD_ID as total').where("E.TIPO_ID",consultaEntidad.TIPO_ID);
                const totalPages = Math.ceil(total[0].total / datosxpagina);   

                var data = await estructuraConsulta.select(
                    "E.ENTIDAD_ID",
                    "E.ENTIDAD_NOMBRE",
                    "E.ESTADO_ID AS COD_ESTADO",
                )
                .orderBy("E.ENTIDAD_ID","ASC");

                //Lista catalogos para el tipo de entidad            
                return {"total_paginas" : totalPages, "total_registros": total[0].total, "data" : data};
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

module.exports.trasladar_asignacion_entidad = async (campos) => {
    if('asignaciones' in campos && 'anuladas' in campos){
        for(let asignacion of campos.anuladas){
            await azureSqlClient("ASIGNACION_ENTIDAD")
                .where("ASIGNACIONXENTIDAD_ID",  asignacion.cod_asignacion)  
                .update({
                    "ESTADO_ID"                        : 2, 
                }).then(async () => {
                    console_log('Asignacion anulada:' , asignacion.cod_asignacion);
                }).catch((e) => {
                    console_log(e);                    
                });
        }
        for(let asignacion of campos.asignaciones){
            const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ASIGNACION_ENTIDAD'});
            if(idnuevo>0){
                try {
                    await azureSqlClient("ASIGNACION_ENTIDAD")
                    .insert({
                        "ASIGNACIONXENTIDAD_ID"             : idnuevo,
                        "USUARIO_ID"                        : asignacion.cod_usuario, 
                        "ENTIDAD_ID"                        : asignacion.cod_entidad, 
                        "TIPO_ID"                           : asignacion.cod_tipo, 
                        "ASIGNACIONXENTIDAD_FECHA_INICIAL"  : asignacion.fecha_inicial, 
                        "ASIGNACIONXENTIDAD_FECHA_FINAL"    : asignacion.fecha_final,
                        "EMPRESA_ID"                        : asignacion.cod_empresa, 
                        "CENCOS_ID"                         : asignacion.cod_cc, 
                        "ESTADO_ID"                         : 1,
                    }).then(async () => {
                    console_log('Nueva asignacion realizada, ID:' , idnuevo);
                    }).catch((e) => {
                        console_log(e);                    
                    })
                } catch (error) {
                    console_log(error);                         
                }  
            }else{
                console_log('No existe un correlativo valido para la tabla');    
            }
        }
        return {'success' : true, "cod_mensaje" : 1041,'mensaje' : `Traslado realizado correctamente`};
    } else {
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

//-------------------------------------------------------------------------

module.exports.crear_solicitud_asignacion_entidad = async (campos) => {
    if('cod_usuario' in campos && 'cod_cliente' in campos && 'cod_emp' in campos && 'cod_cc' in campos && 'cod_tipo' in campos){

        const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ASIGNACION_ENTIDAD'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("ASIGNACION_ENTIDAD")
                 .insert({
                    "ASIGNACIONXENTIDAD_ID"             : idnuevo,
                    "USUARIO_ID"                        : campos.cod_usuario, 
                    "ENTIDAD_ID"                        : campos.cod_cliente, 
                    "TIPO_ID"                           : campos.cod_tipo, 
                    "EMPRESA_ID"                        : campos.cod_emp, 
                    "CENCOS_ID"                         : campos.cod_cc, 
                    "ESTADO_ID"                         : 5,
                    "ASIGNACIONXENTIDAD_COMMENTARIO"    : campos.comentario,
                 }).then(async () => {
                    console_log('Nueva asignacion solicitada, ID:' , idnuevo);
                    return {'success' : true, 
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Nueva asignacion solicitada' ,
                            'cod_asignacion' : idnuevo.toString()};   

                 }).catch((e) => {
                     console_log(e);                    
                     return { "success" : false, "cod_mensaje" : 1042,"error" : e.toString() };
                 });
                 return resinsert;
                 
            } catch (error) {
                 return {
                    'success'       : false, 
                    'cod_mensaje'   : 1044,
                    'mensaje'       : error
                };                        
            }  
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
        }


    } else {
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.aprobar_solicitud = async (campos) => {
    if('cod_asignacion' in campos){
        
        let busqueda = await azureSqlClient("ASIGNACION_ENTIDAD")
        .where("ASIGNACIONXENTIDAD_ID",  campos.cod_asignacion)  

        if(busqueda){
            try {
                let resinsert = await azureSqlClient("ASIGNACION_ENTIDAD")
                    .where("ASIGNACIONXENTIDAD_ID",  campos.cod_asignacion)  
                    .update({
                        "ASIGNACIONXENTIDAD_FECHA_INICIAL"  : campos.fecha_inicial, 
                        "ASIGNACIONXENTIDAD_FECHA_FINAL"    : campos.fecha_final,
                        "ESTADO_ID"                         : 1,
                    }).then(async () => {
                        console_log('Asignacion actualizada:' , campos.cod_asignacion);
                        return {'success' : true, 
                                "cod_mensaje" : 1041,
                                'mensaje' : 'Asignacion actualizada' ,
                                'cod_asignacion' : campos.cod_asignacion.toString()};   

                    }).catch((e) => {
                        console_log(e);                    
                        return { "success" : false, "cod_mensaje" : 1042,"error" : e.toString() };
                    });
                    return resinsert;
                 
            } catch (error) {
                 return {
                    'success'       : false, 
                    'cod_mensaje'   : 1044,
                    'mensaje'       : error
                };                        
            }  
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
        }


    } else {
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}