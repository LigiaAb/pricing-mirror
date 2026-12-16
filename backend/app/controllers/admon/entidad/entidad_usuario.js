const { insertarUsuario } = require("../usuario/usuarios");

module.exports.lista_entidad_usuario = async(campos) => {
    try {
        const estructuraConsulta = azureSqlClient({UXCR: "USUARIO_X_CLIENTE_ROL"})
        .leftJoin({U: "USUARIO"}, function() {
            this.on('U.USUARIO_ID', '=', 'UXCR.USUARIO_ID')
        })
        .leftJoin({R:"ROL"}, function() {
            this.on('R.ROL_ID','=','UXCR.ROL_ID')
        })
        .leftJoin({E:"ENTIDAD"}, function(){
            this.on('E.ENTIDAD_ID','=','UXCR.ENTIDAD_ID')
        })

        if(('entidad_id' in campos)){
            estructuraConsulta.where('E.ENTIDAD_ID',`${campos.entidad_id}`)
        }
        // WMS-HN: clientes del usuario conectado (cada usuario recibe solo sus filas).
        if(('cod_usuario' in campos)){
            estructuraConsulta.where('UXCR.USUARIO_ID',`${campos.cod_usuario}`)
        }

        const data = await estructuraConsulta.select(
            "UXCR.*",
            "R.ROL_DESCRIPCION AS ROL_DESC",
            "E.ENTIDAD_NOMBRE"
        )

        return data;
       } catch (error) {
        return {'success': false, 'error': error.toString()};      
    }
}

module.exports.insertar_entidad_usuario = async(campos) => {
    if(('cod_tipo' in campos) && ('entidad_id' in campos) && ('emp_id' in campos) &&
        ('cencos_id' in campos) && ('correo' in campos) && ('contrasena' in campos)
    ){
        try {

        // let valorString_pass = await convertirStringaBase64(campos.contrasena);


            const nuevoUsuario = await insertarUsuario({
                usuario: campos.correo,
                pass: campos.contrasena,
                ruta_inicial: null,
                cod_estado: 1,
                cod_cambio_pass: 8,
                tipo_id: 413
            });

            if(!nuevoUsuario.success){
                return nuevoUsuario;
            }

            const rolCliente = await azureSqlClient("ROL")
            .where("ROL_DESCRIPCION", "CLIENTE")
            .first();

            if(!rolCliente){
                return {'success': false, 'cod_mensaje': 1045, 'mensaje': 'No se encontro el rol CLIENTE, consulta con IT'};
            }

            let reinsert = await azureSqlClient("USUARIO_X_CLIENTE_ROL")
            .insert({
                TIPO_ID: campos.cod_tipo,
                ENTIDAD_ID: campos.entidad_id,
                EMPRESA_ID: campos.emp_id,
                CENCOS_ID: campos.cencos_id,
                CORREO: campos.correo,
                USUARIO_ID: nuevoUsuario.cod_usuario,
                ROL_ID: rolCliente.ROL_ID,
                CONTRASENA: campos.contrasena
            })
            .returning('ENTIDADUSUCLIROL_ID')
            .then((key) => {
                console.log('Nuevo USUARIO_X_CLIENTE_ROL creado:', key[0]['ENTIDADUSUCLIROL_ID']);
                return {
                    'success': true,
                    'cod_mensaje': 1041,
                    'mensaje': 'Usuario de entidad creado correctamente',
                    'cod_usuario': nuevoUsuario.cod_usuario,
                    'entidadusuclirol_id': key[0]['ENTIDADUSUCLIROL_ID'].toString()
                };
            }).catch((e) => {
                console_log(e.toString());
                return {'success': false, 'cod_mensaje': 1042, 'error': e.toString()};
            });

            return reinsert;

        } catch (error) {
            return {'success': false, 'cod_mensaje': 1043, 'error': error.toString()};
        }
    }else{
        return {'success': false, 'cod_mensaje': 1044, 'mensaje': 'Faltan parametros requeridos, verifique'};
    }
}


module.exports.lista_usuario_puesto_cliente = async(campos) => {
    try {
        const estructuraConsulta = azureSqlClient({UPC:"USUARIO_PUESTO_CLIENTE"})
            .leftJoin({UCR:"USUARIO_X_CLIENTE_ROL"}, function(){
                this.on('UCR.ENTIDADUSUCLIROL_ID','=','UPC.ENTIDADUSUCLIROL_ID')
            })
            .leftJoin({U:"USUARIO"}, function(){
                this.on('U.USUARIO_ID','=','UPC.USUARIO_ID')
            })
            .leftJoin({P:"PUESTO"}, function(){
                this.on('P.PUESTO_ID','=','UPC.PUESTO_ID')
            })

            const data = await estructuraConsulta.select(
                "UPC.*",
                "UCR.CORREO",
                // "UCR.CONTRASENA"
                "UCR.ROL_ID",
                "P.PUESTO_DESCRIPCION",
                "P.EMPRESA_ID",
                "P.CENCOS_ID"
            )

            return {
                success: true,
                data: data
            }

    } catch (error) {
        return {'success': false, 'error': error.toString()};
    }
}

module.exports.insertar_usuario_puesto_cliente = async(campos) => {
    if(('cod_puesto' in campos) && ('entidadrol_id' in campos)){

        try {
            const fila_entidad_rol = await azureSqlClient({UXCR:"USUARIO_X_CLIENTE_ROL"})
                                            .where("UXCR.ENTIDADUSUCLIROL_ID ", campos.entidadrol_id)
                                            .first()
            campos.usuario = fila_entidad_rol.USUARIO_ID
            campos.entidad_id = fila_entidad_rol.ENTIDAD_ID

            console.log("fila usuario x rol", fila_entidad_rol)

            const fila_usuario = await azureSqlClient({U:"USUARIO"})
                                        .where("U.USUARIO_ID", campos.usuario)
                                        .first();
            campos.tipo = fila_usuario.TIPO_ID
            console.log("fila ususario", fila_usuario)

            const fila_puesto = await azureSqlClient({P: "PUESTO"})
                                        .where("P.PUESTO_ID", campos.cod_puesto)
                                        .first()
            campos.puesto = fila_puesto.PUESTO_ID

            let reinsert = await azureSqlClient("USUARIO_PUESTO_CLIENTE")
            .insert({
                ENTIDADUSUCLIROL_ID: campos.entidadrol_id,
                USUARIO_ID: campos.usuario,
                PUESTO_ID: campos.puesto,
                CLIENTE_ID: campos.entidad_id,
                SUBCODIGO_CLI: null
            })
            .returning('USUARIOXPUESTOXCLIENTE_ID')
            .then((key) => {
                console.log('Nuevo USUARIO_PUESTO_CLIENTE creado:', key[0]['USUARIOXPUESTOXCLIENTE_ID']);
                return {
                    'success': true,
                    'cod_mensaje': 1041,
                    'mensaje': 'Usuario por puesto y cliente creado correctamente',
                    'usuarioxpuestoxcliente_id': key[0]['USUARIOXPUESTOXCLIENTE_ID'].toString()
                };
            }).catch((e) => {
                console_log(e.toString());
                return {'success': false, 'cod_mensaje': 1042, 'error': e.toString()};
            });

            return reinsert;


        } catch (error) {
        return {'success': false, 'error': error.toString()};
            
        }

    }
}