const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getlista_periodicidad = async (campos) => {
    const estructuraConsulta =  azureSqlClient({P:"PERIODICIDAD"})
    if(('cod_periodicidad' in campos)){
        estructuraConsulta.where('P.PERIODICIDAD_ID',`${campos.cod_periodicidad}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('P.ESTADO_ID',`${campos.cod_estado}`)
    }
    const data = await estructuraConsulta.select(
        'P.PERIODICIDAD_ID AS COD_PERIODICIDAD', 
        'P.PERIODICIDAD_DESCRIPCION AS DESCRIPCION', 
        'P.PERIODICIDAD_DIAS AS NO_DIAS', 
        'P.ESTADO_ID AS COD_ESTADO', 
        'P.PERIODICIDAD_UNIDAD AS UNIDAD'
    );
    return data;
}

module.exports.insertar_periodicidad = async (campos) => {
    if(('descripcion' in campos) && ('no_dias' in campos) && ('cod_estado' in campos) && ('unidad' in campos)){
        
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'PERIODICIDAD'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("PERIODICIDAD")
                 .insert({
                    PERIODICIDAD_ID             : idnuevo,
                    PERIODICIDAD_DESCRIPCION    : campos.descripcion,
                    PERIODICIDAD_DIAS           : campos.no_dias,
                    ESTADO_ID                   : campos.cod_estado || 1,
                    PERIODICIDAD_UNIDAD         : campos.unidad,
                 }).then(async () => {
                     console.log('Nuevo periodicidad creado ID:' , idnuevo);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Periodicidad creada correctamente' ,
                             'cod_periodicidad' : idnuevo.toString()};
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

module.exports.actualizar_periodicidad = async (campos) => {
    if(('descripcion' in campos) && ('no_dias' in campos) && ('cod_estado' in campos) && ('cod_periodicidad' in campos)
    ){
        try {
            let dataActualiza = await azureSqlClient("PERIODICIDAD")
            .where('PERIODICIDAD_ID', `${campos.cod_periodicidad}`)
            .update({
                PERIODICIDAD_ID             : campos.cod_periodicidad,
                PERIODICIDAD_DESCRIPCION    : campos.descripcion,
                PERIODICIDAD_DIAS           : campos.no_dias,
                ESTADO_ID                   : campos.cod_estado,
                PERIODICIDAD_UNIDAD         : campos.unidad,
            }).then(() => {
                console.log('Periodicidad actualizada', campos.cod_periodicidad);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'Periodicidad actualizada correctamente',
                    'cod_periodicidad' : campos.cod_periodicidad};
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

module.exports.eliminar_periodicidad = async (campos) => {
    if(('cod_periodicidad' in campos)){
        try {
            var getObj = await azureSqlClient("PERIODICIDAD")
                .where("PERIODICIDAD_ID", `${campos.cod_periodicidad}`)
                .first();
            if(getObj){
                let objEliminar = await azureSqlClient('PERIODICIDAD')
                .where('PERIODICIDAD_ID', `${campos.cod_periodicidad}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                }
                );

                return objEliminar;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Periodicidad no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}