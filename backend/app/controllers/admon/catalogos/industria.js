const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatosindustria = async (campos) => {
    const estructuraConsulta =  azureSqlClient({I:"INDUSTRIA"});
    if(('cod_industria' in campos)){
        estructuraConsulta.where('I.INDUSTRIA_ID',`${campos.cod_industria}`)
    }
    if(('tipo_entidad' in campos)){
        estructuraConsulta.where('I.INDUSTRIA_ENTIDAD',`${campos.tipo_entidad}`)
    }
    const data = await estructuraConsulta.select(
        "I.INDUSTRIA_ID AS COD_INDUSTRIA",
        "I.INDUSTRIA_DESCRIPCION_ES AS NOM_INDUSTRIA_ES",
        "I.INDUSTRIA_DESCRIPCION_EN AS NOM_INDUSTRIA_EN",
        "I.INDUSTRIA_ENTIDAD AS TIPO_ENTIDAD"
    );
    return data;
}

module.exports.insertindustria = async (campos) => {
    if(('nom_industria_es' in campos) && ('nom_industria_en' in campos)){
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'INDUSTRIA'});
        if(idnuevo>0){
            try {

                let resinsert = await azureSqlClient("INDUSTRIA")
                .insert({
                    INDUSTRIA_ID                : idnuevo,
                    INDUSTRIA_DESCRIPCION_ES    : campos.nom_industria_es,
                    INDUSTRIA_DESCRIPCION_EN    : campos.nom_industria_en,
                    INDUSTRIA_ENTIDAD           : campos.tipo_entidad || 'C'
                }).then(async () => {
                    console.log('Nueva industria creada ID:' , idnuevo);
                    return {'success' : true,
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Industria creada correctamente' ,
                            'cod_industria' : idnuevo.toString()};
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

module.exports.actualizaindustria = async (campos) => {
    if(('nom_industria_es' in campos) && ('nom_industria_en' in campos) && ('cod_industria' in campos)){
            try {
                let dataActualiza = await azureSqlClient("INDUSTRIA")
                .where('INDUSTRIA_ID', `${campos.cod_industria}`)
                .update({
                    INDUSTRIA_DESCRIPCION_ES    : campos.nom_industria_es,
                    INDUSTRIA_DESCRIPCION_EN    : campos.nom_industria_en,
                    INDUSTRIA_ENTIDAD           : campos.tipo_entidad || 'C'
                }).then(() => {
                    console.log('Industria actualizada', campos.cod_industria);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Industria actualizada correctamente',
                        'cod_industria' : campos.cod_industria};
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

module.exports.eliminarindustria = async (campos) => {
    if(('cod_industria' in campos)){
        try {
            var getimp = await azureSqlClient({I:"INDUSTRIA"})
                    .where("I.INDUSTRIA_ID", `${campos.cod_industria}`)
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('INDUSTRIA')
                .where('INDUSTRIA_ID', `${campos.cod_industria}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Industria no fue localizada'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}