const { getlista_cotizacion_cabecera } = require("../../cotizaciones/cotizacion_cabecera");
const { insertar_notificacion_correo_transaccion } = require("../notificaciones/notificacion_correo");
const { notificaciones_embarques_habilitadas } = require("./notificaciones_embarques");
const { generar_html_cts } = require("../notificaciones/plantilla_html_cts");
const { convertirStringaBase64, versionApp_activa } = require("../usuario/usuarios");
const dayjs = require('dayjs');
const jwt = require('jsonwebtoken');
const { generar_html_enlace_actualizado } = require("../notificaciones/plantilla_html_enlace_actualizado");

const validateEmail = (email) => {
  return String(email)
    .toLowerCase()
    .match(
      /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|.(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    );
};

async function generaTokenUsuario(user) {
  const payload = { cod_usuario: user.USUARIO_ID };
  const token = jwt.sign(payload, process.env.CLAVE_CREA_TOKEN, { expiresIn: '6h' });
  return token;
}

async function generaTokenPublico(payload) {
  const token = jwt.sign(payload, process.env.CLAVE_TOKEN_PUBLICO, { expiresIn: '3d' });
  return token;
}

module.exports.crea_link_carta_instrucciones = async (campos) => {
    if('entidad_id' in campos && 'cod_cotizacion_cabecera' in campos
         && 'cod_modulo' in campos
         && 'json_data' in campos 
         && 'cod_cc' in campos 
         && 'cod_empresa' in campos && 'url_front' in campos
        ){
        //recuperar fila de la cotizacion
        const cotizacion = await getlista_cotizacion_cabecera({cod_cotizacion_cabecera : campos.cod_cotizacion_cabecera});

        if(cotizacion.length>0){
            const fila_cotizacion = cotizacion[0];
            console_log("fila de cotizacion");
            console_log(fila_cotizacion);

            

            //crear token para cliente, con usuario que lo solicita
            const token_asignado = await generaTokenUsuario({USUARIO_ID : 99999});
            const now = dayjs().tz('America/Guatemala');
            const fechahoy = await cropa_fecha_hora_actual();
            const future = now.add(6, 'hours');
            const formattedDate = future.format('YYYY-MM-DD HH:mm:ss');

            //validar si ya existe un link para el cliente
            const fila_link_carta = await azureSqlClient("LINK_PUBLICO")
                                    .where({
                                        LLAVE : campos.cod_cotizacion_cabecera,
                                        CENCOS_ID : campos.cod_cc,
                                        EMPRESA_ID : campos.cod_empresa,
                                        MODULO_ID : campos.cod_modulo,
                                    })
                                    .first();

            let token_usuari = {
                USUARIO_TOKEN : token_asignado.toString(),
                USUARIO_ID : 99999,
                FECHA_CREACION : fechahoy.toString(),
                FECHA_EXPIRA: formattedDate.toString() 
            }
            await azureSqlClient("TOKEN_GENERADOS").insert(token_usuari);

            // El enlace va por correo al cliente: siempre el front de este ambiente, nunca un valor del cliente.
            const url_enviada = process.env.URL_FRONT;

            //url que interactura
            const url_interactua = `${url_enviada}${campos.url_front}`;
            let id_link_publico = 0;
            let mensaje_retorna = '';
            if(fila_link_carta){
                if(fila_link_carta.ESTADO_ID==1){
                    id_link_publico = fila_link_carta.LINK_ID;
                    await azureSqlClient("LINK_PUBLICO")
                    .where({
                        LLAVE : campos.cod_cotizacion_cabecera,
                        CENCOS_ID : campos.cod_cc,
                        EMPRESA_ID : campos.cod_empresa,
                        MODULO_ID : campos.cod_modulo,   
                    })
                    .update({
                        URL_INTERACTUA : url_interactua,
                        TOKEN_ASIGNADO : token_asignado.toString(),
                        EXPIRA_TOKEN : formattedDate,
                        JSON_INTERACCION : 'json_data' in campos ? JSON.stringify(campos.json_data) : {},
                        
                    })
                    .then(async (response) => {
                        console_log("Link actualizado");
                        mensaje_retorna = 'Link publico actualizado';
                        await this.crea_seguimiento_carta_instrucciones({
                            cod_cc : campos.cod_cc,
                            cod_empresa :  campos.cod_empresa,
                            cod_estado : 1,
                            cod_cotizacion_cabecera : campos.cod_cotizacion_cabecera,
                            cod_usuario  : global.usuario.USUARIO_ID
                        });
                    })
                    .catch(e => {
                        console_log(e);
                    })

                }else{
                    return { success : false, mensaje : "La gestion ya culmino de manera satisfactoria, no puedes realizar algun otro cambio" ,"cod_mensaje" : 1048};
                }
            }else{
                //registrar data en link publico    
                id_link_publico = 0;        
                await azureSqlClient("LINK_PUBLICO")
                .insert({
                    LLAVE : campos.cod_cotizacion_cabecera,
                    CENCOS_ID : campos.cod_cc,
                    EMPRESA_ID : campos.cod_empresa,
                    MODULO_ID : campos.cod_modulo,
                    FECHA_REGISTRO : await cropa_fecha_hora_actual(),
                    URL_INTERACTUA : url_interactua,
                    TOKEN_ASIGNADO : token_asignado.toString(),
                    EXPIRA_TOKEN : formattedDate,
                    USUARIO_ID_CREA : global.usuario.USUARIO_ID,
                    ESTADO_ID : 1,
                    JSON_INTERACCION : 'json_data' in campos ? JSON.stringify(campos.json_data) : {},
                    ESTADO_ID_SEGUIIMIENTO : 1
    
                })
                .returning("LINK_ID")
                .then(async (fila_link_publico) => {
                    id_link_publico = fila_link_publico[0]['LINK_ID'];
                  console_log("Link publico agregado");
                  mensaje_retorna = 'Link publico agregado';
                  await this.crea_seguimiento_carta_instrucciones({
                     cod_cc : campos.cod_cc,
                     cod_empresa :  campos.cod_empresa,
                     cod_estado : 1,
                     cod_cotizacion_cabecera : campos.cod_cotizacion_cabecera,
                     cod_usuario  : global.usuario.USUARIO_ID
                  });
                })
                .catch(e => {
                    console_log(e);
                })
            }

            //recuperar version app
            const appversion = await versionApp_activa();
            const version_app = appversion.APP_VERSION;

            //construir json y base64
            const json_envia_url = {
                data_cotizacion : JSON.stringify(fila_cotizacion),
                token_interaccion : token_asignado,
                cod_link_publico : id_link_publico,
                version_app : version_app
            };            

            const base_64_data = await convertirStringaBase64({valorcom : JSON.stringify(json_envia_url)});
            
            //registrar el token asignado al cliente
            return {
                success : true,
                mensaje : mensaje_retorna,
                cod_link_publico : id_link_publico,
                json_data : JSON.stringify(campos.json_data),
                url_cliente: `${url_interactua}?cli_inf=${base_64_data.base64}`
            };
        }else{
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Cotizacion no localizada'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan atributos requeridos, valida la documentacion'};
    }
}

/** Link de la carta para el guardado privado: cod_link_publico o la fila de la cotizacion (#533). */
async function link_id_privado(campos) {
    if (campos.cod_link_publico) return campos.cod_link_publico;
    if (!campos.cod_cotizacion_cabecera) return null;
    const filtro = { LLAVE : campos.cod_cotizacion_cabecera };
    if (campos.cod_cc) filtro.CENCOS_ID = campos.cod_cc;
    if (campos.cod_empresa) filtro.EMPRESA_ID = campos.cod_empresa;
    if (campos.cod_modulo) filtro.MODULO_ID = campos.cod_modulo;
    const fila = await azureSqlClient("LINK_PUBLICO").where(filtro).select("LINK_ID").first();
    return fila ? fila.LINK_ID : null;
}

/**
 * Empresa a facturar elegida en la carta (Facturacion, #641): `carta_facturacion.cliente.entidad_id`
 * del json del usuario pasa a `JSON_ATRIBUTOS_OPCIONALES.entidad_id_facturacion` de la coordinacion
 * de la cotizacion del link (`LLAVE`). Conserva las demas claves del json. Sin empresa elegida no
 * cambia nada (vacia = el cliente de la coordinacion). Un error no detiene el guardado de la carta.
 */
async function guardar_empresa_facturacion(link_id, json_data_usuario) {
    try {
        const lista = json_data_usuario?.json_data?.["lista-coordinacion"];
        const entidad_id = lista?.carta_facturacion?.cliente?.entidad_id;
        if (entidad_id === undefined || entidad_id === null || `${entidad_id}`.trim() === "") return;
        const link = await azureSqlClient("LINK_PUBLICO")
            .where("LINK_ID", link_id)
            .select("LLAVE")
            .first();
        if (!link || !link.LLAVE) return;
        const coordinaciones = await azureSqlClient("COORDINACION")
            .where("COTIZACIONCABECERA_ID", link.LLAVE)
            .select("EMBARQUE_ID", "JSON_ATRIBUTOS_OPCIONALES");
        const valor = Number(entidad_id) || entidad_id;
        for (const coordinacion of coordinaciones) {
            let json = {};
            try {
                json = JSON.parse(coordinacion.JSON_ATRIBUTOS_OPCIONALES || "{}");
            } catch (error) {
                json = {};
            }
            if (!json || typeof json !== "object" || Array.isArray(json)) json = {};
            if (`${json.entidad_id_facturacion ?? ""}` === `${valor}`) continue;
            json.entidad_id_facturacion = valor;
            await azureSqlClient("COORDINACION")
                .where("EMBARQUE_ID", coordinacion.EMBARQUE_ID)
                .update({ JSON_ATRIBUTOS_OPCIONALES: JSON.stringify(json) });
            console_log("Empresa a facturar actualizada", coordinacion.EMBARQUE_ID, valor);
        }
    } catch (error) {
        console_log("Error al guardar la empresa a facturar");
        console_log(error);
    }
}

module.exports.actualiza_json_carta_instrucciones = async (campos, accesoPublico, opciones = {}) => {
    if('json_data' in campos){
        //const cod_llave = global.data_publica.LLAVE;
        // Privado (operador, #533): no usar global.data_publica (lo deja el ultimo request
        // publico del proceso y apunta al link de otro cliente). La fila sale de
        // cod_link_publico o, si no viene, de la cotizacion (como fila-carta-instrucciones).
        const link_id = accesoPublico
            ? accesoPublico.LINK_ID
            : opciones.privado
                ? await link_id_privado(campos)
                : (global.data_publica ? global.data_publica.LINK_ID : campos.cod_link_publico);
        if(!link_id){
            return {'success' : false, "cod_mensaje" : 1055, 'mensaje' : 'Carta de instrucciones no localizada'};
        }
        const now = await cropa_fecha_hora_actual();
        
        const resultado = await azureSqlClient("LINK_PUBLICO")
        .where('LINK_ID', link_id)
        .update({
          JSON_INTERACCION      : JSON.stringify(campos.json_data),
          JSON_USUARIO          : JSON.stringify(campos.json_data_usuario),
          ESTADO_ID             : campos.cod_estado,
          ULTIMA_INTERACCION    : now
        })
        .then(async () => {
          console_log("Json actualizado", link_id);
          return {
                'success' : true,
                "cod_mensaje" : 1031,
                'mensaje' : 'Json actualizado correctamente',
                'link_id' : link_id
            };
            
        })
        .catch(e => {
          console_log("Error al actualizar en link publico");
          console_log(e);
          return {"success" : false, "cod_mensaje" : 1032,  "error" : e.toString()};
        });

        if(resultado.success){
            await guardar_empresa_facturacion(link_id, campos.json_data_usuario);
        }

        if(campos.cod_estado == 83){
            await notificacion_carta_instrucciones_cts(link_id)
        }

        return resultado;

    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.retorna_json_carta_instrucciones = async (campos) => {
    if('cod_cotizacion_cabecera' in campos
         && 'cod_modulo' in campos        
         && 'cod_cc' in campos 
         && 'cod_empresa' in campos)
    {
        const fila_json = await azureSqlClient("LINK_PUBLICO")
                        .where({
                            LLAVE : campos.cod_cotizacion_cabecera,
                            CENCOS_ID : campos.cod_cc,
                            EMPRESA_ID : campos.cod_empresa,
                            MODULO_ID : campos.cod_modulo,
                        })
                        .first();
        if(fila_json){
            return { success : true, mensaje : "fila recuperada" , 
                data : fila_json.JSON_INTERACCION , cod_link_publico : fila_json.LINK_ID, json_data_usuario: fila_json.JSON_USUARIO, cod_estado: fila_json.ESTADO_ID
            };
        }else{
            return { success : false , mensaje : "Fila no localizada" , "cod_mensaje" : 1055 };
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.retorna_json_carta_instrucciones_publica = async (campos, accesoPublico, tokenPublico) => {
    if (!accesoPublico?.LINK_ID || !tokenPublico?.embarque_id ||
        Number(campos.embarque_id) !== Number(tokenPublico.embarque_id)) {
        return { success: false, cod_mensaje: 1003, mensaje: 'El embarque no corresponde al enlace público' };
    }

    const fila = await azureSqlClient('LINK_PUBLICO')
        .where({ LINK_ID: accesoPublico.LINK_ID })
        .first();

    if (!fila) {
        return { success: false, cod_mensaje: 1055, mensaje: 'Fila no localizada' };
    }

    return {
        success: true,
        mensaje: 'fila recuperada',
        data: fila.JSON_INTERACCION,
        cod_link_publico: fila.LINK_ID,
        json_data_usuario: fila.JSON_USUARIO,
        cod_estado: fila.ESTADO_ID,
    };
};

module.exports.crea_seguimiento_carta_instrucciones = async (campos) => {

    const resultado_query = await azureSqlClient("COTIZACION_SEGUIMIENTO_CARTA_INSTRUCCION")
        .insert({
            COTIZACIONCABECERA_ID : campos.cod_cotizacion_cabecera,
            CENCOS_ID : campos.cod_cc,
            EMPRESA_ID : campos.cod_empresa,
            FECHA_SEGUIMIENTO : await cropa_fecha_hora_actual(), 
            ESTADO_ID : campos.cod_estado,
            DESCRIPCION_ESTADO : 'desc_anula' in campos ? campos.desc_anula : '', 
            USUARIO_ID : campos.cod_usuario
        })
        .then((i) => {
            console_log("Seguimiento agregado a carta instrucciones");
            return true;
        })
        .catch(e => {
            console_log("Ha ocurrido un error al agregar el seguimiento");
            console_log(e);
            return false
        });

    return resultado_query;
}

module.exports.detalle_estados_carta_instrucciones = async (campos) => {
    if('cod_cotizacion_cabecera' in campos 
         && 'cod_cc' in campos 
         && 'cod_empresa' in campos)
    {
        const data_seguimientos = await azureSqlClient({ CSCI : "COTIZACION_SEGUIMIENTO_CARTA_INSTRUCCION"})
                        .leftJoin({ ES: "ESTADO" }, function () {
                                this.on( 'ES.ESTADO_ID', '=', 'CSCI.ESTADO_ID');
                        })
                        .leftJoin({ US: "USUARIO" }, function () {
                                this.on( 'US.USUARIO_ID', '=', 'CSCI.USUARIO_ID');
                        })
                        .where({
                            COTIZACIONCABECERA_ID : campos.cod_cotizacion_cabecera,
                            CENCOS_ID : campos.cod_cc,
                            EMPRESA_ID : campos.cod_empresa
                        })
                        .select("CSCI.*","ES.ESTADO_DESCRIPCION","US.USUARIO_CORREO");
        if(data_seguimientos.length>0){
            return { success : true, mensaje : "fila recuperada" , data : data_seguimientos };
        }else{
            return { success : false , mensaje : "Fila no localizada" , "cod_mensaje" : 1043 };
        }

    }else{

    }
}

module.exports.cambio_estado_carta_instrucciones = async (campos) => {
    if('cod_cotizacion_cabecera' in campos && 'desc_estado' in campos){
        const fila_estado = await azureSqlClient("ESTADO")
                            .whereIn("TIPO_ID", [214,273])
                            .where("ESTADO_DESCRIPCION", campos.desc_estado.trim())
                            .first();
        if(fila_estado){
            //enviar a actualizar estado en link y seguimiento
            const id_link = global.data_publica ? global.data_publica.LINK_ID : campos.cod_link_publico;

            if(!id_link){
                return {'success' : false,
                    "cod_mensaje" : 1043,
                    "error" : "Debes de enviar el cod_link_publico"
                };
            }
            console_log("id link ", id_link);
            const now = await cropa_fecha_hora_actual();
            let estado_link = campos.desc_estado=='DOCUMENTO_ACEPTADO' ? 2 : 1;
            let fecha_envia_cli = global.desc_estado =='DOCUMENTO_CARGADO' ? (global.data_publica ? now : null) : null;
            const resultado = await azureSqlClient("LINK_PUBLICO")
            .where({
                LLAVE : campos.cod_cotizacion_cabecera,
                ESTADO_ID : estado_link,
                FECHA_REGISTRA_CLIENTE : fecha_envia_cli,
                LINK_ID : id_link
            })
            .update({
                ESTADO_ID_SEGUIIMIENTO : fila_estado.ESTADO_ID,
            })
            .then(async () => {
              console_log("Link publico actualizado");
              const fila_link = await azureSqlClient("LINK_PUBLICO")
                                .where({
                                    LLAVE : campos.cod_cotizacion_cabecera,
                                    LINK_ID : id_link
                                })
                                .first();
                //console.log(fila_link);
                if(fila_link){
                    //Actualizar en seguimiento
                    await this.crea_seguimiento_carta_instrucciones({
                       cod_cc : fila_link.CENCOS_ID,
                       cod_empresa :  fila_link.EMPRESA_ID,
                       cod_estado : fila_estado.ESTADO_ID,
                       cod_cotizacion_cabecera : campos.cod_cotizacion_cabecera,
                       cod_usuario  : global.usuario ? global.usuario.USUARIO_ID : 99999,
                       desc_anula : 'desc_anula' in campos ? campos.desc_anula : ''
                    });
      
                    
                }else{
                    console_log("No se localizo la fila en link");
                }

                return {'success' : true,
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Seguimiento agregado correctamente' ,                            
                    };

            })
            .catch(e => {
              console_log("Error al actualizar en link publicos");
              console_log(e);
              return {'success' : false,
                    "cod_mensaje" : 1043,
                    "error" : e.toString()
                };
            })

            return resultado;
        }else{
            return { success : false , mensaje : "Estado no localizado, revisa los disponible" , "cod_mensaje" : 1043 };
        }
    }else{

    }
}

//--------------------------------------------------------------------------

module.exports.crea_link_carta_instrucciones_2 = async (campos) => {
    if('entidad_id' in campos && 'cod_cotizacion_cabecera' in campos
         && 'cod_modulo' in campos
         && 'json_data' in campos 
         && 'cod_cc' in campos 
         && 'cod_empresa' in campos 
         && 'url_front' in campos
         && 'embarque_id' in campos
    ){
        //recuperar fila de la cotizacion
        const cotizacion = await getlista_cotizacion_cabecera({cod_cotizacion_cabecera : campos.cod_cotizacion_cabecera});

        if(cotizacion.length>0){
            const fila_cotizacion = cotizacion[0];
            // console_log("fila de cotizacion");
            // console_log(fila_cotizacion);

            //crear token para cliente, con usuario que lo solicita
            // Versión activa: el middleware ya rechazó versiones no activas, así
            // que no hace falta leer la de la request (antes un global
            // compartido que otra petición podía pisar) y también funciona
            // fuera de HTTP (BPM/colas).
            let { APP_VERSION } = await azureSqlClient({V:"VERSION_APP"})
                    .where('V.APP_ESTADO',1)
                    .first();

            //validar si ya existe un link para el cliente
            const fila_link_carta = await azureSqlClient("LINK_PUBLICO")
                                    .where({
                                        LLAVE : campos.cod_cotizacion_cabecera,
                                        CENCOS_ID : campos.cod_cc,
                                        EMPRESA_ID : campos.cod_empresa,
                                        MODULO_ID : campos.cod_modulo,
                                    })
                                    .first();

            // El enlace va por correo al cliente: siempre el front de este ambiente, nunca un valor del cliente.
            const url_enviada = process.env.URL_FRONT;

            //url que interactura
            const url_interactua = `${url_enviada}${campos.url_front}`;
            let id_link_publico = 0;
            let token_asignado = null
            let mensaje_retorna = '';
            const formattedDate = dayjs().tz('America/Guatemala').add(6, 'hours').format('YYYY-MM-DD HH:mm:ss');

            if(fila_link_carta){
                if(fila_link_carta.ESTADO_ID == 1){

                    id_link_publico = fila_link_carta.LINK_ID;

                    token_asignado = await generaTokenPublico({
                        id: id_link_publico, 
                        app_version: APP_VERSION,
                        entidad_id: campos.entidad_id,
                        embarque_id: campos.embarque_id,
                    });
                    
                    await azureSqlClient("LINK_PUBLICO")
                    .where({ LINK_ID: id_link_publico })
                    .update({
                        URL_INTERACTUA : url_interactua,
                        TOKEN_ASIGNADO : token_asignado.toString(),
                        EXPIRA_TOKEN : formattedDate,
                        JSON_INTERACCION : 'json_data' in campos ? JSON.stringify(campos.json_data) : JSON.stringify({}),
                        JSON_USUARIO : 'json_data_usuario' in campos ? JSON.stringify(campos.json_data_usuario) : JSON.stringify({}),
                        ESTADO_ID : 1,
                    })
                    .then(async (response) => {
                        console_log("Link actualizado");
                        mensaje_retorna = 'Link publico actualizado';
                        await this.crea_seguimiento_carta_instrucciones({
                            cod_cc : campos.cod_cc,
                            cod_empresa :  campos.cod_empresa,
                            cod_estado : 1,
                            cod_cotizacion_cabecera : campos.cod_cotizacion_cabecera,
                            cod_usuario  : global.usuario.USUARIO_ID
                        });
                    })
                    .catch(e => {
                        console_log(e);
                    })
                }else{
                    return { success : false, mensaje : "La gestion ya culmino de manera satisfactoria, no puedes realizar algun otro cambio" ,"cod_mensaje" : 1048};
                }

            }else{
                //registrar data en link publico    
                id_link_publico = 0;        
                await azureSqlClient("LINK_PUBLICO")
                .insert({
                    LLAVE : campos.cod_cotizacion_cabecera,
                    CENCOS_ID : campos.cod_cc,
                    EMPRESA_ID : campos.cod_empresa,
                    MODULO_ID : campos.cod_modulo,
                    FECHA_REGISTRO : await cropa_fecha_hora_actual(),
                    URL_INTERACTUA : url_interactua,
                    // TOKEN_ASIGNADO : token_asignado.toString(),
                    EXPIRA_TOKEN : formattedDate,
                    USUARIO_ID_CREA : global.usuario.USUARIO_ID,
                    ESTADO_ID : 1,
                    JSON_INTERACCION : 'json_data' in campos ? JSON.stringify(campos.json_data) : JSON.stringify({}),
                    JSON_USUARIO : 'json_data_usuario' in campos ? JSON.stringify(campos.json_data_usuario) : JSON.stringify({}),
                    ESTADO_ID_SEGUIIMIENTO : 1
                })
                .returning("LINK_ID")
                .then(async (fila_link_publico) => {
                    console_log("Link publico agregado");
                    id_link_publico = fila_link_publico[0]['LINK_ID'];

                    token_asignado = await generaTokenPublico({
                        id: id_link_publico, 
                        app_version: APP_VERSION,
                        entidad_id: campos.entidad_id,
                        embarque_id: campos.embarque_id,
                    });

                    await azureSqlClient("LINK_PUBLICO")
                    .where({ LINK_ID: id_link_publico })
                    .update({
                        TOKEN_ASIGNADO : token_asignado.toString(),
                    })

                    
                    mensaje_retorna = 'Link publico agregado';
                    await this.crea_seguimiento_carta_instrucciones({
                        cod_cc : campos.cod_cc,
                        cod_empresa :  campos.cod_empresa,
                        cod_estado : 1,
                        cod_cotizacion_cabecera : campos.cod_cotizacion_cabecera,
                        cod_usuario  : global.usuario.USUARIO_ID
                    });
                })
                .catch(e => {
                    console_log(e);
                })
            }

            if(!token_asignado){
                return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Error al generar el token'};
            }

            if(!!campos.enviar_notificacion){
                console.log("Agregar correo")
                await notificacion_enlace_generado(campos.cod_cotizacion_cabecera, campos.embarque_id, `${url_interactua}?cli_inf=${token_asignado}`)
            }

            //registrar el token asignado al cliente
            return {
                success : true,
                mensaje : mensaje_retorna,
                cod_link_publico : id_link_publico,
                json_data : JSON.stringify(campos.json_data),
                json_data_usuario : JSON.stringify(campos.json_data_usuario),
                cod_estado: 1,
                url_cliente: `${url_interactua}?cli_inf=${token_asignado}`
            };
        }else{
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Cotizacion no localizada'};
        }

        return cotizacion
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan atributos requeridos, valida la documentacion'};
    }
}


//--------------------------------------------------------------------------

const notificacion_enlace_generado = async (cod_cotizacion_cabecera, embarque_id, enlace) => {
    // ? Notificaciones del proceso apagadas hasta ENVIAR_NOTIFICACIONES_EMBARQUES=1 (#638).
    if (!notificaciones_embarques_habilitadas()) return;


    const data_cotizacion = await azureSqlClient({ CC: "COTIZACION_CABECERA" })
        .leftJoin({ CD: "COTIZACION_DETALLE" }, function () {
            this.on( 'CC.COTIZACIONCABECERA_ID', '=', 'CD.COTIZACIONCABECERA_ID');
        }) 
        .leftJoin({ EMP: "EMPRESA" }, function () {
            this.on( 'CC.EMPRESA_ID', '=', 'EMP.EMPRESA_ID');
        }) 
        .leftJoin({ CCO: "CENTRO_COSTO" }, function () {
            this.on( 'CC.CENCO_ID', '=', 'CCO.CENCOS_ID');
        })  
        .leftJoin({ CL: "ENTIDAD" }, function () {
            this.on( 'CL.ENTIDAD_ID', '=', 'CC.ENTIDAD_ID');
        }) 
        .leftJoin({ IT: "INCOTERM" }, function () {
            this.on( 'IT.INCOTERM_ID', '=', 'CC.INCOTERM_ID');
        }) 
        .leftJoin({ UE: "USUARIO_EMPLEADO_PUESTO" }, function () {
            this.on( 'UE.USUARIO_ID', '=', 'CD.USUARIO_ID');
        })
        .leftJoin({ E: "EMPLEADO" }, function () {
            this.on( 'E.EMPLEADO_ID', '=', 'UE.EMPLEADO_ID');
        })
        .leftJoin({ P: "PUESTO" }, function () {
            this.on( 'P.PUESTO_ID', '=', 'UE.PUESTO_ID');
        })
        .where('CC.COTIZACIONCABECERA_ID', `${cod_cotizacion_cabecera}`)
        .where('CD.ESTADO_ID', 1)
        .first(
            'CC.COTIZACIONCABECERA_ID AS COD_COTIZACION_CABECERA',
            'CC.CENCO_ID AS COD_CENCO',
            'CCO.CENCOD_NOMBRE AS NOMBRE_CENCO',
            'CC.EMPRESA_ID AS COD_EMPRESA',
            'EMP.EMPRESA_NOMBRE',
            'CC.ENTIDAD_ID',
            'CC.ENTIDADCONTACTO_ID',
            'CL.ENTIDAD_NOMBRE',
            'E.EMPLEADO_NOMBRES',
            'E.EMPLEADO_APELLIDOS',
            'P.PUESTO_DESCRIPCION AS PUESTO_DESC' 
        );

    if(!data_cotizacion){
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Error al enviar notificación'};
    }

    const lista_distribucion = await azureSqlClient({EC:"ENTIDAD_CONTACTO"})
        .where('EC.ENTIDADCONTACTO_ID',`${data_cotizacion.ENTIDADCONTACTO_ID}`)
        .select(
            "EC.ENTIDADCONTACTO_EMAIL",
        )

    const notificacion = await insertar_notificacion_correo_transaccion({
        "autor": "CROPA",
        "asunto": `CTS #${embarque_id} - URL ACTUALIZADA - CROPA DSV`,
        "nombre": null,
        "lista_distribucion": lista_distribucion.map(contacto => contacto.ENTIDADCONTACTO_EMAIL).filter(email => validateEmail(email)).join(","),
        "version": "0.0.1",
        "html_doc": generar_html_enlace_actualizado({
            cliente: data_cotizacion.ENTIDAD_NOMBRE,
            empleado: `${data_cotizacion.EMPLEADO_NOMBRES} ${data_cotizacion.EMPLEADO_APELLIDOS}`,
            puesto: `${data_cotizacion.PUESTO_DESC}`, 
            empresa: `${data_cotizacion.EMPRESA_NOMBRE}`, 
            cenco: `${data_cotizacion.NOMBRE_CENCO}`, 
            enlace: enlace || "http://appdev.cropa.com.gt/"
        })
    })
}

const notificacion_carta_instrucciones_cts = async (link_id) => {
    // ? Notificaciones del proceso apagadas hasta ENVIAR_NOTIFICACIONES_EMBARQUES=1 (#638).
    if (!notificaciones_embarques_habilitadas()) return;

    let embarque_id

    const enlace = await azureSqlClient("LINK_PUBLICO")
    .where('LINK_ID', link_id)
    .first()

    try {
         const payload = jwt.verify(enlace?.TOKEN_ASIGNADO, process.env.CLAVE_TOKEN_PUBLICO);
        if(!payload.embarque_id){
            throw Error('Datos del token invalidos')
        }
        embarque_id = payload.embarque_id
    } catch (error) {
        console_log(error.message)
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : error.message};
    }

    if(!embarque_id) return {}

    const coordinacion = await azureSqlClient({CO:"COORDINACION"})
    .where("CO.EMBARQUE_ID", `${embarque_id}`)
    .leftJoin({ EN: "ENTIDAD" }, function () {
        this.on( 'EN.ENTIDAD_ID', '=', 'CO.ENTIDAD_ID_CLI');
    })
    .leftJoin({ USUA: "USUARIO" }, function () {
        this.on( 'USUA.USUARIO_ID', '=', 'CO.USUARIO_ID_ASESOR');
    })
    .leftJoin({ UE: "USUARIO_EMPLEADO_PUESTO" }, function () {
        this.on( 'UE.USUARIO_ID', '=', 'CO.USUARIO_ID_ASESOR');
    })
    .leftJoin({ E: "EMPLEADO" }, function () {
        this.on( 'E.EMPLEADO_ID', '=', 'UE.EMPLEADO_ID');
    })
    .leftJoin({ P: "PUESTO" }, function () {
        this.on( 'P.PUESTO_ID', '=', 'UE.PUESTO_ID');
    })
    .leftJoin({ EM: "EMPRESA" }, function () {
        this.on( 'EM.EMPRESA_ID', '=', 'CO.EMPRESA_ID');
    })
    .leftJoin({ CC: "CENTRO_COSTO" }, function () {
        this.on( 'CC.CENCOS_ID', '=', 'CO.CENCOS_ID');
    })       
    .first(
        "CO.EMBARQUE_ID",
        "CO.EMPRESA_ID",
        "EM.EMPRESA_NOMBRE",
        "CO.CENCOS_ID",
        "CC.CENCOD_NOMBRE",
        "CO.ENTIDAD_ID_CLI",
        "EN.ENTIDAD_NOMBRE",
        "CO.USUARIO_ID_ASESOR",
        "USUA.USUARIO_CORREO AS USUARIO_CORREO_ASESOR",     
        'E.EMPLEADO_NOMBRES',
        'E.EMPLEADO_APELLIDOS',
        'P.PUESTO_DESCRIPCION AS PUESTO_DESC'   
    )

    const notificacion = await insertar_notificacion_correo_transaccion({
        "autor": "CROPA",
        "asunto": `CTS #${embarque_id} - FORMULARIO COMPLETADO - CROPA DSV`,
        "nombre": null,
        "lista_distribucion": coordinacion.USUARIO_CORREO_ASESOR,
        "version": "0.0.1",
        "html_doc": generar_html_cts({
            cliente: coordinacion.ENTIDAD_NOMBRE,
            empleado: `${coordinacion.EMPLEADO_NOMBRES} ${coordinacion.EMPLEADO_APELLIDOS}`,
            puesto: `${coordinacion.PUESTO_DESC}`, 
            empresa: `${coordinacion.EMPRESA_NOMBRE}`, 
            cenco: `${coordinacion.CENCOD_NOMBRE}`, 
            enlace: enlace?.url_cliente || "http://appdev.cropa.com.gt/"
        })
    })
}
