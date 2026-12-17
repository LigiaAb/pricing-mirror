"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { normalizeKeys } from "@/features/carta-instrucciones";
import { paises, paisesPublico, relacionTipoPublico, tipos } from "@/features/catalogos";
import { useEntidadFallback } from "@/features/embarques/components/public/secciones/entidad-public-form/use-entidad-fallback";
import { useEntidadPublicCatalogos } from "@/features/embarques/components/public/secciones/entidad-public-form/use-entidad-public-catalogos";
import { useCatalogosPdfCargas } from "@/features/embarques/components/public/use-catalogos-pdf-cargas";
import { NIT_COD_IDENTIFICACION, TIPO_ENTIDAD } from "@/features/embarques/lib/constantes";
import {
  NuevaDireccionEntidad,
  NuevaIdentificacionEntidad,
  NuevoContactoEntidad,
  useFetchDatosEntidadPrivado,
  useFetchDatosEntidadPublico,
  useFetchDatosEntidadRelacionadaPrivado,
  useFetchDatosEntidadRelacionadaPublico,
  useFetchEntidadContacto,
  useFetchEntidades,
} from "@/features/entidades";
import { useUnidadesEmbarque } from "@/features/pricing/shared";
import { DialogComponent } from "@/shared/components/dialog-component";
import {
  alCambiarEntidad,
  contactosDeLista,
  detallesResueltos,
  empresasDelGrupo,
  entidadesDeRol,
  facturacionDelMaestro,
  maestroDeRelacionada,
  opcionesContactos,
  opcionesDe,
  opcionesEntidades,
  opcionesPorEtiqueta,
  opcionesPorId,
  opcionesTipo,
  type RolEntidad,
  rellenoEntidad,
  shipperPorDefecto,
  unidadesPublicas,
} from "../../lib/instrucciones/catalogos";
import { cwDeFila } from "../../lib/instrucciones/producto";
import type { PropsConCatalogos } from "./vista-instrucciones";

type JsonRecord = Record<string, unknown>;

/**
 * Lo que los catálogos toman de la carta ya cargada (`useDatosCartaPrivada` en
 * el operador, `useDatosCartaPublica` en el cliente).
 */
export type FuenteCatalogos = {
  /** Endpoints privados (operador) o públicos con el token del link (cliente). */
  apiMode: "private" | "public";
  /** Cliente: el token del link ya está fijado (consultas públicas habilitadas). */
  tokenReady: boolean;
  /** Entidad cliente del embarque (dueña de las entidades relacionadas). */
  entidadIdCliente: unknown;
  /**
   * Entidad de facturación (la cliente de la coordinación) y su contacto, como
   * `selectedEntidadId` / `contactoIdCliente` de `facturacion-publica.tsx`.
   */
  entidadIdFacturacion?: unknown;
  contactoIdFacturacion?: unknown;
  /** Nombre del transporte del embarque (`transporteDe`): calculadora de Producto. */
  transporte?: string | undefined;
  /** Catálogos de Detalles (`useCatalogosCartaPrivada`). */
  catalogos: {
    tipoPago?: readonly unknown[];
    tipoCarga?: readonly unknown[];
    servicios?: readonly unknown[];
    incoterm?: readonly unknown[];
    clasificacionCarga?: readonly unknown[];
    embalaje?: readonly unknown[];
  };
  /**
   * Campos de Shipper / Consignatario que el usuario cambió (`_modificados` de la
   * carta): al cargar no se llenan con la entidad si los dejó vacíos, como v1.
   */
  modificadosEntidad?: Partial<Record<RolEntidad, readonly string[]>> | undefined;
};

const ContextoFuente = createContext<FuenteCatalogos>({
  apiMode: "private",
  tokenReady: true,
  entidadIdCliente: null,
  catalogos: {},
});

/** Da a `CatalogosCarta` los datos de la carta del embarque abierto. */
export const ProveedorCatalogos = ContextoFuente.Provider;

/**
 * Entidades relacionadas del rol, como `useEntidadPublicForm`: el shipper con la
 * relación 155 (fuente autoritativa del shipper); el consignatario con la del
 * cliente (3).
 */
const COD_TIPO_RELACION: Record<RolEntidad, number> = {
  shipper: TIPO_ENTIDAD.shipper,
  consignatario: TIPO_ENTIDAD.cliente,
};

function CatalogosEntidad({
  area,
  valores,
  children,
  rellenar,
  rol,
}: PropsConCatalogos & { rol: RolEntidad }) {
  const { apiMode, tokenReady, entidadIdCliente, modificadosEntidad } = useContext(ContextoFuente);
  const privado = apiMode === "private";
  const parametros = {
    entidad_id: entidadIdCliente,
    cod_tipo: COD_TIPO_RELACION[rol],
    cod_estado: 1,
  };
  const relacionPrivada = useFetchDatosEntidadRelacionadaPrivado(parametros, {
    enabled: privado && Boolean(entidadIdCliente),
  });
  const relacionPublica = useFetchDatosEntidadRelacionadaPublico(parametros, {
    enabled: !privado && tokenReady && Boolean(entidadIdCliente),
  });
  const relacion = (privado ? relacionPrivada : relacionPublica).data;
  const entidades = useMemo(
    () =>
      entidadesDeRol(
        (relacion?.data ?? []).map((e: JsonRecord) => normalizeKeys(e)),
        rol,
      ),
    [relacion, rol],
  );

  // Ficha de la entidad elegida: solo el consignatario (`useEntidadFallback: false` en el shipper).
  const detalle = useEntidadFallback({
    apiMode,
    entidadSeleccionadaId: valores.entidad_id,
    codTipo: rol === "shipper" ? TIPO_ENTIDAD.shipper : TIPO_ENTIDAD.consignatario,
    tokenReady,
    enabled: rol === "consignatario",
  });

  // Contactos aparte, como legacy (`useFetchEntidadContacto` de `entidadPublicFormSection.jsx`):
  // la relación puede traer `data_contactos` vacío. Solo en privado (no hay
  // endpoint público de contactos), con el `cod_tipo` de la relación de la entidad.
  const idElegido = valores.entidad_id ?? "";
  const codTipoElegido = Number(
    entidades.find((e) => String(e.entidad_id) === idElegido)?.cod_tipo ??
      (rol === "shipper" ? TIPO_ENTIDAD.shipper : TIPO_ENTIDAD.consignatario),
  );
  const contactosAparte = useFetchEntidadContacto(
    { cod_tipo: codTipoElegido, entidad_id: Number(idElegido) },
    { enabled: privado && idElegido !== "" && codTipoElegido > 0 },
  ).data;
  const contactosSeparados = useMemo(
    () => (privado ? contactosDeLista(contactosAparte?.data ?? []) : []),
    [privado, contactosAparte],
  );

  const buscar = useCallback(
    (id: string): JsonRecord | null => {
      if (id === "") return null;
      const relacionada = entidades.find((e) => String(e.entidad_id) === id) ?? null;
      const entidad =
        detalle && String(detalle.entidad_id) === id
          ? { ...(relacionada ?? {}), ...detalle }
          : relacionada;
      // En privado la lista aparte manda (legacy: trae los datos completos).
      return entidad != null && id === idElegido && contactosSeparados.length > 0
        ? { ...entidad, data_contactos: contactosSeparados }
        : entidad;
    },
    [entidades, detalle, idElegido, contactosSeparados],
  );
  const actual = useMemo(() => buscar(valores.entidad_id ?? ""), [buscar, valores.entidad_id]);

  // Al cargar (y cuando llegan los datos de la entidad) llena los campos vacíos
  // con la entidad elegida, como `useEntidadPublicForm` del módulo actual.
  // Una vez por entidad y datos: lo que se borre después no se vuelve a llenar.
  // No llena lo que el usuario vació a propósito (`_modificados`); en el Shipper
  // solo cuenta el contacto: sus demás datos son de consulta y siempre se llenan.
  const modificados = modificadosEntidad?.[rol];
  const excluir = useMemo(
    () =>
      (modificados ?? []).filter((clave) => rol !== "shipper" || clave === "entidadcontacto_id"),
    [modificados, rol],
  );
  // Shipper sin entidad guardada: la misma preselección que la vista del
  // cliente (`entidadIdShipperCoord` del módulo actual), una sola vez al
  // llegar las entidades; si el usuario la quitó a propósito, no.
  const preseleccion = useRef(false);
  useEffect(() => {
    if (preseleccion.current || rellenar == null || rol !== "shipper" || relacion == null) return;
    preseleccion.current = true;
    if (valores.entidad_id || modificados?.includes("entidad_id")) return;
    const id = shipperPorDefecto(entidades, valores.entidad_nombre);
    if (id != null) rellenar(area.id, { entidad_id: id });
  }, [rellenar, rol, relacion, entidades, valores, modificados, area.id]);

  const llenado = useRef<string | null>(null);
  useEffect(() => {
    if (rellenar == null || actual == null) return;
    const firma = JSON.stringify(actual);
    if (llenado.current === firma) return;
    llenado.current = firma;
    const parche = rellenoEntidad(valores, actual, excluir);
    if (parche != null) rellenar(area.id, parche);
  }, [rellenar, actual, valores, excluir, area.id]);

  const geo = useEntidadPublicCatalogos({
    apiMode,
    tokenReady,
    codPaisInfo: valores.entidad_pais ?? "",
    codPaisDir: valores.direccion_recoleccion_pais ?? "",
    codDepto: valores.direccion_recoleccion_depto ?? "",
    masterCodPais: "",
    masterCodDepto: "",
  });

  const opciones = useMemo(() => {
    const paisesOpciones = opcionesPorId(geo.paisOptions);
    return {
      entidad_id: opcionesEntidades(
        // La entidad guardada siempre se ve, aunque su clasificación no sea del rol.
        actual && !entidades.includes(actual) ? [actual, ...entidades] : entidades,
      ),
      entidad_pais: paisesOpciones,
      direccion_recoleccion_pais: paisesOpciones,
      direccion_recoleccion_ciudad: opcionesPorId(geo.ciudadOptions),
      direccion_recoleccion_depto: opcionesPorId(geo.departamentoOptions),
      direccion_recoleccion_muni: opcionesPorId(geo.municipioOptions),
      entidad_industria: opcionesPorId(geo.industriaOptions),
      entidadcontacto_id: opcionesContactos(actual, valores),
      _contacto_tipo_list: opcionesPorId(geo.tiposContactoOptions),
    };
  }, [geo, entidades, actual, valores]);

  // Como el módulo actual: sin entidades que ofrecer (ya consultadas), captura
  // de una nueva (y de su contacto, por depender de ella); con entidad elegida
  // pero sin contactos, captura de un contacto nuevo (`sinContactosDisponibles`).
  const sinOpciones = [
    ...(relacion != null && opciones.entidad_id.length === 0 ? ["entidad_id"] : []),
    ...(actual != null && opciones.entidadcontacto_id.length === 0 ? ["entidadcontacto_id"] : []),
  ];
  return children({ opciones, alCambiar: alCambiarEntidad(buscar, actual), sinOpciones });
}

function CatalogosDetalles({ area, valores, children, rellenar }: PropsConCatalogos) {
  const { catalogos } = useContext(ContextoFuente);
  // Lo guardado como id (tipo de pago, carga, servicio) o código de incoterm
  // pasa al valor del select al llegar los catálogos, como `buildInitValues`.
  const resueltos = useMemo(() => detallesResueltos(valores, catalogos), [valores, catalogos]);
  useEffect(() => {
    if (rellenar != null && resueltos != null) rellenar(area.id, resueltos);
  }, [rellenar, resueltos, area.id]);
  const opciones = useMemo(
    () => ({
      tipoPago: opcionesPorEtiqueta(catalogos.tipoPago),
      tipoCarga: opcionesPorEtiqueta(catalogos.tipoCarga),
      servicio: opcionesPorEtiqueta(catalogos.servicios),
      incoterm: opcionesPorId(catalogos.incoterm),
      clasificacionCarga: opcionesPorId(catalogos.clasificacionCarga),
    }),
    [catalogos],
  );
  return children({ opciones });
}

/** Tipo de entidad pre-cliente / cliente (`facturacion-publica.tsx`). */
const COD_TIPO_PRE_CLIENTE = 5;
const COD_TIPO_CLIENTE = 3;

type DialogoFacturacion = "nit" | "direccion" | "contacto";

/**
 * Facturación: la empresa a facturar (`entidad_facturacion`) se elige entre la
 * entidad cliente y las empresas de su grupo (relación GRUPO EMPRESA,
 * `empresasDelGrupo`); vacía o sin grupo, el cliente. Ya no se toma del shipper.
 * Sus datos salen del maestro (`recuperar-datos-entidad`), como
 * `facturacion-publica.tsx`: en el operador, consultado con su `cod_tipo` (el
 * cliente: 5 si es pre-cliente); en el cliente, el endpoint público da solo la
 * ficha del dueño del link, así que una empresa del grupo sale de la relación
 * (`maestroDeRelacionada`). El operador tiene «Recargar» y «Agregar» NIT,
 * dirección fiscal y contacto en el maestro de la empresa mostrada, como
 * `FacturacionSection` del módulo actual.
 */
function CatalogosFacturacion({ area, valores, children, rellenar }: PropsConCatalogos) {
  const { apiMode, tokenReady, entidadIdCliente, entidadIdFacturacion, contactoIdFacturacion } =
    useContext(ContextoFuente);
  const privado = apiMode === "private";
  const idCliente = entidadIdFacturacion ?? entidadIdCliente;
  const textoCliente = idCliente == null ? "" : String(idCliente);
  const hayCliente = textoCliente !== "";

  // Empresas del grupo: misma consulta de relaciones que el Consignatario.
  const parametrosRelacion = {
    entidad_id: entidadIdCliente,
    cod_tipo: TIPO_ENTIDAD.cliente,
    cod_estado: 1,
  };
  const relacionPrivada = useFetchDatosEntidadRelacionadaPrivado(parametrosRelacion, {
    enabled: privado && Boolean(entidadIdCliente),
  });
  const relacionPublica = useFetchDatosEntidadRelacionadaPublico(parametrosRelacion, {
    enabled: !privado && tokenReady && Boolean(entidadIdCliente),
  });
  const relacion = (privado ? relacionPrivada : relacionPublica).data;
  const grupo = useMemo(
    () => empresasDelGrupo((relacion?.data ?? []).map((e: JsonRecord) => normalizeKeys(e))),
    [relacion],
  );

  const elegida = valores.entidad_facturacion ?? "";
  const otraEmpresa = elegida !== "" && elegida !== textoCliente;
  const empresa = otraEmpresa
    ? (grupo.find((e) => String(e.entidad_id) === elegida) ?? null)
    : null;
  /** Empresa del grupo guardada pero las relaciones aún no llegan: no se llena nada. */
  const esperando = otraEmpresa && relacion == null;
  const entidadId = empresa == null ? textoCliente : elegida;
  const hayEntidad = entidadId !== "";

  const { data: clienteEntidades = [], isSuccess: clienteConsultado } = useFetchEntidades(
    { tipo_entidad: "CLIENTE", entidad_id: idCliente },
    { enabled: privado && hayCliente },
  );
  // `string | number`: lo piden los formularios de entidades (NIT, dirección, contacto).
  const codTipoEntidad: unknown =
    empresa == null ? clienteEntidades[0]?.cod_tipo : empresa.cod_tipo;
  const codTipo: string | number =
    typeof codTipoEntidad === "number" || typeof codTipoEntidad === "string"
      ? codTipoEntidad
      : empresa == null && clienteConsultado && clienteEntidades.length === 0
        ? COD_TIPO_PRE_CLIENTE
        : COD_TIPO_CLIENTE;
  const maestroPrivado = useFetchDatosEntidadPrivado(
    { entidad_id: entidadId, cod_tipo: codTipo },
    { enabled: privado && hayEntidad && !esperando && (empresa != null || clienteConsultado) },
  );
  // El endpoint público da siempre la ficha del dueño del link (el cliente).
  const maestroPublico = useFetchDatosEntidadPublico(
    { entidad_id: textoCliente },
    { enabled: !privado && tokenReady && hayCliente },
  );
  const maestro: unknown = privado
    ? maestroPrivado.data
    : empresa == null
      ? maestroPublico.data
      : maestroDeRelacionada(empresa);

  // Opciones: el cliente (nombre de su ficha) y las empresas del grupo.
  const nombreCliente =
    (privado
      ? clienteEntidades[0]?.entidad_nombre
      : facturacionDelMaestro(maestroPublico.data, null)?.cliente) ||
    (empresa == null ? (facturacionDelMaestro(maestro, null)?.cliente ?? "") : "");
  const opciones = useMemo(
    () => ({
      entidad_facturacion: opcionesDe(
        [{ entidad_id: textoCliente, entidad_nombre: nombreCliente || "Cliente" }, ...grupo],
        (e) => e.entidad_id,
        (e) => e.entidad_nombre,
      ),
    }),
    [textoCliente, nombreCliente, grupo],
  );

  // Lo del maestro reemplaza lo de la carta, cada vez que cambia. Sin empresa
  // elegida, se elige el cliente (cuenta como guardado).
  const parche = useMemo(() => {
    if (esperando) return null;
    const datos = facturacionDelMaestro(maestro, empresa == null ? contactoIdFacturacion : null);
    if (elegida === "" && hayCliente) return { ...datos, entidad_facturacion: textoCliente };
    return datos;
  }, [esperando, maestro, empresa, contactoIdFacturacion, elegida, hayCliente, textoCliente]);
  const llenado = useRef<string | null>(null);
  useEffect(() => {
    if (rellenar == null || parche == null) return;
    const firma = JSON.stringify(parche);
    if (llenado.current === firma) return;
    llenado.current = firma;
    rellenar(area.id, parche);
  }, [rellenar, parche, area.id]);

  const queryClient = useQueryClient();
  const recargar = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["datos-entidad"] });
    void queryClient.invalidateQueries({ queryKey: ["datos-entidad-relacionada-privado"] });
  }, [queryClient]);
  const [dialogo, setDialogo] = useState<DialogoFacturacion | null>(null);
  const cerrar = () => {
    setDialogo(null);
    recargar();
  };

  if (!privado || !hayEntidad) return children({ opciones });
  const id = Number(entidadId);
  return (
    <>
      {children({
        opciones,
        recargar,
        agregar: {
          numero: () => setDialogo("nit"),
          direccionFiscal: () => setDialogo("direccion"),
          clienteContacto: () => setDialogo("contacto"),
        },
      })}
      <DialogComponent open={dialogo === "nit"} titulo="NIT" onClose={cerrar}>
        <NuevaIdentificacionEntidad
          entidadId={id}
          codTipo={codTipo}
          codIdentificacion={NIT_COD_IDENTIFICACION.cliente}
          identificacion="NIT"
          readOnly={false}
        />
      </DialogComponent>
      <DialogComponent open={dialogo === "direccion"} titulo="Dirección fiscal" onClose={cerrar}>
        <NuevaDireccionEntidad entidadId={id} tipo={codTipo} />
      </DialogComponent>
      <DialogComponent open={dialogo === "contacto"} titulo="Contacto" onClose={cerrar}>
        <NuevoContactoEntidad entidadId={id} codTipo={codTipo} />
      </DialogComponent>
    </>
  );
}

/** Transporte para la calculadora: sin dato («—»), la calculadora calcula como AEREO y lo avisa. */
const transporteCalculadora = (transporte: string | undefined) =>
  transporte == null || transporte === "" || transporte === "—" ? null : transporte;

/** Producto en la vista del operador: unidades de la calculadora corporativa. */
function CatalogosProductoPrivado({ children }: PropsConCatalogos) {
  const { catalogos, transporte } = useContext(ContextoFuente);
  const { unidadesMedida, unidadesPeso } = useUnidadesEmbarque();
  const { data: paisesLista } = paises.useLista({});
  const { data: regimen } = tipos.useLista({ tipo_tabla: "REGIMEN_ADUANAL" });
  const opciones = useMemo(
    () => ({
      unidadMedida: opcionesPorId(unidadesMedida),
      paisOrigenId: opcionesDe(
        paisesLista,
        (p) => p.cod_pais,
        (p) => p.nombre_pais,
      ),
      tipoEmbalaje: opcionesTipo(catalogos.embalaje),
      regimenAduanal: opcionesTipo(regimen),
    }),
    [unidadesMedida, paisesLista, regimen, catalogos.embalaje],
  );
  const calculadora = useMemo(
    () => ({ unidadesMedida, unidadesPeso, transporte: transporteCalculadora(transporte) }),
    [unidadesMedida, unidadesPeso, transporte],
  );
  return children({ opciones, cw: (fila) => cwDeFila(fila, calculadora), calculadora });
}

/**
 * Producto en la vista del cliente: los mismos catálogos con los endpoints
 * públicos (`useCatalogosPdfCargas` y `paisesPublico`, como `cargas-publicas.tsx`).
 */
function CatalogosProductoPublico({ children }: PropsConCatalogos) {
  const { tokenReady, transporte } = useContext(ContextoFuente);
  const { regimenAduanalCatalog, tipoEmbalajeCatalog, unidadMedidaCatalog } = useCatalogosPdfCargas(
    { tokenReady },
  );
  // Todas las unidades de la carga (de ahí salen las de peso de la calculadora).
  const { data: unidadesCarga } = relacionTipoPublico.useLista(
    { tipo_tabla: "coordinacion_carga" },
    { enabled: tokenReady },
  );
  const { data: paisesLista } = paisesPublico.useLista({}, { enabled: tokenReady });
  const unidades = useMemo(
    () => unidadesPublicas(unidadMedidaCatalog, unidadesCarga),
    [unidadMedidaCatalog, unidadesCarga],
  );
  const opciones = useMemo(
    () => ({
      unidadMedida: opcionesPorId(unidades.unidadesMedida),
      paisOrigenId: opcionesDe(
        paisesLista,
        (p) => p.cod_pais,
        (p) => p.nombre_pais,
      ),
      tipoEmbalaje: opcionesTipo(tipoEmbalajeCatalog),
      regimenAduanal: opcionesTipo(regimenAduanalCatalog),
    }),
    [unidades, paisesLista, tipoEmbalajeCatalog, regimenAduanalCatalog],
  );
  const calculadora = useMemo(
    () => ({ ...unidades, transporte: transporteCalculadora(transporte) }),
    [unidades, transporte],
  );
  return children({ opciones, cw: (fila) => cwDeFila(fila, calculadora), calculadora });
}

function CatalogosProducto(props: PropsConCatalogos) {
  const { apiMode } = useContext(ContextoFuente);
  return apiMode === "public" ? (
    <CatalogosProductoPublico {...props} />
  ) : (
    <CatalogosProductoPrivado {...props} />
  );
}

/**
 * Catálogos de cada área (`ConCatalogos` de `VistaInstrucciones`), para el
 * operador (endpoints privados) y el cliente (públicos, con el token del link):
 * según `apiMode` de `ProveedorCatalogos`. Funciones puras y origen de cada
 * catálogo en `lib/instrucciones/catalogos.ts`. Las áreas sin selects reales no
 * reciben nada.
 */
export function CatalogosCarta(props: PropsConCatalogos) {
  switch (props.area.id) {
    case "shipper":
    case "consignatario":
      return <CatalogosEntidad {...props} rol={props.area.id} />;
    case "detalles":
      return <CatalogosDetalles {...props} />;
    case "facturacion":
      return <CatalogosFacturacion {...props} />;
    case "producto":
      return <CatalogosProducto {...props} />;
    default:
      return props.children(undefined);
  }
}
