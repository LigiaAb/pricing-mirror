// Distritos de El Salvador (CAT-008). Catálogo fijo de Hacienda: se carga por migración.
module.exports.getdatos_distrito = async (campos) => {
    const consulta = azureSqlClient({ DI: "DISTRITO" })
        .where("DI.ESTADO_ID", 1)
        .orderBy("DI.DISTRITO_NOMBRE");

    if ("cod_depto" in campos) {
        consulta.where("DI.DEPARTAMENTO_ID", campos.cod_depto);
    }

    if ("cod_muni" in campos) {
        consulta.where("DI.MUNICIPIO_ID", campos.cod_muni);
    }

    return consulta.select(
        "DI.DISTRITO_ID AS COD_DISTRITO",
        "DI.DISTRITO_NOMBRE AS NOMBRE_DISTRITO",
        "DI.DEPARTAMENTO_ID AS COD_DEPTO",
        "DI.MUNICIPIO_ID AS COD_MUNI",
    );
};
