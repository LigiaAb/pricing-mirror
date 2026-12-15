const { insertar_bitacora_coordinacion } = require("./bitacora_coordinacion");

module.exports.listar_coordinacion_legs = async (campos) =>{
    if('cod_cc' in campos && 'cod_empresa' in campos && 'embarque_id' in campos){
        const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
        const datosxpagina = 2000;
        try {
            const estructuraConsulta = azureSqlClient({COL:"COORDINACION_LEGS"})
            .leftJoin({ CO: "COORDINACION" }, function () {
                this.on( 'CO.EMBARQUE_ID', '=', 'COL.EMBARQUE_ID');
            })
            .leftJoin({ E: "EMPRESA" }, function () {
                this.on( 'E.EMPRESA_ID', '=', 'CO.EMPRESA_ID');
            })
            .leftJoin({ CC: "CENTRO_COSTO" }, function () {
                this.on( 'CC.CENCOS_ID', '=', 'CO.CENCOS_ID');
            })
            .leftJoin({ TIE: "TIPO" }, function () {
                    this.on( 'TIE.TIPO_ID', '=', 'COL.TIPO_ID_TRANSPORTE');                    
            })
            .leftJoin({ PAO: "PAIS" }, function () {
                this.on( 'PAO.PAIS_ID', '=', 'COL.PAIS_ID_ORIGEN');
            })
            .leftJoin({ PAD: "PAIS" }, function () {
                this.on( 'PAD.PAIS_ID', '=', 'COL.PAIS_ID_DESTINO');
            })
            .leftJoin({ PUO: "PUNTO_ENLACE" }, function () {
                this.on( 'PUO.PUNTOENLACE_ID', '=', 'COL.PUNTOENLACE_ID_ORIGEN');
            })
            .leftJoin({ PUD: "PUNTO_ENLACE" }, function () {
                this.on( 'PUD.PUNTOENLACE_ID', '=', 'COL.PUNTOENLACE_ID_DESTINO');
            })
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on( 'EN.ENTIDAD_ID', '=', 'COL.ENTIDAD_ID_PROV_TRANS');
            })
            .leftJoin({ USUC: "USUARIO" }, function () {
                this.on( 'USUC.USUARIO_ID', '=', 'COL.USUARIO_ID_REGISTRA');
            })
            .leftJoin({ ESTCO: "ESTADO" }, function () {
                this.on( 'ESTCO.ESTADO_ID', '=', 'COL.ESTADO_ID');
            })

            estructuraConsulta.where("TIE.TIPO_TABLA", "TRANSPORTE");
            
            //Filtros opcionales

            if("emb_legs_id" in campos){
                estructuraConsulta.where("COL.EMB_LEGS_ID", `${campos.emb_legs_id}`)
            }

            //if('embarque_id' in campos){
                estructuraConsulta.where("COL.EMBARQUE_ID", `${campos.embarque_id}`)
            //}

            if('cod_empresa' in campos && 'cod_cc' in campos){
                estructuraConsulta.where("CO.EMPRESA_ID", `${campos.cod_empresa}`);
                estructuraConsulta.where("CO.CENCOS_ID", `${campos.cod_cc}`);
            }

            if('cod_entidad_prov' in campos){
                estructuraConsulta.where("COL.ENTIDAD_ID_PROV_TRANS", `${campos.cod_entidad_prov}`)
            }
            
            const total = await estructuraConsulta.clone()
            .count('COL.EMB_LEGS_ID as total')

            const data = await estructuraConsulta.select(
                "COL.EMB_LEGS_ID",
                "COL.EMBARQUE_ID",
                "COL.ORDEN",
                "CO.ID_FILE as COD_FILE",
                "COL.TIPO_ID_TRANSPORTE",
                "TIE.TIPO_DESCRIPCION AS TIPO_DESCRIPCION_TRANSPORTE",
                "CO.EMPRESA_ID",
                "E.EMPRESA_NOMBRE",
                "CO.CENCOS_ID",
                "CC.CENCOD_NOMBRE",
                "COL.PAIS_ID_ORIGEN",
                "PAO.PAIS_NOMBRE AS NOMBRE_PAIS_ORIGEN",                
                "COL.PAIS_ID_DESTINO",
                "PAD.PAIS_NOMBRE AS NOMBRE_PAIS_DESTINO",    
                "COL.PUNTOENLACE_ID_ORIGEN",
                "PUO.PUNTOENLACE_NOMBRE AS PUNTOENLACE_NOMBRE_ORIGEN",
                "COL.PUNTOENLACE_ID_DESTINO",
                "PUD.PUNTOENLACE_NOMBRE AS PUNTOENLACE_NOMBREE_DESTINO",   
                "COL.ENTIDAD_ID_PROV_TRANS",
                "EN.ENTIDAD_NOMBRE AS ENTIDAD_NOMBRE_PROV",
                "COL.MASTER_NUMBER",
                "COL.FLIGHT_NUMBER",
                "COL.VESSEL_NAME",
                "COL.VOYAGE_NUMBER",
                "COL.DOCUMENTO_SOPORTE",
                "COL.COSTO_ESTIMADO",
                "COL.COSTO_REAL",
                "COL.USUARIO_ID_REGISTRA",
                "USUC.USUARIO_CORREO AS USUARIO_REGISTRA",
                "COL.ESTADO_ID",    
                "ESTCO.ESTADO_DESCRIPCION",
                "COL.FECHA_REGISTRO",
                "COL.FECHA_SALIDA",
                "COL.FECHA_LLEGADA"                
                )
                .offset((pagina - 1) * datosxpagina)
                .limit(datosxpagina); 

            // Calcula el total de páginas
            const totalPages = Math.ceil(total[0].total / datosxpagina);
            return {"total_paginas" : totalPages, 'total_registros' : total[0].total  ,"data" : data };
        
        } catch (error) {
            return {
                success : false,
                mensaje : "Se ha presentado un error en la consulta, valida los parametros enviados",
                error: error.toString()
            }
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

// ? resumen de los tramos por coordinacion (vista general de embarques v2):
// ? ETD = salida del primer tramo, ETA = llegada del ultimo y las aerolineas
// ? (proveedor de transporte) en el orden de los tramos. Una sola consulta
// ? para toda la tabla, mismos tramos que listar_coordinacion_legs
module.exports.listar_resumen_coordinacion_legs = async (campos) =>{
    if('cod_cc' in campos && 'cod_empresa' in campos){
        try {
            const estructuraConsulta = azureSqlClient({COL:"COORDINACION_LEGS"})
            .innerJoin({ CO: "COORDINACION" }, function () {
                this.on( 'CO.EMBARQUE_ID', '=', 'COL.EMBARQUE_ID');
            })
            .leftJoin({ TIE: "TIPO" }, function () {
                this.on( 'TIE.TIPO_ID', '=', 'COL.TIPO_ID_TRANSPORTE');
            })
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on( 'EN.ENTIDAD_ID', '=', 'COL.ENTIDAD_ID_PROV_TRANS');
            })

            estructuraConsulta.where("TIE.TIPO_TABLA", "TRANSPORTE");
            estructuraConsulta.where("CO.EMPRESA_ID", `${campos.cod_empresa}`);
            estructuraConsulta.where("CO.CENCOS_ID", `${campos.cod_cc}`);

            if('embarque_id' in campos){
                estructuraConsulta.where("COL.EMBARQUE_ID", `${campos.embarque_id}`)
            }

            const tramos = await estructuraConsulta.select(
                "COL.EMBARQUE_ID",
                "COL.ORDEN",
                "COL.EMB_LEGS_ID",
                "COL.ENTIDAD_ID_PROV_TRANS",
                "EN.ENTIDAD_NOMBRE AS ENTIDAD_NOMBRE_PROV",
                "COL.FECHA_SALIDA",
                "COL.FECHA_LLEGADA"
            )
            .orderBy([
                { column: "COL.EMBARQUE_ID" },
                { column: "COL.ORDEN" },
                { column: "COL.EMB_LEGS_ID" }
            ]);

            // ? tramos agrupados por coordinacion, ya vienen en orden
            const por_embarque = new Map();
            tramos.forEach((tramo) => {
                if (!por_embarque.has(tramo.EMBARQUE_ID)) {
                    por_embarque.set(tramo.EMBARQUE_ID, []);
                }
                por_embarque.get(tramo.EMBARQUE_ID).push(tramo);
            });

            const data = [...por_embarque.entries()].map(([embarque_id, lista]) => {
                const aerolineas = [...new Set(
                    lista
                    .map((tramo) => String(tramo.ENTIDAD_NOMBRE_PROV ?? "").trim())
                    .filter((nombre) => nombre !== "")
                )];
                return {
                    "EMBARQUE_ID": embarque_id,
                    "TRAMOS": lista.length,
                    "ETD": lista[0].FECHA_SALIDA ?? null,
                    "ETA": lista[lista.length - 1].FECHA_LLEGADA ?? null,
                    "ENTIDAD_ID_PROV_TRANS": lista[0].ENTIDAD_ID_PROV_TRANS ?? null,
                    "CARRIER": aerolineas.join(" / ")
                };
            });

            return {"total_registros" : data.length, "data" : data };

        } catch (error) {
            return {
                success : false,
                mensaje : "Se ha presentado un error en la consulta, valida los parametros enviados",
                error: error.toString()
            }
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.crear_coordinacion_legs = async (campos) => {
    if( ('embarque_id' in campos) && ('cod_file' in campos)
        && ('cod_tipo_transporte' in campos) 
        && ('cod_pais_origen' in campos) && ('cod_pais_destino' in campos) && ('puerto_id_origen' in campos)
        && ('puerto_id_destino' in campos) && ('cod_servicio' in campos) && ('cod_tipo_carga' in campos)
        && ('estado_cod' in campos)){
            
        //usuario_crea tomar el que lo envia
        //El estado del embarque yo lo coloco como inicial
        console_log("Inicia la creacion de coordinacion legs");

        const fila_consulta_coo = await azureSqlClient("COORDINACION")
                                .where({    
                                    "EMBARQUE_ID"        : campos.embarque_id,
                                    "ID_FILE"            : campos.cod_file
                                })        
                                .first();
        if(fila_consulta_coo){         
            //registrar en coordinacion
           const resultado_crea = await azureSqlClient("COORDINACION_LEGS")
            .insert({                
                "EMBARQUE_ID"           : campos.embarque_id,
                "ORDEN"                 : campos.orden,
                "TIPO_ID_TRANSPORTE"    : campos.cod_tipo_transporte,
                "PAIS_ID_ORIGEN"        : campos.cod_pais_origen,
                "PAIS_ID_DESTINO"       : campos.cod_pais_destino,
                "PUNTOENLACE_ID_ORIGEN"   : campos.puerto_id_origen,
                "PUNTOENLACE_ID_DESTINO"  : campos.puerto_id_destino,
                "ENTIDAD_ID_PROV_TRANS" : 'cod_entidad_prov' in campos ? campos.cod_entidad_prov : null,
                "MASTER_NUMBER"         : 'master_number' in campos ? campos.master_number : null,
                "FLIGHT_NUMBER"         : 'flight_number' in campos ? campos.flight_number : null,
                "VESSEL_NAME"           : 'vessel_name' in campos ? campos.vessel_name : null,
                "VOYAGE_NUMBER"         : 'voyage_number' in campos ? campos.voyage_number : null,
                "DOCUMENTO_SOPORTE"     : 'url_documento_soporte' in campos ? campos.url_documento_soporte : null,
                "COSTO_ESTIMADO"        : 'costo_estimado' in campos ? campos.costo_estimado : 0,
                "COSTO_REAL"            : 'costo_real' in campos ? campos.costo_real : 0,
                "USUARIO_ID_REGISTRA"   : global.usuario.USUARIO_ID,
                "ESTADO_ID"             : campos.estado_cod,
                "FECHA_REGISTRO"        : await cropa_fecha_hora_actual(),
                "FECHA_SALIDA"          : campos.fecha_salida,
                "FECHA_LLEGADA"         : campos.fecha_llegada, 
            })
            .returning("EMB_LEGS_ID")
            .then(async (id_coordinacion_legs) => {
                console.log('Nueva Coordinacion legs ID:' , id_coordinacion_legs);

                //Registrar bitacora de historico de coordinacion legs
                console_log("Registra en historico coordinacion");

                await insertar_bitacora_coordinacion({
                    'cod_emb_legs' : id_coordinacion_legs[0]["EMB_LEGS_ID"].toString(),                    
                    'embarque_id' : campos.embarque_id.toString(),
                    cod_tipo : "CREACION",
                    json_modificacion : campos
                });
                return {'success' : true,
                        "cod_mensaje" : 1041,
                        'mensaje' : 'Coordinacion legs creada correctamente' ,
                        'cod_emb_legs' : id_coordinacion_legs[0]["EMB_LEGS_ID"].toString(),
                        'embarque_id' : campos.embarque_id.toString(),
                    };
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
            });
    
            return resultado_crea;       
        }else{
            return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'No fue localizada la coordinacion, valide los parametros enviados.'};
        }
        

    }else{
        return {
            "success" : false,
            "cod_mensaje" : 1043,
            "mensaje" : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }

}

module.exports.actualizar_coordinacion_legs = async (campos) => {
    if( ('embarque_id' in campos) && ('emb_legs_id' in campos)
        && ('cod_tipo_transporte' in campos)
        && ('cod_pais_origen' in campos) && ('cod_pais_destino' in campos) && ('puerto_id_origen' in campos)
        && ('puerto_id_destino' in campos) && ('cod_servicio' in campos) && ('cod_tipo_carga' in campos)
        && ('estado_cod' in campos)){
            
        //usuario_crea tomar el que lo envia
        //El estado del embarque yo lo coloco como inicial
        console_log("Inicia a actualizar coordinacion legs");

        const fila_consulta_coo = await azureSqlClient("COORDINACION_LEGS")
                                .where({    
                                    "EMB_LEGS_ID"        : campos.emb_legs_id,
                                    "EMBARQUE_ID"        : campos.embarque_id
                                })        
                                .first();
        if(fila_consulta_coo){         
            //registrar en coordinacion
           const resultado_crea = await azureSqlClient("COORDINACION_LEGS")
           .where({
                "EMB_LEGS_ID"        : campos.emb_legs_id,
                "EMBARQUE_ID"        : campos.embarque_id,
           })
            .update({
                "ORDEN"                 : campos.orden,
                "TIPO_ID_TRANSPORTE"    : campos.cod_tipo_transporte,
                "PAIS_ID_ORIGEN"        : campos.cod_pais_origen,
                "PAIS_ID_DESTINO"       : campos.cod_pais_destino,
                "PUNTOENLACE_ID_ORIGEN"   : campos.puerto_id_origen,
                "PUNTOENLACE_ID_DESTINO"  : campos.puerto_id_destino,
                "ENTIDAD_ID_PROV_TRANS" : 'cod_entidad_prov' in campos ? campos.cod_entidad_prov : null,
                "MASTER_NUMBER"         : 'master_number' in campos ? campos.master_number : null,
                "FLIGHT_NUMBER"         : 'flight_number' in campos ? campos.flight_number : null,
                "VESSEL_NAME"           : 'vessel_name' in campos ? campos.vessel_name : null,
                "VOYAGE_NUMBER"         : 'voyage_number' in campos ? campos.voyage_number : null,
                "DOCUMENTO_SOPORTE"     : 'url_documento_soporte' in campos ? campos.url_documento_soporte : null,
                "COSTO_ESTIMADO"        : 'costo_estimado' in campos ? campos.costo_estimado : 0,
                "COSTO_REAL"            : 'costo_real' in campos ? campos.costo_real : 0,                
                "ESTADO_ID"             : campos.estado_cod,
                "FECHA_SALIDA"          : campos.fecha_salida,
                "FECHA_LLEGADA"         : campos.fecha_llegada, 
            })            
            .then(async (id_coordinacion_legs) => {
                console.log('Coordinacion legs ID actualizada:' , id_coordinacion_legs);

                //Registrar bitacora de historico de coordinacion legs
                console_log("Registra en historico coordinacion");
                                
                await insertar_bitacora_coordinacion({
                    'cod_emb_legs' : campos.emb_legs_id.toString(),
                    'embarque_id' : campos.embarque_id.toString(),
                    cod_tipo : "ACTUALIZACION",
                    json_modificacion : campos,
                    json_previo : fila_consulta_coo
                });
                return {'success' : true,
                        "cod_mensaje" : 1041,
                        'mensaje' : 'Coordinacion legs actualizada correctamente' ,
                        'cod_emb_legs' : campos.emb_legs_id.toString(),
                        'embarque_id' : campos.embarque_id.toString(),
                    };
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
            });
    
            return resultado_crea;       
        }else{
            return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'No fue localizada la coordinacion, valide los parametros enviados.'};
        }
        

    }else{
        return {
            "success" : false,
            "cod_mensaje" : 1043,
            "mensaje" : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }

}

