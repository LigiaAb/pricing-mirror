const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal")

module.exports.getlista_banco = async (campos) => {
    const estructuraConsulta =  azureSqlClient({ B: "BANCO" })
    if(('cod_banco' in campos)){
        estructuraConsulta.where('B.BANCO_ID',`${campos.cod_banco}`)
    }
    if(('cod_pais' in campos)){
        estructuraConsulta.where('B.PAIS_ID',`${campos.cod_pais}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('B.ESTADO_ID',`${campos.cod_estado}`)
    }

    const data = await estructuraConsulta.select(
        'B.BANCO_ID AS COD_BANCO', 
        'B.BANCO_NOMBRE', 
        'B.BANCO_ABREVIATURA', 
        'B.PAIS_ID AS COD_PAIS', 
        'B.ESTADO_ID AS COD_ESTADO', 
    )
    return data;
}

module.exports.insertar_banco = async (campos) => {
    if(('banco_nombre' in campos) && ('cod_pais' in campos)){

        try {
            let resinsert = await azureSqlClient("BANCO")
            .insert({
                BANCO_NOMBRE: campos.banco_nombre, 
                BANCO_ABREVIATURA: campos.banco_abreviatura, 
                PAIS_ID: campos.cod_pais, 
                ESTADO_ID: campos.cod_estado 
            })
            .returning('BANCO_ID')
            .then(async () => {
                console.log('Nuevo banco creado ID:' , idnuevo);
                return {'success' : true,
                        "cod_mensaje" : 1041,
                        'mensaje' : 'Banco creado correctamente' ,
                        'cod_banco': key[0]['BANCO_ID'].toString() };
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
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizar_banco = async (campos) => {
    if(('cod_banco' in campos) && ('banco_nombre' in campos) && ('cod_pais' in campos) && ('cod_estado' in campos)){
        try {
            let dataActualiza = await azureSqlClient("BANCO")
            .where('BANCO_ID', `${campos.cod_banco}`)
            .update({
                BANCO_NOMBRE: campos.banco_nombre, 
                BANCO_ABREVIATURA: campos.banco_abreviatura, 
                PAIS_ID: campos.cod_pais, 
                ESTADO_ID: campos.cod_estado 
            }).then(() => {
                console.log('Banco actualizado', campos.cod_banco);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'Banco actualizado correctamente',
                    'cod_banco' : campos.cod_banco};
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
            }
            );
            return dataActualiza;
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1044,"error" : error.toString()};                
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_banco = async (campos) => {
    if(('cod_banco' in campos)){
        try {
            var getBanco = await azureSqlClient({B:"BANCO"})
                .where("B.BANCO_ID", `${campos.cod_banco}`)
                .first();
            if(getBanco){
                let eliminar = await azureSqlClient('BANCO')
                .where('BANCO_ID', `${campos.cod_banco}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                }
                );

                return eliminar;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Banco no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}