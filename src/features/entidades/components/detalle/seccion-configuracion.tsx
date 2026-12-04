"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import {
  centrosCosto as centrosCostoCatalogo,
  configuracion as configuracionCatalogo,
  empresas,
  monedas as monedasCatalogo,
  paises,
} from "@/features/catalogos";
import {
  CONFIGURACION_MONEDA_FEL,
  useActualizarEntidadConfiguracion,
  useEliminarEntidadConfiguracion,
  useInsertarEntidadConfiguracion,
} from "@/features/entidades/api/use-entidad-configuracion-mutations";
import {
  type EntidadConfiguracion,
  useFetchEntidadConfiguracion,
} from "@/features/entidades/api/use-fetch-entidad-configuracion";
import { usePermisosCategoria } from "@/features/shell";
import { DataTable } from "@/shared/components/data-table/data-table";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FormFieldConfig } from "@/shared/components/form/types";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { Loader } from "@/shared/components/ui/loader";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

interface SeccionConfiguracionProps {
  tipo?: string;
  entidadId: number | null;
}

const COD_ESTADO_ACTIVO = 1;

const schema = z
  .object({
    configuracion_id: z.string().min(1, "La configuración es requerida"),
    cod_pais: z.string().optional(),
    empresa_id: z.string().optional(),
    cencos_id: z.string().optional(),
    moneda_id: z.string().optional(),
    entidadconfiguracion_valor: z.string().min(1, "El valor es requerido"),
  })
  .superRefine((values, ctx) => {
    if (!requiereCencosMoneda(values.configuracion_id)) return;
    if (!values.cencos_id) {
      ctx.addIssue({
        code: "custom",
        path: ["cencos_id"],
        message: "El centro de costo es requerido",
      });
    }
    if (!values.empresa_id) {
      ctx.addIssue({ code: "custom", path: ["empresa_id"], message: "La empresa es requerida" });
    }
    if (!values.moneda_id) {
      ctx.addIssue({ code: "custom", path: ["moneda_id"], message: "La moneda es requerida" });
    }
  });

/** El centro de costo y la moneda solo aplican a la configuración de moneda FEL. */
function requiereCencosMoneda(configuracionId: string | number | null | undefined) {
  return Number(configuracionId) === CONFIGURACION_MONEDA_FEL;
}

export function SeccionConfiguracion({ entidadId }: Readonly<SeccionConfiguracionProps>) {
  const permisos = usePermisosCategoria("Configuracion");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [configuracionEnEdicion, setConfiguracionEnEdicion] = useState<EntidadConfiguracion | null>(
    null,
  );
  const [configuracionIdSeleccionada, setConfiguracionIdSeleccionada] = useState("");
  const [paisSeleccionado, setPaisSeleccionado] = useState("");
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState("");

  const {
    data: configuraciones = [],
    isLoading,
    isFetching,
    refetch,
  } = useFetchEntidadConfiguracion(entidadId != null ? { entidad_id: entidadId } : {}, {
    enabled: entidadId != null,
  });

  const { data: configuracionesCatalogo = [] } = configuracionCatalogo.useLista();
  const { data: paisesData = [] } = paises.useLista();
  const { data: empresasData = [] } = empresas.useLista();
  const { data: centrosCostoData = [] } = centrosCostoCatalogo.useLista();
  const { data: monedasData = [] } = monedasCatalogo.useLista();
  /** Para moneda FEL el backend filtra los centros de costo principales con `cod_principal`. */
  const { data: centrosCostoPrincipalesFel = [] } = centrosCostoCatalogo.useLista(
    { cod_principal: 1 },
    { enabled: requiereCencosMoneda(configuracionIdSeleccionada) },
  );

  const insertar = useInsertarEntidadConfiguracion();
  const actualizar = useActualizarEntidadConfiguracion();
  const eliminar = useEliminarEntidadConfiguracion();

  const abrirNueva = () => {
    setConfiguracionEnEdicion(null);
    setConfiguracionIdSeleccionada("");
    setPaisSeleccionado("");
    setEmpresaSeleccionada("");
    setDialogOpen(true);
  };

  const abrirEdicion = (config: EntidadConfiguracion) => {
    setConfiguracionEnEdicion(config);
    setConfiguracionIdSeleccionada(String(config.configuracionId ?? ""));
    setPaisSeleccionado(String(config.codPais ?? ""));
    setEmpresaSeleccionada(
      String(
        centrosCostoData.find(
          (centroCosto) => String(centroCosto.codCc) === String(config.cencosId),
        )?.codEmpresaCc ?? "",
      ),
    );
    setDialogOpen(true);
  };

  const nombreCentroCosto = (codCc: string | number) =>
    centrosCostoData.find((c) => String(c.codCc) === String(codCc))?.nombreCc ?? "";

  const nombreMoneda = (codMoneda: string | number) =>
    monedasData.find((m) => String(m.cod_moneda) === String(codMoneda))?.nom_moneda ?? "";

  const empresasPorPais = empresasData.filter(
    (empresa) => String(empresa.paisEmp) === paisSeleccionado,
  );
  const centrosCostoPorEmpresaYPais = centrosCostoPrincipalesFel.filter((centroCosto) =>
    empresasPorPais.some(
      (empresa) =>
        String(empresa.cod_empresa) === empresaSeleccionada &&
        String(centroCosto.codEmpresaCc) === empresaSeleccionada,
    ),
  );

  const columns: ColumnDef<EntidadConfiguracion>[] = [
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const config = row.original;
        return (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Editar"
              title="Editar"
              className="size-8"
              onClick={() => abrirEdicion(config)}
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
                    entidadconfiguracion_id: config.entidadconfiguracionId,
                    configuracion_id: config.configuracionId,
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
    { accessorKey: "configuracionDescripcion", header: "Configuración" },
    { accessorKey: "nombrePais", header: "País" },
    {
      accessorKey: "cencosId",
      header: "Centro Costo",
      cell: ({ getValue }) => nombreCentroCosto(getValue() as string | number),
    },
    {
      accessorKey: "monedaId",
      header: "Moneda",
      cell: ({ getValue }) => nombreMoneda(getValue() as string | number),
    },
    { accessorKey: "valor", header: "Valor" },
    {
      accessorKey: "codEstado",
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
        Guarda primero la información básica de la entidad para gestionar su configuración.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  const fields: FormFieldConfig[] = [
    {
      name: "configuracion_id",
      label: "Configuración",
      type: "select",
      required: true,
      portalled: false,
      options: configuracionesCatalogo.map((c) => ({
        value: String(c.configuracion_id),
        label: c.configuracion_descripcion,
      })),
      onChange: (val) => setConfiguracionIdSeleccionada(val),
    },
    {
      name: "cod_pais",
      label: "País",
      type: "select",
      portalled: false,
      options: paisesData.map((p) => ({ value: String(p.cod_pais), label: p.nombre_pais })),
      onChange: setPaisSeleccionado,
      resetOnChange: ["empresa_id", "cencos_id"],
    },
    ...(requiereCencosMoneda(configuracionIdSeleccionada)
      ? ([
          {
            name: "empresa_id",
            label: "Empresa",
            type: "select",
            required: true,
            portalled: false,
            options: empresasPorPais.map((empresa) => ({
              value: String(empresa.cod_empresa),
              label: empresa.nombre_emp,
            })),
            onChange: setEmpresaSeleccionada,
            resetOnChange: ["cencos_id"],
          },
          {
            name: "cencos_id",
            label: "Centro Costo",
            type: "select",
            required: true,
            portalled: false,
            options: centrosCostoPorEmpresaYPais.map((c) => ({
              value: String(c.codCc),
              label: c.nombreCc,
            })),
          },
          {
            name: "moneda_id",
            label: "Moneda",
            type: "select",
            required: true,
            portalled: false,
            options: monedasData.map((m) => ({
              value: String(m.cod_moneda),
              label: m.nom_moneda,
            })),
          },
        ] satisfies FormFieldConfig[])
      : []),
    {
      name: "entidadconfiguracion_valor",
      label: "Valor",
      type: "text",
      required: true,
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        data={configuraciones}
        columns={columns}
        searchKeys={["configuracionDescripcion"]}
        searchPlaceholder="Buscando configuración..."
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
        extraActions={
          <Button size="sm" onClick={abrirNueva}>
            <Plus className="h-4 w-4" />
            Nueva configuración
          </Button>
        }
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {configuracionEnEdicion ? "Editar configuración" : "Nueva configuración"}
            </DialogTitle>
          </DialogHeader>
          {dialogOpen && (
            <FormBuilder
              schema={schema}
              defaultValues={{
                configuracion_id: configuracionEnEdicion
                  ? String(configuracionEnEdicion.configuracionId)
                  : "",
                cod_pais: configuracionEnEdicion
                  ? String(configuracionEnEdicion.codPais ?? "")
                  : "",
                empresa_id: "",
                cencos_id: configuracionEnEdicion
                  ? String(configuracionEnEdicion.cencosId ?? "")
                  : "",
                moneda_id: configuracionEnEdicion
                  ? String(configuracionEnEdicion.monedaId ?? "")
                  : "",
                entidadconfiguracion_valor: configuracionEnEdicion
                  ? String(configuracionEnEdicion.valor ?? "")
                  : "",
              }}
              fields={fields}
              onSubmit={async (values) => {
                const aplicaCencosMoneda = requiereCencosMoneda(values.configuracion_id as string);
                const payload = {
                  entidad_id: entidadId,
                  configuracion_id: Number(values.configuracion_id),
                  cod_pais: values.cod_pais ? Number(values.cod_pais) : null,
                  cencos_id:
                    aplicaCencosMoneda && values.cencos_id ? Number(values.cencos_id) : null,
                  moneda_id:
                    aplicaCencosMoneda && values.moneda_id ? Number(values.moneda_id) : null,
                  entidadconfiguracion_valor: values.entidadconfiguracion_valor,
                  cod_estado: COD_ESTADO_ACTIVO,
                };
                if (configuracionEnEdicion) {
                  await actualizar.mutateAsync({
                    ...payload,
                    entidadconfiguracion_id: configuracionEnEdicion.entidadconfiguracionId,
                  });
                } else {
                  await insertar.mutateAsync({
                    ...payload,
                    ...(aplicaCencosMoneda && values.empresa_id
                      ? { empresa_id: Number(values.empresa_id) }
                      : {}),
                  });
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
