const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal")

module.exports.getlista_punto_enlace_nombre = async (campos) => {
    const estructuraConsulta =  azureSqlClient({PEN:"PUNTO_ENLACE_NOMBRE"})
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'PEN.ESTADO_ID');
    })
    if(('cod_puntoenlace_nombre' in campos)){
        estructuraConsulta.where('PEN.PENOMBRE_ID',`${campos.cod_puntoenlace_nombre}`)
    }
    if(('cod_puntoenlace' in campos)){
        estructuraConsulta.where('PEN.PUNTOENLACE_ID',`${campos.cod_puntoenlace}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('PEN.ESTADO_ID',`${campos.cod_estado}`)
    }
    const data_nombre = await estructuraConsulta.select(
        'PEN.PENOMBRE_ID AS COD_PUNTOENLACE_NOMBRE', 
        'PEN.PENOMBRE_NOMBRE AS NOMBRE',
        'PEN.PUNTOENLACE_ID AS COD_PUNTOENLACE',
        'PEN.ESTADO_ID AS COD_ESTADO', 
        'ES.ESTADO_DESCRIPCION AS ESTADO_DESC',
    )
    return data_nombre;
}

module.exports.insertar_punto_enlace_nombre = async (campos) => {
    if(('nombre' in campos) && ('cod_puntoenlace' in campos)){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'PUNTO_ENLACE_NOMBRE'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("PUNTO_ENLACE_NOMBRE")
                .insert({
                    PENOMBRE_ID     : idnuevo,
                    PENOMBRE_NOMBRE : campos.nombre,
                    PUNTOENLACE_ID  : campos.cod_puntoenlace,
                    ESTADO_ID       : campos.cod_estado || 1,
                }).then(async () => {
                    console.log('Nuevo punto de enlace nombre creado ID:' , idnuevo);
                    return {'success' : true,
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Punto de enlace nombre correctamente' ,
                            'cod_puntoenlace_nombre' : idnuevo.toString()};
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

module.exports.actualizar_punto_enlace_nombre = async (campos) => {
    if(('nombre' in campos) && ('cod_puntoenlace' in campos) && ('cod_puntoenlace_nombre' in campos) && ('cod_estado' in campos)){
        try {
            let dataActualiza = await azureSqlClient("PUNTO_ENLACE_NOMBRE")
            .where('PENOMBRE_ID', `${campos.cod_puntoenlace_nombre}`)
            .update({
                PENOMBRE_ID     : campos.cod_puntoenlace_nombre,
                PENOMBRE_NOMBRE : campos.nombre,
                PUNTOENLACE_ID  : campos.cod_puntoenlace,
                ESTADO_ID       : campos.cod_estado
            }).then(() => {
                console.log('Punto de enlace nombre actualizado', campos.cod_puntoenlace_nombre);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'Punto de enlace nombre actualizado correctamente',
                    'cod_puntoenlace_nombre' : campos.cod_puntoenlace_nombre};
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

module.exports.eliminar_punto_enlace_nombre = async (campos) => {
    if(('cod_puntoenlace_nombre' in campos)){
        try {
            var getPuntoEnlace = await azureSqlClient({P:"PUNTO_ENLACE_NOMBRE"})
                .where("P.PENOMBRE_ID", `${campos.cod_puntoenlace_nombre}`)
                .first();
            if(getPuntoEnlace){
                let eliminar = await azureSqlClient('PUNTO_ENLACE_NOMBRE')
                .where('PENOMBRE_ID', `${campos.cod_puntoenlace_nombre}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Punto de enlace nombre no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}