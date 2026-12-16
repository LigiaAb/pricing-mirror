const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatosestados = async (campos) => {
    
    const estructuraConsulta =  azureSqlClient({E:"ESTADO"})
                                .leftJoin({ TI: "TIPO" }, function () {
                                    this.on( 'TI.TIPO_ID', '=', 'E.TIPO_ID');
                                });

    if(('cod_estado' in campos)){
        estructuraConsulta.where('E.ESTADO_ID',`${campos.cod_estado}`);
    }
    if(('estado_desc' in campos)){
        estructuraConsulta.where('E.ESTADO_DESCRIPCION',`${campos.estado_desc}`);
    }
    if(('cod_tipo' in campos)){
        estructuraConsulta.where('E.TIPO_ID',`${campos.cod_tipo}`);
    }
    if(('tipo_desc' in campos)){
        estructuraConsulta.where('TI.TIPO_DESCRIPCION',`${campos.tipo_desc}`);
    }

    const consulta = await estructuraConsulta.select(
        "E.ESTADO_ID AS COD_ESTADO",
        "E.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "TI.TIPO_ID AS COD_TIPO",
        "TI.TIPO_DESCRIPCION AS NOM_TIPO",
        );
    
    return consulta;
}

module.exports.insertestado = async (campos) => {
    if(('estado_desc' in campos) && campos.estado_desc !='' && ('cod_tipo' in campos)){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ESTADO'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("ESTADO")
                     .insert({
                         ESTADO_ID           : idnuevo,
                         ESTADO_DESCRIPCION  : campos.estado_desc,
                         TIPO_ID             : campos.cod_tipo
                     }).then(async () => {
                         console.log('Nuevo estado creado ID:' , idnuevo);
                         return {'success' : true, 
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'Estado creado correctamente' ,
                                 'cod_estado' : idnuevo.toString()};   
                     }).catch((e) => {
                         console_log(e.toString());                    
                         return {"success" : false,"cod_mensaje" : 1042, "error" : e.toString()};
                     }
                     );
 
                     return resinsert;
                     
                 } catch (error) {
                     return {'success' : false, 
                         "cod_mensaje" : 1044,
                         'mensaje' : error};                        
                 } 
            }else{
                return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
            }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.actualizaestado = async (campos) => {
    
    if(('estado_desc' in campos) && campos.estado_desc !='' 
        && ('cod_estado' in campos) && campos.cod_estado !='' && ('cod_tipo' in campos)){
             try {
                let estupdate = await azureSqlClient("ESTADO")
                .where('ESTADO_ID', `${campos.cod_estado}`)
                 .update({                        
                        ESTADO_DESCRIPCION   : campos.estado_desc,
                        TIPO_ID             : campos.cod_tipo
                 }).then(async () => {
                     console.log('Estado actualizado  ID:' , campos.cod_estado);
                     return {'success' : true, 
                            "cod_mensaje" : 1031,   
                             'mensaje' : 'Estado actualizado correctamente' ,
                             'cod_estado' : campos.cod_estado.toString()};   
                 }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false,"cod_mensaje" : 1032, "error" : e.toString()};
                }
                );

                 return estupdate;
                 
             } catch (error) {
                 return {'success' : false, 
                    "cod_mensaje" : 1034,
                     'mensaje' : error.toString()};                        
             }  
    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminarestado = async (campos) => {
    if(('cod_estado' in campos)){
            //recuperar estado
            var getestado = await azureSqlClient("ESTADO")
                    .where("ESTADO_ID", `${campos.cod_estado}`)
                    .first();

            if(getestado){
                var res_elimi = await azureSqlClient('ESTADO')
                .where('ESTADO_ID', `${campos.cod_estado}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true, "cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false,"cod_mensaje" : 1052, "error" : e.toString()};
                }
                );

                return res_elimi;
            }else{
                return {'success': false, "cod_mensaje" : 1054, 'mensaje' : 'Estado no fue localizado'};
            }    
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053, 'mensaje' : 'Debe de enviar el parametro'};
        
    }
}
