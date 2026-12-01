module.exports.lista_coordinacion_fechas_mov = async (campos) => {
    if(('embarque_id' in campos)){
        const estructuraConsulta = azureSqlClient({CFM:"COORDINACION_FECHAS_MOVIMIENTO"})
        .leftJoin({ CO: "COORDINACION" }, function () {
                this.on( 'CO.EMBARQUE_ID', '=', 'CFM.EMBARQUE_ID');
        })
        .leftJoin({ COL: "COORDINACION_LEGS" }, function () {
                this.on( 'COL.EMB_LEGS_ID', '=', 'CFM.EMB_LEGS_ID');
        })        
        .leftJoin({ TFC: "TIPO" }, function () {
                this.on( 'TFC.TIPO_ID', '=', 'CFM.ID_FECHA_TIPO');
        })
        .leftJoin({ ESTCO: "ESTADO" }, function () {
            this.on( 'ESTCO.ESTADO_ID', '=', 'CFM.ESTADO_ID');
        })
        .leftJoin({ USUA: "USUARIO" }, function () {
                this.on( 'USUA.USUARIO_ID', '=', 'CFM.USUARIO_ID');
        })
    
        estructuraConsulta.where("CFM.EMBARQUE_ID", campos.embarque_id)

        if('emb_legs_id' in campos){
            estructuraConsulta.where("CFM.EMB_LEGS_ID", campos.emb_legs_id)
        }

        const data = await estructuraConsulta.select(
            "CFM.ID_FECHA_REG_EMBARQUE",
            "CFM.EMBARQUE_ID",
            "CO.ID_FILE as COD_FILE",
            "CFM.EMB_LEGS_ID",
            "CFM.ID_FECHA_TIPO",
            "TFC.TIPO_DESCRIPCION",
            "TFC.NOMENCLATURA",
            "CFM.FECHA",
            "CFM.USUARIO_ID",
            "USUA.USUARIO_CORREO AS USUARIO_CREA",
            "CFM.OBSERVACION",
            "CFM.ESTADO_ID",
            "ESTCO.ESTADO_DESCRIPCION"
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

module.exports.crea_coordinacion_fechas_mov = async (campos) => {
    if(('embarque_id' in campos) && ('id_tipo_fecha' in campos) 
        && ('observacion' in campos) && ('fecha' in campos)){
        //validar si llega legs
        const id_legs = 'emb_legs_id' in campos ? campos.emb_legs_id : null;
        //validar si ya existe una fecha previa 
        
        const fila_fecha_coo = await azureSqlClient("COORDINACION_FECHAS_MOVIMIENTO")
        .where({
            EMBARQUE_ID : campos.embarque_id, 
            EMB_LEGS_ID : id_legs,
            ID_FECHA_TIPO : campos.id_tipo_fecha,
            ESTADO_ID : 1
        })
        .first();

        if(fila_fecha_coo){
            return {
                'success' : false,"cod_mensaje" : 1047, 'mensaje' : 'Ya existe un tipo de fecha habilitado para la coordinacion'
            }
        }else{

            const resultado = await azureSqlClient("COORDINACION_FECHAS_MOVIMIENTO")
            .insert({                
                EMBARQUE_ID     : campos.embarque_id,
                EMB_LEGS_ID     : 'emb_legs_id' in campos ? campos.emb_legs_id : null,
                ID_FECHA_TIPO   : campos.id_tipo_fecha,
                FECHA           : campos.fecha,
                USUARIO_ID      : global.usuario.USUARIO_ID,
                OBSERVACION     : campos.observacion,
                ESTADO_ID       : 1
            })
            .returning("ID_FECHA_REG_EMBARQUE")
            .then(async (id_fecha_coord) => {
                console.log('Nueva  Fecha Coordinacion ID:' , id_fecha_coord);                                
                return {'success' : true,
                        "cod_mensaje" : 1041,
                        'mensaje' : 'Fecha Coordinacion creada correctamente' ,
                        'cod_embarque' : campos.embarque_id.toString(),
                    };
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
            });

            return  resultado;
        }


    }else{
         return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }

}

module.exports.actualiza_coordinacion_fechas_mov = async (campos) => {
    if(('id_fecha_reg_embarque') &&('embarque_id' in campos) && ('id_tipo_fecha' in campos) 
        && ('observacion' in campos) && ('fecha' in campos) && ('estado_cod' in campos)){
        //validar si ya existe una fecha previa 
        const fila_fecha_coo = await azureSqlClient("COORDINACION_FECHAS_MOVIMIENTO")
        .where({
           ID_FECHA_REG_EMBARQUE : campos.id_fecha_reg_embarque
        })
        .first();

        if(fila_fecha_coo){
            if(fila_fecha_coo.ESTADO_ID == 1){
                const resultado = await azureSqlClient("COORDINACION_FECHAS_MOVIMIENTO")
                .where("ID_FECHA_REG_EMBARQUE", campos.id_fecha_reg_embarque)
                .update({
                    FECHA           : campos.fecha,
                    OBSERVACION     : campos.observacion,
                    ESTADO_ID       : campos.estado_cod
                })
                .then(async (id_fecha_coord) => {
                    console.log('Fecha Coordinacion actualizada' , id_fecha_coord);
                    return {'success' : true,
                            "cod_mensaje" : 1031,
                            'mensaje' : 'Fecha Coordinacion actualizada correctamente' ,
                            'cod_embarque' : campos.embarque_id.toString(),
                        };
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                });
                
                return  resultado;
            }else{
                return {
                    'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'El estado actual de la fecha coordinacion es inactiva, no puedes editar'
                };
            }
        }


    }else{
         return {
            'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.elimina_coordinacion_fechas_mov = async (campos) => {
    if(('id_fecha_reg_embarque')){
        //validar si ya existe una fecha previa 
        const fila_fecha_coo = await azureSqlClient("COORDINACION_FECHAS_MOVIMIENTO")
        .where({
           ID_FECHA_REG_EMBARQUE : campos.id_fecha_reg_embarque
        })
        .first();

        if(fila_fecha_coo){
            if(fila_fecha_coo.ESTADO_ID == 1 || fila_fecha_coo.ESTADO_ID == 2){
                const resultado = await azureSqlClient("COORDINACION_FECHAS_MOVIMIENTO")
                .where("ID_FECHA_REG_EMBARQUE", campos.id_fecha_reg_embarque)
                .del()
                .then(async (id_fecha_coord) => {
                    console.log('Fecha Coordinacion eliminada' , id_fecha_coord);
                    return {'success' : true,
                            "cod_mensaje" : 1051,
                            'mensaje' : 'Fecha Coordinacion eliminada correctamente' ,                            
                        };
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1052,"error" : e.toString()};
                });
                
                return  resultado;
            }else{
                return {
                    'success' : false,"cod_mensaje" : 1058, 'mensaje' : 'El estado actual de la fecha coordinacion es inactiva, no puedes editar'
                };
            }
        }


    }else{
         return {
            'success' : false,"cod_mensaje" : 1058, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}