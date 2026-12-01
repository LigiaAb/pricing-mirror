module.exports.listar_coordinacion_alertas = async(campos) => {
    const estructuraConsulta = azureSqlClient({COALER:"COORDINACION_BITACORA_ALERTAS"})
        .leftJoin({ CO: "COORDINACION" }, function () {
                this.on( 'CO.EMBARQUE_ID', '=', 'COALER.EMBARQUE_ID');
        })
        .leftJoin({ USUA: "USUARIO" }, function () {
                this.on( 'USUA.USUARIO_ID', '=', 'COALER.USUARIO_ID');
        })
        .leftJoin({ ESAC: "ESTADO" }, function () {
                this.on( 'ESAC.ESTADO_ID', '=', 'COALER.ESTADO_ID_ACTUAL');
        })
        .leftJoin({ ESSIG: "ESTADO" }, function () {
                this.on( 'ESSIG.ESTADO_ID', '=', 'COALER.ESTADO_ID_SIGUIENTE');
        })
        .leftJoin({ ESTALERT: "ESTADO" }, function () {
                this.on( 'ESSIG.ESTADO_ID', '=', 'COALER.ESTADO_ID_ALERTA');
        })
    
    estructuraConsulta.where("COALER.ESTADO_ID_ALERTA", campos.cod_estado_alerta);

    const resultado_busqueda = await estructuraConsulta.select(
                                "COALER.ALERTA_ID",
                                "COALER.EMBARQUE_ID",
                                "COALER.FECHA_REGISTRO AS FECHA_ALERTA",
                                "COALER.USUARIO_ID",
                                "COALER.ALERTA_DESCRIPCION",
                                "COALER.ESTADO_ID_ALERTA",
                                "COALER.ALERTA_FECHA_LECTURA",
                                "ESSIG.ESTADO_DESCRIPCION AS ESTADO"
                            );

    return { success : true, data : resultado_busqueda};

}

module.exports.crear_coordinacion_alerta = async (campos) => {
    if('embarque_id' in campos && '' in campos){
        
    }else{
        return { success : false, mensaje : "Faltan parametros, verifica la documentacion" };
    }
}