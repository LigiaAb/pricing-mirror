const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");
const { insert_contactos_externos, delete_contactos_externos, update_contactos_externos } = require("./entidad_externas");

module.exports.getdatos_entidad_contacto = async (campos) => {
     //Parametros para paginar datos
     const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
     const datosxpagina = 2000;
 
     if('cod_tipo' in campos){
        try {
            const estructuraConsulta =  azureSqlClient({EC:"ENTIDAD_CONTACTO"})
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on( 'EN.ENTIDAD_ID', '=', 'EC.ENTIDAD_ID');
            })
            .leftJoin({ E: "EMPRESA" }, function () {
                this.on( 'E.EMPRESA_ID', '=', 'EC.EMPRESA_ID');
            })
            .leftJoin({ CC: "CENTRO_COSTO" }, function () {
                this.on( 'CC.CENCOS_ID', '=', 'EC.CENCOS_ID');
            })
            .leftJoin({ ES: "ESTADO" }, function () {
                this.on( 'ES.ESTADO_ID', '=', 'EC.ESTADO_ID');
            })
            .leftJoin({ TR: "TRATAMIENTO" }, function () {
                this.on( 'TR.TRATAMIENTO_ID', '=', 'EC.TRATAMIENTO_ID');
            })
            .leftJoin({ TE: "TEMPERAMENTO" }, function () {
                this.on( 'TE.TEMPERAMENTO_ID', '=', 'EC.TEMPERAMENTO_ID');
            });

            //Filtrar los contactos para el tipo enviado. El código interno de la entidad se une en un solo texto
            //(CROSS APPLY, como aplicarCodigosEntidad de entidades.js): con el JOIN directo a ENTIDAD_IDENTIFICACION
            //cada contacto se repetía una vez por cada identificación interna de la entidad para ese tipo.
            estructuraConsulta.joinRaw(`CROSS APPLY (SELECT STRING_AGG(X.ENTIDADIDENTIFICACIO_NUMERO, ', ') WITHIN GROUP (ORDER BY X.ENTIDADIDENTIFICACION_ID) AS CODIGO_ENTIDAD
                FROM ENTIDAD_IDENTIFICACION X
                JOIN IDENTIFICACION XI ON XI.IDENTIFICACION_ID = X.IDENTIFICACION_ID
                WHERE X.ENTIDAD_ID = EC.ENTIDAD_ID AND XI.TIPO_ID = ? AND XI.IDENTIFICACION_TIPO <> ?) AS ENI`, [campos.cod_tipo, campos.cod_tipo])
            estructuraConsulta.whereNotNull('ENI.CODIGO_ENTIDAD')

            //Filtros opcionales
            if(('entidadcontacto_id' in campos)){
               estructuraConsulta.where("EC.ENTIDADCONTACTO_ID", `${campos.entidadcontacto_id}`)
            }
            if(('entidad_id' in campos)){
                estructuraConsulta.where('EC.ENTIDAD_ID',`${campos.entidad_id}`)
            }
            if(('cod_emp' in campos)){
                estructuraConsulta.where('EC.EMPRESA_ID',`${campos.cod_emp}`)
            }
            if(('cod_cc' in campos)){
                estructuraConsulta.where('EC.CENCOS_ID',`${campos.cod_cc}`)
            }

            const total = await estructuraConsulta.clone()
            .count('EC.ENTIDADCONTACTO_ID as total')

            const data = await estructuraConsulta.select(
                "EC.ENTIDADCONTACTO_ID",
                "ENI.CODIGO_ENTIDAD",
                "EN.ENTIDAD_NOMBRE",
                "EC.ENTIDAD_ID",
                "EC.EMPRESA_ID AS COD_EMP",
                "EC.CENCOS_ID AS COD_CC",
                "E.EMPRESA_NOMBRE AS NOMBRE_EMP",
                "CC.CENCOD_NOMBRE AS NOMBRE_CC", 
                "EC.ENTIDADCONTACTO_NOMBRE",
                "EC.ENTIDADCONTACTO_EMAIL",
                "EC.ENTIDADCONTACTO_TELEFONO",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                "EC.CONTACTO_CXC",
                azureSqlClient.raw(`
                    (
                    SELECT ect.ENTDADCONTACTO_ID, ect.TIPO_ID AS COD_TIPO, t.TIPO_DESCRIPCION FROM ENTIDAD_CONTACTO_TIPO ect 
                    LEFT JOIN  TIPO t ON t.TIPO_ID = ect.TIPO_ID 
                    WHERE ect.ENTDADCONTACTO_ID = EC.ENTIDADCONTACTO_ID
                    FOR JSON PATH
                    ) AS data_entidad_contacto_tipo`
                ),
                "EC.TRATAMIENTO_ID AS COD_TRATAMIENTO",
                "TR.TRATAMIENTO_DESCRIPCION",

                "EC.TEMPERAMENTO_ID AS COD_TEMPERAMENTO",
                "TE.TEMPERAMENTO_DESCRIPCION",
            )
            .offset((pagina - 1) * datosxpagina)
            .limit(datosxpagina);
                        
            // Calcula el total de páginas
            const totalPages = Math.ceil(total[0].total / datosxpagina);                        
            return {"total_paginas" : totalPages, 'total_registros' : total[0].total  ,"data" : data };
        } catch (error) {
            return {"success" : false, "error" : error.toString()};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo cod_tipo, retornado al consultar lista entidad'};
    }
}

module.exports.inserta_contacto_entidad = async (campos) =>{
    if(('lista_cod_tipo' in campos) && ('entidadcontacto_nombre' in campos) && ('entidadcontacto_email' in campos) 
        && ('entidadcontacto_telefono' in campos) && ('cod_emp' in campos) 
        // && ('cod_temperamento' in campos) && ('cod_tratamiento' in campos) 
        && ('cod_cc' in campos) && ('cod_estado' in campos) && ('entidad_id' in campos)){
            const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                    .where("ENTIDAD_ID", campos.entidad_id)
                                    .first();
        if(buscqueda_entidad){
             // Recupera el correlativo de la tabla entidad contacto.
            const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_CONTACTO'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("ENTIDAD_CONTACTO")
                     .insert({
                        ENTIDADCONTACTO_ID          : idnuevo,
                        ENTIDAD_ID                  : campos.entidad_id,
                        ENTIDADCONTACTO_NOMBRE      : campos.entidadcontacto_nombre,
                        ENTIDADCONTACTO_EMAIL       : campos.entidadcontacto_email,
                        EMPRESA_ID                  : campos.cod_emp,
                        CENCOS_ID                   : campos.cod_cc,                                
                        ESTADO_ID                   : campos.cod_estado,
                        ENTIDADCONTACTO_TELEFONO    : campos.entidadcontacto_telefono,
                        TRATAMIENTO_ID              : campos.cod_tratamiento,
                        TEMPERAMENTO_ID             : campos.cod_temperamento,
                        CONTACTO_CXC                : campos.contacto_cxc
                     }).then(async () => {       
                                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'C', campos,'ENTIDAD_CONTACTO');
                                var valrotornado = await guardar_tipo_contacto(idnuevo, campos.lista_cod_tipo);
                                console_log("Fueron procesados en tipo Contacto" , valrotornado);
                                console_log("Contacto creado para entidad correctamente: ", idnuevo.toString());
                                const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                    .where("ENTIDAD_ID", campos.entidad_id)
                                    .first();
                                if(buscqueda_entidad.TIPO_ID == 3){
                                    const externo = await insert_contactos_externos(campos)
                                    console_log("EXTERNO: ", externo)
                                }
                                return {'success' : true,
                                        "cod_mensaje" : 1041,
                                        'mensaje' : `Nuevo contacto creado correctamente` ,
                                        'entidadcontacto_id' : idnuevo.toString()};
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
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Entidad no fue localizada para asociar contacto, verifique'};    
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizar_contacto_entidad = async (campos) => {
    if(('lista_cod_tipo' in campos  && campos.cod_tipo !='') && ('entidadcontacto_id' in campos) && ('entidadcontacto_nombre' in campos) && ('entidadcontacto_email' in campos) 
        && ('entidadcontacto_telefono' in campos) && ('cod_emp' in campos) 
        && ('cod_cc' in campos) && ('cod_estado' in campos) && ('entidad_id' in campos)){
            const buscqueda_entidad_contacto = await azureSqlClient("ENTIDAD_CONTACTO")
                                    .where("ENTIDADCONTACTO_ID", campos.entidadcontacto_id)
                                    .first();
        if(buscqueda_entidad_contacto){
            try {
                let resinsert = await azureSqlClient("ENTIDAD_CONTACTO")
                .where("ENTIDADCONTACTO_ID", campos.entidadcontacto_id)                        
                .update({
                    ENTIDAD_ID                  : campos.entidad_id,
                    ENTIDADCONTACTO_NOMBRE      : campos.entidadcontacto_nombre,
                    ENTIDADCONTACTO_EMAIL       : campos.entidadcontacto_email,
                    EMPRESA_ID                  : campos.cod_emp,
                    CENCOS_ID                   : campos.cod_cc,                                    
                    ESTADO_ID                   : campos.cod_estado,
                    ENTIDADCONTACTO_TELEFONO    : campos.entidadcontacto_telefono,
                    CONTACTO_CXC                : campos.contacto_cxc
                }).then(async () => {    
                    await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'U', buscqueda_entidad_contacto,'ENTIDAD_CONTACTO');
                    var valrotornado = await guardar_tipo_contacto(campos.entidadcontacto_id, campos.lista_cod_tipo);
                                console_log("Fueron procesados en tipo Contacto" , valrotornado);

                    //enviar a registrar la actualizacion en las dbs oracle
                     campos.fila_anterior =buscqueda_entidad_contacto;

                    //buscar entidad para validar si ya es un cliente
                    const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                    .where("ENTIDAD_ID", campos.entidad_id)
                                    .first();
                    if(buscqueda_entidad.TIPO_ID == 3){
                        const externo = await update_contactos_externos(campos)
                        console_log("EXTERNO: ", externo)
                    }

                    console_log(`Contacto Entidad actualizado  ID:` , campos.entidadcontacto_id);
                 return {'success' : true,
                        "cod_mensaje" : 1031,
                         'mensaje' : `Contacto Entidad   actualizado correctamente`,
                         'entidadcontacto_id' : campos.entidadcontacto_id.toString()};                        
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
            return {'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Contacto no localizada, verificar'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.eliminar_contacto_entidad = async (campos) => {
    if(('entidadcontacto_id' in campos) && ('entidad_id' in campos)){
        const buscqueda_entidad_contacto = await azureSqlClient("ENTIDAD_CONTACTO")
        .where("ENTIDADCONTACTO_ID", campos.entidadcontacto_id)
        .where("ENTIDAD_ID", campos.entidad_id)
        .first();

        if(buscqueda_entidad_contacto){
            // ENTIDAD_CONTACTO_TIPO referencia al contacto (FK): borrar primero los tipos y luego el contacto, atómicamente
            const delregistro = await azureSqlClient.transaction(async trx => {
                await trx("ENTIDAD_CONTACTO_TIPO")
                .where("ENTDADCONTACTO_ID", campos.entidadcontacto_id)
                .del();

                return trx("ENTIDAD_CONTACTO")
                .where("ENTIDADCONTACTO_ID", campos.entidadcontacto_id)
                .where("ENTIDAD_ID", campos.entidad_id)
                .del();
            })
            .then(async result => {
                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'D', buscqueda_entidad_contacto,'ENTIDAD_CONTACTO');
                //enviar a registrar la actualizacion en las dbs oracle
                campos.fila_anterior =buscqueda_entidad_contacto;
                                         
                //buscar entidad para validar si ya es un cliente
                const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                .where("ENTIDAD_ID", campos.entidad_id)
                                .first();
                if(buscqueda_entidad.TIPO_ID == 3){
                    const externo = await delete_contactos_externos(campos)
                    console_log("EXTERNO: ", externo)
                }                
                return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
            }).catch((e) => {
                console_log(e.toString());                    
                return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
            });

            return delregistro;

        }else{
            return {'success' : false, "cod_mensaje" : 1052,'mensaje' : 'No fue localizado el contacto, verifique'};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
    }
}


async function guardar_tipo_contacto(entidadcontacto_id, array_tipos){
    // Registrar bloque de tipos asociados al contacto
    const array_datos = Array.isArray(array_tipos) ? array_tipos : [];

    var cantidad_tipo_contacto =0;
    if(array_datos.length>0){
        // Buscar si ya existen registros para ese contacto relacionados
        const buscqueda_contacto = await azureSqlClient("ENTIDAD_CONTACTO_TIPO")
        .where("ENTDADCONTACTO_ID", entidadcontacto_id)
        .select();
    
        if(buscqueda_contacto.length>0){
            console_log("Si existen tipo contactos enviados");
            await azureSqlClient("ENTIDAD_CONTACTO_TIPO")
            .where("ENTDADCONTACTO_ID", entidadcontacto_id)
            .del()
            .then(async () => {  
                console_log("Fue limpiados los contactos en la relacion");
                for (let index = 0; index < array_datos.length; index++) {
                    const element = array_datos[index];

                    const tipo_conta = await azureSqlClient("ENTIDAD_CONTACTO_TIPO")
                    .where("ENTDADCONTACTO_ID", entidadcontacto_id)
                    .where("TIPO_ID", element.toString().trim())
                    .first();

                    if(!tipo_conta){                     
                        //Registrar tipo        
                        const cod_tipo = element;
                        const cod_estado = 1;
                        const  entidad_contacto_tipo_id = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_CONTACTO_TIPO'});
                        let resinsert = await azureSqlClient("ENTIDAD_CONTACTO_TIPO")
                        .insert({
                            ENTIDADCONTACTOTIPO_ID          : entidad_contacto_tipo_id,
                            ENTDADCONTACTO_ID               : entidadcontacto_id,
                            ENTIDADCONTACTOTIPO_FECHA       : await cropa_fecha_hora_actual(),
                            TIPO_ID                         : cod_tipo,
                            ESTADO_ID                       : cod_estado
                        }).then(async () => {  
                            cantidad_tipo_contacto +=1;
                            console_log("Relacion creada ente tipo y entidad contacto");
                        })
                        .catch((e) => {
                            console_log(e.toString());                                        
                        });
                    }
            
            
                }
            })
            .catch((e) => {
                console_log(e.toString());                                        
            });
        }else{
            console_log("No existian tipo para el contacto en la relacion");
            for (let index = 0; index < array_datos.length; index++) {
                const element = array_datos[index];

                const tipo_conta = await azureSqlClient("ENTIDAD_CONTACTO_TIPO")
                .where("ENTDADCONTACTO_ID", entidadcontacto_id)
                .where("TIPO_ID", element.toString().trim())
                .first();

                if(!tipo_conta){    
                    console_log("Ingresa a la creacion");
                    //Registrar tipo        
                    const cod_tipo = element.toString().trim();
                    const cod_estado = 1;
                    const  entidad_contacto_tipo_id = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_CONTACTO_TIPO'});
                    let resinsert = await azureSqlClient("ENTIDAD_CONTACTO_TIPO")
                    .insert({
                        ENTIDADCONTACTOTIPO_ID          : entidad_contacto_tipo_id,
                        ENTDADCONTACTO_ID               : entidadcontacto_id,
                        ENTIDADCONTACTOTIPO_FECHA       : await cropa_fecha_hora_actual(),
                        TIPO_ID                         : cod_tipo,
                        ESTADO_ID                       : cod_estado
                    }).then(async () => {  
                        cantidad_tipo_contacto +=1;
                        console_log("Relacion creada ente tipo y entidad contacto");
                    })
                    .catch((e) => {
                        console_log(e.toString());                                        
                    });
                }
        
        
            }
        }

    }else{
       console_log("el Array se encuentra vacio para contacto cod tipo");
    }

    return cantidad_tipo_contacto;
}