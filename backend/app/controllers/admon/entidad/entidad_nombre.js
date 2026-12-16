const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");
const { insert_nombre_externa, update_nombre_externa, delete_nombre_externa, replicar_en_oracle, actualizar_nombre_comercial_ctrlinv } = require("./entidad_externas");
const { consultaTipoEntidad } = require("./servicios_tipo");

module.exports.getdatos_entidad_nombre = async (campos) => {
     //Parametros para paginar datos
     const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
     const datosxpagina = 2000;
 
     if('cod_tipo' in campos){
        try {
            const estructuraConsulta =  azureSqlClient({EN:"ENTIDAD_NOMBRE"})
            .leftJoin({ ENT: "ENTIDAD" }, function () {
                this.on( 'ENT.ENTIDAD_ID', '=', 'EN.ENTIDAD_ID');
            })
            .leftJoin({ TI: "TIPO" }, function () {
                this.on( 'TI.TIPO_ID', '=', 'EN.TIPO_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on( 'ENI.ENTIDAD_ID', '=', 'EN.ENTIDAD_ID');
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
            })
            .leftJoin({ ES: "ESTADO" }, function () {
                this.on( 'ES.ESTADO_ID', '=', 'EN.ESTADO_ID');
            })
            .leftJoin({ P: "PAIS" }, function () {
                this.on( 'P.PAIS_ID', '=', 'EN.PAIS_ID');
            });
    
            //Recupera solo el tipo de identidad
                //estructuraConsulta.where('EN.TIPO_ID',campos.cod_tipo)
                estructuraConsulta.where('IDE.TIPO_ID',campos.cod_tipo)
                //estructuraConsulta.where('IDE.TIPO_ID',campos.cod_tipo)
                estructuraConsulta.where('IDE.IDENTIFICACION_TIPO',"!=",campos.cod_tipo)

            //Filtros opcionales
            if(('entidadnombre_id' in campos)){
               estructuraConsulta.where("EN.ENTIDADNOMBRE_ID", `${campos.entidadnombre_id}`)
            }
            if(('entidad_id' in campos)){
                estructuraConsulta.where('EN.ENTIDAD_ID',`${campos.entidad_id}`)
            }
            if(('cod_pais' in campos)){
                estructuraConsulta.where('EN.PAIS_ID',`${campos.cod_pais}`)
            }
            if(('cod_estado' in campos)){
                estructuraConsulta.where('EN.ESTADO_ID',`${campos.cod_estado}`)
            }

            const total = await estructuraConsulta.clone()
            .count('EN.ENTIDADNOMBRE_ID as total')

            const data = await estructuraConsulta.select(
                "EN.ENTIDADNOMBRE_ID",
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "ENT.ENTIDAD_NOMBRE",
                "EN.ENTIDAD_ID",                                
                "EN.ENTIDADNOMBRE_NOMBRE",                                
                "EN.TIPO_ID AS COD_TIPO",
                "TI.TIPO_DESCRIPCION",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                "EN.PAIS_ID AS COD_PAIS",
                "P.PAIS_NOMBRE AS NOMBRE_PAIS"
                )
                .offset((pagina - 1) * datosxpagina)
                .limit(datosxpagina);
                        

            const totalPages = Math.ceil(total[0].total / datosxpagina);                        
            return {"total_paginas" : totalPages, "total_registros" : total[0].total  ,"data" : data };
        } catch (error) {
            return {"success" : false, "error" : error.toString()};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo cod_tipo, retornado al consultar lista entidad'};
    }
}

module.exports.getdatos_entidad_nombre_x_tipo = async (campos) => {
    if ((!('tipo_entidad' in campos) || campos.tipo_entidad.length <= 3) && (!'tipo_nombre' in campos)) {
        return { 'success': false, "cod_mensaje": 1048, 'mensaje': 'Debe enviar el atributo tipo_entidad' };
    }

    const clasificacion = campos.tipo_entidad.toUpperCase().trim();

    const pagina  = parseInt(campos.nopagina)  || 1;
    const limite  = parseInt(campos.datosxpagina)  || 2000;
    const offset  = (pagina - 1) * limite;

    const consultaEntidad = await consultaTipoEntidad({ "tipo_descripcion": clasificacion });

    if (!consultaEntidad) {
        return { 'data': [], 'mensaje': 'Tipo entidad no localizada', "total_paginas": 0 };
    }

    try {

        const estructuraConsulta =  azureSqlClient({E:"ENTIDAD"})
        .leftJoin({ EN: "ENTIDAD_NOMBRE" }, function () {
            this.on( 'EN.ENTIDAD_ID', '=', 'E.ENTIDAD_ID')
                .andOnVal('EN.TIPO_ID', `${campos.tipo_nombre}`)
        })
        .where('E.TIPO_ID',consultaEntidad.TIPO_ID)

        if(('entidad_id' in campos)){
            estructuraConsulta.where('E.ENTIDAD_ID',`${campos.entidad_id}`)
        }

        const total = await estructuraConsulta.clone()
            .count('E.ENTIDAD_ID as total').where("E.TIPO_ID",consultaEntidad.TIPO_ID);
        const totalPages = Math.ceil(total[0].total / limite);   

        var data = await estructuraConsulta.select(
            "E.ENTIDAD_ID",
            "E.ENTIDAD_NOMBRE",
            "E.TIPO_ID AS COD_TIPO_ENTIDAD",
            "EN.ENTIDADNOMBRE_NOMBRE AS NOMBRE",
            "EN.TIPO_ID AS TIPO_NOMBRE"
        )
        .offset(offset)
        .limit(limite)
        .orderBy("E.ENTIDAD_ID","ASC");

        return {
            "cod_tipo"        : consultaEntidad.TIPO_ID,
            "pagina_actual"   : pagina,
            "total_paginas"   : totalPages,
            "total_registros" : total[0].total,
            "limite"          : limite,
            "data"            : data
        };

    } catch (error) {
        return { "success": false, "error": error.toString() };
    }
}

module.exports.inserta_entidad_nombre = async (campos) =>{
    if(('cod_tipo' in campos) && ('entidadnombre_nombre' in campos) && ('cod_estado' in campos) 
        && ('entidad_id' in campos) && ('cod_pais' in campos)){
            const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                    .where("ENTIDAD_ID", campos.entidad_id)
                                    .first();
        if(buscqueda_entidad){
            const buscqueda_entidad_nomb = await azureSqlClient("ENTIDAD_NOMBRE")
                                    .where("ENTIDADNOMBRE_NOMBRE", campos.entidadnombre_nombre)
                                    .where("ENTIDAD_ID", campos.entidad_id)
                                    .where("TIPO_ID", campos.cod_tipo)
                                    .first();
            if(!buscqueda_entidad_nomb){
                // Recupera el correlativo de la tabla entidad.
               const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_NOMBRE'});
               if(idnuevo>0){
                   try {
                               let resinsert = await azureSqlClient("ENTIDAD_NOMBRE")
                                .insert({
                                   ENTIDADNOMBRE_ID         : idnuevo,
                                   ENTIDAD_ID               : campos.entidad_id,
                                   ENTIDADNOMBRE_NOMBRE     : campos.entidadnombre_nombre,
                                   TIPO_ID                  : campos.cod_tipo,
                                   ESTADO_ID                : campos.cod_estado,
                                   PAIS_ID                  : campos.cod_pais
                                }).then(async () => {
                                    await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'C', campos,'ENTIDAD_NOMBRE');
                                    console_log("Entidad Nombre creado correctamente: ", idnuevo.toString());
                                    if(buscqueda_entidad.TIPO_ID == 3){
                                        const insert_externo = await insert_nombre_externa(campos)
                                        console_log(insert_externo)
                                    }
                                    if(campos.cod_tipo == 350){
                                        const insert_externo = await actualizar_nombre_comercial_ctrlinv({entidad_id: campos.entidad_id, entidad_nombre: campos.entidadnombre_nombre})
                                        console_log(insert_externo)
                                    }
                                    return {'success' : true,
                                            "cod_mensaje" : 1041,
                                            'mensaje' : `Entidad Nombre creado correctamente` ,
                                            'entidadnombre_id' : idnuevo.toString()};
                                }).catch((e) => {
                                    console_log(e.toString());
                                    return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                                });
                    
                               return resinsert;
                                        
                    } catch (error) {         
                       return {'success' : false, 
                               "cod_mensaje" : 1044,
                               'error' : error.toString()};
                    }
               }else{
                   return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
               }                   
            }else{
                return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Ya existe una entidad nombre con esos valores, verifique.'};        
            }
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Entidad no fue localizada para asociar nombre, verifique'};    
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizar_entidad_nombre = async (campos) => {
    if(('cod_tipo' in campos) && ('entidadnombre_id' in campos) && ('entidadnombre_nombre' in campos)
         && ('cod_estado' in campos) && ('entidad_id' in campos) && ('cod_pais' in campos)){
            const buscqueda_entidad_nomb = await azureSqlClient("ENTIDAD_NOMBRE")
                                    .where("ENTIDADNOMBRE_ID", campos.entidadnombre_id)
                                    .where("TIPO_ID",campos.cod_tipo)
                                    .first();
        if(buscqueda_entidad_nomb){
            campos.fila_anterior = buscqueda_entidad_nomb;
            try {
                let resinsert = await azureSqlClient("ENTIDAD_NOMBRE")
                .where("ENTIDADNOMBRE_ID", campos.entidadnombre_id)                        
                .update({                                        
                    ENTIDAD_ID              : campos.entidad_id,
                    ENTIDADNOMBRE_NOMBRE    : campos.entidadnombre_nombre,                
                    ESTADO_ID               : campos.cod_estado,
                    TIPO_ID                 : campos.cod_tipo,
                    PAIS_ID                  : campos.cod_pais
                }).then(async () => {  
                    await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'U', buscqueda_entidad_nomb,'ENTIDAD_NOMBRE');  
                    console_log(`Nombre Entidad actualizado  ID:` , campos.entidadnombre_id);
                    
                    const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                        .where("ENTIDAD_ID", campos.entidad_id)
                                        .first();

                    if(buscqueda_entidad.TIPO_ID == 3){
                        if(buscqueda_entidad_nomb.TIPO_ID==26 || buscqueda_entidad_nomb.TIPO_ID==13 ){
                            const update_externo = await update_nombre_externa(campos)
                            console_log(update_externo);
                        }
                    }
                    if(campos.cod_tipo == 350){
                        const insert_externo = await actualizar_nombre_comercial_ctrlinv({entidad_id: campos.entidad_id, entidad_nombre: campos.entidadnombre_nombre})
                        console_log(insert_externo)
                    }

                 return {'success' : true,
                        "cod_mensaje" : 1031,
                         'mensaje' : `Nombre Entidad actualizado correctamente`,
                         'entidadnombre_id' : campos.entidadnombre_id.toString()};                        
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                });
    
                return resinsert;
                        
            } catch (error) {         
                return {'success' : false, 
                        "cod_mensaje" : 1034,
                        'error' : error.toString()};
            }   
        }else{
            return {'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Nombre Entidad no localizado, verificar'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.eliminar_entidad_nombre = async (campos) => {
    if(('entidadnombre_id' in campos) && ('entidad_id' in campos)){
        const buscqueda_entidad_nombre = await azureSqlClient("ENTIDAD_NOMBRE")
        .where("ENTIDADNOMBRE_ID", campos.entidadnombre_id)
        .where("ENTIDAD_ID", campos.entidad_id)
        .first();

        if(buscqueda_entidad_nombre){
            campos.fila_anterior = buscqueda_entidad_nombre;
            const delregistro = await azureSqlClient("ENTIDAD_NOMBRE")
            .where("ENTIDADNOMBRE_ID", campos.entidadnombre_id)
            .where("ENTIDAD_ID", campos.entidad_id)
            .del()
            .then(async result => {
                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,null,'D', buscqueda_entidad_nombre,'ENTIDAD_NOMBRE');  
                console_log(result);
                const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                        .where("ENTIDAD_ID", campos.entidad_id)
                                        .first();
                                                    
                if(buscqueda_entidad.TIPO_ID == 3){
                    const update_externo = await delete_nombre_externa(campos)
                    console_log(update_externo)
                }
                return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
            }).catch((e) => {
                console_log(e.toString());                    
                return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
            });

            return delregistro;

        }else{
            return {'success' : false, "cod_mensaje" : 1052,'mensaje' : 'No fue localizado el nombre-entidad, verifique'};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
    }
}

module.exports.replica_oracle_desde_azure = async (campos) => {
    return replicar_en_oracle(campos);
}