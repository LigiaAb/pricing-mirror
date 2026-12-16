const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal")

module.exports.getlista_punto_enlace = async (campos) => {
    const estructuraConsulta =  azureSqlClient({PE:"PUNTO_ENLACE"})
    .leftJoin({PEI:"PUNTO_ENLACE_IDENTIFICACION"}, function () {
        this.on( 'PE.PUNTOENLACE_ID', '=', 'PEI.PUNTOENLACE_ID')
        .onIn('PEI.TIPO_ID', [78, 80, 112])
    })
    .leftJoin({ TI: "TIPO" }, function () {
        this.on( 'TI.TIPO_ID', '=', 'PE.TIPO_ID');
    })
    .leftJoin({ P: "PAIS" }, function () {
        this.on( 'P.PAIS_ID', '=', 'PE.PAIS_ID');
    })
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'PE.ESTADO_ID');
    })
    .leftJoin({ C: "CONTINENTE" }, function () {
        this.on( 'P.CONTINENTE_ID', '=', 'C.CONTINENTE_ID');
    }) 
    // .whereIn('PEI.TIPO_ID', [78, 80, 112])
    
    if(('cod_puntoenlace' in campos)){
        estructuraConsulta.where('PE.PUNTOENLACE_ID',`${campos.cod_puntoenlace}`)
    } 
    if(('cod_tipo' in campos)){
        estructuraConsulta.where('PE.TIPO_ID',`${campos.cod_tipo}`)
    }
    if(('cod_pais' in campos)){
        estructuraConsulta.where('PE.PAIS_ID',`${campos.cod_pais}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('PE.ESTADO_ID',`${campos.cod_estado}`)
    }
    if(('cod_continente' in campos)){
        estructuraConsulta.where('C.CONTINENTE_ID',`${campos.cod_continente}`)
    }

    const data = await estructuraConsulta.select(
        'PE.PUNTOENLACE_ID AS COD_PUNTOENLACE', 
        'PEI.PEIDENTFICACION_CODIGO AS CODIGO',
        'PE.PUNTOENLACE_NOMBRE AS NOMBRE', 
        'PE.PAIS_ID AS COD_PAIS', 
        'P.PAIS_NOMBRE AS NOMBRE_PAIS',
        'C.CONTINENTE_ID AS COD_CONTINENTE',
        'C.CONTINENTE_NOMBRE', 
        'PE.TIPO_ID AS COD_TIPO', 
        'TI.TIPO_DESCRIPCION',
        'PE.ESTADO_ID AS COD_ESTADO', 
        'ES.ESTADO_DESCRIPCION AS ESTADO_DESC',
    )
    return data;
}

module.exports.obtenerdatos_punto_enlace = async (campos) => {

    if(('cod_puntoenlace' in campos)){

        const data =  await azureSqlClient({PE:"PUNTO_ENLACE"})
        .leftJoin({ TI: "TIPO" }, function () {
            this.on( 'TI.TIPO_ID', '=', 'PE.TIPO_ID');
        })
        .leftJoin({ P: "PAIS" }, function () {
            this.on( 'P.PAIS_ID', '=', 'PE.PAIS_ID');
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'PE.ESTADO_ID');
        })
        .leftJoin({ C: "CONTINENTE" }, function () {
            this.on( 'P.CONTINENTE_ID', '=', 'C.CONTINENTE_ID');
        }) 
        .where('PE.PUNTOENLACE_ID',`${campos.cod_puntoenlace}`)
        .select(
            'PE.PUNTOENLACE_ID AS COD_PUNTOENLACE', 
            'PE.PUNTOENLACE_NOMBRE AS NOMBRE', 
            'PE.PAIS_ID AS COD_PAIS', 
            'P.PAIS_NOMBRE AS NOMBRE_PAIS',
            'C.CONTINENTE_ID AS COD_CONTINENTE',
            'C.CONTINENTE_NOMBRE AS NOMBRE_CONTINENTE',
            'PE.TIPO_ID AS COD_TIPO', 
            'TI.TIPO_DESCRIPCION',
            'PE.ESTADO_ID AS COD_ESTADO', 
            'ES.ESTADO_DESCRIPCION AS ESTADO_DESC',
        ).first()

        const data_identificacion =  await azureSqlClient({PEI:"PUNTO_ENLACE_IDENTIFICACION"})
        .leftJoin({ TI: "TIPO" }, function () {
            this.on( 'TI.TIPO_ID', '=', 'PEI.TIPO_ID');
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'PEI.ESTADO_ID');
        })
        .where('PEI.PUNTOENLACE_ID',`${campos.cod_puntoenlace}`)
        .select(
            'PEI.PEIDENTFICACION_ID AS COD_PUNTOENLACE_IDENTIFICACION', 
            'PEI.PEIDENTFICACION_CODIGO AS CODIGO',  
            'PEI.TIPO_ID AS COD_TIPO', 
            'TI.TIPO_DESCRIPCION',
            'PEI.ESTADO_ID AS COD_ESTADO', 
            'ES.ESTADO_DESCRIPCION AS ESTADO_DESC',
        )

        const data_nombre =  await azureSqlClient({PEN:"PUNTO_ENLACE_NOMBRE"})
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'PEN.ESTADO_ID');
        })
        .where('PEN.PUNTOENLACE_ID',`${campos.cod_puntoenlace}`)
        .select(
            'PEN.PENOMBRE_ID AS COD_PUNTOENLACE_NOMBRE', 
            'PEN.PENOMBRE_NOMBRE AS NOMBRE',  
            'PEN.ESTADO_ID AS COD_ESTADO', 
            'ES.ESTADO_DESCRIPCION AS ESTADO_DESC',
        )



        return {
            ...data,
            "IDENTIFICACIONES": data_identificacion,
            "NOMBRES": data_nombre
        };
    } else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }

}

module.exports.insertar_punto_enlace = async (campos) => {
    if(('nombre' in campos) && ('cod_pais' in campos) && ('cod_tipo' in campos)){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'PUNTO_ENLACE'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("PUNTO_ENLACE")
                .insert({
                    PUNTOENLACE_ID      : idnuevo,
                    PUNTOENLACE_NOMBRE  : campos.nombre,
                    PAIS_ID             : campos.cod_pais,
                    TIPO_ID             : campos.cod_tipo,
                    ESTADO_ID           : campos.cod_estado || 1,
                }).then(async () => {
                    console.log('Nuevo punto de enlace creado ID:' , idnuevo);
                    return {'success' : true,
                            "cod_mensaje" : 1041,
                            'mensaje' : 'Punto de enlace correctamente' ,
                            'cod_puntoenlace' : idnuevo.toString()};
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

module.exports.actualizar_punto_enlace = async (campos) => {
    if(('cod_puntoenlace' in campos) && ('nombre' in campos) && ('cod_pais' in campos) && ('cod_tipo' in campos)){
        try {
            let dataActualiza = await azureSqlClient("PUNTO_ENLACE")
            .where('PUNTOENLACE_ID', `${campos.cod_puntoenlace}`)
            .update({
                PUNTOENLACE_ID      : campos.cod_puntoenlace,
                PUNTOENLACE_NOMBRE  : campos.nombre,
                PAIS_ID             : campos.cod_pais,
                TIPO_ID             : campos.cod_tipo,
                ESTADO_ID           : campos.cod_estado || 1,
            }).then(() => {
                console.log('Punto de enlace actualizado', campos.cod_puntoenlace);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'Punto de enlace actualizado correctamente',
                    'cod_puntoenlace' : campos.cod_puntoenlace};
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

module.exports.eliminar_punto_enlace = async (campos) => {
    if(('cod_puntoenlace' in campos)){
        try {
            var getPuntoEnlace = await azureSqlClient({P:"PUNTO_ENLACE"})
                .where("P.PUNTOENLACE_ID", `${campos.cod_puntoenlace}`)
                .first();
            if(getPuntoEnlace){
                let eliminar = await azureSqlClient('PUNTO_ENLACE')
                .where('PUNTOENLACE_ID', `${campos.cod_puntoenlace}`)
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
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Punto de enlace no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}