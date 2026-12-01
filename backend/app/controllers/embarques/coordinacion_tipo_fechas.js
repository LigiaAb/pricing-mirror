module.exports.lista_tipo_fecha_coordinacion = async (campos) => {
    const estructuraConsulta = azureSqlClient({CTF:"COORDINACION_TIPO_FECHAS"})
    .leftJoin({ ESTCO: "ESTADO" }, function () {
        this.on( 'ESTCO.ESTADO_ID', '=', 'CTF.ESTADO_ID');
    })

    if('fecha_id' in campos){
        estructuraConsulta.where("CTF.FECHA_ID", campos.fecha_id);
    }
    const data = await estructuraConsulta.select(
        "CTF.FECHA_ID",
        "CTF.FECHA_COD",
        "CTF.FECHA_DESCRIPICION",
        "CTF.ESTADO_ID",
        "ESTCO.ESTADO_DESCRIPCION",
    );

    return data;
}

module.exports.crea_tipo_fecha_coordinacion = async (campos) => {
    if(('fecha_cod' in campos) && ('fecha_descripcion' in campos) && ('estado_cod' in campos)){
        const resultado = await azureSqlClient("COORDINACION_TIPO_FECHAS")
        .insert({            
            "FECHA_COD"             : campos.fecha_cod,
            "FECHA_DESCRIPICION"    : campos.fecha_descripcion,
            "ESTADO_ID"             : campos.estado_cod,
        })
        .returning("FECHA_ID")
         .then(async (id_fecha) => {
            console.log('Nueva tipo fecha coordinacion ' , id_fecha);            
            return {'success' : true,
                    "cod_mensaje" : 1041,
                    'mensaje' : 'Tipo Fecha Coordinacion creada correctamente' ,
                    'fecha_id' : id_fecha[0]["FECHA_ID"].toString(),                    
                };
        }).catch((e) => {
            console_log(e.toString());
            return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
        });

        return resultado;

    }else{
         return {
            "success" : false,
            "cod_mensaje" : 1043,
            "mensaje" : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }
}

module.exports.actualizar_tipo_fecha_coordinacion = async (campos) => {
    if(('fecha_id' in campos) && ('fecha_cod' in campos) && ('fecha_descripcion' in campos) && ('estado_cod' in campos)){
        const fila_tip_fecha = await await azureSqlClient("COORDINACION_TIPO_FECHAS")
        .where("FECHA_ID" , campos.fecha_id)
        .first();

        if(fila_tip_fecha){
         const resultado =   await azureSqlClient("COORDINACION_TIPO_FECHAS")
            .where("FECHA_ID" , campos.fecha_id)
            .update({            
                "FECHA_COD"             : campos.fecha_cod,
                "FECHA_DESCRIPICION"    : campos.fecha_descripcion,
                "ESTADO_ID"             : campos.estado_cod,
            })            
            .then(async (id_fecha) => {
                console.log('tipo fecha coordinacion actualizado' , id_fecha);            
                return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Tipo Fecha Coordinacion actualizado correctamente' ,
                        'fecha_id' : campos.fecha_id.toString(),                    
                    };
            })
            .catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1034,"error" : e.toString()};
            });
        
            return resultado;
        }else{
            return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'No fue localizada el tipo fecha coo'};
        }


    }else{
         return {
            "success" : false,
            "cod_mensaje" : 1038,
            "mensaje" : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }
}

module.exports.eliminar_tipo_fecha_coordinacion = async (campos) => {
    if(('fecha_id' in campos) ){
        const fila_tip_fecha = await await azureSqlClient("COORDINACION_TIPO_FECHAS")
        .where("FECHA_ID" , campos.fecha_id)
        .first();

        if(fila_tip_fecha){
            const resultado = await azureSqlClient("COORDINACION_TIPO_FECHAS")
            .where("FECHA_ID" , campos.fecha_id)
            .del()            
            .then(async (id_fecha) => {
                console.log('tipo fecha coordinacion elimiando' , id_fecha);            
                return {'success' : true,
                        "cod_mensaje" : 1051,
                        'mensaje' : 'Tipo Fecha Coordinacion eliminado correctamente' ,
                        'fecha_id' : campos.fecha_id.toString(),                    
                    };
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1054,"error" : e.toString()};
            });

            return resultado;
        }else{
            return {'success' : false,"cod_mensaje" : 1053, 'mensaje' : 'No fue localizada el tipo fecha coo'};
        }
    }else{
         return {
            "success" : false,
            "cod_mensaje" : 1058,
            "mensaje" : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }
}
