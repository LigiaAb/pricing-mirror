const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatos_configuracion_actividad = async (campos) => {
    const estructuraConsulta =  azureSqlClient({CONF:"CONFIGURACION_ACTIVIDAD"})
                                .leftJoin({ TA: "TIPO" }, function () {
                                    this.on( 'TA.TIPO_ID', '=', 'CONF.TIPO_ACTIVIDAD_ID');
                                })
                                .leftJoin({ TR: "TIPO" }, function () {
                                    this.on( 'TR.TIPO_ID', '=', 'CONF.TIPO_RESULTADO_ID');
                                })
                                .leftJoin({ ES: "ESTADO" }, function () {
                                    this.on( 'ES.ESTADO_ID', '=', 'CONF.ESTADO_ID');
                                })
                                .leftJoin({ EM: "EMPRESA" }, function () {
                                    this.on( 'EM.EMPRESA_ID', '=', 'CONF.EMPRESA_ID');
                                })
                                .leftJoin({ CC: "CENTRO_COSTO" }, function () {
                                    this.on( 'CC.CENCOS_ID', '=', 'CONF.CENCOS_ID');
                                });

    if('cod_configuracion_actividad' in campos){
        estructuraConsulta.where('CONF.CONFIGURACION_ACTIVIDAD_ID',`${campos.cod_configuracion_actividad}`)
    }

    if('cod_tipo_actividad' in campos){
        estructuraConsulta.where('CONF.TIPO_ACTIVIDAD_ID',`${campos.cod_tipo}`)
    }

    if('cod_cc' in campos){
        estructuraConsulta.where('CONF.CENCOS_ID',`${campos.cod_cc}`)
    }

    if('cod_estado' in campos){
        estructuraConsulta.where('CONF.ESTADO_ID',`${campos.cod_estado}`)
    }
    
    const data = await estructuraConsulta.select(
        "CONF.CONFIGURACION_ACTIVIDAD_ID AS COD_CONFIGURACION_ACTIVIDAD", 
        "CONF.EMPRESA_ID AS COD_EMP", 
        "CONF.CENCOS_ID AS COD_CC", 

        "CONF.TIPO_ACTIVIDAD_ID AS COD_TIPO_ACTIVIDAD", 
        "TA.TIPO_DESCRIPCION AS NOM_TIPO_ACTIVIDAD",

        "CONF.TIPO_RESULTADO_ID AS COD_TIPO_RESULTADO", 
        "TR.TIPO_DESCRIPCION AS NOM_TIPO_RESULTADO",

        "CONF.CONFIGURACION_ACTIVIDAD_DIASCREACION AS DIAS_CREACION", 
        "CONF.CONFIGURACION_ACTIVIDAD_DIASCIERRE AS DIAS_CIERRE", 
        "CONF.CONFIGURACION_FECHA AS FECHA_CREACION", 
        
        "CONF.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "CONF.SOLO_RESULTADO",
        "CONF.REQUIERE_CLIENTE",
        "CONF.ABREVIATURA",
        "CONF.ICONO",
        "CONF.COLOR"
    );
    return data;
}

module.exports.insertar_configuracion_actividad = async (campos) => {
    if(
        ('cod_tipo_actividad' in campos) && ('cod_cc' in campos) && ('cod_emp' in campos) && ('dias_creacion' in campos)
        && ('dias_cierre' in campos) && ('cod_tipo_resultado' in campos) && ('abreviatura' in campos)
    ){
        
        await azureSqlClient("CONFIGURACION_ACTIVIDAD")
            .where('EMPRESA_ID',`${campos.cod_emp}`)
            .where('CENCOS_ID',`${campos.cod_cc}`)
            .where('TIPO_ACTIVIDAD_ID',`${campos.cod_tipo_actividad}`)
            .update({"ESTADO_ID": 2})

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'CONFIGURACION_ACTIVIDAD'});
        if(idnuevo>0){
            try {

                let resinsert = await azureSqlClient("CONFIGURACION_ACTIVIDAD")
                .insert({
                    CONFIGURACION_ACTIVIDAD_ID              : idnuevo, 
                    EMPRESA_ID                              : campos.cod_emp, 
                    CENCOS_ID                               : campos.cod_cc, 
                    TIPO_ACTIVIDAD_ID                       : campos.cod_tipo_actividad, 
                    CONFIGURACION_ACTIVIDAD_DIASCREACION    : campos.dias_creacion, 
                    CONFIGURACION_ACTIVIDAD_DIASCIERRE      : campos.dias_cierre, 
                    CONFIGURACION_FECHA                     : await cropa_fecha_actual(),
                    ESTADO_ID                               : 1,
                    TIPO_RESULTADO_ID                       : campos.cod_tipo_resultado,
                    SOLO_RESULTADO                          : campos.solo_resultado || false,
                    REQUIERE_CLIENTE                        : campos.requiere_cliente || true,
                    ABREVIATURA                             : campos.abreviatura,
                    ICONO                                   : campos.icono,
                    COLOR                                   : campos.color,

                }).then(async () => {   
                    console.log('Nueva configuracion para actividad creada ID:' , idnuevo);
                    return {'success' : true,
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Nueva configuracion para actividad creada ID' ,
                            'configuracion_id' : idnuevo.toString()};
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                });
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
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizar_configuracion_actividad = async (campos) => {
    if (
        ('cod_configuracion_actividad' in campos) && ('cod_tipo_actividad' in campos) && ('cod_cc' in campos) && ('cod_emp' in campos) && ('dias_creacion' in campos)
        && ('dias_cierre' in campos) && ("cod_estado" in campos) && ('cod_tipo_resultado' in campos)
    ){
        var getimp = await azureSqlClient({C:"CONFIGURACION_ACTIVIDAD"})
                    .where("C.CONFIGURACION_ACTIVIDAD_ID", `${campos.cod_configuracion_actividad}`)
                    .first();
        if(getimp){
            try {

                await azureSqlClient("CONFIGURACION_ACTIVIDAD")
                        .where('EMPRESA_ID',`${campos.cod_emp}`)
                        .where('CENCOS_ID',`${campos.cod_cc}`)
                        .where('TIPO_ACTIVIDAD_ID',`${campos.cod_tipo_actividad}`)
                        .update({"ESTADO_ID": 2})


                let dataActualiza = await azureSqlClient("CONFIGURACION_ACTIVIDAD")
                .where('CONFIGURACION_ACTIVIDAD_ID', `${campos.cod_configuracion_actividad}`)
                .update({
                    EMPRESA_ID                              : campos.cod_emp, 
                    CENCOS_ID                               : campos.cod_cc, 
                    TIPO_ACTIVIDAD_ID                       : campos.cod_tipo_actividad, 
                    CONFIGURACION_ACTIVIDAD_DIASCREACION    : campos.dias_creacion, 
                    CONFIGURACION_ACTIVIDAD_DIASCIERRE      : campos.dias_cierre, 
                    ESTADO_ID                               : campos.cod_estado,
                    TIPO_RESULTADO_ID                       : campos.cod_tipo_resultado,
                    SOLO_RESULTADO                          : campos.solo_resultado || false,
                    REQUIERE_CLIENTE                        : campos.requiere_cliente || true,
                    ABREVIATURA                             : campos.abreviatura,
                    ICONO                                   : campos.icono,
                    COLOR                                   : campos.color,
                }).then(() => {
                    console.log('Configuracion actualizada', campos.cod_configuracion_actividad);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Configuracion actualizada correctamente',
                        'configuracion_id' : campos.cod_configuracion_actividad};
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
            return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'Configuracion no localizada'};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}