const { insertar_entidad_preferencia_transporte } = require("./entidad_preferencia_transporte");
const { insertar_entidad_preferencia_transporte_pais } = require("./entidad_preferencia_transporte_pais");
const { insertar_entidad_preferencias_transporte_clasificacion } = require("./entidad_preferencias_transporte_clasificacion");
const { insertar_entidad_preferencias_transporte_tipo } = require("./entidad_preferencias_transporte_tipo");

module.exports.getlista_entidad_preferencia = async (campos) => {
    const estructuraConsulta = azureSqlClient({ EP: "ENTIDAD_PREFERENCIA" });

    if ('entidad_preferencia_id' in campos) {
        estructuraconsulta.where('EP.ENTIDAD_PREFERENCIA_ID', `${campos.entidad_preferencia_id}`);
    }
    if ('entidad_id' in campos) {
        estructuraconsulta.where('EP.ENTIDAD_ID', `${campos.entidad_id}`);
    }
    if ('entidadcontacto_id' in campos) {
        estructuraconsulta.where('EP.ENTIDADCONTACTO_ID', `${campos.entidadcontacto_id}`);
    }
    if ('industria_id' in campos) {
        estructuraconsulta.where('EP.INDUSTRIA_ID', `${campos.industria_id}`);
    }
    if ('periodicidad_id' in campos) {
        estructuraconsulta.where('EP.PERIODICIDAD_ID', `${campos.periodicidad_id}`);
    }
    if ('commodity_id' in campos) {
        estructuraconsulta.where('EP.COMMODITY_ID', `${campos.commodity_id}`);
    }
    if ('instruccion' in campos) {
        estructuraconsulta.where('EP.INSTRUCCION', `${campos.instrucciON}`);
    }

    const data = await estructuraConsulta.select(
        "EP.ENTIDAD_PREFERENCIA_ID AS ENTIDAD_PREFERENCIA_ID",
        "EP.ENTIDAD_ID AS ENTIDAD_ID",
        "EP.ENTIDADCONTACTO_ID AS ENTIDADCONTACTO_ID",
        "EP.ENTIDADDIRECCION_ID AS ENTIDADDIRECCION_ID",
        "EP.INDUSTRIA_ID AS INDUSTRIA_ID",
        "EP.PERIODICIDAD_ID AS PERIODICIDAD_ID",
        "EP.COMMODITY_ID AS COMMODITY_ID",
        "EP.INSTRUCCION AS INSTRUCCION",
        "EP.PESO_OBJETIVO"
    );

    return data;
}


module.exports.insertar_entidad_preferencia = async (campos) => {
    if(('entidad_id' in campos)){
        console.log(campos)
        try {
            let resinsert = await azureSqlClient("ENTIDAD_PREFERENCIA")
            .insert({
                ENTIDAD_ID : campos.entidad_id,
                ENTIDADCONTACTO_ID : campos.entidadcontacto_id,
                ENTIDADDIRECCION_ID: campos.entidaddireccion_id,
                INDUSTRIA_ID : campos.industria_id,
                PERIODICIDAD_ID : campos.periodicidad_id,
                COMMODITY_ID : campos.commodity_id,
                INSTRUCCION : campos.instruccion,
                ESTADO_ID : campos.cod_estado || 1,
                PESO_OBJETIVO: campos.peso_objetivo
            })
            .returning('ENTIDAD_PREFERENCIA_ID')
            .then(async (key) => {
                console.log("Nuevo ENTIDAD_PREFERENCIA creado ID:", key[0]['ENTIDAD_PREFERENCIA_ID']);
                return { 'success': true,
                            "cod_mensaje": 1041,
                            'mensaje': 'ENTIDAD_PREFERENCIA creado correctamente',
                            'entidad_preferencia_id': key[0]['ENTIDAD_PREFERENCIA_ID'].toString() };
            }).catch((e) => {
                console_log(e.toString());
                return { "success": false, "cod_mensaje": 1042, "error": e.toString() };
            });

            return resinsert;

        } catch (error) {
            return { 'success': false, "cod_mensaje": 1044, 'error': error.toString() };
        }


    } else {
        return { 'success': false, "cod_mensaje": 1043, 'mensaje': 'faltan parametros requeridos, verifique' };
    }
}


module.exports.actualizar_entidad_preferencia = async (campos) => {
    if(('entidad_preferencia_id' in campos) && ('entidad_id' in campos)){
        try {
            let dataActualiza = await azureSqlClient("ENTIDAD_PREFERENCIA")
            .where('ENTIDAD_PREFERENCIA_ID', `${campos.entidad_preferencia_id}`)
            .update({
                ENTIDAD_ID : campos.entidad_id,
                ENTIDADCONTACTO_ID : campos.entidadcontacto_id,
                ENTIDADDIRECCION_ID: campos.entidaddireccion_id,
                INDUSTRIA_ID : campos.industria_id,
                PERIODICIDAD_ID : campos.periodicidad_id,
                COMMODITY_ID : campos.commodity_id,
                INSTRUCCION : campos.instruccion,
                ESTADO_ID : campos.cod_estado,
                PESO_OBJETIVO: campos.peso_objetivo
            }).then(() => {
                console.log("ENTIDAD_PREFERENCIA actualizado", campos.entidad_preferencia_id);
                return { 'success': true,
                         "cod_mensaje": 1031,
                         'mensaje': 'ENTIDAD_PREFERENCIA actualizado correctamente',
                         'entidad_preferencia_id': campos.entidad_preferencia_id };
            }).catch((e) => {
                console_log(e.toString());
                return { "success": false, "cod_mensaje": 1042, "error": e.toString() };
            });
            return dataActualiza;

        } catch (error) {
            return { "success": false, "cod_mensaje": 1044, "error": error.toString() };
        }

    } else {
        return { 'success': false, "cod_mensaje": 1043, 'mensaje': 'faltan parametros requeridos, verifique' };
    }
}


module.exports.eliminar_entidad_preferencia = async (campos) => {
    if('entidad_preferencia_id' in campos){
        try {
            var busqueda = await azureSqlClient({ EP: "ENTIDAD_PREFERENCIA" })
                .where("EP.ENTIDAD_PREFERENCIA_ID", `${campos.entidad_preferencia_id}`)
                .first();

            if(busqueda){
                let eliminar = await azureSqlClient("ENTIDAD_PREFERENCIA")
                .where('ENTIDAD_PREFERENCIA_ID', `${campos.entidad_preferencia_id}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return { 'success': true, "cod_mensaje": 1051, 'mensaje': 'ENTIDAD_PREFERENCIA eliminado correctamente' };
                }).catch((e) => {
                    console_log(e.toString());
                    return { "success": false, "cod_mensaje": 1052, "error": e.toString() };
                });

                return eliminar;

            } else {
                return { 'success': false, "cod_mensaje": 1054, 'mensaje': 'ENTIDAD_PREFERENCIA no fue localizado' };
            }

        } catch (error) {
            return { "success": false, "cod_mensaje": 1052, "error": error.toString() };
        }

    } else {
        return { 'success': false, "cod_mensaje": 1053, 'mensaje': 'Debe enviar el parámetro' };
    }
}


module.exports.carga_entidad_preferencia_completa = async (campos) => {
    if(('entidad_id' in campos)){

        // BUSCAR SI YA EXISTEN PREFERENCIAS 
        const busqueda = await azureSqlClient({ EP: "ENTIDAD_PREFERENCIA" })
        .where('EP.ENTIDAD_ID', `${campos.entidad_id}`)
        .first()
        let preferencias = null
        if(!busqueda){
            preferencias = await this.insertar_entidad_preferencia(campos)
        } else {
            preferencias = await this.actualizar_entidad_preferencia({
                ...campos, "entidad_preferencia_id": busqueda.ENTIDAD_PREFERENCIA_ID, 
            })
        }

        if(preferencias.success){

            // DESHABILITAR LAS PREFERENCIAS TRANSPORTE ANTIGUAS
            await azureSqlClient("ENTIDAD_PREFERENCIA_TRANSPORTE")
            .where('ENTIDAD_PREFERENCIA_ID', `${preferencias.entidad_preferencia_id}`)
            .update({ ESTADO_ID : 2})

            await azureSqlClient("ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS")
            .where('ENTIDAD_PREFERENCIA_ID', `${preferencias.entidad_preferencia_id}`)
            .update({ ESTADO_ID : 2})

            await azureSqlClient("ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO")
            .where('ENTIDAD_PREFERENCIA_ID', `${preferencias.entidad_preferencia_id}`)
            .update({ ESTADO_ID : 2})

            await azureSqlClient("ENTIDAD_PREFERENCIAS_TRANSPORTE_CLASIFICACION")
            .where('ENTIDAD_PREFERENCIA_ID', `${preferencias.entidad_preferencia_id}`)
            .update({ ESTADO_ID : 2})


            for await(let tipo of campos.transportes){

                const transporte = await insertar_entidad_preferencia_transporte({
                    entidad_preferencia_id : preferencias.entidad_preferencia_id,
                    tipo_transporte_id : tipo.tipo_transporte_id,
                    cod_estado : 1
                })

                if(transporte.success){
                    for await(let pais of tipo.paises){
                        await insertar_entidad_preferencia_transporte_pais({
                            entidad_preferencias_transporte_id: transporte.entidad_preferencias_transporte_id,
                            entidad_preferencia_id : preferencias.entidad_preferencia_id,
                            pais_id : pais,
                            cod_estado : 1
                        })
                    }
                    for await(let tipo_carga of tipo.tipo_carga){
                        await insertar_entidad_preferencias_transporte_tipo({
                            entidad_preferencias_transporte_id: transporte.entidad_preferencias_transporte_id,
                            entidad_preferencia_id : preferencias.entidad_preferencia_id,
                            tipo_carga_id : tipo_carga,
                            cod_estado : 1
                        })
                    }
                    for await(let clasificacion of tipo.clasificacion){
                        await insertar_entidad_preferencias_transporte_clasificacion({
                            entidad_preferencias_transporte_id: transporte.entidad_preferencias_transporte_id,
                            entidad_preferencia_id : preferencias.entidad_preferencia_id,
                            clasificacion_carga_id : clasificacion,
                            cod_estado : 1
                        })
                    }
                }

            }

            return {
                ...preferencias,
                'mensaje': 'Preferencias actualizadas correctamente'
            }

        } else {
            return preferencias;
        }
    } else {
        return { 'success': false, "cod_mensaje": 1043, 'mensaje': 'faltan parametros requeridos, verifique' };
    }
}

module.exports.getlista_entidad_preferencia_completa = async (campos) => {
    if(('entidad_id' in campos)){

        const data = await azureSqlClient({ EP: "ENTIDAD_PREFERENCIA" })
        .where('EP.ENTIDAD_ID', `${campos.entidad_id}`)
        .first(
            "EP.ENTIDAD_PREFERENCIA_ID AS entidad_preferencia_id",
            "EP.ENTIDAD_ID AS entidad_id",
            "EP.ENTIDADCONTACTO_ID AS entidadcontacto_id",
            "EP.ENTIDADDIRECCION_ID AS entidaddireccion_id",
            "EP.INDUSTRIA_ID AS industria_id",
            "EP.PERIODICIDAD_ID AS periodicidad_id",
            "EP.COMMODITY_ID AS commodity_id",
            "EP.INSTRUCCION AS instruccion",
            "EP.PESO_OBJETIVO"
        );

        if(!data){
            return { 'success': true, 'mensaje': 'No han sido cargadas las preferencias de esta entidad'};
        }

        data["transportes"] = []

        let lista_transporte = await azureSqlClient({ EPT: "ENTIDAD_PREFERENCIA_TRANSPORTE" })
        .where('EPT.ENTIDAD_PREFERENCIA_ID', `${data.entidad_preferencia_id}`)
        .where('EPT.ESTADO_ID', 1)
        .select(
            "EPT.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID AS entidad_preferencias_transporte_id",
            "EPT.TIPO_TRANSPORTE_ID AS tipo_transporte_id"
        );

        for await (let transporte of lista_transporte){

            const paises = await azureSqlClient({ EPTP: "ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS" })
            .where('EPTP.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID', `${transporte.entidad_preferencias_transporte_id}`)
            .where('EPTP.ESTADO_ID', 1)
            .select("*")
            transporte.paises = paises.map(pais => pais.PAIS_ID)

            const tipo_carga = await azureSqlClient({ EPTT: "ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO" })
            .where('EPTT.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID', `${transporte.entidad_preferencias_transporte_id}`)
            .where('EPTT.ESTADO_ID', 1)
            .select("*")
            transporte.tipo_carga = tipo_carga.map(tipo => tipo.TIPO_CARGA_ID)

            const clasificacion = await azureSqlClient({ EPTC: "ENTIDAD_PREFERENCIAS_TRANSPORTE_CLASIFICACION" })
            .where('EPTC.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID', `${transporte.entidad_preferencias_transporte_id}`)
            .where('EPTC.ESTADO_ID', 1)
            .select("*")
            transporte.clasificacion = clasificacion.map(pais => pais.CLASIFICACION_CARGA_ID)

            data["transportes"].push(transporte)
        }

        return { 'success': true, "data": data }


    } else {
        return { 'success': false, "cod_mensaje": 1043, 'mensaje': 'faltan parametros requeridos, verifique' };
    }
}