"use client";

import { Ban, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useState } from "react";
import { actualizarEntidadByMovers } from "@/features/entidades/api/actualizar-entidad-by-movers";
import {
  useActualizarEntidadContacto,
  useEliminarEntidadContacto,
} from "@/features/entidades/api/use-entidad-contacto-mutations";
import { useFetchCodTipo } from "@/features/entidades/api/use-fetch-cod-tipo";
import {
  type EntidadContacto,
  useFetchEntidadContacto,
} from "@/features/entidades/api/use-fetch-entidad-contacto";
import { NuevoContactoEntidad } from "@/features/entidades/components/nuevo-contacto-entidad";
import { useByMoversHabilitado } from "@/features/entidades/hooks/use-by-movers-habilitado";
import { construirActualizacionContactoByMovers } from "@/features/entidades/lib/by-movers-payload";
import type { TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { useContextoOperativoStore, usePermisosCategoria } from "@/features/shell";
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

interface SeccionContactosProps {
  tipo: TipoEntidad;
  entidadId: number | null;
}

const COD_ESTADO_ACTIVO = 1;
const COD_ESTADO_INACTIVO = 5;

export function SeccionContactos({ tipo, entidadId }: Readonly<SeccionContactosProps>) {
  const permisos = usePermisosCategoria("Contactos");
  const byMoversHabilitado = useByMoversHabilitado(tipo);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [contactoEnEdicion, setContactoEnEdicion] = useState<EntidadContacto | null>(null);
  const [contactoAEliminar, setContactoAEliminar] = useState<EntidadContacto | null>(null);
  const { currentEmpresa, currentCentroCosto } = useContextoOperativoStore();

  const { data: tipoMeta, isLoading: tipoMetaLoading } = useFetchCodTipo(tipo);
  const codTipo = tipoMeta?.codTipo ?? null;

  const {
    data: contactosResp,
    isLoading: contactosLoading,
    isFetching: contactosFetching,
    refetch: refetchContactos,
  } = useFetchEntidadContacto(
    {
      cod_tipo: codTipo ?? 0,
      ...(entidadId != null && { entidad_id: entidadId }),
    },
    { enabled: entidadId != null && codTipo != null },
  );
  const contactos = contactosResp?.data ?? [];
  const isLoading = tipoMetaLoading || (codTipo != null && contactosLoading);

  const actualizar = useActualizarEntidadContacto();
  const eliminar = useEliminarEntidadContacto();

  const confirmarEliminacion = async () => {
    if (!contactoAEliminar || entidadId == null) return;
    await eliminar.mutateAsync({
      entidad_id: entidadId,
      entidadcontacto_id: contactoAEliminar.entidadcontacto_id,
    });
    setContactoAEliminar(null);
  };

  const sincronizarContactoByMovers = (contacto: Record<string, unknown>) => {
    if (!byMoversHabilitado || entidadId == null) return;
    const cambios = construirActualizacionContactoByMovers(contacto);
    if (Object.keys(cambios).length === 0) return;
    void actualizarEntidadByMovers({ tipo, entidadId, cambios });
  };

  const abrirNuevo = () => {
    setContactoEnEdicion(null);
    setDialogOpen(true);
  };

  const abrirEdicion = (contacto: EntidadContacto) => {
    setContactoEnEdicion(contacto);
    setDialogOpen(true);
  };

  const columns: ColumnDef<EntidadContacto>[] = [
    {
      id: "acciones",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const contacto = row.original;
        const activo = Number(contacto.cod_estado) === COD_ESTADO_ACTIVO;
        const puedeCambiarEstado = activo ? permisos.puedeAnular : permisos.puedeEditar;
        return (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Editar"
              title="Editar"
              className="size-8"
              onClick={() => abrirEdicion(contacto)}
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
                onClick={() => setContactoAEliminar(contacto)}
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
                    entidadcontacto_id: contacto.entidadcontacto_id,
                    entidadcontacto_nombre: contacto.entidadcontacto_nombre,
                    entidadcontacto_email: contacto.entidadcontacto_email,
                    entidadcontacto_telefono: contacto.entidadcontacto_telefono,
                    lista_cod_tipo: contacto.data_entidad_contacto_tipo.map((t) =>
                      String(t.tipo_id),
                    ),
                    cod_estado: activo ? COD_ESTADO_INACTIVO : COD_ESTADO_ACTIVO,
                    cod_emp: currentEmpresa?.cod_empresa ?? null,
                    cod_cc: currentCentroCosto?.cod_cc ?? null,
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
    { accessorKey: "entidadcontacto_nombre", header: "Nombre" },
    { accessorKey: "entidadcontacto_email", header: "Email" },
    { accessorKey: "entidadcontacto_telefono", header: "Teléfono" },
    {
      id: "tipos",
      header: "Tipo(s)",
      cell: ({ row }) =>
        row.original.data_entidad_contacto_tipo.map((t) => t.tipo_descripcion).join(", "),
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
        Guarda primero la información básica de la entidad para gestionar sus contactos.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  return (
    <div className="space-y-4">
      <DataTable
        data={contactos}
        columns={columns}
        searchKeys={["entidadcontacto_nombre"]}
        searchPlaceholder="Buscando contacto..."
        onRefresh={() => void refetchContactos()}
        isRefreshing={contactosFetching}
        extraActions={
          <Button size="sm" onClick={abrirNuevo}>
            <Plus className="h-4 w-4" />
            Nuevo contacto
          </Button>
        }
      />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{contactoEnEdicion ? "Editar contacto" : "Nuevo contacto"}</DialogTitle>
          </DialogHeader>
          {dialogOpen && (
            <NuevoContactoEntidad
              entidadId={entidadId}
              contactoId={contactoEnEdicion?.entidadcontacto_id ?? null}
              codTipo={codTipo}
              initialValues={
                contactoEnEdicion
                  ? {
                      entidadcontacto_nombre: contactoEnEdicion.entidadcontacto_nombre,
                      entidadcontacto_email: contactoEnEdicion.entidadcontacto_email,
                      entidadcontacto_telefono: contactoEnEdicion.entidadcontacto_telefono,
                      data_entidad_contacto_tipo: contactoEnEdicion.data_entidad_contacto_tipo.map(
                        (t) => ({ cod_tipo: t.tipo_id }),
                      ),
                    }
                  : {}
              }
              onSaved={sincronizarContactoByMovers}
              onSubmit={() => setDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={contactoAEliminar !== null}
        onOpenChange={(open) => !open && setContactoAEliminar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este contacto?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará {contactoAEliminar?.entidadcontacto_nombre}. Esta acción no se puede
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
