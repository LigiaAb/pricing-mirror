

module.exports.getdatarolxpuesto = async (campos) => {
    const estructuraConsulta = azureSqlClient({RP:"ROL_PUESTO"})
                    .leftJoin({ P: "PUESTO" }, function () {
                    this.on( 'P.PUESTO_ID', '=', 'RP.PUESTO_ID');
                    })
                    .leftJoin({ R: "ROL" }, function () {
                        this.on( 'R.ROL_ID', '=', 'RP.ROL_ID');
                    })
                    .leftJoin({ ES: "ESTADO" }, function () {
                        this.on( 'ES.ESTADO_ID', '=', 'RP.ESTADO_ID');
                    });
    if(('cod_puesto' in campos)){
        estructuraConsulta.where('RP.PUESTO_ID',`${campos.cod_puesto}`);
    }if(('cod_rol' in campos)){
        estructuraConsulta.where('RP.ROL_ID',`${campos.cod_rol}`);
    }    
    
    const consulta = await estructuraConsulta.select(
        "RP.PUESTO_ID AS COD_PUESTO",
        "P.PUESTO_DESCRIPCION AS NOM_PUESTO",
        "RP.ROL_ID AS COD_ROL",
        "R.ROL_DESCRIPCION AS ROL_DESC",
        "RP.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "RP.ROLPUE_FECHA_INGRESO AS FECHA_REG");
    return consulta;
}

module.exports.insertrolxpuesto = async (campos) => {
    if(('cod_puesto' in campos) && ('cod_rol' in campos) && ('cod_estado' in campos)){        
            let dataActualiza = await azureSqlClient("ROL_PUESTO")
                    .where('PUESTO_ID', `${campos.cod_puesto}`)
                    .where('ROL_ID', `${campos.cod_rol}`)                  
                    .first();
            if(dataActualiza){
                return {'success' : false,"cod_mensaje" : 1046, 'mensaje' : 'Ya existe una relacion entre el puesto y rol'};

            }else{
                let resinsert = await azureSqlClient("ROL_PUESTO")
                 .insert({
                    PUESTO_ID               : campos.cod_puesto,
                    ROL_ID                  : campos.cod_rol,                                                               
                    ESTADO_ID               : campos.cod_estado,                    
                    ROLPUE_FECHA_INGRESO    : await cropa_fecha_hora_actual(),
                 }).then(async () => {
                     console.log('Relacion rol puesto creada ID:' , campos.cod_puesto.toString());
                     return {'success' : true, 
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Relacion rol-puesto creada correctamente' ,
                             'cod_puesto' : campos.cod_puesto.toString()};
                 }).catch((e) => {
                     console_log(e.toString());                    
                     return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                 });
                 return resinsert;
            }                            
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.actualizarrolxpuesto = async (campos) => {
    if(('cod_puesto' in campos) && ('cod_rol' in campos) && ('cod_estado' in campos) && ('cod_puesto_n' in campos) && ('cod_rol_n' in campos) ){
        let dataActualiza = await azureSqlClient("ROL_PUESTO")
        .where('PUESTO_ID', `${campos.cod_puesto}`)
        .where('ROL_ID', `${campos.cod_rol}`)
        .update({
            PUESTO_ID               : campos.cod_puesto_n,
            ROL_ID                  : campos.cod_rol_n,                                                               
            ESTADO_ID               : campos.cod_estado,                                                                               
        }).then(() => {
            console_log('Relacion rol-puesto actualizada', campos.cod_rol_n);
            return {'success' : true,
                "cod_mensaje" : 1031,
                 'mensaje' : 'Relacion rol-puesto actualizada correctamente' ,
                 'cod_rol' : campos.cod_rol_n};
        }).catch((e) => {
            console_log(e.toString());                    
            return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
        }
        );
        return dataActualiza;
    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminarrolxpuesto = async (campos) => {
    if(('cod_puesto' in campos) && ('cod_rol' in campos)){
            let dataActualiza = await azureSqlClient("ROL_PUESTO")
                    .where('PUESTO_ID', `${campos.cod_puesto}`)
                    .where('ROL_ID', `${campos.cod_rol}`)                  
                    .first();
            if(dataActualiza){
                let regeliminado = await azureSqlClient("ROL_PUESTO")
                    .where('PUESTO_ID', `${campos.cod_puesto}`)
                    .where('ROL_ID', `${campos.cod_rol}`)               
                    .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052,"error" : e.toString()};
                }
                );

                return regeliminado;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Opcion no fue localizada'};
            }    
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}