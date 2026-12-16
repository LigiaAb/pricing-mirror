const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatosimpuesto = async (campos) => {
    const estructuraConsulta =  azureSqlClient({I:"IMPUESTO"});
    if(('cod_impuesto' in campos)){
        estructuraConsulta.where('I.IMPUESTO_ID',`${campos.cod_impuesto}`)
    }
    const data = await estructuraConsulta.select(
        "I.IMPUESTO_ID AS COD_IMPUESTO",
        "I.IMPUESTO_DESCRIPCION AS NOM_IMPUESTO");
    return data;
}

module.exports.insertimpuesto = async (campos) => {
    if(('nom_impuesto' in campos)){
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'IMPUESTO'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("IMPUESTO")
                 .insert({
                     IMPUESTO_ID             : idnuevo,
                     IMPUESTO_DESCRIPCION    : campos.nom_impuesto,                    
                 }).then(async () => {
                     console.log('Nuevo impuesto creado ID:' , idnuevo);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Impuesto creado correctamente' ,
                             'cod_impuesto' : idnuevo.toString()};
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
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizaimpuesto = async (campos) => {
    if(('nom_impuesto' in campos) && ('cod_impuesto' in campos)){
            try {
                let dataActualiza = await azureSqlClient("IMPUESTO")
                .where('IMPUESTO_ID', `${campos.cod_impuesto}`)
                .update({
                    IMPUESTO_DESCRIPCION    : campos.nom_impuesto,
                }).then(() => {
                    console.log('Impuesto actualizado', campos.cod_impuesto);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Impuesto actualizado correctamente',
                        'cod_accion' : campos.cod_impuesto};
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                }
                );
                return dataActualiza;
            } catch (error) {
                return {"success" : false, "cod_mensaje" : 1044,"error" : error.toString()};                
            }
    }else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminarimpuesto = async (campos) => {
    if(('cod_impuesto' in campos)){
        try {
            var getimp = await azureSqlClient({I:"IMPUESTO"})
                    .where("I.IMPUESTO_ID", `${campos.cod_impuesto}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('IMPUESTO')
                .where('IMPUESTO_ID', `${campos.cod_impuesto}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Impuesto no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}

// servicio para impuesto por pais
module.exports.getdatosimpuesto_pais = async (campos) => {
    const estructuraConsulta = azureSqlClient({IP:"IMPUESTO_PAIS"})
    .leftJoin({ I: "IMPUESTO" }, function () {
        this.on( 'I.IMPUESTO_ID', '=', 'IP.IMPUESTO_ID');
    })
    .leftJoin({ P: "PAIS" }, function () {
        this.on( 'P.PAIS_ID', '=', 'IP.PAIS_ID');
    })
    .leftJoin({ E: "ESTADO" }, function () {
        this.on( 'E.ESTADO_ID', '=', 'IP.ESTADO_ID');
    });    
    if(('cod_pais' in campos)){
        estructuraConsulta.where('IP.PAIS_ID',`${campos.cod_pais}`)
    }
    if(('cod_impuesto_pais' in campos)){
        estructuraConsulta.where('IP.IMPUESTOPAIS_ID',`${campos.cod_impuesto_pais}`)
    }
    if(('cod_impuesto' in campos)){
        estructuraConsulta.where('IP.IMPUESTO_ID',`${campos.cod_impuesto}`)
    }
    const data = await estructuraConsulta.select(
        "IP.PAIS_ID AS COD_PAIS",
        "P.PAIS_NOMBRE AS NOMBRE_PAIS",
        "IP.IMPUESTOPAIS_ID AS COD_IMPUESTO_PAIS",
        "IP.IMPUESTO_ID AS COD_IMPUESTO",
        "I.IMPUESTO_DESCRIPCION AS NOM_IMPUESTO",
        "IP.ESTADO_ID",
        "E.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "IP.IMPUESTOPAIS_PORCENTAJE AS PORCENTAJE_IMPUESTO",
        "IP.IMPUESTOPAIS_FECHA_INICIO AS FECHA_INICIO_IMPUESTO",
        "IP.IMPUESTOPAIS_FECHA_FIN AS FECHA_FIN_IMPUESTO");        
    return data;   
}

module.exports.insertimpuesto_pais = async (campos) => {
    if(('cod_impuesto' in campos) && ('cod_pais' in campos)
        && ('cod_estado' in campos) && ('porcentaje_impuesto' in campos) 
        && ('fecha_inicio_impuesto' in campos) && ('fecha_fin_impuesto' in campos)){
            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'IMPUESTO_PAIS'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("IMPUESTO_PAIS")
                     .insert({
                         IMPUESTOPAIS_ID             : idnuevo,
                         PAIS_ID                     : campos.cod_pais,
                         IMPUESTO_ID                 : campos.cod_impuesto,
                         IMPUESTOPAIS_PORCENTAJE     : campos.porcentaje_impuesto,
                         IMPUESTOPAIS_FECHA_INICIO   : campos.fecha_inicio_impuesto,
                         IMPUESTOPAIS_FECHA_FIN      : campos.fecha_fin_impuesto,
                         ESTADO_ID                   : campos.cod_estado
 
                     }).then(async () => {
                         console.log('Nuevo impuesto por pais creado ID:' , idnuevo);
                         return {'success' : true,
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'Impuesto por pais creado correctamente' ,
                                 'cod_impuesto_pais' : idnuevo.toString()};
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
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizaimpuesto_pais = async (campos) => {
    if(('cod_impuesto' in campos) && ('cod_impuesto_pais' in campos) 
        && ('cod_pais' in campos) && ('cod_estado' in campos) && ('porcentaje_impuesto' in campos) 
        && ('fecha_inicio_impuesto' in campos) && ('fecha_fin_impuesto' in campos)){
            let buscaimpxpais = await azureSqlClient("IMPUESTO_PAIS")
                .where('IMPUESTOPAIS_ID', `${campos.cod_impuesto_pais}`)
                .first();

            if(buscaimpxpais){
                try {
                    let dataActualiza = await azureSqlClient("IMPUESTO_PAIS")
                    .where('IMPUESTOPAIS_ID', `${campos.cod_impuesto_pais}`)
                    .update({                    
                        PAIS_ID                     : campos.cod_pais,
                        IMPUESTO_ID                 : campos.cod_impuesto,
                        IMPUESTOPAIS_PORCENTAJE     : campos.porcentaje_impuesto,
                        IMPUESTOPAIS_FECHA_INICIO   : campos.fecha_inicio_impuesto,
                        IMPUESTOPAIS_FECHA_FIN      : campos.fecha_fin_impuesto,
                        ESTADO_ID                   : campos.cod_estado
                    }).then(() => {
                        console.log('Impuesto por pais actualizado', campos.cod_impuesto);
                        return {'success' : true,
                            "cod_mensaje" : 1031,
                            'mensaje' : 'Impuesto por pais actualizado correctamente',
                            'cod_impuesto_pais' : campos.cod_impuesto_pais};
                    }).catch((e) => {
                        console_log(e.toString());
                        return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                    }
                    );
                    return dataActualiza;
                } catch (error) {
                    return {"success" : false, "cod_mensaje" : 1044,"error" : error.toString()};                
                }
            }else{
                return {'success' : false, "cod_mensaje" : 1044,'mensaje' : 'No fue localizado el registro que intenta actualizar'};
            }
            
    }else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminarimpuesto_pais = async (campos) => {
    if(('cod_impuesto_pais' in campos)){
        try {
            var getimp = await azureSqlClient({I:"IMPUESTO_PAIS"})
                    .where("I.IMPUESTOPAIS_ID", `${campos.cod_impuesto_pais}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('IMPUESTO_PAIS')
                .where('IMPUESTOPAIS_ID', `${campos.cod_impuesto_pais}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Impuesto por pais no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}