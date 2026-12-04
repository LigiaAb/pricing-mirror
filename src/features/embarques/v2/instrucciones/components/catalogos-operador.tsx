"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { normalizeKeys } from "@/features/carta-instrucciones";
import { paises, tipos } from "@/features/catalogos";
import { useEntidadFallback } from "@/features/embarques/components/public/secciones/entidad-public-form/use-entidad-fallback";
import { useEntidadPublicCatalogos } from "@/features/embarques/components/public/secciones/entidad-public-form/use-entidad-public-catalogos";
import { TIPO_ENTIDAD } from "@/features/embarques/lib/constantes";
import { useFetchDatosEntidadRelacionadaPrivado } from "@/features/entidades";
import { useUnidadesEmbarque } from "@/features/pricing/shared";
import type { PropsConCatalogos } from "../../shared/components/instrucciones/vista-instrucciones";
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
} from "../lib/catalogos";

type JsonRecord = Record<string, unknown>;

/** Lo que los catálogos toman de la carta ya cargada (`useDatosCartaPrivada`). */
export type FuenteCatalogos = {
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
};

const ContextoFuente = createContext<FuenteCatalogos>({ entidadIdCliente: null, catalogos: {} });

/** Da a `CatalogosOperador` los datos de la carta del embarque abierto. */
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

function CatalogosEntidad({ valores, children, rol }: PropsConCatalogos & { rol: RolEntidad }) {
  const { entidadIdCliente } = useContext(ContextoFuente);
  const { data: relacion } = useFetchDatosEntidadRelacionadaPrivado(
    { entidad_id: entidadIdCliente, cod_tipo: COD_TIPO_RELACION[rol], cod_estado: 1 },
    { enabled: Boolean(entidadIdCliente) },
  );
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
    apiMode: "private",
    entidadSeleccionadaId: valores.entidad_id,
    codTipo: rol === "shipper" ? TIPO_ENTIDAD.shipper : TIPO_ENTIDAD.consignatario,
    tokenReady: true,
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
  const actual = buscar(valores.entidad_id ?? "");

  const geo = useEntidadPublicCatalogos({
    apiMode: "private",
    tokenReady: true,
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

function CatalogosProducto({ children }: PropsConCatalogos) {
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
 * Catálogos de cada área para la vista del operador (`ConCatalogos` de
 * `VistaInstrucciones`). Funciones puras y origen de cada catálogo en
 * `lib/catalogos.ts`. Las áreas sin selects reales no reciben nada.
 */
export function CatalogosOperador(props: PropsConCatalogos) {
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
