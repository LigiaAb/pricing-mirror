const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal")

module.exports.getlista_punto_enlace_identificacion = async (campos) => {
    const estructuraConsulta =  azureSqlClient({PEI:"PUNTO_ENLACE_IDENTIFICACION"})
    .leftJoin({ TI: "TIPO" }, function () {
        this.on( 'TI.TIPO_ID', '=', 'PEI.TIPO_ID');
    })
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'PEI.ESTADO_ID');
    })
    if(('cod_puntoenlace_identificacion' in campos)){
        estructuraConsulta.where('PEI.PEIDENTFICACION_ID',`${campos.cod_puntoenlace_identificacion}`)
    }
    if(('cod_puntoenlace' in campos)){
        estructuraConsulta.where('PEI.PUNTOENLACE_ID',`${campos.cod_puntoenlace}`)
    }
    if(('cod_tipo' in campos)){
        estructuraConsulta.where('PEI.TIPO_ID',`${campos.cod_tipo}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('PEI.ESTADO_ID',`${campos.cod_estado}`)
    }
    const data_identificacion = await estructuraConsulta.select(
        'PEI.PEIDENTFICACION_ID AS COD_PUNTOENLACE_IDENTIFICACION', 
        'PEI.PEIDENTFICACION_CODIGO AS CODIGO',
        'PEI.PUNTOENLACE_ID AS COD_PUNTOENLACE',
        'PEI.TIPO_ID AS COD_TIPO', 
        'TI.TIPO_DESCRIPCION',
        'PEI.ESTADO_ID AS COD_ESTADO', 
        'ES.ESTADO_DESCRIPCION AS ESTADO_DESC',
    )
    return data_identificacion;
}

module.exports.insertar_punto_enlace_identificacion = async (campos) => {
    if(('codigo' in campos) && ('cod_puntoenlace' in campos) && ('cod_tipo' in campos)){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'PUNTO_ENLACE_IDENTIFICACION'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("PUNTO_ENLACE_IDENTIFICACION")
                .insert({
                    PEIDENTFICACION_ID      : idnuevo,
                    PEIDENTFICACION_CODIGO  : campos.codigo,
                    PUNTOENLACE_ID          : campos.cod_puntoenlace,
                    TIPO_ID                 : campos.cod_tipo,
                    ESTADO_ID               : campos.cod_estado || 1,
                }).then(async () => {
                    console.log('Nuevo punto de enlace identificacion creado ID:' , idnuevo);
                    return {'success' : true,
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Punto de enlace identificacion correctamente' ,
                            'cod_puntoenlace_identificacion' : idnuevo.toString()};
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

module.exports.actualizar_punto_enlace_identificacion = async (campos) => {
    if(('codigo' in campos) && ('cod_puntoenlace' in campos) && ('cod_tipo' in campos)
        && ('cod_puntoenlace_identificacion' in campos) && ('cod_estado' in campos)){
        try {
            let dataActualiza = await azureSqlClient("PUNTO_ENLACE_IDENTIFICACION")
            .where('PEIDENTFICACION_ID', `${campos.cod_puntoenlace_identificacion}`)
            .update({
                PEIDENTFICACION_ID      : campos.cod_puntoenlace_identificacion,
                PEIDENTFICACION_CODIGO  : campos.codigo,
                PUNTOENLACE_ID          : campos.cod_puntoenlace,
                TIPO_ID                 : campos.cod_tipo,
                ESTADO_ID               : campos.cod_estado,
            }).then(() => {
                console.log('Punto de enlace actualizado', campos.cod_puntoenlace_identificacion);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'Punto de enlace actualizado correctamente',
                    'cod_puntoenlace_identificacion' : campos.cod_puntoenlace_identificacion};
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

module.exports.eliminar_punto_enlace_identificacion = async (campos) => {
    if(('cod_puntoenlace_identificacion' in campos)){
        try {
            var getPuntoEnlace = await azureSqlClient({P:"PUNTO_ENLACE_IDENTIFICACION"})
                .where("P.PEIDENTFICACION_ID", `${campos.cod_puntoenlace_identificacion}`)
                .first();
            if(getPuntoEnlace){
                let eliminar = await azureSqlClient('PUNTO_ENLACE_IDENTIFICACION')
                .where('PEIDENTFICACION_ID', `${campos.cod_puntoenlace_identificacion}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Punto de enlace no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}