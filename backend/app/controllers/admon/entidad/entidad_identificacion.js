const { getdatos_identificacion } = require("../catalogos/identificacion");
const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");
const { insert_identificacion_externa, delete_identificacion_externa, listar_actividad_cli_sv_oracle, actualiza_actividad_cli_sv_oracle } = require("./entidad_externas");

module.exports.get_datos_entidad_identificacion = async (campos) => {
    //Parametros para paginar datos
     const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
     const datosxpagina = 2000;
 
     if('cod_tipo' in campos){
        try {
            const estructuraConsulta =  azureSqlClient({EI:"ENTIDAD_IDENTIFICACION"})
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on('EN.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on('IDE.IDENTIFICACION_ID', '=', 'EI.IDENTIFICACION_ID');
            })
            .leftJoin({ ES: "ESTADO" }, function () {
                this.on('ES.ESTADO_ID', '=', 'EI.ESTADO_ID');
            })
            .where("EN.TIPO_ID", `${campos.cod_tipo}`)
            
            //Filtros opcionales
            if(('entidadidentificacion_id' in campos)){
               estructuraConsulta.where("EI.ENTIDADIDENTIFICACION_ID", `${campos.entidadidentificacion_id}`)
            }
            if(('entidad_id' in campos)){
                estructuraConsulta.where('EI.ENTIDAD_ID',`${campos.entidad_id}`)
            }
            if(('cod_identificacion' in campos)){
                estructuraConsulta.where('EI.IDENTIFICACION_ID',`${campos.cod_identificacion}`)
            }
            if(('cod_estado' in campos)){
                estructuraConsulta.where('EI.ESTADO_ID',`${campos.cod_estado}`)
            }

            const total = await estructuraConsulta.clone()
            .count('EI.ENTIDADIDENTIFICACION_ID as total')

            const data = await estructuraConsulta.select(
                "EI.ENTIDADIDENTIFICACION_ID",
                "EI.ENTIDAD_ID",               
                "EN.ENTIDAD_NOMBRE",
                "EI.IDENTIFICACION_ID AS COD_IDENTIFICACION",
                "IDE.IDENTIFICACION_DESCRIPCION AS NOM_IDENTIFICACION",
                "EI.ENTIDADIDENTIFICACIO_NUMERO",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                "EI.ENTIDADIDENTIFICACION_FECHA_INICIO",
                "EI.ENTIDADIDENTIFICACION_FECHA_FIN",
                "EI.ENTIDADIDENTIFICACION_RUTA"
                )                
                .offset((pagina - 1) * datosxpagina)
                .limit(datosxpagina);
                              
            const totalPages = Math.ceil(total[0].total / datosxpagina);
            return {"total_paginas" : totalPages, 'total_registros' : total[0].total , "data" : data};
        } catch (error) {
            return {"success" : false, "error" : error.toString()};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo cod_tipo, retornado al consultar lista entidad'};
    }
}

module.exports.insertar_entidad_identificacion = async (campos) => {
    if(('cod_identificacion' in campos) && ('entidad_id' in campos) 
        && ('cod_estado' in campos) && ('entidadidentificacio_numero' in campos)
        && ('entidadidentificacion_ruta') in campos){

            const busca_enti_ident = await azureSqlClient("ENTIDAD_IDENTIFICACION")
                    .where("IDENTIFICACION_ID", campos.cod_identificacion)
                    .where("ENTIDAD_ID", campos.entidad_id)
                    .where("ESTADO_ID", 1)
                    .first();
            if(!busca_enti_ident){


                //validar si tiene caracteres especiales
                // const resul_valida = tieneCualquierCaracterEspecial(campos.entidadidentificacio_numero);

                // if(resul_valida){
                //     return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'Las identificaciones no pueden tener algun guión, espacio, o caracteres especiales'};
                // }

                const id_enti_identi = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_IDENTIFICACION'});
    
                const insert_enti_ident = await azureSqlClient("ENTIDAD_IDENTIFICACION")
                        .insert({
                            ENTIDADIDENTIFICACION_ID            : parseInt(id_enti_identi),
                            ENTIDAD_ID                          : parseInt(campos.entidad_id),
                            ENTIDADIDENTIFICACIO_NUMERO         : campos.entidadidentificacio_numero,
                            IDENTIFICACION_ID                   : parseInt(campos.cod_identificacion),
                            ESTADO_ID                           : campos.cod_estado,
                            ENTIDADIDENTIFICACION_FECHA_INICIO  : campos.entidadidentificacion_fecha_inicio,
                            ENTIDADIDENTIFICACION_FECHA_FIN     : campos.entidadidentificacion_fecha_fin,
                            ENTIDADIDENTIFICACION_RUTA          : campos.entidadidentificacion_ruta
                        }).then(async () => {
                            if (!campos.omitir_bitacora) {
                                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'C', campos,'ENTIDAD_IDENTIFICACION');
                            }

                            //Validar si son codigos de identificacion del SV
                            if (campos.cod_identificacion == 40 || campos.cod_identificacion == 41 || campos.cod_identificacion == 42 || campos.cod_identificacion == 44) {
                                await actualiza_actividad_cli_sv_oracle(campos);
                            }

                            console.log('Nueva Identidad Identificacion creada ID:' , id_enti_identi);
                            const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                .where("ENTIDAD_ID", campos.entidad_id)
                                .first();
                            if(!campos.omitir_integracion_externa && (buscqueda_entidad.TIPO_ID == 3 || buscqueda_entidad.TIPO_ID == 72)){
                                campos.tipo_entidad_id =buscqueda_entidad.TIPO_ID;
                                const insert_externo = await insert_identificacion_externa(campos)
                                console_log(insert_externo)
                            }
                            return {'success' : true,
                                     "cod_mensaje" : 1041,
                                     'mensaje' : 'Nueva Entidad Identificacion creada correctamente' ,
                                     'entidadidentificacion_id' : id_enti_identi.toString()};
                            
                        }).catch((e) => {
                            console_log(e.toString());
                             return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                        });
    
                return insert_enti_ident;
            }else{
                return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'Ya se encuentra entidad identificacion con esos parametros, verifique'};        
            }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualiza_entidad_identificacion = async (campos) => {
    if(('entidadidentificacion_id' in campos) && ('cod_identificacion' in campos) && ('entidad_id' in campos) 
        && ('cod_estado' in campos) && ('entidadidentificacio_numero' in campos)){

        const busca_enti_ident = await azureSqlClient("ENTIDAD_IDENTIFICACION")
            .where("ENTIDADIDENTIFICACION_ID", campos.entidadidentificacion_id)
            .first();

        if(busca_enti_ident){   
            const actualiza_enti_ident = await azureSqlClient("ENTIDAD_IDENTIFICACION")
                        .where("ENTIDADIDENTIFICACION_ID", campos.entidadidentificacion_id)
                        .update({
                            ENTIDAD_ID                          : parseInt(campos.entidad_id),
                            ENTIDADIDENTIFICACIO_NUMERO         : campos.entidadidentificacio_numero,
                            IDENTIFICACION_ID                   : parseInt(campos.cod_identificacion),
                            ESTADO_ID                           : campos.cod_estado,
                            ENTIDADIDENTIFICACION_FECHA_INICIO  : campos.entidadidentificacion_fecha_inicio,
                            ENTIDADIDENTIFICACION_FECHA_FIN     : campos.entidadidentificacion_fecha_fin,
                            ENTIDADIDENTIFICACION_RUTA          : campos.entidadidentificacion_ruta
                        }).then(async () => {
                            await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'U', busca_enti_ident,'ENTIDAD_IDENTIFICACION');

                            //Enviar a actualizar a oracle si es la identificacion para el sv
                            if (campos.cod_identificacion == 40 || campos.cod_identificacion == 41 || campos.cod_identificacion == 42) {
                                await actualiza_actividad_cli_sv_oracle(campos);
                            }

                            console.log('Identificacion actualizada', campos.cod_identificacion.toString());
                            return {'success' : true,
                                "cod_mensaje" : 1031,
                                'mensaje' : 'Identificacion actualizada correctamente',
                                'cod_identificacion' : campos.cod_identificacion.toString()};
                            
                        }).catch((e) => {
                            console_log(e.toString());
                            return {"success" : false, "cod_mensaje" : 1034,"error" : error.toString()};
                        });
            return actualiza_enti_ident;
        }else{
            return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'No se localiza la entidad identificacion'};        
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.eliminar_entidad_identificacion = async (campos) => {
    if(('entidadidentificacion_id' in campos) && ('entidad_id' in campos)){
        const busca_enti_ident = await azureSqlClient({ EI : "ENTIDAD_IDENTIFICACION"})
                    .leftJoin({ ID: "IDENTIFICACION" }, function () {
                        this.on( 'ID.IDENTIFICACION_ID', '=', 'EI.IDENTIFICACION_ID');
                    })
                    .where("EI.ENTIDADIDENTIFICACION_ID", campos.entidadidentificacion_id)
                    .where("EI.ENTIDAD_ID", campos.entidad_id)
                    .select("EI.*", "ID.IDENTIFICACION_CONFIGURACION")
                    .first();
            if(busca_enti_ident){
                if(busca_enti_ident.IDENTIFICACION_CONFIGURACION=='S'){
                    return {
                        "success" : false, "cod_mensaje" : 1051, "mensaje" : "No es posible eliminar, es un codigo interno." 
                    };                                        
                }else{
                    let impelim = await azureSqlClient('ENTIDAD_IDENTIFICACION')
                    .where("ENTIDADIDENTIFICACION_ID", campos.entidadidentificacion_id)
                    .where("ENTIDAD_ID", campos.entidad_id)
                    .del()
                    .then(async result => {
                        await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,null,'D', busca_enti_ident,'ENTIDAD_IDENTIFICACION');
                        console.log(result);
                        campos.fila_anterior = busca_enti_ident;
                        //actualizar en oracle
                        const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                .where("ENTIDAD_ID", campos.entidad_id)
                                .first();
                            if(buscqueda_entidad.TIPO_ID == 3){
                                const insert_externo = await delete_identificacion_externa(campos)
                                console_log(insert_externo)
                            }
                        return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                    }).catch((e) => {
                        console_log(e.toString());                    
                        return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                    }
                    );
                    return impelim;
                }
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Entidad Identificacion no fue localizada'};
            }
    }else{
        return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Faltan parametros, verifique'};
    }
}

// Código interno que ya tiene la entidad para su tipo (por ejemplo CODIGO CLIENTE "CL…" para cod_tipo 3).
// Es la identificación del mismo TIPO_ID cuyo IDENTIFICACION_TIPO es distinto al tipo: la misma regla que usan las listas de entidades.
module.exports.get_codigo_interno_entidad = async ({ entidad_id, cod_tipo }) => {
    const fila = await azureSqlClient({ EI: "ENTIDAD_IDENTIFICACION" })
        .join({ IDE: "IDENTIFICACION" }, "IDE.IDENTIFICACION_ID", "EI.IDENTIFICACION_ID")
        .where("EI.ENTIDAD_ID", entidad_id)
        .where("IDE.TIPO_ID", cod_tipo)
        .where("IDE.IDENTIFICACION_TIPO", "!=", cod_tipo)
        .orderBy("EI.ENTIDADIDENTIFICACION_ID", "asc")
        .first("EI.ENTIDADIDENTIFICACIO_NUMERO");
    return fila ? fila.ENTIDADIDENTIFICACIO_NUMERO : null;
}

module.exports.insert_entidad_identificacion = async (campos) => {
    //recupera el tipo de identificacion
    const  no_identificacion = await getdatos_identificacion({cod_tipo : campos.cod_tipo , tipo_publico : 'S', cod_interno : 'S'});
    //insertar en entidad identificacion
    const id_enti_identi = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_IDENTIFICACION'});
    const insert_enti_ident = await azureSqlClient("ENTIDAD_IDENTIFICACION")
    .insert({
        ENTIDADIDENTIFICACION_ID            : parseInt(id_enti_identi),
        ENTIDAD_ID                          : parseInt(campos.cod_entidad),
        ENTIDADIDENTIFICACIO_NUMERO         : campos.cod_regis,
        IDENTIFICACION_ID                   : parseInt(no_identificacion[0].COD_IDENTIFICACION),
        ESTADO_ID                           : 1,
        ENTIDADIDENTIFICACION_FECHA_INICIO  : await cropa_fecha_hora_actual()
    }).then(async () => {
        return true;
    }).catch((e) => {
        console_log(e);
        return false;
    })  
    return insert_enti_ident;  
}

module.exports.listar_x_identificacion_sv = async (campos) => {
    if('cod_identificacion' in campos ){
        switch (parseInt(campos.cod_identificacion.trim())) {
            case 40:
                return await listar_actividad_cli_sv_oracle(campos);
                break;
        
            case 41:
                return [
                    {"cod_tipo": "1" , "descripcion": "Natural"},
                    {"cod_tipo": "2" , "descripcion": "Juridica"},                    
                ];
                break;

            case 42:
                return [
                    {"cod_tipo": "S" , "descripcion": "Si"},
                    {"cod_tipo": "N" , "descripcion": "No"},
                ]
                break;
            default:
                return {
                    'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'Verifique, o no es el tipo de identificacion correcto'
                }
                break;
        }

         
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique.'};
    }
}

function tieneCualquierCaracterEspecial(texto) {
  // [^ ...] significa "cualquier cosa que NO sea lo que está adentro"
  // Incluimos áéíóúÁÉÍÓÚñÑ por si manejas texto en español
  const regex = /[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/;
  
  return regex.test(texto);
}