"use client";

import { useQueryClient } from "@tanstack/react-query";
import * as React from "react";

import {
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
}: Props) {
  /* ==========================================================================
   * FILTROS / LISTADO
   * ========================================================================== */

  const [filtros, setFiltros] = React.useState<FiltrosCotizacionesCabecera>(filtrosIniciales);
  const [filtrosBorrador, setFiltrosBorrador] = React.useState<CotizacionCabeceraPayload>(() =>
    filtrosABorrador(filtrosIniciales),
  );

  /*
   * Empresa y centro de costo siguen al contexto: si el usuario cambia de empresa o
   * de centro de costo en el shell, los filtros vuelven a los iniciales del nuevo contexto.
   */
  const claveContexto = `${filtrosIniciales.cod_empresa ?? ""}|${filtrosIniciales.cod_cc ?? ""}`;
  const [claveContextoAplicada, setClaveContextoAplicada] = React.useState(claveContexto);

  if (claveContextoAplicada !== claveContexto) {
    setClaveContextoAplicada(claveContexto);
    setFiltros(filtrosIniciales);
    setFiltrosBorrador(filtrosABorrador(filtrosIniciales));
  }

  /*
   * Filtro por usuario. `undefined` = aún no se tocó: sigue al usuario en sesión (que
   * puede llegar después del primer render, al hidratar el store). `null` = todos.
   */
  const [usuarioElegido, setUsuarioElegido] = React.useState<Id | null | undefined>(undefined);
  const usuarioFiltro = usuarioElegido === undefined ? codUsuarioActual : usuarioElegido;

  const [mostrarConfirmados, setMostrarConfirmados] = React.useState(false);
  const [mostrarVencidas, setMostrarVencidas] = React.useState(false);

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

  const cotizacionesQuery = useCotizacionesCabecera(filtrosConsulta);

  /*
   * Con los filtros del usuario, incluidas confirmadas, finalizadas y rechazadas y sin los
   * toggles de la tabla: base de las cards de resumen (en seguimiento, sin seguimiento,
   * cerradas y total).
   */
  const cotizacionesFiltradas = React.useMemo(() => {
    const filtrosActivos = Object.entries(filtrosConsulta).filter(
      ([, value]) => value != null && value !== "",
    );

    return (cotizacionesQuery.data ?? [])
      .filter((cotizacion) => !mismoId(cotizacion.cod_estado, COD_ESTADO_OCULTO_LEGADO))
      .filter((cotizacion) => {
        const valoresCotizacion = extraerFiltros(cotizacion);

        return filtrosActivos.every(([campo, valor]) =>
          mismoId(valoresCotizacion[campo as keyof FiltrosCotizacionesCabecera], valor),
        );
      });
  }, [cotizacionesQuery.data, filtrosConsulta]);

  const cotizacionesVisibles = React.useMemo(() => {
    // Filtro por usuario (solo la tabla, no las cards): sin usuario asignado se muestran siempre.
    return cotizacionesFiltradas
      .filter(
        (cotizacion) =>
          usuarioFiltro == null ||
          cotizacion.cod_usuario == null ||
          mismoId(cotizacion.cod_usuario, usuarioFiltro),
      )
      .filter((cotizacion) => !mismoId(cotizacion.cod_estado, estados.RECHAZADO))
      .filter((cotizacion) => !mismoId(cotizacion.cod_estado, estados.FINALIZADO))
      .filter((cotizacion) =>
        mostrarConfirmados
          ? mismoId(cotizacion.cod_estado, estados.CONFIRMADO)
          : !mismoId(cotizacion.cod_estado, estados.CONFIRMADO),
      )
      .filter((cotizacion) =>
        mostrarVencidas
          ? mismoId(cotizacion.cod_estado, estados.VENCIDO)
          : !mismoId(cotizacion.cod_estado, estados.VENCIDO),
      );
  }, [
    cotizacionesFiltradas,
    estados.RECHAZADO,
    estados.FINALIZADO,
    estados.CONFIRMADO,
    estados.VENCIDO,
    mostrarConfirmados,
    mostrarVencidas,
    usuarioFiltro,
  ]);

  const aplicarFiltrosFormulario = React.useCallback((values: CotizacionCabeceraPayload) => {
    const next = extraerFiltros(values);

    setFiltrosBorrador(values);

    setFiltros((prev) => {
      if (JSON.stringify(prev) === JSON.stringify(next)) {
        return prev;
      }

      return next;
    });
  }, []);

  const alternarConfirmados = React.useCallback(() => {
    setMostrarConfirmados((prev) => !prev);
  }, []);
  const alternarVencidas = React.useCallback(() => {
    setMostrarVencidas((prev) => !prev);
  }, []);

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

  const seleccionarCotizacionPorId = React.useCallback(
    (codCotizacionCabecera: Id) => {
      const cotizacion = (cotizacionesQuery.data ?? []).find((item) =>
        mismoId(item.cod_cotizacion_cabecera, codCotizacionCabecera),
      );

      if (!cotizacion) {
        return null;
      }

      seleccionarCotizacion(cotizacion);

      return cotizacion;
    },
    [cotizacionesQuery.data, seleccionarCotizacion],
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
   * Consulta una cotización recién guardada.
   *
   * 1. Busca en el listado actual (onSuccess del insert ya lo invalidó y recargó).
   * 2. Si no aparece (los filtros activos la excluyen), consulta el listado
   *    con los filtros de backend que tiene la propia cotización.
   *
   * Devuelve null si no se encuentra o si la consulta falla.
   */
  const consultarCotizacion = React.useCallback(
    async (codCotizacionCabecera: Id, payload: CotizacionCabeceraPayload) => {
      const buscar = (lista: CotizacionCabecera[] | undefined) =>
        (lista ?? []).find((item) =>
          mismoId(item.cod_cotizacion_cabecera, codCotizacionCabecera),
        ) ?? null;

      try {
        const enListado = buscar(
          await queryClient.fetchQuery(cotizacionesCabeceraOptions(filtrosConsulta)),
        );

        if (enListado) return enListado;

        const filtrosPropios: FiltrosCotizacionesCabecera = {};

        for (const cod of CAMPOS_FILTRO_API) {
          const value = payload[cod];

          if (typeof value === "string" || typeof value === "number") {
            filtrosPropios[cod] = value;
          }
        }

        return buscar(await queryClient.fetchQuery(cotizacionesCabeceraOptions(filtrosPropios)));
      } catch {
        return null;
      }
    },
    [queryClient, filtrosConsulta],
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

      const cotizacionConsultada = await consultarCotizacion(codInsertado, payload);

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
    setFiltros,
    aplicarFiltrosFormulario,
    usuarioFiltro,
    setUsuarioFiltro: setUsuarioElegido,

    cotizaciones: cotizacionesQuery.data ?? [],
    cotizacionesVisibles,
    cotizacionesFiltradas,

    mostrarConfirmados,
    setMostrarConfirmados,
    mostrarVencidas,
    alternarVencidas,
    alternarConfirmados,

    refetchCotizaciones: cotizacionesQuery.refetch,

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
