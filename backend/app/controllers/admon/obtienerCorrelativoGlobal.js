
module.exports.recuperaAcualizaCorrelativoTabla = async (campos) => {
    try {
        const fila_correlativo = azureSqlClient('CORRELATIVO')

        if('cod_cc' in campos){
            fila_correlativo.where("CENCOS_ID", campos.cod_cc);
        }
        
        if('cod_empresa' in campos){
            fila_correlativo.where("EMPRESA_ID", campos.cod_empresa);
        }

        const [row] = await fila_correlativo
            .where('CORRELATIVO_TABLA', campos.tabla.trim())
            .where('CORRELATIVO_CODIGO', campos.tabla.trim())
            .where('ESTADO_ID', 1)
            .returning('*')
            .increment('CORRELATIVO_ACTUAL', 1)
            .update({CORRELATIVO_FECHA   : await cropa_fecha_hora_actual()});            
        return row.CORRELATIVO_ACTUAL;
    } catch (error) {
        console.error('Error al obtener y actualizar el correlativo:', error);
        return 0;
    }
}

module.exports.recuperaAcualizaCorrelativoTabla_trx = async (campos, trx) => {
    try {
        const fila_correlativo = trx('CORRELATIVO')

        if('cod_cc' in campos){
            fila_correlativo.where("CENCOS_ID", campos.cod_cc);
        }
        
        if('cod_empresa' in campos){
            fila_correlativo.where("EMPRESA_ID", campos.cod_empresa);
        }

        const [row] = await fila_correlativo
            .where('CORRELATIVO_TABLA', campos.tabla.trim())
            .where('CORRELATIVO_CODIGO', campos.codigo.trim())
            .where('ESTADO_ID', 1)
            .returning('*')
            .increment('CORRELATIVO_ACTUAL', 1)
            .update({CORRELATIVO_FECHA   : await cropa_fecha_hora_actual()});            
        return  row != undefined ? {"correlativo_actual" : row.CORRELATIVO_ACTUAL , "serie" : row.CORRELATIVO_SERIE} : undefined;
    } catch (error) {
        console.error('Error al obtener y actualizar el correlativo:', error);
        return 0;
    }
}

module.exports.recuperaAcualizaCorrelativoTablaColas = async (campos) => {
    try {
        const [row] = await azureSqlColas('CORRELATIVO')
            .where('CORRELATIVO_TABLA', campos.tabla.trim())
            .where('CORRELATIVO_CODIGO', campos.tabla.trim())
            .where('ESTADO_ID', 1)
            .returning('*')
            .increment('CORRELATIVO_ACTUAL', 1)
            .update({CORRELATIVO_FECHA   : await cropa_fecha_hora_actual()});            
        return row.CORRELATIVO_ACTUAL;
    } catch (error) {
        console.error('Error al obtener y actualizar el correlativo:', error);
        return 0;
    }
}

module.exports.recuperaAcualizaCorrelativoEntidades = async (campos) => {
    try {
        const [row] = await azureSqlClient('CORRELATIVO')
            .where('CORRELATIVO_TABLA', campos.tabla)            
            .where("CORRELATIVO_CODIGO", campos.correlativo_codigo)
            .where("TIPO_ID", campos.tipo_id)
            .where('ESTADO_ID', 1)
            .returning('*')
            .increment('CORRELATIVO_ACTUAL', 1)
            .update({CORRELATIVO_FECHA   : await cropa_fecha_hora_actual()});
        return  row != undefined ? {"correlativo_actual" : row.CORRELATIVO_ACTUAL , "serie" : row.CORRELATIVO_SERIE} : undefined;
    } catch (error) {
        console.error('Error al obtener y actualizar el correlativo:', error);
        return 0;
    }
}

module.exports.recuperarCorrelativoClientesOracle = async(campos) => {
    const correlativo = oracleClient({C: 'CROPA.CLIENTE'})
    .whereRaw("C.CLI_CODIGO NOT LIKE 'T%'")
    .andWhereRaw("C.CLI_CODIGO NOT LIKE 'S%'")
    .andWhereRaw("C.CLI_CODIGO NOT LIKE 'H%'")
    .orderByRaw('TO_NUMBER(C.CLI_CODIGO) DESC')
    .select(
        'C.CLI_CODIGO',
    ).first()
    
    return correlativo 
}

module.exports.recuperarCorrlativoCTRLINV_TGU = async(campos) => {
    const correlativo = oracleClientCTRLINV_TGU({C: "CTRLINV.CLIENTES"})
    .whereNot('C.CLICOD', 9999)
    .orderByRaw('C.CLICOD DESC')
    .select(
        'C.CLICOD',
    ).first()
    
    return correlativo 
}

module.exports.recuperarCorrlativoCTRLINV_SAP = async(campos) => {
    const correlativo = oracleClientCTRLINV_SAP({C: "CTRLINV.CLIENTES"})
    .whereNot('C.CLICOD', 9999)
    .orderByRaw('C.CLICOD DESC')
    .select(
        'C.CLICOD',
    ).first()
    
    return correlativo 
}

module.exports.recuperarCorrlativoCTRLINV_GT = async(campos) => {
    const correlativo = oracleClientCTRLINV_GT({C: "CTRLINV.CLIENTES"})
    .whereNot('C.CLICOD', 9999)
    .orderByRaw('C.CLICOD DESC')
    .select(
        'C.CLICOD',
    ).first()
    
    return correlativo 
}


module.exports.recuperaAcualizaCorrelativoDocumento = async (campos, trx) => {
    if(!(('cod_cc' in campos) && ('cod_empresa' in campos) && ('cod_tipo' in campos))){
        console.error('Error al obtener y actualizar el correlativo: Faltan campos.');
        return null;
    }

    try {
        // usa transaccion si se envia por parametros, la transaccion es opcional
        const fila_correlativo = (trx || azureSqlClient)('CORRELATIVO')

        if('correlativo_codigo' in campos){
            fila_correlativo.where("CORRELATIVO_CODIGO", campos.correlativo_codigo);
        }

        const [row] = await fila_correlativo
            .where('CORRELATIVO_TABLA', "DOCUMENTO_ENCABEZADO")            
            .where("TIPO_ID", campos.cod_tipo)
            .where("EMPRESA_ID", campos.cod_empresa)
            .where("CENCOS_ID", campos.cod_cc)
            .where('ESTADO_ID', 1)
            .returning('*')
            .increment('CORRELATIVO_ACTUAL', 1)
            .update({CORRELATIVO_FECHA   : await cropa_fecha_hora_actual()});
        return  row != undefined ? {"correlativo_actual" : row.CORRELATIVO_ACTUAL , "serie" : row.CORRELATIVO_SERIE, "codigo" : row.CORRELATIVO_CODIGO} : undefined;

    } catch (error) {
        console.error('Error al obtener y actualizar el correlativo:', error);
        return null;
    }
}

module.exports.recuperaActualizaCorrelativoSeguros = async (campos) => {
    if(!(('cod_cc' in campos) && ('cod_empresa' in campos) && ('cod_tipo' in campos))){
        console.error('Error al obtener y actualizar el correlativo: Faltan campos.');
        return null;
    }

    try {
        const fila_correlativo = azureSqlClient('CORRELATIVO')

        if('correlativo_codigo' in campos){
            fila_correlativo.where("CORRELATIVO_CODIGO", campos.correlativo_codigo);
        }

        const [row] = await fila_correlativo
            .where('CORRELATIVO_TABLA', "SEGUROS")            
            .where("TIPO_ID", campos.cod_tipo)
            .where("EMPRESA_ID", campos.cod_empresa)
            .where("CENCOS_ID", campos.cod_cc)
            .where('ESTADO_ID', 1)
            .returning('*')
            .increment('CORRELATIVO_ACTUAL', 1)
            .update({CORRELATIVO_FECHA   : await cropa_fecha_hora_actual()});
        return  row != undefined ? {"correlativo_actual" : row.CORRELATIVO_ACTUAL , "serie" : row.CORRELATIVO_SERIE, "codigo" : row.CORRELATIVO_CODIGO} : undefined;

    } catch (error) {
        console.error('Error al obtener y actualizar el correlativo:', error);
        return null;
    }
}