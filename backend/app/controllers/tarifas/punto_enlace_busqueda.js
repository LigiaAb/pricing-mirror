// Busqueda de puntos de enlace para Tarifas y Cotizaciones: el front ya no descarga
// el catalogo completo (14 000+ puntos, ~3.4 MB). Dos formas de consultar:
// - ref_busqueda (min. 3 letras): por codigo o nombre; opcional cod_pais y cod_tipo. Max. 100.
// - cod_puntoenlace: uno o varios ids separados por coma (para mostrar los ya guardados).
const MAX_RESULTADOS = 100;

module.exports.busqueda_punto_enlace_tarifa = async (campos) => {
    const ids = String(campos.cod_puntoenlace ?? "")
        .split(",")
        .map((id) => Number(id.trim()))
        .filter((id) => Number.isInteger(id) && id > 0);
    const texto = String(campos.ref_busqueda ?? "").trim();

    if (ids.length === 0 && texto.length < 3) {
        return [];
    }

    const estructuraConsulta = azureSqlClient({ PE: "PUNTO_ENLACE" })
        .leftJoin({ PEI: "PUNTO_ENLACE_IDENTIFICACION" }, function () {
            this.on("PE.PUNTOENLACE_ID", "=", "PEI.PUNTOENLACE_ID")
            .onIn("PEI.TIPO_ID", [78, 80, 112]);
        })
        .leftJoin({ TI: "TIPO" }, function () {
            this.on("TI.TIPO_ID", "=", "PE.TIPO_ID");
        })
        .leftJoin({ P: "PAIS" }, function () {
            this.on("P.PAIS_ID", "=", "PE.PAIS_ID");
        })
        .leftJoin({ ES: "ESTADO" }, function () {
            this.on("ES.ESTADO_ID", "=", "PE.ESTADO_ID");
        })
        .leftJoin({ C: "CONTINENTE" }, function () {
            this.on("P.CONTINENTE_ID", "=", "C.CONTINENTE_ID");
        });

    if (ids.length > 0) {
        estructuraConsulta.whereIn("PE.PUNTOENLACE_ID", ids);
    } else {
        estructuraConsulta
            .where(function () {
                this.where("PE.PUNTOENLACE_NOMBRE", "like", `%${texto}%`)
                .orWhere("PEI.PEIDENTFICACION_CODIGO", "like", `%${texto}%`);
            })
            .limit(MAX_RESULTADOS);
    }
    if ("cod_pais" in campos) {
        estructuraConsulta.where("PE.PAIS_ID", `${campos.cod_pais}`);
    }
    if ("cod_tipo" in campos) {
        estructuraConsulta.where("PE.TIPO_ID", `${campos.cod_tipo}`);
    }
    if ("cod_estado" in campos) {
        estructuraConsulta.where("PE.ESTADO_ID", `${campos.cod_estado}`);
    }

    // Mismas columnas que lista-punto_enlace.
    const data = await estructuraConsulta.select(
        "PE.PUNTOENLACE_ID AS COD_PUNTOENLACE",
        "PEI.PEIDENTFICACION_CODIGO AS CODIGO",
        "PE.PUNTOENLACE_NOMBRE AS NOMBRE",
        "PE.PAIS_ID AS COD_PAIS",
        "P.PAIS_NOMBRE AS NOMBRE_PAIS",
        "C.CONTINENTE_ID AS COD_CONTINENTE",
        "C.CONTINENTE_NOMBRE",
        "PE.TIPO_ID AS COD_TIPO",
        "TI.TIPO_DESCRIPCION",
        "PE.ESTADO_ID AS COD_ESTADO",
        "ES.ESTADO_DESCRIPCION AS ESTADO_DESC",
    );
    return data;
};
