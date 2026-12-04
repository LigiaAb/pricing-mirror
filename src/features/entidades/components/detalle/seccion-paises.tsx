"use client";

import { Ban, Eye, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { empresas as empresasCatalogo, paises as paisesCatalogo } from "@/features/catalogos";
import {
  useActualizarEntidadPais,
  useEliminarEntidadPais,
  useInsertarEntidadPais,
} from "@/features/entidades/api/use-entidad-paises-mutations";
import {
  type EntidadPais,
  useFetchEntidadPaises,
} from "@/features/entidades/api/use-fetch-entidad-paises";
import { EntidadPaisDetalle } from "@/features/entidades/components/detalle/entidad-pais-detalle";
import type { TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { usePermisosCategoria } from "@/features/shell";
import { DataTable } from "@/shared/components/data-table/data-table";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FormFieldConfig } from "@/shared/components/form/types";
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

interface SeccionPaisesProps {
  tipo?: TipoEntidad;
  entidadId: number | null;
}

const COD_ESTADO_ACTIVO = 1;
const COD_ESTADO_INACTIVO = 4;

const schema = z.object({
  cod_pais: z.string().min(1, "El país es requerido"),
});

export function SeccionPaises({ tipo, entidadId }: Readonly<SeccionPaisesProps>) {
  const permisos = usePermisosCategoria("Paises");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [paisSeleccionadoId, setPaisSeleccionadoId] = useState<number | null>(null);
  const [paisAEliminar, setPaisAEliminar] = useState<EntidadPais | null>(null);

  const {
    data: entidadPaises = [],
    isLoading,
    isFetching,
    refetch,
  } = useFetchEntidadPaises(entidadId != null ? { entidad_id: entidadId } : {}, {
    enabled: entidadId != null,
  });

  const { data: paises = [] } = paisesCatalogo.useLista();
  const { data: empresas = [] } = empresasCatalogo.useLista();

  const paisesOptions = useMemo(() => {
    const yaAsociados = new Set(entidadPaises.map((i) => i.cod_pais));
    return empresas
      .filter((e, index, self) => index === self.findIndex((o) => o.paisEmp === e.paisEmp))
      .map((e) => paises.find((p) => String(p.cod_pais) === String(e.paisEmp)))
      .filter(
        (p): p is NonNullable<typeof p> => Boolean(p) && !yaAsociados.has(Number(p?.cod_pais)),
      )
      .map((p) => ({ value: String(p.cod_pais), label: p.nombre_pais }));
  }, [empresas, paises, entidadPaises]);

  const insertar = useInsertarEntidadPais();
  const actualizar = useActualizarEntidadPais();
  const eliminar = useEliminarEntidadPais();

  const confirmarEliminacion = async () => {
    if (!paisAEliminar || entidadId == null) return;
    await eliminar.mutateAsync({
      entidad_id: entidadId,
      entidadpais_id: paisAEliminar.entidadpais_id,
      cod_pais: paisAEliminar.cod_pais,
      cod_estado: 11,
    });
    setPaisAEliminar(null);
  };

  const abrirNuevo = () => setDialogOpen(true);

  const columns: ColumnDef<EntidadPais>[] = [
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const item = row.original;
        const activo = Number(item.cod_estado) === COD_ESTADO_ACTIVO;
        return (
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Ver ${item.nombre_pais}`}
              title="Ver"
              className="size-8"
              onClick={() => setPaisSeleccionadoId(item.entidadpais_id)}
            >
              <Eye className="size-3.5" />
            </Button>
            {activo && permisos.puedeAnular && (
              // Sin "Reactivar": un país de pre-cliente reactivado así se saltaría
              // el proceso de estados (Ingresado → … → Finalizado).
              <Button
                variant="ghost"
                size="icon"
                aria-label="Anular"
                title="Anular"
                className="size-8"
                onClick={() =>
                  actualizar.mutate({
                    entidad_id: entidadId,
                    entidadpais_id: item.entidadpais_id,
                    cod_pais: item.cod_pais,
                    cod_estado: COD_ESTADO_INACTIVO,
                  })
                }
              >
                <Ban className="size-4 text-destructive" />
              </Button>
            )}
            {permisos.puedeEliminar && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Eliminar"
                title="Eliminar"
                className="size-8"
                onClick={() => setPaisAEliminar(item)}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            )}
          </div>
        );
      },
    },
    { accessorKey: "nombre_pais", header: "País" },
    {
      accessorKey: "cod_estado",
      header: "Estado",
      cell: ({ row }) => {
        const activo = Number(row.original.cod_estado) === COD_ESTADO_ACTIVO;
        // Los países de pre-cliente recorren estados de proceso (INGRESADO, PENDIENTE
        // VALIDACION…): se muestra la descripción del backend en vez de reducirlo a inactivo.
        return (
          <Badge variant={activo ? "outline" : "secondary"}>
            {row.original.estado_desc || (activo ? "Activo" : "Inactivo")}
          </Badge>
        );
      },
    },
  ];

  if (entidadId == null) {
    return (
      <p className="text-sm text-muted-foreground">
        Guarda primero la información básica de la entidad para gestionar sus países.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  // Se deriva de la lista para que el detalle refleje el estado tras cada cambio.
  const paisSeleccionado = entidadPaises.find((p) => p.entidadpais_id === paisSeleccionadoId);

  if (paisSeleccionado) {
    return (
      <EntidadPaisDetalle
        key={paisSeleccionado.entidadpais_id}
        tipo={tipo}
        entidadId={entidadId}
        pais={paisSeleccionado}
        onRegresar={() => setPaisSeleccionadoId(null)}
      />
    );
  }

  const fields: FormFieldConfig[] = [
    { name: "cod_pais", label: "País", type: "select", required: true, options: paisesOptions },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        data={entidadPaises}
        columns={columns}
        searchKeys={["nombre_pais"]}
        searchPlaceholder="Buscando país..."
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
        extraActions={
          <Button size="sm" onClick={abrirNuevo} disabled={paisesOptions.length === 0}>
            <Plus className="h-4 w-4" />
            Nuevo país
          </Button>
        }
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo país</DialogTitle>
          </DialogHeader>
          {dialogOpen && (
            <FormBuilder
              schema={schema}
              defaultValues={{ cod_pais: "" }}
              fields={fields}
              onSubmit={async (values) => {
                await insertar.mutateAsync({
                  entidad_id: entidadId,
                  cod_pais: Number(values.cod_pais),
                });
                setDialogOpen(false);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={paisAEliminar !== null}
        onOpenChange={(open) => !open && setPaisAEliminar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este país?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará la asociación con {paisAEliminar?.nombre_pais}. Esta acción no se puede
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
