const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");

module.exports.getdatos_entidad_impuesto = async (campos) => {
     //Parametros para paginar datos
     const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
     const datosxpagina = 2000;
      
    try {
        const estructuraConsulta = azureSqlClient({EI:"ENTIDAD_IMPUESTO"})
        .leftJoin({ EN: "ENTIDAD" }, function () {
            this.on( 'EN.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'EI.ESTADO_ID');
        });
        //Filtros opcionales
        if(('entidad_impuesto_id' in campos)){
           estructuraConsulta.where("EI.ENTIDAD_IMPUESTO_ID", `${campos.entidad_impuesto_id}`)
        }
        if(('entidad_id' in campos)){
            estructuraConsulta.where('EI.ENTIDAD_ID',`${campos.entidad_id}`)
        }
        if(('impuestopais_id' in campos)){
            estructuraconsulta.where('EI.impuestopais_id',`${campos.impuestopais_id}`)
        }
        if(('aplica' in campos)){
            estructuraconsulta.where('EI.aplica',`${campos.aplica}`)
        }
        if(('cod_estado' in campos)){
            estructuraConsulta.where('EI.ESTADO_ID',`${campos.cod_estado}`)
        }

        const total = await estructuraConsulta.clone()
        .count('EI.ENTIDAD_IMPUESTO_ID as total')

        const data = await estructuraConsulta.select(
            "EI.ENTIDAD_IMPUESTO_ID",
            "EI.ENTIDAD_ID",
            "EN.ENTIDAD_NOMBRE",
            "EI.IMPUESTOPAIS_ID",
            "EI.APLICA",
            "EI.ESTADO_ID AS COD_ESTADO",
            "ES.ESTADO_DESCRIPCION AS ESTADO_DESC"
            )
            .offset((pagina - 1) * datosxpagina)
            .limit(datosxpagina);
            
         // Calcula el total de páginas
        const totalPages = Math.ceil(total[0].total / datosxpagina);
        return {"total_paginas" : totalPages, 'total_registros' : total[0].total  ,"data" : data };
    } catch (error) {
        return {"success" : false, "error" : error.toString()};
    }
}

module.exports.inserta_entidad_impuesto = async (campos) =>{
    if(('impuestopais_id' in campos) && ('entidad_id' in campos) && ('aplica' in campos)){
        //Valida que la entidad exista
        const busqueda_entidad = await azureSqlClient("ENTIDAD")
                                .where("ENTIDAD_ID", campos.entidad_id)
                                .first();
        if(busqueda_entidad){
             //Valida si ya existe un registro con los mismos parametros
             const busqueda_entidad_confg = await azureSqlClient("ENTIDAD_IMPUESTO")
             .where("ENTIDAD_ID", campos.entidad_id)
             .where("IMPUESTOPAIS_ID", campos.impuestopais_id)
             .where("APLICA", campos.aplica)
             .first();
             if(!busqueda_entidad_confg){                 
                
                // Recupera el correlativo de la tabla entidad impuesto.
                 const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_IMPUESTO'});
                 if(idnuevo>0){
                     try {
                        let resinsert = await azureSqlClient("ENTIDAD_IMPUESTO")
                         .insert({
                            ENTIDAD_IMPUESTO_ID             : idnuevo,
                            IMPUESTOPAIS_ID                 : campos.impuestopais_id,
                            ENTIDAD_ID                      : campos.entidad_id,
                            APLICA                          : campos.aplica,
                            ESTADO_ID                       : campos.cod_estado || 1
                         }).then(async () => {
                                await insertar_entidad_bitacora(campos.entidad_id, global.usuario.USUARIO_ID, campos.cod_estado || 1,'C', {campos,fecha: await cropa_fecha_hora_actual()},'ENTIDAD_IMPUESTO');
                                console_log("Entidad impuesto creado correctamente: ", idnuevo.toString());
                                return {'success' : true,
                                        "cod_mensaje" : 1041,
                                        'mensaje' : `Entidad impuesto creado correctamente` ,
                                        'entidad_impuesto_id' : idnuevo.toString()};
                         }).catch((e) => {
                            console_log(e.toString());
                            return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                         });
            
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
                return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'Ya existe un registro en Entidad Configuracion, con los parametros enviados, verifique'};
             }
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Entidad no fue localizada para asociar el pais, verifique'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualiza_entidad_impuesto = async (campos) => {
    if(('entidad_impuesto_id' in campos) && ('impuestopais_id' in campos) && ('entidad_id' in campos) && ('aplica' in campos)){

        const busqueda_entidad_config = await azureSqlClient("ENTIDAD_IMPUESTO")
        .where("ENTIDAD_IMPUESTO_ID", campos.entidad_impuesto_id)              
        .first();
        if(busqueda_entidad_config){
            try {

                let resinsert = await azureSqlClient("ENTIDAD_IMPUESTO")
                .where("ENTIDAD_IMPUESTO_ID", campos.entidad_impuesto_id)             
                .update({
                    ENTIDAD_IMPUESTO_ID             : campos.entidad_impuesto_id,
                    IMPUESTOPAIS_ID                 : campos.impuestopais_id,
                    ENTIDAD_ID                      : campos.entidad_id,
                    APLICA                          : campos.aplica,
                    ESTADO_ID                       : campos.cod_estado   
                }).then(async () => {
                    await insertar_entidad_bitacora(campos.entidad_id, global.usuario.USUARIO_ID, campos.cod_estado,'U', busqueda_entidad_config,'ENTIDAD_IMPUESTO');
                    console_log(`Entidad impuesto actualizado  ID:` , campos.entidad_impuesto_id);
                 return {'success' : true,
                        "cod_mensaje" : 1031,
                         'mensaje' : `Entidad impuesto actualizado correctamente`,
                         'entidad_impuesto_id' : campos.entidad_impuesto_id.toString()
                        };                        
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                });
    
                return resinsert;
                        
            } catch (error) {
                return {'success' : false,
                        "cod_mensaje" : 1034,
                        'error' : error.toString()};
            }
        }else{
            return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'Entidad impuesto no localizada y/o no se encuentra en un estado valido para modificar, verifique'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.eliminar_entidad_impuesto = async (campos) => {
    if(('entidad_impuesto_id' in campos)){
        const busqueda_entidad_config = await azureSqlClient("ENTIDAD_IMPUESTO")
        .where("ENTIDAD_IMPUESTO_ID", campos.entidad_impuesto_id)        
        .first();
        if(busqueda_entidad_config){
            const delregistro = await azureSqlClient("ENTIDAD_IMPUESTO")            
            .where("ENTIDAD_IMPUESTO_ID", campos.entidad_impuesto_id)          
            .del()
            .then(async result => {
                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,busqueda_entidad_config.ESTADO_ID,'D', busqueda_entidad_config,'ENTIDAD_IMPUESTO');
                console_log(result);
                return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
            }).catch((e) => {
                console_log(e.toString());                    
                return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
            });
            return delregistro;

        }else{
            return {'success' : false, "cod_mensaje" : 1052,'mensaje' : 'No fue localizado,o no permite eliminar'};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
    }
}
