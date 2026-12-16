module.exports.getlista_entidad_preferencia_transporte = async (campos) => {
    const estructuraConsulta = azureSqlClient({ EPT: "ENTIDAD_PREFERENCIA_TRANSPORTE" });

    if ('entidad_preferencias_transporte_id' in campos) {
        estructuraConsulta.where('EPT.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID', `${campos.entidad_preferencias_transporte_id}`);
    }
    if ('entidad_preferencia_id' in campos) {
        estructuraConsulta.where('EPT.ENTIDAD_PREFERENCIA_ID', `${campos.entidad_preferencia_id}`);
    }
    if ('tipo_transporte_id' in campos) {
        estructuraConsulta.where('EPT.TIPO_TRANSPORTE_ID', `${campos.tipo_transporte_id}`);
    }
    if ('estado_id' in campos) {
        estructuraConsulta.where('EPT.ESTADO_ID', `${campos.estado_id}`);
    }

    const data = await estructuraConsulta.select(
        "EPT.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID AS ENTIDAD_PREFERENCIAS_TRANSPORTE_ID",
        "EPT.ENTIDAD_PREFERENCIA_ID AS ENTIDAD_PREFERENCIA_ID",
        "EPT.TIPO_TRANSPORTE_ID AS TIPO_TRANSPORTE_ID",
        "EPT.ESTADO_ID AS ESTADO_ID"
    );

    return data;
}


module.exports.insertar_entidad_preferencia_transporte = async (campos) => {
    if(('entidad_preferencia_id' in campos) && ('tipo_transporte_id' in campos)){
        try {
            let resinsert = await azureSqlClient("ENTIDAD_PREFERENCIA_TRANSPORTE")
            .insert({
                ENTIDAD_PREFERENCIA_ID : campos.entidad_preferencia_id,
                TIPO_TRANSPORTE_ID : campos.tipo_transporte_id,
                ESTADO_ID : campos.cod_estado,
            })
            .returning('ENTIDAD_PREFERENCIAS_TRANSPORTE_ID')
            .then(async (key) => {
                console.log("Nuevo ENTIDAD_PREFERENCIA_TRANSPORTE creado ID:", key[0]['ENTIDAD_PREFERENCIAS_TRANSPORTE_ID']);
                return { 'success': true,
                            "cod_mensaje": 1041,
                            'mensaje': 'ENTIDAD_PREFERENCIA_TRANSPORTE creado correctamente',
                            'entidad_preferencias_transporte_id': key[0]['ENTIDAD_PREFERENCIAS_TRANSPORTE_ID'].toString() };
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


module.exports.actualizar_entidad_preferencia_transporte = async (campos) => {
    if(('entidad_preferencias_transporte_id' in campos) && ('entidad_preferencia_id' in campos) && ('tipo_transporte_id' in campos)){
        try {
            let dataActualiza = await azureSqlClient("ENTIDAD_PREFERENCIA_TRANSPORTE")
            .where('ENTIDAD_PREFERENCIAS_TRANSPORTE_ID', `${campos.entidad_preferencias_transporte_id}`)
            .update({
                ENTIDAD_PREFERENCIA_ID : campos.entidad_preferencia_id,
                TIPO_TRANSPORTE_ID : campos.tipo_transporte_id,
                ESTADO_ID : campos.cod_estado,
            }).then(() => {
                console.log("ENTIDAD_PREFERENCIA_TRANSPORTE actualizado", campos.entidad_preferencias_transporte_id);
                return { 'success': true,
                         "cod_mensaje": 1031,
                         'mensaje': 'ENTIDAD_PREFERENCIA_TRANSPORTE actualizado correctamente',
                         'entidad_preferencias_transporte_id': campos.entidad_preferencias_transporte_id };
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


module.exports.eliminar_entidad_preferencia_transporte = async (campos) => {
    if('entidad_preferencias_transporte_id' in campos){
        try {
            var busqueda = await azureSqlClient({ EPT: "ENTIDAD_PREFERENCIA_TRANSPORTE" })
                .where("EPT.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID", `${campos.entidad_preferencias_transporte_id}`)
                .first();

            if(busqueda){
                let eliminar = await azureSqlClient("ENTIDAD_PREFERENCIA_TRANSPORTE")
                .where('ENTIDAD_PREFERENCIAS_TRANSPORTE_ID', `${campos.entidad_preferencias_transporte_id}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return { 'success': true, "cod_mensaje": 1051, 'mensaje': 'ENTIDAD_PREFERENCIA_TRANSPORTE eliminado correctamente' };
                }).catch((e) => {
                    console_log(e.toString());
                    return { "success": false, "cod_mensaje": 1052, "error": e.toString() };
                });

                return eliminar;

            } else {
                return { 'success': false, "cod_mensaje": 1054, 'mensaje': 'ENTIDAD_PREFERENCIA_TRANSPORTE no fue localizado' };
            }

        } catch (error) {
            return { "success": false, "cod_mensaje": 1052, "error": error.toString() };
        }

    } else {
        return { 'success': false, "cod_mensaje": 1053, 'mensaje': 'Debe enviar el parámetro' };
    }
}