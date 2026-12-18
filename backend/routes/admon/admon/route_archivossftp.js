const { orquestar_carga_masiva_catalogos, genera_plantilla_carga_orquestador, orquestar_carga_masiva_fletes } = require("../../app/controllers/admon/carga_masivas/orquestador_cargas");
const { cargarArchivoSftp, recupera_archivo } = require("../../app/controllers/admon/sftp_archivos/gestion_sftp_azure");
const multer = require('multer');
const { recupera_archivo_clipper, cargarArchivoSftpClipper } = require("../../app/controllers/admon/sftp_archivos/gestion_sftp_clipper");
const { insert_entidad_clipper } = require("../../app/controllers/admon/entidad/entidad_externas");
const { orquestar_carga_masiva_wms } = require("../../app/controllers/admon/carga_masivas/cargas_wms");
const upload = multer({ dest: 'uploads/' });

module.exports.route_archivosSftp = (app) => {

    //Apis para gestionar archivos global en sftp 1 de azure
    app.post("/guardar-archivo", (req, res) => {           
        cargarArchivoSftp(req)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/recuperar-archivo", (req, res) => {  
        if('ruta_archivo' in req.body){
            recupera_archivo(req.body,res)
        }else{
            res.apiResponse({"success" :false, "mensaje" : "Faltan parametros, verifique"});
        }
        //.then((i) => {res.apiResponse(i)})
        //.catch(e => res.apiResponse(undefined,e.message,404));
    });

    // Apis para gestionar orquestador de archivos catalgos
    app.post('/orquestador-cargas-masivas', async (req, res) => {
        console_log("ingresa a procesar archivo")
        orquestar_carga_masiva_catalogos(req)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    })

    app.post('/orquestador-cargas-masivas-fletes', async (req, res) => {
        console_log("ingresa a procesar archivo")
        orquestar_carga_masiva_fletes(req)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    })

     app.post('/orquestador-cargas-masivas-wms', async (req, res) => {
        console_log("ingresa a procesar archivo")
        orquestar_carga_masiva_wms(req)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    })

    // Api que permite recuperar la plantila para un caso
    app.post('/orquestador-recupera-formatos', async (req, res) => {        
        if('cod_metodo' in req.body){
            genera_plantilla_carga_orquestador(req.body,res)
        }else{
            res.apiResponse({"success" :false, "mensaje" : "Faltan parametros, verifique"});
        }        
    })
    
    app.post('/orquestador-recupera-formatos-wms', async (req, res) => {        
        if('cod_metodo' in req.body){
            genera_plantilla_carga_orquestador(req.body,res)
        }else{
            res.apiResponse({"success" :false, "mensaje" : "Faltan parametros, verifique"});
        }        
    })


    // RUTAS CLIPPER

    app.post("/recuperar-archivo-clipper", (req, res) => {  
        if('ruta_archivo' in req.body){
            recupera_archivo_clipper(req.body,res)
        }else{
            res.apiResponse({"success" :false, "mensaje" : "Faltan parametros, verifique"});
        }
    });

    app.post("/guardar-archivo-clipper", (req, res) => {           
        cargarArchivoSftpClipper(req)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });


    app.get("/test-clipper", (req, res) => {           
        insert_entidad_clipper(req, res)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
}