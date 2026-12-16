const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal")

module.exports.getlista_aeropuerto = async (campos) => {
    const estructuraConsulta =  azureSqlClient({A:"AEROPUERTO"})
    if(('cod_aeropuerto' in campos)){
        estructuraConsulta.where('A.AEROPUERTO_ID',`${campos.cod_aeropuerto}`)
    }
    if(('cod_iata' in campos)){
        estructuraConsulta.where('A.AEROPUERTO_CODIGO',`${campos.cod_iata}`)
    }
    if(('cod_pais' in campos)){
        estructuraConsulta.where('A.PAIS_ID',`${campos.cod_pais}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('A.ESTADO_ID',`${campos.cod_estado}`)
    }

    const data = await estructuraConsulta.select(
        'A.AEROPUERTO_ID AS COD_AEROPUERTO', 
        'A.AEROPUERTO_CODIGO AS COD_IATA', 
        'A.AEROPUERTO_NOMBRE AS NOMBRE', 
        'A.PAIS_ID AS COD_PAIS', 
        'A.ESTADO_ID AS COD_ESTADO', 
    )
    return data;
}

module.exports.insertar_aeropuerto = async (campos) => {
    if(('cod_iata' in campos) && ('nombre' in campos) && ('cod_pais' in campos)){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'AEROPUERTO'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("AEROPUERTO")
                .insert({
                    AEROPUERTO_ID       : idnuevo,
                    AEROPUERTO_CODIGO   : campos.cod_iata,
                    AEROPUERTO_NOMBRE   : campos.nombre,
                    PAIS_ID             : campos.cod_pais,
                    ESTADO_ID           : campos.cod_estado || 1,
                }).then(async () => {
                    console.log('Nuevo aeropuerto creado ID:' , idnuevo);
                    return {'success' : true,
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Aeropuerto creado correctamente' ,
                            'cod_aeropuerto' : idnuevo.toString()};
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

module.exports.actualizar_aeropuerto = async (campos) => {
    if(('cod_aeropuerto' in campos) && ('cod_iata' in campos) && ('nombre' in campos) && ('cod_pais' in campos) && ('cod_estado' in campos)){
        try {
            let dataActualiza = await azureSqlClient("AEROPUERTO")
            .where('AEROPUERTO_ID', `${campos.cod_aeropuerto}`)
            .update({
                AEROPUERTO_ID       : campos.cod_aeropuerto,
                AEROPUERTO_CODIGO   : campos.cod_iata,
                AEROPUERTO_NOMBRE   : campos.nombre,
                PAIS_ID             : campos.cod_pais,
                ESTADO_ID           : campos.cod_estado || 1,
            }).then(() => {
                console.log('Aeropuerto actualizado', campos.cod_aeropuerto);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'Aeropuerto actualizado correctamente',
                    'cod_aeropuerto' : campos.cod_aeropuerto};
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

module.exports.eliminar_aeropuerto = async (campos) => {
    if(('cod_aeropuerto' in campos)){
        try {
            var getAeropuerto = await azureSqlClient({A:"AEROPUERTO"})
                .where("A.AEROPUERTO_ID", `${campos.cod_aeropuerto}`)
                .first();
            if(getAeropuerto){
                let eliminar = await azureSqlClient('AEROPUERTO')
                .where('AEROPUERTO_ID', `${campos.cod_aeropuerto}`)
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