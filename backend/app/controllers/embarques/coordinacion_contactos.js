module.exports.listar_coordinacion_contactos = async (campos) => {
    if(('embarque_id' in campos)){
        const estructuraConsulta = azureSqlClient({COCO:"COORDINACION_CONTACTOS"})
        .leftJoin({ CO: "COORDINACION" }, function () {
                this.on( 'CO.EMBARQUE_ID', '=', 'COCO.EMBARQUE_ID');
        })
        .leftJoin({ COL: "COORDINACION_LEGS" }, function () {
                this.on( 'COL.EMB_LEGS_ID', '=', 'COCO.EMB_LEGS_ID');
        })
        .leftJoin({ ENC: "ENTIDAD_CONTACTO" }, function () {
                this.on( 'ENC.ENTIDADCONTACTO_ID', '=', 'COCO.ENTIDADCONTACTO_ID');
        })                
        .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on( 'EN.ENTIDAD_ID', '=', 'ENC.ENTIDAD_ID');
        })                
        .leftJoin({ USUA: "USUARIO" }, function () {
                this.on( 'USUA.USUARIO_ID', '=', 'COCO.USUARIO_ID_AGREGA');
        })
        estructuraConsulta.where("COCO.EMBARQUE_ID", campos.embarque_id)

        if('emb_legs_id' in campos){
            estructuraConsulta.where("COCO.EMB_LEGS_ID", campos.emb_legs_id)
        }

        const data = await estructuraConsulta.select(
            "COCO.ID_CONTACTO_COORDINACION",
            "COCO.EMBARQUE_ID",
            "CO.ID_FILE as COD_FILE",
            "COCO.EMB_LEGS_ID",
            "COCO.ENTIDADCONTACTO_ID",
            "EN.ENTIDAD_ID",
            azureSqlClient.raw(`(
                SELECT
                    ENTIDAD_JSON.*,
                    JSON_QUERY((
                        SELECT TIPO_JSON.*
                        FROM TIPO AS TIPO_JSON
                        WHERE TIPO_JSON.TIPO_ID = ENTIDAD_JSON.TIPO_ID
                        FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                    )) AS TIPO
                FROM ENTIDAD AS ENTIDAD_JSON
                WHERE ENTIDAD_JSON.ENTIDAD_ID = EN.ENTIDAD_ID
                FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
            ) AS ENTIDAD_JSON`),
            "EN.TIPO_ID AS COD_TIPO",
            "ENC.ENTIDADCONTACTO_NOMBRE AS ENTIDAD_CONTACTO_NOMBRE",
            "ENC.ENTIDADCONTACTO_EMAIL AS ENTIDAD_CONTACTO_EMAIL",
            "ENC.ENTIDADCONTACTO_TELEFONO AS ENTIDAD_CONTACTO_TELEFONO",
            azureSqlClient.raw(`
                (
                SELECT ect.ENTDADCONTACTO_ID, ect.TIPO_ID AS COD_TIPO, t.TIPO_DESCRIPCION
                FROM ENTIDAD_CONTACTO_TIPO ect
                LEFT JOIN TIPO t ON t.TIPO_ID = ect.TIPO_ID
                WHERE ect.ENTDADCONTACTO_ID = ENC.ENTIDADCONTACTO_ID
                FOR JSON PATH
                ) AS data_entidad_contacto_tipo`
            ),
            "COCO.FECHA_REGISTRO",
            "COCO.USUARIO_ID_AGREGA",
            "USUA.USUARIO_CORREO AS USUARIO_CREA",
            "COCO.INSTRUCCIONES",
        );

        return {
            data: data.map(({ ENTIDAD_JSON, data_entidad_contacto_tipo, ...contacto }) => ({
                ...contacto,
                ENTIDAD: ENTIDAD_JSON ? JSON.parse(ENTIDAD_JSON) : null,
                ENTIDAD_CONTACTO_TIPO: data_entidad_contacto_tipo
                    ? JSON.parse(data_entidad_contacto_tipo)
                    : null,
            })),
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        };
    }
}

module.exports.crea_coordinacion_contacto = async (campos) => {
    if(('embarque_id' in campos) && ('entidadcontacto_id' in campos) && ('instrucciones' in campos)){
        const fila_contacto = await azureSqlClient("ENTIDAD_CONTACTO")
        .where("ENTIDADCONTACTO_ID",campos.entidadcontacto_id)
        .first();

        if(fila_contacto){
            const resultado = await azureSqlClient("COORDINACION_CONTACTOS")
                .insert({
                    EMBARQUE_ID         : campos.embarque_id,                
                    EMB_LEGS_ID         : 'emb_legs_id' in campos ? campos.emb_legs_id : null,
                    ENTIDADCONTACTO_ID  : campos.entidadcontacto_id,
                    FECHA_REGISTRO      : await cropa_fecha_hora_actual(),
                    USUARIO_ID_AGREGA   : global.usuario.USUARIO_ID,
                    INSTRUCCIONES       : campos.instrucciones,
                })
                .returning("ID_CONTACTO_COORDINACION")
                .then(async (id_coord_contato) => {
                    console.log('Contacto coordinacion agregado' , id_coord_contato);            
                    return {'success' : true,
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Contacto Coordinacion creado correctamente' ,
                            "id_contacto_coordinacion" : id_coord_contato[0]['ID_CONTACTO_COORDINACION'].toString()
                        };
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                });
    
                return resultado;
        }else{
            return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'El contacto enviado no se encuentra localizado'
        }
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.actualiza_coordinacion_contacto = async (campos) => {
    if(('id_contacto_coordinacion') &&('embarque_id' in campos) && ('entidadcontacto_id' in campos) && ('instrucciones' in campos)){
        const fila_busquda = await azureSqlClient("COORDINACION_CONTACTOS")
        .where("ID_CONTACTO_COORDINACION", campos.id_contacto_coordinacion)
        .first();

        if(fila_busquda){
            const resultado = await azureSqlClient("COORDINACION_CONTACTOS")
                .where("ID_CONTACTO_COORDINACION", campos.id_contacto_coordinacion)
                .update({
                    EMB_LEGS_ID         : 'emb_legs_id' in campos ? campos.emb_legs_id : null,
                    ENTIDADCONTACTO_ID  : campos.entidadcontacto_id,
                    INSTRUCCIONES       : campos.instrucciones,
                })
                .then(async (id_coord_contato) => {
                    console.log('Contacto coordinacion actualizado' , id_coord_contato);            
                    return {'success' : true,
                            "cod_mensaje" : 1031,
                            'mensaje' : 'Contacto Coordinacion actualizado correctamente' ,
                            "id_contacto_coordinacion" : campos.id_contacto_coordinacion.toString()
                        };
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                });
    
                return resultado;
        }else{
            return {
            'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'No fue localizado en contacto coordinacion'
        }
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.eliminar_coordinacion_contacto = async (campos) => {
    if(('id_contacto_coordinacion') ){
        const fila_busquda = await azureSqlClient("COORDINACION_CONTACTOS")
        .where("ID_CONTACTO_COORDINACION", campos.id_contacto_coordinacion)
        .first();

        if(fila_busquda){
            const resultado = await azureSqlClient("COORDINACION_CONTACTOS")
                .where("ID_CONTACTO_COORDINACION", campos.id_contacto_coordinacion)
                .del()
                .then(async (id_coord_contato) => {
                    console.log('Contacto coordinacion eliminado' , id_coord_contato);            
                    return {'success' : true,
                            "cod_mensaje" : 1051,
                            'mensaje' : 'Contacto Coordinacion eliminado correctamente' ,                            
                        };
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1052,"error" : e.toString()};
                });
    
                return resultado;
        }else{
            return {
            'success' : false,"cod_mensaje" : 1058, 'mensaje' : 'No fue localizado en contacto coordinacion'
        }
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1058, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}