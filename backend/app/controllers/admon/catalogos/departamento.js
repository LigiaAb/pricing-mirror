const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatos_depto = async (campos) => {
    const estructuraConsulta =  azureSqlClient({D:"DEPARTAMENTO"})
                                .leftJoin({ ES: "ESTADO" }, function () {
                                    this.on( 'ES.ESTADO_ID', '=', 'D.ESTADO_ID');
                                })
                                .leftJoin({ P: "PAIS" }, function () {
                                    this.on( 'P.PAIS_ID', '=', 'D.PAIS_ID');
                                });

    if(('cod_depto' in campos)){
        estructuraConsulta.where('D.DEPARTAMENTO_ID',`${campos.cod_depto}`)
    }
    if(('cod_pais' in campos)){
        estructuraConsulta.where('D.PAIS_ID',`${campos.cod_pais}`)
    }
    
    const data = await estructuraConsulta.select(
        "D.DEPARTAMENTO_ID AS COD_DEPTO",
        "D.PAIS_ID AS COD_PAIS",
        "P.PAIS_NOMBRE AS NOMBRE_PAIS",
        "D.DEPARTAMENTO_NOMBRE AS NOMBRE_DEPTO",
        "D.DEPARTAMENTO_CODIGO AS NUM_DEPTO", 
        "ES.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC");
    return data;
}

module.exports.inserta_depto = async (campos) => {
    if(('cod_pais' in campos) && ('nombre_depto' in campos) && ('num_depto' in campos)
        && ('cod_estado' in campos)){

            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'DEPARTAMENTO'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("DEPARTAMENTO")
                     .insert({
                         DEPARTAMENTO_ID         : idnuevo,
                         PAIS_ID                 : campos.cod_pais,
                         DEPARTAMENTO_NOMBRE     : campos.nombre_depto,
                         DEPARTAMENTO_CODIGO     : campos.num_depto,
                         ESTADO_ID               : campos.cod_estado
                     }).then(async () => {
                         console.log('Nuevo departamento creada ID:' , idnuevo);
                         return {'success' : true,
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'Nuevo departamento creado correctamente' ,
                                 'cod_depto' : idnuevo.toString()};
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

module.exports.actualiza_depto = async (campos) => {
    if(('cod_depto' in campos) && ('cod_pais' in campos) && ('nombre_depto' in campos)
         && ('num_depto' in campos) && ('cod_estado' in campos)){
            var getimp = await azureSqlClient({D:"DEPARTAMENTO"})
            .where("D.DEPARTAMENTO_ID", `${campos.cod_depto}`)
            .first();
    if(getimp){
        try {
            let dataActualiza = await azureSqlClient("DEPARTAMENTO")
            .where('DEPARTAMENTO_ID', `${campos.cod_depto}`)
            .update({                                        
                PAIS_ID                 : campos.cod_pais,
                DEPARTAMENTO_NOMBRE     : campos.nombre_depto,
                DEPARTAMENTO_CODIGO     : campos.num_depto,
                ESTADO_ID               : campos.cod_estado
            }).then(() => {
                console.log('Departamento actualizado', campos.cod_depto);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'Departamento actualizado correctamente',
                    'cod_depto' : campos.cod_depto};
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
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'Departamento no fue localizado'};
    }

    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_depto = async (campos) => {
    if(('cod_depto' in campos)){
        try {
            var getimp = await azureSqlClient({D:"DEPARTAMENTO"})
                    .where("D.DEPARTAMENTO_ID", `${campos.cod_depto}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('DEPARTAMENTO')
                .where('DEPARTAMENTO_ID', `${campos.cod_depto}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Departamento no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}