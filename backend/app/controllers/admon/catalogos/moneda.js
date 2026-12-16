const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatosmoneda = async (campos) => {
    const estructuraConsulta =  azureSqlClient({M:"MONEDA"});
    if(('cod_moneda' in campos)){
        estructuraConsulta.where('M.MONEDA_ID',`${campos.cod_moneda}`)
    }
    if(('es_operativa' in campos)){
        estructuraConsulta.where('M.MONEDA_OPERATIVA',`${campos.es_operativa}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('M.ESTADO_ID',`${campos.cod_estado}`)
    }
    const data = await estructuraConsulta.select(
        "M.MONEDA_ID AS COD_MONEDA",
        "M.MONEDA_DESCRIPCION AS NOM_MONEDA",
        "M.PAIS_ID AS COD_PAIS",
        "M.MONEDA_SIMBOLO AS SIMBOLO_MONEDA",
        "M.MONEDA_TIPOCAMBIO AS COD_SERV_BANCO",
        "M.MONEDA_OPERATIVA AS ES_OPERATIVA",
        "M.MONEDA_ABREVIATURA",
        "M.ESTADO_ID AS COD_ESTADO"
    );
    return data;
}

module.exports.insertmoneda = async (campos) => {
    if(('nom_moneda' in campos) && ('cod_pais' in campos) && ('simbolo_moneda' in campos) && ('cod_serv_banco' in campos)){
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'MONEDA'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("MONEDA")
                 .insert({
                     MONEDA_ID             : idnuevo,
                     MONEDA_DESCRIPCION    : campos.nom_moneda,
                     PAIS_ID               : campos.cod_pais,
                     MONEDA_SIMBOLO        : campos.simbolo_moneda,
                     MONEDA_TIPOCAMBIO     : campos.cod_serv_banco,
                     MONEDA_OPERATIVA      : campos.es_operativa,
                     ESTADO_ID             : campos.cod_estado || 1
                 }).then(async () => {
                     console.log('Nueva moneda creada ID:' , idnuevo);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Moneda creada correctamente' ,
                             'cod_moneda' : idnuevo.toString()};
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

module.exports.actualizamoneda = async (campos) => {
    if(('cod_moneda' in campos) && ('nom_moneda' in campos) && ('cod_pais' in campos) && ('simbolo_moneda' in campos) && ('cod_serv_banco' in campos)){
            try {
                let dataActualiza = await azureSqlClient("MONEDA")
                .where('MONEDA_ID', `${campos.cod_moneda}`)
                .update({
                    MONEDA_DESCRIPCION    : campos.nom_moneda,
                    PAIS_ID               : campos.cod_pais,
                    MONEDA_SIMBOLO        : campos.simbolo_moneda,
                    MONEDA_TIPOCAMBIO     : campos.cod_serv_banco,
                    MONEDA_OPERATIVA      : campos.es_operativa,
                    ESTADO_ID             : campos.cod_estado || 1
                }).then(() => {
                    console.log('Moneda actualizado', campos.cod_moneda);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Moneda actualizada correctamente',
                        'cod_moneda' : campos.cod_moneda};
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

module.exports.eliminarmoneda = async (campos) => {
    if(('cod_moneda' in campos)){
        try {
            var getimp = await azureSqlClient({M:"MONEDA"})
                    .where("M.MONEDA_ID", `${campos.cod_moneda}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('MONEDA')
                .where('MONEDA_ID', `${campos.cod_moneda}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Moneda no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}