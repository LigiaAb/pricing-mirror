const { recuperaAcualizaCorrelativoTabla } = require("../obtienerCorrelativoGlobal");
const moment = require('moment');

module.exports.getlista_objetivos = async (campos) => {
    const estructuraConsulta =  azureSqlClient({O:"OBJETIVO"})
    if(('cod_objetivo' in campos)){
        estructuraConsulta.where('O.OBJETIVO_ID',`${campos.cod_objetivo}`)
    }
    if(('cod_tipo_actividad' in campos)){
        estructuraConsulta.where('O.ACTIVIDAD_TIPO_ID',`${campos.cod_tipo_actividad}`)
    }
    if(('cod_tipo_asignacion' in campos)){
        estructuraConsulta.where('O.ASIGNACIONTIPO_ID',`${campos.cod_tipo_asignacion}`)
    }
    if(('cod_emp' in campos)){
        estructuraConsulta.where('O.EMPRESA_ID',`${campos.cod_emp}`)
    }
    if(('cod_cc' in campos)){
        estructuraConsulta.where('O.CENCOS_ID',`${campos.cod_cc}`)
    }
    if(('cod_estado' in campos)){
        estructuraConsulta.where('O.ESTADO_ID',`${campos.cod_estado}`)
    }
    if(('cod_periodicidad' in campos)){
        estructuraConsulta.where('O.PERIODICIDAD_ID',`${campos.cod_periodicidad}`)
    }
    if(('cod_usuario_creador' in campos)){
        estructuraConsulta.where('O.USUARIO_CREADOR_ID',`${campos.cod_usuario_creador}`)
    }

    const data = await estructuraConsulta.select(
        'O.OBJETIVO_ID AS COD_OBJETIVO', 
        'O.OBJETIVO_DESCRIPCION AS DESCRIPCION', 
        'O.OBJETIVO_FECHA_INICIAL AS FECHA_INICIAL', 
        'O.OBJETIVO_FECHA_FINAL AS FECHA_FINAL', 
        'O.OBJETIVO_CANTIDAD AS CANTIDAD', 
        'O.ACTIVIDAD_TIPO_ID AS COD_TIPO_ACTIVIDAD', 
        'O.EMPRESA_ID AS COD_EMP', 
        'O.CENCOS_ID AS COD_CC', 
        'O.ESTADO_ID AS COD_ESTADO', 
        'O.ASIGNACIONTIPO_ID AS COD_TIPO_ASIGNACION',
        'O.PERIODICIDAD_ID AS COD_PERIODICIDAD',
        'O.USUARIO_CREADOR_ID AS COD_USUARIO_CREADOR',
        'O.EVALUAR_CREADOR'
    );
    return data;
}

module.exports.insertar_objetivo = async (campos) => {
    if(('descripcion' in campos) && ('fecha_inicial' in campos) && ('fecha_final' in campos) 
        && ('cantidad' in campos) && ('cod_tipo_actividad' in campos) && ('cod_emp' in campos)
        && ('cod_cc' in campos) && ('cod_tipo_asignacion' in campos) && ('cod_estado' in campos)    
        && ('cod_periodicidad' in campos)
    ){

        let check_objetivos = await azureSqlClient({O : "OBJETIVO"})
            .where('O.EMPRESA_ID',`${campos.cod_emp}`)
            .where('O.CENCOS_ID',`${campos.cod_cc}`)
            .where('O.ASIGNACIONTIPO_ID',`${campos.cod_tipo_asignacion}`)
            .where('O.ACTIVIDAD_TIPO_ID',`${campos.cod_tipo_actividad}`)
            .where('O.ESTADO_ID', 1)
            .where('O.OBJETIVO_FECHA_INICIAL', '<=', `${campos.fecha_final}`)
            .where('O.OBJETIVO_FECHA_FINAL', '>=',`${campos.fecha_inicial}`)
            .first()

        console.log(check_objetivos)

        if(!check_objetivos){
            let idnuevo = await recuperaAcualizaCorrelativoTabla({'tabla' : 'OBJETIVO'});
            if(idnuevo>0){
                try {
                    let resinsert = await azureSqlClient("OBJETIVO")
                    .insert({
                        OBJETIVO_ID             : idnuevo,
                        OBJETIVO_DESCRIPCION    : campos.descripcion,
                        OBJETIVO_FECHA_INICIAL  : campos.fecha_inicial,
                        OBJETIVO_FECHA_FINAL    : campos.fecha_final,
                        OBJETIVO_CANTIDAD       : campos.cantidad,
                        ACTIVIDAD_TIPO_ID       : campos.cod_tipo_actividad,
                        EMPRESA_ID              : campos.cod_emp,
                        CENCOS_ID               : campos.cod_cc,
                        ESTADO_ID               : campos.cod_estado || 1,
                        ASIGNACIONTIPO_ID       : campos.cod_tipo_asignacion,
                        PERIODICIDAD_ID         : campos.cod_periodicidad,
                        USUARIO_CREADOR_ID      : campos.cod_usuario_creador || global.usuario.USUARIO_ID,
                        EVALUAR_CREADOR         : campos.evaluar_creador
                    }).then(async () => {
                        console.log('Nuevo objetivo creado ID:' , idnuevo);
                        return {'success' : true,
                                "cod_mensaje" : 1041,
                                'mensaje' : 'Objetivo creado correctamente' ,
                                'cod_objetivo' : idnuevo.toString()};
                    }).catch((e) => {
                        console_log(e.toString());
                        return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
                    }
                    );

                    return resinsert;
                    
                } catch (error) {

                    return {'success' : false, 
                        "cod_mensaje" : 1044,
                        'error' : error.toString()};
                }
            }else{
                return {'success' : false, "cod_mensaje" : 1047,'mensaje' : 'No existe un correlativo valido para la tabla, consulta con IT'};    
            }
        } else {
            return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'Ya existe un objetivo con esos datos en el mismo periodo'};
        }
    }else{
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.actualizar_objetivo = async (campos) => {
    if(('cod_objetivo' in campos) && ('descripcion' in campos) && ('fecha_inicial' in campos) 
        && ('fecha_final' in campos) && ('cantidad' in campos) && ('cod_tipo_actividad' in campos) && ('cod_periodicidad' in campos)
        && ('cod_emp' in campos)&& ('cod_cc' in campos) && ('cod_tipo_asignacion' in campos) && ('cod_estado' in campos)    
    ){
        try {
            let dataActualiza = await azureSqlClient("OBJETIVO")
            .where('OBJETIVO_ID', `${campos.cod_objetivo}`)
            .update({
                OBJETIVO_ID                 : campos.cod_objetivo,
                OBJETIVO_DESCRIPCION        : campos.descripcion,
                OBJETIVO_FECHA_INICIAL      : campos.fecha_inicial,
                OBJETIVO_FECHA_FINAL        : campos.fecha_final,
                OBJETIVO_CANTIDAD           : campos.cantidad,
                ACTIVIDAD_TIPO_ID           : campos.cod_tipo_actividad,
                EMPRESA_ID                  : campos.cod_emp,
                CENCOS_ID                   : campos.cod_cc,
                ESTADO_ID                   : campos.cod_estado,
                ASIGNACIONTIPO_ID           : campos.cod_tipo_asignacion,
                PERIODICIDAD_ID             : campos.cod_periodicidad,
                EVALUAR_CREADOR         : campos.evaluar_creador
            }).then(() => {
                console.log('Objetivo actualizado', campos.cod_objetivo);
                return {'success' : true,
                    "cod_mensaje" : 1031,
                    'mensaje' : 'Objetivo actualizado correctamente',
                    'cod_objetivo' : campos.cod_objetivo};
            }).catch((e) => {
                console_log(e.toString());
                return {"success" : false, "cod_mensaje" : 1042,"error" : e.toString()};
            }
            );
            return dataActualiza;
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1044,"error" : error.toString()};                
        }
    }else{
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
        
    }
}

module.exports.eliminar_objetivo = async (campos) => {
    if(('cod_objetivo' in campos)){
        try {
            var getObj = await azureSqlClient({O:"OBJETIVO"})
                .where("O.OBJETIVO_ID", `${campos.cod_objetivo}`)
                .first();
            if(getObj){
                let objEliminar = await azureSqlClient('OBJETIVO')
                .where('OBJETIVO_ID', `${campos.cod_objetivo}`)
                .del()
                .then(async result => {
                    console.log(result);
                    return {'success' : true,"cod_mensaje" : 1051, 'mensaje' :'Eliminado correctamente'};
                }).catch((e) => {
                    console_log(e.toString());                    
                    return {"success" : false, "cod_mensaje" : 1052, "error" : e.toString()};
                }
                );

                return objEliminar;
            }else{
                return {'success': false, "cod_mensaje" : 1054,'mensaje' : 'Objetivo no fue localizado'};
            }  
        } catch (error) {
            return {"success" : false, "cod_mensaje" : 1052, "error" : error.toString()};
        }
              
            
    }else{
        return {'success' : false, "cod_mensaje" : 1053,'mensaje' : 'Debe de enviar el parametro'};
        
    }
}

module.exports.getreporte_objetivos = async (campos) => {
    if(('fecha_inicial' in campos) && ('fecha_final' in campos) 
        && ('cod_emp' in campos) && ('cod_cc' in campos) && ('cod_tipo_asignacion' in campos)    
    ){
        let objetivos = await azureSqlClient({O : "OBJETIVO"})
        .leftJoin({ TI: "TIPO" }, function () {
            this.on( 'TI.TIPO_ID', '=', 'O.ACTIVIDAD_TIPO_ID');
        })
        .leftJoin({ PE: "PERIODICIDAD" }, function () {
            this.on( 'PE.PERIODICIDAD_ID', '=', 'O.PERIODICIDAD_ID');
        })
        .where('O.EMPRESA_ID',`${campos.cod_emp}`)
        .where('O.CENCOS_ID',`${campos.cod_cc}`)
        .where('O.ASIGNACIONTIPO_ID',`${campos.cod_tipo_asignacion}`)
        .where('O.ESTADO_ID', 1)
        .where('O.OBJETIVO_FECHA_INICIAL', '<=', `${campos.fecha_final}`)
        .andWhere('O.OBJETIVO_FECHA_FINAL', '>=',`${campos.fecha_inicial}`)
        .select(
            'O.OBJETIVO_DESCRIPCION AS DESCRIPCION', 
            'O.OBJETIVO_FECHA_INICIAL AS FECHA_INICIAL', 
            'O.OBJETIVO_FECHA_FINAL AS FECHA_FINAL', 
            'O.OBJETIVO_CANTIDAD AS CANTIDAD', 
            'O.ACTIVIDAD_TIPO_ID AS COD_TIPO_ACTIVIDAD',
            'TI.TIPO_DESCRIPCION',
            'O.PERIODICIDAD_ID AS COD_PERIODICIDAD',
            'PE.PERIODICIDAD_DESCRIPCION',
            'PE.PERIODICIDAD_DIAS',
            'PE.PERIODICIDAD_UNIDAD',
            'O.EVALUAR_CREADOR'
        )
       
        const usuariosConsulta = azureSqlClient({UE:"USUARIO_EMPLEADO_PUESTO"})
        .leftJoin({ U: "USUARIO "}, function () {
            this.on( 'U.USUARIO_ID', '=', 'UE.USUARIO_ID');
        })
        .leftJoin({ E: "EMPLEADO" }, function () {
            this.on( 'E.EMPLEADO_ID', '=', 'UE.EMPLEADO_ID');
        })
        .leftJoin({ P: "PUESTO" }, function () {
            this.on( 'P.PUESTO_ID', '=', 'UE.PUESTO_ID');
        })
        .where('P.EMPRESA_ID',`${campos.cod_emp}`)
        .where('P.CENCOS_ID',`${campos.cod_cc}`)
        .where('P.ASIGNACIONTIPO_ID',`${campos.cod_tipo_asignacion}`)
        .where('E.ESTADO_ID',1)
        .where('U.ESTADO_ID',1)
        .where('UE.ESTADO_ID',1)
        .where('P.ESTADO_ID',1)

        if(('cod_usuario' in campos)){
            usuariosConsulta.where('UE.USUARIO_ID',`${campos.cod_usuario}`)
        }
        
        const usuarios = await usuariosConsulta.select(
            "UE.USUARIO_ID AS COD_USUARIO",
            "P.PUESTO_DESCRIPCION",
            "E.EMPLEADO_NOMBRES AS NOM_EMPLEADO",
            "E.EMPLEADO_APELLIDOS AS APELLIDO_EMP",
            "E.EMPLEADO_SEXO AS SEXO_EMP", 
            "P.ASIGNACIONTIPO_ID AS COD_TIPO_ASIGNACION"
        )

        let actividades = []

        // ITERAR OBJETIVOS
        for(let objetivo of objetivos){

            // CREAR GRUPOS DE FECHAS SEGUN LA PERIODICIDAD, POR EJEMPLO, SI EL PERIODO SEMANAL (7 DIAS) SE HARAN
            // GRUPOS DE 7 DIAS (EJEMPLO: 03/02/2024 - 09/02/2024)
           let grupos_fechas = agruparFechasEstricto(
                new Date(new Date(objetivo.FECHA_INICIAL).toDateString()),
                new Date(new Date(objetivo.FECHA_FINAL).toDateString()),
                objetivo.PERIODICIDAD_DIAS, 
                objetivo.COD_PERIODICIDAD
            ) 

            objetivo["EMPLEADOS"] = []
            for(let usuario of usuarios){

                // SE OBTIENEN LAS ACTIVIDADES DEL ASESOR DEL TIPO DEL OBJETIVO
                let actividades_usuario = await azureSqlClient({"AC": "ACTIVIDAD"})  
                .where('AC.TIPO_ID',`${objetivo.COD_TIPO_ACTIVIDAD}`)
                .where( `${!!objetivo.EVALUAR_CREADOR ? 'AC.USUARIO_CREADOR_ID' : 'AC.USUARIO_ID'}`, `${usuario.COD_USUARIO}`)
                .where('AC.ACTIVIDAD_FECHA_PROGRAMACION', '>=', `${new Date(objetivo.FECHA_INICIAL).toISOString()}`)
                .where('AC.ACTIVIDAD_FECHA_PROGRAMACION', '<=',`${new Date(objetivo.FECHA_FINAL).toISOString()}`)
                // .select("AC.ACTIVIDAD_ID", "AC.ACTIVIDAD_FECHA_PROGRAMACION AS FECHA_PROGRAMADA")
                .select(
                    "AC.ACTIVIDAD_ID AS COD_ACTIVIDAD",
                    "AC.ACTIVIDAD_FECHA AS FECHA_CREADA",
                    "AC.ACTIVIDAD_ASUNTO AS ASUNTO", 
                    "AC.ACTIVIDAD_DESCRIPCION AS DESCRIPCION",
                    "AC.TIPO_ID AS COD_TIPO",
                    "AC.ACTIVIDAD_FECHA_PROGRAMACION AS FECHA_PROGRAMADA",
                    "AC.ENTIDAD_ID AS ENTIDAD_ID",
                    "AC.EMPRESA_ID AS COD_EMP",
                    "AC.CENCOS_ID AS COD_CC",
                    "AC.ESTADO_ID AS COD_ESTADO",
                    "AC.USUARIO_ID AS COD_ASESOR",
                )

                let resultados_usuario = await azureSqlClient({"AR": "ACTIVIDAD_RESULTADO"})  
                .leftJoin({ "AC": "ACTIVIDAD" }, function () {
                    this.on( 'AC.ACTIVIDAD_ID', '=', 'AR.ACTIVIDAD_ID');
                })
                .where('AR.TIPO_ID',`${objetivo.COD_TIPO_ACTIVIDAD}`)
                .where( `${!!objetivo.EVALUAR_CREADOR ? 'AC.USUARIO_CREADOR_ID' : 'AC.USUARIO_ID'}`, `${usuario.COD_USUARIO}`)
                .where('AC.ACTIVIDAD_FECHA_PROGRAMACION', '>=', `${new Date(objetivo.FECHA_INICIAL).toISOString()}`)
                .where('AC.ACTIVIDAD_FECHA_PROGRAMACION', '<=',`${new Date(objetivo.FECHA_FINAL).toISOString()}`)
                .whereNull('AR.ACTIVIDAD_RESULTADO_ACTIVIDAD')
                .select(
                    "AC.ACTIVIDAD_ID AS COD_ACTIVIDAD",
                    "AR.ACTIVIDAD_RESULTADO_FECHA AS FECHA_CREADA",
                    azureSqlClient.raw(`'RESULTADO ACTIVIDAD #' + CAST(AC.ACTIVIDAD_ID AS VARCHAR) AS ASUNTO`),
                    "AR.ACTIVIDAD_RESULTADO_DESCRIPCION AS DESCRIPCION",
                    "AR.TIPO_ID AS COD_TIPO",
                    "AC.ACTIVIDAD_FECHA_PROGRAMACION AS FECHA_PROGRAMADA",
                    "AC.ENTIDAD_ID AS ENTIDAD_ID",
                    "AC.EMPRESA_ID AS COD_EMP",
                    "AC.CENCOS_ID AS COD_CC",
                    "AR.ESTADO_ID AS COD_ESTADO",
                    "AC.USUARIO_ID AS COD_ASESOR",
                )

                // SE CREA  UNA LISTA LLENA DE 0 SEGUN EL NUMERO DE GRUPOS DE PERIODOS
                const actividades_validas = new Array(grupos_fechas.length).fill({});
                // const actividades_validas = []

                // SE RECORREN LAS ACTIVIDADES, SI UNA DE ESTAS SE ENCUENTRA DENTRO DE UNO DE LOS GRUPOS DE FECHAS
                // SE SUMA 1 AL INDICE DE ESE GRUPO

                for (let i in grupos_fechas) {   
                    actividades_validas[i] = {
                        "FECHA_INICIAL":  grupos_fechas[i].inicio,
                        "FECHA_FINAL": grupos_fechas[i].fin,
                        "NUMERO":  grupos_fechas[i].numero,
                        "ACTIVIDADES": []
                    }
                }
               
                [...actividades_usuario, ...resultados_usuario].forEach(actividad => {
                    let fecha_programada = new Date(actividad.FECHA_PROGRAMADA);
                    let cont_actividades = 0

                    for (let i in grupos_fechas) {
                       
                        if (fecha_programada >= grupos_fechas[i].inicio_grupo && fecha_programada <=  grupos_fechas[i].fin_grupo) {
                            // cont_actividades += 1 
                            // actividades_validas[i] = {
                            //     ...actividades_validas[i],
                            //     "ACTIVIDADES": actividades_validas[i]["ACTIVIDADES"] + 1
                            // }
                            actividades_validas[i]["ACTIVIDADES"].push(actividad)
                            break;
                        }
                    }
                });
                objetivo["EMPLEADOS"].push({
                    "COD_USUARIO": usuario.COD_USUARIO,
                    "NOMBRE": `${usuario.NOM_EMPLEADO} ${usuario.APELLIDO_EMP}`,
                    "DATOS": actividades_validas
                })
            }
            actividades.push(objetivo)
        }
        return actividades
    } else {
        return {'success' : false,"cod_mensaje" : 1043, 'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

function agruparFechas(fecha_inicio, fecha_fin, dias) {
    const grupos = [];
    let inicio_actual = new Date(fecha_inicio);
    
    while (inicio_actual <= new Date(fecha_fin)) {
        let fin_actual = new Date(inicio_actual);
        fin_actual.setDate(fin_actual.getDate() + dias - 1);

        if (fin_actual > new Date(fecha_fin)) {
            fin_actual = new Date(fecha_fin);
        }

        grupos.push({ inicio: new Date(inicio_actual), fin: new Date(fin_actual) });

        inicio_actual.setDate(inicio_actual.getDate() + dias);
    }
    return grupos
}

function agruparFechasEstricto(fecha_inicio, fecha_fin, dias, modo = null) {
    const grupos = [];
    let inicio = new Date(fecha_inicio);
    const fin = new Date(fecha_fin);

    const cloneDate = (date) => new Date(date.getTime());

    while (inicio <= fin) {
        let fechaInicialGrupo = cloneDate(inicio);
        let fechaFinalGrupo;
        let fechaInicial;
        let fechaFinal;
        let numero;

        if (modo == 2) {
            const diaSemana = inicio.getDay();
            fechaInicial = new Date(inicio);
            fechaInicial.setDate(inicio.getDate() - ((diaSemana + 6) % 7)); // Align to Monday
            fechaFinal = new Date(fechaInicial);
            fechaFinal.setDate(fechaInicial.getDate() + 6);

            fechaFinalGrupo = fechaFinal < fin ? fechaFinal : cloneDate(fin);

            numero = moment(fechaInicialGrupo).isoWeek();
            inicio = new Date(fechaFinalGrupo);
            inicio.setDate(inicio.getDate() + 1);
            
        } else if (modo == 7) {
            const diaSemana = inicio.getDay();
            fechaInicial = new Date(inicio);
            fechaInicial.setDate(inicio.getDate() - ((diaSemana + 6) % 7)); // Align to Monday
            fechaFinal = new Date(fechaInicial);
            fechaFinal.setDate(fechaInicial.getDate() + 13);

            fechaFinalGrupo = fechaFinal < fin ? fechaFinal : cloneDate(fin);

            numero = Math.floor(moment(fechaInicialGrupo).isoWeek() / 2)
            inicio = new Date(fechaFinalGrupo);
            inicio.setDate(inicio.getDate() + 1);

        } else if (modo == 3) {
            fechaInicial = new Date(fechaInicialGrupo.getFullYear(), fechaInicialGrupo.getMonth(), 1);
            fechaFinal = new Date(fechaInicialGrupo.getFullYear(), fechaInicialGrupo.getMonth() + 1, 0);

            fechaFinalGrupo = fechaFinal < fin ? fechaFinal : cloneDate(fin);

            numero = moment(fechaInicialGrupo).month() + 1;
            inicio = new Date(fechaFinalGrupo);
            inicio.setDate(inicio.getDate() + 1);

        } else {
            fechaInicial = cloneDate(inicio);
            fechaFinal = new Date(inicio);
            fechaFinal.setDate(fechaFinal.getDate() + dias - 1);

            if (fechaFinal > fin) fechaFinal = cloneDate(fin);

            fechaInicialGrupo = cloneDate(inicio);
            fechaFinalGrupo = cloneDate(fechaFinal);

            inicio = new Date(fechaFinalGrupo);
            inicio.setDate(inicio.getDate() + 1);
        }

        grupos.push({
            inicio_grupo: fechaInicialGrupo,
            fin_grupo: fechaFinalGrupo,
            inicio: fechaInicial,
            fin: fechaFinal,
            numero: numero
        });
    }

    return grupos;
}