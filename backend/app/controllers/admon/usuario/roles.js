const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatosroles = async (campos) => {
    const estructuraConsulta = azureSqlClient({R:"ROL"})     
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'R.ESTADO_ID');
    });
    if(('cod_rol' in campos)){
        estructuraConsulta.where('R.ROL_ID',`${campos.cod_rol}`);
    }
    const consulta = await estructuraConsulta.select(
        "R.ROL_DESCRIPCION AS ROL_DESC","R.ROL_ID AS COD_ROL",
        "R.ROL_FECHA_INGRESO AS FECHA_REG",
        "R.ESTADO_ID AS COD_ESTADO","ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "R.ROL_JSON AS JSON_ROL","R.ROL_FECHA_ACTUALIZA_JSON AS FECHA_ULTIMO_CAMBIO");
    return consulta;   
}

module.exports.insertrol = async (campos) => {    
    if(('rol_desc' in campos) && campos.rol_desc !=''  && ('cod_estado' in campos) && campos.cod_estado !=''){
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ROL'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("ROL")
                 .insert({
                     ROL_ID              : idnuevo,
                     ROL_DESCRIPCION     : campos.rol_desc,
                     ESTADO_ID           : campos.cod_estado,
                     ROL_FECHA_INGRESO   : await cropa_fecha_hora_actual(),
                 }).then(async () => {
                     console_log('Nuevo rol creado ID:' , idnuevo);
                     return {'success' : true, 
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Rol creado correctamente' ,
                             'cod_rol' : idnuevo.toString()};   
                 }).catch((e) => {
                     console_log(e.toString());                    
                     return {"success" : false, "cod_mensaje" : 1042, "error" : e.toString()};
                 }
                 );

                 return resinsert;
                 
             } catch (error) {
                 return {'success' : false, 
                     'mensaje' : error};                        
             } 
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
        } 
    }else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.actualizarol = async (campos) => {
    
    if(('rol_desc' in campos) && campos.rol_desc !=''  && ('cod_estado' in campos) && campos.cod_estado !='' && ('cod_rol' in campos) && campos.cod_rol !='' ){
        let buscarol = await azureSqlClient("ROL")
                .where('ROL_ID', `${campos.cod_rol}`)
                .first();        
             if(buscarol) {
                let estupdate = await azureSqlClient("ROL")
                .where('ROL_ID', `${campos.cod_rol}`)
                 .update({                                            
                    ROL_DESCRIPCION     : campos.rol_desc,
                    ESTADO_ID           : campos.cod_estado,                    
                 }).then(async () => {
                     console_log('Rol actualizado  ID:' , campos.cod_rol);
                     return {'success' : true, 
                            "cod_mensaje" : 1031,
                             'mensaje' : 'Rol actualizado correctamente' ,
                             'cod_rol' : campos.cod_rol.toString()};   
                 }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false,  "cod_mensaje" : 1032, "error" : e.toString()};
                }
                );

                 return estupdate;
                 
             } else {
                 return {'success' : false, 
                    "cod_mensaje" : 1034,                    
                     'mensaje' : "Registro no localizado"};                        
             }  
    }else{
        return {'success' : false,  "cod_mensaje" : 1031,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminarrol = async (campos) => {
    if(('cod_rol' in campos)){
            //recuperar estado
            var getestado = await azureSqlClient("ROL")
                    .where("ROL_ID", `${campos.cod_rol}`)
                    .first();

            if(getestado){
                var res_elimi = await azureSqlClient('ROL')
                .where('ROL_ID', `${campos.cod_rol}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true, "cod_mensaje" : 1051,'mensaje' :'Rol Eliminado correctamente'};
                });

                return res_elimi;
            }else{
                return {'success': false, "cod_mensaje" : 1052, 'mensaje' : 'Rol no fue localizado'};
            }    
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro requerido'};
        
    }
}
