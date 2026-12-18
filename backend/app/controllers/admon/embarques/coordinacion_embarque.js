const moment = require("moment-timezone");
const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const { insertar_bitacora_coordinacion } = require("./bitacora_coordinacion");
// const { getlista_cotizacion_cabecera } = require("../../cotizaciones/cotizacion_cabecera");
const { copiar_datos_cotizacion_embarque, getlista_coordinacion_gastos } = require("./coordinacion_gastos");
const { generar_documento_solicitud_facturacion } = require("../documentos/documento_coordinacion");
const { recupera_entidad_informacion } = require("../entidad/entidades");
const { lista_coordinacion_fechas_mov } = require("./coordinacion_fecha_movimientos");
const { listar_coordinacion_carga } = require("./coordinacion_carga");
const { listar_coordinacion_documentos } = require("./coordinacion_documentos");
const { toLowerKeys } = require("../../../utils/stringUtils");
const jwt = require('jsonwebtoken');
const { obtener_mejor_asignacion_cts } = require("./asignacion_cts");
const { actualiza_estado_cod_interno } = require("../embarques_kb/embarques_kb");
const { registrar_carga_al_cerrar_tracking } = require("../aduanales/carga_cierre_tracking");
const { listar_coordinacion_contactos } = require("./coordinacion_contactos");
const { insertar_notificacion } = require("../notificaciones/notificacion")
const { insertar_notificacion_correo } = require("../notificaciones/notificacion_correo")
const { parsePositiveInteger } = require("../../../utils/parseNumero")
const { obtenerCamposFaltantes } = require("../../../utils/revisaCampos");
const { formatoCorreoDigital } = require("../../../utils/formatoCorreoTracking");
const { asignar_descripciones_estado_tracking } = require("../../../utils/coordinaciones/tracking")
const { escaparPatronLike, parsearFiltrosAtributosOpcionales } = require("../../../utils/coordinaciones/atributosOpcionales")

module.exports.listar_coordinacion = async (campos) =>{
    if('cod_cc' in campos && 'cod_empresa' in campos){

        const pagina = parsePositiveInteger(campos.nopagina, 1);
        const limite = parsePositiveInteger(campos.limite, 2000);
        const order = String(campos.order ?? "").toUpperCase() === "DESC" ? "DESC" : "ASC";

        try {
            const estructuraConsulta = azureSqlClient({CO:"COORDINACION"})
            .leftJoin({ E: "EMPRESA" }, function () {
                this.on( 'E.EMPRESA_ID', '=', 'CO.EMPRESA_ID');
            })
            .leftJoin({ CC: "CENTRO_COSTO" }, function () {
                this.on( 'CC.CENCOS_ID', '=', 'CO.CENCOS_ID');
            })            
            .leftJoin({ TIE: "TIPO" }, function () {
                    this.on( 'TIE.TIPO_ID', '=', 'CO.TIPO_ID_EMBARQUE');   
            })                  
            .leftJoin({ EN: "ENTIDAD" }, function () {
                this.on( 'EN.ENTIDAD_ID', '=', 'CO.ENTIDAD_ID_CLI');
            })
            .leftJoin({ PAO: "PAIS" }, function () {
                this.on( 'PAO.PAIS_ID', '=', 'CO.PAIS_ID_ORIGEN');
            })
            .leftJoin({ PAD: "PAIS" }, function () {
                this.on( 'PAD.PAIS_ID', '=', 'CO.PAIS_ID_DESTINO');
            })
            .leftJoin({ PUO: "PUNTO_ENLACE" }, function () {
                this.on( 'PUO.PUNTOENLACE_ID', '=', 'CO.PUNTOENLACE_ID_ORIGEN');
            })
            .leftJoin({ PUD: "PUNTO_ENLACE" }, function () {
                this.on( 'PUD.PUNTOENLACE_ID', '=', 'CO.PUNTOENLACE_ID_DESTINO');
            })
            .leftJoin({ USUC: "USUARIO" }, function () {
                this.on( 'USUC.USUARIO_ID', '=', 'CO.USUARIO_ID_CREA');
            })
            .leftJoin({ USUA: "USUARIO" }, function () {
                this.on( 'USUA.USUARIO_ID', '=', 'CO.USUARIO_ID_ASESOR');
            })
            .leftJoin({ TRS: "TIPO_RELACION" }, function () {
                    this.on( 'TRS.TIPORELACION_ID', '=', 'CO.ID_SERVICIO');                    
            })
            .leftJoin({ T2: "TIPO" }, function () {
                this.on( 'T2.TIPO_ID', '=', 'TRS.TIPO_ID');
            })  
            .leftJoin({ TIPCA: "TIPO" }, function () {
                this.on( 'TIPCA.TIPO_ID', '=', 'CO.TIPO_ID_CARGA');
            })
            .leftJoin({ TIPCLA: "TIPO" }, function () {
                this.on( 'TIPCLA.TIPO_ID', '=', 'CO.CLASIFICACION_CARGA_ID');
            })
            .leftJoin({ TICORD: "TIPO" }, function () {
                this.on( 'TICORD.TIPO_ID', '=', 'CO.TIPO_ID_COORDINACION');
            })
            .leftJoin({ TIPCODSAL: "TIPO" }, function () {
                this.on( 'TIPCODSAL.TIPO_ID', '=', 'CO.TIPO_ID_SALIDA_CORD');
            })
            .leftJoin({ INCO: "INCOTERM" }, function () {
                this.on( 'INCO.INCOTERM_ID', '=', 'CO.INCOTERM_ID');
            })
            .leftJoin({ ESTCO: "ESTADO" }, function () {
                this.on( 'ESTCO.ESTADO_ID', '=', 'CO.ESTADO_ID');
            })
            .leftJoin({ ENTSHI: "ENTIDAD" }, function () {
                this.on( 'ENTSHI.ENTIDAD_ID', '=', 'CO.ENTIDAD_ID_SHIPPER');
            })
            .leftJoin({ ENTCON: "ENTIDAD" }, function () {
                this.on( 'ENTCON.ENTIDAD_ID', '=', 'CO.ENTIDAD_ID_CONSIGNATARIO');
            })
            .leftJoin({ ENTEST: "ENTIDAD" }, function () {
                this.on( 'ENTEST.ENTIDAD_ID', '=', 'CO.ENTIDAD_ID_ESTACION');
            })
            .leftJoin({ TCORD: "TRACKING_COORDINACION" }, function () {
                this.on( 'TCORD.EMBARQUE_ID', '=', 'CO.EMBARQUE_ID');
            })
            .leftJoin({ TEP: "TIPO_RELACION" }, function () {
                this.on( 'TEP.TIPO_PADRE_ID', '=', 'CO.TIPO_ID_EMBARQUE');
                // ? Desempate: un tipo de embarque puede tener varias relaciones
                // ? de tracking (bifurcaciones); sin esto el listado duplica filas.
                this.andOn(azureSqlClient.raw(
                    '(TEP.TIPO_ID = (SELECT MIN(X.TIPO_ID) FROM TIPO_RELACION X WHERE X.TIPO_PADRE_ID = CO.TIPO_ID_EMBARQUE AND X.ES_TRACKING = 1))'
                ));
            })
            .leftJoin({ TITRA: "TIPO" }, function () {
                this.on( 'TITRA.TIPO_ID', '=', 'TEP.TIPO_ID');
            })

            estructuraConsulta.where( 'TEP.ES_TRACKING', '=', '1');
            estructuraConsulta.where("TIE.TIPO_TABLA", "TRANSPORTE");             
            
            //Filtros opcionales
            if('embarque_id' in campos){
                estructuraConsulta.where("CO.EMBARQUE_ID", `${campos.embarque_id}`)
            }

            if('cod_empresa' in campos && 'cod_cc' in campos){
                estructuraConsulta.where("CO.EMPRESA_ID", `${campos.cod_empresa}`);
                estructuraConsulta.where("CO.CENCOS_ID", `${campos.cod_cc}`);
            }

            if('cod_tipo_embarque' in campos){
                estructuraConsulta.where("CO.TIPO_ID_EMBARQUE", `${campos.cod_tipo_embarque}`)
            }

            if('cod_tipo_coordinacion' in campos){
                estructuraConsulta.where("CO.TIPO_ID_COORDINACION", `${campos.cod_tipo_coordinacion}`)
            }

            if('cod_entidad_cli' in campos){
                estructuraConsulta.where("CO.ENTIDAD_ID_CLI", `${campos.cod_entidad_cli}`)
            }

            if('cod_file' in campos){
                estructuraConsulta.where("CO.ID_FILE", `${campos.cod_file}`)
            }

            if('cod_emb_padre' in campos){
                estructuraConsulta.where("CO.EMBARQUE_ID_PADRE", `${campos.cod_emb_padre}`)
            }

            if ('cod_cotizacion_cabecera' in campos) {
                estructuraConsulta.where('CO.COTIZACIONCABECERA_ID', `${campos.cod_cotizacion_cabecera}`);
            }

            if('estado_id' in campos){
                estructuraConsulta.where("CO.ESTADO_ID", campos.estado_id)
            }

            if('estado_fin' in campos){
                const estadoFinRaw = String(campos.estado_fin).trim().toLowerCase();
                const estadoFin = (estadoFinRaw === '1' || estadoFinRaw === 'true') ? 1
                    : (estadoFinRaw === '0' || estadoFinRaw === 'false') ? 0 : null;
                if(estadoFin !== null){
                    estructuraConsulta.whereRaw("COALESCE(CO.ESTADO_FIN_TRACKING, 0) = ?", [estadoFin])
                }
            }

            // ? Filtros opcionales genericos sobre JSON_ATRIBUTOS_OPCIONALES
            // ? (cualquier modulo puede mandar sus claves): coincidencia parcial,
            // ? sin distinguir mayusculas. ISJSON evita que JSON_VALUE falle con
            // ? filas ajenas al formato.
            const filtros_atributos_opcionales = parsearFiltrosAtributosOpcionales(
                campos.filtros_atributos_opcionales
            );
            for (const [clave, texto] of Object.entries(filtros_atributos_opcionales)) {
                estructuraConsulta.whereRaw(
                    `LOWER(JSON_VALUE(CASE WHEN ISJSON(CO.JSON_ATRIBUTOS_OPCIONALES) = 1 THEN CO.JSON_ATRIBUTOS_OPCIONALES ELSE NULL END, '$.${clave}')) LIKE LOWER(?) ESCAPE '!'`,
                    [`%${escaparPatronLike(texto)}%`]
                );
            }

            const total = await estructuraConsulta.clone()
            .count('CO.EMBARQUE_ID as total')

            const data = await estructuraConsulta.select(
                "CO.EMBARQUE_ID",
                "CO.EMPRESA_ID",
                "E.EMPRESA_NOMBRE",
                "CO.CENCOS_ID",
                "CC.CENCOD_NOMBRE",
                "CO.PAIS_ID_ORIGEN",
                "PAO.PAIS_NOMBRE AS NOMBRE_PAIS_ORIGEN",
                "CO.TIPO_ID_EMBARQUE",
                "TIE.TIPO_DESCRIPCION AS TIPO_DESCRIPCION_EMBARQUE",
                "CO.ENTIDAD_ID_CLI",
                "EN.ENTIDAD_NOMBRE",
                "CO.ID_FILE as COD_FILE",
                "CO.FECHA_CREACION",
                "CO.PAIS_ID_DESTINO",
                "PAD.PAIS_NOMBRE AS NOMBRE_PAIS_DESTINO",
                "CO.PUNTOENLACE_ID_ORIGEN",
                "PUO.PUNTOENLACE_NOMBRE AS PUNTOENLACE_NOMBRE_ORIGEN",
                "CO.PUNTOENLACE_ID_DESTINO",
                "PUD.PUNTOENLACE_NOMBRE AS PUNTOENLACE_NOMBREE_DESTINO",
                "CO.USUARIO_ID_CREA",
                "USUC.USUARIO_CORREO AS USUARIO_CORREO_CREA",
                "CO.ID_SERVICIO",
                "T2.TIPO_DESCRIPCION AS SERVICIO_NOMBRE",
                "CO.TIPO_ID_CARGA",
                "TIPCA.TIPO_DESCRIPCION",
                "CO.CLASIFICACION_CARGA_ID AS COD_CLASIFICACION_CARGA",
                "TIPCLA.TIPO_DESCRIPCION AS CLASIFICACION_CARGA",
                "CO.INCOTERM_ID",
                azureSqlClient.raw("CONCAT(INCO.INCOTERM_CODIGO,'-',INCO.INCOTERM_DESCRIPCION) AS INCOTERM_DESCRIPCION"),
                "CO.TIPO_ID_PAGO",
                "CO.ESTADO_ID",
                "ESTCO.ESTADO_DESCRIPCION",
                "CO.USUARIO_ID_ASESOR",
                "USUA.USUARIO_CORREO AS USUARIO_CORREO_ASESOR",
                "CO.OBSERVACIONES",
                "CO.EMBARQUE_ID_PADRE",
                "CO.COTIZACIONCABECERA_ID",
                "CO.REPESO",
                "CO.FECHA_REPESO",
                "CO.ENTIDAD_ID_SHIPPER",
                "CO.ENTIDAD_ID_CONSIGNATARIO",
                "CO.ENTIDAD_ID_ESTACION",
                "ENTSHI.ENTIDAD_NOMBRE AS ENTIDAD_SHIPPER_NOMBRE",
                "ENTCON.ENTIDAD_NOMBRE AS ENTIDAD_CONSIG_NOMBRE",
                "ENTEST.ENTIDAD_NOMBRE AS ENTIDAD_ESTACION_NOMBRE",
                "CO.JSON_ATRIBUTOS_OPCIONALES",
                "CO.PELIGROSIDAD",
                "CO.NIT_EXP",
                "CO.NOMBRE_EXP",
                "CO.DIRECCION_EXP",
                "CO.CONTACTO_ID_SHIPPER",       
                "CO.CONTACTO_ID_CONSIGNATARIO", 
                "CO.CONTACTO_ID_CLIENTE",       
                "CO.JSON_DOCUMENTOS", 
                "NOM_BARCO",            
                "FECHA_ATRAQUE",
                "TIPO_ID_COORDINACION",
                azureSqlClient.raw(
                    "COALESCE(TCORD.ESTADO_ID_ACTUAL, CO.ESTADO_ID_TRACKING) AS ESTADO_ID_TRACKING",
                ),
                "ESTADO_FIN_TRACKING",
                "TCORD.SEG_COORD_ID",
                // ? Nodo BPM vigente de la fila (Fase 1 de bifurcaciones): con
                // ? el el frontend pinta la rama correcta del proceso.
                "TCORD.BPMNODO_ID_ACTUAL AS BPMNODO_ID_TRACKING",
                "TICORD.TIPO_DESCRIPCION AS TIPO_CORRDINACION_DESC",
                "CO.TIPO_ID_SALIDA_CORD",
                "TIPCODSAL.TIPO_DESCRIPCION AS TIPO_DES_SAL_COR",
                "TEP.TIPO_ID AS TIPO_TRACKING_ID",
                "TITRA.TIPO_DESCRIPCION AS TIPO_DESCRIPCION_TRACKING",
                "TCORD.COORD_FECHA_FIN_SEGUIMIENTO",
                "CO.DOCUMENTO_SALIDA AS DOCUMENTO_SALIDA",
                "CO.NUMERO_PIPA AS NUMERO_PIPA"
            )
            .orderBy("CO.EMBARQUE_ID", order)
            .offset((pagina - 1) * limite)
            .limit(limite); 

            // ? resuelve la descripcion de estado del tracking para cada fila,
            // ? gestion aduanal
            await asignar_descripciones_estado_tracking(azureSqlClient, data);

            // Calcula el total de páginas
            const totalPages = Math.ceil(total[0].total / limite);
            return {
                "total_paginas": totalPages,
                "total_registros": total[0].total,
                "data": data,
                "limite": limite,
                "pagina_actual": pagina,
                "registros_en_pagina": data.length
            };
        
        } catch (error) {
            return {
                success : false,
                mensaje : "Se ha presentado un error en la consulta, valida",
                error: error.toString()
            }
        }
    }else{
        return {
            'success' : false,"cod_mensaje" : 1048, 'mensaje' : 'Faltan parametros, verifica los requeridos'
        }
    }
}

module.exports.crear_coordinacion = async (campos, usuario) => {
    console_log(campos);
    if( ('cod_empresa' in campos) && ('cod_cc' in campos)
        && ('cod_tipo_embarque' in campos) && ('cod_entidad_cli' in campos)
        && ('cod_pais_origen' in campos) && ('cod_pais_destino' in campos) && ('puerto_id_origen' in campos)
        && ('puerto_id_destino' in campos) && ('cod_servicio' in campos) && ('cod_tipo_carga' in campos)){
            
        //usuario_crea tomar el que lo envia
        //El estado del embarque yo lo coloco como inicial

        console_log("Inicia la creacion de coordinacion centro costo", campos.cod_cc, "empresa", campos.cod_empresa);
            
        //recuperar id_file
        //obtener primer string del cc
        const fila_centro_costo = await azureSqlClient("CENTRO_COSTO")
                                .where({
                                   EMPRESA_ID   : campos.cod_empresa,
                                   CENCOS_ID    : campos.cod_cc
                                })
                                .first();
        
        const centro_costo_abrv = fila_centro_costo ? fila_centro_costo.CENCOS_CODCROPA[0] : '';

        if (centro_costo_abrv ==''){
            console_log("El centro de costo no tiene CODCROPA, validar");
            return {"success" : false, "cod_mensaje" : 1047,"mensaje" : "El centro de costo no tiene CODCROPA, validar"};
        }

        const tieneCotizacion = campos.cod_cotizacion_cabecera !== undefined
            && campos.cod_cotizacion_cabecera !== null
            && campos.cod_cotizacion_cabecera !== '';

        if(tieneCotizacion){
            const fila_cotizacion = await azureSqlClient("COTIZACION_CABECERA")
                                    .where("COTIZACIONCABECERA_ID", campos.cod_cotizacion_cabecera)
                                    .first();
            if(!fila_cotizacion){
                console_log("Cotizacion no localizado, no es posible crear la coordinacion");
                return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Cotizacion no localizada, no es posible crear la coordinacion'};
            }
        }

        // VALIDAR QUE NO EXISTA UNA COORDINACION CREADA PREVIAMENTE
        //CON ESOS PARAMETROS
        let fila_consulta_coor = null;
        if (String(campos.cod_tipo_coord) !== "445") {
            const consulta_coor = azureSqlClient("COORDINACION")
            .where({
                "EMPRESA_ID"                : 'cod_empresa' in campos ? campos.cod_empresa : null,
                "CENCOS_ID"                 : 'cod_cc' in campos ? campos.cod_cc : null,
                "TIPO_ID_EMBARQUE"          : 'cod_tipo_embarque' in campos ? campos.cod_tipo_embarque : null,
                "ENTIDAD_ID_CLI"            : 'cod_entidad_cli' in campos ? campos.cod_entidad_cli : null,
                "PAIS_ID_ORIGEN"            : 'cod_pais_origen' in campos ? campos.cod_pais_origen : null,
                "PAIS_ID_DESTINO"           : 'cod_pais_destino' in campos ? campos.cod_pais_destino : null,
                "PUNTOENLACE_ID_ORIGEN"     : 'puerto_id_origen' in campos ? campos.puerto_id_origen : null,
                "PUNTOENLACE_ID_DESTINO"    : 'puerto_id_destino' in campos ? campos.puerto_id_destino : null,
                "ID_SERVICIO"               : 'cod_servicio' in campos ? campos.cod_servicio : null,
                "TIPO_ID_CARGA"             : 'cod_tipo_carga' in campos ? campos.cod_tipo_carga : null,
                "ENTIDAD_ID_SHIPPER"        : 'cod_entidad_shipper' in campos ? campos.cod_entidad_shipper : null,
                "ENTIDAD_ID_CONSIGNATARIO"  : 'cod_entidad_consignatario' in campos ? campos.cod_entidad_consignatario : null,
                "TIPO_ID_COORDINACION"      : 'cod_tipo_coord' in campos ? campos.cod_tipo_coord : null,
                "NOM_BARCO"                 : 'nom_barco' in campos ? campos.nom_barco : null
            });

            if (tieneCotizacion) {
                consulta_coor.where("COTIZACIONCABECERA_ID", campos.cod_cotizacion_cabecera);
            }

            if ('fecha_atraque' in campos && campos.fecha_atraque) {
                const fecha_atraque_guatemala = moment.utc(campos.fecha_atraque).tz("America/Guatemala");
                const inicio_dia_utc = fecha_atraque_guatemala.clone()
                    .startOf("day")
                    .utc()
                    .format("YYYY-MM-DD HH:mm:ss");
                const inicio_dia_siguiente_utc = fecha_atraque_guatemala.clone()
                    .add(1, "day")
                    .startOf("day")
                    .utc()
                    .format("YYYY-MM-DD HH:mm:ss");

                consulta_coor
                    .where("FECHA_ATRAQUE", ">=", inicio_dia_utc)
                    .where("FECHA_ATRAQUE", "<", inicio_dia_siguiente_utc);
            } else {
                consulta_coor.whereNull("FECHA_ATRAQUE");
            }

            fila_consulta_coor = await consulta_coor.first();
        }

        if(fila_consulta_coor){
            console_log("No es posible crear la coordinacion, ya que existe una creada previamente");
            return {
                success : false,
                "cod_mensaje" : 1047,
                mensaje : "No es posible crear la coordinacion, ya que existe una creada previamente",
                embarque_id : fila_consulta_coor.EMBARQUE_ID,
                cod_file    : fila_consulta_coor.ID_FILE
            };
        }

        //obtener el anio de crecion
        const fecha = moment();
        const anio = fecha.format("YY");

        //recuperar lista de tipos coordinacion
        const fila_tipo_emb = await azureSqlClient("TIPO")
                            .where("TIPO_TABLA", "TRANSPORTE")
                            .where("TIPO_ID", campos.cod_tipo_embarque)
                            .first();
        const abrev_trans_emb = fila_tipo_emb ? fila_tipo_emb.TIPO_DESCRIPCION[0] : '';

        if(abrev_trans_emb ==''){
            console_log("El tipo de embarque / transporte no esta definido, revisar");
            return {"success" : false, "cod_mensaje" : 1047,"mensaje" : "El tipo de embarque / transporte no esta definido, revisar"};
        }

        //Recuperar correlativo file
        const  correlativo_file = await recuperaAcualizaCorrelativoTabla({'tabla' : 'COORDINACION', cod_cc : campos.cod_cc, cod_empresa : campos.cod_empresa });
        if(correlativo_file ==0){
            console_log("Revisa los correlativos, tu centro de costo no tiene definido");
            return {"success" : false, "cod_mensaje" : 1042,"mensaje" : "Revisa los correlativos, tu centro de costo no tiene definido"};            
        }
        
        console_log("Correlativo File", String(correlativo_file));
        const no_corre_file_ = String(correlativo_file).padStart(6,'0');
        const cod_file = await genera_cod_file(centro_costo_abrv,abrev_trans_emb,anio,no_corre_file_);
        
        //Recuperar codigo para tipo estado
        const fila_tipo_estado = await azureSqlClient("TIPO")
                                .where("TIPO_TABLA", "ESTADO")
                                .where("TIPO_DESCRIPCION","ESTADOS_COORDINACION")
                                .first();
        

        //Recuperar codigo de estado ingresado
        const fila_estado = await azureSqlClient("ESTADO")
                            .where("ESTADO_DESCRIPCION", "INGRESADO")
                            .where("TIPO_ID", fila_tipo_estado.TIPO_ID)
                            .first();    
                            
        let fecha_atra_f = null;
        if ('fecha_atraque' in campos && campos.fecha_atraque) {
            fecha_atra_f = moment.utc(campos.fecha_atraque).format('YYYY-MM-DD HH:mm:ss');
        }

        const fecha_creacion_f = 'fecha_creacion' in campos && campos.fecha_creacion
            ? moment.utc(campos.fecha_creacion).format('YYYY-MM-DD HH:mm:ss')
            : await cropa_fecha_hora_actual();

        //generar atributos opcionales segun el tipo de salida de coordinacion
        let json_atributos_opcionales = null;
        if('cod_tipo_sal_cord' in campos && campos.cod_tipo_sal_cord !== undefined && campos.cod_tipo_sal_cord !== null && campos.cod_tipo_sal_cord !== ''){
            const fila_tipo_sal_cord = await azureSqlClient("TIPO")
                                        .where("TIPO_ID", campos.cod_tipo_sal_cord)
                                        .first();

            const estructura_atributos = obtener_json_atributos_opcionales(fila_tipo_sal_cord ? fila_tipo_sal_cord.TIPO_DESCRIPCION : null);
            if(estructura_atributos){
                json_atributos_opcionales = JSON.stringify(estructura_atributos);
            }
        }

        //registrar en coordinacion
       const resultado_crea = await azureSqlClient("COORDINACION")
        .insert({            
            "EMPRESA_ID"         : campos.cod_empresa,
            "CENCOS_ID"          : campos.cod_cc,
            "TIPO_ID_EMBARQUE"   : campos.cod_tipo_embarque,
            "ENTIDAD_ID_CLI"     : campos.cod_entidad_cli,            
            "ID_FILE"            : cod_file,
            "FECHA_CREACION"     : fecha_creacion_f,
            "PAIS_ID_ORIGEN"     : campos.cod_pais_origen,
            "PAIS_ID_DESTINO"    : campos.cod_pais_destino,            
            "PUNTOENLACE_ID_ORIGEN"   : campos.puerto_id_origen,
            "PUNTOENLACE_ID_DESTINO"  : campos.puerto_id_destino,         
            "USUARIO_ID_CREA"    : usuario.USUARIO_ID,
            "ID_SERVICIO"        : 'cod_servicio' in campos ? campos.cod_servicio : null,
            "TIPO_ID_CARGA"      : 'cod_tipo_carga' in campos ? campos.cod_tipo_carga : null,
            "CLASIFICACION_CARGA_ID": campos.cod_clasificacion_carga,
            "INCOTERM_ID"        : 'incoterm_id' in campos ? campos.incoterm_id : null,
            "TIPO_ID_PAGO"       : 'cod_tipo_pago' in campos ? campos.cod_tipo_pago : null,
            "ESTADO_ID"          : fila_estado.ESTADO_ID, // se coloca como estado 40 - corresponde a INGRESADO
            "USUARIO_ID_ASESOR"  : 'cod_asesor' in campos ? campos.cod_asesor : null,
            "OBSERVACIONES"      : 'observacion' in campos ? campos.observacion : null,
            "EMBARQUE_ID_PADRE"  : 'cod_embarque_padre' in campos ? campos.cod_embarque_padre : null,
            "COTIZACIONCABECERA_ID"     : campos.cod_cotizacion_cabecera ?? null,
            "PELIGROSIDAD"       : 'peligrosidad' in campos ?  campos.peligrosidad : null,
            "NIT_EXP"            : 'nit_exp' in campos ? campos.nit_exp : null,
            "NOMBRE_EXP"         : 'nombre_exp' in campos ? campos.nombre_exp : null,
            "DIRECCION_EXP"      : 'direccion_exp' in campos ? campos.direccion_exp : null,
            "ENTIDAD_ID_SHIPPER" : 'cod_entidad_shipper' in campos ? campos.cod_entidad_shipper : null,
            "ENTIDAD_ID_CONSIGNATARIO" : 'cod_entidad_consignatario' in campos ? campos.cod_entidad_consignatario : null,
            "ENTIDAD_ID_ESTACION"       : 'cod_entidad_estacion' in campos ? campos.cod_entidad_estacion : null,
            "CONTACTO_ID_SHIPPER"       : campos.shipper_contacto_id,
            "CONTACTO_ID_CONSIGNATARIO" : campos.consignatario_contacto_id,
            "CONTACTO_ID_CLIENTE"       : campos.cliente_contacto_id,
            "JSON_DOCUMENTOS"           : campos.json_documentos,
            "JSON_ATRIBUTOS_OPCIONALES" : json_atributos_opcionales,
            "NOM_BARCO"                 : 'nom_barco' in campos ? campos.nom_barco : null,
            "FECHA_ATRAQUE"             : 'fecha_atraque' in campos ? fecha_atra_f : null,
            "TIPO_ID_COORDINACION"      : 'cod_tipo_coord' in campos ? campos.cod_tipo_coord  : null,
            "ESTADO_ID_TRACKING"        : 'cod_estado_tracking' in campos ? campos.cod_estado_tracking : 0,
            "ESTADO_FIN_TRACKING"       : 'estado_fin' in campos ? campos.estado_fin : false,
            "TIPO_ID_SALIDA_CORD"       : 'cod_tipo_sal_cord' in campos ? campos.cod_tipo_sal_cord : null,
            "DOCUMENTO_SALIDA"          : 'documento_salida' in campos ? campos.documento_salida : null,
            "NUMERO_PIPA"               : 'numero_pipa' in campos ? campos.numero_pipa : null
            //"VERSION"      : 'version' in campos ? campos.version : null
        })
        .returning("EMBARQUE_ID")
        .then(async (id_coordinacion) => {
            console.log('Nueva Coordinacion ID:' , id_coordinacion);
            console_log("Registra en historico coordinacion");
            campos.cod_file = cod_file;

            //recupera nombre de consignatario
            if('cod_tipo_coord' in campos){
                var fila_shipper = undefined;
                if(campos.cod_entidad_shipper != null){
                    fila_shipper = await azureSqlClient("ENTIDAD")
                                        .where("ENTIDAD_ID", campos.cod_entidad_shipper)
                                        .first();
                }

                //registrar en tracking_coordinacion
                await azureSqlClient("TRACKING_COORDINACION")
                .insert({
                        EMPRESA_ID                      : campos.cod_empresa,
                        CENCOS_ID                       : campos.cod_cc,
                        ENTIDAD_ID_COORD                : campos.cod_entidad_cli,
                        COORD_FECHA_CREA                : await cropa_fecha_hora_actual(),
                        COORD_CARRIER                   : 'cod_entidad_shipper' in campos ? campos.cod_entidad_shipper : null,
                        COORD_CARRIER_NOMBRE            : fila_shipper ? fila_shipper.ENTIDAD_NOMBRE : null,
                        COORD_MODALIDAD                 : abrev_trans_emb,
                        COORD_FECHA_ULTIMO_SEGUIMIENTO  : await cropa_fecha_hora_actual(),
                        ASESOR                          : usuario.USUARIO_ID,
                        EMBARQUE_ID                     : id_coordinacion[0]["EMBARQUE_ID"].toString()
                })
                .then(async () => {
                    console_log("Registro en tracking coordinacion agregado correctamente azure");

                    const fila_det_track = await azureSqlClient("TRACKING_COORDINACION")
                                                .where("EMBARQUE_ID", id_coordinacion[0]["EMBARQUE_ID"].toString())
                                                .first();

                    if(fila_det_track){
                        //registra en det tracking
                        await actualiza_estado_cod_interno({
                            cod_interno : fila_det_track.SEG_COORD_ID,
                            cod_estado  : 1,
                            estado_final : null,
                            paso_descripcion : "CREACION DE SOLICITUD",
                            fecha_segui : new Date(),
                            observacion : "CREACION DE SOLICITUD"
                        }, usuario);

                        // ? Aviso de creacion (opt-in del host con `notificar_creacion`): 
                        if (campos.notificar_creacion === true || campos.notificar_creacion === "true") {
                            try {
                                await enviar_correo_creacion_tracking({
                                    embarqueId: id_coordinacion[0]["EMBARQUE_ID"],
                                    codTipoCoord: campos.cod_tipo_coord,
                                    contactos: campos.contactos_notificar,
                                    usuario,
                                });
                            } catch (error_correo) {
                                console_log("No fue posible enviar la notificacion de creacion:", error_correo?.message ?? error_correo);
                            }
                        }
                    }

                }).catch(async (e) => {
                    console_log(e);
                    console_log("No fue posible crear el resgistro en tracking coordinacion");
                })
            }else{
                console_log("No aplica a crear tracking de coordinacion");
            }

            await insertar_bitacora_coordinacion({
                embarque_id : id_coordinacion[0]["EMBARQUE_ID"].toString(),
                cod_tipo : "CREACION",
                json_modificacion : campos
            });
            return {'success' : true,
                    "cod_mensaje" : 1041,
                    'mensaje' : 'Coordinacion creada correctamente' ,
                    'cod_embarque' : id_coordinacion[0]["EMBARQUE_ID"].toString(),
                    'cod_file': cod_file
                };
        }).catch((e) => {
            console_log(e.toString());
            return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
        });

        return resultado_crea;       

    }else{
        return {
            "success" : false,
            "cod_mensaje" : 1043,
            "mensaje" : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }

}

function formatearFechaParaSQL(fechaISO) {
  if (!fechaISO) return null;

  // Reemplaza la 'T' por un espacio
  let limpia = fechaISO.replace('T', ' ');

  // Si no trae segundos (ej. "2026-09-21 10:48"), se los agregamos
  if (limpia.length === 16) {
    limpia += ':00';
  }

  return limpia;
}

async function enviar_correo_creacion_tracking({
  embarqueId,
  codTipoCoord,
  contactos,
  usuario,
}) {
  const notificacion = await insertar_notificacion({ cod_tipo: 245 });
  if (!notificacion?.success) {
    throw new Error(
      notificacion?.error || notificacion?.mensaje || "No fue posible crear la notificacion",
    );
  }

  // ? Tipo de coordinación para el asunto/enlace de la plantilla (SAP no lo
  // ? envía: queda null y la plantilla usa su enlace por defecto).
  let tipo_registro = null;
  if (codTipoCoord !== undefined && codTipoCoord !== null && codTipoCoord !== '') {
    const fila_tipo = await azureSqlClient("TIPO")
      .where("TIPO_ID", codTipoCoord)
      .first("TIPO_DESCRIPCION");
    tipo_registro = fila_tipo ? fila_tipo.TIPO_DESCRIPCION : null;
  }

  const cod_usu_actualiza = await azureSqlClient("USUARIO_EMPLEADO_PUESTO")
    .where("USUARIO_ID", usuario.USUARIO_ID)
    .first();

  let nombre_envia = "Gestion Tracking";
  if (cod_usu_actualiza) {
    const datos_empleado = await azureSqlClient("EMPLEADO")
      .where("EMPLEADO_ID", cod_usu_actualiza.EMPLEADO_ID)
      .first();

    if (datos_empleado) {
      nombre_envia = `${datos_empleado.EMPLEADO_NOMBRES} ${datos_empleado.EMPLEADO_APELLIDOS}`;
    }
  }

  // ? Misma lista base de las actualizaciones (correos del negocio + usuario)
  // ? más los contactos elegidos en el alta.
  const correos = [
    "edgar.saban@cropa.com.gt",
    "luis.vasquez@cropa.com.gt",
  ];
  if (usuario?.USUARIO_CORREO) correos.push(usuario.USUARIO_CORREO);
  if (Array.isArray(contactos)) {
    contactos.forEach((correo) => {
      if (typeof correo === "string" && correo.trim() !== "") {
        correos.push(correo.trim());
      }
    });
  }
  const lista_distribucion = [...new Set(correos)].join(", ");

  const cuerpo = await formatoCorreoDigital({
    tipo_registro,
    embarque_id: embarqueId,
    desc_estado: "CREACION DE SOLICITUD",
    observacion: "CREACION DE SOLICITUD",
  });

  const notificacionCorreo = await insertar_notificacion_correo({
    cod_notificacion: notificacion.cod_notificacion,
    autor: nombre_envia,
    asunto: `Creación de solicitud | Gestión Aduanal No. ${embarqueId}`,
    nombre: nombre_envia,
    lista_distribucion,
    version: "0.0.1",
    html_doc: cuerpo,
  });

  if (!notificacionCorreo?.success) {
    throw new Error(
      notificacionCorreo?.error ||
        notificacionCorreo?.mensaje ||
        "No fue posible crear la notificacion de correo",
    );
  }

  console_log(
    "Notificacion de creacion enviada",
    notificacionCorreo.cod_notificacion_correo,
  );
}

module.exports.actualizar_coordinacion = async (campos) => {
    if(('embarque_id' in campos) && ('cod_file' in campos) && ('cod_empresa' in campos) 
        && ('cod_cc' in campos) && ('cod_tipo_embarque' in campos) && ('cod_entidad_cli' in campos)
        && ('cod_pais_origen' in campos) && ('cod_pais_destino' in campos)
        && ('puerto_id_origen' in campos) && ('puerto_id_destino' in campos) ){
            //&& ('cod_servicio' in campos)
            //&& ('cod_tipo_carga' in campos) && ('incoterm_id' in campos) && ('cod_tipo_pago' in campos)
            //&& ('cod_asesor' in campos) && ('observacion' in campos) && ('cod_embarque_padre' in campos)

            console_log("Inicia la actualiacion de coordinacion centro costo", campos.cod_cc, "empresa", campos.cod_empresa);

            // VALIDAR QUE NO EXISTA UNA COORDINACION CREADA PREVIAMENTE
            //CON ESOS PARAMETROS
            const fila_consulta_coor = await azureSqlClient("COORDINACION")
            .where({    
                "EMBARQUE_ID"        : campos.embarque_id,
                "ID_FILE"            : campos.cod_file,
            })        
            .first();

            if(fila_consulta_coor){
                //Recuperar codigo para tipo estado
                //const fila_tipo_estado = await azureSqlClient("TIPO")
                //                        .where("TIPO_TABLA", "ESTADO")
                //                        .where("TIPO_DESCRIPCION","ESTADOS_COORDINACION")
                //                        .first();
                

                //Recuperar codigo de estado ingresado
                //const fila_estado = await azureSqlClient("ESTADO")
                //                    .where("ESTADO_DESCRIPCION", "INGRESADO")
                //                    .where("TIPO_ID", fila_tipo_estado.TIPO_ID)

                //validar que estado se encuentre en ingresado para permitir editar
                //if(fila_consulta_coor.ESTADO_ID == fila_estado.ESTADO_ID){
                    //Validar que no se ha modificado, empresa, cc y tipo embarque
                    if(fila_consulta_coor.EMPRESA_ID != campos.cod_empresa){
                        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'No es permito modificar la empresa'};
                    }
                    if(fila_consulta_coor.CENCOS_ID != campos.cod_cc){
                        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'No es permito modificar el centro de costo'};
                    }

                    if(fila_consulta_coor.CENCOS_ID != campos.cod_cc){
                        return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'No es permito modificar el tipo de embarque'};
                    }
                    //actualizar en coordinacion
                    const resultado_crea = await azureSqlClient("COORDINACION")
                        .where({            
                            "EMBARQUE_ID"        : campos.embarque_id,
                            "ID_FILE"            : campos.cod_file,
                        }) 
                        .update({
                            "ENTIDAD_ID_CLI"     : campos.cod_entidad_cli,
                            "PAIS_ID_ORIGEN"     : campos.cod_pais_origen,
                            "PAIS_ID_DESTINO"    : campos.cod_pais_destino,
                            "PUNTOENLACE_ID_ORIGEN"   : campos.puerto_id_origen,
                            "PUNTOENLACE_ID_DESTINO"  : campos.puerto_id_destino,
                            "ID_SERVICIO"        : 'cod_servicio' in campos ? campos.cod_servicio : null,
                            "TIPO_ID_CARGA"      : 'cod_tipo_carga' in campos ? campos.cod_tipo_carga : null,
                            "INCOTERM_ID"        : 'incoterm_id' in campos ? campos.incoterm_id : null,
                            "TIPO_ID_PAGO"       : 'cod_tipo_pago' in campos ? campos.cod_tipo_pago : null, 
                            "CLASIFICACION_CARGA_ID": campos.cod_clasificacion_carga,                           
                            "USUARIO_ID_ASESOR"  : 'cod_embarque_padre' in campos ? campos.cod_asesor : null,
                            "OBSERVACIONES"      : 'observacion' in campos ? campos.observacion : null,
                            "EMBARQUE_ID_PADRE"  : 'cod_embarque_padre' in campos ? campos.cod_embarque_padre : null,
                            "JSON_ATRIBUTOS_OPCIONALES" : 'json_datos_opcionales' in campos ? campos.json_datos_opcionales : null,
                            "PELIGROSIDAD"       : 'peligrosidad' in campos ?  campos.peligrosidad : null,
                            "NIT_EXP"            : 'nit_exp' in campos ? campos.nit_exp : null,
                            "NOMBRE_EXP"         : 'nombre_exp' in campos ? campos.nombre_exp : null,
                            "DIRECCION_EXP"      : 'direccion_exp' in campos ? campos.direccion_exp : null,
                            "ENTIDAD_ID_SHIPPER" : 'cod_entidad_shipper' in campos ? campos.cod_entidad_shipper : null,
                            "ENTIDAD_ID_CONSIGNATARIO" : 'cod_entidad_consignatario' in campos ? campos.cod_entidad_consignatario : null,
                            "ENTIDAD_ID_ESTACION"       : 'cod_entidad_estacion' in campos ? campos.cod_entidad_estacion : null,
                            "CONTACTO_ID_SHIPPER"       : campos.shipper_contacto_id,
                            "CONTACTO_ID_CONSIGNATARIO" : campos.consignatario_contacto_id,
                            "CONTACTO_ID_CLIENTE"       : campos.cliente_contacto_id,
                            "JSON_DOCUMENTOS"           : campos.json_documentos,
                            "NOM_BARCO"                 : 'nom_barco' in campos ? campos.nom_barco : null,
                            ...('fecha_atraque' in campos ? { "FECHA_ATRAQUE": campos.fecha_atraque } : {}),
                            ...('fecha_creacion' in campos ? { "FECHA_CREACION": campos.fecha_creacion } : {}),
                            "TIPO_ID_COORDINACION"      : 'cod_tipo_coord' in campos ? campos.cod_tipo_coord  : null,
                        })
                        .then(async (resultado) => {
                            console_log('Coordinacion Actualizada ID:' , campos.embarque_id, "cod respuesta", resultado);
                            console_log("registar en historico la actualizacion");
                            await insertar_bitacora_coordinacion({
                                embarque_id :  campos.embarque_id.toString(),
                                cod_tipo : "ACTUALIZACION",
                                json_modificacion : campos,
                                json_previo : fila_consulta_coor
                            });
                            return {'success' : true,
                                    "cod_mensaje" : 1041,
                                    'mensaje' : 'Coordinacion Actualizada correctamente' ,
                                    'cod_embarque' : campos.embarque_id.toString(),
                                    'cod_file': campos.cod_file
                                };
                        }).catch((e) => {
                            console_log(e.toString());
                            return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                        });
    
                        return resultado_crea;      
                //}

            }else{
                return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'No fue localizada la coordinacion, valide los parametros enviados.'};
            }     

    }else{
        return {
            'success' : false,
            'cod_mensaje' : 1038,
            'mensaje' : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }
}

// Actualiza unicamente los atributos opcionales (JSON) de una coordinacion.
module.exports.actualizar_json_atributos_opcionales = async (campos = {}) => {
  const parametrosRequeridos = ["embarque_id"];

  const parametrosFaltantes = obtenerCamposFaltantes(
    campos,
    parametrosRequeridos,
  );

  if (parametrosFaltantes.length > 0) {
    return {
      success: false,
      cod_mensaje: 1043,
      mensaje: "Faltan parametros requeridos",
      parametros_faltantes: parametrosFaltantes,
    };
  }

  try {
    const coordinacion = await azureSqlClient("COORDINACION")
      .where("EMBARQUE_ID", campos.embarque_id)
      .select("EMBARQUE_ID", "JSON_ATRIBUTOS_OPCIONALES", "TIPO_ID_SALIDA_CORD")
      .first();

    if (!coordinacion) {
      return {
        success: false,
        cod_mensaje: 1033,
        mensaje:
          "No fue localizada la coordinacion, valide los parametros enviados.",
      };
    }

    const cod_tipo_sal_cord =
      campos.cod_tipo_sal_cord || coordinacion.TIPO_ID_SALIDA_CORD;

    if (!cod_tipo_sal_cord) {
      return {
        success: false,
        cod_mensaje: 1047,
        mensaje:
          "La coordinacion no tiene tipo de salida, no es posible construir los atributos opcionales",
      };
    }

    const fila_tipo_sal_cord = await azureSqlClient("TIPO")
      .where("TIPO_ID", cod_tipo_sal_cord)
      .first();
    const estructura_atributos = obtener_json_atributos_opcionales(
      fila_tipo_sal_cord ? fila_tipo_sal_cord.TIPO_DESCRIPCION : null,
    );

    if (!estructura_atributos) {
      return {
        success: false,
        cod_mensaje: 1047,
        mensaje:
          "El tipo de salida de la coordinacion no tiene atributos opcionales definidos",
      };
    }

    //recupera el json guardado (si existe) para no perder valores
    let json_actual = {};
    if (coordinacion.JSON_ATRIBUTOS_OPCIONALES) {
      try {
        json_actual = JSON.parse(coordinacion.JSON_ATRIBUTOS_OPCIONALES);
      } catch (error) {
        json_actual = {};
      }
      if (
        typeof json_actual !== "object" ||
        json_actual === null ||
        Array.isArray(json_actual)
      ) {
        json_actual = {};
      }
    }

    //valores enviados desde el frontend (objeto o campos directos)
    const valores = {};
    let json_recibido =
      campos.json_atributos_opcionales || campos.json_datos_opcionales;
    if (typeof json_recibido === "string") {
      try {
        json_recibido = JSON.parse(json_recibido);
      } catch (error) {
        json_recibido = null;
      }
    }
    if (
      json_recibido &&
      typeof json_recibido === "object" &&
      !Array.isArray(json_recibido)
    ) {
      Object.keys(json_recibido).forEach((clave) => {
        valores[clave] = json_recibido[clave];
      });
    }

    const json_nuevo = { ...estructura_atributos };
    Object.keys(estructura_atributos).forEach((clave) => {
      if (clave in json_actual) {
        json_nuevo[clave] = json_actual[clave];
      }
      if (clave in valores && valores[clave] !== undefined) {
        json_nuevo[clave] = valores[clave];
      }
      if (clave in campos && campos[clave] !== undefined) {
        json_nuevo[clave] = campos[clave];
      }
    });

    await azureSqlClient("COORDINACION")
      .where("EMBARQUE_ID", coordinacion.EMBARQUE_ID)
      .update({
        JSON_ATRIBUTOS_OPCIONALES: JSON.stringify(json_nuevo),
      });

    return {
      success: true,
      cod_mensaje: 1041,
      mensaje: "Atributos opcionales actualizados correctamente",
      cod_embarque: coordinacion.EMBARQUE_ID.toString(),
      json_atributos_opcionales: json_nuevo,
    };
  } catch (error) {
    console_log(error.toString());
    return {
      success: false,
      cod_mensaje: 1042,
      error: error.toString(),
    };
  }
};

module.exports.cambio_estado_coordinacion_bpm = async(campos) => {
    if(('embarque_id' in campos) && ('cod_file' in campos) && ('cod_estado_actual' in campos) && ('cod_estado_siguiente' in campos)){
        //Validar que exista la coordinacion
        const fila_embarque = await azureSqlClient("COORDINACION")
            .where({    
                "EMBARQUE_ID"        : campos.embarque_id,
                "ID_FILE"            : campos.cod_file.trim(),
            })        
            .first();

            if(fila_embarque){
                //confirmar si procede cambio de estado 
                //recuperar lista de estados segun el tipo 
                const fila_tipo_estados_coordinacion = await azureSqlClient("TIPO")
                                                    .where("TIPO_TABLA", "ESTADO")
                                                    .where("TIPO_DESCRIPCION","ESTADOS_COORDINACION")
                                                    .first();
                if(fila_tipo_estados_coordinacion){
                    //recuperar lista de estados,
                    const cod_tipo = fila_tipo_estados_coordinacion.TIPO_ID;
                    console_log("cod tipo",cod_tipo);
                    const lista_estados = await azureSqlClient("ESTADO")
                                        .where("TIPO_ID", cod_tipo)
                                        .select();

                    if(lista_estados.length>0){
                        console_log("Lista de estados");
                        console_log(lista_estados);

                        //Revisar si bpm permite cambio de estado del actual al siguiente
                        const cc_cod        = fila_embarque.CENCOS_ID;
                        const cod_empresa   = fila_embarque.EMPRESA_ID;
                        const cod_tipo_embaruqe = fila_embarque.TIPO_ID_EMBARQUE;
                        const  cod_tipo_carga = fila_embarque.TIPO_ID_CARGA;


                        //bpm catalogo para centro de costo, empresa, tipo embarque y carga
                        const fila_bpm_catalogo = await azureSqlClient("BPM_CATALOGO")
                                                .where("CENCOS_ID", cc_cod)
                                                .where("EMPRESA_ID", cod_empresa)
                                                .where("TIPO_ID_EMBARQUE", cod_tipo_embaruqe)
                                                .where("TIPO_ID_CARGA", cod_tipo_carga)
                                                .first();

                        if(fila_bpm_catalogo){
                            //buscar la fila de transicion del bpm
                            const fila_transicion_bpm = await azureSqlClient("BPM_TRANSICIONES")
                                                    .where("BPMCATALOGO_ID", fila_bpm_catalogo.BPMCATALOGO_ID)
                                                    .where("ESTADO_ID_ACTUAL", campos.cod_estado_actual)
                                                    .where("ESTADO_ID_SIGUIENTE", campos.cod_estado_siguiente)
                                                    .first();
                           if(fila_transicion_bpm){

                                return {
                                    success : true,
                                    mensaje : "Fila localizada",
                                    data: fila_transicion_bpm

                                };
                           }else{
                                return {
                                    success : false,
                                    mensaje : "No existe una transicion creada para el BPM",                                    

                                };
                           }
                        }else{
                            return {
                                success : false,
                                cod_mensaje : 1033,
                                mensaje : "BPM sin catalogo para el tipo de embarque enviado"
                            }
                        }

                        return {
                            success : true,
                            data : lista_estados,
                            cod_mensaje : 1031,
                            mensaje : "Lista de estados localizada"
                        }
                    }else{
                        return {
                            success : false,
                            cod_mensaje : 1033,
                            mensaje : "No se localizan estados validos para coordinacion"
                        }
                    }

                }else{
                    return {
                        success : false,
                        cod_mensaje : 1033,
                        mensaje : "No se localiza un tipo de estado valido para coordinacion"
                    }
                }
            }else{
                return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'No fue localizada la coordinacion, valide los parametros enviados.'};
            }
    }else{
        return {
            "success" : false,
            "cod_mensaje" : 1043,
            "mensaje" : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }
}

module.exports.cambio_estado_coordinacion = async(campos) => {
    if(('embarque_id' in campos) && ('cod_file' in campos) && ('cod_estado_siguiente' in campos)){
        //Validar que exista la coordinacion
        const fila_embarque = await azureSqlClient("COORDINACION")
            .where({    
                "EMBARQUE_ID"        : campos.embarque_id,
                "ID_FILE"            : campos.cod_file.trim(),
            })        
            .first();

            if(fila_embarque){
                //confirmar si procede cambio de estado 
                //recuperar lista de estados segun el tipo 
                const fila_tipo_estados_coordinacion = await azureSqlClient("TIPO")
                                                    .where("TIPO_TABLA", "ESTADO")
                                                    .where("TIPO_DESCRIPCION","ESTADOS_COORDINACION")
                                                    .first();
                if(fila_tipo_estados_coordinacion){
                    //recuperar lista de estados,
                    const cod_tipo = fila_tipo_estados_coordinacion.TIPO_ID;
                    console_log("cod tipo",cod_tipo);
                    const lista_estados = await azureSqlClient("ESTADO")
                                        .where("TIPO_ID", cod_tipo)
                                        .select();

                    if(lista_estados.length>0){
                        //cambiar de estado coordinacion del recibo al siguiente
                        let cod_estado_actualiza = 0;
                        // ? el estado del tracking solo se toca si viene en la solicitud;
                        // ? crear la coordinacion (CTS) no lo envia y no debe reiniciarlo
                        const cod_estado_tracking = campos.cod_estado_tracking;
                        const trae_estado_tracking = cod_estado_tracking !== undefined
                            && cod_estado_tracking !== null
                            && String(cod_estado_tracking).trim() !== ""
                            && Number.isFinite(Number(cod_estado_tracking));
                        for (let index = 0; index < lista_estados.length; index++) {
                            const element = lista_estados[index];
                            if(element.ESTADO_ID == campos.cod_estado_siguiente){
                                cod_estado_actualiza = element.ESTADO_ID;
                            }
                        }

                        //actualizar estado en coordinacion
                        if(cod_estado_actualiza!=0){
                            const resultado_actu = await azureSqlClient("COORDINACION")
                            .where({    
                                "EMBARQUE_ID"        : campos.embarque_id,
                                "ID_FILE"            : campos.cod_file.trim(),
                            })
                            .update({
                                ESTADO_ID : cod_estado_actualiza,
                                ...(trae_estado_tracking ? { ESTADO_ID_TRACKING: Number(cod_estado_tracking) } : {})
                            })
                            .then(async () => {
                                //registrar bitacora cambios coordinacion
                                const res_bitacota = await insertar_bitacora_coordinacion({embarque_id : campos.embarque_id, cod_tipo : "CAMBIO_ESTADO" , json_previo : fila_embarque , json_modificacion : campos });
                                let res_documento = {}

                                if(cod_estado_actualiza == 67){
                                    res_documento = await generar_documento_solicitud_facturacion({embarque_id : campos.embarque_id})
                                }

                                return {'success' : true,
                                        "cod_mensaje" : 1032,
                                        'mensaje' : 'Estado coordinacion actualizado correctamente' ,
                                        'embarque_id' : campos.embarque_id.toString(),
                                        res_documento
                                    };
                            }).catch((e) => {
                                console_log(e.toString());
                                return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                            });

                            return resultado_actu;
                        }else{
                            return {
                                success : false,
                                cod_mensaje : 1033,
                                mensaje : "El estado enviado no es valido, revisa"
                            };
                        }
                    }else{
                        return {
                            success : false,
                            cod_mensaje : 1033,
                            mensaje : "No se localizan estados validos para coordinacion"
                        }
                    }

                }else{
                    return {
                        success : false,
                        cod_mensaje : 1033,
                        mensaje : "No se localiza un tipo de estado valido para coordinacion"
                    }
                }
            }else{
                return {'success' : false,"cod_mensaje" : 1033, 'mensaje' : 'No fue localizada la coordinacion, valide los parametros enviados.'};
            }
    }else{
        return {
            "success" : false,
            "cod_mensaje" : 1043,
            "mensaje" : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }
}

// Actualiza tracking_estado y estado_finalizado
// para ingresos/salidas aduanales
module.exports.actualizar_estado_tracking_coordinacion = async (
  campos,
  usuario,
) => {
  if (
    "embarque_id" in campos &&
    "cod_file" in campos &&
    "cod_empresa" in campos &&
    "cod_cc" in campos
  ) {
    console_log(
      "Inicia la actualiacion de estado tracking de coordinacion",
      campos.cod_cc,
      "empresa",
      campos.cod_empresa,
    );

    try {
      const fila_consulta_coor = await azureSqlClient("COORDINACION")
        .where({
          EMBARQUE_ID: campos.embarque_id,
          ID_FILE: campos.cod_file,
        })
        .first();

      if (fila_consulta_coor) {
        if (fila_consulta_coor.EMPRESA_ID != campos.cod_empresa) {
          return {
            success: false,
            cod_mensaje: 1033,
            mensaje: "No es permito modificar la empresa",
          };
        }

        if (fila_consulta_coor.CENCOS_ID != campos.cod_cc) {
          return {
            success: false,
            cod_mensaje: 1033,
            mensaje: "No es permito modificar el centro de costo",
          };
        }

        if (fila_consulta_coor.CENCOS_ID != campos.cod_cc) {
          return {
            success: false,
            cod_mensaje: 1033,
            mensaje: "No es permito modificar el tipo de embarque",
          };
        }

        // ? el cierre del flujo (estado + registro de carga en el servicio
        // ? de reportes) queda en una sola transaccion: si el registro falla,
        // ? no avanza el estado ni se mueve el stock
        // ? el registro solo aplica en la transicion real 0 -> 1 de
        // ? ESTADO_FIN_TRACKING (retroceder y volver a avanzar el ultimo
        // ? paso no duplica movimientos)
        const cierre_flujo =
          campos.estado_fin === true ||
          ["true", "1"].includes(
            String(campos.estado_fin ?? "").trim().toLowerCase(),
          );
        const transicion_cierre =
          cierre_flujo && !Number(fila_consulta_coor.ESTADO_FIN_TRACKING);

        const resultado_crea = await azureSqlClient.transaction(async (trx) => {
          // ? El movimiento del tracking se valida y escribe antes de tocar
          // ? COORDINACION, dentro de la misma transacción: si el grafo o los
          // ? permisos rechazan la rama, no queda un estado avanzado sin
          // ? historial. Con trx, actualiza_estado_cod_interno no abre otra
          // ? transacción ni envía correos (se envían al confirmar esta).
          const fila_det_track = await trx("TRACKING_COORDINACION")
            .where("EMBARQUE_ID", campos.embarque_id)
            .first();

          if (fila_det_track) {
            const actualiza_estado = await actualiza_estado_cod_interno(
              {
                cod_interno: fila_det_track.SEG_COORD_ID,
                cod_estado: campos.cod_estado_tracking,
                estado_final: campos.estado_fin,
                paso_descripcion: campos.paso_descripcion,
                fecha_segui: campos.fecha_segui,
                observacion: campos.observacion,
                // ? Bifurcaciones: la rama elegida del motor global
                // ? (direccion + transicion + nodo destino) viaja al motor, que
                // ? valida el grafo y estampa el nodo; sin transicion el
                // ? payload legacy por indice sigue igual. cod_tipo_cord
                // ? resuelve el proceso cuando la modalidad de la fila no
                // ? alcanza (familias TRACK_GEST_ADUA / TRACK_ADUA_SAP).
                direccion: campos.direccion,
                cod_bpmtransicion: campos.cod_bpmtransicion,
                cod_bpmnodo: campos.cod_bpmnodo,
                cod_tipo_cord: fila_consulta_coor.TIPO_ID_EMBARQUE,
                cod_tipo_tracking: campos.cod_tipo_tracking,
              },
              usuario,
              trx,
            );

            if (actualiza_estado?.success === false) {
              throw new Error(
                actualiza_estado.error ||
                  actualiza_estado.mensaje ||
                  "No fue posible actualizar el estado del seguimiento",
              );
            }
          }

          const resultado_update = await trx("COORDINACION")
            .where({
              EMBARQUE_ID: campos.embarque_id,
              ID_FILE: campos.cod_file,
            })
            .update({
              ESTADO_ID_TRACKING:
                "cod_estado_tracking" in campos ? campos.cod_estado_tracking : 0,
              ESTADO_FIN_TRACKING:
                "estado_fin" in campos ? campos.estado_fin : false,
            });

          console_log(
            "Estado tracking coordinacion actualizado ID:",
            campos.embarque_id,
            "cod respuesta",
            resultado_update,
          );
          console_log("registar en historico la actualizacion");

          let registro_carga = null;
          if (transicion_cierre) {
            registro_carga = await registrar_carga_al_cerrar_tracking(
              trx,
              fila_consulta_coor,
            );

            if (!registro_carga.success) {
              const error_registro = new Error(
                registro_carga.mensaje ||
                  registro_carga.error ||
                  `Error al registrar la carga del embarque (cod ${registro_carga.cod_mensaje ?? "desconocido"})`,
              );
              error_registro.mensaje_carga = registro_carga.mensaje;
              throw error_registro;
            }
          }

          return registro_carga;
        })
          .then(async (registro_carga) => {

              /* 
                ? --------- envia notificacion (correo) en cada actualizacion de estado tracking ---------
              */

              // ? Flujo de contactos seleccionados (tracking global): el host
              // ? manda `notificar_paso_actual` y los correos elegidos en
              // ? `contactos`; solo se notifica cuando el paso lo pide y a esos
              // ? contactos.
              const usa_contactos_seleccionados = "notificar_paso_actual" in campos;
              const debe_notificar = usa_contactos_seleccionados
                ? campos.notificar_paso_actual === true ||
                  ["true", "1"].includes(
                    String(campos.notificar_paso_actual ?? "").trim().toLowerCase(),
                  )
                : true;

              if (debe_notificar) {
                let correos = [
                  "edgar.saban@cropa.com.gt",
                  "luis.vasquez@cropa.com.gt",
                ];

                if (usa_contactos_seleccionados) {
                  if (Array.isArray(campos.contactos)) {
                    campos.contactos.forEach((contacto) => {
                      const correo =
                        typeof contacto === "string" ? contacto : contacto?.email;
                      if (typeof correo === "string" && correo.trim() !== "") {
                        correos.push(correo.trim());
                      }
                    });
                  }
                } else {
                  const contactos = await listar_coordinacion_contactos({
                    embarque_id: campos.embarque_id,
                  });

                  if (contactos?.data?.length > 0) {
                    contactos.data.forEach((element) => {
                      correos.push(element.ENTIDAD_CONTACTO_EMAIL);
                    });
                  }

                  if (usuario?.USUARIO_CORREO) {
                    correos.push(usuario.USUARIO_CORREO);
                  }
                }

                correos = [...new Set(correos.filter(Boolean))];
                const correos_envia = correos.join(", ");

                // ? crea notificacion nueva
                const notificacion = await insertar_notificacion({
                  cod_tipo: 245,
                }); // ? 245 = NOTIFICACION_CORREO
                const cod_notificacion = notificacion.cod_notificacion;
                console.log({ cod_notificacion });

              const cod_usu_actualiza = await azureSqlClient(
                "USUARIO_EMPLEADO_PUESTO",
              )
                .where("USUARIO_ID", usuario.USUARIO_ID)
                .first();

              let nombre_envia = "Gestion Tracking";

              if (cod_usu_actualiza) {
                const datos_empleado = await azureSqlClient("EMPLEADO")
                  .where("EMPLEADO_ID", cod_usu_actualiza.EMPLEADO_ID)
                  .first();

                if (datos_empleado) {
                  nombre_envia = `${datos_empleado.EMPLEADO_NOMBRES} ${datos_empleado.EMPLEADO_APELLIDOS}`;
                }
              }

              // ? El aviso describe el paso EJECUTADO (el que se deja), igual
              // ? que el historial (DET_TRACKING_COORDINACION
              // ? .ESTTRA_DESCRIPCION_KB): el host lo manda en
              // ? `paso_descripcion`. El nodo BPM vigente se relee despues de
              // ? actualiza_estado_cod_interno, asi que BPMNODO_ID_ACTUAL ya
              // ? apunta al DESTINO del movimiento y no sirve para el aviso:
              // ? solo se usa cuando el paso no viene en el payload.
              const fila_track_nodo = await azureSqlClient("TRACKING_COORDINACION")
                .where("EMBARQUE_ID", campos.embarque_id)
                .first("BPMNODO_ID_ACTUAL", "ESTADO_ID_COORD");

              let descripcion_estado =
                typeof campos.paso_descripcion === "string"
                  ? campos.paso_descripcion.trim()
                  : "";

              // ? Al finalizar (ESTADO_ID_COORD 42) sigue "SOLICITUD
              // ? CONFIRMADA" igual que el caso legacy.
              if (cierre_flujo || fila_track_nodo?.ESTADO_ID_COORD === 42) {
                descripcion_estado = "SOLICITUD CONFIRMADA";
              } else if (descripcion_estado === "" && fila_track_nodo?.BPMNODO_ID_ACTUAL) {
                const nodo_track = await azureSqlClient("BPM_NODO")
                  .where("BPMNODO_ID", `${fila_track_nodo.BPMNODO_ID_ACTUAL}`)
                  .first("BPMNODO_DESCRIPCION");
                if (nodo_track) {
                  descripcion_estado = nodo_track.BPMNODO_DESCRIPCION;
                }
              }

              if (descripcion_estado === "") {
              // ? recupera descripcion de estado que se actualiza
              const cod_tipo_tra = await azureSqlClient("TIPO_RELACION")
                .where("TIPO_PADRE_ID", fila_consulta_coor.TIPO_ID_EMBARQUE)
                .where("ES_TRACKING", "1")
                .first();

              if (cod_tipo_tra) {
                // ? recuperar bpm proceso
                const bpm_proceso = await azureSqlClient("BPM_PROCESO")
                  .where("TIPO_ID", cod_tipo_tra.TIPO_ID)
                  .first();

                if (bpm_proceso) {
                  // ? recupearr los nodos
                  const notdos_bpm = await azureSqlClient("BPM_NODO")
                    .where("BPMPROCESO_ID", bpm_proceso.BPMPROCESO_ID)
                    .select();

                  if (notdos_bpm.length > 0) {
                    console_log(
                      "Inicia a recorrer para crear lista de nodos activos",
                    );
                    console_log(notdos_bpm);

                    const lista_nodos = [];
                    notdos_bpm.forEach((element) => {
                      lista_nodos.push(element.BPMNODO_ID);
                    });

                    // ? recuperar cambios de estado
                    const lista_transciones = await azureSqlClient(
                      "BPM_TRANSICION",
                    )
                      .whereIn("BPMNODO_ID", lista_nodos)
                      .orderBy("BPMTRANSICION_ID", "ASC")
                      .select();

                    if (lista_transciones.length > 0) {
                      let cod_bpm_transicion = 0;

                      console_log(
                        "llega hasta recuperar el id del nodo a mostrar des",
                      );

                      lista_transciones.forEach((element, index) => {
                        if (campos.cod_estado_tracking == index + 1) {
                          // ? obtiene cod bpm transicion
                          cod_bpm_transicion = element.BPMNODO_ID;
                        }
                      });

                      // ? si es diferente de 0 el cod del bpm buscarlo
                      if (
                        campos.cod_estado_tracking > lista_transciones.length
                      ) {
                        descripcion_estado = "SOLICITUD CONFIRMADA";
                      } else if (cod_bpm_transicion === 0) {
                        descripcion_estado = "SOLICITUD RECHAZADA";
                      } else if (cod_bpm_transicion > 0) {
                        console_log(
                          "si se localiza un nodo para la posicion actual del estado",
                          cod_bpm_transicion,
                        );
                        const desc_nodo = await azureSqlClient("BPM_NODO")
                          .where("BPMNODO_ID", cod_bpm_transicion)
                          .first();

                        if (desc_nodo) {
                          console_log(
                            "Estado localizado en el nodo",
                            desc_nodo.BPMNODO_DESCRIPCION,
                          );
                          descripcion_estado = desc_nodo.BPMNODO_DESCRIPCION;
                        }
                      }
                    }
                  }
                }
              } else {
                console_log(
                  "No fue localizado el tipo de embarque en tipo relacion",
                );
              }
              } // ? fin fallback indice lineal

              // ? recuperar formato a enviar
              cuerpo = await formatoCorreoDigital({
                tipo_registro: fila_consulta_coor.TIPO_CORRDINACION_DESC,
                embarque_id: campos.embarque_id,
                desc_estado: descripcion_estado.toUpperCase(),
                observacion: campos.observacion,
              });

              // ? crea notificacion correo
              const notificacionCorreo = await insertar_notificacion_correo({
                cod_notificacion,
                autor: nombre_envia,
                asunto: `Actualización Estado | Gestión Aduanal No. ${campos.embarque_id}`,
                nombre: nombre_envia,
                lista_distribucion: correos_envia,
                version: "0.0.1",
                html_doc: cuerpo,
              });

              console.log({
                cod_notificacion_correo:
                  notificacionCorreo.cod_notificacion_correo,
              });
            }

            await insertar_bitacora_coordinacion({
              embarque_id: campos.embarque_id.toString(),
              cod_tipo: "CAMBIO_ESTADO",
              json_modificacion: campos,
              json_previo: fila_consulta_coor,
            });

            return {
              success: true,
              cod_mensaje: 1041,
              mensaje: "Estado tracking coordinacion actualizado correctamente",
              cod_embarque: campos.embarque_id.toString(),
              cod_file: campos.cod_file,
              ...(registro_carga ? { carga_registrada: registro_carga } : {}),
            };
          })
          .catch((e) => {
            console_log(e.toString());
            return {
              success: false,
              cod_mensaje: 1042,
              error: e.toString(),
              ...(e.mensaje_carga ? { mensaje: e.mensaje_carga } : { mensaje: e.message }),
            };
          });

        return resultado_crea;
      } else {
        return {
          success: false,
          cod_mensaje: 1033,
          mensaje:
            "No fue localizada la coordinacion, valide los parametros enviados.",
        };
      }
    } catch (error) {
      console_log(error.toString());
      return { success: false, cod_mensaje: 1042, error: e.toString() };
    }
  } else {
    return {
      success: false,
      cod_mensaje: 1038,
      mensaje: "Faltan parametros requeridos, revisa tu documentacion",
    };
  }
};

// Anulacion de coordinacion para gestion aduanal
// Estado -> ANULADO y actualizacion de tracking (descripcion)
// Envia correo a los contactos
module.exports.anular_coordinacion = async (
  campos,
  // ? mismo motivo del tracking: el usuario llega en req.user, no del
  // ? global compartido entre peticiones concurrentes
  usuario,
) => {
  const parametrosRequeridos = ["embarque_id", "observacion"];

  const parametrosFaltantes = obtenerCamposFaltantes(
    campos,
    parametrosRequeridos,
  );

  if (parametrosFaltantes.length === 0) {
    try {
      const paso_observacion = "GESTION ANULADA";

      const resultadoTransaccion = await azureSqlClient.transaction(async (trx) => {
        const coordinacion_encontrado = await trx("COORDINACION")
          .where("EMBARQUE_ID", campos.embarque_id)
          .first();

        if (!coordinacion_encontrado) {
          return null;
        }

        const estado_anulado = await trx({ T: "TIPO" })
          .leftJoin({ E: "ESTADO" }, function () {
            this.on("E.TIPO_ID", "=", "T.TIPO_ID");
          })
          .where("T.TIPO_TABLA", "ESTADO")
          .where("T.TIPO_DESCRIPCION", "ESTADOS_COORDINACION")
          .where("E.ESTADO_DESCRIPCION", "ANULADO")
          .select("E.ESTADO_ID")
          .first();

        if (!estado_anulado) {
          throw new Error(
            "No fue localizado el estado ANULADO para coordinaciones.",
          );
        }

        const resultado = await trx("COORDINACION")
          .where("EMBARQUE_ID", campos.embarque_id)
          .update({
            ESTADO_ID: estado_anulado.ESTADO_ID,
          });

        console_log(
          "Coordinacion anulada ID:",
          campos.embarque_id,
          "cod respuesta",
          resultado,
        );

        return coordinacion_encontrado;
      });

      if (!resultadoTransaccion) {
        return {
          success: false,
          cod_mensaje: 1033,
          mensaje:
            "No fue localizada la coordinacion, valide los parametros enviados.",
        };
      }

      const fila_det_track = await azureSqlClient("TRACKING_COORDINACION")
        .where("EMBARQUE_ID", campos.embarque_id)
        .first();

      if (fila_det_track) {
        const resultado_tracking = await actualiza_estado_cod_interno({
          cod_interno: fila_det_track.SEG_COORD_ID,
          cod_estado: fila_det_track.ESTADO_ID_ACTUAL,
          estado_final: true,
          paso_descripcion: paso_observacion,
          fecha_segui: new Date(),
          observacion: campos.observacion,
        }, usuario);

        if (resultado_tracking?.success === false) {
          throw new Error(
            resultado_tracking.error ||
              resultado_tracking.mensaje ||
              "No fue posible actualizar el tracking de coordinacion",
          );
        }
      }

      const contactos = await listar_coordinacion_contactos({
        embarque_id: campos.embarque_id,
      });
      const notificacion = await insertar_notificacion({ cod_tipo: 245 });

      if (!notificacion?.success) {
        throw new Error(notificacion?.error || notificacion?.mensaje);
      }

      const cod_usu_actualiza = await azureSqlClient("USUARIO_EMPLEADO_PUESTO")
        .where("USUARIO_ID", usuario.USUARIO_ID)
        .first();

      let nombre_envia = "Gestion Tracking";
      if (cod_usu_actualiza) {
        const datos_empleado = await azureSqlClient("EMPLEADO")
          .where("EMPLEADO_ID", cod_usu_actualiza.EMPLEADO_ID)
          .first();

        if (datos_empleado) {
          nombre_envia = `${datos_empleado.EMPLEADO_NOMBRES} ${datos_empleado.EMPLEADO_APELLIDOS}`;
        }
      }

      const correos = [
        "edgar.saban@cropa.com.gt",
        "luis.vasquez@cropa.com.gt",
      ];

      contactos.data.forEach((contacto) => {
        correos.push(contacto.ENTIDAD_CONTACTO_EMAIL);
      });

      correos.push(usuario.USUARIO_CORREO)

      const cuerpo = await formatoCorreoDigital({
        tipo_registro: resultadoTransaccion.TIPO_CORRDINACION_DESC,
        embarque_id: campos.embarque_id,
        desc_estado: paso_observacion,
        observacion: campos.observacion,
      });

      const notificacionCorreo = await insertar_notificacion_correo({
        cod_notificacion: notificacion.cod_notificacion,
        autor: nombre_envia,
        asunto: `Actualización Estado | Gestión Aduanal No. ${campos.embarque_id}`,
        nombre: nombre_envia,
        lista_distribucion: correos.join(", "),
        version: "0.0.1",
        html_doc: cuerpo,
      });

      if (!notificacionCorreo?.success) {
        throw new Error(notificacionCorreo?.error || notificacionCorreo?.mensaje);
      }

      console.log({
        cod_notificacion_correo: notificacionCorreo.cod_notificacion_correo,
      });

      const resultado_bitacora = await insertar_bitacora_coordinacion({
        embarque_id: campos.embarque_id.toString(),
        cod_tipo: "CAMBIO_ESTADO",
        json_modificacion: { ...campos },
        json_previo: resultadoTransaccion,
      });

      if (resultado_bitacora?.success === false) {
        throw new Error(resultado_bitacora.error || resultado_bitacora.mensaje);
      }

      return {
        success: true,
        cod_mensaje: 1041,
        mensaje: "Coordinacion anulada correctamente",
        cod_embarque: campos.embarque_id.toString(),
      };
    } catch (error) {
      const numeroError =
        error.number ??
        error.originalError?.number ??
        error.originalError?.info?.number;
      console.log("Error al registrar anulacion de coordinacion", {
        message: error.message,
        number: numeroError,
      });

      if (Number(numeroError) === 547) {
        return {
          success: false,
          cod_mensaje: 1047,
          mensaje:
            "Uno de los valores relacionados no existe o viola una restriccion de la base de datos",
        };
      }

      return {
        success: false,
        cod_mensaje: 1042,
        error: "Error al registrar anulacion de coordinacion",
      };
    }
  } else {
    return {
      success: false,
      cod_mensaje: 1043,
      mensaje: "Faltan parametros requeridos",
      parametros_faltantes: parametrosFaltantes,
    };
  }
};

// Seguimiento de CTS (CRM) que nace con la coordinacion creada desde la cotizacion (#532).
// Tipo 35 = SEGUIMIENTO_COD_TIPO_CTS del front: la carta lo lista por el asunto «[embarque]».
const TIPO_ACTIVIDAD_SEGUIMIENTO_CTS = 35;
const crear_seguimiento_cts_coordinacion = async ({ embarque_id, cotizacion, asesor, usuario }) => {
    try {
        // require diferido: actividades no se carga al iniciar este controlador
        const { insertar_actividad } = require("../../actividades/actividades");
        const existente = await azureSqlClient("ACTIVIDAD")
            .where("TIPO_ID", TIPO_ACTIVIDAD_SEGUIMIENTO_CTS)
            .where("ACTIVIDAD_COD_DOCUMENTO", `${embarque_id}`)
            .first("ACTIVIDAD_ID");
        if (existente) return { success: true, cod_actividad: existente.ACTIVIDAD_ID };

        const res = await insertar_actividad({
            asunto: `Coordinación: [${embarque_id}]`,
            descripcion: `SEGUIMIENTO CTS COTIZACIÓN #${cotizacion.COD_COTIZACION_CABECERA}`,
            cod_tipo: TIPO_ACTIVIDAD_SEGUIMIENTO_CTS,
            fecha_programada: await cropa_fecha_hora_actual(),
            cod_cliente: cotizacion.ENTIDAD_ID,
            contactos: cotizacion.ENTIDADCONTACTO_ID ? [cotizacion.ENTIDADCONTACTO_ID] : [],
            cod_emp: cotizacion.COD_EMPRESA,
            cod_cc: cotizacion.COD_CC,
            cod_asesor: asesor || usuario?.USUARIO_ID,
            cod_estado: 23,
            cod_documento: `${embarque_id}`
        });
        if (!res?.success) console_log("No se creo el seguimiento de CTS del embarque", embarque_id, res);
        return res;
    } catch (e) {
        console_log("Error al crear el seguimiento de CTS del embarque", embarque_id, e.toString());
        return { success: false, error: e.toString() };
    }
};

module.exports.crear_coordinacion_cotizacion = async (campos, usuario) => {
    if('cod_cotizacion_cabecera' in campos){
            
        //usuario_crea tomar el que lo envia
        //El estado del embarque yo lo coloco como inicial

        console_log("Inicia la creacion de coordinacion en base a la cotizacion no.", campos.cod_cotizacion_cabecera);

        const cotizacion = await azureSqlClient({ CC: "COTIZACION_CABECERA" })
        .leftJoin({ PEO: "PUNTO_ENLACE" }, function () {
            this.on( 'PEO.PUNTOENLACE_ID', '=', 'CC.PUNTOENLACE_ORIGEN_ID');
        }) 
        .leftJoin({ PED: "PUNTO_ENLACE" }, function () {
            this.on( 'PED.PUNTOENLACE_ID', '=', 'CC.PUNTOENLACE_DESTINO_ID');
        }) 
        .where('CC.COTIZACIONCABECERA_ID', `${campos.cod_cotizacion_cabecera}`)
        .first(
            'CC.COTIZACIONCABECERA_ID AS COD_COTIZACION_CABECERA',
            'CC.EMPRESA_ID AS COD_EMPRESA',
            'CC.CENCO_ID AS COD_CC',
            'CC.COTIZACIONCABECERA_FECHA AS FECHA_CREACION',
            'CC.COTCAB_FECHA_APROBACION AS FECHA_APROBACION',
            'CC.ENTIDAD_ID',
            'CC.ENTIDADCONTACTO_ID',
            'CC.TIPO_SERVICIO_ID AS COD_TIPO_SERVICIO', 
            'CC.TIPO_TRANSPORTE_ID AS COD_TIPO_TRANSPORTE', 
            'CC.TIPO_CARGA_ID AS COD_TIPO_CARGA',
            'CC.CLASIFICACION_CARGA_ID AS COD_CLASIFICACION_CARGA',
            'CC.INCOTERM_ID',
            'CC.TIPO_PAGO_ID AS COD_TIPO_PAGO',

            'CC.PUNTOENLACE_ORIGEN_ID AS COD_PUNTOENLACE_ORIGEN',
            'PEO.PAIS_ID AS COD_PAIS_ORIGEN', 
            'PEO.TIPO_ID AS COD_TIPO_PUNTOENLACE_ORIGEN', 

            'CC.PUNTOENLACE_DESTINO_ID AS COD_PUNTOENLACE_DESTINO',
            'PED.PAIS_ID AS COD_PAIS_DESTINO', 
            'PED.TIPO_ID AS COD_TIPO_PUNTOENLACE_DESTINO', 

            'CC.ESTADO_ID AS COD_ESTADO'
        );

        if(!cotizacion){
            console_log("Cotizacion no localizado, no es posible crear la coordinacion");
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'Cotizacion no localizada, no es posible crear la coordinacion'};
        }

        const cotizacion_detalle = await azureSqlClient("COTIZACION_DETALLE")
            .where({
                COTIZACIONCABECERA_ID: campos.cod_cotizacion_cabecera,
                ESTADO_ID : 1
            })
            .first();

        if(!cotizacion_detalle){
            console_log("No existe una version de cotización valida, no es posible crear la coordinacion");
            return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe una version de cotización valida, no es posible crear la coordinacion'};
        }

        //recuperar id_file
        //obtener primer string del cc
        const fila_centro_costo = await azureSqlClient("CENTRO_COSTO")
            .where({
                EMPRESA_ID   : cotizacion.COD_EMPRESA,
                CENCOS_ID    : cotizacion.COD_CC
            })
            .first();
        
        const centro_costo_abrv = fila_centro_costo ? fila_centro_costo.CENCOS_CODCROPA[0] : '';

        if (centro_costo_abrv == ''){
            console_log("El centro de costo no tiene CODCROPA, validar");
            return {"success" : false, "cod_mensaje" : 1047,"mensaje" : "El centro de costo no tiene CODCROPA, validar"};
        }

        // VALIDAR QUE NO EXISTA UNA COORDINACION CREADA PREVIAMENTE
        //CON ESOS PARAMETROS
        // const fila_consulta_coor = await azureSqlClient("COORDINACION")
        // .where({
        //     "COTIZACIONCABECERA_ID"     : cotizacion.COD_COTIZACION_CABECERA         
        // })
        // .first();

        // if(fila_consulta_coor){
        //     console_log("No es posible crear la coordinacion, ya que existe una creada previamente");
        //     return {
        //         success : false,
        //         "cod_mensaje" : 1047,
        //         mensaje : "No es posible crear la coordinacion, ya que existe una creada previamente",
        //         embarque_id : fila_consulta_coor.EMBARQUE_ID,
        //         cod_file    : fila_consulta_coor.ID_FILE
        //     };
        // }

        //obtener asesor
        let consulta_operador = await obtener_mejor_asignacion_cts({
            entidad_id: cotizacion.ENTIDAD_ID,
            cod_tipo_embarque: cotizacion.COD_TIPO_TRANSPORTE,
            cod_cc: cotizacion.COD_CC,
            cod_empresa: cotizacion.COD_EMPRESA,
        })
        const asesor = !!consulta_operador ? consulta_operador["COD_USUARIO"] : cotizacion_detalle.USUARIO_ID

        //obtener el anio de crecion
        const fecha = moment();
        const anio = fecha.format("YY");

        //recuperar lista de tipos coordinacion
        const fila_tipo_emb = await azureSqlClient("TIPO")
                            .where("TIPO_TABLA", "TRANSPORTE")
                            .where("TIPO_ID", cotizacion.COD_TIPO_TRANSPORTE)
                            .first();
        const abrev_trans_emb = fila_tipo_emb ? fila_tipo_emb.TIPO_DESCRIPCION[0] : '';

        if(abrev_trans_emb ==''){
            console_log("El tipo de embarque / transporte no esta definido, revisar");
            return {"success" : false, "cod_mensaje" : 1047,"mensaje" : "El tipo de embarque / transporte no esta definido, revisar"};
        }

        //Recuperar correlativo file
        const  correlativo_file = await recuperaAcualizaCorrelativoTabla({'tabla' : 'COORDINACION', cod_cc :  cotizacion.COD_CC, cod_empresa : cotizacion.COD_EMPRESA });
        if(correlativo_file ==0){
            console_log("Revisa los correlativos, tu centro de costo no tiene definido");
            return {"success" : false, "cod_mensaje" : 1042,"mensaje" : "Revisa los correlativos, tu centro de costo no tiene definido"};            
        }
        
        console_log("Correlativo File", String(correlativo_file));
        const no_corre_file_ = String(correlativo_file).padStart(6,'0');
        const cod_file = await genera_cod_file(centro_costo_abrv, abrev_trans_emb, anio,no_corre_file_);

        const servicio = await azureSqlClient({TR:"TIPO_RELACION"})
        .where('TR.TIPO_ID',`${cotizacion.COD_TIPO_SERVICIO}`)
        .where('TR.TIPO_PADRE_ID',`${cotizacion.COD_TIPO_TRANSPORTE}`)
        .where('TR.ESTADO_ID', 1)
        .first(
            "TR.TIPORELACION_ID",
        );
        
        //registrar en coordinacion
       const resultado_crea = await azureSqlClient("COORDINACION")
        .insert({            
            "EMPRESA_ID"                : cotizacion.COD_EMPRESA,
            "CENCOS_ID"                 : cotizacion.COD_CC,
            "TIPO_ID_EMBARQUE"          : cotizacion.COD_TIPO_TRANSPORTE,
            "ENTIDAD_ID_CLI"            : cotizacion.ENTIDAD_ID,            
            "ID_FILE"                   : cod_file,
            "FECHA_CREACION"            : await cropa_fecha_hora_actual(),
            "PAIS_ID_ORIGEN"            : cotizacion.COD_PAIS_ORIGEN,
            "PAIS_ID_DESTINO"           : cotizacion.COD_PAIS_DESTINO,          
            "PUNTOENLACE_ID_ORIGEN"     : cotizacion.COD_PUNTOENLACE_ORIGEN,
            "PUNTOENLACE_ID_DESTINO"    : cotizacion.COD_PUNTOENLACE_DESTINO,
            "USUARIO_ID_CREA"           : usuario.USUARIO_ID,
            "ID_SERVICIO"               : servicio?.TIPORELACION_ID,
            "TIPO_ID_CARGA"             : cotizacion.COD_TIPO_CARGA,
            "CLASIFICACION_CARGA_ID"    : cotizacion.COD_CLASIFICACION_CARGA,
            "INCOTERM_ID"               : cotizacion.INCOTERM_ID,
            "TIPO_ID_PAGO"              : cotizacion.COD_TIPO_PAGO,
            "ESTADO_ID"                 : 75,
            "USUARIO_ID_ASESOR"         : asesor,
            "COTIZACIONCABECERA_ID"     : cotizacion.COD_COTIZACION_CABECERA,
            "CONTACTO_ID_CLIENTE"       : cotizacion.ENTIDADCONTACTO_ID,
            "VERSION"                   : 1
        })
        .returning("EMBARQUE_ID")
        .then(async (id_coordinacion) => {
            console.log('Nueva Coordinacion ID:' , id_coordinacion);
            console_log("Registra en historico coordinacion");
            campos.cod_file = cod_file;
            await insertar_bitacora_coordinacion({
                embarque_id : id_coordinacion[0]["EMBARQUE_ID"].toString(),
                cod_tipo : "CREACION",
                json_modificacion : {
                    ...cotizacion,
                    cod_file,
                    usuario_id_crea: usuario.USUARIO_ID,
                    usuario_id_asesor: asesor
                }
            });
            await copiar_datos_cotizacion_embarque({embarque_id: id_coordinacion[0]["EMBARQUE_ID"].toString(), embarque_version: 1, cod_cotizaciondetalle: cotizacion_detalle.COTIZACIONDETALLE_ID})
            await azureSqlClient("TRACKING_COORDINACION")
              .insert({
                      EMPRESA_ID                      : cotizacion.COD_EMPRESA,
                      CENCOS_ID                       : cotizacion.COD_CC,
                      ENTIDAD_ID_COORD                : cotizacion.ENTIDAD_ID,
                      COORD_FECHA_CREA                : await cropa_fecha_hora_actual(),
                      COORD_CARRIER                   : null,
                      COORD_CARRIER_NOMBRE            : null,
                      COORD_MODALIDAD                 : abrev_trans_emb,
                      COORD_FECHA_ULTIMO_SEGUIMIENTO  : await cropa_fecha_hora_actual(),
                      ASESOR                          : usuario.USUARIO_ID,
                      EMBARQUE_ID                     : id_coordinacion[0]["EMBARQUE_ID"].toString()
              })
              .then(async () => {
                  console_log("Registro en tracking coordinacion agregado correctamente azure");

                  const fila_det_track = await azureSqlClient("TRACKING_COORDINACION")
                                              .where("EMBARQUE_ID", id_coordinacion[0]["EMBARQUE_ID"].toString())
                                              .first();

                  if(fila_det_track){
                      //registra en det tracking
                      await actualiza_estado_cod_interno({
                          cod_interno : fila_det_track.SEG_COORD_ID,
                          cod_estado  : 1,
                          estado_final : null,
                          paso_descripcion : null,
                          fecha_segui : new Date(),
                          observacion : "CREACION DE SOLICITUD"
                      }, usuario);
                  }


              }).catch(async (e) => {
                  console_log(e);
                  console_log("No fue posible crear el resgistro en tracking coordinacion");
              });
            // Seguimiento de CTS (CRM, #532): se crea solo al crear la coordinacion desde la cotizacion,
            // ya no a mano desde la carta. Actividad tipo 35 del operador asignado, con el asunto que
            // reconoce la carta («Coordinacion: [embarque]») y el embarque como documento. Si falla, la
            // coordinacion queda creada igual.
            await crear_seguimiento_cts_coordinacion({
                embarque_id : id_coordinacion[0]["EMBARQUE_ID"].toString(),
                cotizacion,
                asesor,
                usuario
            });
            return {'success' : true,
                    "cod_mensaje" : 1041,
                    'mensaje' : 'Coordinacion creada correctamente' ,
                    'cod_embarque' : id_coordinacion[0]["EMBARQUE_ID"].toString(),
                    'cod_file': cod_file,
                    'usuario_id_asesor': asesor
                };
        }).catch((e) => {
            console_log(e.toString());
            return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
        });

        return resultado_crea;       

    }else{
        return {
            "success" : false,
            "cod_mensaje" : 1043,
            "mensaje" : "Faltan parametros requeridos, revisa tu documentacion"
        };
    }

}

async function genera_cod_file(cc,transporte,anio,correlativo_fle){
    return `${cc}${transporte}${anio}${correlativo_fle}`;
}

module.exports.get_resumen_coordinacion = async (campos) => {
    if(!!campos.token){
        try {
            const payload = jwt.verify(campos.token, process.env.CLAVE_TOKEN_PUBLICO);
            if(!payload.embarque_id){
                throw Error('Datos del token invalidos')
            }
            campos.embarque_id = payload.embarque_id
        } catch (error) {
            console_log(error.message)
            return {'success' : false,"cod_mensaje" : 1048, 'mensaje' : error.message};
        }
    }

    const { embarque_id } = campos

    if(!embarque_id) return {}

    const coordinacion = await azureSqlClient({CO:"COORDINACION"})                          
        .where("CO.EMBARQUE_ID", `${embarque_id}`)    
        .first(
            "CO.TIPO_ID_EMBARQUE",
            "CO.ENTIDAD_ID_CLI",
            "CO.PAIS_ID_ORIGEN",
            "CO.PAIS_ID_DESTINO",
            "CO.PUNTOENLACE_ID_ORIGEN",
            "CO.PUNTOENLACE_ID_DESTINO",
            "CO.ID_SERVICIO",
            "CO.TIPO_ID_CARGA",
            "CO.CLASIFICACION_CARGA_ID",
            "CO.INCOTERM_ID",
            "CO.TIPO_ID_PAGO",
            "CO.ESTADO_ID",
            "CO.OBSERVACIONES",
            "CO.ENTIDAD_ID_SHIPPER",
            "CO.ENTIDAD_ID_CONSIGNATARIO",
            "CO.ENTIDAD_ID_ESTACION",
            "CO.JSON_ATRIBUTOS_OPCIONALES",
            "CO.PELIGROSIDAD",
            "CO.NIT_EXP",
            "CO.NOMBRE_EXP",
            "CO.DIRECCION_EXP",
            "CO.CONTACTO_ID_SHIPPER",       
            "CO.CONTACTO_ID_CONSIGNATARIO", 
            "CO.CONTACTO_ID_CLIENTE",       
            "CO.JSON_DOCUMENTOS",
            "CO.ID_FILE as COD_FILE",
        )

    if(!coordinacion){
        return {}
    }

    const consulta_fechas = await lista_coordinacion_fechas_mov({embarque_id})
    const fechas = consulta_fechas.data.map(fecha => ({
        "ID_FECHA_REG_EMBARQUE": fecha.ID_FECHA_REG_EMBARQUE, 
        "EMB_LEGS_ID": fecha.EMB_LEGS_ID, 
        "ID_FECHA_TIPO": fecha.ID_FECHA_TIPO, 
        "NOMENCLATURA": fecha.NOMENCLATURA, 
        "FECHA": fecha.FECHA, 
        "OBSERVACION": fecha.OBSERVACION, 
        "ESTADO_ID": fecha.ESTADO_ID, 
    }))

    const consulta_cargas = await listar_coordinacion_carga({embarque_id})
    const cargas = consulta_cargas.data.map(carga => ({
        "EMB_CARGA_ID": carga.EMB_CARGA_ID,
        "BULTOS": carga.BULTOS,
        "TIPO_ID_UNIDAD_MEDIDA": carga.TIPO_ID_UNIDAD_MEDIDA,
        "TIPO_ID_UNIDAD_PESO": carga.TIPO_ID_UNIDAD_PESO,
        "PESO": carga.PESO,
        "VOLUMEN": carga.VOLUMEN,
        "ALTO": carga.ALTO,
        "ANCHO": carga.ANCHO,
        "LARGO": carga.LARGO,
        "METROS_CUBICOS": carga.METROS_CUBICOS,
        "CW": carga.CW,
        "VALOR": carga.VALOR,
        "ESTADO_ID": carga.ESTADO_ID,
        "DESCRIPCION_CARGA": carga.DESCRIPCION_CARGA,
        "PAIS_ID_ORIGEN": carga.PAIS_ID_ORIGEN,
        "PARTIDA_ARANCELARIA": carga.PARTIDA_ARANCELARIA,
        "REGIMEN_ADUANAL": carga.REGIMEN_ADUANAL,
        "DEFINITIVO_GENERAL": carga.DEFINITIVO_GENERAL,
        "ZONA_FRANCA": carga.ZONA_FRANCA,
        "VALOR_DECLARADO_ADUANA": carga.VALOR_DECLARADO_ADUANA,
        "REPESO": carga.REPESO,            
        "PESO_NETO": carga.PESO_NETO,
        "COD_TIPO_EMBALAJE": carga.COD_TIPO_EMBALAJE
    }))

    const consulta_gastos = await getlista_coordinacion_gastos({embarque_id})
    // Simbolo de la moneda de venta: la vista publica de la carta no tiene catalogo de monedas.
    const ids_moneda = [...new Set(consulta_gastos.map(gasto => gasto.COD_MONEDA_VENTA).filter(id => id != null))]
    const monedas = ids_moneda.length === 0 ? [] : await azureSqlClient({ M: "MONEDA" })
        .whereIn("M.MONEDA_ID", ids_moneda)
        .select("M.MONEDA_ID", "M.MONEDA_SIMBOLO")
    const simbolo_moneda = new Map(monedas.map(moneda => [String(moneda.MONEDA_ID), moneda.MONEDA_SIMBOLO]))
    const gastos = consulta_gastos
    .map(gasto => ({
        "EMB_GASTO_ID": gasto.EMB_GASTO_ID,
        "COD_RUBRO": gasto.COD_RUBRO,
        "GRUPORUBRO_NOMBRE": gasto.GRUPORUBRO_NOMBRE,
        "COD_SERVICIO": gasto.COD_SERVICIO,
        "ENTIDAD_ID": gasto.ENTIDAD_ID,
        "VENTA_RUBRO": gasto.VENTA_RUBRO,
        "VENTA_GRUPO": gasto.VENTA_GRUPO,
        "COD_MONEDA_VENTA": gasto.COD_MONEDA_VENTA,
        "CLASIFICACION": gasto.CLASIFICACION,
        "COD_TIPO_PAGO": gasto.COD_TIPO_PAGO,
        "RATE_VENTA": gasto.RATE_VENTA,
        "SERVICIO_SIGLAS": gasto.SERVICIO_SIGLAS,
        "EMBARQUE_VERSION": gasto.EMBARQUE_VERSION,
        "SIMBOLO_MONEDA_VENTA": simbolo_moneda.get(String(gasto.COD_MONEDA_VENTA)) ?? null,
    }))

    return {
        "coordinacion": coordinacion,
        "lista-coordinacion-carga": cargas,
        "listar-coordinacion-fecha-mov": fechas,
        "listar-coordinacion-gastos": gastos
    }
}

function obtener_json_atributos_opcionales(tipo_descripcion){
    if(tipo_descripcion === "4070_VENTA_DIARIA"){
        return {
            "ACPV"              : "",
            "CIF $"             : "",
            "BARCO"             : "",
            "Regimen"           : "",
            "LIQUIDACION"       : "",
            "DECLARACION 7000"  : ""
        };
    }

    if(["4070_VENTA_EXONERADA", "5070_VENTA_EXONERADA", "5170_VENTA_EXONERADA"].includes(tipo_descripcion)){
        return {
            "CIF $"             : "",
            "BARCO"             : "",
            "Regimen"           : "",
            "LIQUIDACION"       : "",
            "DECLARACION 7000"  : "",
            "CLIENTE EXONERADO" : ""
        };
    }

    return null;
}
