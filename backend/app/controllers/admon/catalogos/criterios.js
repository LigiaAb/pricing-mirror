const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");


module.exports.getlista_criterios = async (campos) => {
    const estructuraConsulta =  azureSqlClient({C:"CRITERIO"})
    .leftJoin({ TD: "TIPO_DATO" }, function () {
        this.on( 'TD.TIPODATO_ID', '=', 'C.TIPODATO_ID');
    }) 

    if(('cod_criterio' in campos)){
        estructuraConsulta.where('C.CRITERIO_ID',`${campos.cod_criterio}`)
    }
    if(('criterio_formulario' in campos)){
        estructuraConsulta.where('C.CRITERIO_FORMULARIO',`${campos.criterio_formulario}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('C.ESTADO_ID',`${campos.cod_estado}`)
    }
    const data = await estructuraConsulta.select(
        'C.CRITERIO_ID AS COD_CRITERIO', 
        'C.CRITERIO_DESCRIPCION AS DESCRIPCION', 
        'C.CRITERIO_CAMPO AS CAMPO', 
        'C.CRITERIO_FORMULARIO AS FORMULARIO', 
        'C.TIPODATO_ID AS COD_TIPO_DATO', 
        "TD.TIPODATO_DESCRIPCION AS TIPO_DATO_DESC",
        'C.ESTADO_ID AS COD_ESTADO', 
        'C.TIPO_ID AS COD_TIPO'
    )
    return data;
}

module.exports.insertar_criterio = async (campos) => {
    if(('descripcion' in campos) && ('campo' in campos) && ('formulario' in campos) && ('cod_tipo_dato' in campos)){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'CRITERIO'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("CRITERIO")
                .insert({
                    CRITERIO_ID             : idnuevo, 
                    CRITERIO_DESCRIPCION    : campos.descripcion, 
                    CRITERIO_CAMPO          : campos.campo, 
                    CRITERIO_FORMULARIO     : campos.formulario, 
                    TIPODATO_ID             : campos.cod_tipo_dato, 
                    ESTADO_ID               : campos.cod_estado || 1, 
                    TIPO_ID                 : campos.cod_tipo
                }).then(async () => {
                    console.log('Nuevo criterio creado ID:' , idnuevo);
                    return {'success' : true,
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Criterio creado correctamente' ,
                            'cod_criterio' : idnuevo.toString()};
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

module.exports.actualizar_criterio = async (campos) => {
    if(('cod_criterio' in campos) &&  ('descripcion' in campos) && ('campo' in campos) && ('formulario' in campos) 
        && ('cod_tipo_dato' in campos) && ('cod_estado' in campos)){
        try {
            let dataActualiza = await azureSqlClient("CRITERIO")
            .where('CRITERIO_ID', `${campos.cod_criterio}`)
            .update({
                CRITERIO_ID             : campos.cod_criterio, 
                CRITERIO_DESCRIPCION    : campos.descripcion, 
                CRITERIO_CAMPO          : campos.campo, 
                CRITERIO_FORMULARIO     : campos.formulario, 
                TIPODATO_ID             : campos.cod_tipo_dato, 
                ESTADO_ID               : campos.cod_estado, 
                TIPO_ID                 : campos.cod_tipo
            }).then(() => {
                console.log('Criterio actualizado', campos.cod_criterio);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'Criterio actualizado correctamente',
                    'cod_criterio' : campos.cod_criterio};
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

module.exports.eliminar_criterio = async (campos) => {
    if(('cod_criterio' in campos)){
        try {
            var getCriterio = await azureSqlClient({C:"CRITERIO"})
                .where("C.CRITERIO_ID", `${campos.cod_criterio}`)
                .first();
            if(getCriterio){
                let eliminar = await azureSqlClient('CRITERIO')
                .where('CRITERIO_ID', `${campos.cod_criterio}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Ruta no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}