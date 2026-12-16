
//ES-2026-07-07

const { inserta_entidad_nombre } = require("./entidad_nombre");
const { insertar_relacion } = require("./entidad_relacion");
const { inserta_entidad } = require("./entidades");

//Replicar entidades
async function re_plicar_cliente_a_shipper(){
    //buscar entidades tipo cliente
    const lista_clientes = await azureSqlClient("ENTIDAD")
                        .where("TIPO_ID", 3)
                        .select();
    if(lista_clientes.length>0){
        // revisar si ya tiene un shipper ese cliente

        for (let index = 0; index < lista_clientes.length; index++) {
            const fentidad = lista_clientes[index];
            console_log("Posicion a recorrer" , index, "entidad" , fentidad.ENTIDAD_ID);

            const fila_entidad_shipper = await azureSqlClient("ENTIDAD_RELACION")
                                        .where("ENTIDAD_ID_1", fentidad.ENTIDAD_ID)
                                        .where("ENTIDAD_ID_2", fentidad.ENTIDAD_ID)
                                        .first();

            if(fila_entidad_shipper){
                console_log("Ya tiene shipper esta entidad, pasa a la siguiente");
            }else{
                console_log("Se debe de crear el shipper y la relacion");

                //CREAR JSON PARA REGISTRAR SHIPPER
                const fila_nueva_entidad = {
                    "cod_tipo"              : 155,
                    "entidad_nombre"        : fentidad.ENTIDAD_NOMBRE,
                    "cod_estado"            : fentidad.ESTADO_ID,
                    "cod_industria"         : fentidad.INDUSTRIA_ID,
                    "cod_pais"              : fentidad.PAIS_ID,
                    "cod_ciudad"            : fentidad.CIUDAD_ID,
                    "limite_credito"        : fentidad.ENTIDAD_LIMITE_CREDITO,
                    "cod_moneda_credito"    : fentidad.MONEDA_ID,
                    'utilizacion_credito'   : fentidad.ENTIDAD_UTILIZACION_CREDITO
                };

                //registrar entidad shipper
                const resultado_crea_entidad = await inserta_entidad(fila_nueva_entidad);

                if(resultado_crea_entidad.success){
                    //registrar nombre entidad
                    const fila_entidad_nombre = await azureSqlClient("ENTIDAD_NOMBRE")
                                                .where("ENTIDAD_ID", fentidad.ENTIDAD_ID)
                                                .where("TIPO_ID", 13)
                                                .where("ESTADO_ID", 1)
                                                .first();
                    if(fila_entidad_nombre){
                        //registrar nombre de entidad shipper
                        const json_nombre_entidad_shipper = {
                            "cod_tipo"              : 13,
                            "entidadnombre_nombre"  : fila_entidad_nombre.ENTIDADNOMBRE_NOMBRE,
                            "entidad_id"            : fentidad.ENTIDAD_ID,
                            "cod_estado"            : fila_entidad_nombre.ESTADO_ID,
                            "cod_pais"              : fila_entidad_nombre.PAIS_ID,
                        };

                        await inserta_entidad_nombre(json_nombre_entidad_shipper);
                    }else{
                        console_log("No fue localizado entidad nombre para la entidad");
                    }

                    //registrar entidad shipper relacion con cliente
                    const json_relacion_entidad = {
                        "entidad_id_1"  : fentidad.ENTIDAD_ID,
                        "entidad_id_2"  : resultado_crea_entidad.entidad_id,
                        "cod_estado"    : 1,
                        "cod_tipo"      : 301
                    };

                    await insertar_relacion(json_relacion_entidad);
                }else{
                    console_log("No se logro crear la entidad shipper; revisa");
                    console_log(resultado_crea_entidad);
                }
            }
        }
    }else{
        console_log("sin registros localizados");
    }
}

module.exports = {
    re_plicar_cliente_a_shipper
}