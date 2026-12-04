"use client";

import { Briefcase, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { centrosCosto, empresas, puestos, tipos } from "@/features/catalogos";
import {
  type UsuarioXClienteRol,
  useFetchEntidadUsuario,
} from "@/features/entidades/api/use-entidad-usuario";
import { useInsertarEntidadUsuario } from "@/features/entidades/api/use-entidad-usuario-mutations";
import { useInsertarUsuarioPuestoCliente } from "@/features/entidades/api/use-entidad-usuario-puesto-mutations";
import type { TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { DataTable } from "@/shared/components/data-table/data-table";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FormFieldConfig } from "@/shared/components/form/types";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { Loader } from "@/shared/components/ui/loader";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/shared/components/ui/sheet";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

interface SeccionUsuarioProps {
  tipo?: TipoEntidad;
  entidadId: number | null;
}

const schema = z.object({
  tipo_id: z.string().min(1, "El tipo es requerido"),
  empresa_id: z.string().min(1, "La empresa es requerida"),
  cencos_id: z.string().min(1, "El departamento es requerido"),
  correo: z.string().min(1, "El correo es requerido").email("Correo inválido"),
  contrasena: z.string().min(6, "Mínimo 6 caracteres"),
});

const puestoSchema = z.object({
  cod_puesto: z.string().min(1, "El puesto es requerido"),
});

export function SeccionUsuario({ entidadId }: Readonly<SeccionUsuarioProps>) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState("");
  const [usuarioParaPuesto, setUsuarioParaPuesto] = useState<UsuarioXClienteRol | null>(null);

  const {
    data: usuarios = [],
    isLoading: usuariosLoading,
    isFetching: usuariosFetching,
    refetch: refetchUsuarios,
  } = useFetchEntidadUsuario(entidadId != null ? { entidad_id: entidadId } : {}, {
    enabled: entidadId != null,
  });

  const { data: tiposUsuario = [], isLoading: tiposLoading } = tipos.useLista({
    tipo_tabla: "ENTIDAD_USUARIO",
  });
  const { data: empresasData = [], isLoading: empresasLoading } = empresas.useLista();
  const { data: centrosCostoData = [], isLoading: centrosCostoLoading } = centrosCosto.useLista();
  const { data: puestosData = [] } = puestos.useLista({ cod_estado: 1 });

  const isLoading = usuariosLoading || tiposLoading || empresasLoading || centrosCostoLoading;

  const insertar = useInsertarEntidadUsuario();
  const insertarPuesto = useInsertarUsuarioPuestoCliente();

  const centrosCostoPorEmpresa = centrosCostoData.filter(
    (c) => String(c.codEmpresaCc) === empresaSeleccionada,
  );

  const abrirNuevo = () => {
    setEmpresaSeleccionada("");
    setDialogOpen(true);
  };

  const columns: ColumnDef<UsuarioXClienteRol>[] = useMemo(
    () => [
      {
        id: "acciones",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Seleccionar puesto"
            title="Seleccionar puesto"
            className="size-8"
            onClick={() => setUsuarioParaPuesto(row.original)}
          >
            <Briefcase className="size-3.5" />
          </Button>
        ),
      },
      {
        id: "tipo",
        header: "Tipo",
        accessorFn: (row) =>
          tiposUsuario.find((t) => String(t.value) === String(row.tipo_id))?.label ?? "",
      },
      {
        id: "empresa",
        header: "Empresa",
        accessorFn: (row) =>
          empresasData.find((e) => String(e.cod_empresa) === String(row.empresa_id))?.nombre_emp ??
          "",
      },
      {
        id: "centroCosto",
        header: "Departamento",
        accessorFn: (row) =>
          centrosCostoData.find((c) => String(c.codCc) === String(row.cencos_id))?.nombreCc ?? "",
      },
      { accessorKey: "contrasena", header: "Contraseña" },
      { accessorKey: "correo", header: "Correo" },
      { accessorKey: "rol_desc", header: "Rol" },
    ],
    [tiposUsuario, empresasData, centrosCostoData],
  );

  const puestoFields: FormFieldConfig[] = [
    {
      name: "cod_puesto",
      label: "Puesto",
      type: "select",
      required: true,
      portalled: false,
      options: puestosData.map((p) => ({ value: String(p.codPuesto), label: p.puestoDesc })),
    },
  ];

  const fields: FormFieldConfig[] = [
    {
      name: "tipo_id",
      label: "Tipo",
      type: "select",
      required: true,
      portalled: false,
      options: tiposUsuario.map((t) => ({ value: String(t.value), label: t.label })),
    },
    {
      name: "empresa_id",
      label: "Empresa",
      type: "select",
      required: true,
      portalled: false,
      options: empresasData.map((e) => ({ value: String(e.cod_empresa), label: e.nombre_emp })),
      onChange: setEmpresaSeleccionada,
      resetOnChange: ["cencos_id"],
    },
    {
      name: "cencos_id",
      label: "Departamento",
      type: "select",
      required: true,
      portalled: false,
      options: centrosCostoPorEmpresa.map((c) => ({ value: String(c.codCc), label: c.nombreCc })),
    },
    {
      name: "correo",
      label: "Correo",
      type: "email",
      required: true,
      placeholder: "correo@ejemplo.com",
    },
    {
      name: "contrasena",
      label: "Contraseña",
      type: "password",
      required: true,
    },
  ];

  if (entidadId == null) {
    return (
      <p className="text-sm text-muted-foreground">
        Guarda primero la información básica de la entidad para gestionar sus usuarios.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  return (
    <div className="space-y-4">
      <DataTable
        data={usuarios}
        columns={columns}
        searchKeys={["correo"]}
        searchPlaceholder="Buscando usuario..."
        onRefresh={() => void refetchUsuarios()}
        isRefreshing={usuariosFetching}
        emptyMessage="Sin usuarios registrados."
        extraActions={
          <Button size="sm" onClick={abrirNuevo}>
            <Plus className="h-4 w-4" />
            Nuevo usuario
          </Button>
        }
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo usuario</DialogTitle>
          </DialogHeader>
          {dialogOpen && (
            <FormBuilder
              schema={schema}
              defaultValues={{
                tipo_id: "",
                empresa_id: "",
                cencos_id: "",
                correo: "",
                contrasena: "",
              }}
              fields={fields}
              onSubmit={async (values) => {
                await insertar.mutateAsync({
                  cod_tipo: Number(values.tipo_id),
                  entidad_id: entidadId,
                  emp_id: Number(values.empresa_id),
                  cencos_id: Number(values.cencos_id),
                  correo: String(values.correo ?? ""),
                  contrasena: String(values.contrasena ?? ""),
                });

                setDialogOpen(false);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <Sheet
        open={usuarioParaPuesto != null}
        onOpenChange={(open) => !open && setUsuarioParaPuesto(null)}
      >
        <SheetContent className="overflow-y-auto sm:max-w-md">
          <div className="space-y-6 p-6">
            <SheetHeader className="text-left">
              <SheetTitle>Seleccionar puesto del usuario</SheetTitle>
            </SheetHeader>
            {usuarioParaPuesto && (
              <FormBuilder
                schema={puestoSchema}
                defaultValues={{ cod_puesto: "" }}
                fields={puestoFields}
                onCancel={() => setUsuarioParaPuesto(null)}
                onSubmit={async (values) => {
                  const entidadrolId = usuarioParaPuesto.entidadusuclirol_id;
                  if (entidadrolId == null) return;

                  await insertarPuesto.mutateAsync({
                    entidadrol_id: entidadrolId,
                    cod_puesto: Number(values.cod_puesto),
                  });

                  setUsuarioParaPuesto(null);
                }}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
