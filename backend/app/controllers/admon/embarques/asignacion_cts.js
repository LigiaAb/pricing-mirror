module.exports.getlista_asignacion_cts = async (campos) => {
    const estructuraConsulta =  azureSqlClient({ACE: "ASIGNACION_ENTIDAD_CTS"})
    .leftJoin({ UE: "USUARIO_EMPLEADO_PUESTO" }, function () {
        this.on( 'UE.USUARIO_ID', '=', 'ACE.USUARIO_ID');
    })
    .leftJoin({ E: "EMPLEADO" }, function () {
        this.on( 'E.EMPLEADO_ID', '=', 'UE.EMPLEADO_ID');
    })
    .leftJoin({ EM: "EMPRESA" }, function () {
        this.on( 'EM.EMPRESA_ID', '=', 'ACE.EMPRESA_ID');
    })
    .leftJoin({ CC: "CENTRO_COSTO" }, function () {
        this.on( 'CC.CENCOS_ID', '=', 'ACE.CENCOS_ID');
    })
    .leftJoin({ CL: "ENTIDAD" }, function () {
        this.on( 'CL.ENTIDAD_ID', '=', 'ACE.ENTIDAD_ID');
    }) 
    .leftJoin({ TI: "TIPO" }, function () {
        this.on( 'TI.TIPO_ID', '=', 'ACE.TIPO_EMBARQUE_ID');
    })
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'ACE.ESTADO_ID');
    })
    .leftJoin({ TE: "TIPO" }, function () {
        this.on( 'TE.TIPO_ID', '=', 'CL.TIPO_ID');
    })

    if(('cod_asignacion_cts' in campos)){
        estructuraConsulta.where('ACE.ASIGCTS_ID',`${campos.cod_asignacion_cts}`);
    } 
    if(('entidad_id' in campos)){
        estructuraConsulta.where('ACE.ENTIDAD_ID',`${campos.entidad_id}`);
    } 
    if(('cod_tipo_embarque' in campos)){                
        estructuraConsulta.where('ACE.TIPO_EMBARQUE_ID',`${campos.cod_tipo_embarque}`);
    }
    if(('cod_usuario' in campos)){
        estructuraConsulta.where('ACE.USUARIO_ID',`${campos.cod_usuario}`);
    } 
    if(('cod_cc' in campos)){                
        estructuraConsulta.where('ACE.CENCOS_ID',`${campos.cod_cc}`);
    }
    if(('cod_empresa' in campos)){                
        estructuraConsulta.where('ACE.EMPRESA_ID',`${campos.cod_empresa}`);
    }
    if(('cod_estado' in campos)){                
        estructuraConsulta.where('ACE.ESTADO_ID',`${campos.cod_estado}`);
    }   

    const consulta = await estructuraConsulta.select(
	    "ACE.ASIGCTS_ID AS COD_ASIGNACION_CTS",
        "ACE.ENTIDAD_ID AS ENTIDAD_ID",
        "CL.ENTIDAD_NOMBRE AS NOMBRE_CLIENTE",
        "ACE.EMPRESA_ID AS COD_EMPRESA",
        "EM.EMPRESA_NOMBRE",
        "ACE.CENCOS_ID AS COD_CC",
        "CC.CENCOD_NOMBRE",
        "ACE.USUARIO_ID AS COD_USUARIO",
        "E.EMPLEADO_NOMBRES",
        "E.EMPLEADO_APELLIDOS", 
        azureSqlClient.raw("CONCAT(E.EMPLEADO_NOMBRES, ' ', E.EMPLEADO_APELLIDOS) as NOMBRE_COMPLETO"),
        "ACE.TIPO_EMBARQUE_ID AS COD_TIPO_EMBARQUE",
        "TI.TIPO_DESCRIPCION AS TIPO_EMBARQUE_DESC",
        "ACE.ASIGCTS_FECHA_CREACION AS FECHA_CREACION",
        "ACE.ASIGCTS_FECHA_INICIO AS FECHA_INICIO",
        "ACE.ASIGCTS_FECHA_FIN AS FECHA_FIN",
        "ACE.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "ACE.ASIGCTS_ESPECIAL AS ESPECIAL"
    )
    .groupBy(
        "ACE.ASIGCTS_ID",
        "ACE.ENTIDAD_ID",
        "CL.ENTIDAD_NOMBRE",
        "ACE.EMPRESA_ID",
        "EM.EMPRESA_NOMBRE",
        "ACE.CENCOS_ID",
        "CC.CENCOD_NOMBRE",
        "ACE.USUARIO_ID",
        "E.EMPLEADO_NOMBRES",
        "E.EMPLEADO_APELLIDOS", 
        "ACE.TIPO_EMBARQUE_ID",
        "TI.TIPO_DESCRIPCION",
        "ACE.ASIGCTS_FECHA_CREACION",
        "ACE.ASIGCTS_FECHA_INICIO",
        "ACE.ASIGCTS_FECHA_FIN",
        "ACE.ESTADO_ID",
        "ES.ESTADO_DESCRIPCION",
        "ACE.ASIGCTS_ESPECIAL"
    ) 
    
    return consulta;   
}

module.exports.insertar_asignacion_cts = async (campos) => {
    if(('entidad_id' in campos) && ('cod_empresa' in campos) && ('cod_cc' in campos) && ('cod_tipo_embarque' in campos)
    && (!!campos.especial ? true : ('cod_usuario' in campos))
    ){
       try {
            let resinsert = await azureSqlClient("ASIGNACION_ENTIDAD_CTS")
            .insert({
                ENTIDAD_ID: campos.entidad_id,
                EMPRESA_ID: campos.cod_empresa,
                CENCOS_ID: campos.cod_cc,
                USUARIO_ID: !!campos.especial ? null : campos.cod_usuario,
                TIPO_EMBARQUE_ID: campos.cod_tipo_embarque,
                ASIGCTS_FECHA_CREACION: await cropa_fecha_hora_actual(),
                ASIGCTS_FECHA_INICIO: campos.fecha_inicio || await cropa_fecha_hora_actual(),
                ASIGCTS_FECHA_FIN: campos.fecha_fin,
                ESTADO_ID: campos.cod_estado || 1,
                ASIGCTS_ESPECIAL: campos.especial || 0,
            })
            .returning('ASIGCTS_ID')
            .then((asignacion) => {
                console.log('Nueva asignacion CTS creada ID:' , asignacion[0]["ASIGCTS_ID"]);
                return {'success' : true,
                        "cod_mensaje" : 1041,
                        'mensaje' : 'Asignacion CTS creada correctamente' ,
                        'cod_asignacion_cts' : asignacion[0]["ASIGCTS_ID"].toString()};
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
            }
            );
            return resinsert;
        } catch (error) {
            return {'success' : false, "cod_mensaje" : 1044,  'error' : error.toString()};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizar_asignacion_cts = async (campos) => {
    if(('cod_asignacion_cts' in campos) && ('entidad_id' in campos) && ('cod_empresa' in campos) && ('cod_cc' in campos) && ('cod_tipo_embarque' in campos)
        && (!!campos.especial ? true : ('cod_usuario' in campos))
    ){
        try {
            let dataActualiza = await azureSqlClient("ASIGNACION_ENTIDAD_CTS")
            .where('ASIGCTS_ID', `${campos.cod_asignacion_cts}`)
            .update({
                ENTIDAD_ID: campos.entidad_id,
                EMPRESA_ID: campos.cod_empresa,
                CENCOS_ID: campos.cod_cc,
                USUARIO_ID: !!campos.especial ? null : campos.cod_usuario,
                TIPO_EMBARQUE_ID: campos.cod_tipo_embarque,
                ASIGCTS_FECHA_INICIO: campos.fecha_inicio,
                ASIGCTS_FECHA_FIN: campos.fecha_fin,
                ESTADO_ID: campos.cod_estado,
                ASIGCTS_ESPECIAL: campos.especial || 0,
            }).then(() => {
                console.log('asignacion CTS actualizada', campos.cod_asignacion_cts);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'asignacion CTS actualizado correctamente',
                    'cod_asignacion_cts' : campos.cod_asignacion_cts};
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
            }
            );
            return dataActualiza;
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1044,"error" : error.toString()};                
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_asignacion_cts = async (campos) => {
    if(('cod_asignacion_cts' in campos)){
        try {
            var getTarifaS = await azureSqlClient({ACE: "ASIGNACION_ENTIDAD_CTS"})
                .where("ACE.ASIGCTS_ID", `${campos.cod_asignacion_cts}`)
                .first();
            if(getTarifaS){
                let eliminar = await azureSqlClient('ASIGNACION_ENTIDAD_CTS')
                .where('ASIGCTS_ID', `${campos.cod_asignacion_cts}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                }
                );

                return eliminar;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'asignacion CTS no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}

module.exports.obtener_mejor_asignacion_cts = async (campos) => {
    if(('entidad_id' in campos) && ('cod_empresa' in campos) && ('cod_cc' in campos) && ('cod_tipo_embarque' in campos)){

        const fecha_actual = await cropa_fecha_hora_actual()

        const embarques_x_operador = await azureSqlClient({CO:"COORDINACION"})       
            .where("CO.EMPRESA_ID", `${campos.cod_empresa}`)
            .where("CO.CENCOS_ID", `${campos.cod_cc}`)
            .whereNot('CO.ESTADO_ID', 68)
            .whereNotNull("CO.USUARIO_ID_ASESOR")
            .select("CO.USUARIO_ID_ASESOR")
            .groupBy("CO.USUARIO_ID_ASESOR")
            .count("EMBARQUE_ID", { as: 'ACTIVOS' });

        const estructuraAsignaciones = azureSqlClient({ACE: "ASIGNACION_ENTIDAD_CTS"})
            .where('ACE.ENTIDAD_ID',`${campos.entidad_id}`)
            .where('ACE.TIPO_EMBARQUE_ID',`${campos.cod_tipo_embarque}`)
            .where('ACE.CENCOS_ID',`${campos.cod_cc}`)
            .where('ACE.EMPRESA_ID',`${campos.cod_empresa}`)
            .where('ACE.ESTADO_ID', 1)
            .where(function() {
                this.whereRaw('CAST(ACE.ASIGCTS_FECHA_FIN AS DATE) >= CAST(? AS DATE)', [fecha_actual])
                    .orWhereNull('ACE.ASIGCTS_FECHA_FIN')
            })
            .where(function() {
                this.whereRaw('CAST(ACE.ASIGCTS_FECHA_INICIO AS DATE) <= CAST(? AS DATE)', [fecha_actual])
                    .orWhereNull('ACE.ASIGCTS_FECHA_INICIO')
            })
        
        // VALIDAR CASO #1 -> ASIGNACION DIRECTA
        const asignaciones = await estructuraAsignaciones.clone()
            .where('ACE.ASIGCTS_ESPECIAL', 0)
            .select(
                "ACE.USUARIO_ID AS COD_USUARIO",
            )
            .groupBy("ACE.USUARIO_ID")

        const carga_trabajo_x_operador = asignaciones.map(operador => {
            const embarques_activos = embarques_x_operador.find(embarque => embarque.USUARIO_ID_ASESOR == operador.COD_USUARIO)
            return {
                ...operador,
                "EMBARQUES_ACTIVOS": !!embarques_activos ? embarques_activos["ACTIVOS"] : 0
            }
        })
        .sort((a,b) => a.EMBARQUES_ACTIVOS - b.EMBARQUES_ACTIVOS)

        if(carga_trabajo_x_operador.length > 0){
            return carga_trabajo_x_operador[0]
        }

        // VALIDAR CASO #2 -> ASIGNACION POR PRICING
        const especial = await estructuraAsignaciones.clone()
            .where('ACE.ASIGCTS_ESPECIAL', 1)
            .first(
                "ACE.ASIGCTS_ID AS COD_ASIGNACION_CTS"
            )
        if(!!especial){
            return null
        }

        // VALIDAR CASO #3 -> ASIGNACION CRUZADA
        const operadores = await azureSqlClient({ACE: "ASIGNACION_ENTIDAD_CTS"})
            .where('ACE.CENCOS_ID',`${campos.cod_cc}`)
            .where('ACE.EMPRESA_ID',`${campos.cod_empresa}`)
            .where('ACE.TIPO_EMBARQUE_ID',`${campos.cod_tipo_embarque}`)
            .where('ACE.ESTADO_ID', 1)
            .where('ACE.ASIGCTS_ESPECIAL', 0)
            .select(
                "ACE.USUARIO_ID AS COD_USUARIO",
            )
            .groupBy("ACE.USUARIO_ID", "ACE.TIPO_EMBARQUE_ID")

        // NO HAY ASIGNACIONES, REALIZAR ASIGNACION MANUAL
        if(operadores.length <= 0){
            return null
        }

        const carga_trabajo_x_operador2 = operadores.map(operador => {
            const embarques_activos = embarques_x_operador.find(embarque => embarque.USUARIO_ID_ASESOR == operador.COD_USUARIO)
            return {
                ...operador,
                "EMBARQUES_ACTIVOS": !!embarques_activos ? embarques_activos["ACTIVOS"] : 0
            }
        })
        .sort((a,b) => a.EMBARQUES_ACTIVOS - b.EMBARQUES_ACTIVOS)

        return carga_trabajo_x_operador2[0]
    } else {
        return []
    }
}