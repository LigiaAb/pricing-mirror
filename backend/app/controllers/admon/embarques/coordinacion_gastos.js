
module.exports.getlista_coordinacion_gastos = async (campos) => {
    const estructuraConsulta = azureSqlClient({ CG: "COORDINACION_GASTOS" })

    if ('emb_gasto_id' in campos) {
        estructuraConsulta.where('CG.EMB_GASTO_ID', `${campos.emb_gasto_id}`);
    }
    if ('cod_rubro' in campos) {
        estructuraConsulta.where('CG.RUBRO_ID', `${campos.cod_rubro}`);
    }
    if ('gruporubro_nombre' in campos) {
        estructuraConsulta.where('CG.GRUPORUBRO_NOMBRE', `${campos.gruporubro_nombre}`);
    }
    if ('cod_servicio' in campos) {
        estructuraConsulta.where('CG.SERVICIO_ID', `${campos.cod_servicio}`);
    }
    if ('entidad_id' in campos) {
        estructuraConsulta.where('CG.ENTIDAD_ID', `${campos.entidad_id}`);
    }
    if ('cod_moneda_costo' in campos) {
        estructuraConsulta.where('CG.MONEDA_COSTO_ID', `${campos.cod_moneda_costo}`);
    }
    if ('cod_moneda_venta' in campos) {
        estructuraConsulta.where('CG.MONEDA_VENTA_ID', `${campos.cod_moneda_venta}`);
    }
    if ('clasificacion' in campos) {
        estructuraConsulta.where('CG.SERVICIO_CLASIFICACION', `${campos.clasificacion}`);
    }
    if ('cod_tipo_pago' in campos) {
        estructuraConsulta.where('CG.TIPO_PAGO_ID', `${campos.cod_tipo_pago}`);
    }
    if ('cod_tipo_facturacion' in campos) {
        estructuraConsulta.where('CG.TIPO_FACTURACION_ID', `${campos.cod_tipo_facturacion}`);
    }
    if ('cod_tipo_calculo' in campos) {
        estructuraConsulta.where('CG.TIPO_CALCULO_ID', `${campos.cod_tipo_calculo}`);
    }
    if ('gasto_facturado' in campos) {
        estructuraConsulta.where('CG.EMBGASTO_FACTURADO', `${campos.gasto_facturado}`);
    }
    if ('embarque_id' in campos) {
        estructuraConsulta.where('CG.EMBARQUE_ID', `${campos.embarque_id}`);
    }
    if ('embarque_version' in campos) {
        estructuraConsulta.where('CG.EMBARQUE_VERSION', `${campos.embarque_version}`);
    }

    const data = await estructuraConsulta.select(
        'CG.EMB_GASTO_ID AS EMB_GASTO_ID',
        'CG.RUBRO_ID AS COD_RUBRO',
        'CG.GRUPORUBRO_NOMBRE AS GRUPORUBRO_NOMBRE',
        'CG.EMBGASTO_COSTO_RUBRO AS COSTO_RUBRO',
        'CG.EMBGASTO_COSTO_GRUPO AS COSTO_GRUPO',
        'CG.SERVICIO_ID AS COD_SERVICIO',
        'CG.ENTIDAD_ID AS ENTIDAD_ID',
        'CG.EMBGASTO_VENTA_RUBRO AS VENTA_RUBRO',
        'CG.EMBGASTO_VENTA_GRUPO AS VENTA_GRUPO',
        'CG.MONEDA_COSTO_ID AS COD_MONEDA_COSTO',
        'CG.MONEDA_VENTA_ID AS COD_MONEDA_VENTA',
        'CG.SERVICIO_CLASIFICACION AS CLASIFICACION',
        'CG.TIPO_PAGO_ID AS COD_TIPO_PAGO',
        'CG.TIPO_FACTURACION_ID AS COD_TIPO_FACTURACION',
        'CG.TIPO_CALCULO_ID AS COD_TIPO_CALCULO',
        'CG.EMBGASTO_FACTURADO AS GASTO_FACTURADO',
        'CG.JSON_CALCULO AS JSON_CALCULO',
        'CG.COTIZACIONCABECERA_ID AS COD_COTIZACION_CABECERA',
        'CG.COTIZACIONDETALLE_ID AS COD_COTIZACIONDETALLE',
        'CG.COTIZACIONDETALLE_VERSION',
        'CG.EMBARQUE_ID',
        'CG.EMBARQUE_VERSION',
        'CG.METODO_ID AS COD_METODO',
        'CG.EMBGASTO_RATE_COSTO AS RATE_COSTO',
        'CG.EMBGASTO_RATE_VENTA AS RATE_VENTA',
        "CG.SERVICIO_SIGLAS",
        "CG.SALDO_COSTO"
    );

    return data;
};

module.exports.insertar_coordinacion_gastos = async (campos) => {
    if (
        ('cod_rubro' in campos) &&
        ('gruporubro_nombre' in campos) &&
        ('costo_rubro' in campos) &&
        ('costo_grupo' in campos) &&
        ('cod_servicio' in campos) &&
        ('entidad_id' in campos) &&
        ('venta_rubro' in campos) &&
        ('venta_grupo' in campos) &&
        ('cod_moneda_costo' in campos) &&
        ('cod_moneda_venta' in campos) &&
        ('clasificacion' in campos) &&
        ('cod_tipo_pago' in campos) &&
        ('cod_tipo_facturacion' in campos) &&
        ('cod_tipo_calculo' in campos) &&
        ('gasto_facturado' in campos)
    ) {
        try {
            let resinsert = await azureSqlClient("COORDINACION_GASTOS")
                .insert({
                    RUBRO_ID: campos.cod_rubro,
                    GRUPORUBRO_NOMBRE: campos.gruporubro_nombre,
                    EMBGASTO_COSTO_RUBRO: campos.costo_rubro,
                    EMBGASTO_COSTO_GRUPO: campos.costo_grupo,
                    SERVICIO_ID: campos.cod_servicio,
                    ENTIDAD_ID: campos.entidad_id,
                    EMBGASTO_VENTA_RUBRO: campos.venta_rubro,
                    EMBGASTO_VENTA_GRUPO: campos.venta_grupo,
                    MONEDA_COSTO_ID: campos.cod_moneda_costo,
                    MONEDA_VENTA_ID: campos.cod_moneda_venta,
                    SERVICIO_CLASIFICACION: campos.clasificacion,
                    TIPO_PAGO_ID: campos.cod_tipo_pago,
                    TIPO_FACTURACION_ID: campos.cod_tipo_facturacion,
                    TIPO_CALCULO_ID: campos.cod_tipo_calculo,
                    EMBGASTO_FACTURADO: campos.gasto_facturado,
                    JSON_CALCULO: campos.json_calculo,
                    COTIZACIONCABECERA_ID: campos.cod_cotizacion_cabecera,
                    COTIZACIONDETALLE_ID: campos.cod_cotizaciondetalle,
                    COTIZACIONDETALLE_VERSION : campos.cotizaciondetalle_version,
                    EMBARQUE_ID: campos.embarque_id,
                    EMBARQUE_VERSION: campos.embarque_version,
                    METODO_ID: campos.cod_metodo,
                    embgasto_rate_costo: campos.rate_costo,
                    EMBGASTO_RATE_VENTA: campos.rate_venta,
                    SALDO_COSTO: campos.saldo_costo
                })
                .returning('EMB_GASTO_ID')
                .then(async (gasto) => {
                    console.log('Nuevo COORDINACION_GASTO creado ID:', gasto[0]['EMB_GASTO_ID']);


                    //actualizar version en cabecera de la coordinacion
                    await azureSqlClient("COORDINACION")
                    .where("EMBARQUE_ID", campos.embarque_id)
                    .update({
                        VERSION : campos.embarque_version
                    })
                    .then(async (response) => {
                        console_log("Se actualizo la version de la cabecera coordinacion", campos.emb_gasto_id, "A la version", campos.embarque_version);
                    })
                    .catch((e) => {
                        console_log(e.toString());
                        return { success: false, cod_mensaje: 1042, error: e.toString() };
                    });

                    return {
                        success: true,
                        cod_mensaje: 1041,
                        mensaje: 'COORDINACION_GASTO creado correctamente',
                        emb_gasto_id: gasto[0]['EMB_GASTO_ID'].toString()
                    };
                }).catch((e) => {
                    console_log(e.toString());
                    return { success: false, cod_mensaje: 1042, error: e.toString() };
                });

            return resinsert;

        } catch (error) {
            return { success: false, cod_mensaje: 1044, error: error.toString() };
        }
    } else {
        return { success: false, cod_mensaje: 1043, mensaje: 'Faltan parámetros requeridos, verifique' };
    }
};

module.exports.actualizar_coordinacion_gastos = async (campos) => {
    if (
        ('emb_gasto_id' in campos) &&
        ('cod_rubro' in campos) &&
        ('gruporubro_nombre' in campos) &&
        ('costo_rubro' in campos) &&
        ('costo_grupo' in campos) &&
        ('cod_servicio' in campos) &&
        ('entidad_id' in campos) &&
        ('venta_rubro' in campos) &&
        ('venta_grupo' in campos) &&
        ('cod_moneda_costo' in campos) &&
        ('cod_moneda_venta' in campos) &&
        ('clasificacion' in campos) &&
        ('cod_tipo_pago' in campos) &&
        ('cod_tipo_facturacion' in campos) &&
        ('cod_tipo_calculo' in campos)
    ) {
        try {
            let dataActualiza = await azureSqlClient("COORDINACION_GASTOS")
                .where('EMB_GASTO_ID', `${campos.emb_gasto_id}`)
                .update({
                    RUBRO_ID: campos.cod_rubro,
                    GRUPORUBRO_NOMBRE: campos.gruporubro_nombre,
                    EMBGASTO_COSTO_RUBRO: campos.costo_rubro,
                    EMBGASTO_COSTO_GRUPO: campos.costo_grupo,
                    SERVICIO_ID: campos.cod_servicio,
                    ENTIDAD_ID: campos.entidad_id,
                    EMBGASTO_VENTA_RUBRO: campos.venta_rubro,
                    EMBGASTO_VENTA_GRUPO: campos.venta_grupo,
                    MONEDA_COSTO_ID: campos.cod_moneda_costo,
                    MONEDA_VENTA_ID: campos.cod_moneda_venta,
                    SERVICIO_CLASIFICACION: campos.clasificacion,
                    TIPO_PAGO_ID: campos.cod_tipo_pago,
                    TIPO_FACTURACION_ID: campos.cod_tipo_facturacion,
                    TIPO_CALCULO_ID: campos.cod_tipo_calculo,
                    EMBGASTO_FACTURADO: campos.gasto_facturado,
                    JSON_CALCULO: campos.json_calculo,
                    COTIZACIONCABECERA_ID: campos.cod_cotizacion_cabecera,
                    COTIZACIONDETALLE_ID: campos.cod_cotizaciondetalle,
                    COTIZACIONDETALLE_VERSION : campos.cotizaciondetalle_version,
                    EMBARQUE_ID: campos.embarque_id,
                    EMBARQUE_VERSION: campos.embarque_version,
                    METODO_ID: campos.cod_metodo,
                    EMBGASTO_RATE_COSTO: campos.rate_costo,
                    EMBGASTO_RATE_VENTA: campos.rate_venta,
                    SALDO_COSTO: campos.saldo_costo
                }).then(() => {
                    console.log('COORDINACION_GASTO actualizado', campos.emb_gasto_id);
                    return {
                        success: true,
                        cod_mensaje: 1031,
                        mensaje: 'COORDINACION_GASTO actualizado correctamente',
                        emb_gasto_id: campos.emb_gasto_id
                    };
                }).catch((e) => {
                    console_log(e.toString());
                    return { success: false, cod_mensaje: 1042, error: e.toString() };
                });

            return dataActualiza;

        } catch (error) {
            return { success: false, cod_mensaje: 1044, error: error.toString() };
        }
    } else {
        return { success: false, cod_mensaje: 1043, mensaje: 'Faltan parámetros requeridos, verifique' };
    }
};

module.exports.eliminar_coordinacion_gastos = async (campos) => {
    if ('emb_gasto_id' in campos) {
        try {
            var busqueda = await azureSqlClient({ CG: "COORDINACION_GASTOS" })
                .where("CG.EMB_GASTO_ID", `${campos.emb_gasto_id}`)
                .first();

            if (busqueda) {
                let eliminar = await azureSqlClient("COORDINACION_GASTOS")
                    .where('EMB_GASTO_ID', `${campos.emb_gasto_id}`)
                    .del()
                    .then(async result => {
                        console.log(result);
                        return { success: true, cod_mensaje: 1051, mensaje: 'COORDINACION_GASTO eliminado correctamente' };
                    }).catch((e) => {
                        console_log(e.toString());
                        return { success: false, cod_mensaje: 1052, error: e.toString() };
                    });

                return eliminar;
            } else {
                return { success: false, cod_mensaje: 1054, mensaje: 'COORDINACION_GASTOS no fue localizado' };
            }

        } catch (error) {
            return { success: false, cod_mensaje: 1052, error: error.toString() };
        }
    } else {
        return { success: false, cod_mensaje: 1053, mensaje: 'Debe de enviar el parámetro' };
    }
};

module.exports.getultima_version_coordinacion = async (campos) => {
    if("EMBARQUE_ID" in campos){
        const consultaVersion = await azureSqlClient({ CG: "COORDINACION_GASTOS" })
        .where('CG.EMBARQUE_ID', `${campos.EMBARQUE_ID}`)
        .max('CG.EMBARQUE_VERSION AS EMBARQUE_VERSION')
        return consultaVersion[0]
    } else {
        return {"EMBARQUE_VERSION": null}
    }
};

module.exports.getultima_version_gastos = async (campos) => {

    if(!("embarque_id" in campos)){
        return { success: false, cod_mensaje: 1043, mensaje: 'Faltan parámetros requeridos, verifique' }; 
    }

    let version = await this.getultima_version_coordinacion({EMBARQUE_ID: campos.embarque_id})
    if(!version.EMBARQUE_VERSION){
        return { success: false, cod_mensaje: 1043, mensaje: 'No existe una version de rubros validos para este embarque' }; 
    }

    const data = await azureSqlClient({ CG: "COORDINACION_GASTOS" })
    .leftJoin({ R: "RUBRO" }, function () {
        this.on( 'CG.RUBRO_ID', '=', 'R.RUBRO_ID');
    })
    .where('CG.EMBARQUE_ID', `${campos.embarque_id}`)
    .where('CG.EMBARQUE_VERSION', `${version.EMBARQUE_VERSION}`)
    .select(
        'CG.EMB_GASTO_ID AS EMB_GASTO_ID',
        'CG.RUBRO_ID AS COD_RUBRO',
        'R.RUBRO_NOMBRE',
        'CG.GRUPORUBRO_NOMBRE AS GRUPORUBRO_NOMBRE',
        'CG.EMBGASTO_COSTO_RUBRO AS COSTO_RUBRO',
        'CG.EMBGASTO_COSTO_GRUPO AS COSTO_GRUPO',
        'CG.SERVICIO_ID AS COD_SERVICIO',
        'CG.ENTIDAD_ID AS ENTIDAD_ID',
        'CG.EMBGASTO_VENTA_RUBRO AS VENTA_RUBRO',
        'CG.EMBGASTO_VENTA_GRUPO AS VENTA_GRUPO',
        'CG.MONEDA_COSTO_ID AS COD_MONEDA_COSTO',
        'CG.MONEDA_VENTA_ID AS COD_MONEDA_VENTA',
        'CG.SERVICIO_CLASIFICACION AS CLASIFICACION',
        'CG.TIPO_PAGO_ID AS COD_TIPO_PAGO',
        'CG.TIPO_FACTURACION_ID AS COD_TIPO_FACTURACION',
        'CG.TIPO_CALCULO_ID AS COD_TIPO_CALCULO',
        'CG.EMBGASTO_FACTURADO AS GASTO_FACTURADO',
        'CG.JSON_CALCULO AS JSON_CALCULO',
        'CG.COTIZACIONCABECERA_ID AS COD_COTIZACION_CABECERA',
        'CG.COTIZACIONDETALLE_ID AS COD_COTIZACIONDETALLE',
        'CG.COTIZACIONDETALLE_VERSION',
        'CG.EMBARQUE_ID',
        'CG.EMBARQUE_VERSION',
        'CG.METODO_ID AS COD_METODO',
        'CG.EMBGASTO_RATE_COSTO AS RATE_COSTO',
        'CG.EMBGASTO_RATE_VENTA AS RATE_VENTA',
        "CG.SERVICIO_SIGLAS",
        "CG.SALDO_COSTO"
    );
    return data;
};

module.exports.copiar_datos_cotizacion_embarque = async (campos) => {
    if(("cod_cotizaciondetalle" in campos) && ("embarque_id" in campos) && ("embarque_version" in campos)){

        // OBTENER DATOS COTIZACION
        const lista_rubros = await azureSqlClient({ CDR: "COTIZACION_DETALLE_RUBRO" })
        .leftJoin({ CD: "COTIZACION_DETALLE" }, function () {
            this.on( 'CD.COTIZACIONDETALLE_ID', '=', 'CDR.COTIZACIONDETALLE_ID');
        })
        .leftJoin({ CC: "COTIZACION_CABECERA" }, function () {
            this.on( 'CD.COTIZACIONCABECERA_ID', '=', 'CC.COTIZACIONCABECERA_ID');
        })
        .leftJoin({ S:"SERVICIO" }, function () {
            this.on( 'S.SERVICIO_ID', '=', 'CDR.SERVICIO_ID');
        })
        // .where('CDR.COTDETRUB_ID', `${campos.cod_detallerubro}`)
        .where('CDR.COTIZACIONDETALLE_ID', `${campos.cod_cotizaciondetalle}`)
        .select(
            'CD.COTIZACIONCABECERA_ID',
            'CD.COTIZACIONDETALLE_VERSION',
            'CDR.COTIZACIONDETALLE_ID',
            'CDR.ENTIDAD_ID',
            'CDR.RUBRO_ID',
            'CDR.GRUPORUBRO_NOMBRE',
            'CDR.COTDETRUB_COSTO_RUBRO',
            'CDR.COTDETRUB_COSTO_GRUPO',
            'CDR.COTDETRUB_VENTA_RUBRO',
            'CDR.COTDETRUB_VENTA_GRUPO',
            'CDR.MONEDA_COSTO_ID', 
            'CDR.MONEDA_VENTA_ID', 
            'CDR.SERVICIO_ID',
            'S.SERVICIO_SIGLAS AS SIGLAS', 
            'CDR.SERVICIO_CLASIFICACION',
            'CDR.TIPO_PAGO_ID',
            'CDR.TIPO_FACTURACION_ID',
            'CDR.TIPO_CALCULO_ID',
            'CDR.METODO_ID',
            'CDR.COTDETRUB_RATE_COSTO',
            'CDR.COTDETRUB_RATE_VENTA',
            'CC.ENTIDADCONTACTO_ID'
        )
        .groupBy(
            'CD.COTIZACIONCABECERA_ID',
            'CD.COTIZACIONDETALLE_VERSION',
            'CDR.COTIZACIONDETALLE_ID',
            'CDR.ENTIDAD_ID',
            'CDR.RUBRO_ID',
            'CDR.GRUPORUBRO_NOMBRE',
            'CDR.COTDETRUB_COSTO_RUBRO',
            'CDR.COTDETRUB_COSTO_GRUPO',
            'CDR.COTDETRUB_VENTA_RUBRO',
            'CDR.COTDETRUB_VENTA_GRUPO',
            'CDR.MONEDA_COSTO_ID', 
            'CDR.MONEDA_VENTA_ID', 
            'CDR.SERVICIO_ID',
            'CDR.SERVICIO_CLASIFICACION',
            'CDR.TIPO_PAGO_ID',
            'CDR.TIPO_FACTURACION_ID',
            'CDR.TIPO_CALCULO_ID',
            'CDR.METODO_ID',
            'S.SERVICIO_SIGLAS',
            'CDR.COTDETRUB_RATE_COSTO',
            'CDR.COTDETRUB_RATE_VENTA' ,
            'CC.ENTIDADCONTACTO_ID' 
        )

        const lista_criterios = await azureSqlClient({ CDC: "COTIZACION_DETALLE_CRITERIO" })
        .leftJoin({ C: "CRITERIO" }, function () {
            this.on( 'C.CRITERIO_ID', '=', 'CDC.CRITERIO_ID');
        }) 
        .where('CDC.COTIZACIONDETALLE_ID', `${campos.cod_cotizaciondetalle}`)
        .select(
            'CDC.DETCOTCRITERIO_ID',
            'CDC.COTIZACIONDETALLE_ID',
            'CDC.CRITERIO_ID',
            'CDC.DETCOTCRITERIO_VALOR',
            'C.CRITERIO_CAMPO AS CAMPO', 
        );

        const lista_dimensiones = await azureSqlClient({ CDD: "COTIZACION_DETALLE_DIMENSION" })
        .where('CDD.COTIZACIONDETALLE_ID', `${campos.cod_cotizaciondetalle}`)
        .select("*");

        const lista_legs = await azureSqlClient({ CL: "COTIZACION_LEGS" })
        .leftJoin({ PUO: "PUNTO_ENLACE" }, function () {
            this.on( 'PUO.PUNTOENLACE_ID', '=', 'CL.PUNTOENLACE_ID_ORIGEN');
        })
        .leftJoin({ PUD: "PUNTO_ENLACE" }, function () {
            this.on( 'PUD.PUNTOENLACE_ID', '=', 'CL.PUNTOENLACE_ID_DESTINO');
        })
        .where('CL.COTIZACIONDETALLE_ID', `${campos.cod_cotizaciondetalle}`)
        .select(
            "CL.COT_LEGS_ID",
            "CL.COTIZACIONDETALLE_ID",
            "CL.ORDEN",
            "CL.TIPO_ID_TRANSPORTE",
            "PUO.PAIS_ID AS PAIS_ID_ORIGEN",      
            "CL.PUNTOENLACE_ID_ORIGEN",
            "PUD.PAIS_ID AS PAIS_ID_DESTINO",
            "CL.PUNTOENLACE_ID_DESTINO",
            "CL.RATE",
            "CL.COSTO",
            "CL.ESTADO_ID",
            "CL.ENTIDAD_ID_PROV_TRANS",
        );

        // COPIAR DATOS EN EMBARQUE
        // FORMATEAR
        const lista_rubros_gastos = lista_rubros.map(rubro => ({
            RUBRO_ID: rubro.RUBRO_ID,
            GRUPORUBRO_NOMBRE: rubro.GRUPORUBRO_NOMBRE,
            EMBGASTO_COSTO_RUBRO : rubro.COTDETRUB_COSTO_RUBRO,
            EMBGASTO_COSTO_GRUPO : rubro.COTDETRUB_COSTO_GRUPO,
            EMBGASTO_VENTA_RUBRO : rubro.COTDETRUB_VENTA_RUBRO,
            EMBGASTO_VENTA_GRUPO : rubro.COTDETRUB_VENTA_GRUPO,
            SERVICIO_ID : rubro.SERVICIO_ID,
            SERVICIO_SIGLAS : rubro.SIGLAS,
            ENTIDAD_ID: rubro.ENTIDAD_ID,
            MONEDA_COSTO_ID : rubro.MONEDA_COSTO_ID,
            MONEDA_VENTA_ID : rubro.MONEDA_VENTA_ID,
            SERVICIO_CLASIFICACION : rubro.SERVICIO_CLASIFICACION,
            TIPO_PAGO_ID: rubro.TIPO_PAGO_ID,
            TIPO_FACTURACION_ID : rubro.TIPO_FACTURACION_ID,
            TIPO_CALCULO_ID : rubro.TIPO_CALCULO_ID,
            METODO_ID: rubro.METODO_ID,
            EMBGASTO_FACTURADO : 0,
            COTIZACIONCABECERA_ID : rubro.COTIZACIONCABECERA_ID,
            COTIZACIONDETALLE_ID: rubro.COTIZACIONDETALLE_ID,
            COTIZACIONDETALLE_VERSION : rubro.COTIZACIONDETALLE_VERSION,
            EMBARQUE_ID : campos.embarque_id,
            EMBARQUE_VERSION : campos.embarque_version || 1,
            EMBGASTO_RATE_COSTO: rubro.COTDETRUB_RATE_COSTO,
            EMBGASTO_RATE_VENTA: rubro.COTDETRUB_RATE_VENTA,
            SALDO_COSTO: rubro.COTDETRUB_COSTO_RUBRO,
        }))

        const lista_criterios_gastos = lista_criterios.map(criterio => ({
            EMBARQUE_ID: campos.embarque_id,
            EMBARQUE_VERSION: campos.embarque_version || 1,
            CRITERIO_ID: criterio.CRITERIO_ID,
            EMBGASTOCRITERIO_VALOR: criterio.DETCOTCRITERIO_VALOR
        }))

        const lista_dimensiones_gastos = await Promise.all(
            lista_dimensiones.map( async dimension => ({
                EMBARQUE_ID             : campos.embarque_id,
                BULTOS                  : dimension.COTDETDIM_CANTIDAD,
                TIPO_ID_UNIDAD_MEDIDA   : dimension.COTDETDIM_UNIDAD_MEDIDA,
                TIPO_ID_UNIDAD_PESO     : dimension.COTDETDIM_UNIDAD_PESO,
                PESO                    : dimension.COTDETDIM_TOTAL_PESO,
                VOLUMEN                 : dimension.COTDETDIM_TOTAL_VOLUMEN,
                ALTO                    : dimension.COTDETDIM_ALTO,
                ANCHO                   : dimension.COTDETDIM_ANCHO,
                LARGO                   : dimension.COTDETDIM_LARGO,
                CW                      : dimension.COTDETDIM_TOTAL_CW,
                ESTADO_ID               : 1,
                FECHA_REGISTRO          : await cropa_fecha_hora_actual()
            }))
        )

        const lista_legs_gastos = await Promise.all(
            lista_legs.map( async legs => ({
                EMBARQUE_ID             : campos.embarque_id,
                ORDEN                   : legs.ORDEN,
                TIPO_ID_TRANSPORTE      : legs.TIPO_ID_TRANSPORTE,
                PAIS_ID_ORIGEN          : legs.PAIS_ID_ORIGEN,
                PAIS_ID_DESTINO         : legs.PAIS_ID_DESTINO,
                PUNTOENLACE_ID_ORIGEN   : legs.PUNTOENLACE_ID_ORIGEN,
                PUNTOENLACE_ID_DESTINO  : legs.PUNTOENLACE_ID_DESTINO,
                ENTIDAD_ID_PROV_TRANS   : legs.ENTIDAD_ID_PROV_TRANS,
                COSTO_ESTIMADO          : 0,
                COSTO_REAL              : 0,
                USUARIO_ID_REGISTRA     : global.usuario.USUARIO_ID,
                ESTADO_ID               : 1,
                FECHA_REGISTRO          : await cropa_fecha_hora_actual()
            }))
        )

        let contacto = null
        if(lista_rubros.length > 0){
            contacto = {
                EMBARQUE_ID         : campos.embarque_id,
                ENTIDADCONTACTO_ID  : lista_rubros[0].ENTIDADCONTACTO_ID,
                FECHA_REGISTRO      : await cropa_fecha_hora_actual(),
                USUARIO_ID_AGREGA   : global.usuario.USUARIO_ID,
            }
        }
         
        const insert_gastos = azureSqlClient.transaction(async (trx) => {
            if(lista_rubros_gastos.length > 0){
                await trx("COORDINACION_GASTOS")
                .insert(lista_rubros_gastos)
            }
            if(lista_criterios_gastos.length > 0){
                await trx("COORDINACION_GASTOS_CRITERIO")
                .insert(lista_criterios_gastos)
            }
            if(lista_dimensiones_gastos.length > 0){
                await trx("COORDINACION_CARGA")
                .insert(lista_dimensiones_gastos)
            }
            if(lista_legs_gastos.length > 0){
                await trx("COORDINACION_LEGS")
                .insert(lista_legs_gastos)
            }
            if(!!contacto){
                await trx("COORDINACION_CONTACTOS")
                .insert(contacto)
            }
            await trx("COORDINACION")
            .where("EMBARQUE_ID", `${campos.embarque_id}`)
            .update({
                "VERSION": campos.embarque_version || 1
            })
        })
        .then(() => {
            console.log('Se han insertado los gastos y criterios');
            return {
                success: true,
                cod_mensaje: 1041,
                mensaje: 'Se han insertado los gastos y criterios'
            };
        })
        .catch(function (e) {
           console_log(e.toString());
            return { success: false, cod_mensaje: 1042, error: e.toString() };
        });

        return insert_gastos
    } else {
       return { success: false, cod_mensaje: 1043, mensaje: 'Faltan parámetros requeridos, verifique' }; 
    }
};

module.exports.recalcular_embarque = async (campos) => {

    if(('embarque_id' in campos) && ('embarque_version' in campos) 
        && ('criterios' in campos)
    ){

        let puntos_enlace = await cache_puntos_enlace()
        let gastos_actualizados = []
        let porcentajes_temporales = []
        const criterios = campos.criterios
        
        const embarque_version = await this.getultima_version_coordinacion({EMBARQUE_ID: campos.embarque_id}) 
        if(embarque_version.EMBARQUE_VERSION == null){
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'No se ha creado una versión sobre la cual realizar el calculo.'};
        }     

        const rubros = await azureSqlClient({CG:"COORDINACION_GASTOS"})
        .where('CG.EMBARQUE_ID', campos.embarque_id)
        .where('CG.EMBARQUE_VERSION', campos.embarque_version)
        .leftJoin({R:"RUBRO"}, function () {
            this.on( 'R.RUBRO_ID', '=', 'CG.RUBRO_ID');
        })
        .leftJoin({ S:"SERVICIO" }, function () {
            this.on( 'S.SERVICIO_ID', '=', 'CG.SERVICIO_ID');
        })
        .select(
            'CG.EMB_GASTO_ID',
            'CG.RUBRO_ID',
            'R.RUBRO_NOMBRE', 
            'CG.GRUPORUBRO_NOMBRE',
            'CG.EMBGASTO_COSTO_RUBRO',
            'CG.EMBGASTO_COSTO_GRUPO',
            'CG.SERVICIO_ID',
            'CG.ENTIDAD_ID',
            'CG.EMBGASTO_VENTA_RUBRO',
            'CG.EMBGASTO_VENTA_GRUPO',
            'CG.MONEDA_COSTO_ID',
            'CG.MONEDA_VENTA_ID',

            'S.SERVICIO_CLASIFICACION',
            'CG.TIPO_PAGO_ID',
            'CG.TIPO_FACTURACION_ID',
            'S.TIPO_CALCULO_ID', 
            'S.SERVICIO_SIGLAS', 

            'CG.EMBGASTO_FACTURADO',
            'CG.COTIZACIONCABECERA_ID',
            'CG.COTIZACIONDETALLE_ID',
            'CG.COTIZACIONDETALLE_VERSION',
            'CG.EMBARQUE_ID'
        )

        const rubros_no_repetidos = [
            ...new Map(rubros.map(item => [item.RUBRO_ID, item])).values()
        ];

        let scalling = null
        let iva = null
        let abiertos = []

        for await (let rubro of rubros_no_repetidos) {
            if(rubro.RUBRO_ID == 133){
                iva = rubro.EMB_GASTO_ID
                continue
            }
            if(rubro.RUBRO_ID == 134){
                scalling = rubro.EMB_GASTO_ID
                continue
            }
            if(rubro.TIPO_CALCULO_ID == 340){
                abiertos.push(rubro)
                continue
            }

            const metodo = await azureSqlClient({M:"METODO"})
            .where('M.SERVICIO_ID', rubro.SERVICIO_ID)
            .where('M.ESTADO_ID', 1)
            .select(
                'M.METODO_ID AS COD_METODO', 
                'M.TIPO_ID AS COD_TIPO_METODO', 
                'M.TIPO_TARIFA_ID AS COD_TIPO_TARIFA', 
                'M.METODO_TODOS_LOS_PAISES',
                'M.METODO_TODOS_LOS_CLIENTES',
                'M.METODO_TODOS_LOS_COMMODITIES',
            ).first()

            if(metodo){
                const valor_calculo = obtenerValorCalculo({...campos?.criterios, cod_tipo_calculo: rubro.TIPO_CALCULO_ID})
                if(!valor_calculo){
                    return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (1: ${rubro.RUBRO_ID})`};
                }
                
                const entidad = await validarEntidad(metodo.COD_METODO, campos.entidad_id, metodo.COD_TIPO_TARIFA)
                if(!entidad){
                    return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (2: ${rubro.RUBRO_ID})`};
                } 

                const ruta = await validarRutas({
                    "cod_metodo"                : metodo.COD_METODO, 
                    "metodo_todos_los_paises"   : metodo.METODO_TODOS_LOS_PAISES, 
                    "cod_puntoenlace_origen"    : criterios.cod_puntoenlace_origen,
                    "cod_puntoenlace_destino"   : criterios.cod_puntoenlace_destino, 
                    "cod_pais_origen"           : puntos_enlace[criterios.cod_puntoenlace_origen]?.COD_PAIS, 
                    "cod_pais_destino"          : puntos_enlace[criterios.cod_puntoenlace_destino]?.COD_PAIS, 
                    "cod_continente_origen"     : puntos_enlace[criterios.cod_puntoenlace_origen]?.CONTINENTE_ID, 
                    "cod_continente_destino"    : puntos_enlace[criterios.cod_puntoenlace_destino]?.CONTINENTE_ID, 
                    "cod_cc"                    : campos.cod_cc
                })
                if(!ruta){
                    return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (3: ${rubro.RUBRO_ID})`};
                } 
                
                let costo = 0
                let venta = 0
                let cod_moneda_costo = 0
                let cod_moneda_venta = 0
                let porcentaje = false
                let cod_rubro = 0
                let rate_costo = 0
                let rate_venta = 0
                
                if(metodo.COD_TIPO_METODO == 101){
                    const calculo = await azureSqlClient({TR:"TARIFA_RANGO"})
                    .where('TR.METODO_ID', metodo.COD_METODO)
                    .where('TR.ESTADO_ID', 1)
                    .where('TR.TARIFARANGO_INICIO', '<=', valor_calculo)
                    .select(
                        'TR.TARIFARANGO_COSTO AS COSTO', 
                        'TR.TARIFARANGO_VENTA AS VENTA', 
                        'TR.TARIFARANGO_MINIMO AS MINIMO', 
                        'TR.MONEDA_COSTO_ID AS COD_MONEDA_COSTO', 
                        'TR.MONEDA_VENTA_ID AS COD_MONEDA_VENTA', 
                    ).first()

                    if(calculo){
                        costo = calculo.MINIMO > (calculo.COSTO * valor_calculo) ? calculo.MINIMO : (calculo.COSTO * valor_calculo)
                        venta = calculo.MINIMO > (calculo.VENTA * valor_calculo) ? calculo.MINIMO : (calculo.VENTA * valor_calculo)
                        rate_costo = calculo.MINIMO > (calculo.COSTO * valor_calculo) ? calculo.MINIMO : calculo.COSTO 
                        rate_venta = calculo.MINIMO > (calculo.VENTA * valor_calculo) ? calculo.MINIMO : calculo.VENTA
                        cod_moneda_costo = calculo.COD_MONEDA_COSTO
                        cod_moneda_venta = calculo.COD_MONEDA_VENTA
                    } else {
                        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (4: ${rubro.RUBRO_ID})`};
                    }

                } else if(metodo.COD_TIPO_METODO == 102){
                    const calculo = await azureSqlClient({TCV:"TARIFA_COSTOVENTA"})
                    .where('TCV.METODO_ID', metodo.COD_METODO)
                    .select( 
                        'TCV.COSTOVENTA_COSTO AS COSTO', 
                        'TCV.COSTOVENTA_VENTA AS VENTA', 
                        'TCV.MONEDA_COSTO_ID AS COD_MONEDA_COSTO', 
                        'TCV.MONEDA_VENTA_ID AS COD_MONEDA_VENTA', 
                    ).first()
                    
                    if(calculo){
                        costo = calculo.COSTO * valor_calculo
                        venta = calculo.VENTA * valor_calculo
                        rate_costo = calculo.COSTO 
                        rate_venta = calculo.VENTA
                        cod_moneda_costo = calculo.COD_MONEDA_COSTO
                        cod_moneda_venta = calculo.COD_MONEDA_VENTA
                    } else {
                        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (5: ${rubro.RUBRO_ID})`};
                    }

                } else if (metodo.COD_TIPO_METODO == 103) {
                    const calculo = await azureSqlClient({TE:"TARIFA_EQUIPO"})
                    .where('TE.METODO_ID', metodo.COD_METODO)
                    .select(
                        'TE.TARIFAEQUIPO_COSTO AS COSTO', 
                        'TE.TARIFAEQUIPO_VENTA AS VENTA', 
                        'TE.MONEDA_COSTO_ID AS COD_MONEDA_COSTO', 
                        'TE.MONEDA_VENTA_ID AS COD_MONEDA_VENTA', 
                    ).first()
                    
                    if(calculo){
                        costo = calculo.COSTO * valor_calculo
                        venta = calculo.VENTA * valor_calculo
                        rate_costo = calculo.COSTO 
                        rate_venta = calculo.VENTA
                        cod_moneda_costo = calculo.COD_MONEDA_COSTO
                        cod_moneda_venta = calculo.COD_MONEDA_VENTA
                    } else {
                        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (6: ${rubro.RUBRO_ID})`};
                    }

                } else if (metodo.COD_TIPO_METODO == 148) {
                    const calculo = await azureSqlClient({TP:"TARIFA_PORCENTAJE"})
                    .where('TP.METODO_ID', metodo.COD_METODO)
                    .select(
                        'TP.TARIFAPORCENTAJE_PORCENTAJE_COSTO', 
                        'TP.TARIFAPORCENTAJE_PORCENTAJE_VENTA', 
                        'TP.MONEDA_COSTO_ID', 
                        'TP.MONEDA_VENTA_ID', 
                        'TP.RUBRO_ID ', 
                    ).first()
                    if(calculo){
                        porcentaje = true
                        cod_rubro = calculo.RUBRO_ID
                        costo = calculo.TARIFAPORCENTAJE_PORCENTAJE_COSTO
                        venta = calculo.TARIFAPORCENTAJE_PORCENTAJE_VENTA
                        cod_moneda_costo = calculo.MONEDA_COSTO_ID
                        cod_moneda_venta = calculo.MONEDA_VENTA_ID
                    }
                } else {
                    return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (7: ${rubro.RUBRO_ID})`};
                }

                if(porcentaje){
                    porcentajes_temporales.push({
                        rubro: {
                            ...rubro,
                            METODO_ID: metodo.COD_METODO,
                            MONEDA_COSTO_ID: cod_moneda_costo,
                            MONEDA_VENTA_ID: cod_moneda_venta,
                            EMBGASTO_RATE_COSTO: rate_costo,
                            EMBGASTO_RATE_VENTA: rate_venta,
                        },
                        clasificacion: cod_rubro,
                        PORCENTAJE_COSTO: costo,
                        PORCENTAJE_VENTA: venta, 
                    })
                } else {
                    gastos_actualizados.push({
                        ...rubro,
                        METODO_ID: metodo.COD_METODO,
                        EMBGASTO_COSTO_RUBRO: costo,
                        EMBGASTO_VENTA_RUBRO: venta,
                        EMBGASTO_RATE_COSTO: rate_costo,
                        EMBGASTO_RATE_VENTA: rate_venta,
                        MONEDA_COSTO_ID: cod_moneda_costo,
                        MONEDA_VENTA_ID: cod_moneda_venta,
                        SALDO_COSTO: costo
                        
                    })
                }
            } else {
                return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (8: ${rubro.RUBRO_ID})`};
            }
        }

        // Calcular porcentajes
        for(const porcentaje of porcentajes_temporales){

            const valor_venta_total = gastos_actualizados.reduce((prev, d) => (d.SERVICIO_CLASIFICACION === porcentaje.clasificacion ? prev + d.venta : prev), 0);
            const valor_costo_total = gastos_actualizados.reduce((prev, d) => (d.SERVICIO_CLASIFICACION === porcentaje.clasificacion ? prev + d.costo : prev), 0);

            const porcentaje_venta_calculado = valor_venta_total * (porcentaje.PORCENTAJE_VENTA / 100);
            const porcentaje_costo_calculado = valor_costo_total * (porcentaje.PORCENTAJE_COSTO / 100);

            gastos_actualizados.push({
                ...porcentaje.rubro,
                EMBGASTO_COSTO_RUBRO: porcentaje_costo_calculado,
                EMBGASTO_VENTA_RUBRO: porcentaje_venta_calculado,
                SALDO_COSTO: porcentaje_costo_calculado
            })
        }

        // Calcular Grupos
        let grupos = {}
        for(const rubro of gastos_actualizados){
           if(!!rubro.GRUPORUBRO_NOMBRE){
                if(!!grupos[rubro.GRUPORUBRO_NOMBRE]){
                    grupos[rubro.GRUPORUBRO_NOMBRE]["COSTO"] += rubro.EMBGASTO_COSTO_RUBRO
                    grupos[rubro.GRUPORUBRO_NOMBRE]["VENTA"] += rubro.EMBGASTO_VENTA_RUBRO
                } else {
                    grupos[rubro.GRUPORUBRO_NOMBRE] = {}
                    grupos[rubro.GRUPORUBRO_NOMBRE]["COSTO"] = rubro.EMBGASTO_COSTO_RUBRO
                    grupos[rubro.GRUPORUBRO_NOMBRE]["VENTA"] = rubro.EMBGASTO_VENTA_RUBRO
                }
           }
        }

        let suma_venta = 0

        for(const rubro of gastos_actualizados){
            delete rubro.EMB_GASTO_ID
            delete rubro.RUBRO_NOMBRE
            suma_venta += rubro.EMBGASTO_VENTA_RUBRO
            rubro["EMBARQUE_VERSION"] = Number(embarque_version.EMBARQUE_VERSION ) + 1
            if(!!rubro.GRUPORUBRO_NOMBRE){
                rubro["EMBGASTO_COSTO_GRUPO"] = grupos[rubro.GRUPORUBRO_NOMBRE]["COSTO"]
                rubro["EMBGASTO_VENTA_GRUPO"] = grupos[rubro.GRUPORUBRO_NOMBRE]["VENTA"] 
            }
        }

        let iva_old = rubros_no_repetidos.find(rubro => rubro.EMB_GASTO_ID == iva)
        if(!!iva_old){
            delete iva_old.EMB_GASTO_ID
            delete iva_old.RUBRO_NOMBRE
            const iva = suma_venta * 0.12
            iva_old["EMBARQUE_VERSION"] = Number(embarque_version.EMBARQUE_VERSION ) + 1
            iva_old["EMBGASTO_COSTO_RUBRO"] = iva
            iva_old["EMBGASTO_VENTA_RUBRO"] = iva
            iva_old["EMBGASTO_COSTO_GRUPO"] = iva
            iva_old["EMBGASTO_VENTA_GRUPO"] = iva
            iva_old["SALDO_COSTO"] = iva
            gastos_actualizados.push(iva_old)
        }

        let nueva_version = Number(embarque_version.EMBARQUE_VERSION ) + 1;

        if(!!campos.guardar){
            const consulta_criterios = await azureSqlClient({ C: "CRITERIO" })
            .select(
                'C.CRITERIO_ID',
                'C.CRITERIO_CAMPO AS CAMPO', 
            )
            const ids_criterios = consulta_criterios.reduce((obj, curr) => ({
                ...obj,
                [curr.CAMPO]: curr.CRITERIO_ID
            }), {})


            const insert_gastos = await azureSqlClient.transaction(async (trx) => {
                await trx("COORDINACION_GASTOS")
                .insert(gastos_actualizados)               
                
                await trx("COORDINACION_GASTOS_CRITERIO")
                .insert(
                    Object.entries(criterios).map(([key, value]) => ({
                        EMBARQUE_ID: campos.embarque_id,
                        EMBARQUE_VERSION: Number(embarque_version.EMBARQUE_VERSION ) + 1,
                        CRITERIO_ID: ids_criterios[key],
                        EMBGASTOCRITERIO_VALOR: value
                    }))
                )

                await trx("COORDINACION")
                .where("EMBARQUE_ID", campos.embarque_id)
                .update({
                    VERSION : nueva_version
                })
            })
            .then(async () => {
                console.log('Se han insertado los gastos y criterios');
                return {
                    success: true,
                    cod_mensaje: 1041,
                    mensaje: 'Se han insertado los gastos y criterios'
                };
            })
            .catch(function (e) {
            console_log(e.toString());
                return { success: false, cod_mensaje: 1042, error: e.toString() };
            });
            return insert_gastos
        }

        return gastos_actualizados

    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar los atributos requeridos'};
    }
    

}

module.exports.recalcular_nuevos_rubros_embarque = async (campos) => {

    if(('embarque_id' in campos) && ('criterios' in campos) && ('servicios')){

        const { embarque_id, criterios, servicios } = campos
        const embarque_version = await this.getultima_version_coordinacion({EMBARQUE_ID: embarque_id})        
        let gastos_actualizados = []
        let porcentajes_temporales = []
        let puntos_enlace = await cache_puntos_enlace()

        if(embarque_version.EMBARQUE_VERSION == null){
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'No se ha creado una versión sobre la cual realizar el calculo.'};
        } 

        // NUEVOS RUBROS
        let nuevos_rubros = await azureSqlClient({R:"RUBRO"})
        .leftJoin({ S:"SERVICIO" }, function () {
            this.on( 'S.RUBRO_ID', '=', 'R.RUBRO_ID');
        })
        .whereIn('S.SERVICIO_ID', Array.isArray(servicios) ? servicios : [servicios])
        .where('R.ESTADO_ID', 1)
        .where('S.ESTADO_ID', 1)
        .select(
            'R.RUBRO_ID', 
            'R.RUBRO_NOMBRE', 
            'S.SERVICIO_ID',
            'S.ENTIDAD_ID',
            'S.SERVICIO_CLASIFICACION',
            'S.TIPO_PAGO_ID',
            'S.TIPO_CALCULO_ID', 
            'S.SERVICIO_SIGLAS', 
            'S.OBLIGATORIO'
        )

        // NO SE OBTUVO LA MISMA CANTIDAD DE RUBROS
        if(nuevos_rubros.length <= 0 && nuevos_rubros.length != rubros.length){
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Por lo menos uno de los rubros no se pudo agregar, puede que este no exista o no se encuentre activo'};
        }

        // RUBROS ACTUALES
        const rubros_actuales = await azureSqlClient({CG:"COORDINACION_GASTOS"})
        .where('CG.EMBARQUE_ID', `${embarque_id}`)
        .where('CG.EMBARQUE_VERSION', `${embarque_version.EMBARQUE_VERSION}`)
        .leftJoin({R:"RUBRO"}, function () {
            this.on( 'R.RUBRO_ID', '=', 'CG.RUBRO_ID');
        })
        .leftJoin({ S:"SERVICIO" }, function () {
            this.on( 'S.SERVICIO_ID', '=', 'CG.SERVICIO_ID');
        })
        .select(
            'CG.EMB_GASTO_ID',
            'CG.RUBRO_ID',
            'R.RUBRO_NOMBRE', 
            'CG.GRUPORUBRO_NOMBRE',
            'CG.SERVICIO_ID',
            'CG.ENTIDAD_ID',

            'S.SERVICIO_CLASIFICACION',
            'S.TIPO_PAGO_ID',
            'CG.TIPO_FACTURACION_ID',
            'S.TIPO_CALCULO_ID', 
            'S.SERVICIO_SIGLAS', 

            'CG.EMBGASTO_FACTURADO',
            'CG.COTIZACIONCABECERA_ID',
            'CG.COTIZACIONDETALLE_ID',
            'CG.COTIZACIONDETALLE_VERSION',
            'CG.EMBARQUE_ID',
            'S.OBLIGATORIO'
        )
        const actuales_no_repetidos = [
            ...new Map(rubros_actuales.map(item => [item.RUBRO_ID, item])).values()
        ];

        // AGREGAR CAMPOS BASE
        nuevos_rubros = nuevos_rubros.map(rubro => ({
            ...rubros_actuales[0],
            ...rubro,
            GRUPORUBRO_NOMBRE: null
        }))
        const rubros_completos = [...nuevos_rubros, ...actuales_no_repetidos]

        // OBTENER CRITERIOS ACTUALES
        const criterios_actuales = await azureSqlClient({CGC:"COORDINACION_GASTOS_CRITERIO"})
        .leftJoin({C:"CRITERIO"}, function () {
            this.on( 'C.CRITERIO_ID', '=', 'CGC.CRITERIO_ID');
        })
        .where('CGC.EMBARQUE_ID', `${embarque_id}`)
        .where('CGC.EMBARQUE_VERSION', `${embarque_version.EMBARQUE_VERSION}`)
        .select(
            'C.CRITERIO_CAMPO AS CAMPO',
            'CGC.EMBGASTOCRITERIO_VALOR AS VALOR'
        )
         const valores_criterios_actuales = criterios_actuales.reduce((obj, curr) => ({
            ...obj,
            [curr.CAMPO]: curr.VALOR
        }), {})

        const criterios_completos = { ...valores_criterios_actuales,  ...criterios }
        

        for await (let rubro of rubros_completos) {
            const metodo = await azureSqlClient({M:"METODO"})
            .where('M.SERVICIO_ID', rubro.SERVICIO_ID)
            .where('M.ESTADO_ID', 1)
            .select(
                'M.METODO_ID AS COD_METODO', 
                'M.TIPO_ID AS COD_TIPO_METODO', 
                'M.TIPO_TARIFA_ID AS COD_TIPO_TARIFA', 
                'M.METODO_TODOS_LOS_PAISES',
                'M.METODO_TODOS_LOS_CLIENTES',
                'M.METODO_TODOS_LOS_COMMODITIES',
            ).first()

            if(metodo){
                const valor_calculo = obtenerValorCalculo({...campos, cod_tipo_calculo: servicio.COD_TIPO_CALCULO})
                if(!valor_calculo){
                    return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (1: ${rubro.RUBRO_ID})`};
                }
                
                // const entidad = await validarEntidad(metodo.COD_METODO, campos.entidad_id, metodo.COD_TIPO_TARIFA)
                // if(!entidad){
                //     return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (2: ${rubro.RUBRO_ID})`};
                // } 

                const ruta = await validarRutas({
                    "cod_metodo"                : metodo.COD_METODO, 
                    "metodo_todos_los_paises"   : metodo.METODO_TODOS_LOS_PAISES, 
                    "cod_puntoenlace_origen"    : criterios.cod_puntoenlace_origen,
                    "cod_puntoenlace_destino"   : criterios.cod_puntoenlace_destino, 
                    "cod_pais_origen"           : puntos_enlace[criterios.cod_puntoenlace_origen]?.COD_PAIS, 
                    "cod_pais_destino"          : puntos_enlace[criterios.cod_puntoenlace_destino]?.COD_PAIS, 
                    "cod_continente_origen"     : puntos_enlace[criterios.cod_puntoenlace_origen]?.CONTINENTE_ID, 
                    "cod_continente_destino"    : puntos_enlace[criterios.cod_puntoenlace_destino]?.CONTINENTE_ID, 
                    "cod_cc"                    : campos.cod_cc
                })
                if(!ruta){
                    return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (2: ${rubro.RUBRO_ID})`};
                } 
                
                let costo = 0
                let venta = 0
                let cod_moneda_costo = 0
                let cod_moneda_venta = 0
                let porcentaje = false
                let cod_rubro = 0
                let rate_costo = 0
                let rate_venta = 0
                
                if(metodo.COD_TIPO_METODO == 101){
                    const calculo = await azureSqlClient({TR:"TARIFA_RANGO"})
                    .where('TR.METODO_ID', metodo.COD_METODO)
                    .where('TR.ESTADO_ID', 1)
                    .where('TR.TARIFARANGO_INICIO', '<=', valor_calculo)
                    .select(
                        'TR.TARIFARANGO_COSTO AS COSTO', 
                        'TR.TARIFARANGO_VENTA AS VENTA', 
                        'TR.TARIFARANGO_MINIMO AS MINIMO', 
                        'TR.MONEDA_COSTO_ID AS COD_MONEDA_COSTO', 
                        'TR.MONEDA_VENTA_ID AS COD_MONEDA_VENTA', 
                    ).first()

                    if(calculo){
                        costo = calculo.MINIMO > (calculo.COSTO * valor_calculo) ? calculo.MINIMO : (calculo.COSTO * valor_calculo)
                        venta = calculo.MINIMO > (calculo.VENTA * valor_calculo) ? calculo.MINIMO : (calculo.VENTA * valor_calculo)
                        rate_costo = calculo.MINIMO > (calculo.COSTO * valor_calculo) ? calculo.MINIMO : calculo.COSTO 
                        rate_venta = calculo.MINIMO > (calculo.VENTA * valor_calculo) ? calculo.MINIMO : calculo.VENTA
                        cod_moneda_costo = calculo.COD_MONEDA_COSTO
                        cod_moneda_venta = calculo.COD_MONEDA_VENTA
                    } else {
                        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (3: ${rubro.RUBRO_ID})`};
                    }

                } else if(metodo.COD_TIPO_METODO == 102){
                    const calculo = await azureSqlClient({TCV:"TARIFA_COSTOVENTA"})
                    .where('TCV.METODO_ID', metodo.COD_METODO)
                    .select( 
                        'TCV.COSTOVENTA_COSTO AS COSTO', 
                        'TCV.COSTOVENTA_VENTA AS VENTA', 
                        'TCV.MONEDA_COSTO_ID AS COD_MONEDA_COSTO', 
                        'TCV.MONEDA_VENTA_ID AS COD_MONEDA_VENTA', 
                    ).first()
                    
                    if(calculo){
                        costo = calculo.COSTO * valor_calculo
                        venta = calculo.VENTA * valor_calculo
                        rate_costo = calculo.COSTO 
                        rate_venta = calculo.VENTA
                        cod_moneda_costo = calculo.COD_MONEDA_COSTO
                        cod_moneda_venta = calculo.COD_MONEDA_VENTA
                    } else {
                        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (4: ${rubro.RUBRO_ID})`};
                    }

                } else if (metodo.COD_TIPO_METODO == 103) {
                    const calculo = await azureSqlClient({TE:"TARIFA_EQUIPO"})
                    .where('TE.METODO_ID', metodo.COD_METODO)
                    .select(
                        'TE.TARIFAEQUIPO_COSTO AS COSTO', 
                        'TE.TARIFAEQUIPO_VENTA AS VENTA', 
                        'TE.MONEDA_COSTO_ID AS COD_MONEDA_COSTO', 
                        'TE.MONEDA_VENTA_ID AS COD_MONEDA_VENTA', 
                    ).first()
                    
                    if(calculo){
                        costo = calculo.COSTO * valor_calculo
                        venta = calculo.VENTA * valor_calculo
                        rate_costo = calculo.COSTO 
                        rate_venta = calculo.VENTA
                        cod_moneda_costo = calculo.COD_MONEDA_COSTO
                        cod_moneda_venta = calculo.COD_MONEDA_VENTA
                    } else {
                        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (5: ${rubro.RUBRO_ID})`};
                    }

                } else if (metodo.COD_TIPO_METODO == 148) {
                    const calculo = await azureSqlClient({TP:"TARIFA_PORCENTAJE"})
                    .where('TP.METODO_ID', metodo.COD_METODO)
                    .select(
                        'TP.TARIFAPORCENTAJE_PORCENTAJE_COSTO', 
                        'TP.TARIFAPORCENTAJE_PORCENTAJE_VENTA', 
                        'TP.MONEDA_COSTO_ID', 
                        'TP.MONEDA_VENTA_ID', 
                        'TP.RUBRO_ID ', 
                    ).first()
                    if(calculo){
                        porcentaje = true
                        cod_rubro = calculo.RUBRO_ID
                        costo = calculo.TARIFAPORCENTAJE_PORCENTAJE_COSTO
                        venta = calculo.TARIFAPORCENTAJE_PORCENTAJE_VENTA
                        cod_moneda_costo = calculo.MONEDA_COSTO_ID
                        cod_moneda_venta = calculo.MONEDA_VENTA_ID
                    }
                } else {
                    return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (6: ${rubro.RUBRO_ID})`};
                }

                if(porcentaje){
                    porcentajes_temporales.push({
                        rubro: {
                            ...rubro,
                            METODO_ID: metodo.COD_METODO,
                            MONEDA_COSTO_ID: cod_moneda_costo,
                            MONEDA_VENTA_ID: cod_moneda_venta,
                            EMBGASTO_RATE_COSTO: rate_costo,
                            EMBGASTO_RATE_VENTA: rate_venta,
                        },
                        clasificacion: cod_rubro,
                        PORCENTAJE_COSTO: costo,
                        PORCENTAJE_VENTA: venta, 
                    })
                } else {
                    gastos_actualizados.push({
                        ...rubro,
                        METODO_ID: metodo.COD_METODO,
                        EMBGASTO_COSTO_RUBRO: costo,
                        EMBGASTO_VENTA_RUBRO: venta,
                        EMBGASTO_RATE_COSTO: rate_costo,
                        EMBGASTO_RATE_VENTA: rate_venta,
                        MONEDA_COSTO_ID: cod_moneda_costo,
                        MONEDA_VENTA_ID: cod_moneda_venta,
                        SALDO_COSTO: costo
                        
                    })
                }
            } else {
                return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (7: ${rubro.RUBRO_ID})`};
            }
        }

        // Calcular porcentajes
        for(const porcentaje of porcentajes_temporales){

            const valor_venta_total = gastos_actualizados.reduce((prev, d) => (d.SERVICIO_CLASIFICACION === porcentaje.clasificacion ? prev + d.venta : prev), 0);
            const valor_costo_total = gastos_actualizados.reduce((prev, d) => (d.SERVICIO_CLASIFICACION === porcentaje.clasificacion ? prev + d.costo : prev), 0);

            const porcentaje_venta_calculado = valor_venta_total * (porcentaje.PORCENTAJE_VENTA / 100);
            const porcentaje_costo_calculado = valor_costo_total * (porcentaje.PORCENTAJE_COSTO / 100);

            gastos_actualizados.push({
                ...porcentaje.rubro,
                EMBGASTO_COSTO_RUBRO: porcentaje_costo_calculado,
                EMBGASTO_VENTA_RUBRO: porcentaje_venta_calculado,
                SALDO_COSTO: porcentaje_costo_calculado
            })
        }

        // Calcular Grupos
        let grupos = {}
        for(const rubro of gastos_actualizados){
           if(!!rubro.GRUPORUBRO_NOMBRE){
                if(!!grupos[rubro.GRUPORUBRO_NOMBRE]){
                    grupos[rubro.GRUPORUBRO_NOMBRE]["COSTO"] += rubro.EMBGASTO_COSTO_RUBRO
                    grupos[rubro.GRUPORUBRO_NOMBRE]["VENTA"] += rubro.EMBGASTO_VENTA_RUBRO
                } else {
                    grupos[rubro.GRUPORUBRO_NOMBRE] = {}
                    grupos[rubro.GRUPORUBRO_NOMBRE]["COSTO"] = rubro.EMBGASTO_COSTO_RUBRO
                    grupos[rubro.GRUPORUBRO_NOMBRE]["VENTA"] = rubro.EMBGASTO_VENTA_RUBRO
                }
           }
        }

        let suma_venta = 0

        for(const rubro of gastos_actualizados){
            delete rubro.EMB_GASTO_ID
            delete rubro.RUBRO_NOMBRE
            suma_venta += rubro.EMBGASTO_VENTA_RUBRO
            rubro["EMBARQUE_VERSION"] = Number(embarque_version.EMBARQUE_VERSION ) + 1
            if(!!rubro.GRUPORUBRO_NOMBRE){
                rubro["EMBGASTO_COSTO_GRUPO"] = grupos[rubro.GRUPORUBRO_NOMBRE]["COSTO"]
                rubro["EMBGASTO_VENTA_GRUPO"] = grupos[rubro.GRUPORUBRO_NOMBRE]["VENTA"] 
            }
        }

        let iva_old = rubros_no_repetidos.find(rubro => rubro.EMB_GASTO_ID == iva)
        if(!!iva_old){
            delete iva_old.EMB_GASTO_ID
            delete iva_old.RUBRO_NOMBRE
            const iva = suma_venta * 0.12
            iva_old["EMBARQUE_VERSION"] = Number(embarque_version.EMBARQUE_VERSION ) + 1
            iva_old["EMBGASTO_COSTO_RUBRO"] = iva
            iva_old["EMBGASTO_VENTA_RUBRO"] = iva
            iva_old["EMBGASTO_COSTO_GRUPO"] = iva
            iva_old["EMBGASTO_VENTA_GRUPO"] = iva
            iva_old["SALDO_COSTO"] = iva
            gastos_actualizados.push(iva_old)
        }

        if(!!campos.guardar){
            const consulta_criterios = await azureSqlClient({ C: "CRITERIO" })
            .select(
                'C.CRITERIO_ID',
                'C.CRITERIO_CAMPO AS CAMPO', 
            )
            const ids_criterios = consulta_criterios.reduce((obj, curr) => ({
                ...obj,
                [curr.CAMPO]: curr.CRITERIO_ID
            }), {})


            const insert_gastos = await azureSqlClient.transaction(async (trx) => {
                await trx("COORDINACION_GASTOS")
                .insert(gastos_actualizados)               
                
                await trx("COORDINACION_GASTOS_CRITERIO")
                .insert(
                    Object.entries(criterios).map(([key, value]) => ({
                        EMBARQUE_ID: embarque_id,
                        EMBARQUE_VERSION: Number(embarque_version.EMBARQUE_VERSION) + 1,
                        CRITERIO_ID: ids_criterios[key],
                        EMBGASTOCRITERIO_VALOR: value
                    }))
                )

                await trx("COORDINACION")
                .where("EMBARQUE_ID", embarque_id)
                .update({
                    VERSION : Number(embarque_version.EMBARQUE_VERSION) + 1,
                })
            })
            .then(() => {
                console.log('Se han insertado los gastos y criterios');
                return {
                    success: true,
                    cod_mensaje: 1041,
                    mensaje: 'Se han insertado los gastos y criterios'
                };
            })
            .catch(function (e) {
            console_log(e.toString());
                return { success: false, cod_mensaje: 1042, error: e.toString() };
            });
            return insert_gastos
        }

        return gastos_actualizados

    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar los atributos requeridos'};
    }
}

module.exports.recalcular_embarque_v2 = async (campos) => {

    if(('embarque_id' in campos) && ('embarque_version' in campos) 
        && ('valor_cw' in campos)
    ){

        let puntos_enlace = await cache_puntos_enlace()
        let gastos_actualizados = []
        let porcentajes_temporales = []
        let errores = []
        // const criterios = campos.criterios
        
        const embarque_version = await this.getultima_version_coordinacion({EMBARQUE_ID: campos.embarque_id}) 
        if(embarque_version.EMBARQUE_VERSION == null){
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'No se ha creado una versión sobre la cual realizar el calculo.'};
        }     

        const rubros = await azureSqlClient({CG:"COORDINACION_GASTOS"})
        .where('CG.EMBARQUE_ID', campos.embarque_id)
        .where('CG.EMBARQUE_VERSION', campos.embarque_version)
        .leftJoin({R:"RUBRO"}, function () {
            this.on( 'R.RUBRO_ID', '=', 'CG.RUBRO_ID');
        })
        .leftJoin({ S:"SERVICIO" }, function () {
            this.on( 'S.SERVICIO_ID', '=', 'CG.SERVICIO_ID');
        })
        .select(
            'CG.EMB_GASTO_ID',
            'CG.RUBRO_ID',
            'R.RUBRO_NOMBRE', 
            'CG.GRUPORUBRO_NOMBRE',
            'CG.EMBGASTO_COSTO_RUBRO',
            'CG.EMBGASTO_COSTO_GRUPO',
            'CG.SERVICIO_ID',
            'CG.ENTIDAD_ID',
            'CG.EMBGASTO_VENTA_RUBRO',
            'CG.EMBGASTO_VENTA_GRUPO',
            'CG.MONEDA_COSTO_ID',
            'CG.MONEDA_VENTA_ID',

            'S.SERVICIO_CLASIFICACION',
            'CG.TIPO_PAGO_ID',
            'CG.TIPO_FACTURACION_ID',
            'S.TIPO_CALCULO_ID', 
            'S.SERVICIO_SIGLAS', 

            'CG.EMBGASTO_FACTURADO',
            'CG.COTIZACIONCABECERA_ID',
            'CG.COTIZACIONDETALLE_ID',
            'CG.COTIZACIONDETALLE_VERSION',
            'CG.EMBARQUE_ID'
        )

        const rubros_no_repetidos = [
            ...new Map(rubros.map(item => [item.RUBRO_ID, item])).values()
        ];

        const criterios = await azureSqlClient({CGC:"COORDINACION_GASTOS_CRITERIO"})
        .leftJoin({CR:"CRITERIO"}, function () {
            this.on( 'CR.CRITERIO_ID', '=', 'CGC.CRITERIO_ID');
        })
        .where('CGC.EMBARQUE_ID', campos.embarque_id)
        .where('CGC.EMBARQUE_VERSION', campos.embarque_version)
        .select('CR.CRITERIO_CAMPO', 'CGC.EMBGASTOCRITERIO_VALOR')

        let criterios_obj = {}
        criterios.map(criterio => {
            criterios_obj[criterio.CRITERIO_CAMPO] = criterio.EMBGASTOCRITERIO_VALOR
        })
        if(!!campos.valor_cw) criterios_obj["valor_cw"] = campos.valor_cw

        // return {rubros_no_repetidos, criterios_obj}

        let scalling = [] 
        let iva = null
        let abiertos = []

        let flete_index = rubros_no_repetidos.findIndex(rubro => [11, 24, 104, 122, 131].includes(rubro.RUBRO_ID))
        if(flete_index > 0){
            let resultado = await calcular_rubro(campos, criterios_obj, rubros_no_repetidos[flete_index], puntos_enlace)
            if(!!resultado.gasto){
                gastos_actualizados.push(resultado.gasto)
                criterios_obj["valor_flete_old"] = criterios_obj["valor_flete"]
                criterios_obj["valor_flete"] = resultado.gasto.EMBGASTO_VENTA_RUBRO
                rubros_no_repetidos.splice(flete_index, 1)
            }
        }

        for await (let rubro of rubros_no_repetidos) {
            if(rubro.RUBRO_ID == 133){
                iva = rubro.EMB_GASTO_ID
                continue
            }
            if(rubro.RUBRO_ID == 134 || rubro.TIPO_CALCULO_ID == 340){
                gastos_actualizados.push(rubro)
                continue
            }
            let resultado = await calcular_rubro(campos, criterios_obj, rubro, puntos_enlace)
            if(!!resultado.error) errores.push(resultado.error)
            if(!!resultado.gasto) gastos_actualizados.push(resultado.gasto)
            if(!!resultado.porcentaje) porcentajes_temporales.push(resultado.porcentaje)
        }

        // return {gastos_actualizados, porcentajes_temporales, criterios_obj, errores}

        // Calcular porcentajes
        for(const porcentaje of porcentajes_temporales){

            const valor_venta_total = gastos_actualizados.reduce((prev, d) => (d.SERVICIO_CLASIFICACION === porcentaje.clasificacion ? prev + d.venta : prev), 0);
            const valor_costo_total = gastos_actualizados.reduce((prev, d) => (d.SERVICIO_CLASIFICACION === porcentaje.clasificacion ? prev + d.costo : prev), 0);

            const porcentaje_venta_calculado = valor_venta_total * (porcentaje.PORCENTAJE_VENTA / 100);
            const porcentaje_costo_calculado = valor_costo_total * (porcentaje.PORCENTAJE_COSTO / 100);

            gastos_actualizados.push({
                ...porcentaje.rubro,
                EMBGASTO_COSTO_RUBRO: porcentaje_costo_calculado,
                EMBGASTO_VENTA_RUBRO: porcentaje_venta_calculado,
                SALDO_COSTO: porcentaje_costo_calculado
            })
        }

        // Calcular Grupos
        let grupos = {}
        for(const rubro of gastos_actualizados){
           if(!!rubro.GRUPORUBRO_NOMBRE){
                if(!!grupos[rubro.GRUPORUBRO_NOMBRE]){
                    grupos[rubro.GRUPORUBRO_NOMBRE]["COSTO"] += rubro.EMBGASTO_COSTO_RUBRO
                    grupos[rubro.GRUPORUBRO_NOMBRE]["VENTA"] += rubro.EMBGASTO_VENTA_RUBRO
                } else {
                    grupos[rubro.GRUPORUBRO_NOMBRE] = {}
                    grupos[rubro.GRUPORUBRO_NOMBRE]["COSTO"] = rubro.EMBGASTO_COSTO_RUBRO
                    grupos[rubro.GRUPORUBRO_NOMBRE]["VENTA"] = rubro.EMBGASTO_VENTA_RUBRO
                }
           }
        }

        let suma_venta = 0

        for(const rubro of gastos_actualizados){
            delete rubro.EMB_GASTO_ID
            delete rubro.RUBRO_NOMBRE
            if(rubro.TIPO_PAGO_ID == 128) suma_venta += rubro.EMBGASTO_VENTA_RUBRO
            rubro["EMBARQUE_VERSION"] = Number(embarque_version.EMBARQUE_VERSION ) + 1
            if(!!rubro.GRUPORUBRO_NOMBRE){
                rubro["EMBGASTO_COSTO_GRUPO"] = grupos[rubro.GRUPORUBRO_NOMBRE]["COSTO"]
                rubro["EMBGASTO_VENTA_GRUPO"] = grupos[rubro.GRUPORUBRO_NOMBRE]["VENTA"] 
            }
        }

        let iva_old = rubros_no_repetidos.find(rubro => rubro.EMB_GASTO_ID == iva)
        if(!!iva_old){
            delete iva_old.EMB_GASTO_ID
            delete iva_old.RUBRO_NOMBRE
            const iva = suma_venta * 0.12
            iva_old["EMBARQUE_VERSION"] = Number(embarque_version.EMBARQUE_VERSION ) + 1
            iva_old["EMBGASTO_COSTO_RUBRO"] = iva
            iva_old["EMBGASTO_VENTA_RUBRO"] = iva
            iva_old["EMBGASTO_COSTO_GRUPO"] = iva
            iva_old["EMBGASTO_VENTA_GRUPO"] = iva
            iva_old["SALDO_COSTO"] = iva
            gastos_actualizados.push(iva_old)
        }

        let nueva_version = Number(embarque_version.EMBARQUE_VERSION ) + 1;

        if(!!campos.guardar){
            const consulta_criterios = await azureSqlClient({ C: "CRITERIO" })
            .select(
                'C.CRITERIO_ID',
                'C.CRITERIO_CAMPO AS CAMPO', 
            )
            const ids_criterios = consulta_criterios.reduce((obj, curr) => ({
                ...obj,
                [curr.CAMPO]: curr.CRITERIO_ID
            }), {})


            const insert_gastos = await azureSqlClient.transaction(async (trx) => {
                await trx("COORDINACION_GASTOS")
                .insert(gastos_actualizados)               
                
                await trx("COORDINACION_GASTOS_CRITERIO")
                .insert(
                    Object.entries(criterios).map(([key, value]) => ({
                        EMBARQUE_ID: campos.embarque_id,
                        EMBARQUE_VERSION: Number(embarque_version.EMBARQUE_VERSION ) + 1,
                        CRITERIO_ID: ids_criterios[key],
                        EMBGASTOCRITERIO_VALOR: value
                    }))
                )
                await trx("COORDINACION")
                .where("EMBARQUE_ID", campos.embarque_id)
                .update({
                    VERSION : nueva_version
                })
            })
            .then(async () => {
                console.log('Se han insertado los gastos y criterios');
                return {
                    success: true,
                    cod_mensaje: 1041,
                    mensaje: 'Se han insertado los gastos y criterios'
                };
            })
            .catch(function (e) {
            console_log(e.toString());
                return { success: false, cod_mensaje: 1042, error: e.toString() };
            });
            return insert_gastos
        }

        return gastos_actualizados

    }else{
        return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Debe enviar los atributos requeridos'};
    }
    

}

const calcular_rubro = async (campos, criterios, rubro, puntos_enlace) => {

    let porcentaje
    let gasto
    
    const metodo = await azureSqlClient({M:"METODO"})
    .where('M.SERVICIO_ID', rubro.SERVICIO_ID)
    .where('M.ESTADO_ID', 1)
    .select(
        'M.METODO_ID AS COD_METODO', 
        'M.TIPO_ID AS COD_TIPO_METODO', 
        'M.TIPO_TARIFA_ID AS COD_TIPO_TARIFA', 
        'M.METODO_TODOS_LOS_PAISES',
        'M.METODO_TODOS_LOS_CLIENTES',
        'M.METODO_TODOS_LOS_COMMODITIES',
    ).first()

    if(metodo){
        const valor_calculo = obtenerValorCalculo({...criterios, cod_tipo_calculo: rubro.TIPO_CALCULO_ID})
        if(!valor_calculo){
            return {
                error: {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (1: ${rubro.RUBRO_ID})`}
            }
        }
        
        const entidad = await validarEntidad(metodo.COD_METODO, campos.entidad_id, metodo.COD_TIPO_TARIFA)
        if(!entidad){
            return {
                error: {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (2: ${rubro.RUBRO_ID})`}
            }
        } 

        const ruta = await validarRutas({
            "cod_metodo"                : metodo.COD_METODO, 
            "metodo_todos_los_paises"   : metodo.METODO_TODOS_LOS_PAISES, 
            "cod_puntoenlace_origen"    : criterios.cod_puntoenlace_origen,
            "cod_puntoenlace_destino"   : criterios.cod_puntoenlace_destino, 
            "cod_pais_origen"           : puntos_enlace[criterios.cod_puntoenlace_origen]?.COD_PAIS, 
            "cod_pais_destino"          : puntos_enlace[criterios.cod_puntoenlace_destino]?.COD_PAIS, 
            "cod_continente_origen"     : puntos_enlace[criterios.cod_puntoenlace_origen]?.CONTINENTE_ID, 
            "cod_continente_destino"    : puntos_enlace[criterios.cod_puntoenlace_destino]?.CONTINENTE_ID, 
            "cod_cc"                    : campos.cod_cc
        })
        if(!ruta){
            return {
                error: {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (3: ${rubro.RUBRO_ID})`}
            }
        } 
        
        let costo = 0
        let venta = 0
        let rate_costo = 0
        let rate_venta = 0
        let cod_moneda_costo = 0
        let cod_moneda_venta = 0
        let es_porcentaje = false
        let es_cobertura = false
        let cod_rubro = 0
        let costo_minimo = 0
        let venta_minimo = 0
        
        if(metodo.COD_TIPO_METODO == 101){
            const inferior = await azureSqlClient({TR:"TARIFA_RANGO"})
            .where('TR.METODO_ID', metodo.COD_METODO)
            .where('TR.ESTADO_ID', 1)
            .select(
                'TR.TARIFARANGO_COSTO AS COSTO', 
                'TR.TARIFARANGO_VENTA AS VENTA', 
                'TR.TARIFARANGO_COSTO_MINIMO AS COSTO_MINIMO', 
                'TR.TARIFARANGO_VENTA_MINIMO AS VENTA_MINIMO',  
                'TR.MONEDA_COSTO_ID AS COD_MONEDA_COSTO', 
                'TR.MONEDA_VENTA_ID AS COD_MONEDA_VENTA', 
            )
            .orderBy('TR.TARIFARANGO_INICIO', 'ASC')
            .first()

                const calculo = await azureSqlClient({TR:"TARIFA_RANGO"})
            .where('TR.METODO_ID', metodo.COD_METODO)
            .where('TR.ESTADO_ID', 1)
            .where('TR.TARIFARANGO_INICIO', '<=', valor_calculo)
            .select(
                'TR.TARIFARANGO_COSTO AS COSTO', 
                'TR.TARIFARANGO_VENTA AS VENTA', 
                'TR.TARIFARANGO_COSTO_MINIMO AS COSTO_MINIMO', 
                'TR.TARIFARANGO_VENTA_MINIMO AS VENTA_MINIMO',  
                'TR.MONEDA_COSTO_ID AS COD_MONEDA_COSTO', 
                'TR.MONEDA_VENTA_ID AS COD_MONEDA_VENTA', 
            )
            .orderBy('TR.TARIFARANGO_INICIO', 'DESC')
            .first()

            if(calculo){
                costo = calculo.COSTO_MINIMO > (calculo.COSTO * valor_calculo) ? calculo.COSTO_MINIMO : (calculo.COSTO * valor_calculo)
                venta = calculo.VENTA_MINIMO > (calculo.VENTA * valor_calculo) ? calculo.VENTA_MINIMO : (calculo.VENTA * valor_calculo)
                cod_moneda_costo = calculo.COD_MONEDA_COSTO
                cod_moneda_venta = calculo.COD_MONEDA_VENTA
                rate_costo = calculo.COSTO_MINIMO > (calculo.COSTO * valor_calculo) ? calculo.COSTO_MINIMO : calculo.COSTO 
                rate_venta = calculo.VENTA_MINIMO > (calculo.VENTA * valor_calculo) ? calculo.VENTA_MINIMO : calculo.VENTA 
            } else {
                if(!inferior) {
                    return {
                        error: {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (7: ${rubro.RUBRO_ID})`}
                    }
                
                }
                costo = inferior.COSTO_MINIMO
                venta = inferior.VENTA_MINIMO
                cod_moneda_costo = inferior.COD_MONEDA_COSTO
                cod_moneda_venta = inferior.COD_MONEDA_VENTA
                rate_costo = 0
                rate_venta = 0
            }
        } else if(metodo.COD_TIPO_METODO == 102){
            const calculo = await azureSqlClient({TCV:"TARIFA_COSTOVENTA"})
            .where('TCV.METODO_ID', metodo.COD_METODO)
            .select( 
                'TCV.COSTOVENTA_COSTO AS COSTO', 
                'TCV.COSTOVENTA_VENTA AS VENTA', 
                'TCV.MONEDA_COSTO_ID AS COD_MONEDA_COSTO', 
                'TCV.MONEDA_VENTA_ID AS COD_MONEDA_VENTA', 
            ).first()
            
            if(calculo){
                costo = calculo.COSTO * valor_calculo
                venta = calculo.VENTA * valor_calculo
                rate_costo = calculo.COSTO 
                rate_venta = calculo.VENTA
                cod_moneda_costo = calculo.COD_MONEDA_COSTO
                cod_moneda_venta = calculo.COD_MONEDA_VENTA
            } else {
                return {
                    error: {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (5: ${rubro.RUBRO_ID})`}
                }
            }

        } else if (metodo.COD_TIPO_METODO == 103) {
            const calculo = await azureSqlClient({TE:"TARIFA_EQUIPO"})
            .where('TE.METODO_ID', metodo.COD_METODO)
            .select(
                'TE.TARIFAEQUIPO_COSTO AS COSTO', 
                'TE.TARIFAEQUIPO_VENTA AS VENTA', 
                'TE.MONEDA_COSTO_ID AS COD_MONEDA_COSTO', 
                'TE.MONEDA_VENTA_ID AS COD_MONEDA_VENTA', 
            ).first()
            
            if(calculo){
                costo = calculo.COSTO * valor_calculo
                venta = calculo.VENTA * valor_calculo
                rate_costo = calculo.COSTO 
                rate_venta = calculo.VENTA
                cod_moneda_costo = calculo.COD_MONEDA_COSTO
                cod_moneda_venta = calculo.COD_MONEDA_VENTA
            } else {
                return {
                    error: {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (6: ${rubro.RUBRO_ID})`}
                }
            }

        } else if (metodo.COD_TIPO_METODO == 148) {
            const calculo = await azureSqlClient({TP:"TARIFA_PORCENTAJE"})
            .where('TP.METODO_ID', metodo.COD_METODO)
            .select(
                'TP.TARIFAPORCENTAJE_PORCENTAJE_COSTO', 
                'TP.TARIFAPORCENTAJE_PORCENTAJE_VENTA', 
                'TP.MONEDA_COSTO_ID', 
                'TP.MONEDA_VENTA_ID', 
                'TP.RUBRO_ID ', 
            ).first()
            if(calculo){
                porcentaje = true
                cod_rubro = calculo.RUBRO_ID
                costo = calculo.TARIFAPORCENTAJE_PORCENTAJE_COSTO
                venta = calculo.TARIFAPORCENTAJE_PORCENTAJE_VENTA
                cod_moneda_costo = calculo.MONEDA_COSTO_ID
                cod_moneda_venta = calculo.MONEDA_VENTA_ID
            }
        } else if (metodo.COD_TIPO_METODO == 363) {
            const calculo = await azureSqlClient({TP:"TARIFA_COBERTURA"})
            .where('TP.METODO_ID', metodo.COD_METODO)
            .select(
                'TP.TARIFACOBERTURA_COSTO_MINIMO',
                'TP.TARIFACOBERTURA_VENTA_MINIMO',
                'TP.TARIFACOBERTURA_PORCENTAJE_COSTO', 
                'TP.TARIFACOBERTURA_PORCENTAJE_VENTA', 
                'TP.MONEDA_COSTO_ID', 
                'TP.MONEDA_VENTA_ID', 
            ).first()
            if(calculo){
                es_cobertura = true
                costo = calculo.TARIFACOBERTURA_PORCENTAJE_COSTO
                venta = calculo.TARIFACOBERTURA_PORCENTAJE_VENTA
                costo_minimo = calculo.TARIFACOBERTURA_COSTO_MINIMO
                venta_minimo = calculo.TARIFACOBERTURA_VENTA_MINIMO
                cod_moneda_costo = calculo.MONEDA_COSTO_ID
                cod_moneda_venta = calculo.MONEDA_VENTA_ID
                rate_costo = calculo.TARIFACOBERTURA_PORCENTAJE_COSTO
                rate_venta = calculo.TARIFACOBERTURA_PORCENTAJE_VENTA
            }
        } else {
            return {
                error: {'success' : false,"cod_mensaje" : 1048, 'mensaje' : `El rubro "${rubro.RUBRO_NOMBRE}" no posee un metodo de calculo activo para estos criterios (8: ${rubro.RUBRO_ID})`}
            }
        }

        if(es_porcentaje){
            porcentaje = {
                rubro: {
                    ...rubro,
                    METODO_ID: metodo.COD_METODO,
                    MONEDA_COSTO_ID: cod_moneda_costo,
                    MONEDA_VENTA_ID: cod_moneda_venta,
                    EMBGASTO_RATE_COSTO: rate_costo,
                    EMBGASTO_RATE_VENTA: rate_venta,
                },
                clasificacion: cod_rubro,
                PORCENTAJE_COSTO: costo,
                PORCENTAJE_VENTA: venta, 
                VALOR_CALCULO: valor_calculo
            }
        } else if(es_cobertura){
            gasto = { ...rubro }
        } else {
            gasto = {
                ...rubro,
                METODO_ID: metodo.COD_METODO,
                EMBGASTO_COSTO_RUBRO: costo,
                EMBGASTO_VENTA_RUBRO: venta,
                EMBGASTO_RATE_COSTO: rate_costo,
                EMBGASTO_RATE_VENTA: rate_venta,
                MONEDA_COSTO_ID: cod_moneda_costo,
                MONEDA_VENTA_ID: cod_moneda_venta,
                SALDO_COSTO: costo,
                VALOR_CALCULO: valor_calculo
            }
        }
    } 
    return {porcentaje, gasto}

        
}

const obtenerValorCalculo = (campos) =>{
    return valor_calculo = campos.cod_tipo_calculo == 87 ? campos.valor_kilos
        : campos.cod_tipo_calculo == 88 ? campos.valor_libras
        : campos.cod_tipo_calculo == 89 ? campos.valor_flete
        : campos.cod_tipo_calculo == 90 ? campos.valor_dueagent
        : campos.cod_tipo_calculo == 91 ? campos.valor_cw
        : campos.cod_tipo_calculo == 152 ? campos.valor_por_peso
        : [132, 340, 356].includes(campos.cod_tipo_calculo) ? 1
        : null
}

async function validarRutas({cod_metodo, metodo_todos_los_paises, cod_puntoenlace_origen, cod_puntoenlace_destino, 
    cod_pais_origen, cod_pais_destino, cod_continente_origen, cod_continente_destino, cod_cc}) {

    const rutas = await azureSqlClient({TR: "TARIFA_RUTA"})
        .where('TR.METODO_ID',`${cod_metodo}`)
        .where('TR.ESTADO_ID',1)
        .select("TR.METODO_ID", "TR.PUNTOENLACE_ID", "TR.PAIS_ID", "TR.CONTINENTE_ID", "TR.TIPO_RUTA_ID");

    const matchesOrigen = (ruta) => {
        if (ruta.PUNTOENLACE_ID) return ruta.PUNTOENLACE_ID == cod_puntoenlace_origen;
        if (ruta.PAIS_ID)        return ruta.PAIS_ID        == cod_pais_origen;
        if (ruta.CONTINENTE_ID)  return ruta.CONTINENTE_ID  == cod_continente_origen;
        return false; // ruta with no geographic filter — should not match anything
    };

    const matchesDestino = (ruta) => {
        if (ruta.PUNTOENLACE_ID) return ruta.PUNTOENLACE_ID == cod_puntoenlace_destino;
        if (ruta.PAIS_ID)        return ruta.PAIS_ID        == cod_pais_destino;
        if (ruta.CONTINENTE_ID)  return ruta.CONTINENTE_ID  == cod_continente_destino;
        return false;
    };

    if (metodo_todos_los_paises) {
        return !rutas.some(ruta =>
            ruta.TIPO_RUTA_ID === 113 ? matchesOrigen(ruta) : matchesDestino(ruta)
        );
    } else {
        const rutasOrigen  = rutas.filter(r => r.TIPO_RUTA_ID === 113);
        const rutasDestino = rutas.filter(r => r.TIPO_RUTA_ID !== 113);

        const tiene_origen  = rutasOrigen.length  > 0;
        const tiene_destino = rutasDestino.length > 0;
        const check_origen_destino = cod_cc == 16 ? tiene_destino : tiene_origen

        const origen_valido  = tiene_origen  ? rutasOrigen.some(matchesOrigen)   : true;
        const destino_valido = tiene_destino ? rutasDestino.some(matchesDestino) : true;

        return check_origen_destino && (origen_valido && destino_valido);
    }
}

const validarEntidad = async (cod_metodo, entidad_id, cod_tipo_tarifa) => {
    const entidades = await azureSqlClient({TE: "TARIFA_ENTIDAD"})
        .where('TE.METODO_ID',`${cod_metodo}`)
        .where('TE.ESTADO_ID',1)
        .select("TE.ENTIDAD_ID")

    let entidad_valida = (cod_tipo_tarifa == 97) ? true : false
    entidades.forEach(entidad => {
        if(entidad.ENTIDAD_ID == entidad_id){
            entidad_valida = !entidad_valida
        }
    })
    return entidad_valida
}
 
const validarCommodity = async (cod_metodo, metodo_todos_los_commodities, cod_commodity) => {
    const commodities = await azureSqlClient({MC: "METODO_COMMODITY"})
        .where('MC.METODO_ID',`${cod_metodo}`)
        .where('MC.ESTADO_ID',1)
        .select("MC.COMMODITY_ID")

    let commodity_valida = (metodo_todos_los_commodities) ? true : false
    commodities.forEach(commoodity => {
        if(commoodity.COMMODITY_ID == cod_commodity){
            commodity_valida = !commodity_valida
        }
    })
    return commodity_valida
}

function obtenerMejorServicio(servicios, filtro_clasificacion, filtro_tipo, filtro_servicio, filtro_transporte) {
    if (!servicios || servicios.length === 0) return null;
    if (servicios.length === 1) return servicios[0];

    const CLASIFICACION_GENERAL = new Set([null, undefined, 123]);
    const TIPO_GENERAL = new Set([null, undefined, 119]);
    const SERVICIO_GENERAL = new Set([null, undefined]);
    const TRANSPORTE_GENERAL = new Set([null, undefined]);

    const isGeneric = (set, value) => set.has(value);

    function getScore(genericSet, targetValue, serviceValue) {
        if (isGeneric(genericSet, targetValue))   return 0; // dimension irrelevant
        if (isGeneric(genericSet, serviceValue))  return 1; // service is generic, target is specific
        if (serviceValue === targetValue)         return 0; // exact match
        return Infinity;                                    // specific but wrong — upstream bug
    }

    function getPriority(servicio) {
        const classScore       = getScore(CLASIFICACION_GENERAL, filtro_clasificacion, servicio.COD_CLASIFICACION_CARGA);
        const typeScore        = getScore(TIPO_GENERAL, filtro_tipo, servicio.COD_TIPO_CARGA);
        const servicioScore    = getScore(SERVICIO_GENERAL, filtro_servicio, servicio.COD_TIPO_SERVICIO);
        const transporteScore  = getScore(TRANSPORTE_GENERAL, filtro_transporte, servicio.CATEGORIA_TRANSPORTE);

        // Class > Type > everything else (equal weight among the rest)
        return (classScore * 6)
        + (typeScore * 4)
        + (servicioScore * 1)
        + (transporteScore * 1)
    }

    return servicios.reduce((best, current) => {
        return  getPriority(current) < getPriority(best) ? current : best;
    });
}

const cache_puntos_enlace = async () => {
    const data = await azureSqlClient({PE:"PUNTO_ENLACE"})
    .leftJoin({ P: "PAIS" }, function () {
        this.on( 'P.PAIS_ID', '=', 'PE.PAIS_ID');
    })
    .where('PE.ESTADO_ID', 1)
    .select(
        'PE.PUNTOENLACE_ID AS COD_PUNTOENLACE', 
        'PE.PAIS_ID AS COD_PAIS', 
        'P.CONTINENTE_ID',
    )

    const obj = {}
    data.map(pe => obj[pe.COD_PUNTOENLACE] = { ...pe })
    return obj
}