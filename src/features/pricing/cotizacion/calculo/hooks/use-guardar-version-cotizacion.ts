"use client";

import { mutationOptions, useMutation } from "@tanstack/react-query";

import {
  activarCotizacionDetalle,
  eliminarCotizacionDetalle,
  generarPdfCotizacionDetalle,
  insertarCotizacionDetalle,
  insertarCriterioCotizacion,
  insertarDimensionCotizacion,
  insertarLegCotizacion,
  insertarRubroCotizacion,
} from "../api/cotizacion-detalle";

import { cargarArchivoCostoRubro } from "../api/documentos-costo-rubro";
import { cargarArchivoTarifaSpot, eliminarTarifaSpot, insertarTarifaSpot } from "../api/spot";
import {
  type ArchivosCostoRubro,
  claveArchivoCostoRubro,
  rubrosSinArchivoCostoRubro,
} from "../lib/archivos-costo-rubro";

import {
  agruparRubrosParaGuardar,
  construirCriteriosPayload,
  construirDimensionesPayload,
  construirPayloadVersion,
  construirSpotPayload,
  construirSpotRubroPayload,
  type DimensionIngresada,
  esSpotMayorAlOriginal,
  obtenerRubroSpot,
  obtenerSpotsRubro,
  obtenerSpotsVersion,
  type RubroGuardar,
  requiereDocumentoSpots,
} from "../lib/guardar-version";

import type { Id } from "../lib/tipos";

type Props = {
  codCotizacionCabecera?: Id | null;

  codUsuario?: Id | null;

  versionActual?: Record<string, unknown> | null;

  rubros: RubroGuardar[];

  criterios: Record<string, unknown>;

  criterioCobertura?: Record<string, unknown>;

  criteriosCatalogo: Array<{
    cod_criterio?: Id | null;

    campo?: string | null;
  }>;

  legs: Array<Record<string, unknown>>;

  dimensiones: DimensionIngresada[];

  codCc?: Id | null;

  codTipoTransporte?: Id | null;

  archivoSpot?: File | null;

  descripcionSpot?: string | null;

  reasonCodeSpot?: Id | null;

  /** Archivo de respaldo por rubro Costo por porcentaje, por `clave_rubro` (#653). */
  archivosCostoRubro?: ArchivosCostoRubro | undefined;

  estados: {
    ACTIVO?: Id;
    INACTIVO?: Id;
    AUTORIZADO?: Id;
  };

  onGuardado?: ({
    codCotizacionDetalle,
    version,
  }: {
    codCotizacionDetalle: Id;

    version: Record<string, unknown>;
  }) => Promise<void> | void;
};
/**
 * Validaciones que NO son un error: el cálculo las resuelve en pantalla (p. ej. abre el
 * diálogo del documento SPOT). Se revisan antes de la mutación para que el toast
 * "Versión guardada" solo salga cuando la versión sí se guardó.
 *
 * Si faltan los códigos de estado no se revisa el documento: la mutación lanza ese error
 * primero (mismo orden de antes).
 */
function validarAntesDeGuardar({
  codCotizacionCabecera,
  versionActual,
  rubros,
  criterios,
  archivoSpot,
  archivosCostoRubro,
  estados,
}: Props) {
  if (
    !versionActual ||
    codCotizacionCabecera == null ||
    !rubros.length ||
    !Object.keys(criterios).length
  ) {
    return {
      ok: false as const,
      motivo: "DATOS_INCOMPLETOS" as const,
    };
  }

  // El botón Guardar ya se deshabilita; se revisa aquí para no guardar una versión a medias.
  if (rubrosSinArchivoCostoRubro(rubros, archivosCostoRubro ?? {}).length) {
    return {
      ok: false as const,
      motivo: "ARCHIVO_COSTO_RUBRO_REQUERIDO" as const,
    };
  }

  const spots = obtenerSpotsVersion(rubros);
  const { ACTIVO, INACTIVO, AUTORIZADO } = estados;
  const estadosCompletos =
    ACTIVO != null && INACTIVO != null && (!spots.length || AUTORIZADO != null);

  if (
    estadosCompletos &&
    requiereDocumentoSpots({
      spots,
      archivo: archivoSpot ?? null,
    })
  ) {
    return {
      ok: false as const,
      motivo: "DOCUMENTO_SPOT_REQUERIDO" as const,
    };
  }

  return null;
}

/** Guarda la versión. Se llama solo después de `validarAntesDeGuardar`. */
async function persistirVersion({
  codCotizacionCabecera,
  codUsuario,
  versionActual,
  rubros,
  criterios,
  criterioCobertura,
  criteriosCatalogo,
  legs,
  dimensiones,
  codCc,
  codTipoTransporte,
  archivoSpot,
  descripcionSpot,
  reasonCodeSpot,
  archivosCostoRubro,
  estados,
  onGuardado,
}: Props) {
  if (
    !versionActual ||
    codCotizacionCabecera == null ||
    !rubros.length ||
    !Object.keys(criterios).length
  ) {
    // No ocurre: validarAntesDeGuardar ya lo revisó (aquí solo afina los tipos).
    throw new Error("Faltan datos para guardar la versión.");
  }

  const rubroSpot = obtenerRubroSpot(rubros);
  const spotsRubro = obtenerSpotsRubro(rubros);
  const spots = obtenerSpotsVersion(rubros);
  const { ACTIVO, INACTIVO, AUTORIZADO } = estados;

  // Comprueba los códigos antes de insertar el detalle para evitar un guardado parcial.
  if (ACTIVO == null || INACTIVO == null || (spots.length && AUTORIZADO == null)) {
    throw new Error("Faltan códigos de estado para guardar esta versión.");
  }

  // 1. DETALLE

  const reqBody = construirPayloadVersion({
    version: versionActual,
    codCotizacionCabecera,
    codEstadoInactivo: INACTIVO,
    // ES_SPOT marca la versión con cualquier Spot (flete o rubros) para pedir autorización.
    tieneSpot: spots.length > 0,
  });

  const codCotizacionDetalle = await insertarCotizacionDetalle(reqBody);

  if (codCotizacionDetalle == null) {
    throw new Error("El servidor no devolvió el código de la versión guardada.");
  }

  /*
   * Si falla un Spot, se deshace lo insertado (Spot y versión) para no dejar una versión
   * a medias: al reintentar se duplicaría la versión.
   */
  const spotsInsertados: Id[] = [];

  try {
    // 2. SPOT

    if (rubroSpot && AUTORIZADO != null) {
      const spotPayload = construirSpotPayload({
        rubroSpot,
        codUsuario: codUsuario ?? null,
        codCotizacionDetalle,
        codEstadoActivo: ACTIVO,
        codEstadoAutorizado: AUTORIZADO,
        reasonCode: reasonCodeSpot ?? null,
        descripcion: descripcionSpot ?? null,
      });

      const codTarifaSpot = await insertarTarifaSpot(spotPayload);
      spotsInsertados.push(codTarifaSpot);

      // El documento solo se adjunta cuando el SPOT lo exige (no supera al original).
      if (archivoSpot && !esSpotMayorAlOriginal(rubroSpot)) {
        await cargarArchivoTarifaSpot({
          codTarifaSpot,
          archivo: archivoSpot,
        });
      }
    }

    // 2b. SPOT DE RUBROS (#656): una fila por rubro, con el mismo documento y motivo.

    if (AUTORIZADO != null) {
      for (const spotRubro of spotsRubro) {
        const codTarifaSpot = await insertarTarifaSpot(
          construirSpotRubroPayload({
            rubroSpot: spotRubro,
            codUsuario: codUsuario ?? null,
            codCotizacionDetalle,
            codEstadoActivo: ACTIVO,
            codEstadoAutorizado: AUTORIZADO,
            reasonCode: reasonCodeSpot ?? null,
            descripcion: descripcionSpot ?? null,
          }),
        );
        spotsInsertados.push(codTarifaSpot);

        if (archivoSpot && !esSpotMayorAlOriginal(spotRubro)) {
          await cargarArchivoTarifaSpot({ codTarifaSpot, archivo: archivoSpot });
        }
      }
    }
  } catch (error) {
    for (const codTarifaSpot of spotsInsertados) {
      await eliminarTarifaSpot(codTarifaSpot).catch(() => undefined);
    }
    await eliminarCotizacionDetalle(codCotizacionDetalle).catch(() => undefined);
    throw error;
  }

  // 3. RUBROS

  const grupos = agruparRubrosParaGuardar({
    rubros,
    codCc: codCc ?? null,
    codTipoTransporte: codTipoTransporte ?? null,
  });

  // Archivos de respaldo pendientes de subir: rubro Costo por porcentaje → COTDETRUB_ID (#653).
  const archivosPorRubro: Array<{ codDetalleRubro: Id; archivo: File }> = [];

  /*
   * Orden secuencial entre grupos.
   */
  for (const grupo of grupos) {
    /*
     * Paralelo dentro del grupo.
     */
    await Promise.all(
      grupo.map(async (rubro) => {
        const codDetalleRubro = await insertarRubroCotizacion({
          ...rubro,
          cod_cotizaciondetalle: codCotizacionDetalle,
          cod_cotizacion_cabecera: codCotizacionCabecera,
        });

        const archivo =
          rubro.costo_porcentaje === true
            ? archivosCostoRubro?.[claveArchivoCostoRubro(rubro.clave_rubro)]
            : undefined;

        if (!archivo) return;

        if (codDetalleRubro == null) {
          throw new Error(
            "El servidor no devolvió el código del rubro: no se pudo subir su archivo de respaldo.",
          );
        }

        archivosPorRubro.push({ codDetalleRubro, archivo });
      }),
    );
  }

  // 3b. ARCHIVOS DE RESPALDO (COSTO POR PORCENTAJE)

  for (const { codDetalleRubro, archivo } of archivosPorRubro) {
    await cargarArchivoCostoRubro({ codDetalleRubro, archivo });
  }

  // 4. LEGS

  await Promise.all(
    legs.map((leg) =>
      insertarLegCotizacion({
        ...leg,
        cod_cotizaciondetalle: codCotizacionDetalle,
      }),
    ),
  );

  // 5. DIMENSIONES

  const dimensionesPayload = construirDimensionesPayload(dimensiones, criterios);

  await Promise.all(
    dimensionesPayload.map((dimension) =>
      insertarDimensionCotizacion({
        ...dimension,

        /*
         * Parche actual del backend.
         */
        cotizaciondetalle_id: Number(codCotizacionDetalle),
        cod_cotizaciondetalle: Number(codCotizacionDetalle),
        cod_cotizacion_cabecera: codCotizacionCabecera,
      }),
    ),
  );

  // 6. CRITERIOS

  const criteriosPayload = construirCriteriosPayload({
    criterios,
    ...(criterioCobertura === undefined ? {} : { criterioCobertura }),
    catalogo: criteriosCatalogo,
  });

  await Promise.all(
    criteriosPayload.map((criterio) =>
      insertarCriterioCotizacion({
        cod_cotizaciondetalle: codCotizacionDetalle,
        ...criterio,
      }),
    ),
  );

  // 7. PDF

  await generarPdfCotizacionDetalle(codCotizacionDetalle);

  // 8. ACTIVAR

  // Se activa sola si no hay Spot o si todos (flete y rubros) superan al original.
  const activar = spots.every((spot) => esSpotMayorAlOriginal(spot));

  if (activar) {
    await activarCotizacionDetalle({
      codCotizacionCabecera,
      codCotizacionDetalle,
    });
  }

  // 9. VERSIÓN GUARDADA PARA EL CLIENTE

  const versionPersistida: Record<string, unknown> = {
    ...reqBody,
  };

  // La respuesta local debe representar una versión persistida.
  delete versionPersistida.isNew;
  delete versionPersistida.isActive;
  delete versionPersistida.accionesDeTabla;

  const versionGuardada = {
    ...versionPersistida,
    cod_cotizaciondetalle: codCotizacionDetalle,

    /*
     * Reflejar el estado que realmente quedó en backend:
     *
     * - normal / SPOT mayor -> se activa
     * - SPOT que requiere autorización -> queda inactiva
     */
    cod_estado: activar ? ACTIVO : INACTIVO,
    isNew: false,
    isActive: activar,
  };

  await onGuardado?.({
    codCotizacionDetalle,
    version: versionGuardada,
  });

  return {
    ok: true as const,
    codCotizacionDetalle,
    version: versionGuardada,
    activada: activar,
  };
}

export function useGuardarVersionCotizacion(props: Props) {
  const guardarMutation = useMutation(
    mutationOptions({
      mutationFn: () => persistirVersion(props),
      meta: { successMessage: "Versión guardada" },
    }),
  );

  const guardarVersion = async () =>
    validarAntesDeGuardar(props) ?? (await guardarMutation.mutateAsync());

  return {
    guardarVersion,
    guardando: guardarMutation.isPending,
    error: guardarMutation.error,
  };
}
