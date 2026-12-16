const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.get_lista_tiporelacion = async (campos) => {
    const estructuraConsulta =  azureSqlClient({TR:"TIPO_RELACION"})
    .leftJoin({ T: "TIPO" }, function () {
        this.on( 'T.TIPO_ID', '=', 'TR.TIPO_ID');
    })
    .leftJoin({ TP: "TIPO" }, function () {
        this.on( 'TP.TIPO_ID', '=', 'TR.TIPO_PADRE_ID');
    })

    if(('cod_relacion_tipo' in campos)){
        estructuraConsulta.where('TR.TIPORELACION_ID',`${campos.cod_relacion_tipo}`)
    }
    if(('cod_tipo' in campos)){
        estructuraConsulta.where('TR.TIPO_ID',`${campos.cod_tipo}`)
    }
    if(('cod_tipo_padre' in campos)){
        estructuraConsulta.where('TR.TIPO_PADRE_ID',`${campos.cod_tipo_padre}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('TR.ESTADO_ID',`${(campos.cod_estado)}`)
    }
    if(('tipo_tabla' in campos)){
        estructuraConsulta.where('T.TIPO_TABLA',`${(campos.tipo_tabla.trim())}`)
    }
    if(('tipo_padre_tabla' in campos)){
        estructuraConsulta.where('TP.TIPO_TABLA',`${(campos.tipo_padre_tabla.trim())}`)
    }
    if('tipo_descripcion_padre' in campos){
        estructuraConsulta.where('TP.TIPO_DESCRIPCION',`${(campos.tipo_descripcion_padre.trim())}`)
    }
    
    const data = await estructuraConsulta.select(
        "TR.TIPORELACION_ID AS COD_RELACION_TIPO",
        "TR.TIPO_ID AS COD_TIPO",
        "T.TIPO_DESCRIPCION AS TIPO_DESC",
        "T.TIPO_TABLA AS TIPO_TABLA",
        "TR.TIPO_PADRE_ID AS COD_TIPO_PADRE",
        "TP.TIPO_DESCRIPCION AS TIPO_PADRE_DESC",
        "TP.TIPO_TABLA AS TIPO_PADRE_TABLA",
        "TR.TIPORELACION_FECHA_INICIO AS FECHA_INICIO",
        "TR.TIPORELACION_FECHA_FIN AS FECHA_FIN",
        "TR.ESTADO_ID AS COD_ESTADO"
    );
    return data;
}

module.exports.inserta_tiporelacion = async (campos) => {
    if(('cod_tipo' in campos) && ('cod_tipo_padre' in campos)){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'TIPO_RELACION'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("TIPO_RELACION")
                 .insert({
                    TIPORELACION_ID             : idnuevo,
                    TIPO_ID                     : campos.cod_tipo,
                    TIPO_PADRE_ID               : campos.cod_tipo_padre,
                    TIPORELACION_FECHA_INICIO   : campos.fecha_inicio || await cropa_fecha_hora_actual(),
                    TIPORELACION_FECHA_FIN      : campos.fecha_fin,
                    ESTADO_ID                   : campos.cod_estado || 1
                 }).then(async () => {
                     console.log('Nuevo Relacion Tipo creada ID:' , idnuevo);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Relacion Tipo creada correctamente' ,
                             'cod_relacion_tipo' : idnuevo.toString()};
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

module.exports.actualiza_tiporelacion = async (campos) => {
    if(('cod_relacion_tipo' in campos)  & ('cod_tipo' in campos) && ('cod_tipo_padre' in campos) 
        && ('cod_estado' in campos)){
            try {
                let dataActualiza = await azureSqlClient("TIPO_RELACION")
                .where('TIPORELACION_ID', `${campos.cod_relacion_tipo}`)
                .update({                    
                    TIPORELACION_ID             : campos.cod_relacion_tipo,
                    TIPO_ID                     : campos.cod_tipo,
                    TIPO_PADRE_ID               : campos.cod_tipo_padre,
                    TIPORELACION_FECHA_INICIO   : campos.fecha_inicio,
                    TIPORELACION_FECHA_FIN      : campos.fecha_fin,
                    ESTADO_ID                   : campos.cod_estado
                }).then(() => {
                    console.log('Relacion Tipo actualizada', campos.cod_relacion_tipo);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Relacion Tipo actualizada correctamente',
                        'cod_relacion_tipo' : campos.cod_relacion_tipo};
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

module.exports.eliminar_tiporelacion = async (campos) => {
    if(('cod_relacion_tipo' in campos)){
        try {
            var getimp = await azureSqlClient({T:"TIPO_RELACION"})
                    .where("T.TIPORELACION_ID", `${campos.cod_relacion_tipo}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('TIPO_RELACION')
                .where('TIPORELACION_ID', `${campos.cod_relacion_tipo}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Tipo no fue localizada'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necearios'};
        
    }
}