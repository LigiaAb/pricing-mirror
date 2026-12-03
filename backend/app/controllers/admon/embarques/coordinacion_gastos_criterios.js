
module.exports.getlista_coordinacion_gastos_criterio = async (campos) => {
    const estructuraConsulta = azureSqlClient({ CGC: "COORDINACION_GASTOS_CRITERIO" })
    .leftJoin({ C: "CRITERIO" }, function () {
        this.on( 'C.CRITERIO_ID', '=', 'CGC.CRITERIO_ID');
    })

    if ('EMBGASTOCRITERIO_ID' in campos) {
        estructuraConsulta.where('CGC.EMBGASTOCRITERIO_ID', `${campos.EMBGASTOCRITERIO_ID}`);
    }
    if ('EMBARQUE_ID' in campos) {
        estructuraConsulta.where('CGC.EMBARQUE_ID', `${campos.EMBARQUE_ID}`);
    }
    if ('EMBARQUE_VERSION' in campos) {
        estructuraConsulta.where('CGC.EMBARQUE_VERSION', `${campos.EMBARQUE_VERSION}`);
    }
    if ('CRITERIO_ID' in campos) {
        estructuraConsulta.where('CGC.CRITERIO_ID', `${campos.CRITERIO_ID}`);
    }

    const data = await estructuraConsulta.select(
        'CGC.EMBGASTOCRITERIO_ID',
        'CGC.EMBARQUE_ID',
        'CGC.EMBARQUE_VERSION',
        'CGC.CRITERIO_ID',
        'C.CRITERIO_CAMPO',
        'CGC.EMBGASTOCRITERIO_VALOR AS VALOR'
    );

    return data;
};

module.exports.insertar_coordinacion_gastos_criterio = async (campos) => {
    if (
        ('EMBARQUE_ID' in campos) &&
        ('CRITERIO_ID' in campos) &&
        ('VALOR' in campos)
    ) {
        let resinsert = await azureSqlClient("COORDINACION_GASTOS_CRITERIO")
        .insert({
            EMBARQUE_ID: campos.EMBARQUE_ID,
            EMBARQUE_VERSION: campos.EMBARQUE_VERSION,
            CRITERIO_ID: campos.CRITERIO_ID,
            EMBGASTOCRITERIO_VALOR: campos.VALOR
        })
        .returning('EMBGASTOCRITERIO_ID')
        .then(async (criterio) => {
            console.log('Nuevo coordinacion_gastos_criterio creado ID:', criterio[0]['EMBGASTOCRITERIO_ID']);
            return {
                success: true,
                cod_mensaje: 1041,
                mensaje: 'coordinacion_gastos_criterio creado correctamente',
                EMBGASTOCRITERIO_ID: criterio[0]['EMBGASTOCRITERIO_ID'].toString()
            };
        }).catch((e) => {
            console_log(e.toString());
            return { success: false, cod_mensaje: 1042, error: e.toString() };
        });

    return resinsert;
    } else {
        return { success: false, cod_mensaje: 1043, mensaje: 'faltan parametros requeridos, verifique' };
    }
};

module.exports.actualizar_coordinacion_gastos_criterio = async (campos) => {
    if (
        ('EMBGASTOCRITERIO_ID' in campos) &&
        ('EMBARQUE_ID' in campos) &&
        ('EMBARQUE_VERSION' in campos) &&
        ('CRITERIO_ID' in campos) &&
        ('VALOR' in campos)
    ) {
        try {
            let dataActualiza = await azureSqlClient("COORDINACION_GASTOS_CRITERIO")
                .where('EMBGASTOCRITERIO_ID', `${campos.EMBGASTOCRITERIO_ID}`)
                .update({
                    EMBARQUE_ID: campos.EMBARQUE_ID,
                    EMBARQUE_VERSION: campos.EMBARQUE_VERSION,
                    CRITERIO_ID: campos.CRITERIO_ID,
                    EMBGASTOCRITERIO_VALOR: campos.VALOR
                }).then(() => {
                    console.log('coordinacion_gastos_criterio actualizado', campos.EMBGASTOCRITERIO_ID);
                    return {
                        success: true,
                        cod_mensaje: 1031,
                        mensaje: 'coordinacion_gastos_criterio actualizado correctamente',
                        EMBGASTOCRITERIO_ID: campos.EMBGASTOCRITERIO_ID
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
        return { success: false, cod_mensaje: 1043, mensaje: 'faltan parametros requeridos, verifique' };
    }
};

module.exports.eliminar_coordinacion_gastos_criterio = async (campos) => {
    if ('EMBGASTOCRITERIO_ID' in campos) {
        try {
            var busqueda = await azureSqlClient({ CGC: "COORDINACION_GASTOS_CRITERIO" })
                .where("CGC.EMBGASTOCRITERIO_ID", `${campos.EMBGASTOCRITERIO_ID}`)
                .first();

            if (busqueda) {
                let eliminar = await azureSqlClient("COORDINACION_GASTOS_CRITERIO")
                    .where('EMBGASTOCRITERIO_ID', `${campos.EMBGASTOCRITERIO_ID}`)
                    .del()
                    .then(async result => {
                        console.log(result);
                        return { success: true, cod_mensaje: 1051, mensaje: 'coordinacion_gastos_criterio eliminado correctamente' };
                    }).catch((e) => {
                        console_log(e.toString());
                        return { success: false, cod_mensaje: 1052, error: e.toString() };
                    });

                return eliminar;
            } else {
                return { success: false, cod_mensaje: 1054, mensaje: 'coordinacion_gastos_criterio no fue localizado' };
            }

        } catch (error) {
            return { success: false, cod_mensaje: 1052, error: error.toString() };
        }
    } else {
        return { success: false, cod_mensaje: 1053, mensaje: 'Debe de enviar el parametro' };
    }
};


