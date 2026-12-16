module.exports.getdatoscontinente = async (campos) => {
    
    const estructuraConsulta = azureSqlClient({ C: "CONTINENTE" });

    if(('cod_continente' in campos)){
        estructuraConsulta.where('C.CONTINENTE_ID',`${campos.cod_continente}`);
    } 
    if (('cod_estado' in campos)){
        estructuraConsulta.where('C.ESTADO_ID',`${campos.cod_estado}`);
    }

    const consulta = await estructuraConsulta.select(
        "C.CONTINENTE_ID AS COD_CONTINENTE",
        "C.CONTINENTE_NOMBRE",
        "C.ESTADO_ID AS COD_ESTADO"
    );
    
    return consulta;   
}