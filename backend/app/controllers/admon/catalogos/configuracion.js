const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatos_configuracion = async (campos) => {
    const estructuraConsulta =  azureSqlClient({CONF:"CONFIGURACION"})
                                .leftJoin({ TI: "TIPO" }, function () {
                                    this.on( 'TI.TIPO_ID', '=', 'CONF.TIPO_ID');
                                })
                                .leftJoin({ ES: "ESTADO" }, function () {
                                    this.on( 'ES.ESTADO_ID', '=', 'CONF.ESTADO_ID');
                                });

    if(('configuracion_id' in campos)  && campos.cod_tipo !=''){
        estructuraConsulta.where('CONF.CONFIGURACION_ID',`${campos.configuracion_id}`)
    }

    if(('cod_tipo' in campos) && campos.cod_tipo !=''){
        estructuraConsulta.where('CONF.TIPO_ID',`${campos.cod_tipo}`)
    }
    
    const data = await estructuraConsulta.select(
        "CONF.CONFIGURACION_ID",
        "CONF.TIPO_ID AS COD_TIPO",
        "TI.TIPO_DESCRIPCION AS NOM_TIPO",
        "CONF.CONFIGURACION_DESCRIPCION",
        "ES.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC"
    );
    return data;
}

module.exports.inserta_configuracion = async (campos) => {
    
    if(('cod_tipo' in campos) && ('configuracion_descripcion' in campos) && ('cod_estado' in campos))
        {
        const valida_si_existe = await azureSqlClient("CONFIGURACION")
                                .where("TIPO_ID",campos.cod_tipo)
                                .where("CONFIGURACION_DESCRIPCION",campos.configuracion_descripcion)
                                .first();
        if(!valida_si_existe){
            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'CONFIGURACION'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("CONFIGURACION")
                     .insert({
                        CONFIGURACION_ID            : idnuevo,
                        TIPO_ID                     : campos.cod_tipo,
                        CONFIGURACION_DESCRIPCION   : campos.configuracion_descripcion,
                        ESTADO_ID                   : campos.cod_estado,
                     }).then(async () => {
                         console.log('Nueva configuracion creada ID:' , idnuevo);
                         return {'success' : true,
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'Nueva configuracion creada correctamente' ,
                                 'configuracion_id' : idnuevo.toString()};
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
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Ya existe un correlativo valido para la tabla y codigo, consulta con IT'};
        }
        
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualiza_configuracion = async (campos) => {
    if(('configuracion_id' in campos) && ('cod_tipo' in campos) && ('configuracion_descripcion' in campos) && ('cod_estado' in campos)){

        var getimp = await azureSqlClient({C:"CONFIGURACION"})
                    .where("C.CONFIGURACION_ID", `${campos.configuracion_id}`)
                    .first();
            if(getimp){
                try {
                    let dataActualiza = await azureSqlClient("CONFIGURACION")
                    .where('CONFIGURACION_ID', `${campos.configuracion_id}`)
                    .update({
                        TIPO_ID                     : campos.cod_tipo,
                        CONFIGURACION_DESCRIPCION   : campos.configuracion_descripcion,
                        ESTADO_ID                   : campos.cod_estado,
                    }).then(() => {
                        console.log('Configuracion actualizado', campos.configuracion_id);
                        return {'success' : true,
                            "cod_mensaje" : 1031,
                            'mensaje' : 'Configuracion actualizado correctamente',
                            'configuracion_id' : campos.configuracion_id};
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
                return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'Configuracion no localizada'};
            }
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_configuracion = async (campos) => {
    if(('configuracion_id' in campos)){
        try {
            var getimp = await azureSqlClient({C:"CONFIGURACION"})
                    .where("C.CONFIGURACION_ID", `${campos.configuracion_id}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('CONFIGURACION')
                .where("CONFIGURACION_ID", `${campos.configuracion_id}`)
                .del()
                .then(async result => {
                    console.log("Eliminado correctamente", result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                }
                );
                return impelim;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Configuracion no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}