const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");
const { insert_direccion_externa, update_direccion_externa, delete_direccion_externa, listar_direccion_externa, eliminar__direccionkb_oracle, eliminar_direccionkb_oracle } = require("./entidad_externas");

const NOMENCLATURA_FACTURACION = "FAC";
const PAIS_EL_SALVADOR = "El Salvador";

const errorDireccion = (mensaje) => ({ success: false, cod_mensaje: 1047, mensaje });

// Tamaños de ENTIDAD_DIRECCION en Azure. DIRCLIE_DIR de Oracle (CROPA y CROPAHN) también es de 200.
// Sin esta validación SQL Server responde "String or binary data would be truncated" y, con
// APP_DEBUG=false, el usuario solo ve el mensaje genérico.
const LARGOS_DIRECCION = [
    ['entidaddireccion_direccion', 'La dirección', 200],
    ['entidaddireccion_zona', 'La zona', 10],
    ['entidaddireccion_km', 'El KM', 10],
];

const validar_largos_direccion = (campos) => {
    for (const [campo, etiqueta, maximo] of LARGOS_DIRECCION) {
        const largo = String(campos[campo] ?? '').length;
        if (largo > maximo) {
            return errorDireccion(`${etiqueta} admite máximo ${maximo} caracteres y tiene ${largo}. Abrevie el texto e intente de nuevo.`);
        }
    }
    return null;
};

// El DTE v2 de El Salvador toma el receptor de la dirección FACTURACION activa del cliente, y el
// certificador no valida la ubicación: si el dato queda mal, se detecta hasta que Hacienda lo revisa.
const validar_direccion_facturacion_sv = async (campos) => {
    if (Number(campos.cod_estado) !== 1) return null;

    const [tipo, pais] = await Promise.all([
        azureSqlClient("TIPO").where("TIPO_ID", campos.cod_tipo).first(),
        azureSqlClient("PAIS").where("PAIS_ID", campos.cod_pais).first(),
    ]);
    if (String(tipo?.NOMENCLATURA ?? "").trim() !== NOMENCLATURA_FACTURACION) return null;
    if (String(pais?.PAIS_NOMBRE ?? "").trim() !== PAIS_EL_SALVADOR) return null;

    if (!campos.cod_depto || !campos.cod_muni || !campos.cod_distrito) {
        return errorDireccion("La dirección de facturación de El Salvador requiere departamento, municipio y distrito");
    }

    const [municipio, distrito] = await Promise.all([
        azureSqlClient("MUNICIPIO")
            .where("MUNICIPIO_ID", campos.cod_muni)
            .where("DEPARTAMENTO_ID", campos.cod_depto)
            .whereNotNull("MUNICIPIO_CODIGO")
            .first(),
        azureSqlClient("DISTRITO")
            .where("DISTRITO_ID", campos.cod_distrito)
            .where("MUNICIPIO_ID", campos.cod_muni)
            .where("DEPARTAMENTO_ID", campos.cod_depto)
            .where("ESTADO_ID", 1)
            .first(),
    ]);
    if (!municipio) return errorDireccion("El municipio no pertenece al departamento o no está en el catálogo de Hacienda");
    if (!distrito) return errorDireccion("El distrito no pertenece al municipio y departamento seleccionados o está inactivo");

    const otras = azureSqlClient("ENTIDAD_DIRECCION")
        .where("ENTIDAD_ID", campos.entidad_id)
        .where("TIPO_ID", campos.cod_tipo)
        .where("ESTADO_ID", 1);
    if (campos.entidaddireccion_id) otras.whereNot("ENTIDADDIRECCION_ID", campos.entidaddireccion_id);
    if (await otras.first()) {
        return errorDireccion("La entidad ya tiene otra dirección de facturación activa. Inactívela antes de continuar");
    }
    return null;
};

module.exports.validar_direccion_facturacion_sv = validar_direccion_facturacion_sv;

module.exports.getdatos_entidad_direccion = async (campos) => {
     //Parametros para paginar datos
     const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
     const datosxpagina = 2000;
 
     if('cod_tipo' in campos){
        try {
            const estructuraConsulta =  azureSqlClient({ED:"ENTIDAD_DIRECCION"})
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on( 'EN.ENTIDAD_ID', '=', 'ED.ENTIDAD_ID');
            })
            .leftJoin({ TI: "TIPO" }, function () {
                this.on( 'TI.TIPO_ID', '=', 'ED.TIPO_ID');
            })
            .leftJoin({ MU: "MUNICIPIO" }, function () {
                this.on( 'MU.MUNICIPIO_ID', '=', 'ED.MUNICIPIO_ID');
            })
            .leftJoin({ DD: "DEPARTAMENTO" }, function () {
                this.on( 'DD.DEPARTAMENTO_ID', '=', 'ED.DEPARTAMENTO_ID');
            })
            .leftJoin({ DI: "DISTRITO" }, function () {
                this.on( 'DI.DISTRITO_ID', '=', 'ED.DISTRITO_ID');
            })
            .leftJoin({ PA: "PAIS" }, function () {
                this.on( 'PA.PAIS_ID', '=', 'ED.PAIS_ID');
            })
            .leftJoin({ ENI: "ENTIDAD_IDENTIFICACION" }, function () {
                this.on( 'ENI.ENTIDAD_ID', '=', 'ED.ENTIDAD_ID');
            })
            .leftJoin({ IDE: "IDENTIFICACION" }, function () {
                this.on( 'IDE.IDENTIFICACION_ID', '=', 'ENI.IDENTIFICACION_ID');
            })
            .leftJoin({ ES: "ESTADO" }, function () {
                this.on( 'ES.ESTADO_ID', '=', 'ED.ESTADO_ID');
            });
    
            //Recupera solo el tipo de identidad
            //estructuraConsulta.where('ED.TIPO_ID',campos.cod_tipo)
            estructuraConsulta.where('IDE.TIPO_ID',campos.cod_tipo)
            //estructuraConsulta.where('IDE.TIPO_ID',campos.cod_tipo)
            
            estructuraConsulta.where('IDE.IDENTIFICACION_TIPO',"!=",campos.cod_tipo)

            //Filtros opcionales
            if(('entidaddireccion_id' in campos)){
                estructuraConsulta.where('ED.ENTIDADDIRECCION_ID',`${campos.entidaddireccion_id}`)
            }
            if(('entidad_id' in campos)){
                estructuraConsulta.where('ED.ENTIDAD_ID',`${campos.entidad_id}`)
            }
            if(('cod_pais' in campos)){
                estructuraConsulta.where('ED.PAIS_ID',`${campos.cod_pais}`)
            }
            if(('cod_estado' in campos)){
                estructuraConsulta.where('ED.ESTADO_ID',`${campos.cod_estado}`)
            }

            const total = await estructuraConsulta.clone()
            .count('ED.ENTIDADDIRECCION_ID as total')

            const data = await estructuraConsulta.select(
                "ED.ENTIDADDIRECCION_ID",
                "ENI.ENTIDADIDENTIFICACIO_NUMERO AS CODIGO_ENTIDAD",
                "EN.ENTIDAD_NOMBRE",
                "ED.ENTIDAD_ID",                    
                "ED.TIPO_ID AS COD_TIPO",
                "TI.TIPO_DESCRIPCION",
                "ED.ENTIDADDIRECCION_DIRECCION",
                "ED.ENTIDADDIRECCION_ZONA",
                "ED.ENTIDADDIRECCION_KM",
                "ED.MUNICIPIO_ID AS COD_MUNI",
                "MU.MUNICIPIO_NOMBRE AS NOMBRE_MUNI",
                "ED.DEPARTAMENTO_ID AS COD_DEPTO",
                "DD.DEPARTAMENTO_NOMBRE AS NOMBRE_DEPTO",
                "ED.DISTRITO_ID AS COD_DISTRITO",
                "DI.DISTRITO_NOMBRE AS NOMBRE_DISTRITO",
                "ED.PAIS_ID AS COD_PAIS",
                "PA.PAIS_NOMBRE AS NOMBRE_PAIS",
                "ES.ESTADO_ID AS COD_ESTADO",
                "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
                )
            .offset((pagina - 1) * datosxpagina)
            .limit(datosxpagina);
          
            const totalPages = Math.ceil(total[0].total / datosxpagina);                        
            return {"total_paginas" : totalPages, 'total_registros' : total[0].total  ,"data" : data};

       } catch (error) {
           return {"success" : false, "error" : error.toString()};
       }
    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar el atributo tipo entidad'};
    }
}

module.exports.inserta_entidad_direccion = async (campos) =>{
    if(('cod_tipo' in campos) && ('entidaddireccion_direccion' in campos) && ('cod_pais' in campos) 
        && ('entidad_id' in campos) && ('cod_estado' in campos)){
            campos.entidaddireccion_direccion = String(campos.entidaddireccion_direccion ?? '').trim();
            const error_largo = validar_largos_direccion(campos);
            if(error_largo) return error_largo;
            const error_sv = await validar_direccion_facturacion_sv(campos);
            if(error_sv) return error_sv;
            const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                    .where("ENTIDAD_ID", campos.entidad_id)
                                    .first();
        if(buscqueda_entidad){
            const buscqueda_entidad_dire = await azureSqlClient("ENTIDAD_DIRECCION")
                                        .where("ENTIDAD_ID",campos.entidad_id)
                                        .where("TIPO_ID",campos.cod_tipo)
                                        .where("ENTIDADDIRECCION_DIRECCION", campos.entidaddireccion_direccion)
                                        .where("ESTADO_ID", 1)
                                        .first();
            if(!buscqueda_entidad_dire){
                // Recupera el correlativo de la tabla entidad contacto.
               const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_DIRECCION'});
               if(idnuevo>0){
                   try {
                               let resinsert = await azureSqlClient("ENTIDAD_DIRECCION")
                                .insert({
                                   ENTIDADDIRECCION_ID         : idnuevo,
                                   ENTIDAD_ID                  : campos.entidad_id,
                                   TIPO_ID                     : campos.cod_tipo,
                                   ENTIDADDIRECCION_DIRECCION  : campos.entidaddireccion_direccion,
                                   ENTIDADDIRECCION_ZONA       : campos.entidaddireccion_zona,
                                   ENTIDADDIRECCION_KM         : campos.entidaddireccion_km,
                                   MUNICIPIO_ID                : campos.cod_muni,
                                   DEPARTAMENTO_ID             : campos.cod_depto,
                                   DISTRITO_ID                 : campos.cod_distrito ?? null,
                                   PAIS_ID                     : campos.cod_pais,
                                   ESTADO_ID                   : campos.cod_estado,
                                }).then(async () => {      
                                    await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'C', campos,'ENTIDAD_DIRECCION');
                                    console_log("Direccion creada para entidad correctamente: ", idnuevo.toString());
                                    if(buscqueda_entidad.TIPO_ID == 3 || buscqueda_entidad.TIPO_ID == 72){
                                        campos.tipo_entidad_id =buscqueda_entidad.TIPO_ID;
                                        const insert_externo = await insert_direccion_externa(campos)
                                        console_log(insert_externo)
                                    }
                                    return {'success' : true,
                                            "cod_mensaje" : 1041,
                                            'mensaje' : `Nueva direccion creada correctamente` ,
                                            'entidaddireccion_id' : idnuevo.toString()};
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
                return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Ya existe una direccion con los parametros enviados, consulte las existentes'};    
            }
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Entidad no fue localizada para asociar direccion, verifique'};    
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

// Los flujos sin distrito conservan el dato solo si no cambian país, departamento ni municipio.
const distrito_a_guardar = (campos, anterior) => {
    if ('cod_distrito' in campos) return campos.cod_distrito;
    return [['cod_pais', 'PAIS_ID'], ['cod_depto', 'DEPARTAMENTO_ID'], ['cod_muni', 'MUNICIPIO_ID']]
        .every(([campo, columna]) => String((campos[campo] === undefined ? anterior[columna] : campos[campo]) ?? '') === String(anterior[columna] ?? ''))
        ? anterior.DISTRITO_ID ?? null : null;
};

module.exports.actualizar_entidad_direccion = async (campos) => {
    if(('cod_tipo' in campos) && ('entidaddireccion_id' in campos) && ('entidaddireccion_direccion' in campos) 
        && ('cod_pais' in campos) && ('entidad_id' in campos) && ('cod_estado' in campos)){
            campos.entidaddireccion_direccion = String(campos.entidaddireccion_direccion ?? '').trim();
            const error_largo = validar_largos_direccion(campos);
            if(error_largo) return error_largo;
            const buscqueda_entidad_dire = await azureSqlClient("ENTIDAD_DIRECCION")
                                    .where("ENTIDADDIRECCION_ID", campos.entidaddireccion_id)
                                    .where("TIPO_ID",campos.cod_tipo)
                                    .where("ESTADO_ID", 1)
                                    .first();
        if(buscqueda_entidad_dire){
            const distrito = distrito_a_guardar(campos, buscqueda_entidad_dire);
            const error_sv = await validar_direccion_facturacion_sv({
                ...campos,
                cod_depto: campos.cod_depto === undefined ? buscqueda_entidad_dire.DEPARTAMENTO_ID : campos.cod_depto,
                cod_muni: campos.cod_muni === undefined ? buscqueda_entidad_dire.MUNICIPIO_ID : campos.cod_muni,
                cod_distrito: distrito,
            });
            if(error_sv) return error_sv;
            try {
                let resinsert = await azureSqlClient("ENTIDAD_DIRECCION")
                .where("ENTIDADDIRECCION_ID", campos.entidaddireccion_id)                        
                .update({                    
                    ENTIDAD_ID                  : campos.entidad_id,                    
                    ENTIDADDIRECCION_DIRECCION  : campos.entidaddireccion_direccion,
                    ENTIDADDIRECCION_ZONA       : campos.entidaddireccion_zona,
                    ENTIDADDIRECCION_KM         : campos.entidaddireccion_km,
                    MUNICIPIO_ID                : campos.cod_muni,
                    DEPARTAMENTO_ID             : campos.cod_depto,
                    DISTRITO_ID                 : distrito,
                    PAIS_ID                     : campos.cod_pais,
                    ESTADO_ID                   : campos.cod_estado,
                }).then(async () => {    
                    await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado,'U', buscqueda_entidad_dire,'ENTIDAD_DIRECCION');

                    //consumir servicio para actualizar en oracle
                    campos.fila_anterior =buscqueda_entidad_dire;
                    
                    //buscar entidad para validar si ya es un cliente
                    const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                    .where("ENTIDAD_ID", campos.entidad_id)
                                    .first();
                    if(buscqueda_entidad.TIPO_ID == 3){
                        const update_externo = await update_direccion_externa(campos)
                        console_log(update_externo)
                    }


                    console_log(`Direccion Entidad actualizada  ID:` , campos.entidaddireccion_id);
                 return {'success' : true,
                        "cod_mensaje" : 1031,
                         'mensaje' : `Direccion Entidad actualizada correctamente`,
                         'entidaddireccion_id' : campos.entidaddireccion_id.toString()};                        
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
            return {'success' : false,"cod_mensaje" : 1038, 'mensaje' : 'Direccion no localizada, verificar'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.eliminar_entidad_direccion = async (campos) => {
    if(('entidaddireccion_id' in campos) && ('entidad_id' in campos)){
        const buscqueda_entidad_dire = await azureSqlClient("ENTIDAD_DIRECCION")
        .where("ENTIDADDIRECCION_ID", campos.entidaddireccion_id)
        .where("ENTIDAD_ID", campos.entidad_id)
        .first();

        if(buscqueda_entidad_dire){
            const delregistro = await azureSqlClient("ENTIDAD_DIRECCION")
            .where("ENTIDADDIRECCION_ID", campos.entidaddireccion_id)
            .where("ENTIDAD_ID", campos.entidad_id)
            .del()
            .then(async result => {
                // Antes se usaba `entidad_id` sin definir: el DELETE ya había corrido, pero el ReferenceError
                // devolvía 1052, no quedaba bitácora y la dirección nunca se eliminaba en Oracle/Express/CTRLINV.
                await insertar_entidad_bitacora(campos.entidad_id,global.usuario.USUARIO_ID,campos.cod_estado ?? buscqueda_entidad_dire.ESTADO_ID,'D', buscqueda_entidad_dire,'ENTIDAD_DIRECCION');
                console_log(result);

                const buscqueda_entidad = await azureSqlClient("ENTIDAD")
                                .where("ENTIDAD_ID", campos.entidad_id)
                                .first();
                if(buscqueda_entidad.TIPO_ID == 3){
                    // node-backend ubica la copia en las otras BD por tipo y texto de la fila eliminada.
                    const update_externo = await delete_direccion_externa({ ...campos, fila_anterior: buscqueda_entidad_dire })
                    console_log(update_externo)
                }

                return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
            }).catch((e) => {
                console_log(e.toString());                    
                return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
            });

            return delregistro;

        }else{
            return {'success' : false, "cod_mensaje" : 1052,'mensaje' : 'No fue localizado la Direccion, verifique'};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
    }
}

// El código CROPA (identificación 12) se busca directo en ENTIDAD_IDENTIFICACION. Antes la consulta partía
// de ENTIDAD_DIRECCION: un cliente sin direcciones en Azure (por ejemplo, después de eliminarlas, que es
// un DELETE físico) devolvía 1052 aunque sí tuviera código CROPA y direcciones en Oracle.
const recupera_cod_cropa_entidad = async (entidad_id) => {
    const fila = await azureSqlClient("ENTIDAD_IDENTIFICACION")
                    .where("ENTIDAD_ID", entidad_id)
                    .where("IDENTIFICACION_ID", 12)
                    .select("ENTIDADIDENTIFICACIO_NUMERO")
                    .first();
    const cod_cropa = String(fila?.ENTIDADIDENTIFICACIO_NUMERO ?? '').trim();
    return cod_cropa || null;
};

module.exports.procesar_direccionkb_oracle = async(campos) => {
    if(/* ('entidaddireccion_id' in campos) && */ ('entidad_id' in campos)){
        try {
            const cod_cropa = await recupera_cod_cropa_entidad(campos.entidad_id);

            // Sin código CROPA el cliente no existe en Oracle: no tiene direcciones que mostrar.
            if (!cod_cropa) return [];

            const respuesta = await listar_direccion_externa({ cod_cropa });

            return respuesta;


            
        } catch (error) {
            return {
                success: false,
                mensaje: "Se ha presentado un error en la consulta, valida",
                error: error.toString()
            };
        }
    }else {
        return {
            success: false,
            cod_mensaje: 1052,
            mensaje: "No existen los parámetros requeridos (entidaddireccion_id, entidad_id)"
        };
    }
}


module.exports.eliminar_direccionkb_oracle = async(campos) => {
    if(('entidad_id' in campos) && ('tipo_dire' in campos) && ('corre_dire' in campos) /* && ('configuracion_id' in campos) */){
        try {
            const cod_cropa = await recupera_cod_cropa_entidad(campos.entidad_id);

            if (!cod_cropa) {
                return {
                    success: false,
                    cod_mensaje: 1052,
                    mensaje: "No se encontró el cod_cropa del cliente"
                };
            }

            const respuesta = await eliminar_direccionkb_oracle({
                cod_cropa,
                tipo_dire: campos.tipo_dire,
                corre_dire: campos.corre_dire
            })

            return respuesta;
                
        } catch (error) {
            return {
                success: false,
                mensaje:"Se ha presentado un error en la consulta, valida",
                error: error.toString()
            }
        }
    }else{
        return { 'success': false, "cod_mensaje": 1052, 'mensaje':'Debe enviar los parametros requeridos'}
    }
}

module.exports.lista_direccion_x_codcropa = async(campos) => {
    if('cod_cliente' in campos) {
        try {

            const fila_entidad = await azureSqlClient({EI:"ENTIDAD_IDENTIFICACION"})
                                      .where("EI.IDENTIFICACION_ID", 12)
                                      .where("EI.ENTIDADIDENTIFICACIO_NUMERO", campos.cod_cliente.trim())
                                      .first()
            campos.entidad_id = fila_entidad.ENTIDAD_ID;
            console.log("fila", fila_entidad)

            const estructuraConsulta = azureSqlClient({ED:"ENTIDAD_DIRECCION"})
                                       .whereIn("ED.TIPO_ID", [11, 146, 150])
                                       .where("ED.ESTADO_ID", 1)
                                       .where("ED.ENTIDAD_ID",campos.entidad_id)

            const det_direcciones = await estructuraConsulta
                                   .select(
                                    "ED.ENTIDADDIRECCION_ID",
                                    "ED.ENTIDADDIRECCION_DIRECCION"
                                   );
            return {
                success: true,
                cod_entidad: fila_entidad ? fila_entidad.ENTIDAD_ID : null,
                datos: det_direcciones
            }

        } catch (error) {
            return{
                success: false,
                mensaje: "Se ha presentado un error en la cunsulta, valida",
                error: error.toString()
            }
        }
    }
}
