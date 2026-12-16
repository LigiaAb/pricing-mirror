const { recuperaAcualizaCorrelativoTabla, recuperaAcualizaCorrelativoEntidades } = require("../obtienerCorrelativoGlobal");
const { insertar_entidad_bitacora } = require("./entidad_bitacoras");
const { consultaTipoEntidad } = require("./servicios_tipo");

module.exports.getdatos_relacion = async (campos) => {
    const estructuraConsulta = azureSqlClient({ER:"ENTIDAD_RELACION"})
    .leftJoin({ E1: "ENTIDAD" }, function () {
        this.on( 'E1.ENTIDAD_ID', '=', 'ER.ENTIDAD_ID_1');
    })
    .leftJoin({ E2: "ENTIDAD" }, function () {
        this.on( 'E2.ENTIDAD_ID', '=', 'ER.ENTIDAD_ID_2');
    })
    .leftJoin({ T1: "TIPO" }, function () {
        this.on( 'T1.TIPO_ID', '=', 'E1.TIPO_ID');
    })
    .leftJoin({ T2: "TIPO" }, function () {
        this.on( 'T2.TIPO_ID', '=', 'E2.TIPO_ID');
    })
    .leftJoin({ T: "TIPO" }, function () {
        this.on( 'ER.TIPO_ID', '=', 'T.TIPO_ID');
    })

    if(('cod_entidadrelacion' in campos)){
        estructuraConsulta.where('ER.ENTIDADRELACION_ID',`${campos.cod_entidadrelacion}`);
    } 
    if(('entidad_id' in campos)){
        estructuraConsulta.where(function () {
            this.where('ER.ENTIDAD_ID_1',`${campos.entidad_id}`)
            .orWhere('ER.ENTIDAD_ID_2',`${campos.entidad_id}`)
        })
    } 
    if(('cod_tipo' in campos)){                
        estructuraConsulta.where('ER.TIPO_ID',`${campos.cod_tipo}`);
    }  
    if(('tipo_nombre' in campos)){                
        estructuraConsulta.where('T.TIPO_DESCRIPCION',`${campos.tipo_nombre}`);
    }  
    if(('cod_estado' in campos)){                
        estructuraConsulta.where('ER.ESTADO_ID',`${campos.cod_estado}`);
    }   

    const consulta = await estructuraConsulta.select(
        "ER.ENTIDADRELACION_ID AS COD_ENTIDADRELACION", 
        "ER.ENTIDAD_ID_1", 
        "E1.TIPO_ID AS COD_TIPO_E1",
        "T1.TIPO_DESCRIPCION AS TIPO_DESCRIPCION_E1",
        "E1.ENTIDAD_NOMBRE AS ENTIDAD_NOMBRE_1",
        "ER.ENTIDAD_ID_2", 
        "E2.ENTIDAD_NOMBRE AS ENTIDAD_NOMBRE_2",
        "E2.TIPO_ID AS COD_TIPO_E2",
        "T2.TIPO_DESCRIPCION AS TIPO_DESCRIPCION_E2",
        "ER.ENTIDADRELACION_FECHA_INICIAL AS FECHA_INICIAL", 
        "ER.TIPO_ID AS COD_TIPO",
        "ER.ESTADO_ID AS COD_ESTADO", 
    );
    return consulta;   

}

module.exports.insertar_relacion = async (campos) => {
    if('entidad_id_1' in campos && 'entidad_id_2' in campos && 'cod_estado' in campos && 'cod_tipo' in campos){

        const consulta = await azureSqlClient({ER:"ENTIDAD_RELACION"})
        .where('ER.TIPO_ID',`${campos.cod_tipo}`)
        .where('ER.ESTADO_ID', 1)
        .where(function(){
            this.where(function () {
                this.where('ER.ENTIDAD_ID_1',`${campos.entidad_id_1}`)
                .andWhere('ER.ENTIDAD_ID_2',`${campos.entidad_id_2}`)
            })
            .orWhere(function () {
                this.where('ER.ENTIDAD_ID_1',`${campos.entidad_id_2}`)
                .andWhere('ER.ENTIDAD_ID_2',`${campos.entidad_id_1}`)
            })
        })
        .first()
        
        if(!consulta){
            const  idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_RELACION'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("ENTIDAD_RELACION")
                    .insert({
                        "ENTIDADRELACION_ID"            : idnuevo,
                        "ENTIDAD_ID_1"                  : campos.entidad_id_1, 
                        "ENTIDAD_ID_2"                  : campos.entidad_id_2, 
                        "ENTIDADRELACION_FECHA_INICIAL" : campos.fecha_inicial || await cropa_fecha_actual(),
                        "ENTIDADRELACION_FECHA_INICIAL" : campos.fecha_final,
                        "ESTADO_ID"                     : campos.cod_estado, 
                        "TIPO_ID"                       : campos.cod_tipo, 
                    }).then(async () => {
                        console_log('Nueva asignacion realizada, ID:' , idnuevo);
                        return {'success' : true, 
                                "cod_mensaje" : 1041,
                                'mensaje' : 'Nueva relacion realizada' ,
                                'cod_entidadrelacion' : idnuevo.toString()};   

                    }).catch((e) => {
                        console_log(e);                    
                        return { "success" : false, "cod_mensaje" : 1042,"error" : e.toString() };
                    });
                    return resinsert;
                    
                } catch (error) {
                    return {
                        'success'       : false, 
                        'cod_mensaje'   : 1044,
                        'mensaje'       : error
                    };                        
                }  
            }else{
                return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
            }
        } else {
            return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'Ya existe una relacion entre estas entidades'};
        }
    } else {
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizar_relacion = async (campos) => {
    if('cod_entidadrelacion' in campos && 'entidad_id_1' in campos && 'entidad_id_2' in campos
        && 'cod_estado' in campos && 'cod_tipo' in campos){
        
        let busqueda = await azureSqlClient("ENTIDAD_RELACION")
        .where("ENTIDADRELACION_ID",  campos.cod_entidadrelacion)  

        if(busqueda){
            try {
                let resinsert = await azureSqlClient("ENTIDAD_RELACION")
                    .where("ENTIDADRELACION_ID",  campos.cod_entidadrelacion)  
                    .update({
                        "ENTIDADRELACION_ID"            : campos.cod_entidadrelacion,
                        "ENTIDAD_ID_1"                  : campos.entidad_id_1, 
                        "ENTIDAD_ID_2"                  : campos.entidad_id_2, 
                        "ENTIDADRELACION_FECHA_INICIAL" : campos.fecha_inicial,
                        "ENTIDADRELACION_FECHA_INICIAL" : campos.fecha_final,
                        "ESTADO_ID"                     : campos.cod_estado, 
                        "TIPO_ID"                       : campos.cod_tipo, 
                    }).then(async () => {
                        console_log('Asignacion actualizada:' , campos.cod_entidadrelacion);
                        return {'success' : true, 
                                "cod_mensaje" : 1041,
                                'mensaje' : 'Relacion actualizada' ,
                                'cod_entidadrelacion' : campos.cod_entidadrelacion.toString()};   

                    }).catch((e) => {
                        console_log(e);                    
                        return { "success" : false, "cod_mensaje" : 1042,"error" : e.toString() };
                    });
                    return resinsert;
                 
            } catch (error) {
                console.log(error)
                 return {
                    'success'       : false, 
                    'cod_mensaje'   : 1044,
                    'mensaje'       : error.toString()
                };                        
            }  
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
        }


    } else {
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.eliminar_relacion = async (campos) => {
    if(('cod_entidadrelacion' in campos)){
        try {
            var getRel = await azureSqlClient({O:"ENTIDAD_RELACION"})
                .where("O.ENTIDADRELACION_ID", `${campos.cod_entidadrelacion}`)
                .first();
            if(getRel){
                let relEliminar = await azureSqlClient('ENTIDAD_RELACION')
                .where('ENTIDADRELACION_ID', `${campos.cod_entidadrelacion}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                }
                );

                return relEliminar;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Objetivo no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}

module.exports.traslado_relacion_entidad = async (campos) => {
    if(('entidad_id' in campos) && ('asignaciones' in campos && 'anuladas' in campos) && ('cod_tipo' in campos)){

        let successes = 0
        let errors = 0

        let entidadPadre = await azureSqlClient("ENTIDAD")
        .where('ENTIDAD_ID', `${campos.entidad_id}`)
        .first()

        if(entidadPadre){
            if(Array.isArray(campos.anuladas)){
                for await(let entidad of campos.anuladas){
                    try {
                        await azureSqlClient("ENTIDAD_RELACION")
                        .where('ENTIDADRELACION_IDENTIDAD', `${campos.entidad_id}`)
                        .where('ENTIDAD_ID',`${entidad}`)
                        .where('TIPO_ID',`${campos.cod_tipo}`)
                        .update({
                            ESTADO_ID: 2
                        }).then(() => {
                            console.log('Asignacion anulada', entidad);
                            
                        }).catch((e) => {
                            console_log(e.toString());
                        });
                    } catch (error) { 
                        console_log(error.toString());             
                    }
                }  
            } 
            if(Array.isArray(campos.asignaciones)){
                for await(let entidad of campos.asignaciones){
                    const busqueda = await azureSqlClient({ER:"ENTIDAD_RELACION"})
                    .where('ER.ENTIDADRELACION_IDENTIDAD',`${campos.entidad_id}`)
                    .where('ER.ENTIDAD_ID',`${entidad}`)
                    .where('ER.ESTADO_ID', 1)
                    .first()
    
                    if(!busqueda){
                        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_RELACION'});
                        if(idnuevo>0){
                            try {
                                await azureSqlClient("ENTIDAD_RELACION")
                                .insert({
                                    "ENTIDADRELACION_ID"            : idnuevo,
                                    "ENTIDAD_ID"                    : entidad,
                                    "ENTIDADRELACION_IDENTIDAD"     : campos.entidad_id, 
                                    "ENTIDADRELACION_FECHA_INICIAL" : await cropa_fecha_actual(),
                                    "ESTADO_ID"                     : 1, 
                                    "TIPO_ID"                       : campos.cod_tipo, 
                                }).then(async () => {
                                    console.log('Nuevo asignacion realizada:' , idnuevo);
                                    successes += 1
                                }).catch((e) => {
                                    console_log(e.toString());
                                    errors += 1
                                }
                                );
                            } catch (error) {
                                console_log(error.toString());
                                errors += 1
                            }
                        }else{
                            errors += 1
                        }
                    } else {
                        errors += 1
                    }
                }
            }
            return {'success' : true,
                "cod_mensaje" : 1041,
                'mensaje' : `${successes} relaciones creadas, ${errors} con error`
            }

        } else {
            return {'success' : false,"cod_mensaje" : 1042, 'mensaje' : 'El grupo seleccionado no existe o esta inactivo'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}