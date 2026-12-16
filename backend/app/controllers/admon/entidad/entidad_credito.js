const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");
const { insert_credito_externa } = require("./entidad_externas");

module.exports.getdatos_entidad_credito = async (campos) => {
     //Parametros para paginar datos
     const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
     const datosxpagina = 2000;
      
    try {
        // CENTRO_COSTO se deduplica por empresa/centro y se cruza tambien por
        // EMPRESA_ID: CENCOS_ID por si solo no es unico entre empresas.
        const centrosCosto = azureSqlClient("CENTRO_COSTO")
            .select("EMPRESA_ID", "CENCOS_ID")
            .max("CENCOD_NOMBRE as CENCOD_NOMBRE")
            .groupBy("EMPRESA_ID", "CENCOS_ID");

        const estructuraConsulta = azureSqlClient({EC:"ENTIDAD_CREDITO"})
        .leftJoin({ E: "EMPRESA" }, function () {
            this.on( 'E.EMPRESA_ID', '=', 'EC.EMPRESA_ID');
        })
        .leftJoin(centrosCosto.as("CC"), function () {
            this.on( 'CC.EMPRESA_ID', '=', 'EC.EMPRESA_ID');
            this.on( 'CC.CENCOS_ID', '=', 'EC.CENCOS_ID');
        })
        .leftJoin({ EN: "ENTIDAD" }, function () {
            this.on( 'EN.ENTIDAD_ID', '=', 'EC.ENTIDAD_ID');
        })
        .leftJoin({ M: "MONEDA" }, function () {
            this.on( 'M.MONEDA_ID', '=', 'EC.MONEDA_ID');
        })
        .leftJoin({ TI: "TIPO" }, function () {
            this.on( 'TI.TIPO_ID', '=', 'EC.TIPO_ID');
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'EC.ESTADO_ID');
        });
        //Filtros opcionales
        if(('entidadcredito_id' in campos)){
           estructuraConsulta.where("EC.ENTIDADCREDITO_ID", `${campos.entidadcredito_id}`)
        }
        if(('entidad_id' in campos)){
            estructuraConsulta.where('EC.ENTIDAD_ID',`${campos.entidad_id}`)
        }
        if(('cod_moneda' in campos)){
            estructuraConsulta.where('EC.MONEDA_ID',`${campos.cod_moneda}`)
        }
        if(('cod_estado' in campos)){
            estructuraConsulta.where('EC.ESTADO_ID',`${campos.cod_estado}`)
        }

        const total = await estructuraConsulta.clone()
        .countDistinct('EC.ENTIDADCREDITO_ID as total')

        const data = await estructuraConsulta.select(
            "EC.ENTIDADCREDITO_ID",
            "EC.ENTIDAD_ID",
            "EN.ENTIDAD_NOMBRE",
            "EC.EMPRESA_ID AS COD_EMP",
            "EC.CENCOS_ID AS COD_CC",
            "E.EMPRESA_NOMBRE AS NOMBRE_EMP",
            "CC.CENCOD_NOMBRE AS NOMBRE_CC", 
            "EC.ENTIDADCREDITO_FECHA_INICIO",
            "EC.ENTIDADCREDITO_FECHA_FIN",
            "EC.ENTIDADCREDITO_FECHA_INGRESO",
            "EC.ENTIDADCREDITO_DIAS_CREDITO",
            "M.MONEDA_ID AS COD_MONEDA",
            "M.MONEDA_DESCRIPCION AS NOM_MONEDA",
            "EC.ESTADO_ID AS COD_ESTADO", "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
            "EC.TIPO_ID AS COD_TIPO",
            "TI.TIPO_DESCRIPCION AS TIPO_DESC",
            "EC.ENTIDADCREDITO_DIA_PAGO AS DIA_DE_PAGO",
            "EC.ENTIDADCREDITO_FECHA_CORTE AS FECHA_DE_CORTE"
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

module.exports.inserta_entidad_credito = async (campos) =>{
    if(('entidad_id' in campos) && ('cod_cc' in campos) && ('cod_estado' in campos)
        && ('cod_moneda' in campos) && ('cod_emp' in campos) 
        && ('entidadcredito_fecha_inicio' in campos) && ('entidadcredito_fecha_fin' in campos) 
        && ('entidadcredito_dias_credito' in campos)){
        //Valida que la entidad exista
        const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                .where("ENTIDAD_ID", campos.entidad_id)
                                .first();
        if(buscqueda_entidad){
             //Valida si ya existe un registro con los mismos parametros
             const buscqueda_entidad_confg = await azureSqlClient("ENTIDAD_CREDITO")
             .where("ENTIDAD_ID", campos.entidad_id)
             .where("MONEDA_ID", campos.cod_moneda)
             .where("EMPRESA_ID", campos.cod_emp)
             .where("CENCOS_ID", campos.cod_cc)
             .first();
             if(!buscqueda_entidad_confg){                 
                
                 const fecha_ini = campos.entidadcredito_fecha_inicio !='' && 
                 campos.entidadcredito_fecha_inicio !=null ? 
                 await cropa_fecha_actual(campos.entidadcredito_fecha_inicio) : 
                 null ;
                 const fecha_fin = campos.entidadcredito_fecha_fin !='' && 
                 campos.entidadcredito_fecha_fin !=null ? 
                 await cropa_fecha_actual(campos.entidadcredito_fecha_fin) : 
                 null ;

                 console_log(fecha_ini);
                 console_log(fecha_fin);
                // Recupera el correlativo de la tabla entidad credito.
                 const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_CREDITO'});
                 if(idnuevo>0){
                     try {
                        let resinsert = await azureSqlClient("ENTIDAD_CREDITO")
                         .insert({
                            ENTIDADCREDITO_ID               : idnuevo,
                            ENTIDAD_ID                      : campos.entidad_id,
                            EMPRESA_ID                      : campos.cod_emp,
                            CENCOS_ID                       : campos.cod_cc,
                            ENTIDADCREDITO_FECHA_INICIO     : fecha_ini,
                            ENTIDADCREDITO_FECHA_FIN        : fecha_fin,
                            ENTIDADCREDITO_FECHA_INGRESO    : await cropa_fecha_hora_actual(),
                            ENTIDADCREDITO_DIAS_CREDITO     : campos.entidadcredito_dias_credito,
                            ESTADO_ID                       : campos.cod_estado,
                            MONEDA_ID                       : campos.cod_moneda,
                            TIPO_ID                         : campos.cod_tipo,
                            ENTIDADCREDITO_DIA_PAGO         : campos.dia_de_pago,
                            ENTIDADCREDITO_FECHA_CORTE      : campos.fecha_de_corte,
                         }).then(async () => {
                                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'C', {campos,fecha: await cropa_fecha_hora_actual()},'ENTIDAD_CREDITO');
                                console_log("Entidad Credito creado correctamente: ", idnuevo.toString());

                                const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                    .where("ENTIDAD_ID", campos.entidad_id)
                                    .first();
                                if(buscqueda_entidad?.TIPO_ID == 3){
                                    const insert_externo = await insert_credito_externa(campos)
                                    console_log("EXTERNO:", insert_externo)
                                }

                                return {'success' : true,
                                        "cod_mensaje" : 1041,
                                        'mensaje' : `Entidad Credito creado correctamente` ,
                                        'entidadcredito_id' : idnuevo.toString()};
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
                return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'Ya existe un registro en Entidad Credito, con los parametros enviados, verifique'};
             }
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Entidad no fue localizada para asociar el pais, verifique'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualiza_entidad_credito = async (campos) => {
    if(('entidadcredito_id' in campos) && ('entidad_id' in campos) && ('cod_cc' in campos) && ('cod_estado' in campos)
        && ('cod_moneda' in campos) && ('cod_emp' in campos) 
        && ('entidadcredito_fecha_inicio' in campos) && ('entidadcredito_fecha_fin' in campos) 
        && ('entidadcredito_dias_credito' in campos)){

        const buscqueda_entidad_config = await azureSqlClient("ENTIDAD_CREDITO")
        .where("ENTIDADCREDITO_ID", campos.entidadcredito_id)
        .where("ENTIDAD_ID", campos.entidad_id)               
        .first();
        if(buscqueda_entidad_config){
            try {
                const fecha_ini = campos.entidadcredito_fecha_inicio !='' && 
                campos.entidadcredito_fecha_inicio !=null ? 
                await cropa_fecha_actual(campos.entidadcredito_fecha_inicio) : 
                null ;
                const fecha_fin = campos.entidadcredito_fecha_fin !='' && 
                campos.entidadcredito_fecha_fin !=null ? 
                await cropa_fecha_actual(campos.entidadcredito_fecha_fin) : 
                null ;


                let resinsert = await azureSqlClient("ENTIDAD_CREDITO")
                .where("ENTIDADCREDITO_ID", campos.entidadcredito_id)
                .where("ENTIDAD_ID", campos.entidad_id)                
                .update({
                    EMPRESA_ID                      : campos.cod_emp,
                    CENCOS_ID                       : campos.cod_cc,
                    ENTIDADCREDITO_FECHA_INICIO     : fecha_ini,
                    ENTIDADCREDITO_FECHA_FIN        : fecha_fin,
                    ENTIDADCREDITO_FECHA_INGRESO    : await cropa_fecha_hora_actual(),
                    ENTIDADCREDITO_DIAS_CREDITO     : campos.entidadcredito_dias_credito,
                    ESTADO_ID                       : campos.cod_estado,
                    MONEDA_ID                       : campos.cod_moneda,
                    TIPO_ID                         : campos.cod_tipo,
                    ENTIDADCREDITO_DIA_PAGO         : campos.dia_de_pago,
                    ENTIDADCREDITO_FECHA_CORTE      : campos.fecha_de_corte,
                    //ENTIDADCONFIGURACION_FECHA_INICIAL  : await cropa_fecha_hora()
                }).then(async () => {
                    await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'U', buscqueda_entidad_config,'ENTIDAD_CREDITO');
                    console_log(`Entidad Credito actualizado  ID:` , campos.entidadcredito_id);
                 return {'success' : true,
                        "cod_mensaje" : 1031,
                         'mensaje' : `Entidad Credito actualizado correctamente`,
                         'entidadcredito_id' : campos.entidadcredito_id.toString()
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
            return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'Entidad Credito no localizada y/o no se encuentra en un estado valido para modificar, verifique'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.eliminar_entidad_credito = async (campos) => {
    if(('entidadcredito_id' in campos) && ('entidad_id' in campos)){
        const buscqueda_entidad_config = await azureSqlClient("ENTIDAD_CREDITO")
        .where("ENTIDADCREDITO_ID", campos.entidadcredito_id)
        .where("ENTIDAD_ID", campos.entidad_id)           
        .first();
        if(buscqueda_entidad_config){
            const delregistro = await azureSqlClient("ENTIDAD_CREDITO")            
            .where("ENTIDADCREDITO_ID", campos.entidadcredito_id)
            .where("ENTIDAD_ID", campos.entidad_id)            
            .del()
            .then(async result => {
                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,buscqueda_entidad_config.ESTADO_ID,'D', buscqueda_entidad_config,'ENTIDAD_CREDITO');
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
