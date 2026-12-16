const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");

module.exports.getdatos_entidad_paises = async (campos) => {
     //Parametros para paginar datos
     const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
     const datosxpagina = 2000;
      
    try {
        const estructuraConsulta = azureSqlClient({EP:"ENTIDAD_PAIS"})
        .leftJoin({ EN: "ENTIDAD" }, function () {
            this.on( 'EN.ENTIDAD_ID', '=', 'EP.ENTIDAD_ID');
        })
        .leftJoin({ PA: "PAIS" }, function () {
            this.on( 'PA.PAIS_ID', '=', 'EP.PAIS_ID');
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'EP.ESTADO_ID');
        });
        //Filtros opcionales
        if(('entidadpais_id' in campos)){
           estructuraConsulta.where("EP.ENTIDADPAIS_ID", `${campos.entidadpais_id}`)
        }
        if(('entidad_id' in campos)){
            estructuraConsulta.where('EP.ENTIDAD_ID',`${campos.entidad_id}`)
        }
        if(('cod_pais' in campos)){
            estructuraConsulta.where('EP.PAIS_ID',`${campos.cod_pais}`)
        }
        if(('cod_estado' in campos)){
            estructuraConsulta.where('EP.ESTADO_ID',`${campos.cod_estado}`)
        }

        const total = await estructuraConsulta.clone()
        .count('EP.ENTIDADPAIS_ID as total')

        const data = await estructuraConsulta.select(
            "EP.ENTIDADPAIS_ID",
            "EP.PAIS_ID AS COD_PAIS",
            "PA.PAIS_NOMBRE AS NOMBRE_PAIS",
            "EP.ENTIDAD_ID",
            "EN.ENTIDAD_NOMBRE",
            "EN.ENTIDAD_CLASIFICACION",
            "ES.ESTADO_ID AS COD_ESTADO", "ES.ESTADO_DESCRIPCION AS ESTADO_DESC"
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

module.exports.inserta_entidad_paises = async (campos) =>{
    if(('entidad_id' in campos) && ('cod_pais' in campos)){
        //Valida que la entidad exista
        const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                .where("ENTIDAD_ID", campos.entidad_id)
                                .first();
        if(buscqueda_entidad){
             //Valida si ya existe un registro con los mismos parametros
             const buscqueda_entidad_pais = await azureSqlClient("ENTIDAD_PAIS")
             .where("ENTIDAD_ID", campos.entidad_id)
             .where("PAIS_ID", campos.cod_pais)
             .first();
             if(!buscqueda_entidad_pais){
                // Recupera el correlativo de la tabla entidad contacto.
                 const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_PAIS'});
                 if(idnuevo>0){
                     try {
                                 let resinsert = await azureSqlClient("ENTIDAD_PAIS")
                                  .insert({
                                     ENTIDADPAIS_ID  : idnuevo,
                                     ENTIDAD_ID      : campos.entidad_id,
                                     PAIS_ID         : campos.cod_pais,
                                     ESTADO_ID       : 11
                                  }).then(async () => {
                                     await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,11,'C', campos,'ENTIDAD_PAIS');
                                     console_log("Entidad Pais creado correctamente: ", idnuevo.toString());
                                              return {'success' : true,
                                                      "cod_mensaje" : 1041,
                                                      'mensaje' : `Entidad Pais creado correctamente` ,
                                                      'entidadpais_id' : idnuevo.toString()};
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
                return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'Ya existe un registro en Entidad Pais, con los parametros enviados, verifique'};
             }
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Entidad no fue localizada para asociar el pais, verifique'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

//Se construye proceso para actualizar cuando el estado es unicamente (11) INGRESADO
module.exports.actualiza_entidad_paises = async (campos) => {
    if(('entidadpais_id' in campos) && ('entidad_id' in campos) && ('cod_pais' in campos)){
        const buscqueda_entidad_pais = await azureSqlClient("ENTIDAD_PAIS")
        .where("ENTIDADPAIS_ID", campos.entidadpais_id)
        .where("ENTIDAD_ID", campos.entidad_id)        
        .where("ESTADO_ID",11)
        .first();
        if(buscqueda_entidad_pais){
            const buscqueda_entidad_pais_dupli = await azureSqlClient("ENTIDAD_PAIS")        
                            .where("ENTIDAD_ID", campos.entidad_id)
                            .where("PAIS_ID", campos.cod_pais)        
                            .first();
        if(!buscqueda_entidad_pais_dupli){
            try {
                let resinsert = await azureSqlClient("ENTIDAD_PAIS")
                .where("ENTIDADPAIS_ID", campos.entidadpais_id)
                .where("ENTIDAD_ID", campos.entidad_id)
                .where("ESTADO_ID",11)
                .update({
                    PAIS_ID         : campos.cod_pais,
                }).then(async () => {
                    await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,11,'U', buscqueda_entidad_pais,'ENTIDAD_PAIS');
                    console_log(`Pais Entidad actualizado  ID:` , campos.entidadpais_id);
                 return {'success' : true,
                        "cod_mensaje" : 1031,
                         'mensaje' : `Pais Entidad actualizado correctamente`,
                         'entidadpais_id' : campos.entidadpais_id.toString()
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
            return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'No puede actualizar con la entidad y pais, verifique el registro ya existente'};
        }
        }else{
            return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'Entidad Pais no localizada y/o no se encuentra en un estado valido para modificar, verifique'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

// el proceso de eliminar procede si el estado es unicamente INGRESADO (11) -
// Buscando proteger los documentos asociados a la entidad y pais
module.exports.eliminar_entidad_paises = async (campos) => {
    if(('entidadpais_id' in campos) && ('entidad_id' in campos) && ('cod_pais' in campos)){
        const buscqueda_entidad_pais = await azureSqlClient("ENTIDAD_PAIS")
        .where("ENTIDADPAIS_ID", campos.entidadpais_id)
        .where("ENTIDAD_ID", campos.entidad_id)
        .where("PAIS_ID", campos.cod_pais)
        .where("ESTADO_ID",11)
        .first();
        if(buscqueda_entidad_pais){
            const delregistro = await azureSqlClient("ENTIDAD_PAIS")            
            .where("ENTIDADPAIS_ID", campos.entidadpais_id)
            .where("ENTIDAD_ID", campos.entidad_id)
            .where("PAIS_ID", campos.cod_pais)
            .where("ESTADO_ID",11)
            .del()
            .then(async result => {
                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,11,'D', buscqueda_entidad_pais,'ENTIDAD_PAIS');
                console_log(result);
                return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
            }).catch((e) => {
                console_log(e.toString());                    
                return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
            });
            return delregistro;

        }else{
            return {'success' : false, "cod_mensaje" : 1052,'mensaje' : 'No fue localizado, o el estado actual no permite eliminar'};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
    }
}
