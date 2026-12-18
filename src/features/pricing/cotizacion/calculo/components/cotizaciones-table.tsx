"use client";

import { format } from "date-fns";
import { Circle, Eye, Plus, ShieldCheck, Trash, Trash2 } from "lucide-react";
import * as React from "react";
import { DataTable, DataTableColumnHeader } from "@/shared/components/data-table/data-table";
import { Button } from "@/shared/components/ui/button";
import type { ColumnDef } from "@/shared/lib/tanstack-table";
import { cn } from "@/shared/lib/utils";
import {
  type ActividadFinalCotizacion,
  type CotizacionCabecera,
  fetchActividadesFinalesCotizacion,
} from "../api/cotizacion-cabecera";
import { useCatalogosCotizacion } from "../hooks/use-catalogos-cotizacion";
import {
  clasificarCotizacion,
  type EstadosResumen,
  hoyGuatemala,
  type SeguimientoCotizacion,
} from "../lib/resumen-cotizaciones";
import type { Id } from "../lib/tipos";
import { mismoId } from "../lib/utils";
import { type AccionActividadFinal, ActividadFinalDialog } from "./actividad-final-dialog";
import { shortCell } from "./utils";

export type OpcionCatalogoCotizacion = {
  value: Id;
  label: string;
  [key: string]: unknown;
};

type CotizacionTabla = CotizacionCabecera & {
  entidad: string;
  tipoTransporte: string;
  tipoServicio: string;
  tipoCarga: string;
  tipoPago: string;
  clasificacionCarga: string;
  seguimiento: SeguimientoCotizacion;
};

/** Círculo de la primera columna: mismo color que las cards En Seguimiento / Sin Seguimiento. */
const CIRCULO_SEGUIMIENTO: Record<SeguimientoCotizacion, { titulo: string; clase: string }> = {
  "en-seguimiento": { titulo: "En seguimiento", clase: "fill-success text-success" },
  "sin-seguimiento": { titulo: "Sin seguimiento", clase: "fill-destructive text-destructive" },
  cts: { titulo: "Cerrada: CTS", clase: "text-muted-foreground" },
  rechazada: { titulo: "Cerrada: rechazada", clase: "text-muted-foreground" },
};

export type CotizacionesTableProps = {
  cotizacionesVisibles: CotizacionCabecera[];
  /** Estados para clasificar cada fila (círculo verde / rojo de seguimiento). */
  estadosSeguimiento: EstadosResumen;
  mostrarConfirmados: boolean;
  mostrarVencidas: boolean;
  alternarConfirmados: () => void;
  alternarVencidas: () => void;
  seleccionarCotizacion: (cotizacion: CotizacionCabecera) => void;
  nuevaCotizacion: () => void;
  /** Permiso de Agregar: sin él no se muestra "Nuevo". Por defecto `true`. */
  puedeAgregar?: boolean | undefined;
  /** Permiso de Autorizar: sin él no se muestran Confirmar ni Rechazar. Por defecto `true`. */
  puedeAutorizar?: boolean | undefined;
  limpiarCotizacion: () => void;
  /** `codActividadFinal`: actividad que recibe COTIZACION RECHAZADA (si el árbol tiene varias disponibles). */
  rechazarCotizacion: (
    codCotizacionCabecera: Id,
    codActividadFinal?: Id | undefined,
  ) => Promise<boolean>;
  /** `codActividadFinal`: actividad que recibe COTIZACION CONFIRMADA (si el árbol tiene varias disponibles). */
  confirmarCotizacion: (
    codCotizacionCabecera: Id,
    codActividadFinal?: Id | undefined,
  ) => Promise<boolean>;
  puedeConfirmarCotizacion: (cotizacion: CotizacionCabecera) => boolean;
  refetchCotizaciones: () => unknown;
  isLoading: boolean;
  isFetching: boolean;
  isRejecting: boolean;
  isValidatingEligibility: boolean;
  isConfirming: boolean;
  error: unknown;
  filtro: React.ReactNode;
};

function obtenerLabel(catalogo: OpcionCatalogoCotizacion[] | undefined, value: unknown) {
  if (value == null) return "";

  return catalogo?.find((item) => mismoId(item.value, value))?.label ?? "";
}

function obtenerCliente(
  cotizacion: CotizacionCabecera,
  clientes: OpcionCatalogoCotizacion[] | undefined,
) {
  if (typeof cotizacion.entidad_nombre === "string" && cotizacion.entidad_nombre.trim() !== "") {
    return cotizacion.entidad_nombre;
  }

  return obtenerLabel(clientes, cotizacion.entidad_id);
}

function crearCotizacionesColumns({
  onVer,
  onConfirmar,
  onRechazar,
  puedeConfirmar,
  puedeAutorizar,
  accionesDeshabilitadas,
}: {
  onVer: (cotizacion: CotizacionCabecera) => void;
  onConfirmar: (cotizacion: CotizacionCabecera) => void;
  onRechazar: (cotizacion: CotizacionCabecera) => void;
  puedeConfirmar: (cotizacion: CotizacionCabecera) => boolean;
  puedeAutorizar: boolean;
  accionesDeshabilitadas: boolean;
}): ColumnDef<CotizacionTabla>[] {
  return [
    {
      accessorKey: "seguimiento",
      header: ({ column }) => <DataTableColumnHeader column={column} title="" />,
      enableSorting: true,
      enableHiding: false,
      cell: ({ row }) => {
        const circulo = CIRCULO_SEGUIMIENTO[row.original.seguimiento];
        return (
          <span title={circulo.titulo} className="flex justify-center">
            <Circle className={cn("size-3.5", circulo.clase)} aria-label={circulo.titulo} />
          </span>
        );
      },
    },
    {
      accessorKey: "fecha_creacion",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha" />,
      enableSorting: true,
      enableHiding: false,
      cell: ({ getValue }) => (
        <span className="text-nowrap">{format(new Date(getValue() as string), "dd-MM-yyyy")}</span>
      ),
    },
    {
      accessorKey: "fecha_vencimiento",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Vence el" />,
      enableSorting: true,
      enableHiding: false,
      cell: ({ getValue }) => (
        <span className="text-nowrap">
          {getValue() ? format(new Date(getValue() as string), "dd-MM-yyyy") : ""}
        </span>
      ),
    },
    {
      accessorKey: "cod_cotizacion_cabecera",
      header: ({ column }) => <DataTableColumnHeader column={column} title="#" />,
      enableSorting: true,
      enableHiding: false,
    },
    {
      accessorKey: "entidad",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Cliente" />,
      cell: ({ row }) => (
        <span className="text-nowrap">{shortCell({ value: row.original.entidad, length: 8 })}</span>
      ),
      enableSorting: true,
    },
    {
      accessorKey: "tipoTransporte",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Transporte" />,
      enableSorting: true,
    },
    {
      accessorKey: "tipoServicio",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo de Servicio" />,
      enableSorting: true,
    },
    {
      accessorKey: "destino",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Destino" />,
      enableSorting: true,
    },
    {
      accessorKey: "usuario",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Usuario" />,
      enableSorting: true,
    },
    {
      accessorKey: "tipoPago",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo de pago" />,
      enableSorting: true,
      cell: ({ row }) =>
        row.original.tipoPago === "PREPAID / COLLECT"
          ? "P / C"
          : row.original.tipoPago === "PREPAID"
            ? "P"
            : row.original.tipoPago === "COLLECT"
              ? "C"
              : row.original.tipoPago,
    },
    {
      accessorKey: "tipoCarga",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo de Carga" />,
      enableSorting: true,
    },
    {
      accessorKey: "peso",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Peso" />,
      enableSorting: true,
    },
    {
      accessorKey: "volumen",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Volumen" />,
      enableSorting: true,
    },
    {
      accessorKey: "estado_nombre",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      enableSorting: true,
    },
    // {
    //   accessorKey: "clasificacionCarga",
    //   header: ({ column }) => <DataTableColumnHeader column={column} title="Clasificación de Carga" />,
    //   enableSorting: true,
    // },
    {
      id: "acciones",
      header: "Acciones",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const cotizacion = row.original;
        const confirmarHabilitado = puedeConfirmar(cotizacion);

        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Ver cotización ${cotizacion.cod_cotizacion_cabecera}`}
              onClick={() => onVer(cotizacion)}
            >
              <Eye className="size-4" aria-hidden="true" />
            </Button>

            {puedeAutorizar ? (
              <>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Confirmar cotización ${cotizacion.cod_cotizacion_cabecera}`}
                  disabled={!confirmarHabilitado || accionesDeshabilitadas}
                  onClick={() => onConfirmar(cotizacion)}
                >
                  <ShieldCheck className="size-4" aria-hidden="true" />
                </Button>

                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  aria-label={`Rechazar cotización ${cotizacion.cod_cotizacion_cabecera}`}
                  disabled={accionesDeshabilitadas}
                  onClick={() => onRechazar(cotizacion)}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </>
            ) : null}
          </div>
        );
      },
    },
  ];
}

export function CotizacionesTable({
  cotizacionesVisibles,
  estadosSeguimiento,
  mostrarConfirmados,
  mostrarVencidas,
  alternarConfirmados,
  alternarVencidas,
  seleccionarCotizacion,
  nuevaCotizacion,
  puedeAgregar = true,
  puedeAutorizar = true,
  limpiarCotizacion,
  rechazarCotizacion,
  confirmarCotizacion,
  puedeConfirmarCotizacion,
  refetchCotizaciones,
  isLoading,
  isFetching,
  isRejecting,
  isValidatingEligibility,
  isConfirming,
  error,
  filtro,
}: CotizacionesTableProps) {
  const { formulario: catalogos } = useCatalogosCotizacion();

  // Día de hoy (Guatemala) para el círculo de seguimiento (texto: no invalida el memo).
  const hoy = hoyGuatemala();

  const data = React.useMemo<CotizacionTabla[]>(
    () =>
      cotizacionesVisibles
        .map((cotizacion) => ({
          ...cotizacion,
          entidad: obtenerCliente(cotizacion, catalogos.clientes),
          tipoTransporte: obtenerLabel(catalogos.tiposTransporte, cotizacion.cod_tipo_transporte),
          tipoServicio: obtenerLabel(catalogos.tiposServicio, cotizacion.cod_tipo_servicio),
          tipoCarga: obtenerLabel(catalogos.tiposCarga, cotizacion.cod_tipo_carga),
          tipoPago: obtenerLabel(catalogos.tiposPago, cotizacion.cod_tipo_pago),
          clasificacionCarga: obtenerLabel(
            catalogos.clasificacionesCarga,
            cotizacion.cod_clasificacion_carga,
          ),
          seguimiento: clasificarCotizacion(cotizacion, estadosSeguimiento, hoy),
        }))
        .sort((a, b) => Number(a.cod_cotizacion_cabecera) - Number(b.cod_cotizacion_cabecera)),
    [
      cotizacionesVisibles,
      estadosSeguimiento,
      hoy,
      catalogos.clientes,
      catalogos.tiposTransporte,
      catalogos.tiposServicio,
      catalogos.tiposCarga,
      catalogos.tiposPago,
      catalogos.clasificacionesCarga,
    ],
  );

  // Árbol de actividades con varias disponibles: se elige cuál recibe COTIZACION CONFIRMADA / RECHAZADA.
  const [eleccionFinal, setEleccionFinal] = React.useState<{
    accion: AccionActividadFinal;
    codCotizacionCabecera: Id;
    actividades: ActividadFinalCotizacion[];
  } | null>(null);
  const [buscandoFinales, setBuscandoFinales] = React.useState(false);

  const accionesDeshabilitadas =
    isRejecting || isValidatingEligibility || isConfirming || buscandoFinales;

  const ejecutarAccion = React.useCallback(
    (
      accion: AccionActividadFinal,
      codCotizacionCabecera: Id,
      codActividadFinal?: Id | undefined,
    ) => {
      const ejecutar = accion === "confirmar" ? confirmarCotizacion : rechazarCotizacion;
      void ejecutar(codCotizacionCabecera, codActividadFinal);
    },
    [confirmarCotizacion, rechazarCotizacion],
  );

  const elegirActividadFinal = React.useCallback(
    async (accion: AccionActividadFinal, cotizacion: CotizacionCabecera) => {
      const codCotizacionCabecera = cotizacion.cod_cotizacion_cabecera;
      let actividades: ActividadFinalCotizacion[] = [];
      setBuscandoFinales(true);
      try {
        actividades = await fetchActividadesFinalesCotizacion(codCotizacionCabecera);
      } catch {
        // Sin la lista se sigue igual: el back usa la actividad final más reciente (también sin disponibles).
      } finally {
        setBuscandoFinales(false);
      }
      if (actividades.length > 1) {
        setEleccionFinal({ accion, codCotizacionCabecera, actividades });
        return;
      }
      ejecutarAccion(accion, codCotizacionCabecera, actividades[0]?.cod_actividad);
    },
    [ejecutarAccion],
  );

  const handleConfirmar = React.useCallback(
    (cotizacion: CotizacionCabecera) => elegirActividadFinal("confirmar", cotizacion),
    [elegirActividadFinal],
  );

  const handleRechazar = React.useCallback(
    (cotizacion: CotizacionCabecera) => elegirActividadFinal("rechazar", cotizacion),
    [elegirActividadFinal],
  );

  const columns = React.useMemo(
    () =>
      crearCotizacionesColumns({
        onVer: seleccionarCotizacion,
        onConfirmar: handleConfirmar,
        onRechazar: handleRechazar,
        puedeConfirmar: puedeConfirmarCotizacion,
        puedeAutorizar,
        accionesDeshabilitadas,
      }),
    [
      seleccionarCotizacion,
      handleConfirmar,
      handleRechazar,
      puedeConfirmarCotizacion,
      puedeAutorizar,
      accionesDeshabilitadas,
    ],
  );

  return (
    <>
      <DataTable
        title="Cotizaciones"
        columns={columns}
        data={data}
        searchKeys={columns.flatMap((column) =>
          "accessorKey" in column && typeof column.accessorKey === "string"
            ? [column.accessorKey]
            : [],
        )}
        searchPlaceholder="Buscar cotización…"
        onRefresh={() => {
          void refetchCotizaciones();
        }}
        isRefreshing={isFetching}
        isLoading={isLoading}
        hasError={error != null}
        errorMessage={
          error instanceof Error ? error.message : "No fue posible cargar las cotizaciones."
        }
        onRetry={() => {
          void refetchCotizaciones();
        }}
        emptyTitle="No hay cotizaciones"
        emptyMessage={
          mostrarConfirmados
            ? "No se encontraron cotizaciones confirmadas."
            : "No se encontraron cotizaciones pendientes."
        }
        extraActions={
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-destructive hover:text-destructive"
              onClick={limpiarCotizacion}
            >
              <Trash className="size-4" aria-hidden="true" />
              Limpiar Selección
            </Button>

            {!mostrarConfirmados && (
              <Button type="button" size="sm" variant="outline" onClick={alternarVencidas}>
                {mostrarVencidas ? "Ocultar Vencidas" : "Mostrar Vencidas"}
              </Button>
            )}

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                if (mostrarVencidas) {
                  alternarVencidas();
                }
                alternarConfirmados();
              }}
            >
              {mostrarConfirmados ? "Ocultar confirmados" : "Mostrar confirmados"}
            </Button>

            {filtro}

            {puedeAgregar ? (
              <Button type="button" size="sm" onClick={nuevaCotizacion}>
                <Plus className="size-4" aria-hidden="true" />
                Nuevo
              </Button>
            ) : null}
          </>
        }
      />
      <ActividadFinalDialog
        accion={eleccionFinal?.accion ?? "confirmar"}
        codCotizacionCabecera={eleccionFinal?.codCotizacionCabecera ?? null}
        actividades={eleccionFinal?.actividades ?? []}
        onCancelar={() => setEleccionFinal(null)}
        onConfirmar={(codActividadFinal) => {
          if (!eleccionFinal) return;
          setEleccionFinal(null);
          ejecutarAccion(
            eleccionFinal.accion,
            eleccionFinal.codCotizacionCabecera,
            codActividadFinal,
          );
        }}
      />
    </>
  );
}
