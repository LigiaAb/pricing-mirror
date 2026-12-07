"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { centrosCosto, empresas, monedas, tipos } from "@/features/catalogos";
import {
  useActualizarEntidadCredito,
  useEliminarEntidadCredito,
  useInsertarEntidadCredito,
} from "@/features/entidades/api/use-entidad-credito-mutations";
import {
  type EntidadCredito,
  useFetchEntidadCredito,
} from "@/features/entidades/api/use-fetch-entidad-credito";
import { usePermisosCategoria } from "@/features/shell";
import { DataTable } from "@/shared/components/data-table/data-table";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FormFieldConfig } from "@/shared/components/form/types";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { Loader } from "@/shared/components/ui/loader";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

interface SeccionCreditoProps {
  tipo?: string;
  entidadId: number | null;
}

const COD_ESTADO_ACTIVO = 1;

const schema = z
  .object({
    cod_moneda: z.string().min(1, "La moneda es requerida"),
    cod_emp: z.string().min(1, "La empresa es requerida"),
    cod_cc: z.string().min(1, "El centro de costo es requerido"),
    entidadcredito_fecha_inicio: z.string().min(1, "La fecha de inicio es requerida"),
    entidadcredito_fecha_fin: z.string().min(1, "La fecha de fin es requerida"),
    entidadcredito_dias_credito: z.string().min(1, "Los días de crédito son requeridos"),
    cod_tipo: z.string().min(1, "El tipo es requerido"),
  })
  .refine((v) => v.entidadcredito_fecha_fin >= v.entidadcredito_fecha_inicio, {
    message: "La fecha de fin no puede ser anterior a la fecha de inicio",
    path: ["entidadcredito_fecha_fin"],
  });

export function SeccionCredito({ entidadId }: Readonly<SeccionCreditoProps>) {
  const permisos = usePermisosCategoria("Crédito");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creditoEnEdicion, setCreditoEnEdicion] = useState<EntidadCredito | null>(null);
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState("");

  const {
    data: creditos = [],
    isLoading,
    isFetching,
    refetch,
  } = useFetchEntidadCredito(entidadId != null ? { entidad_id: entidadId } : {}, {
    enabled: entidadId != null,
  });

  const { data: monedasData = [] } = monedas.useLista();
  const { data: empresasData = [] } = empresas.useLista();
  const { data: centrosCostoData = [] } = centrosCosto.useLista();
  const { data: tiposData = [] } = tipos.useLista();

  const monedasOptions = useMemo(
    () => monedasData.map((m) => ({ value: String(m.cod_moneda), label: m.nom_moneda })),
    [monedasData],
  );
  const empresasOptions = useMemo(
    () => empresasData.map((e) => ({ value: String(e.cod_empresa), label: e.nombre_emp })),
    [empresasData],
  );
  const tiposOptions = useMemo(
    () => tiposData.map((t) => ({ value: String(t.codTipo), label: t.nomTipo })),
    [tiposData],
  );
  const centrosCostoOptions = useMemo(
    () =>
      centrosCostoData
        .filter((cc) => String(cc.codEmpresaCc) === empresaSeleccionada)
        .map((cc) => ({ value: String(cc.codCc), label: cc.nombreCc })),
    [centrosCostoData, empresaSeleccionada],
  );

  const insertar = useInsertarEntidadCredito();
  const actualizar = useActualizarEntidadCredito();
  const eliminar = useEliminarEntidadCredito();

  const abrirNuevo = () => {
    setCreditoEnEdicion(null);
    setEmpresaSeleccionada("");
    setDialogOpen(true);
  };

  const abrirEdicion = (credito: EntidadCredito) => {
    setCreditoEnEdicion(credito);
    setEmpresaSeleccionada(String(credito.cod_emp));
    setDialogOpen(true);
  };

  const columns: ColumnDef<EntidadCredito>[] = [
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const credito = row.original;
        return (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Editar"
              title="Editar"
              className="size-8"
              onClick={() => abrirEdicion(credito)}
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
                    entidadcredito_id: credito.entidadcredito_id,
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
    { accessorKey: "nom_moneda", header: "Moneda" },
    { accessorKey: "nombre_emp", header: "Empresa" },
    { accessorKey: "nombre_cc", header: "Centro de costo" },
    { accessorKey: "entidadcredito_fecha_inicio", header: "Fecha inicio" },
    { accessorKey: "entidadcredito_fecha_fin", header: "Fecha fin" },
    { accessorKey: "entidadcredito_dias_credito", header: "Días" },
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
        Guarda primero la información básica de la entidad para gestionar su crédito.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  const fields: FormFieldConfig[] = [
    {
      name: "cod_moneda",
      label: "Moneda",
      type: "select",
      required: true,
      options: monedasOptions,
    },
    {
      name: "cod_emp",
      label: "Empresa",
      type: "select",
      required: true,
      options: empresasOptions,
      onChange: setEmpresaSeleccionada,
      resetOnChange: ["cod_cc"],
    },
    {
      name: "cod_cc",
      label: "Centro de costo",
      type: "select",
      required: true,
      disabled: !empresaSeleccionada,
      placeholder: empresaSeleccionada
        ? "Seleccione un centro de costo..."
        : "Seleccione una empresa primero",
      options: centrosCostoOptions,
    },
    {
      name: "entidadcredito_fecha_inicio",
      label: "Fecha de inicio",
      type: "date",
      required: true,
    },
    { name: "entidadcredito_fecha_fin", label: "Fecha de fin", type: "date", required: true },
    {
      name: "entidadcredito_dias_credito",
      label: "Días de crédito",
      type: "number",
      required: true,
      min: 1,
    },
    { name: "cod_tipo", label: "Tipo", type: "select", required: true, options: tiposOptions },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        data={creditos}
        columns={columns}
        searchKeys={["nombre_emp"]}
        searchPlaceholder="Buscando empresa..."
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
        extraActions={
          <Button size="sm" onClick={abrirNuevo}>
            <Plus className="h-4 w-4" />
            Nuevo crédito
          </Button>
        }
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{creditoEnEdicion ? "Editar crédito" : "Nuevo crédito"}</DialogTitle>
          </DialogHeader>
          {dialogOpen && (
            <FormBuilder
              schema={schema}
              defaultValues={{
                cod_moneda: creditoEnEdicion ? String(creditoEnEdicion.cod_moneda) : "",
                cod_emp: creditoEnEdicion ? String(creditoEnEdicion.cod_emp) : "",
                cod_cc: creditoEnEdicion ? String(creditoEnEdicion.cod_cc) : "",
                entidadcredito_fecha_inicio: creditoEnEdicion?.entidadcredito_fecha_inicio ?? "",
                entidadcredito_fecha_fin: creditoEnEdicion?.entidadcredito_fecha_fin ?? "",
                entidadcredito_dias_credito: creditoEnEdicion
                  ? String(creditoEnEdicion.entidadcredito_dias_credito)
                  : "",
                cod_tipo: creditoEnEdicion ? String(creditoEnEdicion.cod_tipo) : "",
              }}
              fields={fields}
              onSubmit={async (values) => {
                const payload = {
                  entidad_id: entidadId,
                  cod_moneda: Number(values.cod_moneda),
                  cod_emp: Number(values.cod_emp),
                  cod_cc: Number(values.cod_cc),
                  entidadcredito_fecha_inicio: values.entidadcredito_fecha_inicio,
                  entidadcredito_fecha_fin: values.entidadcredito_fecha_fin,
                  entidadcredito_dias_credito: Number(values.entidadcredito_dias_credito),
                  cod_tipo: Number(values.cod_tipo),
                  cod_estado: COD_ESTADO_ACTIVO,
                };
                if (creditoEnEdicion) {
                  await actualizar.mutateAsync({
                    ...payload,
                    entidadcredito_id: creditoEnEdicion.entidadcredito_id,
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
