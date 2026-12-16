const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.getdatospaises = async (campos) => {
    
    const estructuraConsulta =azureSqlClient({P:"PAIS"})
    .leftJoin({ C: "CONTINENTE" }, function () {
        this.on( 'P.CONTINENTE_ID', '=', 'C.CONTINENTE_ID');
    }) 

    if(('cod_pais' in campos)){
        estructuraConsulta.where('P.PAIS_ID',`${campos.cod_pais}`);
    } 
    if (('ref_pais' in campos)){
        estructuraConsulta.where('P.PAIS_CODIGO',`${campos.ref_pais}`);
    }

    const consulta = await estructuraConsulta.select(
        "P.PAIS_ID AS COD_PAIS",
        "P.PAIS_NOMBRE AS NOMBRE_PAIS",
        "P.PAIS_CODIGO AS REF_PAIS",
        "P.PAIS_CODIGO_2 AS REF_PAIS_2",
        "P.CONTINENTE_ID AS COD_CONTINENTE",
        'C.CONTINENTE_NOMBRE AS NOMBRE_CONTINENTE',
    );
    
    return consulta;   
}

//FUNCION PARA REALIZAR CONUSLTA DE PAISES CON EMPRESA
module.exports.getPaisesConEmpresa = async () => {
    const paises = await azureSqlClient({ p: "PAIS" })
        .distinct("p.PAIS_ID", "p.PAIS_NOMBRE", "p.PAIS_CODIGO")
        .whereExists(function () {
            this.select(azureSqlClient.raw("1"))
                .from({ e: "EMPRESA" })
                .whereColumn("p.PAIS_ID", "e.PAIS_ID")
        })
        .where("p.ESTADO_ID", 1)
        .orderBy("p.PAIS_ID", "ASC");

    return paises;
};

module.exports.insertpais = async (campos) => {
    if(('nom_pais' in campos) && ('ref_pais' in campos)){
        const resultad_consulta = await azureSqlClient("PAIS")
                                    .where("PAIS_CODIGO",campos.ref_pais.trim())
                                    .first();
        if(!resultad_consulta){
            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'PAIS'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("PAIS")
                     .insert({
                        PAIS_ID             : idnuevo,
                        PAIS_NOMBRE         : campos.nom_pais,                        
                        PAIS_CODIGO         : campos.ref_pais.trim(),
                        PAIS_CODIGO_2       : campos.ref_pais_2.trim(),       
                        PAIS_FECHA_INGRESO  : await cropa_fecha_actual(),
                        CONTINENTE_ID       : campos.cod_continente
                     }).then(async () => {
                         console.log('Nuevo pais creado ID:' , idnuevo);
                         return {'success' : true, 
                                 "cod_mensaje" : 1041,
                                 'mensaje' : 'pais creado correctamente' ,
                                 'cod_pais' : idnuevo.toString()};   
                     }).catch((e) => {
                         console_log(e);                    
                         return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                     }
                     );
    
                     return resinsert;
                     
                 } catch (error) {
                     return {'success' : false, 
                         "cod_mensaje" : 1044,
                         'mensaje' : error};                        
                 }  
            }else{
                return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
            }
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Ya existe un pais con el codigo referenciado'};    
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.actualizapais = async (campos) => {
    if(('cod_pais' in campos) && ('nom_pais' in campos) && ('ref_pais' in campos)){
            try {
                let dataActualiza = await azureSqlClient("PAIS")
                .where('PAIS_ID', `${campos.cod_pais}`)
                .update({                                                
                    PAIS_NOMBRE     : campos.nom_pais,                        
                    PAIS_CODIGO     : campos.ref_pais.trim(),            
                    PAIS_CODIGO_2   : campos.ref_pais_2.trim(), 
                    CONTINENTE_ID   : campos.cod_continente                                            
                }).then(() => {
                    console.log('Pais actualizado', campos.nombre_emp);
                    return {'success' : true, "cod_mensaje" : 1031,'mensaje' : 'pais actualizado correctamente' ,'cod_pais' : campos.cod_pais};   
                }).catch((e) => {
                    console_log(e);                    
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

module.exports.eliminarpais = async (campos) => {
    if(('cod_pais' in campos)){                        
            var getpais = await azureSqlClient({P:"PAIS"})
                    .where("P.PAIS_ID", `${campos.cod_pais}`)
                    .first();

            if(getpais){
                azureSqlClient('PAIS')
                .where('PAIS_ID', `${campos.cod_pais}`)                
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052,"error" : e.toString()};
                }
                );
            }else{
                return {'success': false,"cod_mensaje" : 1054, 'mensaje' : 'Empresa no fue localizado'};
            }    
            
    }else{
        return {'success' : false,"cod_mensaje" : 1053, 'mensaje' : 'Debe de enviar el parametro'};
        
    }
}
