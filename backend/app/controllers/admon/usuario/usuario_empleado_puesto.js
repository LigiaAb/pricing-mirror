
module.exports.getdataempleadoPuesto = async (campos) => {
const estructuraConsulta = azureSqlClient({UE:"USUARIO_EMPLEADO_PUESTO"})
    .leftJoin({ E: "EMPLEADO" }, function () {
        this.on( 'E.EMPLEADO_ID', '=', 'UE.EMPLEADO_ID');
    })
    .leftJoin({ U: "USUARIO" }, function () {
        this.on( 'U.USUARIO_ID', '=', 'UE.USUARIO_ID');
    })
    .leftJoin({ P: "PUESTO" }, function () {
        this.on( 'P.PUESTO_ID', '=', 'UE.PUESTO_ID');
    })
    .leftJoin({ EM: "EMPRESA" }, function () {
        this.on( 'EM.EMPRESA_ID', '=', 'P.EMPRESA_ID');
    })
    .leftJoin({ CC: "CENTRO_COSTO" }, function () {
        this.on( 'CC.CENCOS_ID', '=', 'P.CENCOS_ID');
    })
    .leftJoin({ ES: "ESTADO" }, function () {
        this.on( 'ES.ESTADO_ID', '=', 'UE.ESTADO_ID');
    });
    if(('cod_empleado' in campos)){
        estructuraConsulta.where('UE.EMPLEADO_ID',`${campos.cod_empleado}`);        
    }
    if(('cod_usuario' in campos)){                
        estructuraConsulta.where('UE.USUARIO_ID',`${campos.cod_usuario}`);
    }
    if(('cod_cc' in campos)){                
        estructuraConsulta.where('P.CENCOS_ID',`${campos.cod_cc}`);
    }
    if(('cod_empresa' in campos)){                
        estructuraConsulta.where('P.EMPRESA_ID',`${campos.cod_empresa}`);
    }
    if(('cod_puesto' in campos)){                
        estructuraConsulta.where('P.PUESTO_ID',`${campos.cod_puesto}`);
    }

    if(('cod_estado_puesto' in campos)){                
        estructuraConsulta.where('P.ESTADO_ID',`${campos.cod_cc}`);
    } else {
        estructuraConsulta.where('P.ESTADO_ID', 1);
    }
    if(('cod_estado_empleado' in campos)){                
        estructuraConsulta.where('E.ESTADO_ID',`${campos.cod_empresa}`);
    } else {
        estructuraConsulta.where('E.ESTADO_ID',1);
    }
    if(('cod_estado_usuario' in campos)){                
        estructuraConsulta.where('U.ESTADO_ID',`${campos.cod_puesto}`);
    } else {
        estructuraConsulta.where('U.ESTADO_ID',1);
    }

    const consulta = await estructuraConsulta.select(
        "UE.PUESTO_ID AS COD_PUESTO",
        "UE.EMPLEADO_ID AS COD_EMPLEADO",
        "E.EMPLEADO_NOMBRES AS NOM_EMPLEADO",
        "E.EMPLEADO_APELLIDOS AS APELLIDO_EMP",
        "E.EMPLEADO_SEXO AS SEXO_EMP", 
        "E.EMPLEADO_DPI AS DPI_EMP",
        "UE.USUARIO_ID AS COD_USUARIO",
        "U.USUARIO_CORREO AS USUARIO",                    
        "UE.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
        "P.PUESTO_DESCRIPCION AS PUESTO_DESC",
        "P.EMPRESA_ID AS COD_EMP",
        "P.CENCOS_ID AS COD_CC",
        "EM.EMPRESA_NOMBRE AS NOMBRE_EMP",
        "CC.CENCOD_NOMBRE AS NOMBRE_CC",
        "UE.USUEMPPUE_DEFAULT");
    return consulta;
}

module.exports.creaUsuarioEmpleadoPuesto = async (campos) => {
    if(('cod_empleado' in campos) && ('cod_usuario' in campos) 
        && ('cod_puesto' in campos)  && ('cod_estado' in campos)  
        && campos.cod_empleado!='' && campos.cod_puesto!='' 
        && campos.cod_usuario!='' && ('usuemppue_default' in campos)){
                try {
                   let resinsert = await azureSqlClient("USUARIO_EMPLEADO_PUESTO")
                    .insert({
                        EMPLEADO_ID             : campos.cod_empleado,
                        USUARIO_ID              : campos.cod_usuario,
                        PUESTO_ID               : campos.cod_puesto,
                        ESTADO_ID               : campos.cod_estado,
                        USUEMPPUE_DEFAULT       : campos.usuemppue_default,
                        USUEMPPUE_FECHA_INGRESO : await cropa_fecha_hora_actual(),
                    }).then(async () => {
                        console.log('Empleado y usuario relacionado correctamente' , campos.cod_empleado);
                        return {'success' : true,
                                "cod_mensaje" : 1041,
                                'mensaje' : 'Empleado y usuario relacionado correctamente' ,
                                'cod_empleado' : campos.cod_empleado};
                    }).catch((e) => {
                        console_log(e.toString());                    
                        return {"success" : false,"cod_mensaje" : 1042, "error" : e.toString()};
                    }
                    );
                    return resinsert;
                    
                } catch (error) {
                    return {'success' : false,
                        'mensaje' : error};
                }
    }else{
        return {'success' : false, "cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.actulizaUsuarioEmpleadoPuesto = async (campos) => {
    if(('cod_empleado' in campos) && ('cod_usuario' in campos) && 
        ('cod_puesto' in campos)  && ('cod_estado' in campos) 
        && campos.cod_empleado!='' && campos.cod_puesto!=''
        && campos.cod_usuario!='' && ('usuemppue_default' in campos)){            
                try {
                   let resinsert = await azureSqlClient("USUARIO_EMPLEADO_PUESTO")
                   .where({
                        EMPLEADO_ID             : campos.cod_empleado,
                        USUARIO_ID              : campos.cod_usuario,
                        PUESTO_ID               : campos.cod_puesto,
                   })
                    .update({
                        USUEMPPUE_DEFAULT       : campos.usuemppue_default,
                        ESTADO_ID               : campos.cod_estado,                        
                    }).then(async () => {
                        console.log('Empleado y usuario actualizado correctamente' , campos.cod_empleado);
                        return {'success' : true,
                                "cod_mensaje" : 1031,
                                'mensaje' : 'Empleado y usuario actualizado correctamente' ,
                                'cod_empleado' : campos.cod_empleado};
                    }).catch((e) => {
                        console_log(e.toString());                    
                        return {"success" : false,"cod_mensaje" : 1032, "error" : e.toString()};
                    }
                    );
                    return resinsert;
                    
                } catch (error) {
                    return {'success' : false,
                        'mensaje' : error};
                }
    }else{
        return {'success' : false, "cod_mensaje" : 1033, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminaUsuarioEmpleadoPuesto = async (campos) => {
    if(('cod_empleado' in campos) && ('cod_usuario' in campos) && ('cod_puesto' in campos) && campos.cod_empleado!='' && campos.cod_puesto!='' && campos.cod_usuario!=''){
                try {
                   let resinsert = await azureSqlClient("USUARIO_EMPLEADO_PUESTO")
                   .where({
                        EMPLEADO_ID             : campos.cod_empleado,
                        USUARIO_ID              : campos.cod_usuario,
                        PUESTO_ID               : campos.cod_puesto,
                   })
                    .del()
                    .then(async () => {
                        console.log('Empleado y usuario eliminado correctamente' , campos.cod_empleado);
                        return {'success' : true,
                                "cod_mensaje" : 1051,
                                'mensaje' : 'Empleado y usuario eliminado correctamente' ,
                                'cod_empleado' : campos.cod_empleado};
                    }).catch((e) => {
                        console_log(e.toString());                    
                        return {"success" : false,"cod_mensaje" : 1052, "error" : e.toString()};
                    }
                    );
                    return resinsert;
                    
                } catch (error) {
                    return {'success' : false,
                        'mensaje' : error};
                }
    }else{
        return {'success' : false, "cod_mensaje" : 1053, 'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

/**
 * obtener_nivel_puesto: nivel del puesto del usuario en sesión (operador, jefe o gerente)
 * para la empresa y el centro de costo actuales. La usa Embarques v2 / General
 * (`v2/general/hooks/use-nivel-puesto.ts`) como segundo nivel de permisos, encima de las
 * acciones permite-operaciones / permite-bodega / permite-combex.
 *
 * Relación: USUARIO_EMPLEADO_PUESTO (USUARIO_ID, PUESTO_ID) → PUESTO (EMPRESA_ID, CENCOS_ID,
 * ESTADO_ID, TIPO_PUESTO_ID). TIPO_PUESTO_ID (tabla TIPO, TIPO_TABLA = 'PUESTO'):
 * 419 OPERADOR, 420 JEFE, 421 GERENTE.
 *
 * Parámetros: cod_empresa y cod_cc (requeridos); el usuario sale del token (req.user).
 * Respuesta: una fila { COD_TIPO_PUESTO } con el nivel más alto de sus puestos activos de esa
 * empresa y centro de costo, o COD_TIPO_PUESTO null si no tiene ninguno.
 */

/** TIPO_PUESTO_ID de menor a mayor nivel. */
const TIPOS_PUESTO_POR_NIVEL = [419, 420, 421];

/** ESTADO_ID activo de PUESTO. */
const ESTADO_PUESTO_ACTIVO = 1;

module.exports.obtener_nivel_puesto = async (campos, usuario) => {
  if (!usuario?.USUARIO_ID || !campos?.cod_empresa || !campos?.cod_cc)
    return { success: false, cod_mensaje: 1043, mensaje: "faltan parametros requeridos, verifique" };

  try {
    const puestos = await azureSqlClient({ UEP: "USUARIO_EMPLEADO_PUESTO" })
      .join({ P: "PUESTO" }, "P.PUESTO_ID", "UEP.PUESTO_ID")
      .where("UEP.USUARIO_ID", `${usuario.USUARIO_ID}`)
      .where("P.EMPRESA_ID", `${campos.cod_empresa}`)
      .where("P.CENCOS_ID", `${campos.cod_cc}`)
      .where("P.ESTADO_ID", ESTADO_PUESTO_ACTIVO)
      .whereIn("P.TIPO_PUESTO_ID", TIPOS_PUESTO_POR_NIVEL)
      .distinct("P.TIPO_PUESTO_ID");

    const nivel = Math.max(
      -1,
      ...puestos.map((puesto) => TIPOS_PUESTO_POR_NIVEL.indexOf(Number(puesto.TIPO_PUESTO_ID))),
    );

    return [{ COD_TIPO_PUESTO: nivel < 0 ? null : TIPOS_PUESTO_POR_NIVEL[nivel] }];
  } catch (error) {
    return { success: false, error: error.toString() };
  }
};
