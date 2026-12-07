"use client";

import { useQueries } from "@tanstack/react-query";
import { Ban, ExternalLink, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  deduplicarValoresIdentificacion,
  esIdentificacionConValoresPredefinidos,
  IDENTIFICACIONES_CON_VALORES_PREDEFINIDOS,
  identificacion as identificacionCatalogo,
  identificacionValores,
} from "@/features/catalogos";
import { actualizarEntidadByMovers } from "@/features/entidades/api/actualizar-entidad-by-movers";
import {
  useActualizarEntidadIdentificacion,
  useEliminarEntidadIdentificacion,
} from "@/features/entidades/api/use-entidad-identificacion-mutations";
import { useFetchCodTipo } from "@/features/entidades/api/use-fetch-cod-tipo";
import {
  type EntidadIdentificacion,
  useFetchEntidadIdentificacion,
} from "@/features/entidades/api/use-fetch-entidad-identificacion";
import { useFetchEntidadPaises } from "@/features/entidades/api/use-fetch-entidad-paises";
import { useEntidad } from "@/features/entidades/api/use-fetch-entidades";
import { NuevaIdentificacionEntidad } from "@/features/entidades/components/nueva-identificacion-entidad";
import { useAbrirArchivo } from "@/features/entidades/hooks/use-abrir-archivo";
import { useByMoversHabilitado } from "@/features/entidades/hooks/use-by-movers-habilitado";
import { construirActualizacionIdentificacionByMovers } from "@/features/entidades/lib/by-movers-payload";
import type { TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { usePermisosCategoria } from "@/features/shell";
import { DataTable } from "@/shared/components/data-table/data-table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { Label } from "@/shared/components/ui/label";
import { Loader } from "@/shared/components/ui/loader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { formatearFecha } from "@/shared/lib/date";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

interface SeccionIdentificacionesProps {
  tipo: TipoEntidad;
  entidadId: number | null;
}

const COD_ESTADO_ACTIVO = 1;
const COD_ESTADO_INACTIVO = 4;

export function SeccionIdentificaciones({
  tipo,
  entidadId,
}: Readonly<SeccionIdentificacionesProps>) {
  const permisos = usePermisosCategoria("Identificaciones");
  const byMoversHabilitado = useByMoversHabilitado(tipo);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [identificacionEnEdicion, setIdentificacionEnEdicion] =
    useState<EntidadIdentificacion | null>(null);
  const [codIdentificacionNueva, setCodIdentificacionNueva] = useState<string>("");
  const [identificacionAEliminar, setIdentificacionAEliminar] =
    useState<EntidadIdentificacion | null>(null);

  const { data: tipoMeta, isLoading: tipoMetaLoading } = useFetchCodTipo(tipo);
  const codTipo = tipoMeta?.codTipo ?? null;
  const { data: entidad } = useEntidad(entidadId ?? 0, tipo, { enabled: entidadId != null });
  const { data: entidadPaises = [] } = useFetchEntidadPaises(
    entidadId != null ? { entidad_id: entidadId } : {},
    { enabled: entidadId != null },
  );

  const {
    data: identificacionesResp,
    isLoading: identificacionesLoading,
    isFetching: identificacionesFetching,
    refetch: refetchIdentificaciones,
  } = useFetchEntidadIdentificacion(
    { cod_tipo: codTipo ?? 0, ...(entidadId != null && { entidad_id: entidadId }) },
    { enabled: entidadId != null && codTipo != null },
  );
  const identificaciones = identificacionesResp?.data ?? [];
  const isLoading = tipoMetaLoading || (codTipo != null && identificacionesLoading);

  const { data: catalogoIdentificacion = [] } = identificacionCatalogo.useLista();
  const consultasValoresIdentificacion = useQueries({
    queries: IDENTIFICACIONES_CON_VALORES_PREDEFINIDOS.map((codIdentificacion) =>
      identificacionValores.listaOptions({ cod_identificacion: codIdentificacion }),
    ),
  });
  const descripcionCriterioPorCodigo = new Map<string, string>();
  for (const [indice, consulta] of consultasValoresIdentificacion.entries()) {
    const codIdentificacion = IDENTIFICACIONES_CON_VALORES_PREDEFINIDOS[indice];
    for (const valor of deduplicarValoresIdentificacion(consulta.data ?? [])) {
      if (valor.cod_tipo != null) {
        descripcionCriterioPorCodigo.set(
          `${codIdentificacion}:${String(valor.cod_tipo)}`,
          valor.descripcion ?? "",
        );
      }
    }
  }
  // Cada país asociado exige sus identificaciones para avanzar su proceso de estados,
  // así que se ofrecen las de todos los países de la entidad, no solo el principal.
  const paisesEntidad = useMemo(
    () =>
      new Set(
        [entidad?.cod_pais, ...entidadPaises.map((p) => p.cod_pais)]
          .filter((cod) => cod != null)
          .map(Number),
      ),
    [entidad, entidadPaises],
  );
  const opcionesIdentificacion = useMemo(
    () =>
      catalogoIdentificacion
        .filter((i) => codTipo == null || Number(i.cod_tipo) === Number(codTipo))
        .filter((i) => i.cod_pais == null || paisesEntidad.has(Number(i.cod_pais)))
        .map((i) => ({ value: String(i.cod_identificacion), label: i.nom_identificacion })),
    [catalogoIdentificacion, codTipo, paisesEntidad],
  );

  const actualizar = useActualizarEntidadIdentificacion();
  const eliminar = useEliminarEntidadIdentificacion();
  const archivo = useAbrirArchivo();

  const confirmarEliminacion = async () => {
    if (!identificacionAEliminar || entidadId == null) return;
    await eliminar.mutateAsync({
      entidad_id: entidadId,
      entidadidentificacion_id: identificacionAEliminar.entidadidentificacion_id,
    });
    setIdentificacionAEliminar(null);
  };

  const sincronizarIdentificacionByMovers = (identificacion: Record<string, unknown>) => {
    if (!byMoversHabilitado || entidadId == null) return;
    const cambios = construirActualizacionIdentificacionByMovers(identificacion, tipo);
    if (Object.keys(cambios).length === 0) return;
    void actualizarEntidadByMovers({ tipo, entidadId, cambios });
  };

  const identificacionSeleccionada = catalogoIdentificacion.find(
    (i) => String(i.cod_identificacion) === codIdentificacionNueva,
  );
  const identificacionFormulario = identificacionEnEdicion
    ? catalogoIdentificacion.find(
        (i) => Number(i.cod_identificacion) === identificacionEnEdicion.cod_identificacion,
      )
    : identificacionSeleccionada;
  const requiereDocumentacion =
    String(identificacionFormulario?.identificacion_documentacion ?? "").toUpperCase() === "S";
  const codIdentificacionActual =
    identificacionEnEdicion?.cod_identificacion ?? Number(codIdentificacionNueva || 0);
  const usaValoresPredefinidos = esIdentificacionConValoresPredefinidos(codIdentificacionActual);
  const { data: valoresPredefinidos = [], isLoading: valoresPredefinidosLoading } =
    identificacionValores.useLista(
      { cod_identificacion: codIdentificacionActual },
      { enabled: usaValoresPredefinidos },
    );
  const opcionesValor = useMemo(
    () =>
      deduplicarValoresIdentificacion(valoresPredefinidos).map((valor) => ({
        value: String(valor.cod_tipo),
        label: valor.descripcion ?? "",
      })),
    [valoresPredefinidos],
  );

  const abrirNueva = () => {
    setIdentificacionEnEdicion(null);
    setCodIdentificacionNueva("");
    setDialogOpen(true);
  };

  const abrirEdicion = (identificacion: EntidadIdentificacion) => {
    setIdentificacionEnEdicion(identificacion);
    setDialogOpen(true);
  };

  const columns: ColumnDef<EntidadIdentificacion>[] = [
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const item = row.original;
        const activo = Number(item.cod_estado) === COD_ESTADO_ACTIVO;
        const puedeCambiarEstado = activo ? permisos.puedeAnular : permisos.puedeEditar;
        return (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Editar"
              title="Editar"
              className="size-8"
              onClick={() => abrirEdicion(item)}
            >
              <Pencil className="size-3.5" />
            </Button>
            {permisos.puedeEliminar && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Eliminar"
                title="Eliminar"
                className="size-8"
                onClick={() => setIdentificacionAEliminar(item)}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            )}
            {puedeCambiarEstado && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={activo ? "Anular" : "Reactivar"}
                title={activo ? "Anular" : "Reactivar"}
                className="size-8"
                onClick={() =>
                  actualizar.mutate({
                    entidad_id: entidadId,
                    entidadidentificacion_id: item.entidadidentificacion_id,
                    cod_identificacion: item.cod_identificacion,
                    entidadidentificacio_numero: item.entidadidentificacion_numero,
                    cod_estado: activo ? COD_ESTADO_INACTIVO : COD_ESTADO_ACTIVO,
                    entidadidentificacion_fecha_inicio: item.entidadidentificacion_fecha_inicio,
                    entidadidentificacion_fecha_fin: item.entidadidentificacion_fecha_fin,
                    entidadidentificacion_ruta: item.entidadidentificacion_ruta,
                  })
                }
              >
                {activo ? (
                  <Ban className="size-4 text-destructive" />
                ) : (
                  <Power className="size-3.5" />
                )}
              </Button>
            )}
          </div>
        );
      },
    },
    { accessorKey: "nom_identificacion", header: "Identificación" },
    {
      id: "valor",
      header: "Valor",
      cell: ({ row }) => {
        const item = row.original;
        if (!esIdentificacionConValoresPredefinidos(item.cod_identificacion)) {
          return item.entidadidentificacion_numero || "—";
        }
        return (
          descripcionCriterioPorCodigo.get(
            `${item.cod_identificacion}:${item.entidadidentificacion_numero}`,
          ) || "—"
        );
      },
    },
    {
      accessorKey: "entidadidentificacion_fecha_inicio",
      header: "Fecha de inicio",
      cell: ({ getValue }) => formatearFecha(getValue() as string | null) || "—",
    },
    {
      accessorKey: "entidadidentificacion_fecha_fin",
      header: "Fecha final",
      cell: ({ getValue }) => formatearFecha(getValue() as string | null) || "—",
    },
    {
      accessorKey: "entidadidentificacion_ruta",
      header: "Archivo",
      cell: ({ getValue }) => {
        const ruta = getValue() as string | null;
        return ruta ? (
          <Button
            variant="link"
            size="sm"
            className="h-auto max-w-48 px-0"
            aria-label={`Ver archivo ${ruta.split("/").pop()}`}
            onClick={() => void archivo.abrir(ruta)}
            disabled={archivo.isPending}
          >
            <ExternalLink className="size-3.5" aria-hidden="true" />
            <span className="truncate">{ruta.split("/").pop()}</span>
          </Button>
        ) : (
          "—"
        );
      },
    },
    {
      accessorKey: "cod_estado",
      header: "Estado",
      cell: ({ getValue }) => {
        const activo = Number(getValue()) === COD_ESTADO_ACTIVO;
        return (
          <Badge variant={activo ? "outline" : "secondary"}>{activo ? "Activo" : "Inactivo"}</Badge>
        );
      },
    },
  ];

  if (entidadId == null) {
    return (
      <p className="text-sm text-muted-foreground">
        Guarda primero la información básica de la entidad para gestionar sus identificaciones.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  return (
    <div className="space-y-4">
      <DataTable
        data={identificaciones}
        columns={columns}
        searchKeys={["nom_identificacion"]}
        searchPlaceholder="Buscando identificación..."
        onRefresh={() => void refetchIdentificaciones()}
        isRefreshing={identificacionesFetching}
        extraActions={
          <Button size="sm" onClick={abrirNueva}>
            <Plus className="h-4 w-4" />
            Nueva identificación
          </Button>
        }
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {identificacionEnEdicion ? "Editar identificación" : "Nueva identificación"}
            </DialogTitle>
          </DialogHeader>
          {dialogOpen && identificacionEnEdicion && !valoresPredefinidosLoading && (
            <NuevaIdentificacionEntidad
              valorInicial={identificacionEnEdicion.entidadidentificacion_numero}
              fechaInicioInicial={identificacionEnEdicion.entidadidentificacion_fecha_inicio}
              fechaFinInicial={identificacionEnEdicion.entidadidentificacion_fecha_fin}
              rutaArchivoInicial={identificacionEnEdicion.entidadidentificacion_ruta}
              requiereDocumentacion={requiereDocumentacion}
              opcionesValor={usaValoresPredefinidos ? opcionesValor : []}
              entidadidentificacionId={identificacionEnEdicion.entidadidentificacion_id}
              codIdentificacion={identificacionEnEdicion.cod_identificacion}
              nomIdentificacion={identificacionEnEdicion.nom_identificacion}
              entidadId={entidadId}
              codTipo={codTipo}
              onSaved={sincronizarIdentificacionByMovers}
              onSubmit={() => setDialogOpen(false)}
            />
          )}
          {dialogOpen && !identificacionEnEdicion && (
            <div className="space-y-4">
              <Label htmlFor="tipo-identificacion">Identificación</Label>
              <Select value={codIdentificacionNueva} onValueChange={setCodIdentificacionNueva}>
                <SelectTrigger id="tipo-identificacion">
                  <SelectValue placeholder="Selecciona una identificación" />
                </SelectTrigger>
                <SelectContent>
                  {opcionesIdentificacion.map((opcion) => (
                    <SelectItem key={opcion.value} value={opcion.value}>
                      {opcion.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {identificacionSeleccionada && !valoresPredefinidosLoading && (
                <NuevaIdentificacionEntidad
                  opcionesValor={usaValoresPredefinidos ? opcionesValor : []}
                  requiereDocumentacion={requiereDocumentacion}
                  codIdentificacion={Number(identificacionSeleccionada.cod_identificacion)}
                  nomIdentificacion={identificacionSeleccionada.nom_identificacion}
                  entidadId={entidadId}
                  codTipo={codTipo}
                  onSaved={sincronizarIdentificacionByMovers}
                  onSubmit={() => setDialogOpen(false)}
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={identificacionAEliminar !== null}
        onOpenChange={(open) => !open && setIdentificacionAEliminar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta identificación?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará {identificacionAEliminar?.nom_identificacion}. Esta acción no se puede
              deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={eliminar.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarEliminacion} disabled={eliminar.isPending}>
              {eliminar.isPending ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
