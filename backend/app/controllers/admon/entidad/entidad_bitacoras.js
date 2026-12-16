const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");

module.exports.listar_entidad_bitacora = async (campos) => {
     //Parametros para paginar datos
     const pagina = ('nopagina' in campos) && campos.nopagina>0  ? parseInt(campos.nopagina) : 1;
     const datosxpagina = 2000;

     try {
        const estructuraConsulta =  azureSqlClient({EB:"ENTIDAD_BITACORA"})
        .leftJoin({ EN: "ENTIDAD" }, function () {
            this.on( 'EN.ENTIDAD_ID', '=', 'EB.ENTIDAD_ID');
        })
        .leftJoin({ USU: "USUARIO" }, function () {
            this.on( 'USU.USUARIO_ID', '=', 'EB.USUARIO_ID');
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'EB.ESTADO_ID');
        });

        if(('entidad_id' in campos)){
            estructuraConsulta.where('EB.ENTIDAD_ID',`${campos.entidad_id}`)
        }
        if(('cod_usuario' in campos)){
            estructuraConsulta.where('EB.USUARIO_ID',`${campos.cod_usuario}`)
        }
        if(('entidadbitacora_tabla' in campos)){
            estructuraConsulta.where('EB.ENTIDADBITACORA_TABLA',`${campos.entidadbitacora_tabla}`)
        }
        if(('fecha_registro' in campos)){
            estructuraConsulta.whereRaw("CONVERT(DATE,EB.ENTIDADBITACORA_FECHA)= ?'",`${campos.fecha_registro}`)
        }

        // Calcula el total de páginas
        const total = await estructuraConsulta.clone().count('EB.ENTIDAD_ID as total');

        // Obtiene datos
        const data = await estructuraConsulta.select(
            "EB.ENTIDADBITACORA_ID",
            "EB.ENTIDAD_ID",
            "EN.ENTIDAD_NOMBRE",
            "EB.USUARIO_ID",
            "USU.USUARIO_CORREO",
            "ES.ESTADO_ID AS COD_ESTADO",
            "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
            "EB.ENTIDADBITACORA_FECHA",
            "EB.ENTIDADBITACORA_ACCION",
            "EB.ENTIDADBITACORA_ESTADO_ANTERIOR AS DATA_ULTIMO_ESTADO",
            "EB.ENTIDADBITACORA_TABLA"
        )
        .offset((pagina - 1) * datosxpagina)
            .limit(datosxpagina);

        const totalPages = Math.ceil(total[0].total / datosxpagina);                        
        return {"total_paginas" : totalPages, 'total_registros' : total[0].total  ,"data" : data};

     } catch (error) {
        return {"success" : false, "error" : error.toString()};
     }


}

module.exports.insertar_entidad_bitacora = async (entidad_id,usuario_id,estado_id,accion, data,tabla) => {
    const idregistro = await recuperaAcualizaCorrelativoTabla({'tabla' : 'ENTIDAD_BITACORA'});
    if(idregistro>0){
        const proceso_inserta = await azureSqlClient("ENTIDAD_BITACORA")
                            .insert({
                                ENTIDADBITACORA_ID              : parseInt(idregistro),
                                ENTIDAD_ID                      : parseInt(entidad_id),
                                USUARIO_ID                      : usuario_id,
                                ESTADO_ID                       : parseInt(estado_id),
                                ENTIDADBITACORA_ACCION          : accion,
                                ENTIDADBITACORA_FECHA           : await cropa_fecha_hora_actual(),
                                ENTIDADBITACORA_ESTADO_ANTERIOR : data,
                                ENTIDADBITACORA_TABLA           : tabla
                            }).then(async () => {
                                console.log('ENTIDAD_BITACORA ID:' , idregistro);
                                 return true;
                                
                            }).catch((e) => {
                                console_log(e.toString());
                                 return false;
                            });
        return proceso_inserta;
    }{
        console_log("no existe el correlativo para bitacora");
    }
}