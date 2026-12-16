const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatosempleados = async (campos) => {
    const estructuraConsulta = $getempleados = azureSqlClient({E:"EMPLEADO"});
    if(('cod_empleado' in campos)){    
        estructuraConsulta.where('E.EMPLEADO_ID',`${campos.cod_empleado}`);
    }
    if(('dpi_emp' in campos)){        
        estructuraConsulta.where('E.EMPLEADO_DPI',`${campos.dpi_emp}`)
    }
    const getempleado = await estructuraConsulta.select("E.EMPLEADO_ID AS COD_EMPLEADO","E.EMPLEADO_NOMBRES AS NOM_EMPLEADO",
        "E.EMPLEADO_APELLIDOS AS APELLIDO_EMP", "E.EMPLEADO_SEXO AS SEXO_EMP", "E.EMPLEADO_DPI AS DPI_EMP"
        ,"E.ESTADO_ID AS COD_ESTADO");

    return getempleado;   
}

module.exports.insertempleado = async (campos) => {
    if(('nom_empleado' in campos) && ('apellido_emp' in campos) && ('sexo_emp' in campos) && ('dpi_emp' in campos) && ('cod_estado' in campos)){
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'EMPLEADO'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("EMPLEADO")
                 .insert({
                     EMPLEADO_ID         : idnuevo,
                     EMPLEADO_NOMBRES    : campos.nom_empleado,
                     EMPLEADO_APELLIDOS  : campos.apellido_emp,
                     EMPLEADO_SEXO       : campos.sexo_emp,
                     EMPLEADO_DPI        : campos.dpi_emp,
                     ESTADO_ID           : campos.cod_estado,
                     EMPLEADO_FECHA_ALTA : await cropa_fecha_hora_actual()
                 }).then(async () => {
                     console_log('Nuevo empleado creado; cod_empleado:' , idnuevo);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Empleado creado correctamente' ,
                             'cod_empleado' : idnuevo};
                 }).catch((e) => {
                     console_log(e.toString());                    
                     return {"success" : false,"cod_mensaje" : 1042, "error" : e.toString()};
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
        return {'success' : false, "cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.actualizaempleado = async (campos) => {
    if(('nom_empleado' in campos) && ('apellido_emp' in campos) && ('sexo_emp' in campos) && ('dpi_emp' in campos) && ('cod_estado' in campos) && ('cod_empleado' in campos)){                 
            try {
                   let resinsert = await azureSqlClient("EMPLEADO")
                    .where('EMPLEADO_ID', `${campos.cod_empleado}`)
                    .update({                        
                        EMPLEADO_NOMBRES    : campos.nom_empleado,
                        EMPLEADO_APELLIDOS  : campos.apellido_emp,
                        EMPLEADO_SEXO       : campos.sexo_emp,
                        EMPLEADO_DPI        : campos.dpi_emp,
                        ESTADO_ID           : campos.cod_estado,                        
                    }).then(async () => {
                        console.log('Empleado actualizado; cod_empleado:' , campos.cod_empleado);
                        return {'success' : true,
                                "cod_mensaje" : 1031,
                                'mensaje' : 'Empleado actualizado correctamente' ,
                                'cod_empleado' : campos.cod_empleado};
                    }).catch((e) => {
                        console_log(e);                    
                        return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                    }
                    );
                    return resinsert;
                    
            } catch (error) {
                return {'success' : false,
                    "cod_mensaje" : 1034,
                    'mensaje' : error};
            }
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.darbajaempleado = async (campos) => {    
    if(('cod_empleado' in campos) && ('cod_estado' in campos) && ('cod_usuario' in campos)){
        var get_emp = await azureSqlClient("EMPLEADO")
                    .where('EMPLEADO_ID', '=',`${campos.cod_empleado}`)
                    .where('EMPLEADO_DPI','=', `${campos.dpi_emp}`)                    
                    .first();
        if(get_emp){
                var det_emp = await azureSqlClient('EMPLEADO')
                .where({
                    EMPLEADO_ID : campos.cod_empleado,                                   
                })             
                .update({
                    ESTADO_ID           : campos.cod_estado,
                    EMPLEADO_FECHA_BAJA : await cropa_fecha_hora_actual()
                })
                .then(async () => {
                    //Deshabilitar usuario
                    let resupdate = await azureSqlClient("USUARIO")
                        .where('USUARIO_ID', `${campos.cod_usuario}`)
                        .update({                            
                            USUARIO_TOKEN        : null,
                            ESTADO_ID            : campos.cod_estado,                            
                        }).then(async () => {
                            console_log('Usuario inactivo ID:' , campos.cod_usuario.toString());
                            return {'success' : true, 
                                    "cod_mensaje" : 1031,
                                    'mensaje' : 'Usuario inactivo',
                                    'cod_usuario' : campos.cod_usuario.toString()};   
                        }).catch((e) => {
                            console_log(e.toString());                    
                            return {"success" : false, "cod_mensaje" : 1032, "error" : e.toString()};
                        }
                    );
                    return {'success' : true, "cod_mensaje" : 1031, 'mensaje' :'Empleado inactivo'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "error" : e.toString()};
                }
                );
                return det_emp;
        }else{
            return {'success': false, "cod_mensaje" : 1034, 'mensaje' : 'Empleado no fue localizado'};
        }    
            
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'Debe de enviar los parametros requeridos'};
        
    }
}

