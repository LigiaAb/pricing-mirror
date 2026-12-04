"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";
import {
  empresas as empresasCatalogo,
  paises as paisesCatalogo,
  tipos as tiposCatalogo,
} from "@/features/catalogos";
import {
  useActualizarEntidadNombre,
  useEliminarEntidadNombre,
  useInsertarEntidadNombre,
} from "@/features/entidades/api/use-entidad-nombres-mutations";
import { useFetchCodTipo } from "@/features/entidades/api/use-fetch-cod-tipo";
import {
  type EntidadNombre,
  useFetchEntidadNombres,
} from "@/features/entidades/api/use-fetch-entidad-nombres";
import type { TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { usePermisosCategoria } from "@/features/shell";
import { DataTable } from "@/shared/components/data-table/data-table";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FormFieldConfig } from "@/shared/components/form/types";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { Loader } from "@/shared/components/ui/loader";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

interface SeccionNombresProps {
  tipo: TipoEntidad;
  entidadId: number | null;
}

const COD_ESTADO_ACTIVO = 1;
const TIPO_TABLA_NOMBRES = "ENTIDAD_NOMBRE";

const schema = z.object({
  entidadnombre_nombre: z.string().min(1, "El nombre es requerido"),
  cod_pais: z.string().min(1, "El país es requerido"),
  cod_tipo: z.string().min(1, "El tipo es requerido"),
});

export function SeccionNombres({ tipo, entidadId }: Readonly<SeccionNombresProps>) {
  const permisos = usePermisosCategoria("Nombres");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [nombreEnEdicion, setNombreEnEdicion] = useState<EntidadNombre | null>(null);

  const { data: tipoMeta, isLoading: tipoMetaLoading } = useFetchCodTipo(tipo);
  const codTipoEntidad = tipoMeta?.codTipo ?? null;

  const {
    data: nombres = [],
    isLoading: nombresLoading,
    isFetching: nombresFetching,
    refetch: refetchNombres,
  } = useFetchEntidadNombres(
    entidadId != null ? { entidad_id: entidadId, cod_tipo: codTipoEntidad } : {},
    { enabled: entidadId != null && codTipoEntidad != null },
  );
  const isLoading = tipoMetaLoading || (codTipoEntidad != null && nombresLoading);

  const { data: paises = [] } = paisesCatalogo.useLista();
  const { data: empresas = [] } = empresasCatalogo.useLista();
  const { data: tiposData = [] } = tiposCatalogo.useLista();

  const paisesOptions = useMemo(
    () =>
      empresas
        .filter((e, index, self) => index === self.findIndex((o) => o.paisEmp === e.paisEmp))
        .map((e) => paises.find((p) => String(p.cod_pais) === String(e.paisEmp)))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map((p) => ({ value: String(p.cod_pais), label: p.nombre_pais })),
    [empresas, paises],
  );

  const tiposOptions = useMemo(
    () =>
      tiposData
        .filter((t) => t.tipoTabla === TIPO_TABLA_NOMBRES)
        .map((t) => ({ value: String(t.codTipo), label: t.nomTipo })),
    [tiposData],
  );

  const insertar = useInsertarEntidadNombre();
  const actualizar = useActualizarEntidadNombre();
  const eliminar = useEliminarEntidadNombre();

  const abrirNueva = () => {
    setNombreEnEdicion(null);
    setDialogOpen(true);
  };

  const abrirEdicion = (nombre: EntidadNombre) => {
    setNombreEnEdicion(nombre);
    setDialogOpen(true);
  };

  const columns: ColumnDef<EntidadNombre>[] = [
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const nombre = row.original;
        return (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Editar"
              title="Editar"
              className="size-8"
              onClick={() => abrirEdicion(nombre)}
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
                onClick={() =>
                  eliminar.mutate({
                    entidad_id: entidadId,
                    entidadnombre_id: nombre.entidadnombre_id,
                  })
                }
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            )}
          </div>
        );
      },
    },
    { accessorKey: "entidadnombre_nombre", header: "Nombre" },
    { accessorKey: "nombre_pais", header: "País" },
    { accessorKey: "tipo_descripcion", header: "Tipo" },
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
        Guarda primero la información básica de la entidad para gestionar sus nombres.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  const fields: FormFieldConfig[] = [
    { name: "entidadnombre_nombre", label: "Nombre", type: "text", required: true },
    { name: "cod_pais", label: "País", type: "select", required: true, options: paisesOptions },
    { name: "cod_tipo", label: "Tipo", type: "select", required: true, options: tiposOptions },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        data={nombres}
        columns={columns}
        searchKeys={["entidadnombre_nombre"]}
        searchPlaceholder="Buscando nombre..."
        onRefresh={() => void refetchNombres()}
        isRefreshing={nombresFetching}
        extraActions={
          <Button size="sm" onClick={abrirNueva}>
            <Plus className="h-4 w-4" />
            Nuevo nombre
          </Button>
        }
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{nombreEnEdicion ? "Editar nombre" : "Nuevo nombre"}</DialogTitle>
          </DialogHeader>
          {dialogOpen && (
            <FormBuilder
              schema={schema}
              defaultValues={{
                entidadnombre_nombre: nombreEnEdicion?.entidadnombre_nombre ?? "",
                cod_pais: nombreEnEdicion ? String(nombreEnEdicion.cod_pais) : "",
                cod_tipo: nombreEnEdicion ? String(nombreEnEdicion.cod_tipo) : "",
              }}
              fields={fields}
              onSubmit={async (values) => {
                const payload = {
                  entidad_id: entidadId,
                  entidadnombre_nombre: values.entidadnombre_nombre,
                  cod_pais: Number(values.cod_pais),
                  cod_tipo: Number(values.cod_tipo),
                  cod_estado: COD_ESTADO_ACTIVO,
                };
                if (nombreEnEdicion) {
                  await actualizar.mutateAsync({
                    ...payload,
                    entidadnombre_id: nombreEnEdicion.entidadnombre_id,
                  });
                } else {
                  await insertar.mutateAsync(payload);
                }
                setDialogOpen(false);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
