const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatos_region_pais = async (campos) => {
    const estructuraConsulta =  azureSqlClient({R:"REGION_PAIS"})
                                .leftJoin({ P: "PAIS" }, function () {
                                    this.on( 'P.PAIS_ID', '=', 'R.PAIS_ID');
                                })
                                .leftJoin({ RE: "REGION" }, function () {
                                    this.on( 'RE.REGION_ID', '=', 'R.REGION_ID');
                                });

    if(('cod_region' in campos) && campos.cod_region !=''){
        estructuraConsulta.where('R.REGION_ID',`${campos.cod_region}`)
    }
    if(('cod_pais' in campos) && campos.cod_pais !=''){
        estructuraConsulta.where('R.PAIS_ID',`${campos.cod_pais}`)
    }
    
    const data = await estructuraConsulta.select(
        "R.REGION_ID AS COD_REGION",
        "R.PAIS_ID AS COD_PAIS",
        "P.PAIS_NOMBRE AS NOMBRE_PAIS",
        "RE.REGION_DESCRIPCION AS NOM_REGION",        
        "R.REGIONPAIS_FECHA_INGRESO AS FECHA_REGISTRO");
    return data;
}

module.exports.inserta_region_pais = async (campos) => {
    if(('cod_region' in campos) && ('cod_pais' in campos)){
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'REGION_PAIS'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("REGION_PAIS")
                 .insert({
                     REGION_ID                  : campos.cod_region,                        
                     PAIS_ID                    : campos.cod_pais,
                     REGIONPAIS_FECHA_INGRESO   : await cropa_fecha_hora_actual()
                 }).then(async () => {
                     console.log('Nueva Region-pais creada ID:' , campos.cod_region);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Nueva Region-pais creada correctamente' ,
                             'cod_region' : campos.cod_region.toString()};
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

module.exports.actualiza_region_pais = async (campos) => {
    if(('cod_region' in campos) && ('cod_pais' in campos) &&
        ('cod_region_nuevo' in campos) && ('cod_pais_nuevo' in campos)){
            try {
                let dataActualiza = await azureSqlClient("REGION_PAIS")
                .where('REGION_ID', `${campos.cod_region}`)
                .where('PAIS_ID', `${campos.cod_pais}`)
                .update({                    
                    REGION_ID   : campos.cod_region_nuevo,
                    PAIS_ID     : campos.cod_pais_nuevo,
                    REGIONPAIS_FECHA_INGRESO   : await cropa_fecha_hora_actual()
                }).then(() => {
                    console.log('Nueva Region-Pais actualizada', campos.cod_region_nuevo);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Nueva Region-Pais actualizada correctamente',
                        'cod_region' : campos.cod_region_nuevo};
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

module.exports.eliminar_region_pais = async (campos) => {
    if(('cod_region' in campos) && ('cod_pais' in campos) ){
        try {
            var getimp = await azureSqlClient({C:"REGION_PAIS"})
                    .where('REGION_ID', `${campos.cod_region}`)
                    .where('PAIS_ID', `${campos.cod_pais}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('REGION_PAIS')
                .where('REGION_ID', `${campos.cod_region}`)
                .where('PAIS_ID', `${campos.cod_pais}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                });
                return impelim;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Region-Pais no fue localizada'};
            }
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}