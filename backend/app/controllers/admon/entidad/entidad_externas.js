const { recuperarCorrelativoClientesOracle, recuperarCorrlativoCTRLINV_TGU, recuperarCorrlativoCTRLINV_SAP, recuperarCorrlativoCTRLINV_GT } = require("../obtienerCorrelativoGlobal");
// const { recupera_archivo_clipper, recupera_archivo_clipper_string } = require("../sftp_archivos/gestion_sftp_clipper");
const  axios = require("axios");

async function get_info_entidad(entidad_id){

    const estructuraConsulta = azureSqlClient({E:"ENTIDAD"})
        .leftJoin({ TI: "TIPO" }, function () {
            this.on( 'TI.TIPO_ID', '=', 'E.TIPO_ID');
        })
        .leftJoin({ I: "INDUSTRIA" }, function () {
            this.on( 'I.INDUSTRIA_ID', '=', 'E.INDUSTRIA_ID');
        })
        .leftJoin({ P: "PAIS" }, function () {
            this.on( 'P.PAIS_ID', '=', 'E.PAIS_ID');
        })
        .leftJoin({ C: "CIUDAD" }, function () {
            this.on( 'C.CIUDAD_ID', '=', 'E.CIUDAD_ID');
        })
        .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
            this.on( 'ENI.ENTIDAD_ID', '=', 'E.ENTIDAD_ID');
            
        })
        .leftJoin({ IDE: "IDENTIFICACION" }, function () {
            this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID')
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'E.ESTADO_ID');
        });

        estructuraConsulta.where('E.ENTIDAD_ID',`${entidad_id}`)

        return await estructuraConsulta.select(
            "E.ENTIDAD_ID",
            "E.ENTIDAD_NOMBRE",
            "E.INDUSTRIA_ID AS COD_INDUSTRIA",
            "P.PAIS_CODIGO_2",
            "C.CIUDAD_NOMBRE AS NOMBRE_CIUDAD",
        ).first();
}

module.exports.insert_entidades_externas = async ({entidad_id}) =>{

    const info_entidad = await get_info_entidad(entidad_id)

    let response = {}

    const correlativo = await recuperarCorrelativoClientesOracle()
    const cod_cliente = Number(correlativo?.CLI_CODIGO) + 1

    const correlativo_CTRLINV_TGU = await recuperarCorrlativoCTRLINV_TGU()
    const cod_cliente_CTRLINV_TGU = Number(correlativo_CTRLINV_TGU?.CLICOD) + 1

    const correlativo_CTRLINV_SAP = await recuperarCorrlativoCTRLINV_SAP()
    let cod_cliente_CTRLINV_SAP = Number(correlativo_CTRLINV_SAP?.CLICOD) + 1

    const correlativo_CTRLINV_GT = await recuperarCorrlativoCTRLINV_GT()
    let cod_cliente_CTRLINV_GT = Number(correlativo_CTRLINV_GT?.CLICOD) + 1

    if(cod_cliente){

        // Cargar cliente - Oracle Guatemala
        await oracleClient("CROPA.CLIENTE")
        .insert({
            "CLI_CODIGO": cod_cliente,
            "CLI_NOMBRE": info_entidad.ENTIDAD_NOMBRE,
            "CLI_DIAS_CREDITO": 0,
            "CLI_FECALTA": new Date(await cropa_fecha_actual()),
            "CLI_USUALTA": "CROPA",
            "CLI_MONMAX": 0,
            "CLI_MONUTI": 0,
            "CLI_CALCIVA": "S",
            "CLI_CALCISR": "S",
            "CLI_CALCHC": "S",
            "CLI_ESTADO": "H",
            "CLI_PAIS": info_entidad.PAIS_CODIGO_2,
            "CLIIND_CODIGO": info_entidad.COD_INDUSTRIA ? info_entidad.COD_INDUSTRIA > 9 ? `${info_entidad.COD_INDUSTRIA}` : `0${info_entidad.COD_INDUSTRIA}` : null
        }).then(async () => {
            console_log("Cliente guardado - Oracle Guatemala: ", cod_cliente);
            response["Guatemala"] = {
                cod_cliente
            }
        }).catch((e) => {
            console_log("Oracle Guatemala: ", e.toString());
        });

        // Cargar cliente - CROPA EXPRESS
        await mysqlClient("CLIENTECROPAEXPRESS")
        .insert({
            "cli_codigo": cod_cliente,
            "cli_nombre": info_entidad.ENTIDAD_NOMBRE,
            "cli_dias_credito": 0,
            "cli_FechaAlta": new Date(await cropa_fecha_actual()),
            "cli_CredConta": "CON",
            "cli_ConCredito": "N",
            "cli_activo": "H",
            "Cli_PorcDesctotal": 2, 
            "cli_AsesorAsignado": 0,
            "cli_TipoDeCobro": "PE",
            "Cli_UltLineaZonaDeCobro": 1,
            "Cli_Categoria": "OTROS"

        }).then(async () => {
            console_log("Cliente guardado - CROPA EXPRESS: ", cod_cliente);
            response["CropaExpress"] = {
                cod_cliente
            }
        }).catch((e) => {
            console_log("CROPA EXPRESS: ", e.toString());
        });

        // Cargar cliente - Oracle Tegucigalpa
        await oracleClientTGU("CROPA.CLIENTE")
        .insert({
            "CLI_CODIGO": cod_cliente,
            "CLI_NOMBRE": info_entidad.ENTIDAD_NOMBRE,
            "CLI_DIAS_CREDITO": 0,
            "CLI_FECALTA": new Date(await cropa_fecha_actual()),
            "CLI_MONMAX": 0,
            "CLI_MONUTI": 0,
            "CLI_USUALTA": "CROPA",
            "CLI_PAIS": info_entidad.PAIS_CODIGO_2,
            "CLI_ESTADO": "H",
        }).then(async () => {
            console_log("Cliente guardado - Oracle Tegucigalpa: ", cod_cliente);
            response["Tegucigalpa"] = {
                cod_cliente
            }
        }).catch((e) => {
            console_log("Oracle Tegucigalpa: ",e.toString());
        });

        // Cargar cliente - Oracle CTRLINV TGU
        await oracleClientCTRLINV_TGU("CTRLINV.CLIENTES")
        .insert({
            "CLICOD": Number(cod_cliente_CTRLINV_TGU),
            "CLINOM": info_entidad.ENTIDAD_NOMBRE,
            "CLICOM": info_entidad.ENTIDAD_NOMBRE,
            "CLICON": null,
            "CLIDIR": null,
            "CLICIU": info_entidad.NOMBRE_CIUDAD,
            "CLITEL": null,
            "CLIFEC": new Date(await cropa_fecha_actual()),
            "CLIEST": "H",
            "CLIUSUARIO": "CROPA",
            "CLI_CODIGO": Number(cod_cliente),
        }).then(async () => {
            console_log("Cliente guardado - CTRLINV TGU: ", cod_cliente);
            response["CTRLINVTGU"] = {
                clicod: cod_cliente_CTRLINV_TGU,
                cod_cliente
            }
        }).catch((e) => {
            console_log("CTRLINV TGU: ",e.toString());
        });

        // Cargar cliente - Oracle San Pedro
        await oracleClientSAP("CROPA.CLIENTE")
        .insert({
            "CLI_CODIGO": cod_cliente,
            "CLI_NOMBRE": info_entidad.ENTIDAD_NOMBRE,
            "CLI_DIAS_CREDITO": 0,
            "CLI_FECALTA": new Date(await cropa_fecha_actual()),
            "CLI_MONMAX": 0,
            "CLI_MONUTI": 0,
            "CLI_USUALTA": "CROPA",
            // "CLI_PAIS": campos.cod_pais_2,
            "CLI_ESTADO": "H",
        }).then(async () => {
            console_log("Cliente guardado - Oracle San Pedro: ", cod_cliente);
            response["SanPedro"] = {
                cod_cliente
            }
        }).catch((e) => {
            console_log("Oracle San Pedro: ",e.toString());
        });

        // Cargar cliente - CTRLINV SAP
        await oracleClientCTRLINV_SAP("CTRLINV.CLIENTES")
        .insert({
            "CLICOD": Number(cod_cliente_CTRLINV_SAP),
            "CLINOM": info_entidad.ENTIDAD_NOMBRE,
            "CLICOM": info_entidad.ENTIDAD_NOMBRE,
            "CLICON": null,
            "CLIDIR": null,
            "CLITEL": null,
            "CLIFEC": null,
            "CLIEST": "H",
            "CLIUSUARIO": "CROPA",
            "CLI_CODIGO": Number(cod_cliente),
        }).then(async () => {
            console_log("Cliente guardado - CTRLINV SAP: ", cod_cliente);
            response["CTRLINVSAP"] = {
                clicod: cod_cliente_CTRLINV_SAP,
                cod_cliente
            }
        }).catch((e) => {
            console_log("CTRLINV SAP: ",e.toString());
        });
    }

    // this.insert_entidad_clipper({
    //     entidad_id: cod_cliente,
    //     entidad_nombre: espaciosVariables(info_entidad.ENTIDAD_NOMBRE),
    //     direccion: "_",
    //     zona: "_",
    //     nit: "_",
    //     centro_costo: "_",
    //     contacto_nombre: "_",
    //     telefono: "_",
    //     usuario: "CROPA",
    //     fecha_ingreso: new Date(await cropa_fecha_actual()).toLocaleDateString(),
    //     email: "_",
    //     cos_pais_2: info_entidad.PAIS_CODIGO_2
    // })

    return response
}


module.exports.insert_entidades_externas2 = async ({entidad_id}) =>{

    // campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/cambio-estado-pre-cliente`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    // const campos = { "entidad_id": entidad_id }

    const resultado_peticion = await axios.post(url_servicio, {entidad_id}, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.replicar_cliente_manifiesto = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/crear-cliente-manifiesto-oracle`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    // const campos = { "entidad_id": entidad_id }

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.replicar_estado_cliente_oracle = async(campos) => {
        campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/estado-cliente-oracle`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    // const campos = { "entidad_id": entidad_id }

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.replicar_monedafel_oracle = async(campos) => {

    campos.usuario_id = global.usuario.USUARIO_ID;

    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/saveClienteMonedaFel`;

    const config = {
        headers: { 'Content-Type': 'application/json' }
    }

    console.log(campos, 'campos');

    const resultado_peticion = await axios.post(url_servicio,
        { params: { ...campos } },
        config
    )
    .then(async response =>{
        console.log("Respuesta de peticion api:", url_servicio);
        console.log(JSON.stringify(response.data));
        return(response.data)
    })
    .catch(async error => {
        console.log('Error al realizar la peticion de la api', url_servicio, error);
        return { success: false, cod_mensaje:`Error al consumir servicio api. ${url_servicio}`, error: error }
    })

    return resultado_peticion

}


module.exports.eliminar_monedafel_oracle = async(campos) => {

    campos.usuario_id = global.usuario.USUARIO_ID;

    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/deleteClienteMonedaFel`;

    const config = {
        headers: { 'Content-Type': 'application/json' }
    }

    console.log(campos, 'campos');

    const resultado_peticion = await axios.delete(url_servicio,
        { params: { ...campos } },
        config
    )
    .then(async response =>{
        console.log("Respuesta de peticion api:", url_servicio);
        console.log(JSON.stringify(response.data));
        return(response.data)
    })
    .catch(async error => {
        console.log('Error al realizar la peticion de la api', url_servicio, error);
        return { success: false, cod_mensaje:`Error al consumir servicio api. ${url_servicio}`, error: error }
    })

    return resultado_peticion

}

module.exports.insert_contactos_externos = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/inserta-contacto-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.update_contactos_externos = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/actualizar-contacto-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.delete_contactos_externos = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/eliminar-contacto-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.insert_direccion_externa = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/inserta-direccion-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.update_direccion_externa = async (campos) => {
    console_log("ingresa a consumir servicio api actualizar direcciones");
    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/actualizar-direccion-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    console_log("finaliza a consumo servicio api actualizar direcciones");
    return resultado_peticion;
    
}

module.exports.delete_direccion_externa = async (campos) => {
    console_log("ingresa a consumir servicio api actualizar direcciones");
    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/eliminar-direccion-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    console_log("finaliza a consumo servicio api actualizar direcciones");
    return resultado_peticion;
    
}


module.exports.listar_direccion_externa = async (campos) => {
    
    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/lista-cliente-dire`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        },
        params: campos
    };

    const resultado_peticion = await axios.get(url_servicio, config)
    .then(async response => {
        // console_log("Respuesta de peticion api:" , url_servicio );
        // console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
    
}

module.exports.eliminar_direccionkb_oracle = async(campos) => {

    campos.usuario_id = global.usuario.USUARIO_ID;

    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/elimia-cliente-dire`;

    const config = {
        headers: { 'Content-Type': 'application/json' }
    }

    console.log(campos, 'campos');

    const resultado_peticion = await axios.delete(url_servicio,
        { params: { ...campos } },
        config
    )
    .then(async response =>{
        // console.log("Respuesta de peticion api:", url_servicio);
        // console.log(JSON.stringify(response.data));
        return(response.data)
    })
    .catch(async error => {
        console.log('Error al realizar la peticion de la api', url_servicio, error);
        return { success: false, cod_mensaje:`Error al consumir servicio api. ${url_servicio}`, error: error }
    })

    return resultado_peticion

}

module.exports.insert_identificacion_externa = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/inserta-identificacion-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.delete_identificacion_externa = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/eliminar-identificacion-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.insert_nombre_externa = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/inserta-nombre-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.update_nombre_externa = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/actualizar-nombre-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.delete_nombre_externa = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/eliminar-nombre-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.insert_credito_externa = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/inserta-diascre-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.insert_entidad_clipper = async (campos) =>{

    // let newString = "19344 DISERI_INDUSTRIAL,_SOCIEDAD_ANÓNIMA Calzada_Atanasio_Tuzl_22-00,_Centro_Empresarial_El_Cortijo_2,_Bodega_221_Zona_12 12 11746417-1 T _ _ XZAPATA 06/02/2025 _ DISERI_INDUSTRIAL,_SOCIEDAD_ANÓNIMA GT"

    let newString = `${campos.entidad_id} _ _ _ _ `

    console.log(global.usuario)
    return  {'success' : true, 
        "cod_mensaje" : 1041};

    // let clientes_old = await append_archivo_clipper("")
    // console.log(clientes_old)

    sftpClipper_.appendFile("/clientes", "/clientes/clientes.txt", newString, separator="\n")


    return {'success' : true, 
        "cod_mensaje" : 1041};
}

module.exports.listar_actividad_cli_sv_oracle = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/listar-actividad-eco-cli-sv`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        //console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.actualiza_actividad_cli_sv_oracle = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/actualizar-actividad-eco-cli-sv`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        //console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.replicar_en_oracle = async (campos) => {
    if('entidad_id' in campos){
        campos.usuario_id = global.usuario.USUARIO_ID;    
        //url del servicio; se concatena la api a consultar
        const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/replicar-en-otras-dbs-oracle`;

        //confir basica de la peticion
        const config = {
            headers: {
                'Content-Type': 'application/json',
            }
        };

        const resultado_peticion = await axios.post(url_servicio, campos, config)
        .then(async response => {
            console_log("Respuesta de peticion api:" , url_servicio );
            console_log(JSON.stringify(response.data));            

            return {'success' : true,
                    "cod_mensaje" : 1041,
                    'mensaje' : 'Actualizacion aplicada correctamente' ,
                    'respuesta_api' : response.data.data
                };
        })
        .catch(async error => {                            
            console.error('Error al realizar la petición de la api :', url_servicio , error);
                return {'success' : false,"cod_mensaje" : 1042, 'mensaje' : `Error al consumir servicio api. ${url_servicio}` , 'error' : error.toString()};
        })

        return resultado_peticion;

    }else{
        return {'success': false, "cod_mensaje" : 1043,'mensaje' : 'Faltan parametros, verifique'};
    }
}

module.exports.reporte_emb_cliente_expo_oracle = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/reporte-emb-cliente-expo-oracle`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        //console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.reporte_contenedores_cliente = async (campos) =>{

    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/data-contenedores`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        //console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}

module.exports.actualizar_nombre_comercial_ctrlinv = async(campos) => {
    campos.usuario_id = global.usuario.USUARIO_ID;
    
    //url del servicio; se concatena la api a consultar
    const url_servicio = `${process.env.URL_NODE_CLIENTE}/api/azureapp/actualizar-nombre-comercial-entidad`;

    //confir basica de la peticion
    const config = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    const resultado_peticion = await axios.post(url_servicio, campos, config)
    .then(async response => {
        console_log("Respuesta de peticion api:" , url_servicio );
        console_log(JSON.stringify(response.data));
        return (response.data.data);
    })
    .catch(async error => {                            
        console.error('Error al realizar la petición de la api :', url_servicio , error);
            return {'success' : false,"cod_mensaje" : 1060, 'mensaje' : `Error al consumir servicio api. ${url_servicio}`};
    })

    return resultado_peticion;
}


function espaciosVariables(string){
    // Remplaza whitespaces con "_" 
    return string.replace(/\s+/g, "_");
}