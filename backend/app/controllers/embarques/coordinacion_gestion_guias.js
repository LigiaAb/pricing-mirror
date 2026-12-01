const { getlista_cotizacion_cabecera } = require("../../cotizaciones/cotizacion_cabecera");
const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const { insertar_bitacora_coordinacion } = require("./bitacora_coordinacion");

module.exports.listar_correlativos_guias = async(campos) => {
    try {
        const estructuraConsulta = azureSqlClient({CORR:"CORRELATIVO"})
        .leftJoin({ E: "EMPRESA" }, function () {
            this.on( 'E.EMPRESA_ID', '=', 'CORR.EMPRESA_ID');
        })
        .leftJoin({ CC: "CENTRO_COSTO" }, function () {
            this.on( 'CC.CENCOS_ID', '=', 'CORR.CENCOS_ID');
        })
        .leftJoin({ TI: "TIPO" }, function () {
            this.on( 'TI.TIPO_ID', '=', 'CORR.TIPO_ID');
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on( 'ES.ESTADO_ID', '=', 'CORR.ESTADO_ID');
        })
        .leftJoin({ EN: "ENTIDAD" }, function () {
            this.on( 'EN.ENTIDAD_ID', '=', 'CORR.ENTIDAD_ID');
        })

        estructuraConsulta.where("CORR.CORRELATIVO_TABLA", "CORRELATIVO_GUIA_COOR");

        if('cod_cc' in campos && 'cod_empresa' in campos){
            estructuraConsulta.where("CORR.CENCOS_ID", campos.cod_cc);
            estructuraConsulta.where("CORR.EMPRESA_ID", campos.cod_empresa);
        }

        if('correlativo_id' in campos){
            estructuraConsulta.where("CORR.CORRELATIVO_ID", campos.correlativo_id);
        }

        if(('cod_tipo' in campos) && campos.cod_tipo !=''){
            estructuraConsulta.where('CORR.TIPO_ID',`${campos.cod_tipo}`)
        }

        const data = await estructuraConsulta.select(
            "CORR.CORRELATIVO_ID",
            "CORR.CORRELATIVO_TABLA",
            "CORR.CORRELATIVO_CODIGO",
            "CORR.CORRELATIVO_ACTUAL",
            "CORR.CORRELATIVO_INICIAL",
            "CORR.CORRELATIVO_FINAL",
            "CORR.CORRELATIVO_FECHA",
            "CORR.CORRELATIVO_SERIE",
            "CORR.CENCOS_ID",
            "CORR.EMPRESA_ID",
            "E.EMPRESA_NOMBRE",
            "CC.CENCOD_NOMBRE",
            "CORR.TIPO_ID",
            "TI.TIPO_DESCRIPCION",
            "CORR.ESTADO_ID",
            "ES.ESTADO_DESCRIPCION",
            "CORR.CORRELATIVO_FECHA_VENCIMIENTO",
            "CORR.ENTIDAD_ID",
            "EN.ENTIDAD_NOMBRE",
            "CORR.REPLICAR_ANUAL",
            "CORR.CANTIDAD_SALTO"
        );

        return {
            success : true,
            data  : data
        };

    } catch (error) {
        return {
            success : false,
            mensaje : "Se ha presentado un error en la consulta, consulta con IT",
            error: error.toString()
        }
    }
}

module.exports.listar_detalle_correlativo_guia = async (campos) => {
    if('correlativo_id' in campos){
        try {            
            const estructuraConsulta = azureSqlClient({CORRD:"COORDINACION_GUIA_DETALLE"})
                .leftJoin({ ES: "ESTADO" }, function () {
                    this.on( 'ES.ESTADO_ID', '=', 'CORRD.ESTADO_ID');
                })
        
            if('correlativo_id' in campos){
                estructuraConsulta.where("CORRD.CORRELATIVO_ID", campos.correlativo_id);                
            }   
        
            const data = await estructuraConsulta.select(
                    "CORRD.DET_CORRELATIVO_GUIA_ID",
                    "CORRD.CORRELATIVO_ID",
                    "CORRD.CORRELATIVO_GUIA",
                    "CORRD.ESTADO_ID",
                    "ES.ESTADO_DESCRIPCION",
                    "CORRD.FECHA_REGISTRO",
                    "CORRD.GUIA_ASIGNADA_ID"
                );
            
            if(data.length>0){
                return{
                    success : true,
                    data  : data
                };
            }else{
                return {
                    success : false,
                    mensaje : "Correlativo sin detalle, es posible que sea interno el que consulta",
                };
            }
        } catch (error) {
            return {
                success : false,
                mensaje : "Se ha presentado un error en la consulta, consulta con IT",
                error: error.toString()
            };
        }
    }else{
        return {
                success : false,
                mensaje : "Faltan parametros, revisa tu documentacion",                
            };
    }
}

//ES
//2025-10-28
//CREAR CORRELATIVOS GUIAS
//El servicio permite crear en la cabecera de guias,
//aquellas que pueden o no tener un correlativo o secuencia
//buscando ser escalable en la creacion de los mismmos.
//Se habilitan los tipos aere, maritimo y terrestre
module.exports.crear_correlativo_guias_x_criterio = async (campos) => {
    if('ref_tipo_secuencia' in campos &&
        'cod_entidad' in campos &&        
        'cod_cc' in campos &&
        'cod_empresa' in campos
    ){
        //buscar el correlativo en cod_tip que le corresponde
        const fila_tipo = await azureSqlClient("TIPO")
                        .where("TIPO_TABLA", "CORRELATIVO_GUIA")
                        .where("TIPO_DESCRIPCION", campos.ref_tipo_secuencia)
                        .first();

        if(!fila_tipo) return { success : false , cod_mensaje : 1048, mensaje : "No fue localizado el tipo enviado, revisa los disponibles"};

        const cod_tipo = fila_tipo.TIPO_ID;
        const desc_cod_tipo = campos.ref_tipo_secuencia;


        //El Switch permite identificar que camino tomar; si se debe de crear
        //unicamente la cabecera, o en su defecto el detalle.
        switch (desc_cod_tipo) {
            case 'HAWB':
            case 'HBL':
            case 'HCP':
                console_log("ingresa en el case", desc_cod_tipo);
                // aquellos correlativos que son secuenciales (indica la cantidad de aumento)
                if( 'titulo_guia' in campos &&
                    'correlativo_inicial' in campos &&
                    'correlativo_final' in campos &&
                    'correlativo_serie' in campos &&
                    'cantidad_saltos' in campos &&
                    'fecha_vence' in campos && //YYYY-MM-DD
                    'aplica_replica_anual' in campos
                ){
                    //agregar estado

                    //Insertar en cabecera guias
                    const fila_inserta = {
                        CORRELATIVO_TABLA : 'CORRELATIVO_GUIA_COOR',
                        CORRELATIVO_CODIGO : campos.titulo_guia,
                        TIPO_ID : cod_tipo,
                        ENTIDAD_ID : null,
                        CORRELATIVO_SERIE : campos.correlativo_serie,
                        CORRELATIVO_ACTUAL : campos.correlativo_actual,
                        CORRELATIVO_INICIAL : campos.correlativo_inicial,
                        CORRELATIVO_FINAL : campos.correlativo_final,
                        CANTIDAD_SALTO : campos.cantidad_saltos,
                        CENCOS_ID : campos.cod_cc,
                        EMPRESA_ID : campos.cod_empresa,
                        ESTADO_ID : 1,
                        CORRELATIVO_FECHA : await cropa_fecha_hora_actual(),
                        CORRELATIVO_FECHA_VENCIMIENTO :  campos.fecha_vence,
                        REPLICAR_ANUAL : campos.aplica_replica_anual
                    };

                    //validar si ya existe un correlativo con esos datos
                    const busqueda_fila_corr = await azureSqlClient("CORRELATIVO")
                                    .where({
                                        CORRELATIVO_TABLA : 'CORRELATIVO_GUIA_COOR',
                                        CORRELATIVO_CODIGO : campos.titulo_guia,
                                        TIPO_ID : cod_tipo,                                        
                                        CORRELATIVO_SERIE : campos.correlativo_serie,
                                        // CORRELATIVO_INICIAL : campos.correlativo_inicial,
                                        // CORRELATIVO_FINAL : campos.correlativo_final,
                                        // CANTIDAD_SALTO : campos.cantidad_saltos,
                                        CENCOS_ID : campos.cod_cc,
                                        EMPRESA_ID : campos.cod_empresa,
                                    })
                                    .first();
                    if(busqueda_fila_corr){
                        return {
                            success : false,
                            cod_mensaje : 1048,
                            mensaje : "Ya existe un correlativo con esos datos, revisa " + desc_cod_tipo
                        };
                    }

                    const resultado_servicio_crea = await crea_correlativo_guia_cabecera(fila_inserta);

                    return resultado_servicio_crea;

                }else{
                    return {
                        success : false,
                        cod_mensaje : 1048,
                        mensaje : "Faltan parametros requeridos, para el tipo" + desc_cod_tipo
                    };
                }

                break;

            case 'MAWB':
            case 'MBL':
            case 'MCP':
            case 'MCP_POOL':
                console_log("ingresa en el case", desc_cod_tipo);
                //aquellos que pueden ser o no aleatorios
                
                //validar si aplica a secuencia o aleatorio
                if('cantidad_saltos' in campos && 
                    campos.cantidad_saltos != null && 
                    campos.cantidad_saltos > 0 && 
                    'correlativo_inicial' in campos &&
                    'correlativo_final' in campos &&
                    'fecha_vence' in campos
                ){
                    //crear cabecera
                    const fila_inserta = {
                        CORRELATIVO_TABLA : 'CORRELATIVO_GUIA_COOR',
                        CORRELATIVO_CODIGO : campos.titulo_guia,
                        TIPO_ID : cod_tipo,
                        ENTIDAD_ID : campos.cod_entidad,
                        CORRELATIVO_SERIE : campos.correlativo_serie,
                        CORRELATIVO_INICIAL : campos.correlativo_inicial,
                        CORRELATIVO_FINAL : campos.correlativo_final,
                        CORRELATIVO_ACTUAL : campos.correlativo_actual,
                        CANTIDAD_SALTO : campos.cantidad_saltos,
                        CENCOS_ID : campos.cod_cc,
                        EMPRESA_ID : campos.cod_empresa,
                        ESTADO_ID : 1,
                        CORRELATIVO_FECHA : await cropa_fecha_hora_actual(),
                        CORRELATIVO_FECHA_VENCIMIENTO :  campos.fecha_vence
                    };
                        
                    //validar si ya existe un correlativo con esos datos
                    const busqueda_fila_corr = await azureSqlClient("CORRELATIVO")
                                    .where({
                                        CORRELATIVO_TABLA : 'CORRELATIVO_GUIA_COOR',
                                        CORRELATIVO_CODIGO : campos.titulo_guia,
                                        TIPO_ID : cod_tipo,
                                        ENTIDAD_ID : campos.cod_entidad,
                                        CORRELATIVO_SERIE : campos.correlativo_serie,
                                        CORRELATIVO_INICIAL : campos.correlativo_inicial,
                                        CORRELATIVO_FINAL : campos.correlativo_final,
                                        CANTIDAD_SALTO : campos.cantidad_saltos,                                        
                                        CENCOS_ID : campos.cod_cc,
                                        EMPRESA_ID : campos.cod_empresa,
                                    })
                                    .first();
                    if(busqueda_fila_corr){
                        return {
                            success : false,
                            cod_mensaje : 1048,
                            mensaje : "Ya existe un correlativo con esos datos, revisa " + desc_cod_tipo
                        };
                    }

                    const resultado_servicio_crea = await crea_correlativo_guia_cabecera(fila_inserta);

                    if(resultado_servicio_crea.success){
                        //recupera id cabecera
                        const id_cabecera_guia = resultado_servicio_crea.correlativo_id;
                        //iterar para enviar a registrar el detalle de los correlativos
                        const val_inicial = parseInt(campos.correlativo_inicial);
                        const val_final = parseInt(campos.correlativo_final);
                        const cantidad_aumentea = parseInt(campos.cantidad_saltos);
                        const fila_estado = await azureSqlClient("ESTADO")
                                    .where("ESTADO_DESCRIPCION", "DISPONIBLE")
                                    .first();
                        let posicion_actual = val_inicial;
                        for (let index = val_inicial; index <= val_final; index +=cantidad_aumentea) {
                            //const element = val_inicial;
                            posicion_actual += cantidad_aumentea;
                            //registrar en detalle de guia correlativos
                            const fila_inserta_detalle = {
                                CORRELATIVO_ID : id_cabecera_guia,
                                CORRELATIVO_GUIA : posicion_actual,
                                ESTADO_ID : fila_estado.ESTADO_ID,
                                FECHA_REGISTRO : await cropa_fecha_hora_actual()
                            };
                            const resultaddo_detalle = await crea_guia_detalle(fila_inserta_detalle);
                            console_log("Resultado de crear detalle guia");
                            console_log(resultaddo_detalle);
                        }
                        console_log("finaliza iteracion para agregar guias");
                        return resultado_servicio_crea;
                    }else{
                        return {
                            success : false,
                            cod_mensaje : 1048,
                            mensaje : "No fue posible culminar el proceso, intenta luego" + desc_cod_tipo
                        };
                    }
                }else{
                    console_log("no aplica a secuencia se recibe lista de guias");
                    //no aplica a secuencia se recibe lista de datos
                    if('lista_guias' in campos && 
                        'titulo_guia' in campos && 
                        'correlativo_serie' in campos){
                        // estructura lista
                        // no_guia
                        // nomenclatura

                        if(campos.lista_guias.length>0){
                            const fila_inserta = {
                                CORRELATIVO_TABLA : 'CORRELATIVO_GUIA_COOR',
                                CORRELATIVO_CODIGO : campos.titulo_guia,
                                TIPO_ID : cod_tipo,
                                ENTIDAD_ID : campos.cod_entidad,
                                CORRELATIVO_SERIE : campos.correlativo_serie,
                                CORRELATIVO_FECHA : await cropa_fecha_hora_actual(),
                                ESTADO_ID : 1,
                                CENCOS_ID : campos.cod_cc,
                                EMPRESA_ID : campos.cod_empresa
                            };

                            //validar si ya existe un correlativo con esos datos
                            const busqueda_fila_corr = await azureSqlClient("CORRELATIVO")
                                            .where({
                                                CORRELATIVO_TABLA : 'CORRELATIVO_GUIA_COOR',
                                                CORRELATIVO_CODIGO : campos.titulo_guia,
                                                TIPO_ID : cod_tipo,
                                                ENTIDAD_ID : campos.cod_entidad,
                                                CORRELATIVO_SERIE : campos.correlativo_serie,                                                
                                                CENCOS_ID : campos.cod_cc,
                                                EMPRESA_ID : campos.cod_empresa,
                                            })
                                            .first();
                            if(busqueda_fila_corr){
                                return {
                                    success : false,
                                    cod_mensaje : 1048,
                                    mensaje : "Ya existe un correlativo con esos datos, revisa " + desc_cod_tipo
                                };
                            }

                            const resultado_servicio_crea = await crea_correlativo_guia_cabecera(fila_inserta);
    
                            if(resultado_servicio_crea.success){
                                const fila_estado = await azureSqlClient("ESTADO")
                                            .where("ESTADO_DESCRIPCION", "DISPONIBLE")
                                            .first();
                                const id_cabecera_guia = resultado_servicio_crea.correlativo_id;
                                let cantidad_almacendas = 0;
                                for (let index = 0; index < campos.lista_guias.length; index++) {
                                    const element = campos.lista_guias[index];
                                    //itera para insertar el detalle
                                     const fila_inserta_detalle = {
                                        CORRELATIVO_ID : id_cabecera_guia,
                                        CORRELATIVO_GUIA : element.no_guia,
                                        ESTADO_ID : fila_estado.ESTADO_ID,
                                        FECHA_REGISTRO : await cropa_fecha_hora_actual(),
    
                                    };
                                    
                                    const resultaddo_detalle = await crea_guia_detalle(fila_inserta_detalle);
                                    cantidad_almacendas =  resultaddo_detalle.success ? cantidad_almacendas+ 1 : cantidad_almacendas;
                                    console_log("Resultado de crear detalle guia");
                                    console_log(resultaddo_detalle);
                                }
                                
                                if(cantidad_almacendas==campos.lista_guias.length){
                                    return {
                                        'success' : true,
                                        "cod_mensaje" : 1041,
                                        'mensaje' : 'Nuevo correlativo creado correctamente con sus guias' ,
                                        'correlativo_id' : id_cabecera_guia
                                    };
                                }


                            }else{
                                return {
                                    success : false,
                                    cod_mensaje : 1048,
                                    mensaje : "No fue posible insertar, intenta luego" 
                                };
                            }
                        }else{
                            return {
                                success : false,
                                cod_mensaje : 1048,
                                mensaje : "Tu lista llega vacia, revisa antes enviar a crear"
                            }
                        }



                    }else{
                        return {
                            success : false,
                            cod_mensaje : 1048,
                            mensaje : "Debes de enviar la lista de guias y su titulo" 
                        };
                    }
                }

                
                break;
      
            default:
                return {
                    success : false,
                    cod_mensaje : 1048,
                    mensaje : "Debes de enviar una ref_tipo_secuencia valida, revisa el catalogo disponible"
                };
                break;
        }
    }else{
        return {
            success : false,
            cod_mensaje : 1048,
            mensaje : "Faltan parametros requeridos, verifica"
        };
    }
}

//ES
//2025-12-09
//ASIGNAR CORRELATIVO A DIFERENTES TIPOS DE GUIAS
//AEREO - MARITIMO - TERRESTRE
module.exports.asignar_guia_coordinacion = async  (campos) => {
    //parametros requeridos
    if('embarque_id' in campos &&
        'cod_file' in campos        
    ){
        console_log("Ingresa a asignar correlativo a coordinacion");

        //validar que embarque_id sea valido
        const fila_embarque = await consultar_existencia_fila_coordinacion(campos);

        if(fila_embarque){
            console_log("Localizado el embarque para asignacion de guia");
            console_log(fila_embarque);

            //validar si el embarque ya tiene una guia asignada
            const fila_guia_embarque = await consultar_existencia_fila_coordinacion_guia_asignada(campos);
            
            if(!fila_guia_embarque){
                console_log("Inicia la asignacion de de correlativo para la coordinacion", campos.embarque_id);
                //recuperar los parametros para validar la linea aerea
                const tipo_embarque = fila_embarque ? fila_embarque.TIPO_ID_EMBARQUE : undefined;
                const desc_tipo_emb = fila_embarque ? fila_embarque.TIPO_DESCRIPCION_EMBARQUE : undefined;
                
                if(fila_embarque.VERSION == null){
                    return {
                        success : false,
                        mensaje : "No tienes una version definida para la coordinacion, revisa"
                    };
                }
                const version_detalle = fila_embarque.VERSION;

                campos.version = version_detalle;
    
                console_log("Embarque", campos.embarque_id, "tipo" , tipo_embarque, '-', desc_tipo_emb);
    
                //Recuperar tipo de rubro y servicio que corresponde al embarque
                campos.tipo_embarque = tipo_embarque;
                const datos_cotizacion = await getlista_cotizacion_cabecera({cod_cotizacion_cabecera: fila_embarque.COTIZACIONCABECERA_ID})
                if(datos_cotizacion.length <= 0){
                    return {
                        success : false,
                        mensaje : `No tienes un rubro que corresponda a flete del tipo ${desc_tipo_emb}`
                    }
                }
    
                //Ya identificado el rubro del transporte, se obtiene el cod_entidad, se obtienen los parametros a utilizar
                let desc_servicio_coord = datos_cotizacion[0].TIPO_DESCRIPCION_SERVICIO;

                const cod_cc = fila_embarque.CENCOS_ID;
                const cod_emp = fila_embarque.EMPRESA_ID;
                const embarque_id = campos.embarque_id;
                const cod_file = campos.cod_file;
                const cod_entidad_coordinacion = fila_embarque.ENTIDAD_ID_CLI;
                const cod_entidad_shipper = fila_embarque.ENTIDAD_ID_SHIPPER;    
                let cod_cod_tip_corre = 0;
                let resultado_correlativo = undefined
    
                console_log("Inicia revision del tipo de embarque que se gestiona");
                //ingresa a revisar que tipo de coordinacion solicita guia
                switch (desc_tipo_emb){
                    case 'AEREO':
                        console_log("Es de tipo", desc_tipo_emb, desc_servicio_coord);

                        //confirma que sea el tipo de servicio que corresponda
                        let fila_cod_tipo_corre_guia = undefined;
                        switch (desc_servicio_coord) {
                            case 'CONSOLIDADO':
                                console_log("Es un embarque consolidado");
            
                                //interactua hasta el correlativo que corresponda                        
                                //recupera cod_tipo para el correlativo que corresponde
                                fila_cod_tipo_corre_guia = await recupera_cod_tipo_correlativo_guia("HAWB");
                                console_log("fila del tipo ", fila_cod_tipo_corre_guia);
    
                                //codigo para tipo de correlativo
                                cod_cod_tip_corre = fila_cod_tipo_corre_guia ? fila_cod_tipo_corre_guia.TIPO_ID : null;
    
                                //ya con el tipo identificado, recuperar el correlativo
                                resultado_correlativo = await recuperar_correlativo_guia_internos(
                                    cod_cod_tip_corre, 
                                    'CORRELATIVO_GUIA_COOR', 
                                    cod_cc, 
                                    cod_emp 
                                );
                                if(resultado_correlativo.success){
                                    //enviar a registrar guia en coordinacion y guia asignada
    
                                    //recuperar cod estado a coordinacion
                                    const desc_estado = 'ASIGNADA';
                                    const fila_estado_coord = await recupera_cod_estado_guia_coordinacion(desc_estado,"ESTADOS_GUIAS_COORDINACION");
    
                                    let cod_estado = 1;
                                    if(fila_estado_coord){
                                        cod_estado = fila_estado_coord.ESTADO_ID;
                                    }
    
                                    let json_crea = {
                                        DET_CORRELATIVO_GUIA_ID : null,
                                        EMBARQUE_ID : embarque_id,
                                        ID_FILE : cod_file,
                                        CORRELATIVO_GUIA : `${resultado_correlativo.serie}-${resultado_correlativo.num_correlativo}`,
                                        // ENTIDAD_ID_CURRIER : resultado_correlativo.cod_entida_currier,
                                        ENTIDAD_ID_CLIENTE : cod_entidad_coordinacion,                                        
                                        FECHA_ASIGNA : await cropa_fecha_hora_actual(),
                                        FECHA_UTILIZADA : await cropa_fecha_hora_actual(),
                                        USUARIO_ID_ASIGNA : global.usuario.USUARIO_ID,
                                        ESTADO_ID : cod_estado,
                                        TIPO_ID_GUIA : cod_cod_tip_corre.toString(),
                                    };
                                    console_log("json para insertar en guia asignada", json_crea);
                                    //return json_crea;
                                    const  resultaado_inserta_guia_coor = await registrar_guia_asignada_coordinacion(json_crea);
                                    
                                    if(resultaado_inserta_guia_coor.success){

                                        //actualizar estado a coordinacion cabecera
                                        const cambio_estado_coordinacion = await actualizar_estado_coordinacion_asigna_guia({
                                            embarque_id : embarque_id,
                                            cod_file : cod_file,
                                            guia_asignada :  resultaado_inserta_guia_coor.guia_asignada,
                                        });

                                        return {
                                            success : true,
                                            actualiza_estado_coordinacion : cambio_estado_coordinacion,
                                            mensaje : "Se ha asignado correctamente la guia",
                                            guia_asignada : resultaado_inserta_guia_coor.guia_asignada,
                                            cod_mensaje : 1031
                                        }
                                    }else{
                                        return resultaado_inserta_guia_coor;
                                    }                                    
    
                                }else{
                                    return resultado_correlativo
                                }
                                
                                break;
                            case 'DIRECTO':
                                //interactua hasta el correlativo que corresponda
                                //recupera cod_tipo para el correlativo que corresponde
                                fila_cod_tipo_corre_guia = await recupera_cod_tipo_correlativo_guia("HAWB");

                                cod_cod_tip_corre = fila_cod_tipo_corre_guia ? fila_cod_tipo_corre_guia.TIPO_ID : null;
    
                                //ya con el tipo identificado, recuperar el correlativo
                                resultado_correlativo = await recuperar_correlativo_guia_internos(
                                    cod_cod_tip_corre, 
                                    'CORRELATIVO_GUIA_COOR', 
                                    cod_cc, 
                                    cod_emp 
                                );

                                if(resultado_correlativo.success){
                                    
                                    const desc_estado = 'ASIGNADA';
                                    const fila_estado_coord = await recupera_cod_estado_guia_coordinacion(desc_estado, "ESTADOS_GUIAS_COORDINACION");
    
                                    let cod_estado = 1;
                                    if(fila_estado_coord){
                                        cod_estado = fila_estado_coord.ESTADO_ID;
                                    }
                                    
                                    const  resultaado_inserta_guia_coor = await registrar_guia_asignada_coordinacion(
                                        {
                                            // DET_CORRELATIVO_GUIA_ID : resultaado_inserta_guia_coor.det_corre_guia_id,
                                            EMBARQUE_ID : embarque_id,
                                            ID_FILE : cod_file,
                                            CORRELATIVO_GUIA : `${resultado_correlativo.serie}-${resultado_correlativo.num_correlativo}`,
                                            // ENTIDAD_ID_CURRIER : resultado_correlativo.cod_entida_currier,
                                            ENTIDAD_ID_CLIENTE : cod_entidad_coordinacion,                                        
                                            FECHA_ASIGNA : await cropa_fecha_hora_actual(),
                                            FECHA_UTILIZADA : await cropa_fecha_hora_actual(),
                                            USUARIO_ID_ASIGNA : global.usuario.USUARIO_ID,
                                            ESTADO_ID : cod_estado,
                                            TIPO_ID_GUIA : cod_cod_tip_corre,
                                        }
                                    );
                                        
                                    if(resultaado_inserta_guia_coor.success){
                                        
                                        //actualizar estado a coordinacion cabecera
                                        const cambio_estado_coordinacion = await actualizar_estado_coordinacion_asigna_guia(
                                            {
                                            embarque_id : embarque_id,
                                            cod_file : cod_file,
                                            guia_asignada : resultaado_inserta_guia_coor.guia_asignada
                                        });

                                        console_log("Se ha finalizado correctamenta la  asignacion de guia para el embarque ", embarque_id, 'file', cod_file, 'guia asignada:', resultaado_inserta_guia_coor.guia_asignada );

                                        return {
                                            success : true,
                                            actualiza_estado_coordinacion : cambio_estado_coordinacion,
                                            mensaje : "Se ha asignado correctamente la guia",
                                            guia_asignada : resultaado_inserta_guia_coor.guia_asignada,
                                            cod_mensaje : 1031
                                        }
                                    }else{
                                        return resultaado_inserta_guia_coor;
                                    }  

                                }else{
                                    return {
                                        success : false,
                                        mensaje : resultado_correlativo.mensaje,
                                        cod_mensaje : 1033
                                    }
                                }

                                break;
                        
                            default:
                                return { success : false, mensaje : "No se puede asignar guia a este tipo de servicio"};
                                break;
                        }   
    
                        break;
                    case 'MARITIMO':
                        return { success : false, mensaje : "Se encuentra en construccion el servicio para asignar guia MARITIMO"};
                        
                        break;
                    case 'TERRESTRE':
                        return { success : false, mensaje : "Se encuentra en construccion el servicio para asignar guia TERRESTRE",};
                        break;
                
                    default:
                        return {
                            success : false,
                            mensaje : "consulta los tipos de embarque que han sido habilitados para asignar correlativo"
                        }
                        break;
                }

            }else{
                console_log("Ya existe una guia asignada para la coordinacion",fila_guia_embarque.CORRELATIVO_GUIA);

                return {
                    success : false,
                    mensaje : "Ya existe una guia asignada para la coordinacion",
                    guia_coordinacion : fila_guia_embarque.CORRELATIVO_GUIA,
                    embarque_id : campos.embarque_id,
                    cod_file : campos.cod_file
                };
            }


        }else{
            return {
                success : false,
                cod_mensaje : 1048,
                mensaje : "No fue localizada la fila de la coordinacion, revisa los parametros enviados"
            };
        }
    }else{
        return {
            success : false,
            cod_mensaje : 1048,
            mensaje : "Faltan parametros requeridos, verifica"
        }
    }
}

module.exports.asignar_master_coordinacion = async  (campos) => {
    //parametros requeridos
    if('embarque_id' in campos &&
        'cod_file' in campos        
    ){
        console_log("Ingresa a asignar correlativo a coordinacion");

        //validar que embarque_id sea valido
        const fila_embarque = await consultar_existencia_fila_coordinacion(campos);

        if(fila_embarque){
            console_log("Localizado el embarque para asignacion de guia");
            console_log(fila_embarque);

            //validar si el embarque ya tiene una guia asignada
            const fila_guia_embarque = await consultar_existencia_fila_coordinacion_guia_asignada(campos);
            
            if(fila_guia_embarque && (!fila_guia_embarque.CORRELATIVO_GUIA_MASTER)){
                console_log("Inicia la asignacion de de correlativo para la coordinacion", campos.embarque_id);
                //recuperar los parametros para validar la linea aerea
                const tipo_embarque = fila_embarque ? fila_embarque.TIPO_ID_EMBARQUE : undefined;
                const desc_tipo_emb = fila_embarque ? fila_embarque.TIPO_DESCRIPCION_EMBARQUE : undefined;
                
                if(fila_embarque.VERSION == null){
                    return {
                        success : false,
                        mensaje : "No tienes una version definida para la coordinacion, revisa"
                    };
                }
                const version_detalle = fila_embarque.VERSION;

                campos.version = version_detalle;
    
                console_log("Embarque", campos.embarque_id, "tipo" , tipo_embarque, '-', desc_tipo_emb);
    
                //Recuperar tipo de rubro y servicio que corresponde al embarque
                campos.tipo_embarque = tipo_embarque;
                const datos_cotizacion = await getlista_cotizacion_cabecera({cod_cotizacion_cabecera: fila_embarque.COTIZACIONCABECERA_ID})
                if(datos_cotizacion.length <= 0){
                    return {
                        success : false,
                        mensaje : `No tienes un rubro que corresponda a flete del tipo ${desc_tipo_emb}`
                    }
                }
    
                //Ya identificado el rubro del transporte, se obtiene el cod_entidad, se obtienen los parametros a utilizar
                let desc_servicio_coord = datos_cotizacion[0].TIPO_DESCRIPCION_SERVICIO;

                const cod_cc = fila_embarque.CENCOS_ID;
                const cod_emp = fila_embarque.EMPRESA_ID;
                const embarque_id = campos.embarque_id;
                const cod_file = campos.cod_file;
                const cod_entidad_coordinacion = fila_embarque.ENTIDAD_ID_CLI;
                const cod_entidad_shipper = fila_embarque.ENTIDAD_ID_SHIPPER;    
                let cod_cod_tip_corre = 0;

                let resultado_correlativo = undefined
                let creado = false
    
                console_log("Inicia revision del tipo de embarque que se gestiona");
                //ingresa a revisar que tipo de coordinacion solicita guia
                switch (desc_tipo_emb){
                    case 'AEREO':
                        console_log("Es de tipo", desc_tipo_emb, desc_servicio_coord);

                        if("num_guia_master" in campos && !!campos.num_guia_master){
                            console_log("Consulta incluye master")

                            resultado_correlativo = await azureSqlClient({ COORD_ASG : "COORDINACION_GUIA_ASIGNADA"})
                            .leftJoin({ E_LINEA : "ENTIDAD" }, function () {
                                    this.on( 'E_LINEA.ENTIDAD_ID', '=', 'COORD_ASG.ENTIDAD_ID_CURRIER');
                            })
                            .where("COORD_ASG.CORRELATIVO_GUIA_MASTER", campos.num_guia_master)
                            .first(
                                "COORD_ASG.EMBARQUE_ID",
                                "COORD_ASG.ID_FILE",
                                "COORD_ASG.CORRELATIVO_GUIA AS GUIA_COORDINACION",
                                "COORD_ASG.ENTIDAD_ID_CURRIER",
                                "E_LINEA.ENTIDAD_NOMBRE AS LINEA_AEREA",
                                "COORD_ASG.CORRELATIVO_GUIA_MASTER",
                            );

                        } else {
                            let lista_masters = await this.listar_guias_master_para_consolidaR_x_criterio_disp(campos)

                            if(lista_masters.lista_marter_disponibles.length > 0){
                                console_log("Existe un master disponible")
                                resultado_correlativo = lista_masters.lista_marter_disponibles[0]

                            } else {
                                console_log("Es necesario crear un nuevo master")

                                let fila_cod_tipo_corre_guia = await recupera_cod_tipo_correlativo_guia("MAWB");
                                
                                cod_cod_tip_corre = fila_cod_tipo_corre_guia ? fila_cod_tipo_corre_guia.TIPO_ID : null;

                                let nuevo_master = await recupera_correlativo_guia_master({
                                    cod_tipo: cod_cod_tip_corre, 
                                    desc_corre_tabla: 'CORRELATIVO_GUIA_COOR', 
                                    cod_cc, 
                                    cod_emp 
                                });
                                if(!nuevo_master.success){
                                    return nuevo_master
                                } 

                                resultado_correlativo = {
                                    "ENTIDAD_ID_CURRIER": nuevo_master.cod_entida_currier,
                                    "CORRELATIVO_GUIA_MASTER": `${nuevo_master.serie}-${nuevo_master.num_correlativo}`,
                                    "DET_CORRELATIVO_GUIA_ID":  nuevo_master.det_corre_guia_id
                                }
                                creado = true
                            }
                        }
                        console.log({
                            embarque_id,
                            cod_file,
                            entidad_id_currier: resultado_correlativo.ENTIDAD_ID_CURRIER,
                            correlativo_guia_master: resultado_correlativo.CORRELATIVO_GUIA_MASTER,
                        })
                        const asignacion_master = await actualizar_coordinacion_asigna_master({
                            embarque_id,
                            cod_file,
                            entidad_id_currier: resultado_correlativo.ENTIDAD_ID_CURRIER,
                            correlativo_guia_master: resultado_correlativo.CORRELATIVO_GUIA_MASTER,
                        })
                        if(asignacion_master){
                            if(creado){
                                await actualizar_coordinacion_guia_detalle({
                                    embarque_id : embarque_id,
                                    cod_file : cod_file,
                                    cod_det_coord_guia_det : resultado_correlativo.DET_CORRELATIVO_GUIA_ID,
                                    cod_cord_guia_asig : fila_guia_embarque.GUIA_ASIGNADA_ID
                                });
                            }
                            return {
                                success : true,
                                mensaje : "Se ha asignado el master correctamente a la guia",
                                correlativo_guia_master: resultado_correlativo.CORRELATIVO_GUIA_MASTER,
                            }
                        } else {
                             return { success : false, mensaje : "ha ocurrido un error al asignar el master"};
                        }

                        break;
                    case 'MARITIMO':
                        return { success : false, mensaje : "Se encuentra en construccion el servicio para asignar guia MARITIMO"};
                        
                        break;
                    case 'TERRESTRE':
                        return { success : false, mensaje : "Se encuentra en construccion el servicio para asignar guia TERRESTRE",};
                        break;
                
                    default:
                        return {
                            success : false,
                            mensaje : "consulta los tipos de embarque que han sido habilitados para asignar correlativo"
                        }
                        break;
                }

            }else{
                const mensaje = !fila_guia_embarque ?
                "No existe una guia asignada para la coordinacion"
                : "A esta guia ya se le ha asignado un master"
                
                console_log(mensaje);

                return {
                    success : false,
                    mensaje,
                    guia_coordinacion : !!fila_guia_embarque ? fila_guia_embarque.CORRELATIVO_GUIA : null,
                    embarque_id : campos.embarque_id,
                    cod_file : campos.cod_file
                };
            }


        }else{
            return {
                success : false,
                cod_mensaje : 1048,
                mensaje : "No fue localizada la fila de la coordinacion, revisa los parametros enviados"
            };
        }
    }else{
        return {
            success : false,
            cod_mensaje : 1048,
            mensaje : "Faltan parametros requeridos, verifica"
        }
    }
}

//ES
//2025-12-09
//RECUPERAR GUIAS DISPONIBLES AL MISMO DESTINO MASTER
module.exports.listar_guias_master_para_consolidaR_x_criterio_disp = async(campos) => {
    if('embarque_id' in campos &&
        'cod_file' in campos
    ){

        //recuperar cabecera coordinacion
        const fila_embarque_ = await consultar_existencia_fila_coordinacion(campos);

        if(fila_embarque_.VERSION == null){
            return {
                success : false,
                mensaje : "Tu coordinacion no tiene una version asignada"
            };
        }

        campos.version = fila_embarque_.VERSION;
        
        const fila_embarque = await consultar_existencia_fila_coordinacion(campos);

        if(fila_embarque){
            console_log("Localizado el embarque para conocer si aplica");
            const tipo_embarque = fila_embarque ? fila_embarque.TIPO_ID_EMBARQUE : undefined;
            const desc_tipo_emb = fila_embarque ? fila_embarque.TIPO_DESCRIPCION_EMBARQUE : undefined;
    
            console_log("Embarque", campos.embarque_id, "tipo" , tipo_embarque, '-', desc_tipo_emb);
    
            //Recuperar tipo de rubro y servicio que corresponde al embarque
            campos.tipo_embarque = tipo_embarque;
            const filas_rubro_gasto = await recupera_fila_rubro_gasto(campos);

            if(filas_rubro_gasto){
                const cod_servicio_coord = filas_rubro_gasto ? filas_rubro_gasto.TIPO_ID_SERVICIO : null;
                let desc_servicio_coord = filas_rubro_gasto ? filas_rubro_gasto.TIPO_DESCRIPCION_SERVICIO : null;

                if(desc_servicio_coord =='CONSOLIDADO' || filas_rubro_gasto.TIPO_ID_SERVICIO == null){
                    //buscar los embarques que tengas el mismo destino que el enviado
                    const cod_dest_coordinacion = fila_embarque.PAIS_ID_DESTINO;

                    const lista_coord_destino = await azureSqlClient({ COORD_ASG : "COORDINACION_GUIA_ASIGNADA"})
                        .leftJoin({ CO : "COORDINACION" }, function () {
                                this.on( 'CO.EMBARQUE_ID', '=', 'COORD_ASG.EMBARQUE_ID');
                        })
                        .leftJoin({ E : "ENTIDAD" }, function () {
                                this.on( 'E.ENTIDAD_ID', '=', 'CO.ENTIDAD_ID_CLI');
                        })
                        .leftJoin({ E_LINEA : "ENTIDAD" }, function () {
                                this.on( 'E_LINEA.ENTIDAD_ID', '=', 'COORD_ASG.ENTIDAD_ID_CURRIER');
                        })
                        .leftJoin({ P : "PAIS" }, function () {
                                this.on( 'P.PAIS_ID', '=', 'CO.PAIS_ID_DESTINO');
                        })
                        .whereRaw("FECHA_ATD IS NULL")
                        .where("CO.PAIS_ID_DESTINO", cod_dest_coordinacion)
                        .whereNotNull("COORD_ASG.CORRELATIVO_GUIA_MASTER")
                        .select(
                            "COORD_ASG.EMBARQUE_ID",
                            "COORD_ASG.ID_FILE",
                            "COORD_ASG.CORRELATIVO_GUIA AS GUIA_COORDINACION",
                            "P.PAIS_NOMBRE AS PAIS_DESTINO",
                            "E.ENTIDAD_NOMBRE AS CLIENTE_COORDINACION",
                            "COORD_ASG.ENTIDAD_ID_CURRIER",
                            "E_LINEA.ENTIDAD_NOMBRE AS LINEA_AEREA",
                            "COORD_ASG.CORRELATIVO_GUIA_MASTER",
                        );
                    
                    if(lista_coord_destino.length>0){
                        return {
                            success : true,
                            cod_mensaje : 1036,
                            mensaje : "Se han localizado master disponibles para utilizar",
                            lista_marter_disponibles : lista_coord_destino
                        };
                    }else{
                        return {
                            success : false,
                            cod_mensaje : 1037,
                            mensaje : "No se han localizado guias disponibles para el destino",
                            lista_marter_disponibles : []
                        };
                    }

                }else{
                    return {
                        success : false,
                        cod_mensaje : 1034,
                        mensaje : "La coordinacion no aplica para mostrar master disponibles"
                    };
                }

            }else{
                return {
                    success : false,
                    mensaje : "No se ha localizado el rubro de vuelo para la coordinacion"
                };
            }

        }else{
            return {
                success : false,
                cod_mensaje : 1048,
                mensaje : "No fue localizada la fila de la coordinacion, revisa los parametros enviados"
            };
        }        

    }else{
        return {
            success : false,
            cod_mensaje : 1048,
            mensaje : "Faltan parametros requeridos, verifica tu documentacion"
        }
    }

}

//ES
//2025-12-09
//REGISTRAR LA FECHA DE SALIDA Y BLOQUEA UTILIZAR LAS MASTER QUE VAN A UN MISMO DESTINO
module.exports.actualiza_atd_coordinacion_guia_asignada = async (campos) => {
    if('embarque_id' in campos &&
        'cod_file' in campos   &&
        'fecha_atd' in campos
    ){
        //recuperar los parametros del embarque para actualizar ATD
        const fila_coordinacion = await consultar_existencia_fila_coordinacion(campos);

        if(fila_coordinacion){
            //recuperar fila de coordinacion guia asigna
            const fila_guia_embarque = await consultar_existencia_fila_coordinacion_guia_asignada(campos);
            
            if(fila_guia_embarque){
                if(fila_guia_embarque.FECHA_ATD != null){
                    return {
                        success : false,
                        cod_mensaje : 1043,
                        embarque_id : campos.embarque_id,
                        cod_file : campos.cod_file,
                        mensaje : "La coordinacion ya tiene fecha ATD, revisa la que buscas actualizar"
                    }
                }

                // actualizar fecha atd
                const fila_coord_guia_asig = fila_guia_embarque.GUIA_ASIGNADA_ID;
                const resultado_actualiza = await azureSqlClient("COORDINACION_GUIA_ASIGNADA")
                .where("GUIA_ASIGNADA_ID", fila_coord_guia_asig)
                .update({
                    FECHA_ATD : campos.fecha_atd // YYYY-MM-DD
                })
                .then(async (id_guia_asignada) => {
                    console_log('coordinacion_guia_asignada actualizada',id_guia_asignada );
                    await insertar_bitacora_coordinacion({
                        embarque_id : campos.embarque_id,
                        cod_tipo : "INTERACCION",
                        json_modificacion : campos
                    });
                    return {'success' : true,
                            "cod_mensaje" : 1041,                            
                            'guia_asignada' : fila_coord_guia_asig.CORRELATIVO_GUIA,
                            'embarque_id' : campos.embarque_id,
                            'cod_file' : campos.cod_file,
                            'mensaje' : 'Guia-coordinacion-asiangada actualizada correctamente',
                        };
                }).catch((e) => {
                    console_log(e.toString());
                    return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                });

                return resultado_actualiza;
            }else{
                console_log("No existe una guia asignada para la coordinacion");
                return {
                    success : false,
                    mensaje : "No existe guia asignada para la coordinacion, no puedes actualizar la fecha",
                    embarque_id : campos.embarque_id,
                    cod_file : campos.cod_file
                };
            }

        }else{
            return {
                success : false,
                cod_mensaje : 1048,
                mensaje : "No fue localizada la fila de la coordinacion, revisa los parametros enviados"
            };
        }
    }else{
        return {
            success : false,
            cod_mensaje : 1048,
            mensaje : "Faltan parametros requeridos, verifica"
        }
    }
}


module.exports.listar_guia_coordinacion = async (campos) =>{
    try {
        const estructuraConsulta = azureSqlClient({GA:"COORDINACION_GUIA_ASIGNADA"});
 
        if('guia_asignada_id' in campos){
            estructuraConsulta.where("GA.GUIA_ASIGNADA_ID", campos.guia_asignada_id);
        }
 
        if('embarque_id' in campos){
            estructuraConsulta.where("GA.EMBARQUE_ID", campos.embarque_id);
        }
 
        if('cod_file' in campos){
            estructuraConsulta.where("GA.ID_FILE", campos.cod_file);
        }
 
        if('entidad_id_currier' in campos){
            estructuraConsulta.where("GA.ENTIDAD_ID_CURRIER", campos.entidad_id_currier);
        }
 
        if('entidad_id_cliente' in campos){
            estructuraConsulta.where("GA.ENTIDAD_ID_CLIENTE", campos.entidad_id_cliente);
        }
 
        if('estado_id' in campos){
            estructuraConsulta.where("GA.ESTADO_ID", campos.estado_id);
        }
 
        if('tipo_id_guia' in campos){
            estructuraConsulta.where("GA.TIPO_ID_GUIA", campos.tipo_id_guia);
        }
 
        const data = await estructuraConsulta.select(
            "GA.GUIA_ASIGNADA_ID",
            "GA.DET_CORRELATIVO_GUIA_ID",
            "GA.EMBARQUE_ID",
            "GA.ID_FILE",
            "GA.CORRELATIVO_GUIA",
            "GA.ENTIDAD_ID_CURRIER",
            "GA.ENTIDAD_ID_CLIENTE",
            "GA.FECHA_ASIGNA",
            "GA.FECHA_UTILIZADA",
            "GA.USUARIO_ID_ASIGNA",
            "GA.ESTADO_ID",
            "GA.TIPO_ID_GUIA",
            "GA.CORRELATIVO_GUIA_MASTER",
            "GA.FECHA_ATD"
        );
 
        return {
            success : true,
            data  : data
        };
 
    } catch (error) {
        return {
            success : false,
            mensaje : "Se ha presentado un error en la consulta, consulta la documentacion",
            error: error.toString()
        }
    }
}

async function consultar_existencia_fila_coordinacion(campos){
     //validar que embarque_id sea valido
    const fila_embarque = await azureSqlClient({CO : "COORDINACION"})
        .leftJoin({ TIE: "TIPO" }, function () {
                this.on( 'TIE.TIPO_ID', '=', 'CO.TIPO_ID_EMBARQUE');
        })
        .where({
            "CO.EMBARQUE_ID"        : campos.embarque_id,
            "CO.ID_FILE"            : campos.cod_file,
        })
        .select("CO.*", "TIE.TIPO_DESCRIPCION AS TIPO_DESCRIPCION_EMBARQUE")
        .first();
    return fila_embarque;    
}

async function consultar_existencia_fila_coordinacion_guia_asignada(campos){
    const fila_guia_embarque = await azureSqlClient("COORDINACION_GUIA_ASIGNADA")
                                    .where("EMBARQUE_ID", campos.embarque_id)
                                    .where("ID_FILE", campos.cod_file)
                                    .first();
    return fila_guia_embarque;
}

async function recupera_cod_tipo_correlativo_guia(desc_guia){
    try {
        return await azureSqlClient({COOGAS : "TIPO"})
            .where("TIPO_TABLA", "CORRELATIVO_GUIA")
            .where("TIPO_DESCRIPCION", desc_guia.trim())
            .first();
        
    } catch (error) {
        console_log("Se ha presentado un error al consultar el tipo de guia");
        console_log(error);
        return undefined;
    }
}

async function recupera_fila_correlativo_a_utilizar(campos){
    console.log(campos)
    const cod_tipo          = campos.cod_tipo;
    const desc_corre_tabla  = campos.desc_corre_tabla;
    const cod_cc            = campos.cod_cc;
    const cod_emp           = campos.cod_emp;
    
    const consulta_db =  azureSqlClient("CORRELATIVO")
                    .where('CORRELATIVO_TABLA', desc_corre_tabla.trim())
                    .where('TIPO_ID', cod_tipo)
                    .where("CENCOS_ID", cod_cc)
                    .where("EMPRESA_ID", cod_emp)                                    
                    .where("ESTADO_ID", 1)
                    .whereRaw("(CORRELATIVO_ACTUAL < CORRELATIVO_FINAL OR CORRELATIVO_FINAL IS NULL)")
    
    if('cod_entidad' in campos && !!campos.cod_entidad){
        const cod_entidad       = campos.cod_entidad;
        consulta_db.where("ENTIDAD_ID", cod_entidad);
    }

    const resultado_consulta = await consulta_db.select()
                            .first();
    return resultado_consulta;
}

async function recupera_fila_rubro_gasto(campos){


    const lista_rubros = await azureSqlClient("COORDINACION_GASTOS")
                        .where("EMBARQUE_ID", campos.embarque_id)
                        .where("EMBARQUE_VERSION", campos.version)
                        .select();
    
    let fila_rubro_gasto = undefined;
    if(lista_rubros.length>0){
        for (let index = 0; index < lista_rubros.length; index++) {
            const rubro = lista_rubros[index];

            ///buscar x cada rubro en la tabla servicio y localizar la que coincida
            const fila_rubro = await azureSqlClient("SERVICIO")
                            .where("SERVICIO_ID", rubro.SERVICIO_ID)
                            .where("RUBRO_ID", rubro.RUBRO_ID)
                            // .whereRaw("TIPO_SERVICIO_ID IS NOT NULL")
                            .first();

            if(fila_rubro){
                if(fila_rubro.TIPO_TRANSPORTE_ID==campos.tipo_embarque){
                    fila_rubro_gasto = await azureSqlClient({COOGAS : "COORDINACION_GASTOS"})
                                .leftJoin({ SERV: "SERVICIO" }, function () {
                                        this.on( 'SERV.SERVICIO_ID', '=', 'COOGAS.SERVICIO_ID');                    
                                })
                                .leftJoin({ TIPAPLI: "TIPO" }, function () {
                                        this.on( 'TIPAPLI.TIPO_ID', '=', 'SERV.TIPO_APLICACION_ID');                    
                                })
                                .leftJoin({ TIPSEV: "TIPO" }, function () {
                                        this.on( 'TIPSEV.TIPO_ID', '=', 'SERV.TIPO_SERVICIO_ID');                    
                                })
                                .select(
                                    "COOGAS.EMB_GASTO_ID",
                                    "COOGAS.EMBARQUE_ID",
                                    "COOGAS.SERVICIO_ID",
                                    "SERV.SERVICIO_NOMBRE AS SERVICIO",
                                    "TIPAPLI.TIPO_ID AS TIPO_ID_APLICACION",
                                    "TIPAPLI.TIPO_TABLA AS TIPO_TABLA_APLI",
                                    "TIPAPLI.TIPO_DESCRIPCION AS TIPO_DESCRIPCION_APLI",
                                    "TIPSEV.TIPO_ID AS TIPO_ID_SERVICIO",
                                    "TIPSEV.TIPO_TABLA AS TIPO_TABLA_SERVICIO",
                                    "TIPSEV.TIPO_DESCRIPCION AS TIPO_DESCRIPCION_SERVICIO",
                                    "COOGAS.RUBRO_ID",
                                    "COOGAS.ENTIDAD_ID",
                                )
                                .where("COOGAS.EMBARQUE_ID", campos.embarque_id)
                                .where("COOGAS.SERVICIO_ID", rubro.SERVICIO_ID)
                                .where("COOGAS.RUBRO_ID", rubro.RUBRO_ID)
                                .where("COOGAS.EMBARQUE_VERSION", campos.version)
                                .first();
    
    
                }else{
                    console_log("no es del mismo tipo de embarque");
                }
            }

            
        }

        return fila_rubro_gasto;
    }else{
        return fila_rubro_gasto;
    }

     const filas_rubro_gasto = await azureSqlClient({COOGAS : "COORDINACION_GASTOS"})
                            .leftJoin({ SERV: "SERVICIO" }, function () {
                                    this.on( 'SERV.SERVICIO_ID', '=', 'COOGAS.SERVICIO_ID');                    
                            })
                            .leftJoin({ TIPAPLI: "TIPO" }, function () {
                                    this.on( 'TIPAPLI.TIPO_ID', '=', 'SERV.TIPO_APLICACION_ID');                    
                            })
                            .leftJoin({ TIPSEV: "TIPO" }, function () {
                                    this.on( 'TIPSEV.TIPO_ID', '=', 'SERV.TIPO_SERVICIO_ID');                    
                            })
                            .select(
                                "COOGAS.EMB_GASTO_ID",
                                "COOGAS.EMBARQUE_ID",
                                "COOGAS.SERVICIO_ID",
                                "SERV.SERVICIO_NOMBRE AS SERVICIO",
                                "TIPAPLI.TIPO_ID AS TIPO_ID_APLICACION",
                                "TIPAPLI.TIPO_TABLA AS TIPO_TABLA_APLI",
                                "TIPAPLI.TIPO_DESCRIPCION AS TIPO_DESCRIPCION_APLI",
                                "TIPSEV.TIPO_ID AS TIPO_ID_SERVICIO",
                                "TIPSEV.TIPO_TABLA AS TIPO_TABLA_SERVICIO",
                                "TIPSEV.TIPO_DESCRIPCION AS TIPO_DESCRIPCION_SERVICIO",
                                "COOGAS.RUBRO_ID",
                                "COOGAS.ENTIDAD_ID",
                            )
                            .where("COOGAS.EMBARQUE_ID", campos.embarque_id)
                            .where("SERV.TIPO_TRANSPORTE_ID", campos.tipo_embarque)
                            .where("COOGAS.EMBARQUE_VERSION", campos.version)
                            .first();
    return filas_rubro_gasto;
}

async function recuperar_correlativo_guia_internos(cod_tipo, desc_corre_tabla, cod_cc, cod_emp ){
    //filtrar el tipo de correlativo que corresponde    
    console_log("Ingresa a recuperar correlativo interno consolidados");
    try {
        const datos_consulta_corre = {
            cod_tipo : cod_tipo,
            desc_corre_tabla : desc_corre_tabla,
            cod_cc : cod_cc,
            cod_emp : cod_emp            
        };

        //Identificar la fila de correlativo a utilizar
        const fila_correlativo_asignado = await recupera_fila_correlativo_a_utilizar(datos_consulta_corre);
                
        if(fila_correlativo_asignado){
            console_log("si localiza correlativo");
            console_log(fila_correlativo_asignado);

            //return { success : false , mensaje : "vamos bien"};
            if(fila_correlativo_asignado.CORRELATIVO_ACTUAL != fila_correlativo_asignado.CORRELATIVO_FINAL){
                //actualizar el correlativo y retornar
                const cantidad_aumento = fila_correlativo_asignado.CANTIDAD_SALTO;
                const [row] = await azureSqlClient("CORRELATIVO")
                    .where('CORRELATIVO_TABLA', desc_corre_tabla.trim())
                    .where('TIPO_ID', cod_tipo)
                    .where("CENCOS_ID", cod_cc)
                    .where("EMPRESA_ID", cod_emp)
                    .where("ESTADO_ID", 1)
                    .where("CORRELATIVO_SERIE", fila_correlativo_asignado.CORRELATIVO_SERIE)
                    .returning('*')
                    .increment('CORRELATIVO_ACTUAL', cantidad_aumento)
                    .update({CORRELATIVO_FECHA   : await cropa_fecha_hora_actual()});
        
                return {
                    success : true,
                    mensaje : "corrrelativo asignado",
                    serie : fila_correlativo_asignado.CORRELATIVO_SERIE,
                    num_correlativo : row.CORRELATIVO_ACTUAL,
                    cod_entida_currier : fila_correlativo_asignado.ENTIDAD_ID
                };
            }else{
                return {
                   success : false,
                   mensaje : "Ya no tienes correlativos disponibles" 
                };
            }
    
        }else{
            console_log("sin correlativo localizado");
            return {
                success : false, 
                mensaje : "No ha sido localizado el correlativo para el tipo de embarque indicado"
            };
        }
        
    } catch (error) {
        console_log("Ha ocurrido un error al obtener el correlativo");
        console_log(error);
        return {
            success : false,
            mensaje : "No se ha recuperado un correlativo"
        };
    }
}

async function recupera_correlativo_guia_master(campos){
    //campos requeridos en la creacion de correlativo
    const cod_tipo          = campos.cod_tipo;
    const desc_corre_tabla  = campos.desc_corre_tabla;
    const cod_cc            = campos.cod_cc;
    const cod_emp           = campos.cod_emp;
    const cod_entidad       = campos.cod_entidad;

    const datos_consulta_corre = {
        cod_tipo : cod_tipo,
        desc_corre_tabla : desc_corre_tabla,
        cod_cc : cod_cc,
        cod_emp : cod_emp,
        cod_entidad : cod_entidad
    };

    //Identificar la fila de correlativo a utilizar
    const fila_correlativo_asignado = await recupera_fila_correlativo_a_utilizar(datos_consulta_corre);
    console.log(fila_correlativo_asignado)

    if(fila_correlativo_asignado){
        //ya identificada la fila se busca el correlativo disponible a utilizar
        const cod_corre_identificado = fila_correlativo_asignado.CORRELATIVO_ID;
        const fila_corre_a_utlizar = await recuperar_correlativo_guia_master_disponible({cod_correlativo : cod_corre_identificado});

        if(fila_corre_a_utlizar){
            //retornar la guia a utilizar
            return {
                success : true,
                mensaje : "corrrelativo asignado",
                serie : fila_correlativo_asignado.CORRELATIVO_SERIE,
                num_correlativo : fila_corre_a_utlizar.CORRELATIVO_GUIA,
                cod_entida_currier : fila_correlativo_asignado.ENTIDAD_ID,
                det_corre_guia_id : fila_corre_a_utlizar.DET_CORRELATIVO_GUIA_ID
            };
        }else{
            return {
                success : false,
                mensaje : "No se ha localizado correlativo master enviado"
            }
        }

    }else{
        return { 
            success : false,
            mensaje : "No se localiza correlativo para la linea aerea indicada"
        };
    }

}

async function recuperar_correlativo_guia_master_disponible(campos){
    const fila_estado = await azureSqlClient("ESTADO")
                                .where("ESTADO_DESCRIPCION", "DISPONIBLE")
                                .first();

    const fila_corre_a_utilizar = await azureSqlClient("COORDINACION_GUIA_DETALLE")
                                .where("CORRELATIVO_ID", campos.cod_correlativo)
                                .where("ESTADO_ID", fila_estado.ESTADO_ID)
                                .whereRaw("GUIA_ASIGNADA_ID IS NULL")
                                .orderBy("CORRELATIVO_ID", "ASC")
                                .first();

    return fila_corre_a_utilizar;
}

async function registrar_guia_asignada_coordinacion(json_inserta){
    console_log("json llega a insertar" ,json_inserta);
    return await azureSqlClient("COORDINACION_GUIA_ASIGNADA")
    .insert(json_inserta)
    //.returning("GUIA_ASIGNADA_ID")
    .then(async (id_guia_asignada) => {
        console_log('coordinacion_guia_asignada creada con exito' , id_guia_asignada);
        return {'success' : true,
                "cod_mensaje" : 1041,
                'id_guia_asignada' : id_guia_asignada[0].GUIA_ASIGNADA_ID,
                'guia_asignada' : json_inserta.CORRELATIVO_GUIA,
                'mensaje' : 'Guia-coordinacion asignada correctamente',
            };
    }).catch((e) => {
        console_log(e.toString());
        return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
    });
}

async function crea_correlativo_guia_cabecera(json_fila){
    const valida_corre_codigo= await azureSqlClient("CORRELATIVO")
                                .where("CORRELATIVO_CODIGO",json_fila.CORRELATIVO_CODIGO)
                                .where("CORRELATIVO_TABLA",json_fila.CORRELATIVO_TABLA)
                                .where("CORRELATIVO_SERIE",json_fila.CORRELATIVO_SERIE)
                                .where("CENCOS_ID",json_fila.CENCOS_ID)                                
                                .where("EMPRESA_ID",json_fila.EMPRESA_ID)
                                .first();
    if(!valida_corre_codigo){
        let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'CORRELATIVO'});
        if(idnuevo>0){
            console_log("Ingresa a crear correlativo");
            //console_log(json_fila);
            try {
                json_fila.CORRELATIVO_ID = idnuevo;
                let resinsert = await azureSqlClient("CORRELATIVO")
                 .insert(json_fila).then(async () => {
                     console.log('Nuevo correlativo guia creado :' , idnuevo);
                     return {'success' : true,
                             "cod_mensaje" : 1041,
                             'mensaje' : 'Nuevo correlativo creado correctamente' ,
                             'correlativo_id' : idnuevo.toString()};
                 }).catch((e) => {
                     console_log(e.toString());
                     return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                 }
                 );    
                 return resinsert;                     
             } catch (error) {
                 return {'success' : false, 
                            "cod_mensaje" : 1044,
                            'error' : error.toString()
                        };
             }
        }else{
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Ya existe un correlativo valido para la tabla y codigo, consulta con IT'};
    }
    return resultado_crea;
}

async function crea_guia_detalle(json_fila){
    const resultado_crea = await azureSqlClient("COORDINACION_GUIA_DETALLE")
                    .insert(json_fila)
                    .returning("DET_CORRELATIVO_GUIA_ID")
                    .then(async (id_guia_detalle) => {
                        console_log('Guia agregada al detalle correctamente');
                        return {'success' : true,
                                "cod_mensaje" : 1041,
                                'mensaje' : 'Guia agregada al detalle correctamente' ,
                                'det_guia_id' : id_guia_detalle[0]["DET_CORRELATIVO_GUIA_ID"].toString(),
                            };
                    })
                    .catch((e) => {
                        console_log(e.toString());
                        return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                    });
    return resultado_crea;
}

async function recupera_cod_estado_guia_coordinacion(desc_estado,desc_estado_coord){
    const fila_estado_coord = await azureSqlClient({ T: "TIPO"})
                            .leftJoin({ ES: "ESTADO" }, function () {
                                    this.on( 'ES.TIPO_ID', '=', 'T.TIPO_ID');
                            })
                            .where("T.TIPO_TABLA", "ESTADO")
                            .where("T.TIPO_DESCRIPCION", desc_estado_coord)
                            .where("ES.ESTADO_DESCRIPCION", desc_estado)
                            .select(
                                "T.TIPO_ID",
                                "ES.ESTADO_ID",
                                "ES.ESTADO_DESCRIPCION"
                            ).first();
    return fila_estado_coord;
}

async function actualizar_estado_coordinacion_asigna_guia(campos){
    //recuperar cod estado de coordinacion 
    const fila_estado_nuevo = await recupera_cod_estado_guia_coordinacion("GUIA ASIGNADA", "ESTADOS_COORDINACION");
    const cod_estado = fila_estado_nuevo ? fila_estado_nuevo.ESTADO_ID : 1;
    //actualizar estado en coordinacion                                        
    const resultado_estado_cambio = await azureSqlClient("COORDINACION")
    .where({
        "EMBARQUE_ID"        : campos.embarque_id,
        "ID_FILE"            : campos.cod_file,
    })
    .update({
        ESTADO_ID : cod_estado 
    })
    .then(async (response) => {
        console_log('coordinacion actulizado estado en asignacion de guia', cod_estado);

        //registrar bitacora coordinacion
        campos.cod_estado_nuevo = cod_estado;

        await insertar_bitacora_coordinacion({
            embarque_id : campos.embarque_id,
            cod_tipo : "CAMBIO_ESTADO",
            json_modificacion : campos
        });

        return true;
    }).catch((e) => {
        console_log(e.toString());
        console_log("Error al cambio de estado coordinacion");
        return false
    });

    return resultado_estado_cambio;
}

async function actualizar_coordinacion_asigna_master(campos){
                                       
    const resultado_estado_cambio = await azureSqlClient("COORDINACION_GUIA_ASIGNADA")
    .where({
        "EMBARQUE_ID"        : campos.embarque_id,
        "ID_FILE"            : campos.cod_file,
    })
    .update({
        "ENTIDAD_ID_CURRIER"        : campos.entidad_id_currier,
        "CORRELATIVO_GUIA_MASTER"   : campos.correlativo_guia_master,
    })
    .then(async (response) => {
        console_log('coordinacion actulizado master en asignacion de guia', campos.correlativo_guia_master);
        return true;
    }).catch((e) => {
        console_log(e.toString());
        console_log("Error al cambio de estado coordinacion");
        return false
    });

    return resultado_estado_cambio;
}

async function actualizar_coordinacion_guia_detalle(campos){
    const resultado_estado_cambio = await azureSqlClient( "COORDINACION_GUIA_DETALLE")
    .where({
        "DET_CORRELATIVO_GUIA_ID"        : campos.cod_det_coord_guia_det        
    })
    .update({
        GUIA_ASIGNADA_ID :  campos.cod_cord_guia_asig,
        FECHA_GUIA_ASIGNADA : await cropa_fecha_hora_actual()
    })
    .then(async (response) => {
        console_log('Coordinacion guia detalle actualizada', cod_det_coord_guia_det);
        return true;
    }).catch((e) => {
        console_log(e.toString());
        console_log("Error al cambio de estado coordinacion");
        return false
    });

    return resultado_estado_cambio;
}

async function liberar_guia(){

}