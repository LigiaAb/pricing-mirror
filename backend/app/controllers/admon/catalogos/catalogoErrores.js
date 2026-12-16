module.exports.getcatalogoerrores = async (campos) => {    
    const $getlistadet = await azureSqlClient({TC:"CATALOGO_ERRORES_APIS"})                  
                    .leftJoin({ TE: "TIPOS_ERRORES_APIS" }, function () {
                        this.on( 'TE.ID_TIPO_ERROR', '=', 'TC.ID_TIPO_ERROR');
                    })                        
                    .select("TC.ID_ERROR AS CORRE_COD_ERROR",
                        "TC.CODIGO_ERROR AS COD_ERROR",
                        "TC.DESCRIPCION_ERROR AS DESC_ERROR", "TE.ID_TIPO_ERROR AS COD_TIP_ERROR",
                        "TE.DESCRIPCION_TIPO_ERROR AS DESC_TIP_ERROR",
                    "TC.FECHA_REGISTRO AS FECHA_REG");
    return $getlistadet;
}