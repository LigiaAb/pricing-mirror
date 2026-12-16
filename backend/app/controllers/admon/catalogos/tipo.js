const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatostipo = async (campos) => {
    const estructuraConsulta =  azureSqlClient({T:"TIPO"})
                                .leftJoin({ ES: "ESTADO" }, function () {
                                    this.on( 'ES.ESTADO_ID', '=', 'T.ESTADO_ID');
                                });

    if(('cod_tipo' in campos)){
        estructuraConsulta.where('T.TIPO_ID',`${campos.cod_tipo}`)
    }

    if(('nom_tipo' in campos)){
        estructuraConsulta.where('T.TIPO_DESCRIPCION',`${(campos.nom_tipo.trim())}`)
    }

    if(('tipo_tabla' in campos)){
        estructuraConsulta.where('T.TIPO_TABLA',`${(campos.tipo_tabla.trim())}`)
    }

    if(('nomenclatura' in campos)){
        estructuraConsulta.where('T.NOMENCLATURA',`${(campos.nomenclatura.trim())}`)
    }
    
    const data = await estructuraConsulta.select(
        "T.TIPO_ID AS COD_TIPO",
        "T.TIPO_DESCRIPCION AS NOM_TIPO",
        "T.TIPO_TABLA AS TIPO_TABLA",
        "T.ESTADO_ID AS COD_ESTADO", 
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "T.TIPODATO_ID AS COD_TIPO_DATO",
        "T.NOMENCLATURA",
        "T.ES_REQUERIDO",
        "T.TIPO_DETALLE AS DESCRIPCION"
    );
    return data;
}

module.exports.inserta_tipo = async (campos) => {
    if(('nom_tipo' in campos) && ('cod_estado' in campos) && ('tipo_tabla' in campos)){

        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'TIPO'});
        if(idnuevo>0){
            try {
                let resinsert = await azureSqlClient("TIPO")
                 .insert({
                    TIPO_ID             : idnuevo,
                    TIPO_TABLA          : campos.tipo_tabla,
                    TIPO_DESCRIPCION    : campos.nom_tipo,
                    ESTADO_ID           : campos.cod_estado,
                    TIPODATO_ID         : campos.cod_tipo_dato,
                 }).then(async () => {
                     console.log('Nuevo Tipo creado ID:' , idnuevo);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Tipo creado correctamente' ,
                             'cod_tipo' : idnuevo.toString()};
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
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualiza_tipo = async (campos) => {
    if(('cod_tipo' in campos) &&('nom_tipo' in campos) && ('cod_estado' in campos) && ('tipo_tabla' in campos)){
            try {
                let dataActualiza = await azureSqlClient("TIPO")
                .where('TIPO_ID', `${campos.cod_tipo}`)
                .update({                    
                        TIPO_TABLA          : campos.tipo_tabla,
                        TIPO_DESCRIPCION    : campos.nom_tipo,
                        ESTADO_ID           : campos.cod_estado,
                        TIPODATO_ID         : campos.cod_tipo_dato,
                }).then(() => {
                    console.log('Tipo actualizada', campos.cod_tipo);
                    return {'success' : true,
                        "cod_mensaje" : 1031,
                        'mensaje' : 'Tipo actualizado correctamente',
                        'cod_tipo' : campos.cod_tipo};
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
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

// Error de SQL Server cuando el DELETE choca con una FK (p. ej. ENTIDAD_CONTACTO_TIPO.TIPO_ID).
const ERROR_SQL_FK = 547;

const numeroErrorSql = (error) =>
    error?.number ?? error?.originalError?.number ?? error?.originalError?.info?.number;

module.exports.eliminar_tipo = async (campos) => {
    if (!('cod_tipo' in campos)) {
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar los parametros necearios'};
    }
    try {
        const tipo = await azureSqlClient({I:"TIPO"})
                .where("I.TIPO_ID", `${campos.cod_tipo}`)
                .first();
        if (!tipo) {
            return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Tipo no fue localizada'};
        }
        await azureSqlClient('TIPO')
            .where('TIPO_ID', `${campos.cod_tipo}`)
            .del();
        return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
    } catch (error) {
        console_log(error.toString());
        if (Number(numeroErrorSql(error)) === ERROR_SQL_FK) {
            return {
                'success' : false,
                "cod_mensaje" : 1055,
                'mensaje' : 'No se puede eliminar el tipo porque está asignado a otros registros. Desactívelo en su lugar.',
            };
        }
        return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
    }
}
