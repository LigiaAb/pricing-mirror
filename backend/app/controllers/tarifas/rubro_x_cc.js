/*
 * Relación rubro ↔ centro de costo (tabla RUBRO_X_CC).
 * Un rubro SIN filas en RUBRO_X_CC aplica a todos los centros de costo;
 * si tiene filas, solo aplica a la empresa/centro de costo de esas filas.
 * Tarifas usa esta lista para filtrar el select de rubros y la mantiene desde
 * el diálogo "Rubros por CC" (insertar / eliminar; no hay actualizar).
 */
const { insertar_tarifa_bitacora } = require("./tarifa_bitacora")

module.exports.getlista_rubros_x_cc = async (campos = {}) => {
    const estructuraConsulta = azureSqlClient({ R: "RUBRO_X_CC" })
    if (('cod_rubro_x_cc' in campos)) {
        estructuraConsulta.where('R.RUBROCC_ID', `${campos.cod_rubro_x_cc}`)
    }
    if (('cod_rubro' in campos)) {
        estructuraConsulta.where('R.RUBRO_ID', `${campos.cod_rubro}`)
    }
    if (('cod_empresa' in campos)) {
        estructuraConsulta.where('R.EMPRESA_ID', `${campos.cod_empresa}`)
    }
    if (('cod_cc' in campos)) {
        estructuraConsulta.where('R.CENCOS_ID', `${campos.cod_cc}`)
    }

    const data = await estructuraConsulta
        .whereNotNull('R.RUBRO_ID')
        .select(
            'R.RUBROCC_ID AS COD_RUBRO_X_CC',
            'R.RUBRO_ID AS COD_RUBRO',
            'R.EMPRESA_ID AS COD_EMPRESA',
            'R.CENCOS_ID AS COD_CC',
            'R.FECHA_REGISTRO',
        )
    return data;
}

module.exports.insertar_rubro_x_cc = async (campos = {}) => {
    if (!(('cod_rubro' in campos) && ('cod_empresa' in campos) && ('cod_cc' in campos))) {
        return { 'success': false, "cod_mensaje": 1043, 'mensaje': 'faltan parametros requeridos, verifique' };
    }

    try {
        const existe = await azureSqlClient({ R: "RUBRO_X_CC" })
            .where('R.RUBRO_ID', `${campos.cod_rubro}`)
            .where('R.EMPRESA_ID', `${campos.cod_empresa}`)
            .where('R.CENCOS_ID', `${campos.cod_cc}`)
            .first()

        if (existe) {
            return { 'success': false, "cod_mensaje": 1043, 'mensaje': 'El rubro ya está relacionado con ese centro de costo' };
        }

        await azureSqlClient("RUBRO_X_CC").insert({
            RUBRO_ID: campos.cod_rubro,
            EMPRESA_ID: campos.cod_empresa,
            CENCOS_ID: campos.cod_cc,
            FECHA_REGISTRO: await cropa_fecha_hora_actual(),
        })

        insertar_tarifa_bitacora({
            rubro_id: campos.cod_rubro,
            usuario_id: global.usuario?.USUARIO_ID || "ERP",
            estado_id: 1,
            accion: 'C',
            data: campos,
            tabla: "RUBRO_X_CC"
        })

        return { 'success': true, "cod_mensaje": 1041, 'mensaje': 'Rubro relacionado con el centro de costo' };
    } catch (error) {
        return { 'success': false, "cod_mensaje": 1042, 'error': error.toString() };
    }
}

module.exports.eliminar_rubro_x_cc = async (campos = {}) => {
    if (!('cod_rubro_x_cc' in campos)) {
        return { 'success': false, "cod_mensaje": 1043, 'mensaje': 'faltan parametros requeridos, verifique' };
    }

    try {
        const registro = await azureSqlClient({ R: "RUBRO_X_CC" })
            .where('R.RUBROCC_ID', `${campos.cod_rubro_x_cc}`)
            .first()

        if (!registro) {
            return { 'success': false, "cod_mensaje": 1054, 'mensaje': 'La relación rubro - centro de costo no fue localizada' };
        }

        await azureSqlClient("RUBRO_X_CC")
            .where('RUBROCC_ID', `${campos.cod_rubro_x_cc}`)
            .del()

        insertar_tarifa_bitacora({
            rubro_id: registro.RUBRO_ID,
            usuario_id: global.usuario?.USUARIO_ID || "ERP",
            estado_id: 4,
            accion: 'D',
            data: registro,
            tabla: "RUBRO_X_CC"
        })

        return { 'success': true, "cod_mensaje": 1051, 'mensaje': 'Eliminado correctamente' };
    } catch (error) {
        return { 'success': false, "cod_mensaje": 1052, 'error': error.toString() };
    }
}
