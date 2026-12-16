module.exports.getlista_entidad_moneda = async (campos) => {
    const estructuraConsulta = azureSqlClient({ EMF: "ENTIDAD_MONEDA_FEL" })
        .leftJoin({ E: "EMPRESA" }, "EMF.EMPRESA_ID", "E.EMPRESA_ID")
        .leftJoin({ CC: "CENTRO_COSTO" }, "EMF.CENCOS_ID", "CC.CENCOS_ID")
        .leftJoin({ EN: "ENTIDAD" }, "EMF.ENTIDAD_ID", "EN.ENTIDAD_ID")
        .leftJoin({ M: "MONEDA" }, "EMF.MONEDA_ID", "M.MONEDA_ID");

    if ('entidadmoneda_id' in campos) {
        estructuraConsulta.where('EMF.ENTIDADMONEDA_ID', `${campos.entidadmoneda_id}`);
    }
    if ('empresa_id' in campos) {
        estructuraConsulta.where('EMF.EMPRESA_ID', `${campos.empresa_id}`);
    }
    if ('cencos_id' in campos) {
        estructuraConsulta.where('EMF.CENCOS_ID', `${campos.cencos_id}`); 
    }
    if ('entidad_id' in campos) {
        estructuraConsulta.where('EMF.ENTIDAD_ID', `${campos.entidad_id}`);
    }
    if ('moneda_id' in campos) {
        estructuraConsulta.where('EMF.MONEDA_ID', `${campos.moneda_id}`);
    }
    if ('entidadmoneda_facturacion_especial' in campos) {
        estructuraConsulta.where('EMF.ENTIDADMONEDA_FACTURACION_ESPECIAL', `${campos.entidadmoneda_facturacion_especial}`);
    }

    const data = await estructuraConsulta.select(
        "EMF.ENTIDADMONEDA_ID AS ENTIDADMONEDA_ID",
        "EMF.EMPRESA_ID AS EMPRESA_ID",
        "EMF.CENCOS_ID AS CENCOS_ID", 
        "EMF.ENTIDAD_ID AS ENTIDAD_ID",
        "EMF.MONEDA_ID AS MONEDA_ID",
        "EMF.ENTIDADMONEDA_FACTURACION_ESPECIAL AS ENTIDADMONEDA_FACTURACION_ESPECIAL",
        "E.EMPRESA_NOMBRE AS EMPRESA_NOMBRE",
        "CC.CENCOD_NOMBRE AS CENCOD_NOMBRE",
        "EN.ENTIDAD_NOMBRE AS ENTIDAD_NOMBRE",
        "M.MONEDA_DESCRIPCION AS MONEDA_DESCRIPCION",
    );

    return data;
}


module.exports.insertar_entidad_moneda = async (campos) => {
    if(('empresa_id' in campos) && ('cencos_id' in campos) && ('entidad_id' in campos) && ('moneda_id' in campos)){
        try {
            let resinsert = await azureSqlClient("ENTIDAD_MONEDA_FEL")
            .insert({
                EMPRESA_ID : campos.empresa_id,
                CENCOS_ID : campos.cencos_id,
                ENTIDAD_ID : campos.entidad_id,
                MONEDA_ID : campos.moneda_id,
                ENTIDADMONEDA_FACTURACION_ESPECIAL : campos.entidadmoneda_facturacion_especial
            })
            .returning('ENTIDADMONEDA_ID')
            .then(async (key) => {
                console.log("Nuevo ENTIDAD_MONEDA_FEL creado ID:", key[0]['ENTIDADMONEDA_ID']);
                return { 'success': true,
                            "cod_mensaje": 1041,
                            'mensaje': 'ENTIDAD_MONEDA_FEL creado correctamente',
                            'entidadmoneda_id': key[0]['ENTIDADMONEDA_ID'].toString() };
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


module.exports.actualizar_entidad_moneda = async (campos) => {
    if(('entidadmoneda_id' in campos) && ('empresa_id' in campos) && ('cencos_id' in campos) && ('entidad_id' in campos) 
        && ('moneda_id' in campos)){
        try {
            let dataActualiza = await azureSqlClient("ENTIDAD_MONEDA_FEL")
            .where('ENTIDADMONEDA_ID', `${campos.entidadmoneda_id}`)
            .update({
                EMPRESA_ID : campos.empresa_id,
                CENCOS_ID : campos.cencos_id,
                ENTIDAD_ID : campos.entidad_id,
                MONEDA_ID : campos.moneda_id,
                ENTIDADMONEDA_FACTURACION_ESPECIAL : campos.entidadmoneda_facturacion_especial
            }).then(() => {
                console.log("ENTIDAD_MONEDA_FEL actualizado", campos.entidadmoneda_id);
                return { 'success': true,
                         "cod_mensaje": 1031,
                         'mensaje': 'ENTIDAD_MONEDA_FEL actualizado correctamente',
                         'entidadmoneda_id': campos.entidadmoneda_id };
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


module.exports.eliminar_entidad_moneda = async (campos) => {
    if('entidadmoneda_id' in campos){
        try {
            var busqueda = await azureSqlClient({ EMF: "ENTIDAD_MONEDA_FEL" })
                .where("EMF.ENTIDADMONEDA_ID", `${campos.entidadmoneda_id}`)
                .first();

            if(busqueda){
                let eliminar = await azureSqlClient("ENTIDAD_MONEDA_FEL")
                .where('ENTIDADMONEDA_ID', `${campos.entidadmoneda_id}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return { 'success': true, "cod_mensaje": 1051, 'mensaje': 'ENTIDAD_MONEDA_FEL eliminado correctamente' };
                }).catch((e) => {
                    console_log(e.toString());
                    return { "success": false, "cod_mensaje": 1052, "error": e.toString() };
                });

                return eliminar;

            } else {
                return { 'success': false, "cod_mensaje": 1054, 'mensaje': 'ENTIDAD_MONEDA_FEL no fue localizado' };
            }

        } catch (error) {
            return { "success": false, "cod_mensaje": 1052, "error": error.toString() };
        }

    } else {
        return { 'success': false, "cod_mensaje": 1053, 'mensaje': 'Debe enviar el parámetro' };
    }
}