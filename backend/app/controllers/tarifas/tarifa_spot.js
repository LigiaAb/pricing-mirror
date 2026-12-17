const { crear_coordinacion_cotizacion } = require("../admon/embarques/coordinacion_embarque");
const { recuperaAcualizaCorrelativoTabla } = require("../admon/obtienerCorrelativoGlobal")
const { insertar_tarifa_bitacora } = require("./tarifa_bitacora")
const moment = require("moment");
const { fcropa_fecha_hora_actual } = require("../../middlewares/middleware_fecha");

// Estado "autorizado" de la tarifa Spot (el mismo que usan los reportes).
const ESTADO_SPOT_AUTORIZADO = 81;

// RUBRO_ID NULL = spot de flete (todas las filas previas). Con valor = spot de ese rubro.
const fecha_autoriza_spot = async (campos, al_insertar) => {
    const usuario = campos.cod_usuario_autoriza_tarifaspot;
    const tiene_usuario = usuario != null && `${usuario}` !== "";
    const autorizado_al_crear = al_insertar && `${campos.cod_estado}` === `${ESTADO_SPOT_AUTORIZADO}`;
    return tiene_usuario || autorizado_al_crear
        ? { TARIFASPOT_FECHA_AUTORIZA: await fcropa_fecha_hora_actual() }
        : {};
}

// Mismo criterio de flete que el catálogo del front y cotizacion_documentosj (#657).
const es_rubro_flete_sql = "(R.ES_FLETE = 1 OR UPPER(R.RUBRO_NOMBRE) LIKE '%FLETE%')";

const es_estado_rechazado = async (trx, cod_estado) => {
    if (cod_estado == null || `${cod_estado}` === "") return false;
    const estado = await trx("ESTADO").where("ESTADO_ID", `${cod_estado}`).first("ESTADO_DESCRIPCION");
    return `${estado?.ESTADO_DESCRIPCION ?? ""}`.trim().toUpperCase() === "RECHAZADO";
}

/*
 * Spot rechazado: la versión vuelve del total Spot al total original en COTIZACION_DETALLE_RUBRO
 * (venta del rubro y total de su grupo). Rubro: TARIFASPOT_VENTA -> TARIFASPOT_VENTA_ORIGINAL.
 * Flete (RUBRO_ID NULL): TARIFASPOT_FLETE -> TARIFASPOT_FLETE_ORIGINAL. El IVA no lleva Spot.
 */
const restaurar_original_spot = async (trx, spot) => {
    const es_flete = spot.RUBRO_ID == null;
    const total_spot = Number(es_flete ? spot.TARIFASPOT_FLETE : spot.TARIFASPOT_VENTA);
    const total_original = Number(es_flete ? spot.TARIFASPOT_FLETE_ORIGINAL : spot.TARIFASPOT_VENTA_ORIGINAL);
    if (spot.TARIFASPOT_FLETE_ORIGINAL == null && es_flete) return 0; // Spot de flete previo: sin total original.
    if (!Number.isFinite(total_spot) || !Number.isFinite(total_original)) return 0;

    const consulta = trx({ CDR: "COTIZACION_DETALLE_RUBRO" })
        .leftJoin({ R: "RUBRO" }, function () {
            this.on('R.RUBRO_ID', '=', 'CDR.RUBRO_ID');
        })
        .where('CDR.COTIZACIONDETALLE_ID', `${spot.COTIZACIONDETALLE_ID}`)
        .whereRaw('ABS(CDR.COTDETRUB_VENTA_RUBRO - ?) < 0.0001', [total_spot]);
    if (es_flete) consulta.whereRaw(es_rubro_flete_sql);
    else consulta.where('CDR.RUBRO_ID', `${spot.RUBRO_ID}`);

    const filas = await consulta.select(
        'CDR.COTDETRUB_ID', 'CDR.GRUPORUBRO_NOMBRE', 'CDR.MONEDA_VENTA_ID', 'CDR.TIPO_PAGO_ID',
        'CDR.COTDETRUB_VENTA_RUBRO', 'CDR.COTDETRUB_VENTA_GRUPO'
    );
    const fila = filas[0];
    if (!fila) return 0;

    const diferencia = total_original - Number(fila.COTDETRUB_VENTA_RUBRO);
    const sin_grupo = Math.abs(Number(fila.COTDETRUB_VENTA_GRUPO) - Number(fila.COTDETRUB_VENTA_RUBRO)) < 0.0001;

    await trx("COTIZACION_DETALLE_RUBRO")
        .where('COTDETRUB_ID', `${fila.COTDETRUB_ID}`)
        .update({ COTDETRUB_VENTA_RUBRO: total_original, ...(sin_grupo ? { COTDETRUB_VENTA_GRUPO: total_original } : {}) });

    if (!sin_grupo) {
        // Cada fila del grupo (mismo nombre, moneda y tipo de pago) guarda el total del grupo.
        const grupo = trx("COTIZACION_DETALLE_RUBRO")
            .where('COTIZACIONDETALLE_ID', `${spot.COTIZACIONDETALLE_ID}`)
            .where('GRUPORUBRO_NOMBRE', fila.GRUPORUBRO_NOMBRE);
        if (fila.MONEDA_VENTA_ID == null) grupo.whereNull('MONEDA_VENTA_ID');
        else grupo.where('MONEDA_VENTA_ID', `${fila.MONEDA_VENTA_ID}`);
        if (fila.TIPO_PAGO_ID == null) grupo.whereNull('TIPO_PAGO_ID');
        else grupo.where('TIPO_PAGO_ID', `${fila.TIPO_PAGO_ID}`);
        await grupo.update({ COTDETRUB_VENTA_GRUPO: trx.raw('COTDETRUB_VENTA_GRUPO + ?', [diferencia]) });
    }
    return 1;
}

/*
 * Rechazar un Spot rechaza la versión completa (#656): los demás Spot de la versión pasan a
 * rechazado (cada uno vuelve a su total original) y la versión queda en el estado rechazado.
 * Solo UPDATE, dentro de la misma transacción.
 */
const rechazar_version_spot = async (trx, spot, campos) => {
    const otros = await trx("TARIFA_SPOT")
        .where('COTIZACIONDETALLE_ID', `${spot.COTIZACIONDETALLE_ID}`)
        .whereNot('TARIFASPOT_ID', `${spot.TARIFASPOT_ID}`)
        .where(function () {
            this.whereNull('ESTADO_ID').orWhereNot('ESTADO_ID', `${campos.cod_estado}`);
        });
    for (const otro of otros) {
        await trx("TARIFA_SPOT")
            .where('TARIFASPOT_ID', `${otro.TARIFASPOT_ID}`)
            .update({
                ESTADO_ID: campos.cod_estado,
                TARIFASPOT_USUARIO_AUTORIZA_ID: campos.cod_usuario_autoriza_tarifaspot,
                ...(await fecha_autoriza_spot(campos, false)),
            });
        await restaurar_original_spot(trx, otro);
    }
    await trx("COTIZACION_DETALLE")
        .where('COTIZACIONDETALLE_ID', `${spot.COTIZACIONDETALLE_ID}`)
        .update({ ESTADO_ID: campos.cod_estado });
}

module.exports.getlista_tarifa_spot = async (campos) => {
    const estructuraConsulta =  azureSqlClient({TS:"TARIFA_SPOT"})

    if(('cod_tarifa_spot' in campos)){
        estructuraConsulta.where('TS.TARIFASPOT_ID',`${campos.cod_tarifa_spot}`)
    }
    if(('cod_cotizaciondetalle' in campos)){
        estructuraConsulta.where('TS.COTIZACIONDETALLE_ID',`${campos.cod_cotizaciondetalle}`)
    }
    if(('cod_usuario_tarifaspot' in campos)){
        estructuraConsulta.where('TS.TARIFASPOT_USUARIO_ID',`${campos.cod_usuario_tarifaspot}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('TS.ESTADO_ID',`${campos.cod_estado}`)
    }
    if(('cod_rubro' in campos)){
        if(campos.cod_rubro == null || `${campos.cod_rubro}` === "" || `${campos.cod_rubro}` === "null"){
            estructuraConsulta.whereNull('TS.RUBRO_ID')
        }else{
            estructuraConsulta.where('TS.RUBRO_ID',`${campos.cod_rubro}`)
        }
    }

    const data = await estructuraConsulta.select(
        "TARIFASPOT_ID AS COD_TARIFA_SPOT",
        "COTIZACIONDETALLE_ID AS COD_COTIZACIONDETALLE" ,
        "TARIFASPOT_VENTA AS VENTA" ,
        "TARIFASPOT_COSTO AS COSTO" ,
        "TARIFASPOT_DOCUMENTO AS URL_DOCUMENTO" ,
        "TARIFASPOT_USUARIO_ID AS COD_USUARIO_TARIFASPOT" ,
        "TARIFASPOT_USUARIO_AUTORIZA_ID AS COD_USUARIO_AUTORIZA_TARIFASPOT",
        "ESTADO_ID AS COD_ESTADO" ,
        "TARIFASPOT_VENTA_ORIGINAL AS VENTA_ORIGINAL" ,
        "TARIFASPOT_COSTO_ORIGINAL AS COSTO_ORIGINAL" ,
        "TARIFASPOT_FLETE AS FLETE",
        "TARIFASPOT_FLETE_ORIGINAL AS FLETE_ORIGINAL",
        "TARIFASPOT_REASON_CODE AS REASON_CODE" ,
        "TARIFASPOT_JUSTIFICACION AS JUSIFICACION",
        "RUBRO_ID AS COD_RUBRO",
        "TARIFASPOT_FECHA_AUTORIZA AS FECHA_AUTORIZA"
    )
    return data;
}

module.exports.insertar_tarifa_spot = async (campos) => {
    if(('cod_cotizaciondetalle' in campos) && ('venta' in campos) && ('costo' in campos) && ('cod_estado' in campos)
    ){

        try {
            let resinsert = await azureSqlClient("TARIFA_SPOT")
            .insert({
                COTIZACIONDETALLE_ID: campos.cod_cotizaciondetalle ,
                TARIFASPOT_VENTA: campos.venta ,
                TARIFASPOT_COSTO: campos.costo ,
                TARIFASPOT_DOCUMENTO: campos.url_documento ,
                TARIFASPOT_USUARIO_ID: campos.cod_usuario_tarifaspot ,
                TARIFASPOT_USUARIO_AUTORIZA_ID: campos.cod_usuario_autoriza_tarifaspot,
                TARIFASPOT_VENTA_ORIGINAL: campos.venta_original,
                TARIFASPOT_COSTO_ORIGINAL: campos.costo_original,
                TARIFASPOT_FLETE: campos.flete,
                ...(('flete_original' in campos) ? { TARIFASPOT_FLETE_ORIGINAL: campos.flete_original } : {}),
                TARIFASPOT_REASON_CODE: campos.reason_code,
                TARIFASPOT_JUSTIFICACION: campos.jusificacion,
                ESTADO_ID: campos.cod_estado ,
                RUBRO_ID: campos.cod_rubro ?? null,
                ...(await fecha_autoriza_spot(campos, true)),
            })
            .returning("TARIFASPOT_ID")
            .then(async (tarifa) => {
                console.log('Nueva Tarifa Spot creado ID:' , tarifa[0]["TARIFASPOT_ID"].toString());
                return {'success' : true,
                        "cod_mensaje" : 1041,
                        'mensaje' : 'Tarifa Spot creada correctamente' ,
                        'cod_tarifa_spot' : tarifa[0]["TARIFASPOT_ID"].toString()};
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
            }
            );

            return resinsert;
            
        } catch (error) {

            return {'success' : false, 
                "cod_mensaje" : 1044,
                'error' : error.toString()};
        }

    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizar_tarifa_spot = async (campos) => {
    if(('cod_tarifa_spot' in campos) && ('cod_cotizaciondetalle' in campos) && ('venta' in campos) && ('costo' in campos) && ('cod_estado' in campos)){
        try {
            let dataActualiza = await azureSqlClient.transaction(async (trx) => {
            const previo = await trx("TARIFA_SPOT").where('TARIFASPOT_ID', `${campos.cod_tarifa_spot}`).first();
            await trx("TARIFA_SPOT")
            .where('TARIFASPOT_ID', `${campos.cod_tarifa_spot}`)
            .update({
                COTIZACIONDETALLE_ID: campos.cod_cotizaciondetalle ,
                TARIFASPOT_VENTA: campos.venta ,
                TARIFASPOT_COSTO: campos.costo ,
                TARIFASPOT_DOCUMENTO: campos.url_documento ,
                TARIFASPOT_USUARIO_ID: campos.cod_usuario_tarifaspot ,
                TARIFASPOT_USUARIO_AUTORIZA_ID: campos.cod_usuario_autoriza_tarifaspot,
                TARIFASPOT_VENTA_ORIGINAL: campos.venta_original,
                TARIFASPOT_COSTO_ORIGINAL: campos.costo_original,
                TARIFASPOT_FLETE: campos.flete,
                ...(('flete_original' in campos) ? { TARIFASPOT_FLETE_ORIGINAL: campos.flete_original } : {}),
                TARIFASPOT_REASON_CODE: campos.reason_code,
                TARIFASPOT_JUSTIFICACION: campos.jusificacion,
                ESTADO_ID: campos.cod_estado ,
                ...(('cod_rubro' in campos) ? { RUBRO_ID: campos.cod_rubro ?? null } : {}),
                ...(await fecha_autoriza_spot(campos, false)),
            });
            // Al pasar a rechazado (una sola vez), la versión vuelve al total original.
            if (previo && await es_estado_rechazado(trx, campos.cod_estado) && !(await es_estado_rechazado(trx, previo.ESTADO_ID))) {
                const actual = await trx("TARIFA_SPOT").where('TARIFASPOT_ID', `${campos.cod_tarifa_spot}`).first();
                await restaurar_original_spot(trx, actual);
                await rechazar_version_spot(trx, actual, campos);
            }
            })
            .then(() => {
                console.log('Tarifa Spot actualizada', campos.cod_tarifa_spot);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'Tarifa Spot actualizada correctamente',
                    'cod_tarifa_spot' : campos.cod_tarifa_spot};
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

module.exports.eliminar_tarifa_spot = async (campos) => {
    if(('cod_tarifa_spot' in campos)){          
        try {
            var getRuta = await azureSqlClient({TS:"TARIFA_SPOT"})
                .where("TS.TARIFASPOT_ID", `${campos.cod_tarifa_spot}`)
                .first();
            if(getRuta){
                let eliminar = await azureSqlClient('TARIFA_SPOT')
                .where('TARIFASPOT_ID', `${campos.cod_tarifa_spot}`)
                .del()
                .then(async result => {
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                });
                return eliminar;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Tarifa Spot no fue localizada'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}

module.exports.cargar_archivo_spot = async (campos) => {
    if(!campos.files){
        return {
            'success' : false, 
            "cod_mensaje" : 1090,
            'mensaje' : 'No se envio un archivo, verifique'
        };            
    }

    const archivo = campos.files.archivo;

    if('cod_tarifa_spot' in campos.body){

        const tarifa = await azureSqlClient({TS: "TARIFA_SPOT"})
        .leftJoin({ CD: "COTIZACION_DETALLE" }, function () {
            this.on( 'CD.COTIZACIONDETALLE_ID', '=', 'TS.COTIZACIONDETALLE_ID');
        })
        .leftJoin({ CC: "COTIZACION_CABECERA" }, function () {
            this.on( 'CC.COTIZACIONCABECERA_ID', '=', 'CD.COTIZACIONCABECERA_ID');
        })
        .where("TS.TARIFASPOT_ID", `${campos.body.cod_tarifa_spot}`)
        .first(
            "TS.TARIFASPOT_ID",
            "TS.COTIZACIONDETALLE_ID",
            "CD.COTIZACIONCABECERA_ID",
            "CC.ENTIDAD_ID",
            "CD.COTIZACIONDETALLE_VERSION"
        )

        if(!tarifa) return { 'success' : false, "cod_mensaje" : 1090, 'mensaje' : 'No se localizado la tarifa spot o la cotización.' };  

        try {
        //Procesar Archivo
            const ruta = `/cropa/cotizaciones/entidad_${tarifa.ENTIDAD_ID}/${tarifa.COTIZACIONCABECERA_ID}/359/VERSION_${tarifa.COTIZACIONDETALLE_VERSION}/`;
            let nombre_a_registrar = `${moment().unix()}_tarifa_spot.pdf`;
            let ruta_destino = `${ruta}`.replace(" ", "_");

            await sftpAzure_.writeFile(
                {
                    dir: `${ruta_destino}`,
                    file: archivo.data,
                    nombre: `${ruta_destino}${nombre_a_registrar}`,
                },
                false
            );

            await azureSqlClient("TARIFA_SPOT")
            .where('TARIFASPOT_ID', `${campos.body.cod_tarifa_spot}`)
            .update({ TARIFASPOT_DOCUMENTO: `${ruta_destino}${nombre_a_registrar}`})

            await crear_coordinacion_cotizacion({
                cod_cotizacion_cabecera: tarifa.COTIZACIONCABECERA_ID,
                cod_cotizaciondetalle: tarifa.COTIZACIONDETALLE_ID,
                cod_tip_doc: 359,
                url_documento: `${ruta_destino}${nombre_a_registrar}`
            })  
            
            return {
                success: true,
                cod_mensaje: 1041,
                mensaje: 'Documento cargado correctamente',
                cod_tarifa_spot: campos.body.cod_tarifa_spot,
                url_documento: `${ruta_destino}${nombre_a_registrar}`
            }
            
        } catch (error) {
            console.error(error);            
            return {"success" : false, "error" : error.toString()};            
        }   
    }         
}