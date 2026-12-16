const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const moment = require("moment");

module.exports.getdatos_correlativo = async (campos) => {
    const estructuraConsulta =  azureSqlClient({C:"CORRELATIVO"})
                                .leftJoin({ CC: "CENTRO_COSTO" }, function () {
                                    this.on( 'CC.CENCOS_ID', '=', 'C.CENCOS_ID');
                                })
                                .leftJoin({ E: "EMPRESA" }, function () {
                                    this.on( 'E.EMPRESA_ID', '=', 'C.EMPRESA_ID');
                                })
                                .leftJoin({ TI: "TIPO" }, function () {
                                    this.on( 'TI.TIPO_ID', '=', 'C.TIPO_ID');
                                })
                                .leftJoin({ ES: "ESTADO" }, function () {
                                    this.on( 'ES.ESTADO_ID', '=', 'C.ESTADO_ID');
                                });

    if(('correlativo_id' in campos)){
        estructuraConsulta.where('C.CORRELATIVO_ID',`${campos.correlativo_id}`)
    }

    if(('cod_tipo' in campos) && campos.cod_tipo !=''){
        estructuraConsulta.where('C.TIPO_ID',`${campos.cod_tipo}`)
    }
    
    const data = await estructuraConsulta.select(
        "C.CORRELATIVO_ID",
        "C.CORRELATIVO_TABLA AS TABLA_CORRELATIVO",
        "C.CORRELATIVO_CODIGO",
        "C.CORRELATIVO_ACTUAL",
        "C.CORRELATIVO_INICIAL",
        "C.CORRELATIVO_FINAL",
        "C.CORRELATIVO_FECHA",
        "C.CORRELATIVO_SERIE",
        "C.CENCOS_ID AS COD_CC",
        "CC.CENCOD_NOMBRE AS NOMBRE_CC",
        "C.EMPRESA_ID AS COD_EMPRESA",
        "E.EMPRESA_NOMBRE AS NOMBRE_EMP",
        "C.TIPO_ID AS COD_TIPO",
        "TI.TIPO_DESCRIPCION AS NOM_TIPO",
        "C.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "C.CORRELATIVO_FECHA_VENCIMIENTO AS CORRELATIVO_FECHA_VENCIMIENTO"
    );
    return data;
}

module.exports.inserta_correlativo = async (campos) => {
    
    if(('correlativo_tabla' in campos) && ('correlativo_codigo' in campos)
            && ('correlativo_actual' in campos) && ('correlativo_inicial' in campos)
            && ('correlativo_final' in campos) && ('correlativo_fecha_vencimiento' in campos)
            && ('correlativo_serie' in campos) && ('cod_cc' in campos)
            && ('cod_empresa' in campos) && ('cod_tipo' in campos)
            && ('cod_estado' in campos)){
        
        const corre_codigo          = ((campos.correlativo_codigo).trim()).toUpperCase();
        const corre_tabla           = ((campos.correlativo_tabla).trim()).toUpperCase();
        const correlativo_actual    = campos.correlativo_actual != '' && campos.correlativo_actual !=null ? campos.correlativo_actual : 0;
        const correlativo_inicial   = campos.correlativo_inicial != '' && campos.correlativo_inicial !=null ? campos.correlativo_inicial : 0;
        const correlativo_final     = campos.correlativo_final != '' && campos.correlativo_final !=null ? campos.correlativo_final : 0;
        const fecha_finaliza        = campos.correlativo_fecha_vencimiento != null && campos.correlativo_fecha_vencimiento !='' ? (moment(campos.correlativo_fecha_vencimiento)).format("YYYY-MM-DD") : null;        
        const corr_cod_cc           = campos.cod_cc !='' && campos.cod_cc != null ? campos.cod_cc : null;
        const corr_cod_empresa      = campos.cod_empresa !='' && campos.cod_empresa !=null ? campos.cod_empresa : null;
        const corr_serie            = campos.correlativo_serie !='' && campos.correlativo_serie !=null ? campos.correlativo_serie : null;
        
        const valida_corre_codigo= await azureSqlClient("CORRELATIVO")
                                .where("CORRELATIVO_CODIGO",corre_codigo)
                                .where("CORRELATIVO_TABLA",corre_tabla)
                                .where("CORRELATIVO_SERIE",corr_serie)
                                .where("CENCOS_ID",corr_cod_cc)                                
                                .where("EMPRESA_ID",corr_cod_empresa)
                                .first();
        if(!valida_corre_codigo){
            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'CORRELATIVO'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("CORRELATIVO")
                     .insert({
                         CORRELATIVO_ID                 : idnuevo,
                         CORRELATIVO_TABLA              : corre_tabla,
                         CORRELATIVO_CODIGO             : corre_codigo,
                         CORRELATIVO_ACTUAL             : correlativo_actual,
                         CORRELATIVO_INICIAL            : correlativo_inicial,
                         CORRELATIVO_FINAL              : correlativo_final,
                         CORRELATIVO_FECHA_VENCIMIENTO  : fecha_finaliza,
                         CORRELATIVO_SERIE              : corr_serie,
                         CENCOS_ID                      : corr_cod_cc,
                         EMPRESA_ID                     : corr_cod_empresa,
                         TIPO_ID                        : campos.cod_tipo !='' ? campos.cod_tipo : null,
                         ESTADO_ID                      : campos.cod_estado,
                         CORRELATIVO_FECHA              : await cropa_fecha_hora_actual()
                     }).then(async () => {
                         console.log('Nuevo correlativo creado ID:' , idnuevo);
                         return {'success' : true,
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'Nuevo correlativo creado correctamente' ,
                                 'correlativo_id' : idnuevo.toString()};
                     }).catch((e) => {
                         console_log(e.toString());
                         return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                     }
                     );
    
                     return resinsert;
                     
                 } catch (error) {
    
                     return {'success' : false, 
                         "cod_mensaje" : 1044,
                         'error' : error.toString()};
                 }
            }else{
                return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};
            }
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Ya existe un correlativo valido para la tabla y codigo, consulta con IT'};
        }
        
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualiza_correlativo = async (campos) => {
    if(('correlativo_id' in campos) && ('correlativo_tabla' in campos) && ('correlativo_codigo' in campos)
        && ('correlativo_actual' in campos) && ('correlativo_inicial' in campos) 
        && ('correlativo_final' in campos) && ('correlativo_fecha_vencimiento' in campos)
        && ('correlativo_serie' in campos) && ('cod_cc' in campos) 
        && ('cod_empresa' in campos) && ('cod_tipo' in campos) && ('cod_estado' in campos)){

        const corre_codigo          = ((campos.correlativo_codigo).trim()).toUpperCase();
        const corre_tabla           = ((campos.correlativo_tabla).trim()).toUpperCase();
        const correlativo_actual    = campos.correlativo_actual != '' && campos.correlativo_actual !=null ? campos.correlativo_actual : 0;
        const correlativo_inicial   = campos.correlativo_inicial != '' && campos.correlativo_inicial !=null ? campos.correlativo_inicial : 0;
        const correlativo_final     = campos.correlativo_final != '' && campos.correlativo_final !=null ? campos.correlativo_final : 0;
        const fecha_finaliza        = campos.correlativo_fecha_vencimiento != null && campos.correlativo_fecha_vencimiento !='' ? (moment(campos.correlativo_fecha_vencimiento)).format("YYYY-MM-DD") : null;        
        const corr_cod_cc           = campos.cod_cc !='' && campos.cod_cc != null ? campos.cod_cc : null;
        const corr_cod_empresa      = campos.cod_empresa !='' && campos.cod_empresa !=null ? campos.cod_empresa : null;
        const corr_serie            = campos.correlativo_serie !='' && campos.correlativo_serie !=null ? campos.correlativo_serie : null;

        var getimp = await azureSqlClient({C:"CORRELATIVO"})
                    .where("C.CORRELATIVO_ID", `${campos.correlativo_id}`)
                    .first();
            if(getimp){
                try {
                    let dataActualiza = await azureSqlClient("CORRELATIVO")
                    .where('CORRELATIVO_ID', `${campos.correlativo_id}`)
                    .update({                    
                        CORRELATIVO_TABLA              : corre_tabla,
                        CORRELATIVO_CODIGO             : corre_codigo,
                        CORRELATIVO_ACTUAL             : correlativo_actual,
                        CORRELATIVO_INICIAL            : correlativo_inicial,
                        CORRELATIVO_FINAL              : correlativo_final,
                        CORRELATIVO_FECHA_VENCIMIENTO  : fecha_finaliza,
                        CORRELATIVO_SERIE              : corr_serie,
                        CENCOS_ID                      : corr_cod_cc,
                        EMPRESA_ID                     : corr_cod_empresa,
                        TIPO_ID                        : campos.cod_tipo !='' ? campos.cod_tipo : null,
                        ESTADO_ID                      : campos.cod_estado,
                    }).then(() => {
                        console.log('Correlativo actualizado', campos.correlativo_id);
                        return {'success' : true,
                            "cod_mensaje" : 1031,
                            'mensaje' : 'correlativo actualizado correctamente',
                            'correlativo_id' : campos.correlativo_id};
                    }).catch((e) => {
                        console_log(e.toString());
                        return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                    }
                    );
                    return dataActualiza;
                } catch (error) {
                    return {"success" : false, "cod_mensaje" : 1034,"error" : error.toString()};                
                }
            }else{
                return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'Correlativo no localizado'};
            }
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_correlativo = async (campos) => {
    if(('correlativo_id' in campos) && ('correlativo_tabla' in campos) && ('correlativo_codigo' in campos)){
        try {
            const corre_codigo          = ((campos.correlativo_codigo).trim()).toUpperCase();
            const corre_tabla           = ((campos.correlativo_tabla).trim()).toUpperCase();
            var getimp = await azureSqlClient({C:"CORRELATIVO"})
                    .where({
                        CORRELATIVO_ID                 : campos.correlativo_id,
                        CORRELATIVO_TABLA              : corre_tabla,
                        CORRELATIVO_CODIGO             : corre_codigo
                    })                    
                    .first();
            if(getimp){
                let impelim = await azureSqlClient('CORRELATIVO')
                .where({
                    CORRELATIVO_ID                 : campos.correlativo_id,
                    CORRELATIVO_TABLA              : corre_tabla,
                    CORRELATIVO_CODIGO             : corre_codigo
                })
                .del()
                .then(async result => {
                    console.log("Eliminado correctamente", result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                }
                );

                return impelim;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Correlativo no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necesarios'};
        
    }
}