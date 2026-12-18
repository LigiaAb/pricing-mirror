"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import * as React from "react";

import {
  type CondicionesListadoCotizaciones,
  type CotizacionCabecera,
  type CotizacionCabeceraPayload,
  cotizacionCabeceraSchema,
  cotizacionesCabeceraOptions,
  type FiltrosCotizacionesCabecera,
  useActualizarCotizacionCabecera,
  useConfirmarCotizacionCabecera,
  useCotizacionesCabecera,
  useInsertarCotizacionCabecera,
  useRechazarCotizacionCabecera,
  useValidarElegibilidadCotizacion,
} from "../api/cotizacion-cabecera";
import { VERSIONES_QUERY_KEY } from "../api/versiones";
import { CAMPOS_CABECERA, CAMPOS_FILTRO, CAMPOS_FILTRO_API } from "../lib/cabecera";
import { COD_ESTADO_OCULTO_LEGADO, TIPO_PAGO } from "../lib/constantes";
import type { Id } from "../lib/tipos";
import {
  actualizarUrlCotizaciones,
  escribirFiltrosUrl,
  escribirUsuarioUrl,
  escribirVistaUrl,
  leerUrlCotizaciones,
  type VistaCotizaciones,
} from "../lib/url-gestion-cotizaciones";
import { mismoId } from "../lib/utils";

/**
 * Estado excluido explícitamente por la tabla legado además de RECHAZADO
 * y FINALIZADO.
 *
 * El código antiguo no documenta qué representa 67. Se conserva tal cual
 * hasta confirmar su significado en el catálogo de estados.
 */
export { COD_ESTADO_OCULTO_LEGADO };

export type EstadosGestionCotizacion = {
  ACTIVO: Id;
  RECHAZADO: Id;
  FINALIZADO: Id;
  VENCIDO: Id;
  CONFIRMADO: Id;
  INGRESADO: Id;
  SOLICITADO: Id;
};

export type PlantillaGestionCotizacion = {
  value?: Id | null;
  cod_tarifaplantilla?: Id | null;
  carrier_id?: Id | null;
  [key: string]: unknown;
};

export type CotizacionNueva = CotizacionCabeceraPayload & {
  cod_cotizacion_cabecera?: null;
};

export type CotizacionSeleccionada = CotizacionCabecera | CotizacionNueva;

/** Referencia estable mientras no hay datos (evita recalcular memos en cada render). */
const SIN_COTIZACIONES: CotizacionCabecera[] = [];

type Props = {
  filtrosIniciales?: FiltrosCotizacionesCabecera;

  estados: EstadosGestionCotizacion;

  /**
   * En el legado, cambiar/limpiar/nueva cotización ejecuta
   * clearPlantillasRubrosCliente().
   *
   * El hook no conoce cómo se cargan esas plantillas en Next; solamente
   * conserva el punto de integración.
   */
  onLimpiarPlantillas?: () => void;

  /** Usuario en sesión: valor inicial del filtro por usuario. */
  codUsuarioActual?: Id | null | undefined;

  /** Sin permiso para filtrar empresa / centro de costo: se usan los del contexto aunque la URL traiga otros. */
  fijarEmpresaCentroCosto?: boolean | undefined;

  /** `false` mientras no se resuelven los estados (las condiciones de la consulta los usan). */
  consultaHabilitada?: boolean | undefined;
};

function tieneValorLegado(value: unknown) {
  /*
   * GestionCotizacion hacía:
   *
   * if (!value) return;
   *
   * Se conserva la misma semántica para los filtros de cabecera.
   */
  return Boolean(value);
}

/**
 * Toma de los valores del formulario (o de una cotización) solo los campos
 * marcados como `filtro` en lib/cabecera.ts que tengan valor.
 *
 * Tipo de pago 131 ("Todos") no filtra.
 */
function extraerFiltros(
  values: CotizacionCabeceraPayload | CotizacionCabecera,
): FiltrosCotizacionesCabecera {
  const filtros: FiltrosCotizacionesCabecera = {};

  for (const campo of CAMPOS_FILTRO) {
    const value = values[campo];

    if (!tieneValorLegado(value)) continue;

    if (campo === "cod_tipo_pago" && value === TIPO_PAGO.TODOS) continue;

    filtros[campo] = value as Id;
  }

  return filtros;
}

/** Valores iniciales del formulario de filtros a partir de los filtros activos. */
function filtrosABorrador(filtros: FiltrosCotizacionesCabecera): CotizacionNueva {
  const borrador: Record<string, unknown> = { cod_cotizacion_cabecera: null };

  /*
   * Para una nueva cotización conservamos 131 si estaba seleccionado.
   * Solo se elimina de la CONSULTA, igual que en el legado.
   */
  for (const campo of [...CAMPOS_FILTRO, ...CAMPOS_FILTRO_API]) {
    borrador[campo] = filtros[campo] ?? null;
  }

  return borrador as CotizacionNueva;
}

function obtenerEstadoVisual(payload: CotizacionCabeceraPayload): Id | null {
  const estado = payload.estado;

  if (typeof estado !== "object" || estado == null) {
    return null;
  }

  if (!("value" in estado)) {
    return null;
  }

  const value = (estado as { value?: unknown }).value;

  if (typeof value === "string" || typeof value === "number") {
    return value;
  }

  return null;
}

/**
 * Todos los campos de la cabecera en null. El payload los sobrescribe; así los que
 * el formulario no envía (estado_nombre, usuario, peso, volumen) cumplen el esquema.
 */
const CAMPOS_CABECERA_NULOS = Object.fromEntries(
  Object.values(CAMPOS_CABECERA).map((campo) => [campo.cod, null]),
);

/**
 * Cabecera local tras insertar, usada mientras llega (o si falla) la consulta
 * al backend. No usa `parse`: un campo que el formulario no envía no debe
 * impedir salir del modo "ingreso".
 */
function construirCotizacionLocal(
  payload: CotizacionCabeceraPayload,
  codCotizacionCabecera: Id,
): CotizacionCabecera {
  const candidato = {
    ...CAMPOS_CABECERA_NULOS,
    ...payload,
    cod_cotizacion_cabecera: codCotizacionCabecera,
  };

  const parsed = cotizacionCabeceraSchema.safeParse(candidato);

  return parsed.success ? parsed.data : (candidato as CotizacionCabecera);
}

export function useGestionCotizaciones({
  filtrosIniciales = {},
  estados,
  onLimpiarPlantillas,
  codUsuarioActual = null,
  fijarEmpresaCentroCosto = false,
  consultaHabilitada = true,
}: Props) {
  /* ==========================================================================
   * FILTROS / LISTADO
   * ========================================================================== */

  /*
   * Los filtros viven en la URL (query): los del sheet, `usuario` y `vista`
   * (lib/url-gestion-cotizaciones.ts). Lo que no está en la URL toma el valor inicial.
   */
  const searchParams = useSearchParams();
  const url = React.useMemo(() => leerUrlCotizaciones(searchParams), [searchParams]);

  const filtros = React.useMemo<FiltrosCotizacionesCabecera>(
    () => ({
      ...filtrosIniciales,
      ...url.filtros,
      ...(fijarEmpresaCentroCosto
        ? { cod_empresa: filtrosIniciales.cod_empresa, cod_cc: filtrosIniciales.cod_cc }
        : {}),
    }),
    [filtrosIniciales, url.filtros, fijarEmpresaCentroCosto],
  );
  const filtrosBorrador = React.useMemo(() => filtrosABorrador(filtros), [filtros]);

  /*
   * Empresa y centro de costo siguen al contexto: si el usuario cambia de empresa o
   * de centro de costo en el shell, los filtros vuelven a los iniciales del nuevo contexto.
   * No aplica al hidratar el contexto (clave anterior incompleta): se respeta la URL.
   */
  const claveContexto = `${filtrosIniciales.cod_empresa ?? ""}|${filtrosIniciales.cod_cc ?? ""}`;
  const claveContextoRef = React.useRef(claveContexto);
  const filtrosInicialesRef = React.useRef(filtrosIniciales);
  filtrosInicialesRef.current = filtrosIniciales;

  React.useEffect(() => {
    const anterior = claveContextoRef.current;
    claveContextoRef.current = claveContexto;
    if (anterior === claveContexto || anterior.split("|").includes("")) return;
    actualizarUrlCotizaciones((params) =>
      escribirFiltrosUrl(params, filtrosInicialesRef.current, filtrosInicialesRef.current),
    );
  }, [claveContexto]);

  /*
   * Filtro por usuario. Sin `usuario` en la URL sigue al usuario en sesión (que puede
   * llegar después del primer render, al hidratar el store). `null` = todos.
   */
  const usuarioFiltro = url.usuario === undefined ? codUsuarioActual : url.usuario;

  const setUsuarioFiltro = React.useCallback(
    (usuario: Id | null) =>
      actualizarUrlCotizaciones((params) => escribirUsuarioUrl(params, usuario, codUsuarioActual)),
    [codUsuarioActual],
  );

  const mostrarConfirmados = url.vista === "confirmadas";
  const mostrarVencidas = url.vista === "vencidas";

  /**
   * Regla exacta de TablaGestionCabeceraCotizacion:
   * tipo de pago 131 = "Todos" y no debe enviarse como filtro al endpoint.
   */
  const filtrosConsulta = React.useMemo<FiltrosCotizacionesCabecera>(
    () => ({
      ...filtros,
      cod_tipo_pago: mismoId(filtros.cod_tipo_pago, TIPO_PAGO.TODOS)
        ? null
        : (filtros.cod_tipo_pago ?? null),
    }),
    [filtros],
  );

  /*
   * Todas las condiciones las aplica la API (lista-cotizacion-cabecera): filtros del sheet,
   * usuario de la versión activa (sin usuario asignado se listan siempre) y estados.
   */
  const usuarioConsulta = usuarioFiltro ?? null;

  /*
   * Cards de resumen: filtros del sheet y usuario, con todos los estados (en seguimiento,
   * sin seguimiento, cerradas y total). Sin periodo: se definirá después.
   */
  const condicionesResumen = React.useMemo<CondicionesListadoCotizaciones>(
    () => ({ cod_usuario: usuarioConsulta, cod_estados_excluir: [COD_ESTADO_OCULTO_LEGADO] }),
    [usuarioConsulta],
  );

  // Tabla: además la vista (activas, vencidas o confirmadas).
  const condicionesTabla = React.useMemo<CondicionesListadoCotizaciones>(
    () =>
      url.vista === "activas"
        ? {
            cod_usuario: usuarioConsulta,
            cod_estados_excluir: [
              COD_ESTADO_OCULTO_LEGADO,
              estados.RECHAZADO,
              estados.FINALIZADO,
              estados.CONFIRMADO,
              estados.VENCIDO,
            ],
          }
        : condicionesResumen,
    [
      url.vista,
      usuarioConsulta,
      condicionesResumen,
      estados.RECHAZADO,
      estados.FINALIZADO,
      estados.CONFIRMADO,
      estados.VENCIDO,
    ],
  );

  const filtrosTabla = React.useMemo<FiltrosCotizacionesCabecera>(() => {
    if (url.vista === "activas") return filtrosConsulta;
    return {
      ...filtrosConsulta,
      cod_estado: url.vista === "vencidas" ? estados.VENCIDO : estados.CONFIRMADO,
    };
  }, [url.vista, filtrosConsulta, estados.VENCIDO, estados.CONFIRMADO]);

  const cotizacionesQuery = useCotizacionesCabecera(
    filtrosTabla,
    condicionesTabla,
    consultaHabilitada,
  );
  const resumenQuery = useCotizacionesCabecera(
    filtrosConsulta,
    condicionesResumen,
    consultaHabilitada,
  );

  const cotizacionesVisibles = cotizacionesQuery.data ?? SIN_COTIZACIONES;
  /** Base de las cards de resumen (todos los estados, con filtros y usuario). */
  const cotizacionesFiltradas = resumenQuery.data ?? SIN_COTIZACIONES;

  const aplicarFiltrosFormulario = React.useCallback(
    (values: CotizacionCabeceraPayload) => {
      const next = extraerFiltros(values);

      actualizarUrlCotizaciones((params) => escribirFiltrosUrl(params, next, filtrosIniciales));
    },
    [filtrosIniciales],
  );

  // Leen la vista de la URL al momento: dos llamadas seguidas se encadenan bien.
  const cambiarVista = React.useCallback((alternar: VistaCotizaciones) => {
    actualizarUrlCotizaciones((params) => {
      const actual = leerUrlCotizaciones(params).vista;
      escribirVistaUrl(params, actual === alternar ? "activas" : alternar);
    });
  }, []);
  const alternarConfirmados = React.useCallback(() => cambiarVista("confirmadas"), [cambiarVista]);
  const alternarVencidas = React.useCallback(() => cambiarVista("vencidas"), [cambiarVista]);

  const refetchListado = cotizacionesQuery.refetch;
  const refetchResumen = resumenQuery.refetch;
  const refetchCotizaciones = React.useCallback(
    () => Promise.all([refetchListado(), refetchResumen()]),
    [refetchListado, refetchResumen],
  );

  /* ==========================================================================
   * SELECCIÓN / NUEVA COTIZACIÓN
   * ========================================================================== */

  const [cotizacionSeleccionada, setCotizacionSeleccionada] =
    React.useState<CotizacionSeleccionada | null>(null);

  const [isNewCotizacion, setIsNewCotizacion] = React.useState(false);

  const [plantillaSeleccionada, setPlantillaSeleccionada] =
    React.useState<PlantillaGestionCotizacion | null>(null);

  /**
   * Sustituye el booleano clearForm del legado.
   *
   * Cada incremento representa una solicitud nueva de reset. El formulario
   * que migremos después podrá reaccionar a este valor sin necesidad de
   * mantener dos estados sincronizados.
   */
  const [formResetKey, setFormResetKey] = React.useState(0);

  const limpiarPlantilla = React.useCallback(() => {
    setPlantillaSeleccionada(null);
    onLimpiarPlantillas?.();
  }, [onLimpiarPlantillas]);

  const queryClient = useQueryClient();

  const seleccionarCotizacion = React.useCallback(
    (cotizacion: CotizacionCabecera) => {
      setIsNewCotizacion(false);
      setFormResetKey((prev) => prev + 1);
      limpiarPlantilla();
      setCotizacionSeleccionada(cotizacion);

      /*
       * Al seleccionar una cabecera siempre se reconsultan sus versiones:
       * otro usuario (o Autorización Spot) pudo crear/activar versiones
       * y la caché no debe mostrar una lista vieja. También aplica al
       * volver a seleccionar la misma cabecera.
       */
      void queryClient.invalidateQueries({
        queryKey: [...VERSIONES_QUERY_KEY, cotizacion.cod_cotizacion_cabecera],
      });
    },
    [limpiarPlantilla, queryClient],
  );

  /**
   * Busca en las listas cargadas; si no está (otra vista, otro usuario u otros filtros),
   * la consulta por su código dentro de la empresa y centro de costo del contexto.
   */
  const seleccionarCotizacionPorId = React.useCallback(
    async (codCotizacionCabecera: Id) => {
      const buscar = (lista: readonly CotizacionCabecera[] | undefined) =>
        (lista ?? []).find((item) =>
          mismoId(item.cod_cotizacion_cabecera, codCotizacionCabecera),
        ) ?? null;

      let cotizacion = buscar(cotizacionesQuery.data) ?? buscar(resumenQuery.data);

      if (!cotizacion) {
        try {
          cotizacion = buscar(
            await queryClient.fetchQuery(
              cotizacionesCabeceraOptions(filtrosIniciales, {
                cod_cotizacion_cabecera: codCotizacionCabecera,
              }),
            ),
          );
        } catch {
          cotizacion = null;
        }
      }

      if (cotizacion) {
        seleccionarCotizacion(cotizacion);
      }

      return cotizacion;
    },
    [
      cotizacionesQuery.data,
      resumenQuery.data,
      queryClient,
      filtrosIniciales,
      seleccionarCotizacion,
    ],
  );

  const aplicarPlantilla = React.useCallback((plantilla: PlantillaGestionCotizacion) => {
    setPlantillaSeleccionada(plantilla);

    setCotizacionSeleccionada((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        ...plantilla,
        cod_cotizacion_cabecera: prev.cod_cotizacion_cabecera ?? null,
        cod_tarifaplantilla: plantilla.cod_tarifaplantilla ?? plantilla.value ?? null,
      } as CotizacionSeleccionada;
    });

    setFormResetKey((prev) => prev + 1);
  }, []);

  const limpiarCotizacion = React.useCallback(() => {
    setIsNewCotizacion(false);
    setFormResetKey((prev) => prev + 1);
    limpiarPlantilla();
    setCotizacionSeleccionada(null);
  }, [limpiarPlantilla]);

  const nuevaCotizacion = React.useCallback(() => {
    setIsNewCotizacion(true);
    setFormResetKey((prev) => prev + 1);
    limpiarPlantilla();
    setCotizacionSeleccionada(filtrosABorrador(filtros));
  }, [filtros, limpiarPlantilla]);

  /* ==========================================================================
   * MUTATIONS
   * ========================================================================== */

  const insertarMutation = useInsertarCotizacionCabecera();
  const actualizarMutation = useActualizarCotizacionCabecera();
  /*
   * Misma mutación, sin toasts: la usa la reactivación de la cabecera al guardar una
   * versión (el cálculo muestra su propio aviso si falla; el éxito es "Versión guardada").
   */
  const actualizarSilenciosoMutation = useActualizarCotizacionCabecera({ meta: { silent: true } });
  const rechazarMutation = useRechazarCotizacionCabecera();
  const validarElegibilidadMutation = useValidarElegibilidadCotizacion();
  const confirmarMutation = useConfirmarCotizacionCabecera();
  const rechazarMutateAsync = rechazarMutation.mutateAsync;
  const validarElegibilidadMutateAsync = validarElegibilidadMutation.mutateAsync;
  const confirmarMutateAsync = confirmarMutation.mutateAsync;

  /**
   * Consulta una cotización recién guardada por su código (la API filtra por
   * `cod_cotizacion_cabecera`), sin depender de los filtros del listado.
   *
   * Devuelve null si no se encuentra o si la consulta falla.
   */
  const consultarCotizacion = React.useCallback(
    async (codCotizacionCabecera: Id) => {
      try {
        const lista = await queryClient.fetchQuery(
          cotizacionesCabeceraOptions({}, { cod_cotizacion_cabecera: codCotizacionCabecera }),
        );

        return (
          lista.find((item) => mismoId(item.cod_cotizacion_cabecera, codCotizacionCabecera)) ?? null
        );
      } catch {
        return null;
      }
    },
    [queryClient],
  );

  const insertarCotizacion = React.useCallback(
    async (cotizacion: CotizacionCabeceraPayload) => {
      const payload: CotizacionCabeceraPayload = {
        ...cotizacion,
        cod_estado: cotizacion.cod_estado ?? estados.ACTIVO,
      };

      const result = await insertarMutation.mutateAsync(payload);
      const codInsertado = result.cod_cotizacion_cabecera;

      /*
       * La cabecera YA existe en el backend: se sale del modo "ingreso" antes
       * de cualquier otra cosa. Así, aunque la consulta posterior falle, el
       * siguiente guardado actualiza en vez de insertar otra cotización.
       */
      const cotizacionLocal = construirCotizacionLocal(payload, codInsertado);

      setIsNewCotizacion(false);
      setCotizacionSeleccionada(cotizacionLocal);

      const cotizacionConsultada = await consultarCotizacion(codInsertado);

      if (cotizacionConsultada) {
        setCotizacionSeleccionada(cotizacionConsultada);
        // Reconstruye el formulario con lo que devolvió el backend (modo edición).
        setFormResetKey((prev) => prev + 1);
      }

      return cotizacionConsultada ?? cotizacionLocal;
    },
    [estados.ACTIVO, insertarMutation, consultarCotizacion],
  );

  const actualizarCotizacion = React.useCallback(
    async (
      cotizacion: CotizacionCabeceraPayload,
      { silencioso = false }: { silencioso?: boolean } = {},
    ) => {
      const estadoVisual = obtenerEstadoVisual(cotizacion);

      const payload: CotizacionCabeceraPayload = {
        ...cotizacion,

        /*
         * Misma prioridad del legado:
         *
         * cotizacion.cod_estado
         *   || cotizacion.estado?.value
         *   || ACTIVO
         */
        cod_estado: cotizacion.cod_estado || estadoVisual || estados.ACTIVO,
      };

      await (silencioso ? actualizarSilenciosoMutation : actualizarMutation).mutateAsync(payload);

      setCotizacionSeleccionada((prev) => {
        if (!prev) {
          return prev;
        }

        const payloadDefinido = Object.fromEntries(
          Object.entries(payload).filter(([, value]) => value !== undefined),
        ) as CotizacionCabeceraPayload;

        return {
          ...prev,
          ...payloadDefinido,

          /*
           * El legado protege el contacto si el formulario lo envía vacío
           * por timing.
           */
          entidadcontacto_id: payload.entidadcontacto_id ?? prev.entidadcontacto_id ?? null,
        } as CotizacionSeleccionada;
      });

      return payload;
    },
    [actualizarMutation, actualizarSilenciosoMutation, estados.ACTIVO],
  );

  const rechazarCotizacion = React.useCallback(
    async (codCotizacionCabecera: Id, codActividadFinal?: Id | undefined) => {
      try {
        await rechazarMutateAsync({ codCotizacionCabecera, codActividadFinal });

        return true;
      } catch {
        // El error (incluido `success: false`) ya se notificó con el toast de la mutación.
        return false;
      }
    },
    [rechazarMutateAsync],
  );

  const confirmarCotizacion = React.useCallback(
    async (codCotizacionCabecera: Id, codActividadFinal?: Id | undefined) => {
      try {
        // Ambas lanzan error si el backend responde `success: false`.
        await validarElegibilidadMutateAsync(codCotizacionCabecera);
        await confirmarMutateAsync({ codCotizacionCabecera, codActividadFinal });
      } catch {
        // El error ya se notificó con el toast de la mutación.
        return false;
      }

      /*
       * La tabla legado ejecuta handleNew() después de confirmar.
       * Se conserva ese comportamiento.
       */
      nuevaCotizacion();

      return true;
    },
    [validarElegibilidadMutateAsync, confirmarMutateAsync, nuevaCotizacion],
  );

  /* ==========================================================================
   * CAPACIDADES / ESTADO DERIVADO
   * ========================================================================== */

  const puedeConfirmarCotizacion = React.useCallback(
    (cotizacion: CotizacionCabecera) => {
      if (cotizacion.cod_version_activa == null) {
        return false;
      }

      return [estados.ACTIVO, estados.INGRESADO, estados.SOLICITADO].some((estado) =>
        mismoId(cotizacion.cod_estado, estado),
      );
    },
    [estados.ACTIVO, estados.INGRESADO, estados.SOLICITADO],
  );

  const cotizacionPersistida = React.useMemo(() => {
    if (isNewCotizacion || !cotizacionSeleccionada) {
      return null;
    }

    if (cotizacionSeleccionada.cod_cotizacion_cabecera == null) {
      return null;
    }

    return cotizacionSeleccionada as CotizacionCabecera;
  }, [isNewCotizacion, cotizacionSeleccionada]);

  const isMutating =
    insertarMutation.isPending ||
    actualizarMutation.isPending ||
    actualizarSilenciosoMutation.isPending ||
    rechazarMutation.isPending ||
    validarElegibilidadMutation.isPending ||
    confirmarMutation.isPending;

  return {
    /* listado */
    filtros,
    filtrosBorrador,
    filtrosConsulta,
    aplicarFiltrosFormulario,
    usuarioFiltro,
    setUsuarioFiltro,

    cotizaciones: cotizacionesFiltradas,
    cotizacionesVisibles,
    cotizacionesFiltradas,

    mostrarConfirmados,
    mostrarVencidas,
    alternarVencidas,
    alternarConfirmados,

    refetchCotizaciones,

    /* selección */
    cotizacionSeleccionada,
    cotizacionPersistida,
    isNewCotizacion,

    seleccionarCotizacion,
    seleccionarCotizacionPorId,
    aplicarPlantilla,
    limpiarCotizacion,
    nuevaCotizacion,

    /* plantilla */
    plantillaSeleccionada,
    setPlantillaSeleccionada,

    /* formulario */
    formResetKey,

    /* acciones */
    insertarCotizacion,
    actualizarCotizacion,
    rechazarCotizacion,
    confirmarCotizacion,
    puedeConfirmarCotizacion,

    /* estados async */
    isLoading: cotizacionesQuery.isLoading,
    isFetching: cotizacionesQuery.isFetching,
    isMutating,

    isInserting: insertarMutation.isPending,
    isUpdating: actualizarMutation.isPending || actualizarSilenciosoMutation.isPending,
    isRejecting: rechazarMutation.isPending,
    isValidatingEligibility: validarElegibilidadMutation.isPending,
    isConfirming: confirmarMutation.isPending,

    // Solo la carga de la lista: los errores de las mutaciones ya salen en su toast y no deben
    // ocultar la tabla.
    error: cotizacionesQuery.error ?? null,
  };
}
