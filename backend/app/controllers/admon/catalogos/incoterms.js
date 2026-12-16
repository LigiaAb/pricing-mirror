const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdato_incoterm = async (campos) => {
    const estructuraConsulta =  azureSqlClient({IT:"INCOTERM"});
    if(('incoterm_id' in campos)){
        estructuraConsulta.where('IT.INCOTERM_ID',`${campos.incoterm_id}`)
    }
    if(('codigo' in campos)){
        estructuraConsulta.where('IT.INCOTERM_CODIGO',`${campos.codigo}`)
    }
    const data = await estructuraConsulta.select(
        "IT.INCOTERM_ID",
        "IT.INCOTERM_CODIGO AS CODIGO",
        "IT.INCOTERM_NOMBRE AS NOMBRE",
        "IT.INCOTERM_NOMBRE_ENG AS NOMBRE_ENG",
        "IT.INCOTERM_DESCRIPCION AS DESCRIPCION",
    );
    return data;
}

module.exports.insert_incoterm = async (campos) => {
    if(('codigo' in campos) && ('nombre' in campos) && ('nombre_eng' in campos) && ('descripcion' in campos)){
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'INCOTERM'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("INCOTERM")
                 .insert({
                    INCOTERM_ID             : idnuevo,
                    INCOTERM_CODIGO         : campos.codigo,
                    INCOTERM_NOMBRE         : campos.nombre,
                    INCOTERM_NOMBRE_ENG     : campos.nombre_eng,
                    INCOTERM_DESCRIPCION    : campos.descripcion,
                 }).then(async () => {
                     console.log('Nuevo Incoterm creada ID:' , idnuevo);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Incoterm creadao correctamente' ,
                             'incoterm_id' : idnuevo.toString()};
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

module.exports.actualiza_incoterm = async (campos) => {
    if(('incoterm_id' in campos) && ('codigo' in campos) && ('nombre' in campos) && ('nombre_eng' in campos) && ('descripcion' in campos)){
            try {
                let dataActualiza = await azureSqlClient("INCOTERM")
                .where('INCOTERM_ID', `${campos.incoterm_id}`)
                .update({
                    INCOTERM_ID             : campos.incoterm_id,
                    INCOTERM_CODIGO         : campos.codigo,
                    INCOTERM_NOMBRE         : campos.nombre,
                    INCOTERM_NOMBRE_ENG     : campos.nombre_eng,
                    INCOTERM_DESCRIPCION    : campos.descripcion,
                }).then(() => {
                    console.log('Incoterm actualizado', campos.incoterm_id);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Incoterm actualizado correctamente',
                        'incoterm_id' : campos.incoterm_id};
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

module.exports.eliminar_incoterm = async (campos) => {
    if(('incoterm_id' in campos)){
        try {
            var getIT = await azureSqlClient({IT:"INCOTERM"})
                    .where("IT.INCOTERM_ID", `${campos.incoterm_id}`)
                    .first();
            if(getIT){
                let incoterm = await azureSqlClient('INCOTERM')
                .where('INCOTERM_ID', `${campos.incoterm_id}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                }
                );

                return incoterm;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Incoterm  no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}