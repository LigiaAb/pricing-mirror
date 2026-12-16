const { inserta_entidad_transaction } = require('../entidad/entidades');
const { insert_entidad_identificacion, insertar_entidad_identificacion } = require('../entidad/entidad_identificacion');
const { inserta_entidad_direccion } = require('../entidad/entidad_direccion');

module.exports.procesar_entidades_oracle = async () => {

    // const oneWeekAgo = new Date("01/01/2024");

    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 2);

    let entidad_oracle = await oracleClient({C:"CROPA.CLIENTE"})
    .leftJoin({ DC: "CROPA.DIRECCION_CLIENTE" }, function () {
        this.on( 'DC.CLI_CODIGO', '=', 'C.CLI_CODIGO');
    }) 

    .whereNot('C.CLI_CODIGO', 'like', 'T%')
    .whereNot('C.CLI_CODIGO', 'like', 'S%')
    .whereNot('C.CLI_CODIGO', 'like', 'H%')
    .where('C.CLI_PAIS', '!=', '   ')
    .whereNotNull('C.CLI_PAIS')
    .where('C.CLI_PAIS', '!=', '1')
    .whereNotNull('C.CLI_FECALTA')
    .andWhere('CLI_FECALTA', '>=', oneWeekAgo)
    .select(
        "C.CLI_CODIGO", 
        "C.CLI_NOMBRE", 
        "CLI_PAIS", 
        oracleClient.raw(`LISTAGG(C.CLI_NIT, '|||') WITHIN GROUP (ORDER BY C.CLI_NIT) AS CLI_NIT`),
        oracleClient.raw(`LISTAGG(DC.DIRCLIE_DIR, '|||') WITHIN GROUP (ORDER BY DC.DIRCLIE_DIR) AS DIRCLIE_DIR`)
    )
    .groupBy("C.CLI_CODIGO", "C.CLI_NOMBRE", "CLI_PAIS")

    // return entidad_oracle

    const lista_agregados = []

    for await(let entidad of entidad_oracle){

        let entidad_azure = await azureSqlClient({EN: 'ENTIDAD'})
        .leftJoin({ EI: "ENTIDAD_IDENTIFICACION" }, function () {
            this.on( 'EN.ENTIDAD_ID', '=', 'EI.ENTIDAD_ID');
        }) 
        .where('EI.IDENTIFICACION_ID', 12) //COD_CROPA
        .where('EI.ENTIDADIDENTIFICACIO_NUMERO', entidad.CLI_CODIGO.trim())
        .select("EN.ENTIDAD_ID")
        .first()

        if(entidad_azure) continue

        let pais = await azureSqlClient({P: 'PAIS'})
        .where('P.PAIS_CODIGO_2', entidad.CLI_PAIS.trim())
        .select("P.PAIS_ID").first()

        const nueva_entidad = await inserta_entidad_transaction({
            "entidad_nombre": entidad.CLI_NOMBRE,
            "cod_pais": pais ? pais.PAIS_ID : 1001,
            "cod_industria": 3,
            "limite_credito": 0,
            "cod_moneda": 1,
            "credito_utilizado": 0,
            "cod_tipo": 3,
            "paises_asociados": [1001],
            "cod_estado": 1,
        })

        if(nueva_entidad.success){

            lista_agregados.push({...entidad, entidad_id: nueva_entidad.entidad_id })

            // CREAR IDENTIFICACION COD_CROPA
            let insert_enti_ident = await insertar_entidad_identificacion({
                cod_identificacion : 12, 
                entidad_id : nueva_entidad.entidad_id,
                cod_estado : 1,
                entidadidentificacio_numero : entidad.CLI_CODIGO.trim(),
                entidadidentificacion_ruta : null,
            });

            if(entidad.CLI_NIT){
                const lista_nits = entidad.CLI_NIT?.split('|||') || []
                console.log(lista_nits)
                for await(let nit of lista_nits){
                    const ins_nit = await insertar_entidad_identificacion({
                        cod_identificacion : 3,
                        entidad_id : nueva_entidad.entidad_id,
                        cod_estado : 1,
                        entidadidentificacio_numero : nit.toString(),
                        entidadidentificacion_ruta : null,
                    }); 
                }
            }
            if(entidad.DIRCLIE_DIR){
                const lista_dirs = entidad.DIRCLIE_DIR?.split('|||') || [] 
                for await(let dir of lista_dirs){
                    const ins_dir = await inserta_entidad_direccion({
                        cod_tipo : 11,
                        entidaddireccion_direccion : dir.trim(),
                        entidaddireccion_zona : null,
                        entidaddireccion_km : null,
                        cod_muni : null,
                        cod_depto : null,
                        cod_pais : pais ? pais.PAIS_ID : 1001,
                        entidad_id : nueva_entidad.entidad_id,
                        cod_estado : 1
                    });
        
                }
            }
        }  
    }
    return lista_agregados
}