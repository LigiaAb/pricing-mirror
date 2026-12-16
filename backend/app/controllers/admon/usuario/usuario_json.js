

module.exports.getnewJson = async (campos) => {

    if(('cod_usuario' in campos)){

        // Puestos del usuario
        const estructuraConsultaUEP = azureSqlClient({UE:"USUARIO_EMPLEADO_PUESTO"})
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
            .leftJoin({ PA: "PAIS" }, function () {
                this.on('PA.PAIS_ID', '=', 'EM.PAIS_ID');
            })
            .leftJoin({RP:"ROL_PUESTO"}, function () {
                this.on( 'RP.PUESTO_ID', '=', 'UE.PUESTO_ID');
            })
            .leftJoin({ R: "ROL" }, function () {
                this.on( 'R.ROL_ID', '=', 'RP.ROL_ID');
            })
            .leftJoin({RCOA:"ROL_MENU_CATEGORIA_OPCION_ACCION"}, function () {
                this.on( 'RCOA.ROL_ID', '=', 'RP.ROL_ID');
            })
            .leftJoin({ M: "MENU" }, function () {
                this.on( 'M.MENU_ID', '=', 'RCOA.MENU_ID')
            })
            .leftJoin({ EMM: "EMPRESA" }, function () {
                this.on( 'EMM.EMPRESA_ID', '=', 'M.EMPRESA_ID');
            })
            .leftJoin({ CCM: "CENTRO_COSTO" }, function () {
                this.on( 'CCM.CENCOS_ID', '=', 'M.CENCOS_ID');
            })
            .leftJoin({ PAM: "PAIS" }, function () {
                this.on('PAM.PAIS_ID', '=', 'EMM.PAIS_ID');
            })
            .leftJoin({ MO: "MODULO" }, function () {
                this.on( 'MO.MODULO_ID', '=', 'M.MODULO_ID');
            })
            .leftJoin({ A: "ACCION" }, function () {
                this.on( 'A.ACCION_ID', '=', 'RCOA.ACCION_ID');
            })
            .leftJoin({ CA: "CATEGORIA" }, function () {
                this.on( 'CA.CATEGORIA_ID', '=', 'RCOA.CATEGORIA_ID');
            })
            .leftJoin({ OP: "OPCION" }, function () {
                this.on( 'OP.OPCION_ID', '=', 'RCOA.OPCION_ID')
                    .andOn( 'OP.CATEGORIA_ID', '=', 'RCOA.CATEGORIA_ID');
            })
            .leftJoin({ ESP: "ESTADO" }, function () {
                this.on( 'ESP.ESTADO_ID', '=', 'P.ESTADO_ID')
            });

            estructuraConsultaUEP.where('UE.USUARIO_ID',`${campos.cod_usuario}`);
            estructuraConsultaUEP.where('UE.ESTADO_ID', 1);
            estructuraConsultaUEP.where('RP.ESTADO_ID', 1);
            estructuraConsultaUEP.where('CA.ESTADO_ID', 1);
            estructuraConsultaUEP.where('OP.ESTADO_ID', 1);
            estructuraConsultaUEP.where('MO.ESTADO_ID', 1);

        const consulta = await estructuraConsultaUEP.select(
             // DATA PUESTO
            "UE.PUESTO_ID AS COD_PUESTO",                   
            "P.PUESTO_DESCRIPCION AS PUESTO_DESC",
            "P.EMPRESA_ID AS COD_EMPRESA_PUESTO",
            "P.CENCOS_ID AS COD_CC_PUESTO",
            "PA.PAIS_ID AS COD_PAIS_PUESTO",
            "EM.EMPRESA_NOMBRE AS NOMBRE_EMP_PUESTO",
            "CC.CENCOD_NOMBRE AS NOMBRE_CC_PUESTO",
            "PA.PAIS_NOMBRE AS NOMBRE_PAIS_PUESTO",
            "P.ESTADO_ID AS COD_ESTADO_PUESTO",
            'ESP.ESTADO_DESCRIPCION AS ESTADO_DESC',
            'P.ASIGNACIONTIPO_ID AS COD_TIPO_ASIGNACION',
            "UE.USUEMPPUE_DEFAULT",
            "U.USUARIO_RUTAINICIAL AS RUTA_INICIAL",       

            // DATA MENUS
            "PAM.PAIS_ID AS COD_PAIS",
            "M.EMPRESA_ID AS COD_EMPRESA",
            "M.CENCOS_ID AS COD_CC",
            "PAM.PAIS_NOMBRE AS NOMBRE_PAIS",
            "EMM.EMPRESA_NOMBRE AS NOMBRE_EMP",
            "CCM.CENCOD_NOMBRE AS NOMBRE_CC",
            "MO.MODULO_ID AS COD_MODULO",
            "MO.MODULO_NOMBRE AS NOM_MODULO",
            "MO.MODULO_RUTA",
            "RCOA.MENU_ID AS COD_MENU",
            "M.MENU_DESCRIPCION AS NOM_MENU",
            "M.MENU_RUTA AS MENU_RUTA",
            "RCOA.ACCION_ID AS COD_ACCION",
            "A.ACCION_DESCRIPCION AS NOM_ACCION",
            "RCOA.CATEGORIA_ID AS COD_CATEGORIA",
            "CA.CATEGORIA_RUTA AS RUTA_CAT",
            "CA.CATEGORIA_DESCRIPCION AS NOM_CAT",
            "RCOA.OPCION_ID AS COD_OPCION",
            "OP.OPCION_DESCRIPCION AS NOM_OPCION", 
            "OP.OPCION_NIVEL AS NIVEL_OPCION"
                            
        )
        return {
            "success" : true,
            "cod_mensaje" : 1064,
            "json": {
                "configuracion": getConfiguracion(consulta),
                "permisos": getPermisos(consulta)
            }
        }

    } else {
        return {'success' : false, "cod_mensaje" : 1043,'mensaje' : 'faltan parametros requeridos, verifique'};
    }
}

module.exports.getFullJson = async (campos) => {

    // Puestos del usuario
    const estructuraConsultaUEP = azureSqlClient({ PA: "PAIS" })
        .leftJoin({ EM: "EMPRESA" }, function () {
            this.on('PA.PAIS_ID', '=', 'EM.PAIS_ID');
        })
        .leftJoin({ CC: "CENTRO_COSTO" }, function () {
            this.on( 'CC.EMPRESA_ID', '=', 'EM.EMPRESA_ID');
        })
        .leftJoin({ CCM: "CENTRO_COSTO_MODULO" }, function () {
            this.on( 'CCM.CENCOS_ID', '=', 'CC.CENCOS_ID');
        })
        .leftJoin({ MO: "MODULO" }, function () {
            this.on( 'MO.MODULO_ID', '=', 'CCM.MODULO_ID');
        })
        .leftJoin({ M: "MENU" }, function () {
            this.on( 'M.MODULO_ID', '=', 'MO.MODULO_ID')
        })
        .leftJoin({ CM: "CATEGORIA_MENU" }, function () {
            this.on( 'M.MENU_ID', '=', 'CM.MENU_ID');
        })
        .leftJoin({ CA: "CATEGORIA" }, function () {
            this.on( 'CA.CATEGORIA_ID', '=', 'CM.CATEGORIA_ID');
        })
        .leftJoin({ OP: "OPCION" }, function () {
            this.on( 'OP.CATEGORIA_ID', '=', 'CA.CATEGORIA_ID');
        })
        .leftJoin({ OA: "OPCION_ACCION" }, function () {
            this.on( 'OA.OPCION_ID', '=', 'OP.OPCION_ID')
                .andOn( 'OA.CATEGORIA_ID', '=', 'OP.CATEGORIA_ID');
        })
        .leftJoin({ A: "ACCION" }, function () {
            this.on( 'A.ACCION_ID', '=', 'OA.ACCION_ID');
        })
        estructuraConsultaUEP.where('MO.ESTADO_ID', 1);
        estructuraConsultaUEP.where('CA.ESTADO_ID', 1);
        estructuraConsultaUEP.where('OP.ESTADO_ID', 1);

    const consulta = await estructuraConsultaUEP.select(
        // DATA MENUS
        "PA.PAIS_ID AS COD_PAIS",
        "EM.EMPRESA_ID AS COD_EMPRESA",
        "CC.CENCOS_ID AS COD_CC",
        "PA.PAIS_NOMBRE AS NOMBRE_PAIS",
        "EM.EMPRESA_NOMBRE AS NOMBRE_EMP",
        "CC.CENCOD_NOMBRE AS NOMBRE_CC",
        "MO.MODULO_ID AS COD_MODULO",
        "MO.MODULO_NOMBRE AS NOM_MODULO",
        "MO.MODULO_RUTA",
        "MO.MODULO_ICONO",
        "M.MENU_ID AS COD_MENU",
        "M.MENU_DESCRIPCION AS NOM_MENU",
        "M.MENU_RUTA AS MENU_RUTA",
        "M.MENU_ICONO",
        "M.CENCOS_ID AS COD_CC_MENU",
        "M.EMPRESA_ID AS COD_EMPRESA_MENU",
        "CA.CATEGORIA_ID AS COD_CATEGORIA",
        "CA.CATEGORIA_RUTA AS RUTA_CAT",
        "CA.CATEGORIA_DESCRIPCION AS NOM_CAT",
        "CA.CATEGORIA_ICONO",
        "OP.OPCION_ID AS COD_OPCION",
        "OP.OPCION_DESCRIPCION AS NOM_OPCION", 
        "OP.OPCION_NIVEL AS NIVEL_OPCION",
        "OP.OPCION_ICONO",
        "A.ACCION_ID AS COD_ACCION",
        "A.ACCION_DESCRIPCION AS NOM_ACCION",         
        "A.ACCION_ICONO"  
    )

    return construirArbolPermisos(consulta)

  
}

//FUNCION PARA OBTENER EL LISTADO 
module.exports.getPermisosxRol = async (campos) => {
    if (!campos.USUARIO_ID) {
        return {
            success: false,
            cod_mensaje: 1063,
            mensaje: "El ID del Usuario es requerido",
        };
    }

    //Consultar el usuario para obtener el tipo
    const usuario = await azureSqlClient({ u: "USUARIO" })
                            .where("u.USUARIO_ID", campos.USUARIO_ID)
                            .first();

    let query_usuario = azureSqlClient({ u: "USUARIO" });
    let uepTieneEstado = false;

    if (usuario.TIPO_ID == 413) { //Cliente
        //join
        query_usuario.leftJoin({ uep: "USUARIO_PUESTO_CLIENTE" }, "u.USUARIO_ID", "uep.USUARIO_ID")

    } else if (usuario.TIPO_ID == 412) { //Empleado
        query_usuario.leftJoin({ uep: "USUARIO_EMPLEADO_PUESTO" }, "u.USUARIO_ID", "uep.USUARIO_ID")
        uepTieneEstado = true;
    }

    query_usuario
        .leftJoin({ rp: "ROL_PUESTO" }, "uep.PUESTO_ID", "rp.PUESTO_ID")
        .where("u.USUARIO_ID", campos.USUARIO_ID)
        .where("rp.ESTADO_ID", 1);

    if (uepTieneEstado) {
        query_usuario.where("uep.ESTADO_ID", 1);
    }

    const roles = await query_usuario.catch((e) => {
        throw e;
    });

    const rolesIds = [...new Set(roles.map((r) => r.ROL_ID))];

    let query = azureSqlClient({ rmc: "ROL_MENU_CATEGORIA_OPCION_ACCION" })
        .leftJoin({ m: "MENU" }, "rmc.MENU_ID", "m.MENU_ID")
        .leftJoin({ mo: "MODULO" }, "m.MODULO_ID", "mo.MODULO_ID")
        .leftJoin({ c: "CATEGORIA" }, "rmc.CATEGORIA_ID", "c.CATEGORIA_ID")
        .leftJoin({ o: "OPCION" }, function () {
            this.on("rmc.CATEGORIA_ID", "o.CATEGORIA_ID")
                .andOn("rmc.OPCION_ID", "o.OPCION_ID");
        })
        .leftJoin({ a: "ACCION" }, "rmc.ACCION_ID", "a.ACCION_ID")
        .whereIn("rmc.ROL_ID", rolesIds);

    if (campos.MENU_ID) query.where("rmc.MENU_ID", campos.MENU_ID);
    if (campos.MODULO_ID) query.where("m.MODULO_ID", campos.MODULO_ID);
    if (campos.CATEGORIA_ID) query.where("rmc.CATEGORIA_ID", campos.CATEGORIA_ID);
    if (campos.OPCION_ID) query.where("rmc.OPCION_ID", campos.OPCION_ID);
    if (campos.ACCION_ID) query.where("rmc.ACCION_ID", campos.ACCION_ID);

    const consulta_permisos = await query
        .select(
            "rmc.ROL_ID AS COD_ROL",
            "m.MODULO_ID AS COD_MODULO",
            "mo.MODULO_NOMBRE",
            "mo.MODULO_RUTA",
            "mo.MODULO_ICONO",
            "rmc.MENU_ID AS COD_MENU",
            "m.MENU_DESCRIPCION",
            "m.MENU_RUTA",
            "m.MENU_ICONO",
            "rmc.CATEGORIA_ID AS COD_CATEGORIA",
            "c.CATEGORIA_DESCRIPCION",
            "c.CATEGORIA_RUTA",
            "c.CATEGORIA_ICONO",
            "rmc.OPCION_ID AS COD_OPCION",
            "o.OPCION_DESCRIPCION",
            "o.OPCION_NIVEL",
            "o.OPCION_ICONO",
            "rmc.ACCION_ID AS COD_ACCION",
            "a.ACCION_DESCRIPCION",
            "a.ACCION_ICONO"
        )
        .orderBy([
            { column: "rmc.ROL_ID", order: "ASC", nulls: "last" },
            { column: "m.MODULO_ID", order: "ASC", nulls: "last" },
            { column: "rmc.MENU_ID", order: "ASC", nulls: "last" },
            { column: "rmc.CATEGORIA_ID", order: "ASC", nulls: "last" },
            { column: "rmc.OPCION_ID", order: "ASC", nulls: "last" },
            { column: "rmc.ACCION_ID", order: "ASC", nulls: "last" },
        ])
        .catch((e) => {
            throw e;
        });

    let permisos_ordenados = {
        AUSRID: roles[0]?.ORACLE_ID,
        permisos: construirPermisosJerarquicos(consulta_permisos)
    }

    return permisos_ordenados;
};

//FUNCION PARA OBTENER PAIS, EMPRESA, DEPARTAMENTO SEGUN USUARIO CONSULTADO
module.exports.getPaisEmpresaCentroCostoxUsuario = async (campos) => {
    if (!campos.USUARIO_ID) {
        return {
            success: false,
            cod_mensaje: 1063,
            mensaje: "El ID del Usuario es requerido",
        };
    }

    // obtiene informacion cruda del usuario
    const usuario = await azureSqlClient({ u: "USUARIO" })
        .where("u.USUARIO_ID", campos.USUARIO_ID)
        .first()
        .catch((e) => {
            throw e;
        });

    let query_usuario = azureSqlClient({ u: "USUARIO" });

    // cliente - 413
    // empleado - 412

    if (usuario.TIPO_ID == 413) {
        query_usuario.leftJoin({ uep: "USUARIO_PUESTO_CLIENTE" }, "u.USUARIO_ID", "uep.USUARIO_ID")
    } else if (usuario.TIPO_ID == 412) {
        query_usuario.leftJoin({ uep: "USUARIO_EMPLEADO_PUESTO" }, "u.USUARIO_ID", "uep.USUARIO_ID")
    }

    if (campos.SOLO_PUESTOS_ACTIVOS && usuario.TIPO_ID == 412) {
        query_usuario.where("uep.ESTADO_ID", 1);
    }

    const info_usuario = await query_usuario
        .leftJoin({ p: "PUESTO" }, "uep.PUESTO_ID", "p.PUESTO_ID")
        .leftJoin({ e: "EMPRESA" }, "p.EMPRESA_ID", "e.EMPRESA_ID")
        .leftJoin({ pa: "PAIS" }, "e.PAIS_ID", "pa.PAIS_ID")
        .leftJoin({ c: "CENTRO_COSTO" }, function () {
            this.on("p.EMPRESA_ID", "c.EMPRESA_ID")
                .andOn("p.CENCOS_ID", "c.CENCOS_ID");
        })
        .where("uep.USUARIO_ID", campos.USUARIO_ID)
        .where("p.ESTADO_ID", 1)
        .orderBy([
            { column: "e.PAIS_ID", order: "ASC", nulls: "last" },
            { column: "p.EMPRESA_ID", order: "ASC", nulls: "last" },
            { column: "p.CENCOS_ID", order: "ASC", nulls: "last" },
        ])
        .select(
            "uep.*",
            "p.PUESTO_DESCRIPCION",
            "p.EMPRESA_ID",
            "p.CENCOS_ID",
            "e.EMPRESA_NOMBRE",
            "e.PAIS_ID",
            "e.COD_CROPA as EMP_CODCROPA",
            "pa.PAIS_NOMBRE",
            "pa.PAIS_CODIGO",
            "c.CENCOD_NOMBRE",
            "c.CENCOS_CODCROPA",
        )
        .catch((e) => {
            throw e;
        });

    //Acumulador de claves
    const paisesMap = new Map();
    for (const item of info_usuario) {
        if (!paisesMap.has(item.PAIS_ID)) {
            paisesMap.set(item.PAIS_ID, {
                PAIS_ID: item.PAIS_ID,
                PAIS_NOMBRE: item.PAIS_NOMBRE,
                PAIS_CODIGO: item.PAIS_CODIGO,
                empresas: new Map(),
            });
        }
        const pais = paisesMap.get(item.PAIS_ID);

        if (!pais.empresas.has(item.EMPRESA_ID)) {
            pais.empresas.set(item.EMPRESA_ID, {
                EMPRESA_ID: item.EMPRESA_ID,
                EMPRESA_NOMBRE: item.EMPRESA_NOMBRE,
                EMP_CODCROPA: item.EMP_CODCROPA,
                centros_costo: new Map(),
            });
        }
        const empresa = pais.empresas.get(item.EMPRESA_ID);

        if (!empresa.centros_costo.has(item.CENCOS_ID)) {
            empresa.centros_costo.set(item.CENCOS_ID, {
                CENCOS_ID: item.CENCOS_ID,
                CENCOD_NOMBRE: item.CENCOD_NOMBRE,
                CENCOS_CODCROPA: item.CENCOS_CODCROPA,
                DEFAULT: item.USUEMPPUE_DEFAULT ?? null,
            });
        }
    }

    const combinaciones_unicas = [...paisesMap.values()].map((pais) => ({
        ...pais,
        empresas: [...pais.empresas.values()].map((empresa) => ({
            ...empresa,
            centros_costo: [...empresa.centros_costo.values()],
        })),
    }));

    return combinaciones_unicas;
};

// Construye el arbol de permisos (modulos > menus > categorias > opciones > acciones)
// deduplicando cada nivel por su respectivo ID
function construirPermisosJerarquicos(dataList) {
    const modulosMap = new Map();

    dataList.forEach(row => {
        if (row.COD_MODULO == null) return;

        if (!modulosMap.has(row.COD_MODULO)) {
            modulosMap.set(row.COD_MODULO, {
                MODULO_ID: row.COD_MODULO,
                MODULO_NOMBRE: row.MODULO_NOMBRE,
                MODULO_RUTA: row.MODULO_RUTA,
                MODULO_ICONO: row.MODULO_ICONO,
                ROL_ID: row.COD_ROL,
                menus: new Map()
            });
        }
        const modulo = modulosMap.get(row.COD_MODULO);

        if (row.COD_MENU == null) return;

        if (!modulo.menus.has(row.COD_MENU)) {
            modulo.menus.set(row.COD_MENU, {
                MENU_ID: row.COD_MENU,
                MENU_DESCRIPCION: row.MENU_DESCRIPCION,
                MENU_RUTA: row.MENU_RUTA,
                MENU_ICONO: row.MENU_ICONO,
                categorias: new Map()
            });
        }
        const menu = modulo.menus.get(row.COD_MENU);

        if (row.COD_CATEGORIA == null) return;

        if (!menu.categorias.has(row.COD_CATEGORIA)) {
            menu.categorias.set(row.COD_CATEGORIA, {
                CATEGORIA_ID: row.COD_CATEGORIA,
                CATEGORIA_DESCRIPCION: row.CATEGORIA_DESCRIPCION,
                CATEGORIA_RUTA: row.CATEGORIA_RUTA,
                CATEGORIA_ICONO: row.CATEGORIA_ICONO,
                opciones: new Map()
            });
        }
        const categoria = menu.categorias.get(row.COD_CATEGORIA);

        if (row.COD_OPCION == null) return;

        if (!categoria.opciones.has(row.COD_OPCION)) {
            categoria.opciones.set(row.COD_OPCION, {
                OPCION_ID: row.COD_OPCION,
                OPCION_DESCRIPCION: row.OPCION_DESCRIPCION,
                OPCION_NIVEL: row.OPCION_NIVEL,
                OPCION_ICONO: row.OPCION_ICONO,
                acciones: new Map()
            });
        }
        const opcion = categoria.opciones.get(row.COD_OPCION);

        if (row.COD_ACCION == null) return;

        if (!opcion.acciones.has(row.COD_ACCION)) {
            opcion.acciones.set(row.COD_ACCION, {
                ACCION_ID: row.COD_ACCION,
                ACCION_DESCRIPCION: row.ACCION_DESCRIPCION,
                ACCION_ICONO: row.ACCION_ICONO
            });
        }
    });

    return [...modulosMap.values()].map(modulo => ({
        ...modulo,
        menus: [...modulo.menus.values()].map(menu => ({
            ...menu,
            categorias: [...menu.categorias.values()].map(categoria => ({
                ...categoria,
                opciones: [...categoria.opciones.values()].map(opcion => ({
                    ...opcion,
                    acciones: [...opcion.acciones.values()]
                }))
            }))
        }))
    }));
}

// Se asegura que los objetos anidados esten inicializados y luego agrega el nuevo valor
function ensurePath(obj, path, key, value) {
    let current = obj;
    for (let i = 0; i < path.length; i++) {
        const p = path[i];
        current[p] ??= {};
        current = current[p];
    }
    current[key] ??= value;
    return current[key];
}

// agrega las acciones donde corresponden
function getPermisos(dataList) {
    result = { paises: {} }

    dataList.forEach(item => {
        const pais = ensurePath(result, ["paises"], item.COD_PAIS, {
            cod_pais: item.COD_PAIS,
            nombre_pais: item.NOMBRE_PAIS,
            empresas: {}
        });

        const empresa = ensurePath(pais, ["empresas"], item.COD_EMPRESA, {
            cod_empresa: item.COD_EMPRESA,
            nombre_emp: item.NOMBRE_EMP,
            centrosCosto: {}
        });

        const cenco = ensurePath(empresa, ["centrosCosto"], item.COD_CC, {
            cod_cc: item.COD_CC,
            nombre_cc: item.NOMBRE_CC,
            modulos: {}
        });

        const modulo = ensurePath(cenco, ["modulos"], item.COD_MODULO, {
            cod_modulo: item.COD_MODULO,
            nom_modulo: item.NOM_MODULO,
            modulo_ruta: item.MODULO_RUTA,
            menus: {}
        });

        const menu = ensurePath(modulo, ["menus"], item.COD_MENU, {
            cod_menu: item.COD_MENU,
            nom_menu: item.NOM_MENU,
            cod_cc: item.COD_CC,
            cod_empresa: item.COD_EMPRESA,
            menu_ruta: item.MENU_RUTA,
            categorias: {}
        });

        const categoria = ensurePath(menu, ["categorias"], item.COD_CATEGORIA, {
            cod_categoria: item.COD_CATEGORIA,
            nom_cat: item.NOM_CAT,
            ruta_cat: item.RUTA_CAT,
            opciones: {}
        });

        const opcion = ensurePath(categoria, ["opciones"], item.COD_OPCION, {
            cod_opcion: item.COD_OPCION,
            nom_opcion: item.NOM_OPCION,
            nivel_opcion: item.NIVEL_OPCION,
            acciones: {}
        });

        opcion.acciones[item.COD_ACCION] ??= {
            cod_accion: item.COD_ACCION,
            nom_accion: item.NOM_ACCION
        };
    });

    return result;
}

function getConfiguracion(dataList) {
    const result = {
        paises: new Set(),
        empresas: new Set(),
        centrosCosto: new Set(),
        puesto_default: null,
        ruta_inicial: null
    };

    dataList.forEach(item => {
        // Collect unique empresas and centrosCosto
        result.paises.add(item.COD_PAIS);
        result.empresas.add(item.COD_EMPRESA);
        result.centrosCosto.add(item.COD_CC);

        // Set puesto_default if it's marked as default
        if (item.USUEMPPUE_DEFAULT == 'S') {
            result.puesto_default = {
                cod_puesto: item.COD_PUESTO,
                puesto_desc: item.PUESTO_DESC,
                cod_pais: item.COD_PAIS_PUESTO,
                cod_emp: item.COD_EMPRESA_PUESTO,
                cod_cc: item.COD_CC_PUESTO,
                nombre_pais: item.NOMBRE_PAIS_PUESTO,
                nombre_emp: item.NOMBRE_EMP_PUESTO,
                nombre_cc: item.NOMBRE_CC_PUESTO,
                cod_estado: item.COD_ESTADO_PUESTO,
                estado_desc: item.ESTADO_DESC,
                cod_tipo_asignacion: item.COD_TIPO_ASIGNACION
            };
        }

        // Set ruta_inicial (assuming all entries have the same value for default user)
        if (item.RUTA_INICIAL) {
            result.ruta_inicial = item.RUTA_INICIAL;
        }
    });

    // Convert Sets to arrays for JSON output
    result.paises = [...result.paises];
    result.empresas = [...result.empresas];
    result.centrosCosto = [...result.centrosCosto];

    return result;
}

function construirArbolPermisos(data) {
    const resultado = {
        paises: {},
        empresas: {},
        centrosCosto: {},
        modulos: {},
        menus: {},
        categorias: {},
        opciones: {},
        acciones: {}
    };

    data.forEach(row => {
        if (!resultado.paises[row.COD_PAIS]) {
            resultado.paises[row.COD_PAIS] = {
                cod_pais: row.COD_PAIS,
                nombre_pais: row.NOMBRE_PAIS,
                empresas: new Set()
            };
        }

        if (row.COD_EMPRESA && !resultado.empresas[row.COD_EMPRESA]) {
            resultado.empresas[row.COD_EMPRESA] = {
                cod_empresa: row.COD_EMPRESA,
                nombre_emp: row.NOMBRE_EMP,
                centrosCosto: new Set()
            };
        }
        resultado.paises[row.COD_PAIS].empresas.add(row.COD_EMPRESA);

        if (row.COD_CC && !resultado.centrosCosto[row.COD_CC]) {
            resultado.centrosCosto[row.COD_CC] = {
                cod_cc: row.COD_CC,
                nombre_cc: row.NOMBRE_CC,
                modulos: new Set()
            };
        }
        resultado.empresas[row.COD_EMPRESA]?.centrosCosto.add(row.COD_CC);


        if (row.COD_MODULO && !resultado.modulos[row.COD_MODULO]) {
            resultado.modulos[row.COD_MODULO] = {
                cod_modulo: row.COD_MODULO,
                nom_modulo: row.NOM_MODULO,
                modulo_ruta: row.MODULO_RUTA,
                modulo_icono: row.MODULO_ICONO,
                menus: new Set()
            };
        }
        resultado.centrosCosto[row.COD_CC]?.modulos.add(row.COD_MODULO);

        if (row.COD_MENU && !resultado.menus[row.COD_MENU]) {
            resultado.menus[row.COD_MENU] = {
                cod_menu: row.COD_MENU,
                nom_menu: row.NOM_MENU,
                menu_ruta: row.MENU_RUTA,
                menu_icono: row.MENU_ICONO,
                cod_cc: row.COD_CC_MENU,
                cod_empresa: row.COD_EMPRESA_MENU,
                categorias: new Set()
            };
        }
        resultado.modulos[row.COD_MODULO]?.menus.add(row.COD_MENU);

        if (row.COD_CATEGORIA && !resultado.categorias[row.COD_CATEGORIA]) {
            resultado.categorias[row.COD_CATEGORIA] = {
                cod_categoria: row.COD_CATEGORIA,
                nom_cat: row.NOM_CAT,
                ruta_cat: row.RUTA_CAT,
                categoria_icono: row.CATEGORIA_ICONO,
                opciones: new Set()
            };
        }
        resultado.menus[row.COD_MENU]?.categorias.add(row.COD_CATEGORIA);

        if (row.COD_OPCION && !resultado.opciones[row.COD_OPCION]) {
            resultado.opciones[row.COD_OPCION] = {
                cod_opcion: row.COD_OPCION,
                nom_opcion: row.NOM_OPCION,
                nivel_opcion: row.NIVEL_OPCION,
                opcion_icono: row.OPCION_ICONO,
                acciones: new Set()
            };
        }
        resultado.categorias[row.COD_CATEGORIA]?.opciones.add(row.COD_OPCION);

        if (row.COD_ACCION && !resultado.acciones[row.COD_ACCION]) {
            resultado.acciones[row.COD_ACCION] = {
                cod_accion: row.COD_ACCION,
                nom_accion: row.NOM_ACCION,
                accion_icono: row.ACCION_ICONO,
            };
        }
        resultado.opciones[row.COD_OPCION]?.acciones.add(row.COD_ACCION);
    });

    for (const nivel of ['paises', 'empresas', 'centrosCosto', 'modulos', 'menus', 'categorias', 'opciones']) {
        for (const key in resultado[nivel]) {
            for (const subKey in resultado[nivel][key]) {
                const val = resultado[nivel][key][subKey];
                if (val instanceof Set) {
                    resultado[nivel][key][subKey] = Array.from(val);
                }
            }
        }
    }

    return resultado;
}