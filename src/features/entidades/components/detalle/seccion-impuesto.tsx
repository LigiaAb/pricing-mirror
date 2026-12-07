"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { impuestosPais } from "@/features/catalogos";
import {
  useActualizarEntidadImpuesto,
  useEliminarEntidadImpuesto,
  useInsertarEntidadImpuesto,
} from "@/features/entidades/api/use-entidad-impuesto-mutations";
import {
  type EntidadImpuesto,
  useFetchEntidadImpuesto,
} from "@/features/entidades/api/use-fetch-entidad-impuesto";
import { useFetchEntidadPaises } from "@/features/entidades/api/use-fetch-entidad-paises";
import { usePermisosCategoria } from "@/features/shell";
import { DataTable } from "@/shared/components/data-table/data-table";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FormFieldConfig } from "@/shared/components/form/types";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { Loader } from "@/shared/components/ui/loader";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

interface SeccionImpuestoProps {
  tipo?: string;
  entidadId: number | null;
}

const COD_ESTADO_ACTIVO = 1;

const schema = z.object({
  cod_pais: z.string().min(1, "El país es requerido"),
  impuestopais_id: z.string().min(1, "El tipo de impuesto es requerido"),
});

export function SeccionImpuesto({ entidadId }: Readonly<SeccionImpuestoProps>) {
  const permisos = usePermisosCategoria("Impuesto");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [impuestoEnEdicion, setImpuestoEnEdicion] = useState<EntidadImpuesto | null>(null);
  const [paisSeleccionado, setPaisSeleccionado] = useState("");

  const {
    data: impuestos = [],
    isLoading,
    isFetching,
    refetch,
  } = useFetchEntidadImpuesto(entidadId != null ? { entidad_id: entidadId } : {}, {
    enabled: entidadId != null,
  });

  const { data: entidadPaises = [] } = useFetchEntidadPaises(
    entidadId != null ? { entidad_id: entidadId } : {},
    { enabled: entidadId != null },
  );
  const { data: impuestosPorPais = [] } = impuestosPais.useLista();

  const paisesOptions = useMemo(
    () => entidadPaises.map((p) => ({ value: String(p.cod_pais), label: p.nombre_pais })),
    [entidadPaises],
  );

  const impuestosOptions = useMemo(
    () =>
      impuestosPorPais
        .filter((i) => String(i.cod_pais) === paisSeleccionado)
        .map((i) => ({ value: String(i.cod_impuesto_pais), label: i.nom_impuesto })),
    [impuestosPorPais, paisSeleccionado],
  );

  const insertar = useInsertarEntidadImpuesto();
  const actualizar = useActualizarEntidadImpuesto();
  const eliminar = useEliminarEntidadImpuesto();

  const abrirNuevo = () => {
    setImpuestoEnEdicion(null);
    setPaisSeleccionado("");
    setDialogOpen(true);
  };

  const abrirEdicion = (impuesto: EntidadImpuesto) => {
    setImpuestoEnEdicion(impuesto);
    setPaisSeleccionado(String(impuesto.cod_pais));
    setDialogOpen(true);
  };

  const columns: ColumnDef<EntidadImpuesto>[] = [
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const impuesto = row.original;
        return (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Editar"
              title="Editar"
              className="size-8"
              onClick={() => abrirEdicion(impuesto)}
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
                    entidad_impuesto_id: impuesto.entidad_impuesto_id,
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
    { accessorKey: "nombre_pais", header: "País" },
    { accessorKey: "nom_impuesto", header: "Tipo de impuesto" },
    {
      accessorKey: "porcentaje_impuesto",
      header: "Porcentaje",
      cell: ({ getValue }) => {
        const valor = getValue();
        return valor == null ? "" : `${valor}%`;
      },
    },
    {
      accessorKey: "aplica",
      header: "Aplica",
      cell: ({ getValue }) => (
        <Badge variant={getValue() ? "outline" : "secondary"}>{getValue() ? "Sí" : "No"}</Badge>
      ),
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
        Guarda primero la información básica de la entidad para gestionar sus impuestos.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  const fields: FormFieldConfig[] = [
    {
      name: "cod_pais",
      label: "País",
      type: "select",
      required: true,
      options: paisesOptions,
      onChange: setPaisSeleccionado,
    },
    {
      name: "impuestopais_id",
      label: "Tipo de impuesto",
      type: "select",
      required: true,
      options: impuestosOptions,
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        data={impuestos}
        columns={columns}
        searchKeys={["nombre_pais"]}
        searchPlaceholder="Buscando país..."
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
        extraActions={
          <Button size="sm" onClick={abrirNuevo} disabled={paisesOptions.length === 0}>
            <Plus className="h-4 w-4" />
            Nuevo impuesto
          </Button>
        }
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{impuestoEnEdicion ? "Editar impuesto" : "Nuevo impuesto"}</DialogTitle>
          </DialogHeader>
          {dialogOpen && (
            <FormBuilder
              schema={schema}
              defaultValues={{
                cod_pais: impuestoEnEdicion ? String(impuestoEnEdicion.cod_pais) : "",
                impuestopais_id: impuestoEnEdicion ? String(impuestoEnEdicion.impuestopais_id) : "",
              }}
              fields={fields}
              onSubmit={async (values) => {
                const payload = {
                  entidad_id: entidadId,
                  impuestopais_id: Number(values.impuestopais_id),
                  aplica: true,
                  cod_estado: COD_ESTADO_ACTIVO,
                };
                if (impuestoEnEdicion) {
                  await actualizar.mutateAsync({
                    ...payload,
                    entidad_impuesto_id: impuestoEnEdicion.entidad_impuesto_id,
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
