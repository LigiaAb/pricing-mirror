// Usuarios para Tarifas y Cotizaciones (nombre del ultimo usuario, solicitante/autorizador
// de spot y filtro por usuario). listausuario trae la columna USUARIO_JSON de cada usuario
// (~1 MB para ~200 usuarios); aqui solo van codigo, correo y estado (~15 KB).
module.exports.lista_usuario_nombre_tarifa = async () => {
    return azureSqlClient({ U: "USUARIO" })
        .select(
            "U.USUARIO_ID AS COD_USUARIO",
            "U.USUARIO_CORREO AS USUARIO",
            "U.ESTADO_ID AS COD_ESTADO",
        )
        .orderBy("U.USUARIO_CORREO");
};
