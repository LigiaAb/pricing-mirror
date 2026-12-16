
const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getlista_equipo = async (campos) => {
    const estructuraConsulta = azureSqlClient({ E: "EQUIPO" });

    if ('cod_equipo' in campos) {
        estructuraConsulta.where('E.EQUIPO_ID', `${campos.cod_equipo}`);
    }
    if ('equipo_codigo' in campos) {
        estructuraConsulta.where('E.EQUIPO_CODIGO', `${campos.equipo_codigo}`);
    }
    if ('equipo_operativo' in campos) {
        estructuraConsulta.where('E.EQUIPO_OPERATIVO', `${campos.equipo_operativo}`);
    }
    if ('equipo_teu' in campos) {
        estructuraConsulta.where('E.EQUIPO_TEU', `${campos.equipo_teu}`);
    }
    if ('cod_estado' in campos) {
        estructuraConsulta.where('E.ESTADO_ID', `${campos.cod_estado}`);
    }
    if ('cod_tipo' in campos) {
        estructuraConsulta.where('E.TIPO_ID', `${campos.cod_tipo}`);
    }

    const data = await estructuraConsulta.select(
        'E.EQUIPO_ID AS COD_EQUIPO',
        'E.EQUIPO_CODIGO AS EQUIPO_CODIGO',
        'E.EQUIPO_DESCRIPCION AS EQUIPO_DESCRIPCION',
        'E.EQUIPO_TAMANIO AS EQUIPO_TAMANIO',
        'E.EQUIPO_CAPACIDAD AS EQUIPO_CAPACIDAD',
        'E.EQUIPO_OPERATIVO AS EQUIPO_OPERATIVO',
        'E.EQUIPO_TEU AS EQUIPO_TEU',
        'E.ESTADO_ID AS COD_ESTADO',
        'E.TIPO_ID AS COD_TIPO'
    );

    return data;
};

module.exports.insertar_equipo = async (campos) => {
    if (
        ('equipo_codigo' in campos) &&
        ('equipo_descripcion' in campos)
    ) {
        let idnuevo = await recuperaAcualizaCorrelativoTabla({ tabla: "EQUIPO" });
        if (idnuevo > 0) {
            try {
                let resinsert = await azureSqlClient("EQUIPO")
                    .insert({
                        EQUIPO_ID: idnuevo,
                        EQUIPO_CODIGO: campos.equipo_codigo,
                        EQUIPO_DESCRIPCION: campos.equipo_descripcion,
                        EQUIPO_TAMANIO: campos.equipo_tamanio,
                        EQUIPO_CAPACIDAD: campos.equipo_capacidad,
                        EQUIPO_OPERATIVO: campos.equipo_operativo,
                        EQUIPO_TEU: campos.equipo_teu,
                        ESTADO_ID: campos.cod_estado || 1,
                        TIPO_ID: campos.cod_tipo
                    }).then(async () => {
                        console.log('Nuevo EQUIPO creado ID:', idnuevo);
                        return {
                            success: true,
                            cod_mensaje: 1041,
                            mensaje: 'EQUIPO creado correctamente',
                            cod_equipo: idnuevo.toString()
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
            return { success: false, cod_mensaje: 1047, mensaje: 'No existe un correlativo valido para la tabla, consulta con IT' };
        }
    } else {
        return { success: false, cod_mensaje: 1043, mensaje: 'faltan parametros requeridos, verifique' };
    }
};


module.exports.actualizar_equipo = async (campos) => {
    if (
        ('cod_equipo' in campos) &&
        ('equipo_codigo' in campos) &&
        ('equipo_descripcion' in campos)
    ) {
        try {
            let dataActualiza = await azureSqlClient("EQUIPO")
                .where('EQUIPO_ID', `${campos.cod_equipo}`)
                .update({
                    EQUIPO_CODIGO: campos.equipo_codigo,
                    EQUIPO_DESCRIPCION: campos.equipo_descripcion,
                    EQUIPO_TAMANIO: campos.equipo_tamanio,
                    EQUIPO_CAPACIDAD: campos.equipo_capacidad,
                    EQUIPO_OPERATIVO: campos.equipo_operativo,
                    EQUIPO_TEU: campos.equipo_teu,
                    ESTADO_ID: campos.cod_estado,
                    TIPO_ID: campos.cod_tipo
                }).then(() => {
                    console.log('EQUIPO actualizado', campos.cod_equipo);
                    return {
                        success: true,
                        cod_mensaje: 1031,
                        mensaje: 'EQUIPO actualizado correctamente',
                        cod_equipo: campos.cod_equipo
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


module.exports.eliminar_equipo = async (campos) => {
    if ('cod_equipo' in campos) {
        try {
            var busqueda = await azureSqlClient({ E: "EQUIPO" })
                .where("E.EQUIPO_ID", `${campos.cod_equipo}`)
                .first();

            if (busqueda) {
                let eliminar = await azureSqlClient("EQUIPO")
                    .where('EQUIPO_ID', `${campos.cod_equipo}`)
                    .del()
                    .then(async result => {
                        console.log(result);
                        return { success: true, cod_mensaje: 1051, mensaje: 'EQUIPO eliminado correctamente' };
                    }).catch((e) => {
                        console_log(e.toString());
                        return { success: false, cod_mensaje: 1052, error: e.toString() };
                    });

                return eliminar;
            } else {
                return { success: false, cod_mensaje: 1054, mensaje: 'EQUIPO no fue localizado' };
            }

        } catch (error) {
            return { success: false, cod_mensaje: 1052, error: error.toString() };
        }
    } else {
        return { success: false, cod_mensaje: 1053, mensaje: 'Debe de enviar el parametro' };
    }
};
