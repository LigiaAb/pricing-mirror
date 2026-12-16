const { consultaTipoEntidad } = require("./servicios_tipo");

module.exports.pruebas_entidad = async (campos) => {
    //Recupera la informo de la clasificacion
    const consultaEntidad =  await consultaTipoEntidad({"cod_tipo" : 3});        
    // Actualiza tipo entidad
    const resultado_entidad = await azureSqlClient("ENTIDAD")
    .where("ENTIDAD_ID", campos.entidad_id)                        
    .update({
        TIPO_ID : consultaEntidad.TIPO_ID,
        ENTIDAD_CLASIFICACION : consultaEntidad.TIPO_DESCRIPCION
    })
    .then(async (respuesta) => {
        console.log('Nueva Coordinacion ID:' , respuesta);
        return {'success' : true,
                "cod_mensaje" : 1041,
                'mensaje' : 'entidad actualizada correctamente' ,
                'res' : respuesta};
    }).catch((e) => {
        console_log(e.toString());
        return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
    });

    return resultado_entidad;
}