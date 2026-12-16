const { getdatos_ciudad, inserta_ciudad, actualiza_ciudad, eliminar_ciudad } = require("../../app/controllers/admon/catalogos/ciudad");
const { getdatos_correlativo, inserta_correlativo, actualiza_correlativo, eliminar_correlativo } = require("../../app/controllers/admon/catalogos/correlativo");
const { getdatos_depto, inserta_depto, actualiza_depto, eliminar_depto } = require("../../app/controllers/admon/catalogos/departamento");
const { getdatos_identificacion, inserta_identificacion, actualiza_identificacion, eliminar_identificacion } = require("../../app/controllers/admon/catalogos/identificacion");
const { getdatosimpuesto, insertimpuesto, actualizaimpuesto, eliminarimpuesto, getdatosimpuesto_pais, insertimpuesto_pais, actualizaimpuesto_pais, eliminarimpuesto_pais } = require("../../app/controllers/admon/catalogos/impuesto");
const { getdatosindustria, insertindustria, actualizaindustria, eliminarindustria } = require("../../app/controllers/admon/catalogos/industria");
const { getdatosmoneda, insertmoneda, actualizamoneda, eliminarmoneda } = require("../../app/controllers/admon/catalogos/moneda");
const { getdatos_distrito } = require("../../app/controllers/admon/catalogos/distrito");
const { getdatos_muni, inserta_muni, actualiza_muni, eliminar_muni } = require("../../app/controllers/admon/catalogos/municipo");
const { getdatos_region, inserta_region, actualiza_region, eliminar_region } = require("../../app/controllers/admon/catalogos/region");
const { getdatos_region_pais, inserta_region_pais, actualiza_region_pais, eliminar_region_pais } = require("../../app/controllers/admon/catalogos/region_pais");
const { getdatos_temperamento, inserta_temperamento, actualiza_temperamento, eliminar_temperamento } = require("../../app/controllers/admon/catalogos/temperamento");
const { inserta_tipo, getdatostipo, actualiza_tipo, eliminar_tipo } = require("../../app/controllers/admon/catalogos/tipo");
const { get_tipo_cambio } = require("../../app/controllers/admon/catalogos/tipo_cambio");
const { getdatos_tratamiento, inserta_tratamiento, actualiza_tratamiento, eliminar_tratamiento } = require("../../app/controllers/admon/catalogos/tratamiento");
const { getlista_objetivos, insertar_objetivo, actualizar_objetivo, eliminar_objetivo, getreporte_objetivos } = require("../../app/controllers/admon/catalogos/objetivos");
const { getlista_periodicidad, insertar_periodicidad, actualizar_periodicidad, eliminar_periodicidad } = require("../../app/controllers/admon/catalogos/periodicidad");
const { getlista_aeropuerto, insertar_aeropuerto, actualizar_aeropuerto, eliminar_aeropuerto } = require("../../app/controllers/admon/catalogos/aeropuertos");
const { getlista_puertos, insertar_puerto, actualizar_puerto, eliminar_puerto } = require("../../app/controllers/admon/catalogos/puertos");
const { get_lista_tiporelacion, inserta_tiporelacion, actualiza_tiporelacion, eliminar_tiporelacion } = require("../../app/controllers/admon/catalogos/tipo_relacion");
const { get_lista_tipocenco, inserta_tipocenco, actualiza_tipocenco, eliminar_tipocenco } = require("../../app/controllers/admon/catalogos/tipo_cenco");
const { getlista_punto_enlace, insertar_punto_enlace, actualizar_punto_enlace, eliminar_punto_enlace, buscar_punto_enlace, obtenerdatos_punto_enlace } = require("../../app/controllers/admon/catalogos/punto_enlace");
const { getlista_punto_enlace_identificacion, insertar_punto_enlace_identificacion, actualizar_punto_enlace_identificacion, eliminar_punto_enlace_identificacion } = require("../../app/controllers/admon/catalogos/punto_enlace_identificacion");
const { getlista_punto_enlace_nombre, insertar_punto_enlace_nombre, actualizar_punto_enlace_nombre, eliminar_punto_enlace_nombre } = require("../../app/controllers/admon/catalogos/punto_enlace_nombre");
const { getlista_criterios, insertar_criterio, actualizar_criterio, eliminar_criterio } = require("../../app/controllers/admon/catalogos/criterios");
const { getdato_incoterm, insert_incoterm, actualiza_incoterm, eliminar_incoterm } = require("../../app/controllers/admon/catalogos/incoterms");
const { getlista_equipo, insertar_equipo, actualizar_equipo, eliminar_equipo } = require("../../app/controllers/admon/catalogos/equipos");
const { getlista_banco, insertar_banco, actualizar_banco, eliminar_banco } = require("../../app/controllers/admon/catalogos/bancos");
const { obtener_nivel_puesto } = require("../../app/controllers/admon/usuario/usuario_empleado_puesto");

module.exports.route_catalogos = (app) => {
    //Apis para crus de impuesto    
    app.get("/lista-impuesto", (req, res) => {
        getdatosimpuesto(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/insertar-impuesto", (req, res) => {        
        insertimpuesto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/actualizar-impuesto", (req, res) => {
        actualizaimpuesto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminar-impuesto", (req, res) => {
        eliminarimpuesto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para crud de impuesto por pais
    app.get("/lista-impuesto-x-pais", (req, res) => {
        getdatosimpuesto_pais(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-impuesto-x-pais", (req, res) => {        
        insertimpuesto_pais(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/actualizar-impuesto-x-pais", (req, res) => {
        actualizaimpuesto_pais(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminar-impuesto-x-pais", (req, res) => {
        eliminarimpuesto_pais(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para moneda
    app.get("/lista-moneda", (req, res) => {
        getdatosmoneda(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-moneda", (req, res) => {
        insertmoneda(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/actualizar-moneda", (req, res) => {
        actualizamoneda(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminar-moneda", (req, res) => {
        eliminarmoneda(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para industria
    app.get("/lista-industria", (req, res) => {
        getdatosindustria(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-industria", (req, res) => {
        insertindustria(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/actualizar-industria", (req, res) => {
        actualizaindustria(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminar-industria", (req, res) => {
        eliminarindustria(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Api para tipo
    app.get("/lista-tipo", (req, res) => {
      getdatostipo(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-tipo", (req, res) => {
        inserta_tipo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/actualizar-tipo", (req, res) => {
      actualiza_tipo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminar-tipo", (req, res) => {
      eliminar_tipo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Api para relacion tipo
    app.get("/lista-relacion-tipo", (req, res) => {
      get_lista_tiporelacion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-relacion-tipo", (req, res) => {
        inserta_tiporelacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/actualizar-relacion-tipo", (req, res) => {
      actualiza_tiporelacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminar-relacion-tipo", (req, res) => {
      eliminar_tiporelacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Api para tipo por centro de costo
    app.get("/lista-tipo-cenco", (req, res) => {
      get_lista_tipocenco(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-tipo-cenco", (req, res) => {
        inserta_tipocenco(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/actualizar-tipo-cenco", (req, res) => {
      actualiza_tipocenco(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminar-tipo-cenco", (req, res) => {
      eliminar_tipocenco(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    // Apis para ciudad
    app.get("/lista-ciudad", (req, res) => {
      getdatos_ciudad(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-ciudad", (req, res) => {
      inserta_ciudad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-ciudad", (req, res) => {
      actualiza_ciudad(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-ciudad", (req, res) => {
      eliminar_ciudad(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para Departamentos
    app.get("/lista-depto-x-pais", (req, res) => {
      getdatos_depto(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-depto-x-pais", (req, res) => {
      inserta_depto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-depto-x-pais", (req, res) => {
      actualiza_depto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-depto-x-pais", (req, res) => {
      eliminar_depto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para Region
    app.get("/lista-region", (req, res) => {
      getdatos_region(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-region", (req, res) => {
      inserta_region(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-region", (req, res) => {
      actualiza_region(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-region", (req, res) => {
      eliminar_region(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });    


    //Apis para Region-por-pais
    app.get("/lista-region-x-pais", (req, res) => {
      getdatos_region_pais(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-region-x-pais", (req, res) => {
      inserta_region_pais(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-region-x-pais", (req, res) => {
      actualiza_region_pais(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-region-x-pais", (req, res) => {
      eliminar_region_pais(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    //Apis para identificacion
    app.get("/lista-identificacion", (req, res) => {
      getdatos_identificacion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-identificacion", (req, res) => {
      inserta_identificacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-identificacion", (req, res) => {
      actualiza_identificacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-identificacion", (req, res) => {
      eliminar_identificacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });  

    
    //Apis para tipo de cambio
  app.get("/lista-tipo-cambio", (req, res) => {
    get_tipo_cambio(req.query)
    .then((i) => {res.apiResponse(i)})
    .catch(e => res.apiResponse(undefined,e.message,404));
  });

  //Apis para correlativos
  app.get("/lista-correlativos", (req, res) => {
    getdatos_correlativo(req.query)
    .then((i) => {res.apiResponse(i)})
    .catch(e => res.apiResponse(undefined,e.message,404));
  });

  app.post("/insertar-correlativos", (req, res) => {
    inserta_correlativo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
  });

  app.post("/actualizar-correlativos", (req, res) => {
    actualiza_correlativo(req.body)
    .then((i) => {res.apiResponse(i)})
    .catch(e => res.apiResponse(undefined,e.message,404));
  });

  app.post("/eliminar-correlativos", (req, res) => {
    eliminar_correlativo(req.body)
    .then((i) => {res.apiResponse(i)})
    .catch(e => res.apiResponse(undefined,e.message,404));
  }); 
  
  app.get("/lista-distritos", (req, res) => {
    getdatos_distrito(req.query)
    .then((i) => {res.apiResponse(i)})
    .catch(e => res.apiResponse(undefined,e.message,404));
  });

  //APIS PARA MUNICIPIOS
  app.get("/lista-municipios", (req, res) => {
    getdatos_muni(req.query)
    .then((i) => {res.apiResponse(i)})
    .catch(e => res.apiResponse(undefined,e.message,404));
  });

  app.post("/insertar-municipios", (req, res) => {
    inserta_muni(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
  });

  app.post("/actualizar-municipios", (req, res) => {
    actualiza_muni(req.body)
    .then((i) => {res.apiResponse(i)})
    .catch(e => res.apiResponse(undefined,e.message,404));
  });

  app.post("/eliminar-municipios", (req, res) => {
    eliminar_muni(req.body)
    .then((i) => {res.apiResponse(i)})
    .catch(e => res.apiResponse(undefined,e.message,404));
  }); 

    

    //APIS PARA TRATAMIENTO
    app.get("/lista-municipios", (req, res) => {
      getdatos_muni(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/insertar-municipios", (req, res) => {
      inserta_muni(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/actualizar-municipios", (req, res) => {
      actualiza_muni(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminar-municipios", (req, res) => {
      eliminar_muni(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    }); 


        //APIS PARA TRATAMIENTO
    app.get("/lista-tratamiento", (req, res) => {
      getdatos_tratamiento(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/insertar-tratamiento", (req, res) => {
      inserta_tratamiento(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/actualizar-tratamiento", (req, res) => {
      actualiza_tratamiento(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminar-tratamiento", (req, res) => {
      eliminar_tratamiento(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //APIS PARA TEMPERAMENTO
    app.get("/lista-temperamento", (req, res) => {
      getdatos_temperamento(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/insertar-temperamento", (req, res) => {
      inserta_temperamento(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/actualizar-temperamento", (req, res) => {
      actualiza_temperamento(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
  
    app.post("/eliminar-temperamento", (req, res) => {
      eliminar_temperamento(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para objetivos
    app.get("/lista-objetivos", (req, res) => {
      getlista_objetivos(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-objetivos", (req, res) => {        
      insertar_objetivo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-objetivos", (req, res) => {
      actualizar_objetivo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-objetivos", (req, res) => {
      eliminar_objetivo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/reporte-objetivos", (req, res) => {
      getreporte_objetivos(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para periodiciadad
    app.get("/lista-periodicidad", (req, res) => {
      getlista_periodicidad(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-periodicidad", (req, res) => {        
      insertar_periodicidad(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-periodicidad", (req, res) => {
      actualizar_periodicidad(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-periodicidad", (req, res) => {
      eliminar_periodicidad(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para aeropuertos
    app.get("/lista-aeropuertos", (req, res) => {
      getlista_aeropuerto(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-aeropuertos", (req, res) => {        
      insertar_aeropuerto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-aeropuertos", (req, res) => {
      actualizar_aeropuerto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-aeropuertos", (req, res) => {
      eliminar_aeropuerto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para puertos
    app.get("/lista-puertos", (req, res) => {
      getlista_puertos(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-puertos", (req, res) => {        
      insertar_puerto(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-puertos", (req, res) => {
      actualizar_puerto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-puertos", (req, res) => {
      eliminar_puerto(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para puntos de enlace
    app.get("/lista-punto_enlace", (req, res) => {
      getlista_punto_enlace(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.get("/obtener-datos-punto_enlace", (req, res) => {
      obtenerdatos_punto_enlace(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-punto_enlace", (req, res) => {        
      insertar_punto_enlace(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-punto_enlace", (req, res) => {
      actualizar_punto_enlace(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-punto_enlace", (req, res) => {
      eliminar_punto_enlace(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para bancos
    app.get("/lista-bancos", (req, res) => {
      getlista_banco(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-banco", (req, res) => {        
      insertar_banco(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-banco", (req, res) => {
      actualizar_banco(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-banco", (req, res) => {
      eliminar_banco(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para identificaciones de puntos de enlace
    app.get("/lista-identificacion-punto_enlace", (req, res) => {
      getlista_punto_enlace_identificacion(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-identificacion-punto_enlace", (req, res) => {        
      insertar_punto_enlace_identificacion(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-identificacion-punto_enlace", (req, res) => {
      actualizar_punto_enlace_identificacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-identificacion-punto_enlace", (req, res) => {
      eliminar_punto_enlace_identificacion(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para nombres de puntos de enlace
    app.get("/lista-nombre-punto_enlace", (req, res) => {
      getlista_punto_enlace_nombre(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-nombre-punto_enlace", (req, res) => {        
      insertar_punto_enlace_nombre(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-nombre-punto_enlace", (req, res) => {
      actualizar_punto_enlace_nombre(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-nombre-punto_enlace", (req, res) => {
      eliminar_punto_enlace_nombre(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });


    //Apis para criterios
    app.get("/lista-criterios", (req, res) => {
      getlista_criterios(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-criterio", (req, res) => {        
      insertar_criterio(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-criterio", (req, res) => {
      actualizar_criterio(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-criterio", (req, res) => {
      eliminar_criterio(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Apis para criterios
    app.get("/lista-incoterm", (req, res) => {
      getdato_incoterm(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-incoterm", (req, res) => {        
      insert_incoterm(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-incoterm", (req, res) => {
      actualiza_incoterm(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-incoterm", (req, res) => {
      eliminar_incoterm(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

     //Apis para equipos
    app.get("/lista-equipo", (req, res) => {
      getlista_equipo(req.query)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/insertar-equipo", (req, res) => {        
      insertar_equipo(req.body)
        .then((i) => {res.apiResponse(i)})
        .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/actualizar-equipo", (req, res) => {
      actualizar_equipo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    app.post("/eliminar-equipo", (req, res) => {
      eliminar_equipo(req.body)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });

    //Nivel del puesto del usuario en sesion (operador, jefe o gerente) por empresa y CC
    app.get("/obtener-nivel-puesto", (req, res) => {
      obtener_nivel_puesto(req.query, req.user)
      .then((i) => {res.apiResponse(i)})
      .catch(e => res.apiResponse(undefined,e.message,404));
    });
}

