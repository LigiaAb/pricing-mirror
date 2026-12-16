const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.get_lista_tipocenco = async (campos) => {
    const estructuraConsulta =  azureSqlClient({TC:"TIPO_CENTRO_COSTO"})
    .leftJoin({ T: "TIPO" }, function () {
        this.on( 'T.TIPO_ID', '=', 'TC.TIPO_ID');
    })
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'TC.ESTADO_ID');
    })
    .leftJoin({ EM: "EMPRESA" }, function () {
        this.on( 'EM.EMPRESA_ID', '=', 'TC.EMPRESA_ID');
    })
    .leftJoin({ CC: "CENTRO_COSTO" }, function () {
        this.on( 'CC.CENCOS_ID', '=', 'TC.CENCOS_ID');
    });

    if(('cod_tipo_cenco' in campos)){
        estructuraConsulta.where('TC.TIPOCENTROCOSTO_ID',`${campos.cod_tipo_cenco}`)
    }
    if(('cod_empresa' in campos)){
        estructuraConsulta.where('TC.EMPRESA_ID',`${campos.cod_empresa}`)
    }
    if(('cod_cenco' in campos)){
        estructuraConsulta.where('TC.CENCOS_ID',`${campos.cod_cenco}`)
    }
    if(('cod_tipo' in campos)){
        estructuraConsulta.where('TC.TIPO_ID',`${campos.cod_tipo}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('TC.ESTADO_ID',`${(campos.cod_estado)}`)
    }
    if(('tipo_tabla' in campos)){
        estructuraConsulta.where('T.TIPO_TABLA',`${(campos.tipo_tabla.trim())}`)
    }
    
    const data = await estructuraConsulta.select(
        "TC.TIPOCENTROCOSTO_ID AS COD_TIPO_CENCO",
        "TC.TIPO_ID AS COD_TIPO",
        "T.TIPO_DESCRIPCION AS TIPO_DESC",
        "T.TIPO_TABLA AS TIPO_TABLA",
        "TC.EMPRESA_ID AS COD_EMPRESA",
        "EM.EMPRESA_NOMBRE AS EMPRESA_NOMBRE",
        "TC.CENCOS_ID as COD_CENCO",
        "CC.CENCOD_NOMBRE as CENCO_NOMBRE",
        "TC.TIPOCENTROCOSTO_FECHA_INICIO AS FECHA_INICIO",
        "TC.TIPOCENTROCOSTO_FECHA_FIN AS FECHA_FIN",
        "TC.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
    );
    return data;
}

module.exports.inserta_tipocenco = async (campos) => {
    if(('cod_tipo' in campos) && ('cod_cenco' in campos) && ('cod_empresa' in campos) ){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'TIPO_CENTRO_COSTO'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("TIPO_CENTRO_COSTO")
                 .insert({
                    TIPOCENTROCOSTO_ID              : idnuevo,
                    CENCOS_ID                       : campos.cod_cenco,
                    EMPRESA_ID                      : campos.cod_empresa,
                    TIPO_ID                         : campos.cod_tipo,
                    TIPOCENTROCOSTO_FECHA_INICIO    : campos.fecha_inicio || await cropa_fecha_hora_actual(),
                    TIPOCENTROCOSTO_FECHA_FIN       : campos.fecha_fin,
                    ESTADO_ID                       : campos.cod_estado || 1
                 }).then(async () => {
                     console.log('Tipo asignado a centro de costo, ID:' , idnuevo);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Tipo asignado a centro de costo correctamente' ,
                             'cod_tipo_cenco' : idnuevo.toString()};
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

module.exports.actualiza_tipocenco = async (campos) => {
    if(('cod_tipo_cenco' in campos) && ('cod_tipo' in campos) && ('cod_cenco' in campos) 
        && ('cod_empresa' in campos) && ('cod_estado' in campos)){
            try {
                let dataActualiza = await azureSqlClient("TIPO_CENTRO_COSTO")
                .where('TIPOCENTROCOSTO_ID', `${campos.cod_tipo_cenco}`)
                .update({                    
                    TIPOCENTROCOSTO_ID               : campos.cod_tipo_cenco,
                    CENCOS_ID                       : campos.cod_cenco,
                    EMPRESA_ID                      : campos.cod_empresa,
                    TIPO_ID                         : campos.cod_tipo,
                    TIPOCENTROCOSTO_FECHA_INICIO    : campos.fecha_inicio,
                    TIPOCENTROCOSTO_FECHA_FIN       : campos.fecha_fin,
                    ESTADO_ID                       : campos.cod_estado
                }).then(() => {
                    console.log('Asignacion de tipo a centro de costo actualizada, ID', campos.cod_tipo_cenco);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Asignacion de tipo a centro de costo actualizada',
                        'cod_tipo_cenco' : campos.cod_tipo_cenco};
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

module.exports.eliminar_tipocenco = async (campos) => {
    if(('cod_tipo_cenco' in campos)){
        try {
            var getimp = await azureSqlClient({T:"TIPO_CENTRO_COSTO"})
                    .where("T.TIPOCENTROCOSTO_ID", `${campos.cod_tipo_cenco}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('TIPO_CENTRO_COSTO')
                .where('TIPOCENTROCOSTO_ID', `${campos.cod_tipo_cenco}`)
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