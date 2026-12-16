
module.exports.get_tipo_cambio = async (campos) => {
    
    const estructuraConsulta =azureSqlClient({TP:"TIPO_CAMBIO"})
                            .leftJoin({ M: "MONEDA" }, function () {
                                this.on( 'M.MONEDA_ID', '=', 'TP.TIPOCAMBIO_MONORI');
                            })
                            .leftJoin({ MM: "MONEDA" }, function () {
                                this.on( 'MM.MONEDA_ID', '=', 'TP.TIPOCAMBIO_MONDES');
                            });    

    if(('cod_pais_origen' in campos)){
        estructuraConsulta.where('TP.TIPOCAMBIO_MONORI',`${campos.cod_pais_origen}`);
    }
    if(('cod_pais_destino' in campos)){
        estructuraConsulta.where('TP.TIPOCAMBIO_MONDES',`${campos.cod_pais_destino}`);
    }
    console.log(('historico' in campos) && campos.historico)
    if(!(('historico' in campos) && campos.historico)){
        console.log("no historico")
        //recuperar fecha de hoy
        const fecha_hoy = await cropa_fecha_actual();
        estructuraConsulta.where('TP.TIPOCAMBIO_FECHA',fecha_hoy);
    }
    
    const consulta = await estructuraConsulta.select(
        "TP.TIPOCAMBIO_ID AS COD_TIP_CAMBIO",
        "TP.TIPOCAMBIO_MONORI AS COD_MONEDA_ORIGEN",
        "M.MONEDA_DESCRIPCION AS NOM_MONEDA_ORIGEN",
        "TP.TIPOCAMBIO_MONDES AS COD_MONEDA_DESTINO",
        "MM.MONEDA_DESCRIPCION AS NOM_MONEDA_DESTINO",
        "TP.TIPOCAMBIO_VALOR AS VALOR_TIPOCAMBIO",
        "TP.TIPOCAMBIO_FECHA AS FECHA_TIPOCAMBIO");
    
    return consulta;   
}