module.exports.listar_bitacora_coordinacion = async (campos) => {
    //Parametros para paginar datos
    const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
    const datosxpagina = ('datosxpagina' in campos) && campos.datosxpagina>0  ? parseInt(campos.datosxpagina) : 2000;

        if('embarque_id' in campos){                        
            try {

                const estructuraConsulta =  azureSqlClient({CH:"COORDINACION_HISTORICO"})                
                .leftJoin({ CO: "COORDINACION" }, function () {
                    this.on( 'CO.EMBARQUE_ID', '=', 'CH.EMBARQUE_ID');
                })
                .leftJoin({ COL: "COORDINACION_LEGS" }, function () {
                    this.on( 'COL.EMB_LEGS_ID', '=', 'CH.EMB_LEGS_ID');
                })
                .leftJoin({ TIE: "TIPO" }, function () {
                    this.on( 'TIE.TIPO_ID', '=', 'CH.TIPO_ID_EVENTO');
                })
                .leftJoin({ USUA: "USUARIO" }, function () {
                    this.on( 'USUA.USUARIO_ID', '=', 'CH.USUARIO_ID');
                });
        
                estructuraConsulta.where('CH.EMBARQUE_ID',`${campos.embarque_id}`)
                
                if(('cod_emb_legs' in campos)){
                    estructuraConsulta.where('CH.EMB_LEGS_ID',`${campos.cod_emb_legs}`)
                }

                const total = await estructuraConsulta.clone()
                .count('CH.HISTORICO_EMB_ID as total');
                const totalPages = Math.ceil(total[0].total / datosxpagina);   

                var data = [];
                data = await estructuraConsulta.select(
                    "CH.HISTORICO_EMB_ID",
                    "CH.EMBARQUE_ID",
                    "CH.EMB_LEGS_ID",
                    "CH.TIPO_ID_EVENTO",
                    "TIE.TIPO_DESCRIPCION",
                    "CH.FECHA_EVENTO",
                    "CH.USUARIO_ID",
                    "USUA.USUARIO_CORREO AS USUARIO_EVENTO",
                    "CH.JSON_PREVIO",
                    "CH.JSON_MODIFICACIONES"
                )
                .offset((pagina - 1) * datosxpagina)
                .limit(datosxpagina);

                return {
                    "total_paginas" : totalPages, 
                    "total_registros": total[0].total,
                    "data" : data
                };
            } catch (error) {
                return {"success" : false, "error" : error.toString()};
            }
        }else{
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo requerido'};
        }

}

module.exports.insertar_bitacora_coordinacion = async (campos, usuario = global.usuario) => {
    if(('embarque_id' in campos) && ('cod_tipo' in campos) && ('json_modificacion' in campos)){

        //RECUPERAR EL ID DEL TIPO
        const fila_tipo_historico = await azureSqlClient("TIPO")
                                    .where("TIPO_TABLA", "HISTORICO_COORDINACION")
                                    .where("TIPO_DESCRIPCION",campos.cod_tipo)
                                    .first();
        if(!fila_tipo_historico){
            return {
                success : false,
                mensaje : "No se localiza el tipo enviado para el historico"
            };
        }

        const resultado_crea = await azureSqlClient("COORDINACION_HISTORICO")
        .insert({
            "EMBARQUE_ID"           : campos.embarque_id,
            "EMB_LEGS_ID"           :  'cod_emb_legs' in campos ? campos.cod_emb_legs  : null,
            "TIPO_ID_EVENTO"        : fila_tipo_historico.TIPO_ID,            
            "FECHA_EVENTO"          : await cropa_fecha_hora_actual(),
            "USUARIO_ID"            : usuario.USUARIO_ID,            
            "JSON_PREVIO"           : 'json_previo' in campos ? campos.json_previo : {},
            "JSON_MODIFICACIONES"   : campos.json_modificacion 
        })
        .returning("HISTORICO_EMB_ID")
        .then(async (id_coordinacion) => {
            console.log('Nueva Coordinacion ID:' , id_coordinacion);
            return {'success' : true,
                    "cod_mensaje" : 1041,
                    'mensaje' : 'Historico Coordinacion creada correctamente' ,
                    'cod_embarque' : id_coordinacion[0]["HISTORICO_EMB_ID"].toString(),
                    'cod_embarque': campos.embarque_id
                };
        }).catch((e) => {
            console_log(e.toString());
            return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
        });

        return resultado_crea;   
    }else{
        return {
            "success" : false,
            "cod_mensaje" : 1043,
            "mensaje" : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }
}
