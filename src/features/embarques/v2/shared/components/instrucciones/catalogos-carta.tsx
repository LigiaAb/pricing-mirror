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
import { paises, paisesPublico, tipos } from "@/features/catalogos";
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
  cwConUnidad,
  detallesResueltos,
  entidadesDeRol,
  facturacionDelMaestro,
  facturacionDelShipper,
  opcionesContactos,
  opcionesDe,
  opcionesEntidades,
  opcionesPorEtiqueta,
  opcionesPorId,
  opcionesTipo,
  type RolEntidad,
  rellenoEntidad,
  shipperPorDefecto,
} from "../../lib/instrucciones/catalogos";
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
 * Facturación: con un shipper elegido en el área Shipper, sus datos (lo que
 * muestra el área y, en el operador, su maestro con la dirección fiscal); sin
 * shipper, el maestro de la entidad cliente (`recuperar-datos-entidad`), como
 * `facturacion-publica.tsx`; en el operador, consultado con su `cod_tipo` (5 si
 * es pre-cliente). El operador tiene «Recargar» y «Agregar» NIT, dirección
 * fiscal y contacto en el maestro de la entidad mostrada, como
 * `FacturacionSection` del módulo actual.
 */
function CatalogosFacturacion({ area, children, rellenar, valoresCarta }: PropsConCatalogos) {
  const { apiMode, tokenReady, entidadIdCliente, entidadIdFacturacion, contactoIdFacturacion } =
    useContext(ContextoFuente);
  const privado = apiMode === "private";
  const shipper = valoresCarta?.shipper;
  const shipperId = shipper?.entidad_id ?? "";
  const conShipper = shipperId !== "";
  const entidadId = conShipper ? shipperId : (entidadIdFacturacion ?? entidadIdCliente);
  const hayEntidad = entidadId != null && entidadId !== "";

  const { data: clienteEntidades = [], isSuccess: clienteConsultado } = useFetchEntidades(
    { tipo_entidad: "CLIENTE", entidad_id: entidadId },
    { enabled: privado && hayEntidad && !conShipper },
  );
  // `string | number`: lo piden los formularios de entidades (NIT, dirección, contacto).
  const codTipoEntidad: unknown = clienteEntidades[0]?.cod_tipo;
  const codTipo: string | number = conShipper
    ? TIPO_ENTIDAD.shipper
    : typeof codTipoEntidad === "number" || typeof codTipoEntidad === "string"
      ? codTipoEntidad
      : clienteConsultado && clienteEntidades.length === 0
        ? COD_TIPO_PRE_CLIENTE
        : COD_TIPO_CLIENTE;
  const maestroPrivado = useFetchDatosEntidadPrivado(
    { entidad_id: entidadId, cod_tipo: codTipo },
    { enabled: privado && hayEntidad && (conShipper || clienteConsultado) },
  );
  // El endpoint público da siempre la ficha del dueño del link (el cliente), sea
  // cual sea el id: con shipper, el cliente solo ve lo que muestra el área Shipper.
  const maestroPublico = useFetchDatosEntidadPublico(
    { entidad_id: entidadId },
    { enabled: !privado && tokenReady && hayEntidad && !conShipper },
  );
  const maestro: unknown = (privado ? maestroPrivado : maestroPublico).data;

  // Lo del maestro (o del shipper) reemplaza lo de la carta, cada vez que cambia.
  const parche = useMemo(
    () =>
      conShipper
        ? facturacionDelShipper(shipper, maestro)
        : facturacionDelMaestro(maestro, contactoIdFacturacion),
    [conShipper, shipper, maestro, contactoIdFacturacion],
  );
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
  }, [queryClient]);
  const [dialogo, setDialogo] = useState<DialogoFacturacion | null>(null);
  const cerrar = () => {
    setDialogo(null);
    recargar();
  };

  if (!privado || !hayEntidad) return children({ opciones: {} });
  const id = Number(entidadId);
  return (
    <>
      {children({
        opciones: {},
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
          codIdentificacion={conShipper ? NIT_COD_IDENTIFICACION.shipper : 3}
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

/** Producto en la vista del operador: unidades de la calculadora corporativa. */
function CatalogosProductoPrivado({ children }: PropsConCatalogos) {
  const { catalogos } = useContext(ContextoFuente);
  const { unidadesMedida } = useUnidadesEmbarque();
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
  const cw = useMemo(() => cwConUnidad(unidadesMedida), [unidadesMedida]);
  return children({ opciones, cw });
}

/**
 * Producto en la vista del cliente: los mismos catálogos con los endpoints
 * públicos (`useCatalogosPdfCargas` y `paisesPublico`, como `cargas-publicas.tsx`).
 */
function CatalogosProductoPublico({ children }: PropsConCatalogos) {
  const { tokenReady } = useContext(ContextoFuente);
  const { regimenAduanalCatalog, tipoEmbalajeCatalog, unidadMedidaCatalog } = useCatalogosPdfCargas(
    { tokenReady },
  );
  const { data: paisesLista } = paisesPublico.useLista({}, { enabled: tokenReady });
  const unidadesMedida = useMemo(() => opcionesTipo(unidadMedidaCatalog), [unidadMedidaCatalog]);
  const opciones = useMemo(
    () => ({
      unidadMedida: unidadesMedida,
      paisOrigenId: opcionesDe(
        paisesLista,
        (p) => p.cod_pais,
        (p) => p.nombre_pais,
      ),
      tipoEmbalaje: opcionesTipo(tipoEmbalajeCatalog),
      regimenAduanal: opcionesTipo(regimenAduanalCatalog),
    }),
    [unidadesMedida, paisesLista, tipoEmbalajeCatalog, regimenAduanalCatalog],
  );
  const cw = useMemo(() => cwConUnidad(unidadesMedida), [unidadesMedida]);
  return children({ opciones, cw });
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
