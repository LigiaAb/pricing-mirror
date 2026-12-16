/*
 * Relación rubro ↔ centro de costo (tabla RUBRO_X_CC).
 * Un rubro SIN filas en RUBRO_X_CC aplica a todos los centros de costo;
 * si tiene filas, solo aplica a la empresa/centro de costo de esas filas.
 * Tarifas usa esta lista para filtrar el select de rubros.
 */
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
