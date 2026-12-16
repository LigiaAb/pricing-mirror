const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatos_temperamento = async (campos) => {
    const estructuraConsulta =  azureSqlClient({T:"TEMPERAMENTO"}) 
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'T.ESTADO_ID');
    })                                   

    if(('cod_temperamento' in campos)){
        estructuraConsulta.where('T.TEMPERAMENTO_ID',`${campos.cod_temperamento}`)
    }
    
    const data = await estructuraConsulta.select(
        "T.TEMPERAMENTO_ID as COD_TEMPERAMENTO",
        "T.TEMPERAMENTO_DESCRIPCION",
        "T.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",);
    return data;
}

module.exports.inserta_temperamento = async (campos) => {
    if(('temperamento_descripcion' in campos)){
            let busqueda = await azureSqlClient("TEMPERAMENTO")
                .where({                                                            
                    TEMPERAMENTO_DESCRIPCION    : campos.temperamento_descripcion
                })
                .first();
        if(!busqueda){
            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'TEMPERAMENTO'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("TEMPERAMENTO")
                     .insert({
                        TEMPERAMENTO_ID             : idnuevo,
                        TEMPERAMENTO_DESCRIPCION    : campos.temperamento_descripcion,
                        ESTADO_ID                   : campos.cod_estado || 1
                     }).then(async () => {
                         console.log('Nuevo Temperamento creado ID:' , idnuevo);
                         return {'success' : true,
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'Nuevo temperamento creado correctamente' ,
                                 'cod_temperamento' : idnuevo.toString()};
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
            return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'Ya existe un temperamento  con esos parametros'};    
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualiza_temperamento = async (campos) => {
    if(('temperamento_descripcion' in campos) && ('cod_temperamento' in campos)){
        const busquedA_tem = await azureSqlClient("TEMPERAMENTO")
        .where('TEMPERAMENTO_ID', `${campos.cod_temperamento}`)
        .first();

        if(busquedA_tem){
            try {
                let dataActualiza = await azureSqlClient("TEMPERAMENTO")
                .where('TEMPERAMENTO_ID', `${campos.cod_temperamento}`)
                .update({
                    TEMPERAMENTO_DESCRIPCION    : campos.temperamento_descripcion,
                    ESTADO_ID                   : campos.cod_estado
                }).then(() => {
                    console.log('Temperamento actualizado', campos.cod_temperamento);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Temperamento actualizado correctamente',
                        'cod_temperamento' : campos.cod_temperamento};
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
            return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'No fue localizado el cod_temperamento enviado'};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_temperamento = async (campos) => {
    if(('cod_temperamento' in campos)){
        try {
            var getimp = await azureSqlClient({C:"TEMPERAMENTO"})
                    .where("C.TEMPERAMENTO_ID", `${campos.cod_temperamento}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('TEMPERAMENTO')
                .where('TEMPERAMENTO_ID', `${campos.cod_temperamento}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Temperamento no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}