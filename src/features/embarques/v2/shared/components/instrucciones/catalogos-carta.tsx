"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { normalizeKeys } from "@/features/carta-instrucciones";
import { paises, paisesPublico, tipos } from "@/features/catalogos";
import { useEntidadFallback } from "@/features/embarques/components/public/secciones/entidad-public-form/use-entidad-fallback";
import { useEntidadPublicCatalogos } from "@/features/embarques/components/public/secciones/entidad-public-form/use-entidad-public-catalogos";
import { useCatalogosPdfCargas } from "@/features/embarques/components/public/use-catalogos-pdf-cargas";
import { TIPO_ENTIDAD } from "@/features/embarques/lib/constantes";
import {
  useFetchDatosEntidadRelacionadaPrivado,
  useFetchDatosEntidadRelacionadaPublico,
} from "@/features/entidades";
import { useUnidadesEmbarque } from "@/features/pricing/shared";
import {
  alCambiarEntidad,
  cwConUnidad,
  entidadesDeRol,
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
  const buscar = useCallback(
    (id: string): JsonRecord | null => {
      if (id === "") return null;
      const relacionada = entidades.find((e) => String(e.entidad_id) === id) ?? null;
      return detalle && String(detalle.entidad_id) === id
        ? { ...(relacionada ?? {}), ...detalle }
        : relacionada;
    },
    [entidades, detalle],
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
      entidadcontacto_id: opcionesContactos(actual),
      _contacto_tipo_list: opcionesPorId(geo.tiposContactoOptions),
    };
  }, [geo, entidades, actual]);

  return children({ opciones, alCambiar: alCambiarEntidad(buscar, actual) });
}

function CatalogosDetalles({ children }: PropsConCatalogos) {
  const { catalogos } = useContext(ContextoFuente);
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
    case "producto":
      return <CatalogosProducto {...props} />;
    default:
      return props.children(undefined);
  }
}
