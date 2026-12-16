const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatos_region = async (campos) => {
    const estructuraConsulta =  azureSqlClient({R:"REGION"})
                                .leftJoin({ ES: "ESTADO" }, function () {
                                    this.on( 'ES.ESTADO_ID', '=', 'R.ESTADO_ID');
                                });

    if(('cod_region' in campos)){
        estructuraConsulta.where('R.REGION_ID',`${campos.cod_region}`)
    }
    
    const data = await estructuraConsulta.select(
        "R.REGION_ID AS COD_REGION",
        "R.REGION_DESCRIPCION AS NOM_REGION",
        "R.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC");
    return data;
}

module.exports.inserta_region = async (campos) => {
    if(('nom_region' in campos) && ('cod_estado' in campos)){
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'REGION'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("REGION")
                 .insert({
                     REGION_ID           : idnuevo,
                     REGION_DESCRIPCION  : campos.nom_region,
                     ESTADO_ID           : campos.cod_estado
                 }).then(async () => {
                     console.log('Nueva Region creada ID:' , idnuevo);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Nueva Region creada correctamente' ,
                             'cod_region' : idnuevo.toString()};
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

module.exports.actualiza_region = async (campos) => {
    if(('cod_region' in campos) && ('nom_region' in campos) && ('cod_estado' in campos)){
        var getimp = await azureSqlClient({C:"REGION"})
                    .where("C.REGION_ID", `${campos.cod_region}`)
                    .first();
            if(getimp){
                try {
                    let dataActualiza = await azureSqlClient("REGION")
                    .where('REGION_ID', `${campos.cod_region}`)
                    .update({
                        REGION_DESCRIPCION  : campos.nom_region,
                        ESTADO_ID           : campos.cod_estado
                    }).then(() => {
                        console.log('Nueva Region actualizada', campos.cod_region);
                        return {'success' : true,
                            "cod_mensaje" : 1031,
                            'mensaje' : 'Nueva Region actualizada correctamente',
                            'cod_region' : campos.cod_region};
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
                return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'Region no fue localizada'};
            }

    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_region = async (campos) => {
    if(('cod_region' in campos)){
        try {
            var getimp = await azureSqlClient({C:"REGION"})
                    .where("C.REGION_ID", `${campos.cod_region}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('REGION')
                .where('REGION_ID', `${campos.cod_region}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Region no fue localizada'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}