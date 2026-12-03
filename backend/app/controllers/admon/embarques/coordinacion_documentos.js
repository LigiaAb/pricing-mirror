const { GenerarPdfEtiqueta } = require("./pdfEtiquetaExpo");

module.exports.listar_coordinacion_documentos = async (campos) => {
    if(('embarque_id' in campos)){
        const estructuraConsulta = azureSqlClient({COD:"COORDINACION_DOCUMENTOS"})
        .leftJoin({ CO: "COORDINACION" }, function () {
                this.on( 'CO.EMBARQUE_ID', '=', 'COD.EMBARQUE_ID');
        })
        .leftJoin({ COL: "COORDINACION_LEGS" }, function () {
                this.on( 'COL.EMB_LEGS_ID', '=', 'COD.EMB_LEGS_ID');
        })
        .leftJoin({ TIPCA: "TIPO" }, function () {
                this.on( 'TIPCA.TIPO_ID', '=', 'COD.TIPO_ID_DOCUMENTO');
        })
        .leftJoin({ ESTCO: "ESTADO" }, function () {
            this.on( 'ESTCO.ESTADO_ID', '=', 'COD.ESTADO_ID');
        })
        .leftJoin({ USUA: "USUARIO" }, function () {
                this.on( 'USUA.USUARIO_ID', '=', 'COD.USUARIO_ID_CARGA');
        })

        estructuraConsulta.where("COD.EMBARQUE_ID", campos.embarque_id)

        if('emb_legs_id' in campos){
            estructuraConsulta.where("COD.EMB_LEGS_ID", campos.emb_legs_id)
        }

        const data = await estructuraConsulta.select(
            "COD.DOCUMENTO_ID_COORD",
            "COD.EMBARQUE_ID",
            "CO.ID_FILE as COD_FILE",
            "COD.EMB_LEGS_ID",
            "COD.TIPO_ID_DOCUMENTO",
            "TIPCA.TIPO_DESCRIPCION",            
            "COD.URL_ARCHIVO",
            "COD.DESCRIPCION",
            "COD.FECHA_CARGA",
            "COD.ESTADO_ID",
            "ESTCO.ESTADO_DESCRIPCION",
            "COD.USUARIO_ID_CARGA",
            "USUA.USUARIO_CORREO AS USUARIO_CREA",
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

module.exports.crea_coordinacion_documentos = async (campos) => {
    if(('embarque_id' in campos) && ('cod_tipo_documento' in campos) 
        && ('url_archivo' in campos) && ('descripcion' in campos)  && ('estado_cod' in campos)){
        const resultado = await azureSqlClient("COORDINACION_DOCUMENTOS")
        .insert({
            EMBARQUE_ID             : campos.embarque_id,
            EMB_LEGS_ID             : 'emb_legs_id' in campos ? campos.emb_legs_id : null,
            TIPO_ID_DOCUMENTO       : campos.cod_tipo_documento,
            UBICACION               : campos.ubicacion,
            URL_ARCHIVO             : campos.url_archivo,
            DESCRIPCION             : campos.descripcion,
            FECHA_CARGA             : await cropa_fecha_hora_actual(),
            ESTADO_ID               : campos.estado_cod,   
            USUARIO_ID_CARGA        : global.usuario.USUARIO_ID
        })
        .returning("DOCUMENTO_ID_COORD")
         .then(async (id_carga_emb) => {
            console.log('Documento coordinacion agregado' , id_carga_emb);            
            return {'success' : true,
                    "cod_mensaje" : 1041,
                    'mensaje' : 'Documento Coordinacion agregado correctamente' ,
                    'documento_id_coord' : id_carga_emb[0]["DOCUMENTO_ID_COORD"].toString(),                    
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

module.exports.actualiza_coordinacion_documentos = async (campos) => {
    if(('documento_id_coord' in campos) && ('embarque_id' in campos) && ('cod_tipo_documento' in campos)
        && ('url_archivo' in campos) && ('descripcion' in campos)  && ('estado_cod' in campos)){
        
        const fila_consulta = await azureSqlClient("COORDINACION_DOCUMENTOS")
        .where("DOCUMENTO_ID_COORD" , campos.documento_id_coord)
        .first();

        if(fila_consulta){
            const resultado = await azureSqlClient("COORDINACION_DOCUMENTOS")
            .where("DOCUMENTO_ID_COORD" , campos.documento_id_coord)
            .update({                
                EMB_LEGS_ID             : 'emb_legs_id' in campos ? campos.emb_legs_id : null,
                TIPO_ID_DOCUMENTO       : campos.cod_tipo_documento,
                UBICACION               : campos.ubicacion,
                URL_ARCHIVO             : campos.url_archivo,
                DESCRIPCION             : campos.descripcion,
                FECHA_CARGA             : await cropa_fecha_hora_actual(),
                ESTADO_ID               : campos.estado_cod,                   
            })            
             .then(async (id_carga_emb) => {
                console.log('Documento coordinacion actualizado' , id_carga_emb);            
                return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Documento Coordinacion actualizado correctamente' ,
                        'documento_id_coord' : campos.documento_id_coord.toString(),                    
                    };
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
            });
    
            return resultado;
        }else{
            return {
            'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Fila no localizada, validar'
        }
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.eliminar_coordinacion_documentos = async (campos) => {
    if(('documento_id_coord' in campos) ){
        
        const fila_consulta = await azureSqlClient("COORDINACION_DOCUMENTOS")
        .where("DOCUMENTO_ID_COORD" , campos.documento_id_coord)
        .first();

        if(fila_consulta){
            const resultado = await azureSqlClient("COORDINACION_DOCUMENTOS")
            .where("DOCUMENTO_ID_COORD" , campos.documento_id_coord)
            .del()          
             .then(async (id_carga_emb) => {
                console.log('Documento coordinacion eliminado' , id_carga_emb);            
                return {'success' : true,
                        "cod_mensaje" : 1051,
                        'mensaje' : 'Documento Coordinacion eliminado correctamente' ,                        
                    };
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1052,"error" : e.toString()};
            });
    
            return resultado;
        }else{
            return {
            'success' : false,"cod_mensaje" : 1058, 'mensaje' : 'Fila no localizada, validar'
        }
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1058, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

//-----------------------------------------------------------------------

module.exports.listar_coordinacion_etiquetas = async (campos) => {
    const estructuraConsulta = azureSqlClient({CO:"COORDINACION"}) 
    .leftJoin({ CGA: "COORDINACION_GUIA_ASIGNADA" }, function () {
            this.on( 'CGA.EMBARQUE_ID', '=', 'CO.EMBARQUE_ID');
    })
    .leftJoin({ PO: "PAIS" }, function () {
        this.on( 'PO.PAIS_ID', '=', 'CO.PAIS_ID_ORIGEN');
    })
    .leftJoin({ PD: "PAIS" }, function () {
        this.on( 'PD.PAIS_ID', '=', 'CO.PAIS_ID_DESTINO');
    })
    .leftJoin({ CC: "COORDINACION_CARGA" }, function () {
        this.on( 'CC.EMBARQUE_ID', '=', 'CO.EMBARQUE_ID');
    })
    
    if('embarque_id' in campos){
        estructuraConsulta.where("CO.EMBARQUE_ID", campos.embarque_id)
    }
    if('correlativo_guia' in campos){
        estructuraConsulta.where("CGA.CORRELATIVO_GUIA", campos.correlativo_guia)
    }

    const data = await estructuraConsulta.select(
        "CO.EMBARQUE_ID",
        "CGA.CORRELATIVO_GUIA",
        "CGA.CORRELATIVO_GUIA_MASTER",
        "PO.PAIS_ID AS PAIS_ID_ORIGEN",
        "PO.PAIS_CODIGO AS PAIS_CODIGO_ORIGEN",
        "PD.PAIS_ID AS PAIS_ID_DESTINO",
        "PD.PAIS_CODIGO AS PAIS_CODIGO_DESTINO",
        "CC.BULTOS",
        azureSqlClient.raw("NULL AS JSON_QR")
    );

    return data
}

module.exports.generar_etiquetas = async(campos) => {
    if(!('embarque_id' in campos)){
        return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }

    const etiquetas = await azureSqlClient({CO:"COORDINACION"}) 
    .leftJoin({ CGA: "COORDINACION_GUIA_ASIGNADA" }, function () {
        this.on( 'CGA.EMBARQUE_ID', '=', 'CO.EMBARQUE_ID');
    })
    .leftJoin({ PEO: "PUNTO_ENLACE_IDENTIFICACION" }, function () {
        this.on( 'PEO.PUNTOENLACE_ID', '=', 'CO.PUNTOENLACE_ID_ORIGEN')
        .onIn('PEO.TIPO_ID', [78, 80, 112])
    })
    .leftJoin({ PED: "PUNTO_ENLACE_IDENTIFICACION" }, function () {
        this.on( 'PED.PUNTOENLACE_ID', '=', 'CO.PUNTOENLACE_ID_DESTINO')
        .onIn('PED.TIPO_ID', [78, 80, 112])
    })
    .leftJoin({ CC: "COORDINACION_CARGA" }, function () {
        this.on( 'CC.EMBARQUE_ID', '=', 'CO.EMBARQUE_ID');
    })
    .leftJoin({ ENTCON: "ENTIDAD" }, function () {
        this.on( 'ENTCON.ENTIDAD_ID', '=', 'CO.ENTIDAD_ID_CONSIGNATARIO');
    })
    .where("CO.EMBARQUE_ID", campos.embarque_id)
    .select(
        "CO.EMBARQUE_ID",
        "CO.ID_FILE",
        "CO.TIPO_ID_EMBARQUE AS TIPO_TRANSPORTE",
        "CGA.CORRELATIVO_GUIA",
        "CGA.CORRELATIVO_GUIA_MASTER",
        "PEO.PEIDENTFICACION_CODIGO AS CODIGO_ORIGEN",
        "PED.PEIDENTFICACION_CODIGO AS CODIGO_DESTINO",
        "CO.ENTIDAD_ID_CLI",
        "CO.ENTIDAD_ID_CONSIGNATARIO",
        "ENTCON.ENTIDAD_NOMBRE AS ENTIDAD_CONSIG_NOMBRE",
        "CC.BULTOS",
    );

    if(etiquetas.length <= 0){
        return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'No existen cargas validas para este embarque'
        }
    }

    const base = etiquetas[0]
    const total_piezas = etiquetas.reduce((total, etiqueta) => total + etiqueta["BULTOS"], 0)
    let { inicio, final } = validarRangos(campos.inicio, campos.final, total_piezas)

    const pdfData = {
        entidad_id: base["ENTIDAD_ID_CLI"],
        embarque_id: base["EMBARQUE_ID"],
        embarque_id_file: base["ID_FILE"],
        horizontal: false,
        tipoTransporte: base["TIPO_TRANSPORTE"] == 49 ? 1 : base["TIPO_TRANSPORTE"] == 50 ? 2 : 3,
        codGuiaMaster: base["CORRELATIVO_GUIA_MASTER"],
        codGuia: base["CORRELATIVO_GUIA"],
        codOrigen: base["CODIGO_ORIGEN"],
        codDestino: base["CODIGO_DESTINO"],
        consignatario: base["ENTIDAD_CONSIG_NOMBRE"],
        total_piezas, inicio, final,
    }

    let ruta = ""
    try {
        ruta = await GenerarPdfEtiqueta({ 
            pdfData, guardarSFTP: true, copiaLocal: false 
        })
    } catch(e){
        console_log(e.toString());
        return { success: false, cod_mensaje: 1042, error: e.toString() };
    }

    if(!ruta){
        return {"success" : false, "cod_mensaje" : 1042, "error" : "Error al guardar el archivo."};
    }

    const resultado = await azureSqlClient("COORDINACION_DOCUMENTOS")
        .insert({
            EMBARQUE_ID             : campos.embarque_id,
            TIPO_ID_DOCUMENTO       : 370,
            UBICACION               : "coordinaciones",
            URL_ARCHIVO             : ruta,
            FECHA_CARGA             : await cropa_fecha_hora_actual(),
            ESTADO_ID               : 1,   
            USUARIO_ID_CARGA        : global.usuario.USUARIO_ID
        })
        .returning("DOCUMENTO_ID_COORD")
            .then(async (id_carga_emb) => {
            console.log('Documento coordinacion agregado' , id_carga_emb);            
            return {
                success: true,
                cod_mensaje: 1041,
                mensaje: 'Documento generado',
                url_documento: ruta,
                'documento_id_coord' : id_carga_emb[0]["DOCUMENTO_ID_COORD"].toString(),         
            }
        }).catch((e) => {
            console_log(e.toString());
            return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
        });

    return resultado
}

module.exports.recuperar_etiquetas_oracle = async () => { 
    const  axios = require("axios");

    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/recuperar-etiquetas`;

     const config = {
            headers: {
                'Content-Type': 'application/json',
            }
        };

     const resultado_peticion = await axios.get(url_servicio, {}, config)
        .then(async response => {
            console_log("Respuesta de peticion de la api");
            // console_log(JSON.stringify(response.data));
            return (response.data.data);
        })
        .catch(async error => {                            
            console.error('Error al realizar la petición de la api :', url_servicio , error);
             return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
        })

    return resultado_peticion;
}

module.exports.generar_etiquetas_oracle = async(campos) => {
    if(('etiq_hawb' in campos) && ('etiq_mawb' in campos) && ('etiq_destino' in campos) && ('etiq_origen' in campos) && ('etiq_bultos' in campos) && ('etiq_csgnee' in campos)
        && ('inicio' in campos) && ('final' in campos)
    ){

        console.log(campos)

        const total_piezas = campos.etiq_bultos
        let { inicio, final } = validarRangos(campos.inicio, campos.final, total_piezas)

        const pdfData = {
            horizontal: false,
            codGuiaMaster: campos.etiq_mawb.trim(),
            codGuia: campos.etiq_hawb.trim(),
            codOrigen: campos.etiq_origen.trim(),
            codDestino: campos.etiq_destino.trim(),
            consignatario: campos.etiq_csgnee.trim(),
            total_piezas, inicio, final,
            tipoTransporte: 1
        }

        let ruta = ""
        try {
            ruta = await GenerarPdfEtiqueta({ 
                pdfData, guardarSFTP: true, copiaLocal: false 
            })
        } catch(e){
            console_log(e.toString());
            return { success: false, cod_mensaje: 1042, error: e.toString() };
        }

        if(!ruta){
            return {"success" : false, "cod_mensaje" : 1042, "error" : "Error al guardar el archivo."};
        }

        return {
            success: true,
            cod_mensaje: 1041,
            mensaje: 'Documento generado',
            url_documento: ruta,      
        }
    }

    return {
        'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
    }
}

function validarRangos(inicio, final, total) {
  let inicio_ = inicio, final_ = final;
  if (inicio_ <= 0) inicio_ = 1;
  if (inicio_ > total) inicio_ = total;
  if (inicio_ > final_) inicio_ = final_;
  if (final_ < inicio_) final_ = inicio_;
  if (final_ > total) final_ = total;
  return { inicio: inicio_, final: final_ };
}

//-----------------------------------------------------------------------

module.exports.listar_coordinacion_documentos_publico = async (campos) => {
    if(!!campos.token){
        try {
            const payload = require('jsonwebtoken').verify(campos.token, process.env.CLAVE_TOKEN_PUBLICO);
            if(!payload.embarque_id){
                throw Error('Datos del token invalidos')
            }
            campos.embarque_id = payload.embarque_id
        } catch (error) {
            console_log(error.message)
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : error.message};
        }
    }

    const { embarque_id } = campos

    if(!embarque_id) return {}

    const estructuraConsulta = azureSqlClient({COD:"COORDINACION_DOCUMENTOS"})
    .leftJoin({ CO: "COORDINACION" }, function () {
            this.on( 'CO.EMBARQUE_ID', '=', 'COD.EMBARQUE_ID');
    })
    .leftJoin({ COL: "COORDINACION_LEGS" }, function () {
            this.on( 'COL.EMB_LEGS_ID', '=', 'COD.EMB_LEGS_ID');
    })
    .leftJoin({ TIPCA: "TIPO" }, function () {
            this.on( 'TIPCA.TIPO_ID', '=', 'COD.TIPO_ID_DOCUMENTO');
    })
    .leftJoin({ ESTCO: "ESTADO" }, function () {
        this.on( 'ESTCO.ESTADO_ID', '=', 'COD.ESTADO_ID');
    })
    .leftJoin({ USUA: "USUARIO" }, function () {
            this.on( 'USUA.USUARIO_ID', '=', 'COD.USUARIO_ID_CARGA');
    })
    .where("COD.EMBARQUE_ID", embarque_id)

    if('emb_legs_id' in campos){
        estructuraConsulta.where("COD.EMB_LEGS_ID", campos.emb_legs_id)
    }

    const data = await estructuraConsulta.select(
        "COD.DOCUMENTO_ID_COORD",
        "COD.EMBARQUE_ID",
        "CO.ID_FILE as COD_FILE",
        "COD.EMB_LEGS_ID",
        "COD.TIPO_ID_DOCUMENTO",
        "TIPCA.TIPO_DESCRIPCION",            
        "COD.URL_ARCHIVO",
        "COD.DESCRIPCION",
        "COD.FECHA_CARGA",
        "COD.ESTADO_ID",
        "ESTCO.ESTADO_DESCRIPCION",
        "COD.USUARIO_ID_CARGA",
        "USUA.USUARIO_CORREO AS USUARIO_CREA",
    );
    return data
}