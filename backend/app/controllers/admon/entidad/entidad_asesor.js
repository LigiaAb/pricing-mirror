

module.exports.getlista_entidad_asesor = async (campos) => {
    
    if(('entidad_id' in campos)){

        const estructuraConsulta = azureSqlClient({ EA:"ENTIDAD_ASESOR"})
        .leftJoin({ E:"ENTIDAD"}, function() {
            this.on('E.ENTIDAD_ID', '=', 'EA.ENTIDAD_ID');
        })
        .leftJoin({ T:"TIPO"}, function (){
            this.on('T.TIPO_ID', '=', 'EA.TIPO_ID');
        })
        .leftJoin({EM:"EMPRESA"} , function(){
            this.on('EM.EMPRESA_ID', '=', 'EA.EMPRESA_ID');
        })
        .leftJoin({CC:"CENTRO_COSTO"}, function() {
            this.on('CC.CENCOS_ID', '=', 'EA.CENCOS_ID');
        })
        .leftJoin({EMP:"EMPLEADO"}, function() {
            this.on('EMP.EMPLEADO_ID', '=', 'EA.EMPLEADO_ID');
        })
    
        const data = await estructuraConsulta.select(
            "EA.ENTIDADASESOR_ID AS ENTIDAD_ASESOR_ID",
            "EA.ENTIDAD_ID",
            "E.ENTIDAD_NOMBRE",
            "EA.TIPO_ID",
            "EA.EMPRESA_ID",
            "EM.EMPRESA_NOMBRE",
            "EA.CENCOS_ID",
            "CC.CENCOD_NOMBRE",
            "EA.EMPLEADO_ID",
            "EA.ENTIDADASESOR_PORCENTAJE",
        
            "EMP.EMPLEADO_NOMBRES AS NOMBRE_EMPLEADO",
            "EMP.EMPLEADO_APELLIDOS AS APELLIDO_EMPLEADO"
        )
    
        return data;
    }else {
        return {'success': false, 'cod_mensaje': 1044, 'mensaje': 'Faltan parametros requeridos, verifique'};
    }

}

module.exports.insertar_entidad_asesor = async (campos) => {
    if(('entidad_id' in campos) && ('tipo_id' in campos)
        && ('empresa_id' in campos) && ('cencos_id' in campos)
        && ('empleado_id' in campos) && ('entidadasesor_porcentaje' in campos)){
            try {
                
                let reinsert = await azureSqlClient("ENTIDAD_ASESOR")
                .insert({
                    ENTIDAD_ID: campos.entidad_id,
                    TIPO_ID: campos.tipo_id,
                    EMPRESA_ID: campos.empresa_id,
                    CENCOS_ID: campos.cencos_id,
                    EMPLEADO_ID: campos.empleado_id,
                    ENTIDADASESOR_PORCENTAJE: campos.entidadasesor_porcentaje
                })
                .returning("ENTIDADASESOR_ID")
                .then(async (key) => {
                    console.log('Nuevo ENTIDAD_ASESOR creado:', key[0]['ENTIDADASESOR_ID']);
                    return {
                        'success': true,
                        "cod_mensaje": 1041,
                        'mensaje': 'Entidad asesor creado correctamente',
                        'entidadasesor_id': key[0]['ENTIDADASESOR_ID'].toString()
                    }
                }).catch((e) => {
                    console_log(e);
                    return {"success": false, "cod_mensaje": 1042, "error": e.toString()};
                })

                return reinsert;

            } catch (error) {
                return {'succcess': false , 'cod_mensaje': 1043, 'error': error.toString()};
                
            }
        }else {
            return {'success': false, 'cod_mensaje': 1044, 'mensaje': 'Faltan parametros requeridos, verifique'};
        }
}