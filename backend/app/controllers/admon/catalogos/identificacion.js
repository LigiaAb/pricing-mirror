const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatos_identificacion = async (campos) => {
    const estructuraConsulta =  azureSqlClient({I:"IDENTIFICACION"})
                                .leftJoin({ TI: "TIPO" }, function () {
                                    this.on( 'TI.TIPO_ID', '=', 'I.TIPO_ID');
                                })
                                .leftJoin({ P: "PAIS" }, function () {
                                    this.on( 'P.PAIS_ID', '=', 'I.PAIS_ID');
                                })
                                .leftJoin({ ES: "ESTADO" }, function () {
                                    this.on( 'ES.ESTADO_ID', '=', 'I.ESTADO_ID');
                                });
    
    //Filtra los tipos de identificacion que no sean de interno 15 = COD_ENTIDAD
    if(!'cod_interno' in campos){
        estructuraConsulta.where('I.IDENTIFICACION_TIPO',"!=",15)
    }
    
    if(('cod_identificacion' in campos)){
        estructuraConsulta.where('I.IDENTIFICACION_ID',`${campos.cod_identificacion}`)
    }
    if(('cod_tipo' in campos)){
        estructuraConsulta.where('I.TIPO_ID',`${campos.cod_tipo}`)
    }
    if(('tipo_publico' in campos)){
        estructuraConsulta.where('I.IDENTIFICACION_CONFIGURACION',`${campos.tipo_publico}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('I.ESTADO_ID',`${campos.cod_estado}`)
    }
    if(('operativo' in campos)){
        estructuraConsulta.where('I.IDENTIFICACION_OPERATIVO',`${campos.operativo}`)
    }
    if(('nom_identificacion' in campos)){
        estructuraConsulta.where('I.IDENTIFICACION_DESCRIPCION',`${campos.nom_identificacion}`)
    }

    //************************************************************************************************ */
    // Se agregan alias en algunos campos para poder identificar que almacena de una forma mas legible
    // IDENTIFICACION_CONFIGURACION (TIPO_PUBLICO) : Si la identificacion es util para todo publico o interna
    // IDENTIFICACION_TIPO : Define y permite gestionar a que tipo de entidad aplica cada identificacion
    // IDENTIFICACION_DOCUMENTACION : Define si es requerido un documento.
    // IDENTIFICACION_VALOR : define si es necesario agregar texto (ej. dpi, nit, etc) .
    //************************************************************************************************ */
    
    const data = await estructuraConsulta.select(
        "I.IDENTIFICACION_ID AS COD_IDENTIFICACION",
        "I.IDENTIFICACION_DESCRIPCION AS NOM_IDENTIFICACION",
        "TI.TIPO_ID AS COD_TIPO",
        "TI.TIPO_DESCRIPCION AS NOM_TIPO",
        "I.IDENTIFICACION_CONFIGURACION AS TIPO_PUBLICO",
        "I.IDENTIFICACION_DOCUMENTACION",
        "I.ESTADO_ID",
        "I.IDENTIFICACION_VALOR",        
        "I.PAIS_ID AS COD_PAIS",
        "P.PAIS_NOMBRE AS NOMBRE_PAIS",
        "I.IDENTIFICACION_OBLIGATORIO",
        "I.IDENTIFICACION_OPERATIVO AS OPERATIVO"
    );
    return data;
}

module.exports.inserta_identificacion = async (campos) => {
    if(('tipo_publico' in campos) && ('nom_identificacion' in campos) 
        && ('cod_tipo' in campos) && ('identificacion_documentacion' in campos) 
        && ('identificacion_valor' in campos) && ('cod_pais' in campos) 
        && ('identificacion_obligatorio' in campos) && ('cod_estado' in campos)){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'IDENTIFICACION'});
        const busqueda_ide = await azureSqlClient("IDENTIFICACION")
        .where("IDENTIFICACION_DESCRIPCION", campos.nom_identificacion)
        .where("TIPO_ID", campos.cod_tipo)
        .first();
        if(!busqueda_ide){
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("IDENTIFICACION")
                     .insert({
                         IDENTIFICACION_ID              : idnuevo,
                         IDENTIFICACION_DESCRIPCION     : campos.nom_identificacion,
                         TIPO_ID                        : campos.cod_tipo,
                         IDENTIFICACION_CONFIGURACION   : campos.tipo_publico,
                         IDENTIFICACION_DOCUMENTACION   : campos.identificacion_documentacion,
                         ESTADO_ID                      : campos.cod_estado,                         
                         IDENTIFICACION_VALOR           : campos.identificacion_valor,
                         IDENTIFICACION_TIPO            : campos.cod_tipo,
                         PAIS_ID                        : campos.cod_pais,
                         IDENTIFICACION_OBLIGATORIO     : campos.identificacion_obligatorio,
                         IDENTIFICACION_OPERATIVO       : campos.operativo || 1
                     }).then(async () => {
                         console.log('Nueva Identificacion creada ID:' , idnuevo);
                         return {'success' : true,
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'Nueva Identificacion creada correctamente' ,
                                 'cod_identificacion' : idnuevo.toString()};
                     }).catch((e) => {
                         console_log(e.toString());
                         return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                     }
                     );
    
                     return resinsert;
                     
                 } catch (error) {
                     return {'success' : false, 
                         "cod_mensaje" : 1044,
                         'error' : error.toString()};
                 }
            }else{
                return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
            }
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Ya existe un registro para el tipo y descripcion enviada'}; 
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualiza_identificacion = async (campos) => {
    if(('cod_identificacion' in campos) && ('nom_identificacion' in campos) 
        && ('cod_tipo' in campos) && ('identificacion_documentacion' in campos) 
        && ('identificacion_valor' in campos) && ('cod_pais' in campos) 
        && ('identificacion_obligatorio' in campos) && ('cod_estado' in campos) && ('operativo' in campos)){
        var getimp = await azureSqlClient({C:"IDENTIFICACION"})
                    .where("C.IDENTIFICACION_ID", `${campos.cod_identificacion}`)
                    .first();
            if(getimp){
                try {
                    let dataActualiza = await azureSqlClient("IDENTIFICACION")
                    .where('IDENTIFICACION_ID', `${campos.cod_identificacion}`)
                    .update({
                        IDENTIFICACION_DESCRIPCION     : campos.nom_identificacion,
                        TIPO_ID                        : campos.cod_tipo,
                        IDENTIFICACION_CONFIGURACION   : campos.tipo_publico,
                        IDENTIFICACION_DOCUMENTACION   : campos.identificacion_documentacion,
                        ESTADO_ID                      : campos.cod_estado,                         
                        IDENTIFICACION_VALOR           : campos.identificacion_valor,
                        IDENTIFICACION_TIPO            : campos.cod_tipo,
                        PAIS_ID                        : campos.cod_pais,
                        IDENTIFICACION_OBLIGATORIO     : campos.identificacion_obligatorio,
                        IDENTIFICACION_OPERATIVO       : campos.operativo
                    }).then(() => {
                        console.log('Identificacion actualizada', campos.cod_identificacion.toString());
                        return {'success' : true,
                            "cod_mensaje" : 1031,
                            'mensaje' : 'Identificacion actualizada correctamente',
                            'cod_identificacion' : campos.cod_identificacion.toString()};
                    }).catch((e) => {
                        console_log(e.toString());
                        return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                    }
                    );
                    return dataActualiza;
                } catch (error) {
                    return {"success" : false, "cod_mensaje" : 1034,"error" : error.toString()};                
                }
            }else{
                return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'No fue localizada la identificacion'};
            }
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_identificacion = async (campos) => {
    if(('cod_identificacion' in campos)){
        try {
            var getimp = await azureSqlClient({C:"IDENTIFICACION"})
                    .where("C.IDENTIFICACION_ID", `${campos.cod_identificacion}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('IDENTIFICACION')
                .where('IDENTIFICACION_ID', `${campos.cod_identificacion}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                }
                );

                return impelim;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Identificacion no fue localizada'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}