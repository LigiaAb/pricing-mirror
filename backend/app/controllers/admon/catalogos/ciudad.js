const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatos_ciudad = async (campos) => {
    const estructuraConsulta =  azureSqlClient({C:"CIUDAD"})
                                .leftJoin({ ES: "ESTADO" }, function () {
                                    this.on( 'ES.ESTADO_ID', '=', 'C.ESTADO_ID');
                                })
                                .leftJoin({ P: "PAIS" }, function () {
                                    this.on( 'P.PAIS_ID', '=', 'C.PAIS_ID');
                                });

    if(('cod_ciudad' in campos)){
        estructuraConsulta.where('C.CIUDAD_ID',`${campos.cod_ciudad}`)
    }
    if(('cod_pais' in campos)){
        estructuraConsulta.where('C.PAIS_ID',`${campos.cod_pais}`)
    }
    
    const data = await estructuraConsulta.select(
        "C.CIUDAD_ID AS COD_CIUDAD",
        "C.PAIS_ID AS COD_PAIS",
        "P.PAIS_NOMBRE AS NOMBRE_PAIS",
        "C.CIUDAD_NOMBRE AS NOMBRE_CIUDAD",
        "C.CIUDAD_SIGLAS AS SIGLAS_CIUDAD", 
        "ES.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC");
    return data;
}

module.exports.inserta_ciudad = async (campos) => {
    if(('cod_pais' in campos) && ('nombre_ciudad' in campos) && ('siglas_ciudad' in campos)
        && ('cod_estado' in campos)){
            let busqueda = await azureSqlClient("CIUDAD")
                            .where({
                                PAIS_ID          : campos.cod_pais,
                                CIUDAD_NOMBRE    : campos.nombre_ciudad,
                                CIUDAD_SIGLAS    : campos.siglas_ciudad
                            })
                            .first();
        if(!busqueda){
            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'CIUDAD'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("CIUDAD")
                     .insert({
                         CIUDAD_ID        : idnuevo,
                         PAIS_ID          : campos.cod_pais,
                         CIUDAD_NOMBRE    : campos.nombre_ciudad,
                         CIUDAD_SIGLAS    : campos.siglas_ciudad,
                         ESTADO_ID        : campos.cod_estado
                     }).then(async () => {
                         console.log('Nueva Ciudad creada ID:' , idnuevo);
                         return {'success' : true,
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'Nueva Ciudad creada correctamente' ,
                                 'cod_ciudad' : idnuevo.toString()};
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
            return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'Ya existe una ciudad con esos parametros'};    
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualiza_ciudad = async (campos) => {
    if(('cod_ciudad' in campos) && ('cod_pais' in campos) && ('nombre_ciudad' in campos) 
        && ('siglas_ciudad' in campos) && ('cod_estado' in campos)){
            try {
                let dataActualiza = await azureSqlClient("CIUDAD")
                .where('CIUDAD_ID', `${campos.cod_ciudad}`)
                .update({                    
                    PAIS_ID          : campos.cod_pais,
                    CIUDAD_NOMBRE    : campos.nombre_ciudad,
                    CIUDAD_SIGLAS    : campos.siglas_ciudad,
                    ESTADO_ID        : campos.cod_estado
                }).then(() => {
                    console.log('Ciudad actualizada', campos.cod_ciudad);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Ciudad actualizada correctamente',
                        'cod_ciudad' : campos.cod_ciudad};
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
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_ciudad = async (campos) => {
    if(('cod_ciudad' in campos)){
        try {
            var getimp = await azureSqlClient({C:"CIUDAD"})
                    .where("C.CIUDAD_ID", `${campos.cod_ciudad}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('CIUDAD')
                .where('CIUDAD_ID', `${campos.cod_ciudad}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Ciudad no fue localizada'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}