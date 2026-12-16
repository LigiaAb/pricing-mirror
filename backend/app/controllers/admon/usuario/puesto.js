const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");


module.exports.getdatospuesto = async (campos) => {

    const estructuraConsulta = azureSqlClient({P:"PUESTO"})                         
    .leftJoin({ E: "EMPRESA" }, function () {
        this.on( 'E.EMPRESA_ID', '=', 'P.EMPRESA_ID');
    })
    .leftJoin({ T: "TIPO" }, function () {
        this.on( 'P.TIPO_PUESTO_ID', '=', 'T.TIPO_ID');
    })
    .leftJoin({ CC: "CENTRO_COSTO" }, function () {
        this.on( 'CC.EMPRESA_ID', '=', 'P.EMPRESA_ID')
            .andOn( 'CC.CENCOS_ID', '=', 'P.CENCOS_ID');
    })
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'P.ESTADO_ID');
    });

    if(('cod_puesto' in campos)){
        estructuraConsulta.where('P.PUESTO_ID',`${campos.cod_puesto}`);
    }
    if(('cod_cc' in campos)){        
        estructuraConsulta.where('P.CENCOS_ID',`${campos.cod_cc}`);
    }
    if(('cod_empresa' in campos)){               
        estructuraConsulta.where('P.EMPRESA_ID',`${campos.cod_empresa}`);
    }

    const consulta = await estructuraConsulta.select(
        "P.PUESTO_ID AS COD_PUESTO",
        "P.PUESTO_DESCRIPCION AS PUESTO_DESC",
        "P.EMPRESA_ID AS COD_EMP",
        "P.CENCOS_ID AS COD_CC",
        "E.EMPRESA_NOMBRE AS NOMBRE_EMP",
        "CC.CENCOD_NOMBRE AS NOMBRE_CC",
        "T.TIPO_DESCRIPCION AS TIPO_DESCRIPCION",
        "P.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "P.ASIGNACIONTIPO_ID AS COD_TIPO_ASIGNACION",
        "P.TIPO_PUESTO_ID AS TIPO_PUESTO_ID",
        "P.PUESTO_FECHA_INGRESO AS FECHA_REG","P.PUESTO_JSON AS JSON_PUESTO","P.PUESTO_FECHA_ACTUALIZA_JSON AS FECHA_ULTIMO_CAMBIO_JSON");

    return consulta;   
}

//FUNCION PARA CONSUTLAR EL TIPO DE PUESTO
module.exports.getTipoPuesto = async () => {
    const tipos_puesto = await azureSqlClient("TIPO")
        .where("TIPO_TABLA", "PUESTO")
        .orderBy("TIPO_ID", "DESC")
        .catch((e) => {
            throw e;
        });

    return tipos_puesto;
};

module.exports.insertpuesto = async (campos) => {    
    if(('puesto_desc' in campos) && campos.puesto_desc !=''  && ('cod_estado' in campos) && campos.cod_estado !=''
    && ('cod_emp' in campos) && campos.cod_emp !='' && ('cod_cc' in campos) && campos.cod_cc !=''){
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'PUESTO'});
        if(idnuevo>0){
            let resinsert = await azureSqlClient("PUESTO")
            .insert({
                        PUESTO_ID               : idnuevo,
                        PUESTO_DESCRIPCION      : campos.puesto_desc,
                        EMPRESA_ID              : campos.cod_emp,
                        CENCOS_ID               : campos.cod_cc,
                        ESTADO_ID               : campos.cod_estado,
                        ASIGNACIONTIPO_ID       : campos.cod_tipo_asignacion,
                        TIPO_PUESTO_ID          : campos.TIPO_PUESTO_ID,
                        PUESTO_FECHA_INGRESO    : await cropa_fecha_hora_actual(),
            }).then(async () => {
                        console_log('Nuevo puesto creado ID:' , idnuevo);
                        return {'success' : true, 
                                "cod_mensaje" : 1041,
                                'mensaje' : 'Puesto creado correctamente' ,
                                'cod_puesto' : idnuevo.toString()};   
            }).catch((e) => {
                console_log(e.toString());                    
                return {"success" : false, "cod_mensaje" : 1042, "error" : e.toString()};
            }
            );
            return resinsert;
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.actualizapuesto = async (campos) => {
    
    if(('puesto_desc' in campos) && campos.puesto_desc !=''  && ('cod_estado' in campos) && campos.cod_estado !=''
    && ('cod_emp' in campos) && campos.cod_emp !='' && ('cod_cc' in campos) && campos.cod_cc !='' && ('cod_puesto' in campos) && campos.cod_puesto !=''){
             try {
                let estupdate = await azureSqlClient("PUESTO")
                .where('PUESTO_ID', `${campos.cod_puesto}`)
                 .update({
                    PUESTO_DESCRIPCION      : campos.puesto_desc,
                    EMPRESA_ID              : campos.cod_emp,
                    CENCOS_ID               : campos.cod_cc,
                    ESTADO_ID               : campos.cod_estado,
                    TIPO_PUESTO_ID          : campos.TIPO_PUESTO_ID,
                    ASIGNACIONTIPO_ID       : campos.cod_tipo_asignacion,
                 }).then(async () => {
                     console_log('Puesto actualizado  ID:' , campos.cod_puesto);
                     return {'success' : true,
                            "cod_mensaje" : 1031,
                             'mensaje' : 'Puesto actualizado correctamente',
                             'cod_puesto' : campos.cod_puesto.toString()};
                 }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false,  "cod_mensaje" : 1032, "error" : e.toString()};
                }
                );

                 return estupdate;
                 
             } catch (error) {
                 return {'success' : false, 
                     'mensaje' : error.toString()};                        
             }  
    }else{
        return {'success' : false,  "cod_mensaje" : 1031,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminarpuesto = async (campos) => {
    if(('cod_puesto' in campos)){
            //recuperar estado
            var getestado = await azureSqlClient("PUESTO")
                    .where("PUESTO_ID", `${campos.cod_puesto}`)
                    .first();

            if(getestado){
                var res_elimi = await azureSqlClient('PUESTO')
                .where('PUESTO_ID', `${campos.cod_puesto}`)
                .del()
                .then(async result => {
                    console_log(result);
                    return {'success' : true, "cod_mensaje" : 1051,'mensaje' :'Puesto Eliminado correctamente'};
                });

                return res_elimi;
            }else{
                return {'success': false, "cod_mensaje" : 1052, 'mensaje' : 'Puesto no fue localizado'};
            }    
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro requerido'};
        
    }
}
