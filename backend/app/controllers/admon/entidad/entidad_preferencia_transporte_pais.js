module.exports.getlista_entidad_preferencia_transporte_pais = async (campos) => {
    const estructuraConsulta = azureSqlClient({ EPTP: "ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS" });

    if ('entidad_preferencia_transporte_pais_id' in campos) {
        estructuraConsulta.where('EPTP.ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS_ID', `${campos.entidad_preferencia_transporte_pais_id}`);
    }
    if ('entidad_preferencias_transporte_id' in campos) {
        estructuraConsulta.where('EPTP.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID', `${campos.entidad_preferencias_transporte_id}`);
    }
    if ('pais_id' in campos) {
        estructuraConsulta.where('EPTP.PAIS_ID', `${campos.pais_id}`);
    }
    if ('entidad_preferencia_id' in campos) {
        estructuraConsulta.where('EPTP.ENTIDAD_PREFERENCIA_ID', `${campos.entidad_preferencia_id}`);
    }
    if ('estado_id' in campos) {
        estructuraConsulta.where('EPTP.ESTADO_ID', `${campos.estado_id}`);
    }

    const data = await estructuraConsulta.select(
        "EPTP.ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS_ID AS ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS_ID",
        "EPTP.ENTIDAD_PREFERENCIAS_TRANSPORTE_ID AS ENTIDAD_PREFERENCIAS_TRANSPORTE_ID",
        "EPTP.ENTIDAD_PREFERENCIA_ID AS ENTIDAD_PREFERENCIA_ID",
        "EPTP.PAIS_ID AS PAIS_ID",
        "EPTP.ESTADO_ID AS ESTADO_ID"
    );

    return data;
}


module.exports.insertar_entidad_preferencia_transporte_pais = async (campos) => {
    if(('entidad_preferencias_transporte_id' in campos) && ('entidad_preferencia_id' in campos) && ('pais_id' in campos)){
        try {
            let resinsert = await azureSqlClient("ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS")
            .insert({
                ENTIDAD_PREFERENCIAS_TRANSPORTE_ID : campos.entidad_preferencias_transporte_id,
                ENTIDAD_PREFERENCIA_ID : campos.entidad_preferencia_id,
                PAIS_ID : campos.pais_id,
                ESTADO_ID : campos.cod_estado,
            })
            .returning('ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS_ID')
            .then(async (key) => {
                console.log("Nuevo ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS creado ID:", key[0]['ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS_ID']);
                return { 'success': true,
                            "cod_mensaje": 1041,
                            'mensaje': 'ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS creado correctamente',
                            'entidad_preferencia_transporte_pais_id': key[0]['ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS_ID'].toString() };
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


module.exports.actualizar_entidad_preferencia_transporte_pais = async (campos) => {
    if(('entidad_preferencia_transporte_pais_id' in campos) && ('entidad_preferencias_transporte_id' in campos) && ('entidad_preferencia_id' in campos) && ('pais_id' in campos)){
        try {
            let dataActualiza = await azureSqlClient("ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS")
            .where('ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS_ID', `${campos.entidad_preferencia_transporte_pais_id}`)
            .update({
                ENTIDAD_PREFERENCIAS_TRANSPORTE_ID : campos.entidad_preferencias_transporte_id,
                ENTIDAD_PREFERENCIA_ID : campos.entidad_preferencia_id,
                PAIS_ID : campos.pais_id,
                ESTADO_ID : campos.cod_estado,
            }).then(() => {
                console.log("ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS actualizado", campos.entidad_preferencia_transporte_pais_id);
                return { 'success': true,
                         "cod_mensaje": 1031,
                         'mensaje': 'ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS actualizado correctamente',
                         'entidad_preferencia_transporte_pais_id': campos.entidad_preferencia_transporte_pais_id };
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


module.exports.eliminar_entidad_preferencia_transporte_pais = async (campos) => {
    if('entidad_preferencia_transporte_pais_id' in campos){
        try {
            var busqueda = await azureSqlClient({ EPTP: "ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS" })
                .where("EPTP.ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS_ID", `${campos.entidad_preferencia_transporte_pais_id}`)
                .first();

            if(busqueda){
                let eliminar = await azureSqlClient("ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS")
                .where('ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS_ID', `${campos.entidad_preferencia_transporte_pais_id}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return { 'success': true, "cod_mensaje": 1051, 'mensaje': 'ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS eliminado correctamente' };
                }).catch((e) => {
                    console_log(e.toString());
                    return { "success": false, "cod_mensaje": 1052, "error": e.toString() };
                });

                return eliminar;

            } else {
                return { 'success': false, "cod_mensaje": 1054, 'mensaje': 'ENTIDAD_PREFERENCIA_TRANSPORTE_PAIS no fue localizado' };
            }

        } catch (error) {
            return { "success": false, "cod_mensaje": 1052, "error": error.toString() };
        }

    } else {
        return { 'success': false, "cod_mensaje": 1053, 'mensaje': 'Debe enviar el parámetro' };
    }
}