const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");
const { replicar_monedafel_oracle, eliminar_monedafel_oracle } = require("./entidad_externas");

module.exports.getdatos_entidad_confg = async (campos) => {
     //Parametros para paginar datos
     const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
     const datosxpagina = 2000;
      
    try {
        const estructuraConsulta = azureSqlClient({EC:"ENTIDAD_CONFIGURACION"})
        .leftJoin({ CONF: "CONFIGURACION" }, function () {
            this.on( 'CONF.CONFIGURACION_ID', '=', 'EC.CONFIGURACION_ID');
        })
        .leftJoin({ EN: "ENTIDAD" }, function () {
            this.on( 'EN.ENTIDAD_ID', '=', 'EC.ENTIDAD_ID');
        })
        .leftJoin({ PA: "PAIS" }, function () {
            this.on( 'PA.PAIS_ID', '=', 'EC.PAIS_ID');
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'EC.ESTADO_ID');
        })
        .leftJoin({ MO: "MONEDA"} , function () {
            this.on( 'MO.MONEDA_ID', '=', 'EC.MONEDA_ID');
        })
        .leftJoin({ CC: "CENTRO_COSTO"}, function() {
            this.on( 'CC.EMPRESA_ID','=','EC.EMPRESA_ID')
                .andOn( 'CC.CENCOS_ID','=','EC.CENCOS_ID');
        })
        //Filtros opcionales
        if(('entidadconfiguracion_id' in campos)){
           estructuraConsulta.where("EC.ENTIDADCONFIGURACION_ID", `${campos.entidadconfiguracion_id}`)
        }
        if(('entidad_id' in campos)){
            estructuraConsulta.where('EC.ENTIDAD_ID',`${campos.entidad_id}`)
        }
        if(('cod_pais' in campos)){
            estructuraConsulta.where('EC.PAIS_ID',`${campos.cod_pais}`)
        }
        if(('configuracion_id' in campos)){
            estructuraConsulta.where('EC.CONFIGURACION_ID',`${campos.configuracion_id}`)
        }
        if(('cod_estado' in campos)){
            estructuraConsulta.where('EC.ESTADO_ID',`${campos.cod_estado}`)
        }

        const total = await estructuraConsulta.clone()
        .count('EC.ENTIDADCONFIGURACION_ID as total')

        const data = await estructuraConsulta.select(
            "EC.ENTIDADCONFIGURACION_ID",            
            "EC.ENTIDAD_ID",
            "EN.ENTIDAD_NOMBRE",
            "EC.CONFIGURACION_ID",
            "CONF.CONFIGURACION_DESCRIPCION",
            "EC.ENTIDADCONFIGURACION_FECHA_INICIAL",
            "EC.ENTIDADCONFIGURACION_VALOR",
            "EC.ESTADO_ID AS COD_ESTADO", "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
            "EC.PAIS_ID AS COD_PAIS",
            // "EC.PORCENTAJE_EXENCION",
            "EC.MONEDA_ID",
            "EC.CENCOS_ID",
            "EC.PORCENTAJE_RETENCION",
            "PA.PAIS_NOMBRE AS NOMBRE_PAIS",
            "MO.MONEDA_DESCRIPCION",
            "CC.CENCOD_NOMBRE"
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

module.exports.inserta_entidad_confg = async (campos) =>{
    if(('entidad_id' in campos) && ('cod_pais' in campos) && ('cod_estado' in campos)
        && ('entidadconfiguracion_valor' in campos) && ('configuracion_id' in campos)){
        //Valida que la entidad exista
        const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                .where("ENTIDAD_ID", campos.entidad_id)
                                .first();
        if(buscqueda_entidad){
             //Valida si ya existe un registro con los mismos parametros
             const buscqueda_entidad_confg = await azureSqlClient("ENTIDAD_CONFIGURACION")
             .where("ENTIDAD_ID", campos.entidad_id)
             .where("CONFIGURACION_ID", campos.configuracion_id)
             .where("PAIS_ID", campos.cod_pais)
            //  .where("CENCOS_ID", campos.cod_cc)
            //  .where("MONEDA_ID", campos.cod_moneda)
             .first();
             if(!buscqueda_entidad_confg){
                // Recupera el correlativo de la tabla entidad configuracion.
                 const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_CONFIGURACION'});                 
                 if(idnuevo>0){
                     try {
                                 let resinsert = await azureSqlClient("ENTIDAD_CONFIGURACION")
                                  .insert({
                                    ENTIDADCONFIGURACION_ID             : idnuevo,
                                    ENTIDAD_ID                          : campos.entidad_id,
                                    CONFIGURACION_ID                    : campos.configuracion_id,
                                    ENTIDADCONFIGURACION_VALOR          : campos.entidadconfiguracion_valor,
                                    PAIS_ID                             : campos.cod_pais,
                                    ESTADO_ID                           : campos.cod_estado,
                                    ENTIDADCONFIGURACION_FECHA_INICIAL  : await cropa_fecha_hora_actual(),
                                    PORCENTAJE_RETENCION                : campos.porcentaje_retencion,
                                    MONEDA_ID                           : campos.moneda_id,
                                    CENCOS_ID                           : campos.cencos_id,
                                    EMPRESA_ID                          : campos.empresa_id,
                                    // PORCENTAJE_EXENCION                 : campos.porcentaje_exencion,
                                  }).then(async () => {
                                     await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'C', campos,'ENTIDAD_CONFIGURACION');
                                     console_log("Entidad Configuracion creado correctamente: ", idnuevo.toString());
                                              return {'success' : true,
                                                      "cod_mensaje" : 1041,
                                                      'mensaje' : `Entidad Configuracion creado correctamente` ,
                                                      'entidadconfiguracion_id' : idnuevo.toString()};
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

module.exports.actualiza_entidad_confg = async (campos) => {
    if(('entidadconfiguracion_id' in campos) && ('entidad_id' in campos) && ('cod_pais' in campos) && ('cod_estado' in campos)
        && ('entidadconfiguracion_valor' in campos) && ('configuracion_id' in campos)){
        const buscqueda_entidad_config = await azureSqlClient("ENTIDAD_CONFIGURACION")
        .where("ENTIDADCONFIGURACION_ID", campos.entidadconfiguracion_id)
        .where("ENTIDAD_ID", campos.entidad_id)                
        .first();
        if(buscqueda_entidad_config){
            try {
                let resinsert = await azureSqlClient("ENTIDAD_CONFIGURACION")
                .where("ENTIDADCONFIGURACION_ID", campos.entidadconfiguracion_id)
                .where("ENTIDAD_ID", campos.entidad_id)                
                .update({                    
                    ENTIDAD_ID                          : campos.entidad_id,
                    CONFIGURACION_ID                    : campos.configuracion_id,
                    ENTIDADCONFIGURACION_VALOR          : campos.entidadconfiguracion_valor,
                    PAIS_ID                             : campos.cod_pais,
                    ESTADO_ID                           : campos.cod_estado,
                    //ENTIDADCONFIGURACION_FECHA_INICIAL  : await cropa_fecha_hora()
                    // PORCENTAJE_EXENCION                 : campos.porcentaje_exencion,
                    PORCENTAJE_RETENCION                : campos.porcentaje_retencion,
                    MONEDA_ID                           : campos.moneda_id,
                    CENCOS_ID                           : campos.cencos_id
                }).then(async () => {
                    await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'U', buscqueda_entidad_config,'ENTIDAD_CONFIGURACION');
                    console_log(`Entidad Configuracion actualizado  ID:` , campos.entidadconfiguracion_id);
                 return {'success' : true,
                        "cod_mensaje" : 1031,
                         'mensaje' : `Entidad Configuracion actualizado correctamente`,
                         'entidadconfiguracion_id' : campos.entidadconfiguracion_id.toString()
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
            return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'Entidad Configuracion no localizada y/o no se encuentra en un estado valido para modificar, verifique'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.eliminar_entidad_confg = async (campos) => {
    if(('entidadconfiguracion_id' in campos) && ('entidad_id' in campos)){
        const buscqueda_entidad_config = await azureSqlClient("ENTIDAD_CONFIGURACION")
        .where("ENTIDADCONFIGURACION_ID", campos.entidadconfiguracion_id)
        .where("ENTIDAD_ID", campos.entidad_id)     
        .first();
        if(buscqueda_entidad_config){
            const delregistro = await azureSqlClient("ENTIDAD_CONFIGURACION")            
            .where("ENTIDADCONFIGURACION_ID", campos.entidadconfiguracion_id)
            .where("ENTIDAD_ID", campos.entidad_id)     
            .del()
            .then(async result => {
                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,buscqueda_entidad_config.ESTADO_ID,'D', buscqueda_entidad_config,'ENTIDAD_CONFIGURACION');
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


module.exports.procesar_monedafel_oracle = async(campos) => {
    if(/* 'configuracion_id' in campos && 'identificacion_id' in campos */ 'entidad_id' in campos){
        
        try {

            const estructuraConsulta =  azureSqlClient({EC: "ENTIDAD_CONFIGURACION"})
            .leftJoin({CI:"ENTIDAD_IDENTIFICACION"}, function () {
                this.on('CI.ENTIDAD_ID','=','EC.ENTIDAD_ID')
            })
            .leftJoin({CC:"CENTRO_COSTO"}, function () {
                this.on( 'CC.EMPRESA_ID','=','EC.EMPRESA_ID')
                    .andOn( 'CC.CENCOS_ID','=','EC.CENCOS_ID');
            })
            .leftJoin({MO:"MONEDA"}, function () {
                this.on('MO.MONEDA_ID', '=', 'EC.MONEDA_ID')
            })
            .leftJoin({CON:"CONFIGURACION"}, function() {
                this.on("CON.CONFIGURACION_ID",'=','EC.CONFIGURACION_ID')
            })
            .leftJoin({EM:"EMPRESA"}, function () {
                this.on("EM.EMPRESA_ID",'=','CC.EMPRESA_ID')
            })

            estructuraConsulta.where("EC.ENTIDAD_ID" , campos.entidad_id)
            estructuraConsulta.where("EC.CONFIGURACION_ID", 14)
            estructuraConsulta.where("CI.IDENTIFICACION_ID", 12)
            estructuraConsulta.where("CC.CENCOS_PRINCIPAL", 1)
            
            const data = await estructuraConsulta
            .select(
                // "EC.ENTIDADCONFIGURACION_ID",
                // "CON.CONFIGURACION_DESCRIPCION",

                // "EC.CENCOS_ID",
                // "CC.CENCOD_NOMBRE",
                "CENCOS_CODCROPA AS DEPORG_CODIGO",

                // "EC.MONEDA_ID",
                // "MO.MONEDA_DESCRIPCION",
                "MO.MONEDA_ABREVIATURA AS MON_CODIGO",

                // "CI.IDENTIFICACION_ID AS CODIGO_ORACLE",
                "CI.ENTIDADIDENTIFICACIO_NUMERO AS CLI_CODIGO",

                // "CC.EMPRESA_ID",
                // "EM.EMPRESA_NOMBRE",
                "EM.COD_CROPA AS EMP_CODIGO"
            )
            .first()

            console_log("data procesar_monedafel_oracle:", JSON.stringify(data)); 

            let respuesta = {};
            if(data){
                respuesta = await replicar_monedafel_oracle(data);
            } else {
                respuesta = {
                    success: false,
                    mensaje: "No se insertó",
                    error: "Sin data"
                }
            }

            return respuesta;

        }catch(error){
            return {
                success: false,
                mensaje: "Se ha presentado un error en la consulta, valida",
                error: error.toString()
            }
        }
        
    }else{
            return {'success' : false, "cod_mensaje" : 1052,'mensaje' : 'No existe la entidad'};
    }


}

module.exports.eliminar_monedafel_oracle = async(campos) => {
    if(('entidad_id' in campos) && ('entidadconfiguracion_id' in campos) /* && ('configuracion_id' in campos) */){
        try {
            // const busqueda_monedafel = await azureSqlClient("ENTIDAD_CONFIGURACION")
            //     .where("ENTIDAD_ID" , campos.entidad_id)
            //     .where("ENTIDADCONFIGURACION_ID", campos.entidadconfiguracion_id)
            //     // .where("CONFIGURACION_ID", campos.configuracion_id)
            //     .first()

                // console_log("busqueda_monedafel:", JSON.stringify(busqueda_monedafel));
                // console_log("campos:", JSON.stringify(campos));

            // if(busqueda_monedafel){
                const busqueda_entidad = await azureSqlClient("ENTIDAD")
                    .where("ENTIDAD_ID", campos.entidad_id)
                    .first();
                if(busqueda_entidad.TIPO_ID === 3){
                    const data = await azureSqlClient({ EC: "ENTIDAD_CONFIGURACION" })
                        .leftJoin({ CI: "ENTIDAD_IDENTIFICACION" }, function () {
                            this.on('CI.ENTIDAD_ID', '=', 'EC.ENTIDAD_ID')
                        })
                        .leftJoin({ CC: "CENTRO_COSTO" }, function () {
                            this.on('EC.CENCOS_ID', '=', 'CC.CENCOS_ID')
                        })
                        .leftJoin({ MO: "MONEDA" }, function () {
                            this.on('MO.MONEDA_ID', '=', 'EC.MONEDA_ID')
                        })
                        .leftJoin({ EM: "EMPRESA" }, function () {
                            this.on("EM.EMPRESA_ID", '=', 'CC.EMPRESA_ID')
                        })
                        .where("EC.ENTIDAD_ID", campos.entidad_id)
                        .where("EC.CONFIGURACION_ID", 14)
                        .where("CI.IDENTIFICACION_ID", 12)
                        .where("CC.CENCOS_PRINCIPAL", 1)
                        .select(
                            "CENCOS_CODCROPA AS DEPORG_CODIGO",
                            "MO.MONEDA_ABREVIATURA AS MON_CODIGO",
                            "CI.ENTIDADIDENTIFICACIO_NUMERO AS CLI_CODIGO",
                            "EM.COD_CROPA AS EMP_CODIGO"
                        )
                        .first();

                         console_log("data eliminar_monedafel_oracle:", JSON.stringify(data));

                        if (data) {
                        const externo = await eliminar_monedafel_oracle(data);
                            console_log("EXTERNO moneda FEL: ", externo);
                        }
                }
                return{'success': true, "cod_mensaje": 1051, 'mensaje':"Eliminado Correctamente"}
                
            // }else{
            //     return { 'succes': false, "cod_mensaje": 1052, 'mensaje': 'No fue localizaddo el registro, verifique'}
            // }
        } catch (error) {
            console.log(error.toString());
            return { "success": false, "cod_mensaje": 1052, "error": error.toString()};
            
        }
    }else{
        return { 'success': false, "cod_mensaje": 1053, 'mensaje':'Debe enviar los parametros requeridos'}
    }
}
