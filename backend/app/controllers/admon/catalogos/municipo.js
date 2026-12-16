const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatos_muni = async (campos) => {
    const estructuraConsulta =  azureSqlClient({M:"MUNICIPIO"})
                                .leftJoin({ ES: "ESTADO" }, function () {
                                    this.on( 'ES.ESTADO_ID', '=', 'M.ESTADO_ID');
                                })
                                .leftJoin({ D: "DEPARTAMENTO" }, function () {
                                    this.on( 'D.DEPARTAMENTO_ID', '=', 'M.DEPARTAMENTO_ID');
                                });

    if(('cod_depto' in campos)){
        estructuraConsulta.where('M.DEPARTAMENTO_ID',`${campos.cod_depto}`)
    }
    if(('cod_muni' in campos)){
        estructuraConsulta.where('M.MUNICIPIO_ID',`${campos.cod_muni}`)
    }
    
    const data = await estructuraConsulta.select(
        "M.DEPARTAMENTO_ID AS COD_DEPTO",
        "M.MUNICIPIO_ID AS COD_MUNI",
        "D.DEPARTAMENTO_NOMBRE AS NOMBRE_DEPTO",
        "M.MUNICIPIO_NOMBRE AS NOMBRE_MUNI",
        "ES.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC");
    return data;
}

module.exports.inserta_muni = async (campos) => {
    if(('nombre_muni' in campos) && ('cod_depto' in campos) && ('cod_estado' in campos)){
            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'MUNICIPIO'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("MUNICIPIO")
                     .insert({
                         MUNICIPIO_ID        : idnuevo,                        
                         MUNICIPIO_NOMBRE    : campos.nombre_muni,
                         DEPARTAMENTO_ID     : campos.cod_depto,
                         ESTADO_ID           : campos.cod_estado
                     }).then(async () => {
                         console.log('Nuevo departamento creada ID:' , idnuevo);
                         return {'success' : true,
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'Nuevo departamento creado correctamente' ,
                                 'cod_muni' : idnuevo.toString()};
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

module.exports.actualiza_muni = async (campos) => {
    if(('cod_muni' in campos) && ('nombre_muni' in campos) && ('cod_depto' in campos) && ('cod_estado' in campos)){
        var getimp = await azureSqlClient({D:"MUNICIPIO"})
        .where("D.MUNICIPIO_ID", `${campos.cod_muni}`)
        .first();
        if(getimp){
            try {
                let dataActualiza = await azureSqlClient("MUNICIPIO")
                .where('MUNICIPIO_ID', `${campos.cod_muni}`)
                .update({                                                                                
                    MUNICIPIO_NOMBRE    : campos.nombre_muni,
                    DEPARTAMENTO_ID     : campos.cod_depto,
                    ESTADO_ID           : campos.cod_estado
                }).then(() => {
                    console.log('Municipio actualizado', campos.cod_muni);
                    return {'success' : true,
                            'cod_mensaje' : 1031,
                            'mensaje' : 'Municipio actualizado correctamente',
                            'cod_muni' : campos.cod_muni};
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
            return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'No fue localizado el municipio'};
        }            
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_muni = async (campos) => {
    if(('cod_muni' in campos)){
        try {
            var getimp = await azureSqlClient({D:"MUNICIPIO"})
                    .where("D.MUNICIPIO_ID", `${campos.cod_muni}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('MUNICIPIO')
                .where('MUNICIPIO_ID', `${campos.cod_muni}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Municipio no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}