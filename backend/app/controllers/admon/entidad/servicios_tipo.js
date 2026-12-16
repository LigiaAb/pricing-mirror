module.exports.consultaTipoEntidad = async (campos) => {
    try {
        const consultaEntidad =  azureSqlClient({E:"TIPO"})
        if('tipo_descripcion' in campos){
            consultaEntidad.where("E.TIPO_DESCRIPCION", campos.tipo_descripcion)
        }
        if('cod_tipo' in campos){
            consultaEntidad.where("E.TIPO_ID", campos.cod_tipo)
        }
        
        const consultatipo = await consultaEntidad
                            .where("E.TIPO_TABLA",'ENTIDAD')        
                            .where("E.ESTADO_ID", 1)
                            .first();
        return consultatipo;

    } catch (error) {
        console_log("Error al recuperar Entidad", error);
        return undefined;
    }
}