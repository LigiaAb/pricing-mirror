const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatoscentrocosto = async (campos) => {    
    const estructuraConsulta = azureSqlClient({CC:"CENTRO_COSTO"})
    .leftJoin({ EP: "EMPRESA" }, function () {
        this.on( 'EP.EMPRESA_ID', '=', 'CC.EMPRESA_ID');
    });
    if(('cod_empresa' in campos)){              
        estructuraConsulta.where('CC.EMPRESA_ID',`${campos.cod_empresa}`);                    
    }
    if(('cod_cc' in campos)){        
        estructuraConsulta.where('CC.CENCOS_ID',`${campos.cod_cc}`);
    }
    if(('cod_cropa' in campos)){        
        estructuraConsulta.where('CC.CENCOS_CODCROPA',`${campos.cod_cropa}`);
    }
    if(('cod_principal' in campos)){        
        estructuraConsulta.where('CC.CENCOS_PRINCIPAL', campos.cod_principal);
    }
    const consulta = await estructuraConsulta.select(
        "CC.CENCOS_ID AS COD_CC",
        "CC.EMPRESA_ID AS COD_EMPRESA_CC",
        "CC.CENCOD_NOMBRE AS NOMBRE_CC",
        "EP.EMPRESA_NOMBRE AS NOMBRE_EMP",
        "CENCOS_CODCROPA AS COD_CROPA"
    );
    
    return consulta;   
}

module.exports.insertcentrocosto = async (campos) => {
    if(('nombre_cc' in campos) && ('cod_empresa' in campos)){ 
        let busqueda = await azureSqlClient("CENTRO_COSTO")
                        .where("EMPRESA_ID", campos.cod_empresa) 
                        .where("CENCOD_NOMBRE", campos.nombre_cc.trim()) 
                        .first();
        if(!busqueda){
            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'CENTRO_COSTO'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("CENTRO_COSTO")
                    .insert({
                        CENCOS_ID               : idnuevo,
                        EMPRESA_ID              : campos.cod_empresa,
                        CENCOD_NOMBRE           : campos.nombre_cc.trim(),
                        CENCOS_CODCROPA         : campos.cod_cropa
                    }).then(async () => {
                        console.log('Nuevo centro de costo creado; cod_cc:' , idnuevo);
                        return {'success' : true,
                                "cod_mensaje" : 1041,
                                'mensaje' : 'Centro de costo creado correctamente' ,
                                'cod_cc' : idnuevo.toString()};
                    }).catch((e) => {
                        console_log(e);                    
                        return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                    }
                    );
        
                    return resinsert;
                            
                } catch (error) {
                    return {'success' : false,
                        'mensaje' : error};
                }
            }else{
                return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla'};
            }
        }else{
            return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'Ya existee un centro de costo con esos datos enviados'};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

async function empresaOriginalCentroCosto(campos, campoEmpresa) {
    if (campos[campoEmpresa] != null && campos[campoEmpresa] !== '') return campos[campoEmpresa];
    const registros = await azureSqlClient('CENTRO_COSTO').where('CENCOS_ID', campos.cod_cc).select('EMPRESA_ID');
    return registros.length === 1 ? registros[0].EMPRESA_ID : null;
}

module.exports.actualizacentrocosto = async (campos) => {
    if(('cod_cc' in campos) && ('nombre_cc' in campos) && ('cod_empresa' in campos)){
            //Actualizar registro de nueva empresa
            try {
                const empresaOriginal = await empresaOriginalCentroCosto(campos, 'cod_empresa_original');
                if (empresaOriginal == null) return { success: false, cod_mensaje: 1033, mensaje: 'No se pudo identificar el centro de costo; indique la empresa original' };
                let dataActualiza = await azureSqlClient("CENTRO_COSTO")
                .where('CENCOS_ID', `${campos.cod_cc}`)
                .where('EMPRESA_ID', empresaOriginal)
                .update({
                    EMPRESA_ID              : campos.cod_empresa,
                    CENCOD_NOMBRE           : campos.nombre_cc.trim(),
                    CENCOS_CODCROPA         : campos.cod_cropa
                }).then((cantidad) => {
                    if (!cantidad) return { success: false, cod_mensaje: 1033, mensaje: 'Centro de costo no fue localizado' };
                    console.log('centro costo actualizado', campos.nombre_emp);
                    return {'success' : true, "cod_mensaje" : 1031,'mensaje' : 'Centro Costo actualizado correctamente' ,'cod_cc' : campos.cod_cc};
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
                }
                );
                return dataActualiza;
            } catch (error) {
                return error;
            }
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.eliminarcentrocosto = async (campos) => {
    if(('cod_cc' in campos)){
            const empresaOriginal = await empresaOriginalCentroCosto(campos, 'cod_empresa');
            if (empresaOriginal == null) return { success: false, cod_mensaje: 1053, mensaje: 'No se pudo identificar el centro de costo; indique la empresa' };
            var get_cc = await azureSqlClient({CC:"CENTRO_COSTO"})
                    .where("CC.CENCOS_ID", `${campos.cod_cc}`)
                    .where("CC.EMPRESA_ID", empresaOriginal)
                    .first();

            if(get_cc){
                var det_cc = await azureSqlClient('CENTRO_COSTO')
                .where('CENCOS_ID', `${campos.cod_cc}`)                
                .where('EMPRESA_ID', empresaOriginal)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true, "cod_mensaje" : 1051,'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e);                    
                    return {"success" : false, "cod_mensaje" : 1052,"error" : e.toString()};
                }
                );

                return det_cc;
            }else{
                return {'success': false,"cod_mensaje" : 1054, 'mensaje' : 'Centro de costo no fue localizado'};
            }    
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}
