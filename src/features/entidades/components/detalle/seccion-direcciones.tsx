"use client";

import { Ban, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useState } from "react";
import { actualizarEntidadByMovers } from "@/features/entidades/api/actualizar-entidad-by-movers";
import { useEliminarEntidadDireccionKb } from "@/features/entidades/api/use-entidad-direccion-kb-mutations";
import {
  useActualizarEntidadDireccion,
  useEliminarEntidadDireccion,
} from "@/features/entidades/api/use-entidad-direccion-mutations";
import { useFetchCodTipo } from "@/features/entidades/api/use-fetch-cod-tipo";
import {
  type EntidadDireccionKb,
  useFetchEntidadDireccionesKb,
} from "@/features/entidades/api/use-fetch-entidad-direcciones-kb";
import {
  type EntidadDireccion,
  useFetchEntidadesDireccion,
} from "@/features/entidades/api/use-fetch-entidades-direccion";
import { NuevaDireccionEntidad } from "@/features/entidades/components/nueva-direccion-entidad";
import { useByMoversHabilitado } from "@/features/entidades/hooks/use-by-movers-habilitado";
import { construirActualizacionDireccionByMovers } from "@/features/entidades/lib/by-movers-payload";
import { TIPO_ENTIDAD, type TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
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
import { Loader } from "@/shared/components/ui/loader";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

interface SeccionDireccionesProps {
  tipo: TipoEntidad;
  entidadId: number | null;
}

const COD_ESTADO_ACTIVO = 1;
const COD_ESTADO_INACTIVO = 2;

export function SeccionDirecciones({ tipo, entidadId }: Readonly<SeccionDireccionesProps>) {
  const permisos = usePermisosCategoria("Direcciones");
  const byMoversHabilitado = useByMoversHabilitado(tipo);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [direccionEnEdicion, setDireccionEnEdicion] = useState<EntidadDireccion | null>(null);
  const [direccionAEliminar, setDireccionAEliminar] = useState<EntidadDireccion | null>(null);
  const [direccionKbAEliminar, setDireccionKbAEliminar] = useState<EntidadDireccionKb | null>(null);

  const { data: tipoMeta, isLoading: tipoMetaLoading } = useFetchCodTipo(tipo);
  const codTipo = tipoMeta?.codTipo ?? null;

  const {
    data: direcciones = [],
    isLoading: direccionesLoading,
    isFetching: direccionesFetching,
    refetch: refetchDirecciones,
  } = useFetchEntidadesDireccion(
    entidadId != null ? { entidad_id: entidadId, cod_tipo: codTipo } : {},
    { enabled: entidadId != null && codTipo != null },
  );
  const actualizar = useActualizarEntidadDireccion();
  const eliminar = useEliminarEntidadDireccion();

  const mostrarKb = tipo === TIPO_ENTIDAD.CLIENTE;
  const {
    data: direccionesKb = [],
    isLoading: direccionesKbLoading,
    isFetching: direccionesKbFetching,
    refetch: refetchDireccionesKb,
  } = useFetchEntidadDireccionesKb(entidadId != null ? { entidad_id: entidadId } : {}, {
    enabled: mostrarKb && entidadId != null,
  });
  const eliminarKb = useEliminarEntidadDireccionKb();

  const isLoading =
    tipoMetaLoading ||
    (codTipo != null && direccionesLoading) ||
    (mostrarKb && direccionesKbLoading);

  const abrirNueva = () => {
    setDireccionEnEdicion(null);
    setDialogOpen(true);
  };

  const abrirEdicion = (direccion: EntidadDireccion) => {
    setDireccionEnEdicion(direccion);
    setDialogOpen(true);
  };

  const confirmarEliminacionKb = async () => {
    if (!direccionKbAEliminar || entidadId == null) return;

    await eliminarKb.mutateAsync({
      entidad_id: entidadId,
      tipo_dire: direccionKbAEliminar.tipo,
      corre_dire: direccionKbAEliminar.correlativo,
    });
    setDireccionKbAEliminar(null);
  };

  const confirmarEliminacion = async () => {
    if (!direccionAEliminar || entidadId == null) return;
    await eliminar.mutateAsync({
      entidad_id: entidadId,
      entidaddireccion_id: direccionAEliminar.entidaddireccion_id,
    });
    setDireccionAEliminar(null);
  };

  const sincronizarDireccionByMovers = (direccion: Record<string, unknown>) => {
    if (!byMoversHabilitado || entidadId == null) return;
    const cambios = construirActualizacionDireccionByMovers(direccion);
    if (Object.keys(cambios).length === 0) return;
    void actualizarEntidadByMovers({ tipo, entidadId, cambios });
  };

  const columns: ColumnDef<EntidadDireccion>[] = [
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const direccion = row.original;
        const activo = Number(direccion.cod_estado) === COD_ESTADO_ACTIVO;
        const puedeCambiarEstado = activo ? permisos.puedeAnular : permisos.puedeEditar;
        return (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Editar"
              title="Editar"
              className="size-8"
              onClick={() => abrirEdicion(direccion)}
            >
              <Pencil className="size-3.5" />
            </Button>
            {puedeCambiarEstado && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={activo ? "Anular" : "Reactivar"}
                title={activo ? "Anular" : "Reactivar"}
                className="size-8"
                onClick={() => {
                  if (activo) {
                    actualizar.mutate({
                      entidad_id: entidadId,
                      entidaddireccion_id: direccion.entidaddireccion_id,
                      cod_tipo: direccion.cod_tipo,
                      cod_pais: direccion.cod_pais,
                      cod_depto: direccion.cod_depto,
                      cod_muni: direccion.cod_muni,
                      cod_distrito: direccion.cod_distrito,
                      entidaddireccion_direccion: direccion.direccion,
                      entidaddireccion_zona: direccion.entidaddireccion_zona,
                      entidaddireccion_km: direccion.entidaddireccion_km,
                      cod_estado: COD_ESTADO_INACTIVO,
                    });
                  } else {
                    actualizar.mutate({
                      entidad_id: entidadId,
                      entidaddireccion_id: direccion.entidaddireccion_id,
                      cod_tipo: direccion.cod_tipo,
                      cod_pais: direccion.cod_pais,
                      cod_depto: direccion.cod_depto,
                      cod_muni: direccion.cod_muni,
                      cod_distrito: direccion.cod_distrito,
                      entidaddireccion_direccion: direccion.direccion,
                      entidaddireccion_zona: direccion.entidaddireccion_zona,
                      entidaddireccion_km: direccion.entidaddireccion_km,
                      cod_estado: COD_ESTADO_ACTIVO,
                    });
                  }
                }}
              >
                {activo ? (
                  <Ban className="size-4 text-destructive" />
                ) : (
                  <Power className="size-3.5" />
                )}
              </Button>
            )}
            {permisos.puedeEliminar && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Eliminar"
                title="Eliminar"
                className="size-8"
                onClick={() => setDireccionAEliminar(direccion)}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            )}
          </div>
        );
      },
    },
    { accessorKey: "tipo_descripcion", header: "Tipo" },
    { accessorKey: "direccion", header: "Dirección" },
    { accessorKey: "nombre_pais", header: "País" },
    { accessorKey: "nombre_depto", header: "Departamento" },
    { accessorKey: "nombre_muni", header: "Municipio" },
    { accessorKey: "nombre_distrito", header: "Distrito" },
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

  const columnsKb: ColumnDef<EntidadDireccionKb>[] = [
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const direccion = row.original;
        return (
          <>
            {permisos.puedeEliminar && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Eliminar"
                title="Eliminar"
                className="size-8"
                onClick={() => setDireccionKbAEliminar(direccion)}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            )}
          </>
        );
      },
    },
    { accessorKey: "codigo", header: "Código" },
    { accessorKey: "tipo", header: "Tipo" },
    { accessorKey: "correlativo", header: "Correlativo" },
    { accessorKey: "direccion", header: "Dirección" },
  ];

  if (entidadId == null) {
    return (
      <p className="text-sm text-muted-foreground">
        Guarda primero la información básica de la entidad para gestionar sus direcciones.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  return (
    <div className="space-y-4">
      <DataTable
        data={direcciones}
        columns={columns}
        searchKeys={["direccion"]}
        searchPlaceholder="Buscando dirección..."
        onRefresh={() => void refetchDirecciones()}
        isRefreshing={direccionesFetching}
        extraActions={
          <Button size="sm" onClick={abrirNueva}>
            <Plus className="h-4 w-4" />
            Nueva dirección
          </Button>
        }
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dirección</DialogTitle>
          </DialogHeader>
          {dialogOpen && (
            <NuevaDireccionEntidad
              requiereDistritoSv={tipo === TIPO_ENTIDAD.CLIENTE}
              entidadId={entidadId}
              editMode={Boolean(direccionEnEdicion)}
              direccionId={direccionEnEdicion?.entidaddireccion_id ?? null}
              {...(direccionEnEdicion ? { tipo: direccionEnEdicion.cod_tipo } : {})}
              initialValues={
                direccionEnEdicion
                  ? {
                      cod_tipo: direccionEnEdicion.cod_tipo,
                      direccion: direccionEnEdicion.direccion,
                      entidaddireccion_zona: direccionEnEdicion.entidaddireccion_zona,
                      entidaddireccion_km: direccionEnEdicion.entidaddireccion_km,
                      cod_pais: direccionEnEdicion.cod_pais,
                      cod_depto: direccionEnEdicion.cod_depto,
                      cod_muni: direccionEnEdicion.cod_muni,
                      cod_distrito: direccionEnEdicion.cod_distrito,
                    }
                  : null
              }
              onSaved={sincronizarDireccionByMovers}
              reConsultar={() => setDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={direccionAEliminar !== null}
        onOpenChange={(open) => !open && setDireccionAEliminar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta dirección?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará {direccionAEliminar?.direccion}. Esta acción no se puede deshacer.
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
      <AlertDialog
        open={direccionKbAEliminar !== null}
        onOpenChange={(open) => !open && setDireccionKbAEliminar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta dirección KB?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará {direccionKbAEliminar?.direccion}. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={eliminarKb.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarEliminacionKb} disabled={eliminarKb.isPending}>
              {eliminarKb.isPending ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {mostrarKb && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Direcciones de Entidad KB</h4>
          <DataTable
            data={direccionesKb}
            columns={columnsKb}
            searchKeys={["direccion"]}
            searchPlaceholder="Buscando dirección..."
            onRefresh={() => void refetchDireccionesKb()}
            isRefreshing={direccionesKbFetching}
          />
        </div>
      )}
    </div>
  );
}
