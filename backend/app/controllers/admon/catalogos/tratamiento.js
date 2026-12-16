const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatos_tratamiento = async (campos) => {
    const estructuraConsulta =  azureSqlClient({T:"TRATAMIENTO"})    
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'T.ESTADO_ID');
    })                            

    if(('cod_tratamiento' in campos)){
        estructuraConsulta.where('T.TRATAMIENTO_ID',`${campos.cod_tratamiento}`)
    }
    
    const data = await estructuraConsulta.select(
        "T.TRATAMIENTO_ID as COD_TRATAMIENTO",
        "T.TRATAMIENTO_DESCRIPCION",
        "T.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
    );
    return data;
}

module.exports.inserta_tratamiento = async (campos) => {
    if(('tratamiento_descripcion' in campos)){
            let busqueda = await azureSqlClient("TRATAMIENTO")
                            .where({                                                            
                                TRATAMIENTO_DESCRIPCION : campos.tratamiento_descripcion
                            })
                            .first();
        if(!busqueda){
            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'TRATAMIENTO'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("TRATAMIENTO")
                     .insert({
                        TRATAMIENTO_ID          : idnuevo,
                        TRATAMIENTO_DESCRIPCION : campos.tratamiento_descripcion,
                        ESTADO_ID               : campos.cod_estado || 1
                     }).then(async () => {
                         console.log('Nuevo Tratamiento creado ID:' , idnuevo);
                         return {'success' : true,
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'Nuevo tratamiento creado correctamente' ,
                                 'cod_tratamiento' : idnuevo.toString()};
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
            return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'Ya existe un tratamiento con esos parametros'};    
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualiza_tratamiento = async (campos) => {
    if(('tratamiento_descripcion' in campos) && ('cod_tratamiento' in campos)){
        const busqueda_tra = await azureSqlClient("TRATAMIENTO")
        .where('TRATAMIENTO_ID', `${campos.cod_tratamiento}`)
        .first();

        if(busqueda_tra){ 
            try {
                let dataActualiza = await azureSqlClient("TRATAMIENTO")
                .where('TRATAMIENTO_ID', `${campos.cod_tratamiento}`)
                .update({
                    TRATAMIENTO_DESCRIPCION : campos.tratamiento_descripcion,
                    ESTADO_ID               : campos.cod_estado || 1
                }).then(() => {
                    console.log('Tratamiento actualizado', campos.cod_tratamiento);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Tratamiento actualizado correctamente',
                        'tratamiento_id' : campos.cod_tratamiento};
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
            return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'No existe el cod_tratamiento enviado'};    
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_tratamiento = async (campos) => {
    if(('cod_tratamiento' in campos)){
        try {
            var getimp = await azureSqlClient({C:"TRATAMIENTO"})
                    .where("C.TRATAMIENTO_ID", `${campos.cod_tratamiento}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('TRATAMIENTO')
                .where('TRATAMIENTO_ID', `${campos.cod_tratamiento}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Tratamiento no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}