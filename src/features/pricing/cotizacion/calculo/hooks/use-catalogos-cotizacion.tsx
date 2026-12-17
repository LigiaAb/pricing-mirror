"use client";

/* ==========================================================================
 * CATÁLOGOS DE COTIZACIONES (fuente única)
 *
 * Todos los catálogos del módulo se cargan y normalizan AQUÍ, una sola vez,
 * y cualquier componente los lee con:
 *
 *   const { calculo, formulario } = useCatalogosCotizacion();
 *
 * Ya no hace falta pasarlos por props de componente en componente.
 *
 * ¿Cómo agrego un catálogo nuevo?
 *   1. Si el tipo es nuevo, decláralo en `lib/tipos.ts`.
 *   2. Agrégalo en `construirCatalogosCalculo` o `construirCatalogosFormulario`
 *      (abajo). El tipo `CatalogosCotizacion` se actualiza solo.
 *   3. Úsalo donde lo necesites con `useCatalogosCotizacion()`.
 *
 * El provider se monta en `GestionCotizacion`; cualquier componente dentro
 * de esa pantalla puede usar el hook.
 * ========================================================================== */

import React from "react";

import { commodities as catalogoCommodities } from "@/features/catalogos";
import {
  type CatalogosPricing,
  esNombre,
  normalizarNombre,
  normalizarUnidades,
  useCatalogosPricing,
  // EQUIPOS EN PAUSA (solo activo en Tarifas; se pidió en Embarques): useEquiposOperativos,
} from "@/features/pricing/shared";

import { filtrarPorTipoTabla, normalizarOpciones } from "../lib/catalogos";
import { NOMBRE_RUBRO } from "../lib/constantes";
import type {
  CatalogoTipo,
  CriterioCatalogo,
  EntidadCatalogo,
  MetodoCatalogo,
  MonedaCatalogo,
  OpcionCriterio,
  PuntoEnlaceCatalogo,
  ReasonCodeSpot,
  RubroCatalogo,
  ServicioCatalogo,
  Unidad,
} from "../lib/tipos";
import type { CatalogosFormularioCotizacion } from "./use-formulario-cotizacion";

/* ==========================================================================
 * CATÁLOGOS DEL CÁLCULO (versiones, carrier, due agent/carrier, scalling...)
 * ========================================================================== */

export type CatalogosCalculo = {
  rubros: RubroCatalogo[];
  servicios: ServicioCatalogo[];
  monedas: MonedaCatalogo[];
  metodos: MetodoCatalogo[];
  proveedores: EntidadCatalogo[];

  /** Tipos de carga + clasificaciones de carga (los usa Carrier/Flete). */
  tipos: CatalogoTipo[];
  categoriasTransporte: CatalogoTipo[];

  puntosEnlace: PuntoEnlaceCatalogo[];

  unidadesMedida: Unidad[];
  unidadesPeso: Unidad[];

  /** Catálogo general de criterios (cod_criterio + campo) usado al guardar. */
  criterios: CriterioCatalogo[];
  reasonCodesSpot: ReasonCodeSpot[];
};

function construirCatalogosCalculo(base: CatalogosPricing): CatalogosCalculo {
  return {
    rubros: base.rubros,
    servicios: base.servicios,
    metodos: base.metodos.map((metodo) => ({
      ...metodo,
      cod_servicio: metodo.cod_servicio ?? null,
      fecha_final: metodo.fecha_final ?? null,
    })),

    /*
     * Carrier/Flete solo usa estos registros para resolver
     * servicio.cod_tipo_carga y servicio.cod_clasificacion_carga.
     */
    tipos: [...(base.tiposCarga ?? []), ...(base.clasificacionesCarga ?? [])],
    categoriasTransporte: base.categoriasTransporte,
    proveedores: base.proveedores,

    monedas: (base.monedas ?? []).flatMap((moneda) =>
      moneda.cod_moneda == null ? [] : [{ ...moneda, cod_moneda: moneda.cod_moneda }],
    ),

    puntosEnlace: (base.puntosEnlace ?? []).flatMap((punto) => {
      const value = punto.value ?? punto.cod_puntoenlace;

      if (value == null) return [];

      return [{ ...punto, value, label: String(punto.label ?? punto.nombre ?? "") }];
    }),

    unidadesMedida: normalizarUnidades(base.unidadesMedida),
    unidadesPeso: normalizarUnidades(base.unidadesPeso),

    // TODO: conectar el catálogo real de criterios (hoy llega vacío, igual que antes).
    criterios: [],

    reasonCodesSpot: normalizarOpciones(filtrarPorTipoTabla(base.tipos, ["REASON_CODE_SPOT"])),
  };
}

/* ==========================================================================
 * CATÁLOGOS DEL FORMULARIO / TABLA DE CABECERAS ({ value, label })
 * ========================================================================== */

function construirCatalogosFormulario(base: CatalogosPricing): CatalogosFormularioCotizacion {
  return {
    empresas: normalizarOpciones(base.empresas),
    centrosCosto: normalizarOpciones(base.centrosCosto),

    tiposTransporte: normalizarOpciones(base.tiposTransporte),
    tiposServicio: normalizarOpciones(base.tiposServicio),

    tiposCarga: normalizarOpciones(base.tiposCarga),
    clasificacionesCarga: normalizarOpciones(base.clasificacionesCarga),

    incoterms: normalizarOpciones(base.incoterms),
    tiposPago: normalizarOpciones(base.tiposPago),

    ciudades: normalizarOpciones(base.ciudades),

    paises: normalizarOpciones(base.paises),
    tiposPuntoEnlace: normalizarOpciones(
      filtrarPorTipoTabla(base.tipos, ["PUNTO_ENLACE", "TIPO_PUNTOENLACE"]),
    ),
    puntosEnlace: normalizarOpciones(base.puntosEnlace),

    proveedores: normalizarOpciones(base.proveedores),
    clientes: normalizarOpciones(base.clientes),
  };
}

/* ==========================================================================
 * DERIVADOS (valores calculados a partir de los catálogos)
 * ========================================================================== */

function obtenerCodigosFletes(rubros: RubroCatalogo[]) {
  return rubros.filter(
    (rubro) =>
      rubro.es_flete === true || normalizarNombre(rubro.nombre_rubro).includes(NOMBRE_RUBRO.FLETE),
  );
}

function obtenerCodRubroIVA(rubros: RubroCatalogo[]) {
  const rubroIVA = rubros.find((rubro) =>
    esNombre(rubro.nombre ?? rubro.nombre_rubro ?? rubro.label, NOMBRE_RUBRO.IVA),
  );

  return rubroIVA?.cod_rubro ?? null;
}

/* ==========================================================================
 * HOOK + PROVIDER
 * ========================================================================== */

function useConstruirCatalogosCotizacion() {
  const { catalogos: base, isLoading } = useCatalogosPricing();

  // Cada parte se memoiza por separado para que solo cambie cuando cambia su fuente.
  const calculo = React.useMemo(() => construirCatalogosCalculo(base), [base]);
  const formulario = React.useMemo(() => construirCatalogosFormulario(base), [base]);
  const codigosFletes = React.useMemo(() => obtenerCodigosFletes(base.rubros), [base.rubros]);
  const codRubroIVA = React.useMemo(() => obtenerCodRubroIVA(base.rubros), [base.rubros]);

  // Nombre visible de cada usuario por código (filtro por usuario del listado).
  const nombresUsuarios = React.useMemo(() => {
    const mapa = new Map<string, string>();

    for (const usuario of base.usuarios) {
      const codigo = usuario.codUsuario ?? usuario.value;
      const nombre = usuario.usuario ?? usuario.label;

      if (codigo != null && nombre != null) mapa.set(String(codigo), String(nombre));
    }

    return mapa;
  }, [base.usuarios]);

  // Commodities activos (mismo catálogo que la pestaña Commodities de Tarifas).
  const commoditiesFetch = catalogoCommodities.useLista({ cod_estado: COD_ESTADO_ACTIVO });
  // EQUIPOS EN PAUSA (solo activo en Tarifas; se pidió en Embarques).
  // Equipos operativos y activos (misma consulta que el método Equipo de Tarifas).
  // const { opciones: equipos } = useEquiposOperativos();
  const criterios = React.useMemo<Record<string, OpcionCriterio[]>>(
    () => ({
      cod_commodity: (commoditiesFetch.data ?? [])
        .filter((item) => Number(item.cod_estado) === COD_ESTADO_ACTIVO)
        .map((item) => ({ value: item.cod_commodity, label: item.nombre })),
      // EQUIPOS EN PAUSA: cod_equipo: equipos.map((item) => ({ value: item.value, label: item.label })),
    }),
    // EQUIPOS EN PAUSA: [commoditiesFetch.data, equipos],
    [commoditiesFetch.data],
  );

  return React.useMemo(
    () => ({
      isLoading,

      /** Catálogos para el cálculo de la versión. */
      calculo,

      /** Opciones { value, label } para el formulario y la tabla de cabeceras. */
      formulario,

      /**
       * Opciones de los criterios dinámicos, por campo.
       * Hoy: cod_commodity (cod_equipo en pausa, comentado).
       */
      criterios,

      /** Rubros que se consideran flete. */
      codigosFletes,

      /** cod_rubro del IVA (buscado por nombre). */
      codRubroIVA,

      /** Nombre de cada usuario por código (como texto). */
      nombresUsuarios,
    }),
    [isLoading, calculo, formulario, criterios, codigosFletes, codRubroIVA, nombresUsuarios],
  );
}

const COD_ESTADO_ACTIVO = 1;

export type CatalogosCotizacion = ReturnType<typeof useConstruirCatalogosCotizacion>;

const CatalogosCotizacionContext = React.createContext<CatalogosCotizacion | null>(null);

export function CatalogosCotizacionProvider({ children }: { children: React.ReactNode }) {
  const catalogos = useConstruirCatalogosCotizacion();

  return (
    <CatalogosCotizacionContext.Provider value={catalogos}>
      {children}
    </CatalogosCotizacionContext.Provider>
  );
}

/** Catálogos de cotizaciones. Debe usarse dentro de `CatalogosCotizacionProvider`. */
export function useCatalogosCotizacion(): CatalogosCotizacion {
  const catalogos = React.useContext(CatalogosCotizacionContext);

  if (!catalogos) {
    throw new Error("useCatalogosCotizacion debe usarse dentro de <CatalogosCotizacionProvider>.");
  }

  return catalogos;
}

/**
 * Igual que `useCatalogosCotizacion`, pero devuelve `null` fuera del provider.
 * Lo usan componentes compartidos con otras pantallas (por ejemplo CotizacionForm).
 */
export function useCatalogosCotizacionOpcional(): CatalogosCotizacion | null {
  return React.useContext(CatalogosCotizacionContext);
}
