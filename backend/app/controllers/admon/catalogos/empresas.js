const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatosempresa = async (campos) => {
    
    const estructuraConsulta =azureSqlClient({E:"EMPRESA"});

    if(('cod_empresa' in campos)){        
        estructuraConsulta.where('E.EMPRESA_ID',`${campos.cod_empresa}`);
    }
    
    const consulta = await estructuraConsulta.select(
        "E.EMPRESA_ID AS COD_EMPRESA",
        "E.EMPRESA_NOMBRE AS NOMBRE_EMP",
        "E.PAIS_ID AS PAIS_EMP",
        "E.EMPRESA_NIT AS NIT_EMP",
        "E.EMPRESA_DIRECCION AS DIRECCION_EMP",
        "E.EMPRESA_LOGO AS LOGO_EMP",
        "E.EMPRESA_FECHA_INGRESO AS FECHA_INGRESO",
        "E.COD_CROPA AS COD_CROPA");

    return consulta;
}

module.exports.insertempresa = async (campos) => {
    if(('nombre_emp' in campos) && ('cod_pais' in campos) && ('nit_emp' in campos)
        && ('direccion_emp' in campos) && ('logo_emp' in campos)){     

            let buss_emp = await azureSqlClient("EMPRESA")
                            .where("EMPRESA_NOMBRE",campos.nombre_emp)
                            .where("EMPRESA_NIT",campos.nit_emp)
                            .where("PAIS_ID",campos.cod_pais)
                            .first();
            if(!buss_emp){
                let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'EMPRESA'});
                if(idnuevo>0){
                    try {
                        let resinsert = await azureSqlClient("EMPRESA")
                         .insert({
                             EMPRESA_ID              : idnuevo,
                             EMPRESA_NOMBRE          : campos.nombre_emp,
                             PAIS_ID                 : campos.cod_pais,
                             EMPRESA_NIT             : campos.nit_emp.trim(),
                             EMPRESA_DIRECCION       : campos.direccion_emp,
                             EMPRESA_LOGO            : campos.logo_emp,
                             EMPRESA_FECHA_INGRESO   : await cropa_fecha_hora_actual(),
                         }).then(async () => {
                             console.log('Nueva empresa creada ID:' , idnuevo);
                             return {'success' : true,
                                     "cod_mensaje" : 1041,
                                     'mensaje' : 'empresa creada correctamente' ,
                                     'CODEMPRESA' : idnuevo.toString()};   
                         });
     
                         return resinsert;
                         
                     } catch (error) {
                         return {'success' : false, 
                             "cod_mensaje" : 1042,
                             'mensaje' : error};                        
                     } 
                }else{
                    return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
                } 
            }else{
                return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'Ya existe una empresa con esos datos'};                
            }
    }else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.actualizaempresa = async (campos) => {
    if(('nombre_emp' in campos) && ('cod_pais' in campos) && ('nit_emp' in campos)
        && ('direccion_emp' in campos) && ('logo_emp' in campos) && ('cod_empresa' in campos)){
            try {
                let dataActualiza = await azureSqlClient("EMPRESA")
                .where('EMPRESA_ID', `${campos.cod_empresa}`)
                .update({                            
                    EMPRESA_NOMBRE          : campos.nombre_emp,
                    PAIS_ID                 : campos.cod_pais,
                    EMPRESA_NIT             : campos.nit_emp.trim(),
                    EMPRESA_DIRECCION       : campos.direccion_emp,
                    EMPRESA_LOGO            : campos.logo_emp,                            
                }).then(() => {
                    console.log('Empresa actualizada', campos.nombre_emp);
                    return {'success' : true,"cod_mensaje" : 1031, 'mensaje' : 'empresa Actualiza correctamente' ,'cod_empresa' : campos.cod_empresa};   
                }).catch((e) => {
                    console_log(e);                    
                    return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                }
                );
                return dataActualiza;
                
            } catch (error) {
                return error;
            }                
            

    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verique'};
        
    }
}

module.exports.eliminarempresa = async (campos) => {
    if(('cod_empresa' in campos)){
            var getempresa = await azureSqlClient({REFD:"EMPRESA"})
                    .where("REFD.EMPRESA_ID", `${campos.cod_empresa}`)
                    .first();

            if(getempresa){
                let dempep =  await azureSqlClient('EMPRESA')
                .where('EMPRESA_ID', `${campos.cod_empresa}`)                
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052,"error" : e.toString()};
                }
                );
                return dempep;

            }else{
                return {'success': false,"cod_mensaje" : 1054, 'mensaje' : 'Empresa no fue localizado'};
            }                   
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}

