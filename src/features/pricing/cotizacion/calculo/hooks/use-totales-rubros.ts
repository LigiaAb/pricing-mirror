"use client";

import React from "react";
import { TIPO_PAGO } from "../lib/constantes";
import {
  type AccionesSpotRubro,
  aplicarSpotsRubro,
  marcarSpotsGuardados,
  puedeTenerSpotRubro,
  type SpotsRubro,
  type SpotsRubroGuardados,
} from "../lib/spot-rubros";
import {
  calcularTotalesPorMoneda,
  construirElementosAgrupados,
  construirEstadoInicialTotales,
  construirListaElementos,
  construirPayloadRubrosAgrupados,
  construirSugerenciasNombreGrupo,
  type EntidadTotal,
  esMaritimoExpo,
  type GruposPorRubro,
  getFactorImpuestoRubros,
  getLetraTipoPago,
  getMetodo,
  type Id,
  IVA_DEFAULT,
  type NombresGrupo,
  quitarImpuestoGuardado,
  type RubroTotal,
  separarRubrosParaTotales,
  type TipoPagoPorRubro,
} from "../lib/totales-rubros";
import { useCatalogosCotizacion } from "./use-catalogos-cotizacion";

type Props = {
  rubros: RubroTotal[];

  cotizacion?: {
    cod_tipo_pago?: Id | null;
    cod_cc?: Id | null;
    cod_tipo_transporte?: Id | null;
  } | null;

  entidad?: EntidadTotal | null;

  lectura?: boolean;

  /** Versión guardada: en marítimo expo sus ventas ya traen el impuesto (#539). */
  versionGuardada?: boolean | undefined;

  /** Spot de rubros guardados en la versión abierta (#656). */
  spotsRubroGuardados?: SpotsRubroGuardados | undefined;

  /** Cambia con la versión abierta: limpia los Spot de rubros en edición. */
  claveVersion?: string | undefined;

  onRubrosAgrupados?: (rubros: ReturnType<typeof construirPayloadRubrosAgrupados>) => void;
};

const SIN_RUBROS: RubroTotal[] = [];

const SIN_SPOTS_GUARDADOS: SpotsRubroGuardados = {};

const NOOP_RUBROS_AGRUPADOS: NonNullable<Props["onRubrosAgrupados"]> = () => {};

function crearFirmaEstadoInicial({
  gruposIngresadosSegunRubro,
  nombresGrupo,
  tipoPagoSeleccionado,
}: {
  gruposIngresadosSegunRubro: GruposPorRubro;
  nombresGrupo: NombresGrupo;
  tipoPagoSeleccionado: TipoPagoPorRubro;
}) {
  const grupos = Object.entries(gruposIngresadosSegunRubro)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => [key, value?.idDeGrupo ?? null, value?.nombre ?? ""]);

  const nombres = Object.entries(nombresGrupo).sort(([a], [b]) => a.localeCompare(b));

  const tiposPago = Object.entries(tipoPagoSeleccionado).sort(([a], [b]) => a.localeCompare(b));

  return JSON.stringify({
    grupos,
    nombres,
    tiposPago,
  });
}

export function useTotalesRubros({
  rubros,
  cotizacion,
  entidad,
  lectura = false,
  versionGuardada = false,
  spotsRubroGuardados = SIN_SPOTS_GUARDADOS,
  claveVersion,
  onRubrosAgrupados = NOOP_RUBROS_AGRUPADOS,
}: Props) {
  const {
    codRubroIVA,
    codigosFletes,
    calculo: { monedas },
  } = useCatalogosCotizacion();

  const codTipoPago = cotizacion?.cod_tipo_pago;

  const letraTipoPagoDefault = React.useMemo(() => getLetraTipoPago(codTipoPago), [codTipoPago]);

  /* Marítimo expo (#539): sin IVA y cada venta × 1.0526 («Total con porcentaje»). */
  const maritimoExpo = esMaritimoExpo({
    codTipoTransporte: cotizacion?.cod_tipo_transporte,
    codCc: cotizacion?.cod_cc,
  });

  const factorImpuesto = getFactorImpuestoRubros(maritimoExpo);

  const porcentajeIVA = maritimoExpo ? 0 : IVA_DEFAULT;

  const { rubrosIvaEnCalculo: rubrosIvaSeparados, rubrosSinIva } = React.useMemo(
    () =>
      separarRubrosParaTotales({
        rubros,
        codRubroIVA: codRubroIVA ?? null,
      }),
    [rubros, codRubroIVA],
  );

  const rubrosIvaEnCalculo = maritimoExpo ? SIN_RUBROS : rubrosIvaSeparados;

  const listaBase = React.useMemo(
    () =>
      construirListaElementos({
        // Una versión guardada ya trae la venta con el impuesto.
        rubros: versionGuardada
          ? quitarImpuestoGuardado(rubrosSinIva, factorImpuesto)
          : rubrosSinIva,
        codTipoPago: codTipoPago ?? null,
      }),
    [rubrosSinIva, codTipoPago, versionGuardada, factorImpuesto],
  );

  /* Spot de rubros distintos al flete (#656): solo en edición. */
  const [spotsRubro, setSpotsRubro] = React.useState<SpotsRubro>({});
  // Spot guardados que se quitaron en esta edición (vuelve la venta original).
  const [spotsQuitados, setSpotsQuitados] = React.useState<string[]>([]);
  // Rubro con el diálogo de Spot abierto (desde Totales o desde su sección).
  const [rubroSpotId, setRubroSpotId] = React.useState<string | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: se limpia al cambiar de versión o modo.
  React.useEffect(() => {
    setSpotsRubro({});
    setSpotsQuitados([]);
    setRubroSpotId(null);
  }, [lectura, claveVersion]);

  const listaElementos = React.useMemo(() => {
    const marcada = marcarSpotsGuardados({
      lista: listaBase,
      guardados: spotsRubroGuardados,
      quitados: lectura ? [] : spotsQuitados,
      factorImpuesto,
    });
    return lectura ? marcada : aplicarSpotsRubro(marcada, spotsRubro);
  }, [lectura, listaBase, spotsRubroGuardados, spotsQuitados, factorImpuesto, spotsRubro]);

  const aplicarSpotRubro = React.useCallback((id: string, valor: number) => {
    if (!Number.isFinite(valor) || valor <= 0) return;
    setSpotsRubro((prev) => ({ ...prev, [id]: valor }));
    setSpotsQuitados((prev) => prev.filter((item) => item !== id));
  }, []);

  const quitarSpotRubro = React.useCallback((id: string) => {
    setSpotsRubro((prev) => {
      const { [id]: _quitado, ...resto } = prev;
      return resto;
    });
    setSpotsQuitados((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  /* Rubros que admiten Spot, por `value`: todos menos flete/IVA y con venta calculada. */
  const rubrosConSpotPosible = React.useMemo(() => {
    const mapa = new Map<string, RubroTotal>();

    for (const item of listaElementos) {
      if (puedeTenerSpotRubro(item)) mapa.set(String(item.value ?? ""), item);
    }

    return mapa;
  }, [listaElementos]);

  const rubroSpot = rubroSpotId == null ? null : (rubrosConSpotPosible.get(rubroSpotId) ?? null);

  const cerrarSpotRubro = React.useCallback(() => setRubroSpotId(null), []);

  const confirmarSpotRubro = React.useCallback(
    (valor: number) => {
      if (rubroSpotId != null) aplicarSpotRubro(rubroSpotId, valor);
    },
    [rubroSpotId, aplicarSpotRubro],
  );

  const accionesSpotRubro = React.useMemo<AccionesSpotRubro>(
    () => ({
      puede: (id) => rubrosConSpotPosible.has(id),
      tiene: (id) => rubrosConSpotPosible.get(id)?.es_spot_rubro === true,
      ventaSpot: (id) => {
        const item = rubrosConSpotPosible.get(id);
        const metodo = item?.es_spot_rubro ? getMetodo(item) : null;
        if (metodo?.venta == null) return null;
        const original = metodo.original_venta;
        return {
          venta: Number(metodo.venta),
          original: original == null ? null : Number(original),
        };
      },
      abrir: setRubroSpotId,
      quitar: quitarSpotRubro,
    }),
    [rubrosConSpotPosible, quitarSpotRubro],
  );

  const estadoInicial = React.useMemo(
    () =>
      construirEstadoInicialTotales({
        rubrosSinIva,
        codTipoPago: codTipoPago ?? null,

        codCc: cotizacion?.cod_cc ?? null,

        codTipoTransporte: cotizacion?.cod_tipo_transporte ?? null,
      }),
    [rubrosSinIva, codTipoPago, cotizacion?.cod_cc, cotizacion?.cod_tipo_transporte],
  );

  const [gruposIngresadosSegunRubro, setGruposIngresadosSegunRubro] =
    React.useState<GruposPorRubro>(estadoInicial.gruposIngresadosSegunRubro);

  const [nombresGrupo, setNombresGrupo] = React.useState<NombresGrupo>(estadoInicial.nombresGrupo);

  const [tipoPagoSeleccionado, setTipoPagoSeleccionado] = React.useState<TipoPagoPorRubro>(
    estadoInicial.tipoPagoSeleccionado,
  );

  /*
   * Equivale al useEffect de inicialización
   * del GenerarTotalRubros viejo.
   *
   * IMPORTANTE:
   * `estadoInicial` puede ser un objeto nuevo aunque los rubros tengan
   * exactamente el mismo contenido. Depender directamente de su referencia
   * provocaba:
   *
   * estadoInicial nuevo -> setState -> render -> estadoInicial nuevo -> ...
   *
   * La sincronización ahora depende del contenido lógico.
   */
  const firmaEstadoInicial = crearFirmaEstadoInicial(estadoInicial);

  const ultimaFirmaEstadoInicialRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (ultimaFirmaEstadoInicialRef.current === firmaEstadoInicial) {
      return;
    }

    /*
     * Guardamos la firma antes de escribir estado para que el render
     * provocado por los setters no pueda repetir la misma sincronización.
     */
    ultimaFirmaEstadoInicialRef.current = firmaEstadoInicial;

    setGruposIngresadosSegunRubro(estadoInicial.gruposIngresadosSegunRubro);

    /*
     * El legado conservaba nombres escritos previamente mediante:
     *
     * {
     *   ...auto,
     *   ...guardado,
     *   ...prev
     * }
     *
     * Mantenemos ese comportamiento.
     */
    setNombresGrupo((prev) => ({
      ...estadoInicial.nombresGrupo,
      ...prev,
    }));

    setTipoPagoSeleccionado(estadoInicial.tipoPagoSeleccionado);
  }, [firmaEstadoInicial, estadoInicial]);

  const sugerenciaNombreGrupo = React.useMemo(
    () =>
      construirSugerenciasNombreGrupo({
        listaElementos,
        gruposIngresadosSegunRubro,
      }),
    [listaElementos, gruposIngresadosSegunRubro],
  );

  const totalPorMoneda = React.useMemo(
    () =>
      calcularTotalesPorMoneda({
        monedas,
        listaElementos,
        rubrosIvaEnCalculo,
        codTipoPago: codTipoPago ?? null,
        tipoPagoSeleccionado,
        porcentajeIVA,
        factorImpuesto,
      }),
    [
      monedas,
      listaElementos,
      rubrosIvaEnCalculo,
      codTipoPago,
      tipoPagoSeleccionado,
      porcentajeIVA,
      factorImpuesto,
    ],
  );

  const elementosAgrupados = React.useMemo(
    () =>
      construirElementosAgrupados({
        listaElementos,
        gruposIngresadosSegunRubro,
        tipoPagoSeleccionado,
        letraTipoPagoDefault,
        codigosFletes,
      }),
    [
      listaElementos,
      gruposIngresadosSegunRubro,
      tipoPagoSeleccionado,
      letraTipoPagoDefault,
      codigosFletes,
    ],
  );

  /*
   * El componente viejo elimina nombres
   * de grupos que ya no existen.
   */
  React.useEffect(() => {
    if (lectura) {
      return;
    }

    setNombresGrupo((prev) => {
      const gruposActivos = new Set(
        Object.values(gruposIngresadosSegunRubro)
          .map((grupo) => grupo?.idDeGrupo)
          .filter(Boolean)
          .map(String),
      );

      let cambio = false;

      const next = {
        ...prev,
      };

      for (const key of Object.keys(next)) {
        if (!gruposActivos.has(key)) {
          delete next[key];
          cambio = true;
        }
      }

      return cambio ? next : prev;
    });
  }, [gruposIngresadosSegunRubro, lectura]);

  /*
   * =====================================================
   * CAMBIAR TIPO DE PAGO
   * =====================================================
   *
   * Si el rubro pertenece a un grupo,
   * cambia P/C para TODOS los rubros
   * del mismo grupo.
   */
  const cambiarTipoPago = React.useCallback(
    (rubroId: Id, value: "P" | "C") => {
      const key = String(rubroId);

      const idDeGrupo = gruposIngresadosSegunRubro[key]?.idDeGrupo;

      if (!idDeGrupo) {
        setTipoPagoSeleccionado((prev) => ({
          ...prev,
          [key]: value,
        }));

        return;
      }

      setTipoPagoSeleccionado((prev) => {
        const next = {
          ...prev,
        };

        for (const [otroRubroId, info] of Object.entries(gruposIngresadosSegunRubro)) {
          if (Number(info?.idDeGrupo) === Number(idDeGrupo)) {
            next[otroRubroId] = value;
          }
        }

        return next;
      });
    },
    [gruposIngresadosSegunRubro],
  );

  /*
   * =====================================================
   * CAMBIAR NOMBRE DEL GRUPO
   * =====================================================
   */

  const cambiarNombreGrupo = React.useCallback((idDeGrupo: Id, nombre: string) => {
    setNombresGrupo((prev) => ({
      ...prev,
      [String(idDeGrupo)]: nombre,
    }));
  }, []);

  /*
   * =====================================================
   * CAMBIAR GRUPO
   * =====================================================
   */

  const cambiarGrupo = React.useCallback(
    (rubroId: Id, raw: string) => {
      const key = String(rubroId);

      const cleaned = String(raw ?? "").replace(/[^\d]/g, "");

      const idDeGrupo = cleaned === "" ? null : Number.parseInt(cleaned, 10);

      /*
       * Permitir quitar el grupo.
       */
      if (idDeGrupo == null) {
        setGruposIngresadosSegunRubro((prev) => {
          const next = {
            ...prev,
          };

          delete next[key];

          return next;
        });

        return;
      }

      const tipoPagoActual = tipoPagoSeleccionado[key] ?? letraTipoPagoDefault;

      /*
       * Igual al legado:
       * no permitir meter en el mismo
       * grupo rubros P y C.
       */
      const tieneConflicto = Object.entries(gruposIngresadosSegunRubro).some(
        ([otroRubroId, info]) => {
          if (!info?.idDeGrupo) {
            return false;
          }

          if (Number(info.idDeGrupo) !== idDeGrupo) {
            return false;
          }

          if (String(otroRubroId) === key) {
            return false;
          }

          const tipoPagoOtro = tipoPagoSeleccionado[otroRubroId] ?? letraTipoPagoDefault;

          return tipoPagoOtro !== tipoPagoActual;
        },
      );

      if (tieneConflicto) {
        return;
      }

      setGruposIngresadosSegunRubro((prev) => ({
        ...prev,

        [key]: {
          idDeGrupo,

          nombre: prev[key]?.nombre ?? "",
        },
      }));
    },
    [gruposIngresadosSegunRubro, tipoPagoSeleccionado, letraTipoPagoDefault],
  );

  /*
   * =====================================================
   * PAYLOAD FINAL
   * =====================================================
   */

  const rubrosAgrupados = React.useMemo(
    () =>
      construirPayloadRubrosAgrupados({
        listaElementos,
        gruposIngresadosSegunRubro,
        tipoPagoSeleccionado,
        nombresGrupo,
        sugerenciaNombreGrupo,
        codTipoPago: codTipoPago ?? null,
        rubrosIvaEnCalculo,
        codRubroIVA: codRubroIVA ?? null,
        totalPorMoneda,
        entidad: entidad ?? null,
        porcentajeIVA,
        factorImpuesto,
      }),
    [
      listaElementos,
      gruposIngresadosSegunRubro,
      tipoPagoSeleccionado,
      nombresGrupo,
      sugerenciaNombreGrupo,
      codTipoPago,
      rubrosIvaEnCalculo,
      codRubroIVA,
      totalPorMoneda,
      entidad,
      porcentajeIVA,
      factorImpuesto,
    ],
  );

  /*
   * Mantiene el contrato viejo:
   *
   * <GenerarTotalRubros
   *   onRubrosAgrupados={setRubrosConGrupos}
   * />
   */
  React.useEffect(() => {
    onRubrosAgrupados(rubrosAgrupados);
  }, [rubrosAgrupados, onRubrosAgrupados]);

  return {
    listaElementos,

    aplicarSpotRubro,

    quitarSpotRubro,

    rubroSpot,

    cerrarSpotRubro,

    confirmarSpotRubro,

    accionesSpotRubro,

    elementosAgrupados,

    totalPorMoneda,

    letraTipoPagoDefault,

    mostrarTipoPago: Number(codTipoPago) === TIPO_PAGO.TODOS,

    maritimoExpo,

    factorImpuesto,

    gruposIngresadosSegunRubro,

    nombresGrupo,

    tipoPagoSeleccionado,

    sugerenciaNombreGrupo,

    cambiarGrupo,

    cambiarNombreGrupo,

    cambiarTipoPago,

    rubrosAgrupados,
  };
}
