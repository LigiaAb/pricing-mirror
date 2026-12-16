const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal")

module.exports.getlista_puertos = async (campos) => {
    const estructuraConsulta =  azureSqlClient({P:"PUERTO"})
    if(('puerto_id' in campos)){
        estructuraConsulta.where('P.PUERTO_ID',`${campos.puerto_id}`)
    }
    if(('cod_puerto' in campos)){
        estructuraConsulta.where('P.PUERTO_CODIGO',`${campos.cod_puerto}`)
    }
    if(('cod_pais' in campos)){
        estructuraConsulta.where('A.PAIS_ID',`${campos.cod_pais}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('A.ESTADO_ID',`${campos.cod_estado}`)
    }

    const data = await estructuraConsulta.select(
        'P.PUERTO_ID AS PUERTO_ID', 
        'P.PUERTO_CODIGO AS COD_PUERTO', 
        'P.PUERTO_NOMBRE AS NOMBRE', 
        'P.PAIS_ID AS COD_PAIS', 
        'P.ESTADO_ID AS COD_ESTADO', 
    )
    return data;
}

module.exports.insertar_puerto = async (campos) => {
    if(('cod_puerto' in campos) && ('nombre' in campos) && ('cod_pais' in campos)){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'PUERTO'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("PUERTO")
                .insert({
                    PUERTO_ID       : idnuevo,
                    PUERTO_CODIGO   : campos.cod_puerto,
                    PUERTO_NOMBRE   : campos.nombre,
                    PAIS_ID         : campos.cod_pais,
                    ESTADO_ID       : campos.cod_estado || 1,
                }).then(async () => {
                    console.log('Nuevo puerto creado ID:' , idnuevo);
                    return {'success' : true,
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Puerto creado correctamente' ,
                            'puerto_id' : idnuevo.toString()};
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                });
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

module.exports.actualizar_puerto = async (campos) => {
    if(('puerto_id' in campos) && ('cod_puerto' in campos) && ('nombre' in campos) && ('cod_pais' in campos) && ('cod_estado' in campos)){
        try {
            let dataActualiza = await azureSqlClient("PUERTO")
            .where('PUERTO_ID', `${campos.puerto_id}`)
            .update({
                PUERTO_ID       : campos.puerto_id,
                PUERTO_CODIGO   : campos.cod_puerto,
                PUERTO_NOMBRE   : campos.nombre,
                PAIS_ID         : campos.cod_pais,
                ESTADO_ID       : campos.cod_estado || 1,
            }).then(() => {
                console.log('Puerto actualizado', campos.cod_aeropuerto);
                return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Puerto actualizado correctamente',
                        'puerto_id' : campos.cod_aeropuerto};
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

module.exports.eliminar_puerto = async (campos) => {
    if(('puerto_id' in campos)){
        try {
            var getPuerto = await azureSqlClient({P:"PUERTO"})
                .where("P.PUERTO_ID", `${campos.puerto_id}`)
                .first();
            if(getPuerto){
                let eliminar = await azureSqlClient('PUERTO')
                .where('PUERTO_ID', `${campos.puerto_id}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                }
                );

                return eliminar;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Rubr no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}