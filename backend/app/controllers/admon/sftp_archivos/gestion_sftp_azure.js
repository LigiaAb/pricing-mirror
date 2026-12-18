const { consultaTipoEntidad } = require("../entidad/servicios_tipo");
const moment = require("moment");

module.exports.cargarArchivoSftp = async (campos) => {
    console_log(campos.body);    
    if(!campos.files){
        return {'success' : false, "cod_mensaje" : 1090,'mensaje' : 'No envia un archivo, verifique'};            
    }
    else{
        if('tipo_documento' in campos.body){
            try {
                const archivo = campos.files.archivo;
    
                //Datos del archivo
                const tipo_documento = campos.body.tipo_documento;
                let ruta = '';
                switch (tipo_documento) {
                    case 'admo':
                        ruta = '/cropa/admo/recursos/';
                        break;
                    case 'manual':
                        ruta = '/cropa/admo/recursos/manuales/';
                        break;
                    case 'entidad':                
                        if(('cod_tipo' in campos.body) && ('entidad_id' in campos.body)){
                            //Recupera la llave primaria del tipo de entidad que se registra.
                            const cod_tipo = campos.body.cod_tipo;
                            const consultaEntidad =  await consultaTipoEntidad({"cod_tipo" : cod_tipo});
                            
                            //Recupera entidad
                            const fila_entidad = await azureSqlClient("ENTIDAD")
                            .where("ENTIDAD_ID", parseInt(campos.body.entidad_id))     
                            .first();
                            console_log(fila_entidad);
                            if(!fila_entidad){
                                return {'success' : false, "cod_mensaje" : 1093,'mensaje' : 'Entidad no valida, verifique el codigo enviado'};
                            }
                            const entidad_id = fila_entidad.ENTIDAD_ID;
                            const nom_entidad = consultaEntidad.TIPO_DESCRIPCION;
                            ruta = `/cropa/entidades/entidad_${entidad_id}/${nom_entidad}/`;
                        }else{
                            return {'success' : false, "cod_mensaje" : 1090,'mensaje' : 'Es necesario enviar el cod_tipo para identificar la Entidad'};
                        }
                        break;
                    case 'coordinaciones':
                        if('embarque_id' in campos.body){
                            //Recupera la llave primaria del tipo de entidad que se registra.                            
                            const consulta_coor = azureSqlClient("COORDINACION")
                                                    .where("EMBARQUE_ID", parseInt(campos.body.embarque_id));
                            if('cod_file' in campos.body){
                                consulta_coor.where("ID_FILE", campos.body.cod_file);
                            }
                            const fila_consulta_coor = await consulta_coor.first();
                            console_log(fila_consulta_coor);
                            if(!fila_consulta_coor){
                                console_log("Embarque no localizado, validar");
                                return {'success' : false, "cod_mensaje" : 1093,'mensaje' : 'Embarque no valido, validar'};
                            }
                            const entidad_id = fila_consulta_coor.ENTIDAD_ID_CLI;
                            const id_file = fila_consulta_coor.ID_FILE;
                            const id_embarque = fila_consulta_coor.EMBARQUE_ID;

                            //validar si envia emb_leg_id
                            if('emb_legs_id' in campos){
                                const fila_legs = await azureSqlClient("COORDINACION")
                                                .where({    
                                                    "EMBARQUE_ID"        :  parseInt(campos.body.embarque_id),
                                                    "EMB_LEGS_ID"            : campos.body.emb_legs_id,
                                                })        
                                                .first();
                                if(fila_legs){
                                    ruta = `/cropa/coordinaciones/entidad_${entidad_id}/${id_embarque}_${id_file}/LEGS_${fila_legs.EMB_LEGS_ID}/`;
                                }else{
                                    console_log("No fue localizado el legs enviado, se guarda en la carpeta de la coordinacion");
                                    ruta = `/cropa/coordinaciones/entidad_${entidad_id}/${id_embarque}_${id_file}/`;
                                }
                            }else{
                                ruta = `/cropa/coordinaciones/entidad_${entidad_id}/${id_embarque}_${id_file}/`;
                            }
                            
                        }else{
                            return {'success' : false, "cod_mensaje" : 1090,'mensaje' : 'Es necesario enviar embarque_id para identificar el embarque'};
                        }
                        break;
                    case 'cotizaciones' : 
                        if(('cod_cotizacion_cabecera' in campos.body) && ('cod_tip_doc' in campos.body)){
                            const fila_cotizacion = await azureSqlClient("COTIZACION_CABECERA")
                                                    .where("COTIZACIONCABECERA_ID", campos.body.cod_cotizacion_cabecera)
                                                    .first();
                            if(!fila_cotizacion){
                                console_log("Cotizacion no localizado, validar");
                                return {'success' : false, "cod_mensaje" : 1093,'mensaje' : 'Cotizacion no localizada'};
                            }
                            const no_cotizacion = fila_cotizacion.COTIZACIONCABECERA_ID;
                            const entidad_id = fila_cotizacion.ENTIDAD_ID;
                            const cod_tip_docd = campos.body.cod_tip_doc;
                            ruta = `/cropa/cotizaciones/entidad_${entidad_id}/${no_cotizacion}/${cod_tip_docd}`;
                        }else{
                            return {'success' : false, "cod_mensaje" : 1090,'mensaje' : 'Es necesario enviar cod_cotizacion_cabecera para almacenar el archivo'};
                        }
                        break;
                    case 'global':
                        ruta = '/cropa/global/';
                        break;
                    default:
        
                        break;
                }
    
                //gestionar el archivo para su preparacion
                // recuperar solo la ruta path.extname(archivo.name);
                let nombre_archivo = (archivo.name.toString()).replace(/ /g, "_");
                let nombre_a_registrar = `${moment().unix()}_${nombre_archivo}`;
                let ruta_destino = `${ruta}`.replace(/ /g, "_");        
    
                //Procesar Archivo
                await sftpAzure_.writeFileStrict({
                    dir: `${ruta_destino}`,
                    file: archivo.data,
                    nombre: `${ruta_destino}${nombre_a_registrar}`,
                });
    
                return {
                    "success" : true, "mensaje" : "Archivo almacenado", "ruta_archivo" :  `${ruta_destino}${nombre_a_registrar}`
                }
    
            } catch (error) {
                console_log(error.toString());
                return {'success' : false, "cod_mensaje" : 1090,'error' : error.toString()};
            }
    
        }else{
            return {'success' : false, "cod_mensaje" : 1090,'mensaje' : 'Es necesario enviar tipo_documento'};
        }
       

    }
}

module.exports.recupera_archivo = async (campos,res) => {
    const path = require("path");
    var mime = require("mime-types");

    await sftpAzure_.verifyExists(campos.ruta_archivo)
    .then(async (i) => {
        console_log("archivo si localizado");
        const nombreArchivo = path.basename(campos.ruta_archivo);
        
        // Obtener nombre archivo.
        console_log("nombre archivo", nombreArchivo);
        await sftpAzure_.getFileBuffer(campos.ruta_archivo.replace(nombreArchivo, ""), campos.ruta_archivo)
        .then((i) => {
            //res.sendFile(i);
            res.setHeader("Content-Disposition", "attachment; filename=" + nombreArchivo);
            res.set("Content-Type", mime.lookup(campos.ruta_archivo));
            return res.end(i);
        })
        .catch((e) => {
            console_error({ e });
            return res.apiResponse(undefined, e.message, 404);
        });
        //return res.apiResponse(i);
    })
    .catch((e) => {        
      //console_error({ e: e.message });
      res.apiResponse({"success" : false, "mensaje" : "Archivo no fue localizado"});
    });
}