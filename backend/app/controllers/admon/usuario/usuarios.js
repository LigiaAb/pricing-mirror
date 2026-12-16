const bcrypt = require('bcryptjs');
const moment = require("moment");
const { notifcarPasswordCambio } = require('../../notificador/restablecepass');
const jwt = require('jsonwebtoken');
const { recuperaAcualizaCorrelativoTabla } = require('../obtienerCorrelativoGlobal');
const { limiteLogin, limiteResetPassword } = require('../../../config/helpers/limiteIntentos');

const DEMASIADOS_INTENTOS = {
    'success' : false,
    "cod_mensaje" : 1078,
    'mensaje' : 'Demasiados intentos. Espere 15 minutos e inténtelo de nuevo.'
};

module.exports.validarusuario = async (campos) => {
    const resultado = await validarCredenciales(campos);
    const correo = campos?.usuario;
    if (resultado?.cod_mensaje === 1073 || resultado?.cod_mensaje === 1075) {
        limiteLogin.registrar(correo);
    } else if (resultado?.success) {
        limiteLogin.limpiar(correo);
    }
    return resultado;
}

async function validarCredenciales(campos) {

    //verifica si aplica a filtro de empresa
    if(('usuario' in campos) && ('pass' in campos) && campos.usuario !='' && campos.pass !=''){
        if (limiteLogin.bloqueado(campos.usuario)) return DEMASIADOS_INTENTOS;
        // `const`: sin declarar era un global compartido entre requests
        // concurrentes y un login podía terminar con el token de otro usuario.
        const $getusuario = await azureSqlClient({U:"USUARIO"})
                    .where('U.USUARIO_CORREO',`${campos.usuario}`)
                    .first();
        if($getusuario){
            if($getusuario.ESTADO_ID==1){
                //Cambiar de base64 a string 
                let valorString_pass = await convertirdeBase64aString(campos.pass);
                let res_compara_pass = await comparaPassword(valorString_pass,$getusuario.USUARIO_PASSWORD);

                
                if(res_compara_pass){
                    if($getusuario.USUARIO_CAMBIO_PASSWORD==9){
                        return {'success' : false,"cod_mensaje" : 1077, 'mensaje' : 'Es necesario el cambio de Contraseña para continuar.'};
                    }else{
                        const now = moment().tz('America/Guatemala');
                        const fechahoy = await cropa_fecha_hora_actual();
                        const future = now.add(12, 'hours');
                        // Formatear la fecha y hora en el formato deseado
                        const formattedDate = future.format('YYYY-MM-DD HH:mm:ss');
                        
                        let token_asignado = await generaTokenUsuario($getusuario);
                        //Actualiza en tabla usuario
                        let resupdate = await azureSqlClient("USUARIO")
                                .where('USUARIO_ID', `${$getusuario.USUARIO_ID}`)
                                .update({                                                
                                    USUARIO_TOKEN           : token_asignado.toString(),
                                    USUARIO_EXPIRA_TOKEN    : formattedDate.toString(),
                                    USUARIO_ULTIMA_CONEXION : await cropa_fecha_hora_actual()
                                }).then(async () => {
                                    const appversion = await module.exports.versionApp_activa();
                                    console.log('Usuario autenticado:' , $getusuario.USUARIO_ID.toString());                                                                
                                    return {'success' : true, 
                                            'estado_token' : true,
                                            "cod_mensaje" : 1071,
                                            'mensaje' : 'Usuario autenticado',
                                            'cod_usuario' : $getusuario.USUARIO_ID.toString(),
                                            'version_app' : appversion.APP_VERSION,
                                            'token_usuario' : token_asignado.toString()};
                                })
                                .catch(e => {
                                    return {'success' : false, 
                                        'mensaje' : 'error',
                                        "cod_mensaje" : 1072,
                                        'error' : e.toString()}; 
                                });
    
                        //crea en token_generados
                        let token_usuari = {
                            USUARIO_TOKEN : token_asignado.toString(),
                            USUARIO_ID : $getusuario.USUARIO_ID,
                            FECHA_CREACION : fechahoy.toString(),
                            FECHA_EXPIRA: formattedDate.toString() 
                        }
                        await azureSqlClient("TOKEN_GENERADOS").insert(token_usuari);                                    
                        return resupdate;
                    }                
                }else{
                    return {'success' : false,"cod_mensaje" : 1073, 'mensaje' : 'Contraseña incorrecta'};        
                }
            }else{
                return {'success' : false, "cod_mensaje" : 1074,'mensaje' : 'Usuario se encuentra inactivo'};    
            }
        }else{
            return {'success' : false,"cod_mensaje" : 1075, 'mensaje' : 'Usuario incorrecto'};
        }        
    }else{
        return {'success' : false,"cod_mensaje" : 1076, 'mensaje' : 'Faltan parametros para la validacion'};
    }

     
}


module.exports.versionApp_activa = async (campos) => {
    const appversion = await azureSqlClient({V:"VERSION_APP"})
    .where('V.APP_ESTADO',1)
    .first();

    return appversion;
}

module.exports.getdatosusuarios = async (campos) => {
    const estructuraConsulta = azureSqlClient({U:"USUARIO"});

    if(('cod_usuario' in campos)){
        estructuraConsulta.where('U.USUARIO_ID',`${campos.cod_usuario}`);
    }

    const consulta = await estructuraConsulta.select(
        "U.USUARIO_ID AS COD_USUARIO",
        "U.USUARIO_CORREO AS USUARIO",
        "U.ESTADO_ID AS COD_ESTADO",
        "U.USUARIO_CAMBIO_PASSWORD AS COD_CAMBIO_PASS",
        "U.USUARIO_ULTIMA_CONEXION AS ULTIMA_CONEXION",
        "USUARIO_JSON AS JSON",
        "USUARIO_RUTAINICIAL AS RUTA_INICIAL",
        "U.ORACLE_ID AS COD_CROPA"
    );
    
    return consulta;
}

module.exports.insertarUsuario = async (campos) => {
    if(('ruta_inicial' in campos) && ('usuario' in campos) && ('pass' in campos) && campos.usuario !='' && campos.pass !='' && ('cod_estado' in campos) && campos.cod_estado !='' && ('cod_cambio_pass' in campos) && campos.cod_cambio_pass !=''
        && ('tipo_id' in campos)){
            var usuario_inserta = (campos.usuario.toLowerCase()).trim();
            console.log(usuario_inserta);

            var validaUsuario = await azureSqlClient({U:"USUARIO"})
                    .where("U.USUARIO_CORREO", `${usuario_inserta}`)
                    .first();
                                
            console.log(validaUsuario);
            if(validaUsuario){
                return {'success' : false, 'mensaje' : 'Ya existe un usuario creado de esa manera'};
            }else{
                let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'USUARIO'});
                if(idnuevo>0){
                    try {
                        //Cambiar de base64 a string 
                        let valorString_pass = campos.pass;

                        var pass_shah = await encriptarPassword(valorString_pass);
                        let resinsert = await azureSqlClient("USUARIO")
                         .insert({
                             USUARIO_ID              : idnuevo,
                             USUARIO_CORREO          : usuario_inserta,                        
                             USUARIO_PASSWORD        : pass_shah,
                             USUARIO_TOKEN           : null,
                             ESTADO_ID               : campos.cod_estado,
                             USUARIO_CAMBIO_PASSWORD : campos.cod_cambio_pass,
                             USUARIO_RUTAINICIAL     : campos.ruta_inicial,
                             ORACLE_ID               : campos.cod_cropa,
                             TIPO_ID                 : campos.tipo_id
                         }).then(async () => {
                             console.log('Nuevo usuario creado ID:' , idnuevo);
                             return {'success' : true, 
                                    "cod_mensaje" : 1041,
                                     'mensaje' : 'Usuario creado correctamente' ,
                                     'cod_usuario' : idnuevo.toString()};   
                         });
     
                         return resinsert;
                         
                     } catch (error) {
                         return {'success' : false, 
                            "cod_mensaje" : 1042,
                             'mensaje' : error};                        
                     } 
                }else{
                    return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
                }
            }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.actualizausuario = async (campos) => {
    if(('ruta_inicial' in campos) && ('cod_usuario' in campos) && campos.cod_usuario !='' && ('usuario' in campos) && campos.usuario !='' && ('cod_estado' in campos) && campos.cod_estado !='' && ('cod_cambio_pass' in campos) && campos.cod_cambio_pass !=''){
        
        var usuario_actualiza = (campos.usuario.toLowerCase()).trim();
        console.log(usuario_actualiza);

        try {            
            let resupdate = await azureSqlClient("USUARIO")
            .where('USUARIO_ID', `${campos.cod_usuario}`)
             .update({
                 USUARIO_CORREO          : usuario_actualiza,                 
                 ESTADO_ID               : campos.cod_estado,
                 USUARIO_CAMBIO_PASSWORD : campos.cod_cambio_pass,
                 USUARIO_RUTAINICIAL     : campos.ruta_inicial,
                 ORACLE_ID               : campos.cod_cropa,
                 USUARIO_FECHA_BAJA      : 'cod_estado' in campos ? (campos.cod_estado ==66 || campos.cod_estado ==69 ? await cropa_fecha_hora_actual() : null) : null
             }).then(async () => {
                 console.log('Usuario actualizado ID:' , campos.cod_usuario.toString());
                 return {'success' : true, 
                        "cod_mensaje" : 1031,
                         'mensaje' : 'Usuario actualizado correctamente' ,
                         'cod_usuario' : campos.cod_usuario.toString()};   
             }).catch((e) => {
                console_log(e.toString());                    
                return {"success" : false, "cod_mensaje" : 1032,"error" : e.toString()};
            }
            );
            
            return resupdate;
                     
        } catch (error) {
            return {'success' : false, 
                'mensaje' : error.toString()};                        
        }  
    }else{
        return {'success' : false, "cod_mensaje" : 1033,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.actualizausuariopass = async (campos) => {
    if(('cod_usuario' in campos) && campos.cod_usuario !='' && ('pass' in campos) && campos.pass !=''){
        try {
            //Cambiar de base64 a string 
            let valorString_pass = await convertirdeBase64aString(campos.pass);
            //Encriptar pass
            var pass_shah = await encriptarPassword(valorString_pass);
            let resupdate = await azureSqlClient("USUARIO")
            .where('USUARIO_ID', `${campos.cod_usuario}`)
             .update({                 
                 USUARIO_PASSWORD           : pass_shah.toString(),
                 USUARIO_CAMBIO_PASSWORD    : 9,
             }).then(async () => {
                 console_log('Usuario actualizado ID:' , campos.cod_usuario.toString());
                 return {'success' : true, 
                    "cod_mensaje" : 1031,
                         'mensaje' : 'Usuario actualizado correctamente' ,
                         'cod_usuario' : campos.cod_usuario.toString()};   
             }).catch((e) => {
                console_log(e.toString());                    
                return {"success" : false,"cod_mensaje" : 1032, "error" : e.toString()};
            }
            );         
            return resupdate;
                     
        } catch (error) {
            return {'success' : false, 
                "cod_mensaje" : 1032,
                'mensaje' : error.toString()};                        
        }  
    }else{
        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

async function convertirdeBase64aString(valor){
    const base64String = valor; // Ejemplo de una cadena Base64

    // Crear un Buffer a partir de la cadena Base64
    const buffer = Buffer.from(base64String, 'base64');

    // Convertir el Buffer a una cadena de texto
    const textString = buffer.toString('utf8'); // Puedes cambiar 'utf8' por otro encoding si es necesario
    //console_log(textString);
    return textString;
}

module.exports.convertirStringaBase64 = async (campos) =>{
    const textString = campos.valorcom;

    // Convertir la cadena a un Buffer
    const buffer = Buffer.from(textString);

    // Convertir el Buffer a una cadena Base64
    const base64String = buffer.toString('base64');

    console.log(base64String.toString()); 
    return {success: true, base64: base64String.toString()} ;
}

async function encriptarPassword(password) {   
    const saltRounds = 10; // Ajustar el número de rondas
    const hash = await bcrypt.hash(password, saltRounds);
    console.log(hash.toString());
    return hash;
}

async function comparaPassword(password, passdb) { 
    return await bcrypt.compare(password, passdb);
}

module.exports.notificarcambioPassword = async (campos) => {
    if(('usuario' in campos)){
        try {
            var usuario_actualiza = (campos.usuario.toLowerCase()).trim();
            if (limiteResetPassword.bloqueado(usuario_actualiza)) return DEMASIADOS_INTENTOS;
            limiteResetPassword.registrar(usuario_actualiza);
            console.log(usuario_actualiza);
            const $getusuario = await azureSqlClient({U:"USUARIO"})
                    .where('U.USUARIO_CORREO',`${usuario_actualiza}`)                    
                    .first();
            if($getusuario){                
                var token_res = await generaTokenRestaPassUsuario($getusuario);    
                let json_datos = {
                    cod_usuario : $getusuario.USUARIO_ID,
                    usuario_email : $getusuario.USUARIO_CORREO,
                    token_rest : token_res,
                    // Siempre el front de este ambiente: el origen que manda el cliente no es de fiar.
                    url_res_app : process.env.URL_FRONT
                };
                
                let enviar_notificacion = await notifcarPasswordCambio(json_datos);
                //console_log(enviar_notificacion);
                if(('messageId' in enviar_notificacion)){
                    console_log('Envia correo para restablecer correctamente');
                    return {'success' : true, 'cod_mensaje' : 1022 ,'mensaje': 'Notificacion enviada, verifique su bandeja y siga los pasos.'}
                }else{
                    return {'success' : false, 'cod_mensaje' : 1023 , 'mesaje' : 'No fue posible restablecer, intenta luego'};
                }            
            }else{
                return {'success' : false, 'cod_mensaje' : 1021 , 'mensaje' : 'Correo no valido, verifique'};
            }
                     
        } catch (error) {
            return {'success' : false, 
                'mensaje' : error.toString()};                        
        }  
    }else{
        return {'success' : false, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.restablecerPassword = async (campos) => {
    if(('token_pass_res' in campos) && campos.token !='' && ('pass_nuevo' in campos) && campos.pass_nuevo !=''){
        let recupera_data_token = await extraerdatosToken(campos.token_pass_res);
        if(recupera_data_token != null){
            let cod_usuario = recupera_data_token.cod_usuario;
            console_log(cod_usuario);
            try {
                //Cambiar de base64 a string 
            let valorString_pass = await convertirdeBase64aString(campos.pass_nuevo);
                var pass_shah = await encriptarPassword(valorString_pass);
                let resupdate = await azureSqlClient("USUARIO")
                .where('USUARIO_ID', `${cod_usuario}`)
                 .update({                 
                     USUARIO_PASSWORD           : pass_shah.toString(),
                     USUARIO_CAMBIO_PASSWORD    : 8
                 }).then(async () => {
                     console.log('Usuario actualizado ID:' , cod_usuario.toString());
                     // Quien demuestra acceso al correo recupera el login aunque
                     // alguien haya agotado sus intentos fallidos.
                     limiteLogin.limpiar(recupera_data_token.usuario);
                     return {'success' : true, 
                            "cod_mensaje" : 1031,
                             'mensaje' : 'Usuario actualizado correctamente' ,
                             'cod_usuario' : cod_usuario.toString()};   
                 });            
                return resupdate;
                         
            } catch (error) {
                return {'success' : false, 
                    "cod_mensaje" : 1032,
                    'mensaje' : error.toString()};                        
            }  
    
        }else{
            return {'success' : false,"cod_mensaje" : 1003, 'mensaje' : 'Token invalido, solicite uno nuevo'};     
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1033, 'mensaje' : 'Faltan parametros, valide'};
    }
}

function generaTokenUsuario(user) {
  const payload = { cod_usuario: user.USUARIO_ID };
  const token = jwt.sign(payload, process.env.CLAVE_CREA_TOKEN, { expiresIn: '12h' });
  return token;
}

// El token de reset se firma con la misma clave que el de sesión. `proposito`
// los distingue: sin él, un token de sesión (12 h) servía para cambiar la
// contraseña en /procesar-cambio-pass sin conocer la actual, y el de reset
// (5 min) se aceptaba como sesión en authenticateToken.
const PROPOSITO_RESET = 'reset_password';

function generaTokenRestaPassUsuario(user) {
    const payload = { cod_usuario: user.USUARIO_ID, usuario : user.USUARIO_CORREO, proposito: PROPOSITO_RESET };
    const token = jwt.sign(payload, process.env.CLAVE_CREA_TOKEN, { expiresIn: '5m' });
    return token;
  }

/** Datos del token de reset, o null si es inválido, expiró o no es de reset. */
async function extraerdatosToken(token){
    try {
        const decoded = await jwt.verify(token, process.env.CLAVE_CREA_TOKEN);
        if(decoded?.proposito === PROPOSITO_RESET && 'cod_usuario' in decoded){
            return decoded;
        }
        return null;
    } catch (error) {
        return null
    }
}

module.exports.validaVersionApp = async (campos) => {
    let appversion = await azureSqlClient({V:"VERSION_APP"})
                    .where('V.APP_ESTADO',1)
                    .first();
    if(appversion){
        return {'success' : true,"cod_mensaje" : 1061, 'version_app' : appversion.APP_VERSION, 'mensaje' :' version de app activa'};
    }else{    
        return {'success' : false,"cod_mensaje" : 1062, 'mensaje' : 'No se encuentra una version disponible, intente luego'};
    }
}

