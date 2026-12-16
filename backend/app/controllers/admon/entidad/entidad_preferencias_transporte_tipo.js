module.exports.getlista_entidad_preferencias_transporte_tipo = async (campos) => {
    const estructuraConsulta = azureSqlClient({ EPTT: "ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO" });

    if ('entidad_preferencia_transporte_tipo_id' in campos) {
        estructuraConsulta.where('EPTT.ENTIDAD_PREFERENCIA_TRANSPORTE_TIPO_ID', `${campos.entidad_preferencia_transporte_tipo_id}`);
    }
    if ('entidad_preferencias_transporte_id' in campos) {
        estructuraConsulta.where('EPTT.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID', `${campos.entidad_preferencias_transporte_id}`);
    }
    if ('tipo_carga_id' in campos) {
        estructuraConsulta.where('EPTT.TIPO_CARGA_ID', `${campos.tipo_carga_id}`);
    }
    if ('entidad_preferencia_id' in campos) {
        estructuraConsulta.where('EPTT.ENTIDAD_PREFERENCIA_ID', `${campos.entidad_preferencia_id}`);
    }
    if ('estado_id' in campos) {
        estructuraConsulta.where('EPTT.ESTADO_ID', `${campos.estado_id}`);
    }

    const data = await estructuraConsulta.select(
        "EPTT.ENTIDAD_PREFERENCIA_TRANSPORTE_TIPO_ID AS ENTIDAD_PREFERENCIA_TRANSPORTE_TIPO_ID",
        "EPTT.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID AS ENTIDAD_PREFERENCIAS_TRANSPORTE_ID",
        "EPTT.ENTIDAD_PREFERENCIA_ID AS ENTIDAD_PREFERENCIA_ID",
        "EPTT.TIPO_CARGA_ID AS TIPO_CARGA_ID",
        "EPTT.ESTADO_ID AS ESTADO_ID"
    );

    return data;
}


module.exports.insertar_entidad_preferencias_transporte_tipo = async (campos) => {
    if(('entidad_preferencias_transporte_id' in campos) && ('entidad_preferencia_id' in campos) && ('tipo_carga_id' in campos)){
        try {
            let resinsert = await azureSqlClient("ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO")
            .insert({
                ENTIDAD_PREFERENCIAS_TRANSPORTE_ID : campos.entidad_preferencias_transporte_id,
                ENTIDAD_PREFERENCIA_ID : campos.entidad_preferencia_id,
                TIPO_CARGA_ID : campos.tipo_carga_id,
                ESTADO_ID : campos.cod_estado,
            })
            .returning('ENTIDAD_PREFERENCIA_TRANSPORTE_TIPO_ID')
            .then(async (key) => {
                console.log("Nuevo ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO creado ID:", key[0]['ENTIDAD_PREFERENCIA_TRANSPORTE_TIPO_ID']);
                return { 'success': true,
                            "cod_mensaje": 1041,
                            'mensaje': 'ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO creado correctamente',
                            'entidad_preferencia_transporte_tipo_id': key[0]['ENTIDAD_PREFERENCIA_TRANSPORTE_TIPO_ID'].toString() };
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


module.exports.actualizar_entidad_preferencias_transporte_tipo = async (campos) => {
    if(('entidad_preferencia_transporte_tipo_id' in campos) && ('entidad_preferencia_id' in campos) && ('entidad_preferencias_transporte_id' in campos) && ('tipo_carga_id' in campos)){
        try {
            let dataActualiza = await azureSqlClient("ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO")
            .where('ENTIDAD_PREFERENCIA_TRANSPORTE_TIPO_ID', `${campos.entidad_preferencia_transporte_tipo_id}`)
            .update({
                ENTIDAD_PREFERENCIAS_TRANSPORTE_ID : campos.entidad_preferencias_transporte_id,
                ENTIDAD_PREFERENCIA_ID : campos.entidad_preferencia_id,
                TIPO_CARGA_ID : campos.tipo_carga_id,
                ESTADO_ID : campos.cod_estado,
            }).then(() => {
                console.log("ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO actualizado", campos.entidad_preferencia_transporte_tipo_id);
                return { 'success': true,
                         "cod_mensaje": 1031,
                         'mensaje': 'ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO actualizado correctamente',
                         'entidad_preferencia_transporte_tipo_id': campos.entidad_preferencia_transporte_tipo_id };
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


module.exports.eliminar_entidad_preferencias_transporte_tipo = async (campos) => {
    if('entidad_preferencia_transporte_tipo_id' in campos){
        try {
            var busqueda = await azureSqlClient({ EPTT: "ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO" })
                .where("EPTT.ENTIDAD_PREFERENCIA_TRANSPORTE_TIPO_ID", `${campos.entidad_preferencia_transporte_tipo_id}`)
                .first();

            if(busqueda){
                let eliminar = await azureSqlClient("ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO")
                .where('ENTIDAD_PREFERENCIA_TRANSPORTE_TIPO_ID', `${campos.entidad_preferencia_transporte_tipo_id}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return { 'success': true, "cod_mensaje": 1051, 'mensaje': 'ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO eliminado correctamente' };
                }).catch((e) => {
                    console_log(e.toString());
                    return { "success": false, "cod_mensaje": 1052, "error": e.toString() };
                });

                return eliminar;

            } else {
                return { 'success': false, "cod_mensaje": 1054, 'mensaje': 'ENTIDAD_PREFERENCIAS_TRANSPORTE_TIPO no fue localizado' };
            }

        } catch (error) {
            return { "success": false, "cod_mensaje": 1052, "error": error.toString() };
        }

    } else {
        return { 'success': false, "cod_mensaje": 1053, 'mensaje': 'Debe enviar el parámetro' };
    }
}