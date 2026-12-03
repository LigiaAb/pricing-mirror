module.exports.listar_coordinacion_equipos = async (campos) => {
        if(('embarque_id' in campos)){
        const estructuraConsulta = azureSqlClient({COE:"COORDINACION_EQUIPOS"})
        .leftJoin({ CO: "COORDINACION" }, function () {
                this.on( 'CO.EMBARQUE_ID', '=', 'COE.EMBARQUE_ID');
        })
        .leftJoin({ COL: "COORDINACION_LEGS" }, function () {
                this.on( 'COL.EMB_LEGS_ID', '=', 'COE.EMB_LEGS_ID');
        })
        .leftJoin({ EQ: "EQUIPO" }, function () {
                this.on( 'EQ.EQUIPO_ID', '=', 'COE.EQUIPO_ID');
        })
        .leftJoin({ ESTCO: "ESTADO" }, function () {
            this.on( 'ESTCO.ESTADO_ID', '=', 'COE.ESTADO_ID');
        })
        .leftJoin({ USUA: "USUARIO" }, function () {
                this.on( 'USUA.USUARIO_ID', '=', 'COE.USUARIO_ID');
        })
    
        estructuraConsulta.where("COE.EMBARQUE_ID", campos.embarque_id)

        if('emb_legs_id' in campos){
            estructuraConsulta.where("COE.EMB_LEGS_ID", campos.emb_legs_id)
        }

        const data = await estructuraConsulta.select(
            "COE.EMB_EQUIPO_ID",
            "COE.EMBARQUE_ID",
            "CO.ID_FILE as COD_FILE",
            "COE.EMB_LEGS_ID",
            "COE.EQUIPO_ID",
            "EQ.EQUIPO_DESCRIPCION",
            "COE.MARCHAMO",
            "COE.DESCRIPCION",
            "COE.ESTADO_ID",
            "ESTCO.ESTADO_DESCRIPCION",
            "COE.USUARIO_ID",
            "USUA.USUARIO_CORREO AS USUARIO_CREA",
            "COE.FECHA_REGISTRO",
        );
        
        return {
            data : data
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.crea_coordinacion_equipos = async (campos) => {
    if(('embarque_id' in campos) && ('equipo_id' in campos) && ('marchamo' in campos) 
        && ('descripcion' in campos) && ('estado_cod' in campos)){
            const resultado = await azureSqlClient("COORDINACION_EQUIPOS")
            .insert({                
                EMBARQUE_ID         : campos.embarque_id,                
                EMB_LEGS_ID         : 'emb_legs_id' in campos ? campos.emb_legs_id : null,
                EQUIPO_ID           : campos.equipo_id,                
                MARCHAMO            : campos.marchamo,
                DESCRIPCION         : campos.descripcion,
                ESTADO_ID           : campos.estado_cod,                
                USUARIO_ID          : global.usuario.USUARIO_ID,
                FECHA_REGISTRO      : await cropa_fecha_hora_actual(),
            })
            .returning("EMB_EQUIPO_ID")
            .then(async (id_coord_equipo) => {
                console.log('Nueva  equipo coordinacion ' , id_coord_equipo);            
                return {'success' : true,
                        "cod_mensaje" : 1041,
                        'mensaje' : 'Equipo Coordinacion creado correctamente' ,
                        'emb_equipo_id' : id_coord_equipo[0]["EMB_EQUIPO_ID"].toString(),                    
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


module.exports.actualiza_coordinacion_equipos = async (campos) => {
    if(('emb_equipo_id' in campos) && ('embarque_id' in campos) && ('equipo_id' in campos) && ('marchamo' in campos) 
        && ('descripcion' in campos) && ('estado_cod' in campos)){
            //validar que exista para actualizar
            const fila_busqueda = await azureSqlClient("COORDINACION_EQUIPOS")
            .where("EMB_EQUIPO_ID", campos.emb_equipo_id)
            .first();

            if(fila_busqueda){
                const resultado = await azureSqlClient("COORDINACION_EQUIPOS")
                .where("EMB_EQUIPO_ID", campos.emb_equipo_id)
                .update({
                    EMB_LEGS_ID         : 'emb_legs_id' in campos ? campos.emb_legs_id : null,
                    EQUIPO_ID           : campos.equipo_id,
                    MARCHAMO            : campos.marchamo,
                    DESCRIPCION         : campos.descripcion,
                    ESTADO_ID           : campos.estado_cod,
                })                
                .then(async (id_coord_equipo) => {
                    console.log('Equipo coordinacion Actualizado' , id_coord_equipo);            
                    return {'success' : true,
                            "cod_mensaje" : 1031,
                            'mensaje' : 'Equipo Coordinacion Actualizado correctamente',
                            'emb_equipo_id' : campos.emb_equipo_id.toString(),                    
                        };
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                });
    
                return resultado;
            }else{
                return {
                    'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Coordinacion equipo no fue localizado'        
                };
            }
    }else{
       return {
            'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }     
}

module.exports.eliminar_coordinacion_equipos = async (campos) => {
    if(('emb_equipo_id' in campos)){
            //validar que exista para actualizar
            const fila_busqueda = await azureSqlClient("COORDINACION_EQUIPOS")
            .where("EMB_EQUIPO_ID", campos.emb_equipo_id)
            .first();

            if(fila_busqueda){
                const resultado = await azureSqlClient("COORDINACION_EQUIPOS")
                .where("EMB_EQUIPO_ID", campos.emb_equipo_id)
                .del()              
                .then(async (id_coord_equipo) => {
                    console.log('Equipo coordinacion Eliminado' , id_coord_equipo);            
                    return {'success' : true,
                            "cod_mensaje" : 1051,
                            'mensaje' : 'Equipo Coordinacion Eliminado correctamente',
                            'emb_equipo_id' : campos.emb_equipo_id.toString(),                    
                        };
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1052,"error" : e.toString()};
                });
    
                return resultado;
            }else{
                return {
                    'success' : false,"cod_mensaje" : 1058, 'mensaje' : 'Coordinacion equipo no fue localizado'        
                };
            }
    }else{
       return {
            'success' : false,"cod_mensaje" : 1058, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }     
}