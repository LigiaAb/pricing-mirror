module.exports.listar_coordinacion_carga = async (campos) => {
        if(('embarque_id' in campos)){
        const estructuraConsulta = azureSqlClient({COC:"COORDINACION_CARGA"})
        .leftJoin({ CO: "COORDINACION" }, function () {
                this.on( 'CO.EMBARQUE_ID', '=', 'COC.EMBARQUE_ID');
        })
        .leftJoin({ COL: "COORDINACION_LEGS" }, function () {
                this.on( 'COL.EMB_LEGS_ID', '=', 'COC.EMB_LEGS_ID');
        })
        .leftJoin({ RU: "RUBRO" }, function () {
                this.on( 'RU.RUBRO_ID', '=', 'COC.RUBRO_ID');
        })
        .leftJoin({ TIPCA: "TIPO" }, function () {
                this.on( 'TIPCA.TIPO_ID', '=', 'COC.TIPO_ID_UNIDAD_MEDIDA');
        })
        .leftJoin({ TIPEMB: "TIPO" }, function () {
                this.on( 'TIPEMB.TIPO_ID', '=', 'COC.TIPO_ID_EMBALAJE');
        })
        .leftJoin({ ESTCO: "ESTADO" }, function () {
                this.on( 'ESTCO.ESTADO_ID', '=', 'COC.ESTADO_ID');
        })
        .leftJoin({ PAO: "PAIS" }, function () {
            this.on( 'PAO.PAIS_ID', '=', "COC.PAIS_ID_ORIGEN");
        })

        estructuraConsulta.where("COC.EMBARQUE_ID", campos.embarque_id)

        if('emb_legs_id' in campos){
            estructuraConsulta.where("COC.EMB_LEGS_ID", campos.emb_legs_id)
        }

        const data = await estructuraConsulta.select(
            "COC.EMB_CARGA_ID",
            "COC.EMBARQUE_ID",
            "CO.ID_FILE as COD_FILE",
            "COC.EMB_LEGS_ID",
            "COC.RUBRO_ID",
            "RU.RUBRO_NOMBRE",
            "COC.BULTOS",
            "COC.TIPO_ID_UNIDAD_MEDIDA",
            "COC.TIPO_ID_UNIDAD_PESO",
            "TIPCA.TIPO_DESCRIPCION",
            "COC.PESO",
            "COC.VOLUMEN",
            "COC.ALTO",
            "COC.ANCHO",
            "COC.LARGO",
            "COC.METROS_CUBICOS",
            "COC.CW",
            "COC.VALOR",
            "COC.ESTADO_ID",
            "ESTCO.ESTADO_DESCRIPCION",
            "COC.FECHA_REGISTRO",
            "COC.DESCRIPCION_CARGA",
            "COC.PAIS_ID_ORIGEN",
            "PAO.PAIS_NOMBRE AS PAIS_ORIGEN",
            "COC.PARTIDA_ARANCELARIA",
            "COC.REGIMEN_ADUANAL",
            "COC.DEFINITIVO_GENERAL",
            "COC.ZONA_FRANCA",
            "COC.VALOR_DECLARADO_ADUANA",
            "COC.REPESO",            
            "CO.FECHA_REPESO",
            "COC.PESO_NETO",
            "COC.TIPO_ID_EMBALAJE AS COD_TIPO_EMBALAJE",
            "TIPEMB.TIPO_DESCRIPCION AS TIPO_EMBALAJE_DESCRIPCION",
        );

        return {
            data : data
        };
    }else{
        return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.crea_coordinacion_carga = async (campos) => {
    if(('embarque_id' in campos) && ('bultos' in campos) && ('cod_tipo_unidad_medidad' in campos) 
        && ('peso' in campos) && ('volumen' in campos) && ('valor' in campos) && ('estado_cod' in campos)){

        const resultado = await azureSqlClient("COORDINACION_CARGA")
        .insert({
            EMBARQUE_ID             : campos.embarque_id,
            EMB_LEGS_ID             : 'emb_legs_id' in campos ? campos.emb_legs_id : null,
            RUBRO_ID                : campos.rubro_id,
            BULTOS                  : campos.bultos,
            TIPO_ID_UNIDAD_MEDIDA   : campos.cod_tipo_unidad_medidad,
            TIPO_ID_UNIDAD_PESO     : campos.cod_tipo_unidad_peso,
            PESO                    : campos.peso,
            VOLUMEN                 : campos.volumen,
            ALTO                    : campos.alto,
            ANCHO                   : campos.ancho,
            LARGO                   : campos.largo,
            METROS_CUBICOS          : 'metros_cubicos' in campos ? campos.metros_cubicos : null,
            CW                      : campos.char_w,
            VALOR                   : campos.valor,
            ESTADO_ID               : campos.estado_cod,            
            FECHA_REGISTRO          : await cropa_fecha_hora_actual(),
            DESCRIPCION_CARGA       : 'descripcion_carga' in campos ? campos.descripcion_carga : null,
            PAIS_ID_ORIGEN          : 'cod_pais_origen_carga' in campos ? campos.cod_pais_origen_carga : null,
            PARTIDA_ARANCELARIA     : 'partida_arancelaria' in campos ? campos.partida_arancelaria : null,
            REGIMEN_ADUANAL         : 'regimen_aduanal' in campos ? campos.regimen_aduanal : null,
            DEFINITIVO_GENERAL      : 'definitivo_general' in campos ? campos.definitivo_general : null,
            ZONA_FRANCA             : 'zona_franca' in campos ? campos.zona_franca : null,
            VALOR_DECLARADO_ADUANA  : 'valor_declarado_aduana' in campos ? campos.valor_declarado_aduana : 0,
            PESO_NETO               : 'peso_neto' in campos ? campos.peso_neto : null,
            TIPO_ID_EMBALAJE        : campos.cod_tipo_embalaje
        })
        .returning("EMB_CARGA_ID")
         .then(async (id_carga_emb) => {
            console.log('Carga coordinacion agregada' , id_carga_emb);            
            return {'success' : true,
                    "cod_mensaje" : 1041,
                    'mensaje' : 'Carga Coordinacion creada correctamente' ,
                    'emb_carga_id' : id_carga_emb[0]["EMB_CARGA_ID"].toString(),                    
                };
        }).catch((e) => {
            console_log(e.toString());
            return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
        });

        return resultado;

    }else{
        return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.actualizar_coordinacion_carga = async (campos) => {
    if(('emb_carga_id' in campos) && ('embarque_id' in campos) && ('bultos' in campos) && ('cod_tipo_unidad_medidad' in campos) 
        && ('peso' in campos) && ('volumen' in campos) && ('valor' in campos) && ('estado_cod' in campos)){
        
        const consulta_fila = await azureSqlClient("COORDINACION_CARGA")
        .where("EMB_CARGA_ID" , campos.emb_carga_id)
        .first();

        if(consulta_fila){
            const resultado = await azureSqlClient("COORDINACION_CARGA")
            .where("EMB_CARGA_ID" , campos.emb_carga_id)
            .update({                
                EMB_LEGS_ID             : 'emb_legs_id' in campos ? campos.emb_legs_id : null,
                RUBRO_ID                : campos.rubro_id,
                BULTOS                  : campos.bultos,
                TIPO_ID_UNIDAD_MEDIDA   : campos.cod_tipo_unidad_medidad,
                TIPO_ID_UNIDAD_PESO     : campos.cod_tipo_unidad_peso,
                PESO                    : campos.peso,
                VOLUMEN                 : campos.volumen,
                ALTO                    : campos.alto,
                ANCHO                   : campos.ancho,
                LARGO                   : campos.largo,
                METROS_CUBICOS          : 'metros_cubicos' in campos ? campos.metros_cubicos : null,
                CW                      : campos.char_w,
                VALOR                   : campos.valor,
                ESTADO_ID               : campos.estado_cod,            
                FECHA_REGISTRO          : await cropa_fecha_hora_actual(),
                DESCRIPCION_CARGA       : 'descripcion_carga' in campos ? campos.descripcion_carga : null,
                PAIS_ID_ORIGEN          : 'cod_pais_origen_carga' in campos ? campos.cod_pais_origen_carga : null,
                PARTIDA_ARANCELARIA     : 'partida_arancelaria' in campos ? campos.partida_arancelaria : null,
                REGIMEN_ADUANAL         : 'regimen_aduanal' in campos ? campos.regimen_aduanal : null,
                DEFINITIVO_GENERAL      : 'definitivo_general' in campos ? campos.definitivo_general : null,
                ZONA_FRANCA             : 'zona_franca' in campos ? campos.zona_franca : null,
                VALOR_DECLARADO_ADUANA  : 'valor_declarado_aduana' in campos ? campos.valor_declarado_aduana : 0,
                PESO_NETO               : 'peso_neto' in campos ? campos.peso_neto : null,
                TIPO_ID_EMBALAJE        : campos.cod_tipo_embalaje
            })
            .then(async (id_carga_emb) => {
                console.log('Carga coordinacion actualizada' , id_carga_emb);            
                return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Carga Coordinacion actualizada correctamente' ,
                        'emb_carga_id' : campos.emb_carga_id.toString(),
                    };
            })
            .catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
            });
    
            return resultado;
        }else{
            return {
                'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Registro no localizado, valide'
            }
        }


    }else{
        return {
            'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.eliminar_coordinacion_carga = async (campos) => {
    if(('emb_carga_id' in campos)){
        
        const consulta_fila = await azureSqlClient("COORDINACION_CARGA")
        .where("EMB_CARGA_ID" , campos.emb_carga_id)
        .first();

        if(consulta_fila){
            const resultado = await azureSqlClient("COORDINACION_CARGA")
            .where("EMB_CARGA_ID" , campos.emb_carga_id)
            .del()        
             .then(async (id_carga_emb) => {
                console.log('Carga coordinacion eliminada' , id_carga_emb);            
                return {'success' : true,
                        "cod_mensaje" : 1051,
                        'mensaje' : 'Carga Coordinacion eliminada correctamente',                        
                    };
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1052,"error" : e.toString()};
            });
    
            return resultado;
        }else{
            return {
            'success' : false,"cod_mensaje" : 1058, 'mensaje' : 'Registro no localizado, valide'
        }
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1058, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.marcar_repeso_carga = async (campos) => {
    if(('emb_carga_id' in campos) && ('embarque_id' in campos) && ('repeso' in campos)){
        
        //ACTUALIZAR LOS DATOS DEL REPESO        
        const consulta_fila = await azureSqlClient("COORDINACION_CARGA")
        .where("EMB_CARGA_ID" , campos.emb_carga_id)
        .where("EMBARQUE_ID" , campos.embarque_id)
        .first();

        if(consulta_fila){
            //actualizar el registro
            const resultado = await azureSqlClient("COORDINACION_CARGA")
            .where("EMB_CARGA_ID" , campos.emb_carga_id)
            .where("EMBARQUE_ID" , campos.embarque_id)
            .update({
                REPESO : campos.repeso
            })
            .then(async () => {
                //Actualizar la corodinacion, indicador que sufrio repeso
                await azureSqlClient("COORDINACION")                
                .where("EMBARQUE_ID" , campos.embarque_id)
                .update({
                    REPESO : 'S',
                    FECHA_REPESO : await cropa_fecha_hora_actual()
                })
                .then(async () => {
                    console_log("Se actualizo la coordinacion, se marca re peso");
                })
                .catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                });
                console_log("Se agrega re peso a la coordinacion");
                return {'success' : true,
                        "cod_mensaje" : 1031,
                         'mensaje' : `Se Agrega RePeso Entidad actualizada correctamente`,
                         'emb_carga_id' : campos.emb_carga_id.toString()
                    };
            })
            .catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
            });

            return resultado;
        }else{
            return {
                'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Registro no localizado, valide'
            }
        }
        
    }else{
        return {
            'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}