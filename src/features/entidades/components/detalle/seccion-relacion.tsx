"use client";

import { Ban, Plus, Power, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { tipos } from "@/features/catalogos";
import {
  useActualizarEntidadRelacion,
  useEliminarEntidadRelacion,
} from "@/features/entidades/api/use-entidad-relaciones-mutations";
import { useFetchEntidadRelaciones } from "@/features/entidades/api/use-fetch-entidad-relaciones";
import { NuevaRelacionEntidad } from "@/features/entidades/components/nueva-relacion-entidad";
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
import { formatearFechaHora } from "@/shared/lib/date";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

interface SeccionRelacionProps {
  tipo?: string;
  entidadId: number | null;
}

const COD_ESTADO_ACTIVO = 1;
const COD_ESTADO_INACTIVO = 4;

interface FilaRelacion {
  codEntidadrelacion: number;
  entidadRelacionadaNombre: string;
  entidadRelacionadaTipo: string;
  tipoRelacion: string;
  fechaInicial: string | null;
  codEstado: number;
  original: Record<string, unknown>;
}

export function SeccionRelacion({ entidadId }: Readonly<SeccionRelacionProps>) {
  const permisos = usePermisosCategoria("Relacion");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [relacionAEliminar, setRelacionAEliminar] = useState<FilaRelacion | null>(null);
  const {
    data: relaciones = [],
    isLoading,
    isFetching,
    refetch,
  } = useFetchEntidadRelaciones(entidadId != null ? { entidad_id: entidadId } : {}, {
    enabled: entidadId != null,
  });
  const { data: tiposData = [] } = tipos.useLista();
  const actualizar = useActualizarEntidadRelacion();
  const eliminar = useEliminarEntidadRelacion();

  const confirmarEliminacion = async () => {
    if (!relacionAEliminar || entidadId == null) return;
    await eliminar.mutateAsync({
      entidad_id: entidadId,
      cod_entidadrelacion: relacionAEliminar.codEntidadrelacion,
    });
    setRelacionAEliminar(null);
  };

  const tiposRelacionMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const t of tiposData) {
      if (t.tipoTabla === "ENTIDAD_RELACION") map.set(Number(t.codTipo), t.nomTipo);
    }
    return map;
  }, [tiposData]);

  const filas: FilaRelacion[] = useMemo(
    () =>
      relaciones.map((rel) => {
        const esPrimero = Number(rel.entidad_id_1) === Number(entidadId);
        return {
          codEntidadrelacion: rel.cod_entidadrelacion,
          entidadRelacionadaNombre: esPrimero ? rel.entidad_nombre_2 : rel.entidad_nombre_1,
          entidadRelacionadaTipo: esPrimero ? rel.tipo_descripcion_e2 : rel.tipo_descripcion_e1,
          tipoRelacion: tiposRelacionMap.get(Number(rel.cod_tipo)) ?? String(rel.cod_tipo),
          fechaInicial: rel.fecha_inicial,
          codEstado: rel.cod_estado,
          original: rel as unknown as Record<string, unknown>,
        };
      }),
    [relaciones, entidadId, tiposRelacionMap],
  );

  const columns: ColumnDef<FilaRelacion>[] = useMemo(
    () => [
      {
        id: "acciones",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const activo = Number(row.original.codEstado) === COD_ESTADO_ACTIVO;
          const puedeCambiarEstado = activo ? permisos.puedeAnular : permisos.puedeEditar;
          return (
            <>
              {puedeCambiarEstado && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={activo ? "Anular" : "Reactivar"}
                  title={activo ? "Anular" : "Reactivar"}
                  className="size-8"
                  onClick={() =>
                    actualizar.mutate({
                      ...row.original.original,
                      cod_estado: activo ? COD_ESTADO_INACTIVO : COD_ESTADO_ACTIVO,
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
              {permisos.puedeEliminar && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Eliminar relación"
                  title="Eliminar relación"
                  className="size-8"
                  onClick={() => setRelacionAEliminar(row.original)}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              )}
            </>
          );
        },
      },
      { accessorKey: "entidadRelacionadaNombre", header: "Entidad" },
      { accessorKey: "entidadRelacionadaTipo", header: "Tipo" },
      { accessorKey: "tipoRelacion", header: "Relación" },
      {
        accessorKey: "fechaInicial",
        header: "Fecha inicial",
        cell: ({ getValue }) => formatearFechaHora(getValue() as string | null),
      },
      {
        accessorKey: "codEstado",
        header: "Estado",
        cell: ({ getValue }) => {
          const activo = Number(getValue()) === COD_ESTADO_ACTIVO;
          return (
            <Badge variant={activo ? "outline" : "secondary"}>
              {activo ? "Activo" : "Inactivo"}
            </Badge>
          );
        },
      },
    ],
    [actualizar, permisos.puedeAnular, permisos.puedeEditar, permisos.puedeEliminar],
  );

  if (entidadId == null) {
    return (
      <p className="text-sm text-muted-foreground">
        Guarda primero la información básica de la entidad para gestionar sus relaciones.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  return (
    <div className="space-y-4">
      <DataTable
        data={filas}
        columns={columns}
        searchKeys={["entidadRelacionadaNombre"]}
        searchPlaceholder="Buscando entidad relacionada..."
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
        extraActions={
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            Nueva relación
          </Button>
        }
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva relación</DialogTitle>
          </DialogHeader>
          {dialogOpen && (
            <NuevaRelacionEntidad entidadId={entidadId} onSubmit={() => setDialogOpen(false)} />
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={relacionAEliminar !== null}
        onOpenChange={(open) => !open && setRelacionAEliminar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta relación?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará la relación con {relacionAEliminar?.entidadRelacionadaNombre}. Esta
              acción no se puede deshacer.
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
