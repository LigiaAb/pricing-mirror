const { consultaTipoEntidad } = require("../entidad/servicios_tipo");
const moment = require("moment");

module.exports.cargarArchivoSftpClipper = async (campos) => {
    console_log(campos.body);    
    if(!campos.files){
        return {'success' : false, "cod_mensaje" : 1090,'mensaje' : 'No envia un archivo, verifique'};            
    }
    else{
        if('ruta_archivo' in campos.body){
            try {
                const archivo = campos.files.archivo;
    
                //gestionar el archivo para su preparacion
                // recuperar solo la ruta path.extname(archivo.name);

                let nombre_archivo = (archivo.name.toString()).replace(" ", "_");
                // let nombre_a_registrar = `${nombre_archivo}_${moment().unix()}${nombre_archivo}`;
                let ruta_destino = `${campos.body.ruta_archivo}`.replace(" ", "_"); 
                ruta_destino = ruta_destino.endsWith("/") ? ruta_destino : ruta_destino + "/"
    
                //Procesar Archivo
                await sftpClipper_.writeFile(
                {
                    dir: `${ruta_destino}`,
                    file: archivo.data,
                    nombre: `${ruta_destino}${nombre_archivo}`,
                },
                false
                );
    
                return {
                    "success" : true, "mensaje" : "Archivo almacenado", "ruta_archivo" :  `${ruta_destino}${nombre_archivo}`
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

module.exports.recupera_archivo_clipper = async (campos,res) => {
    const path = require("path");
    var mime = require("mime-types");

    await sftpClipper_.verifyExists(campos.ruta_archivo)
    .then(async (i) => {
        console_log("archivo si localizado");
        const nombreArchivo = path.basename(campos.ruta_archivo);
        
        // Obtener nombre archivo.
        console_log("nombre archivo", nombreArchivo);
        await sftpClipper_.getFileBuffer(campos.ruta_archivo.replace(nombreArchivo, ""), campos.ruta_archivo)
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

module.exports.recupera_archivo_clipper_string = async (campos) => {
    const path = require("path");

    return await sftpClipper_.verifyExists(campos.ruta_archivo)
    .then(async () => {
        console_log("Archivo localizado");
        const nombreArchivo = path.basename(campos.ruta_archivo);
        console_log("Nombre del archivo", nombreArchivo);

        return await sftpClipper_.getFileBuffer(campos.ruta_archivo.replace(nombreArchivo, ""), campos.ruta_archivo)
        .then((buffer) => {
            return buffer.toString("utf-8");
        })
        .catch((e) => {
            console_error({ error: e });
            throw new Error(e.message);
        });
    })
    .catch((e) => {        
        throw new Error("Archivo no fue localizado");
    });
}

