"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useCambiarEstadoEntidad } from "@/features/entidades/api/use-entidad-mutations";
import { type Entidad, useFetchEntidades } from "@/features/entidades/api/use-fetch-entidades";
import {
  COD_ESTADO_ANULADO,
  entidadesColumns,
} from "@/features/entidades/components/lista/entidades-columns";
import {
  rutaDetalleEntidad,
  TIPO_ENTIDAD_LABEL,
  TIPOS_SIN_FILTRO_ESTADO_POR_DEFECTO,
  type TipoEntidad,
} from "@/features/entidades/lib/entidad-tipos";
import { useObtenerAccionesPorNombreOpcionActual, usePermisosCategoria } from "@/features/shell";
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
import { Button } from "@/shared/components/ui/button";
import { Loader } from "@/shared/components/ui/loader";

interface ListaEntidadesClientProps {
  tipo: TipoEntidad;
  usarListaSimplificada?: boolean;
}

export function ListaEntidadesClient({
  tipo,
  usarListaSimplificada = false,
}: Readonly<ListaEntidadesClientProps>) {
  const router = useRouter();
  const accionesCrearNuevo = useObtenerAccionesPorNombreOpcionActual("Crear Nuevo");
  const puedeCrear = accionesCrearNuevo.some(
    (accion) => accion.nom_accion.trim().toLowerCase() === "true",
  );
  const permisos = usePermisosCategoria("tabla-principal");
  const [entidadAAnular, setEntidadAAnular] = useState<Entidad | null>(null);
  const anular = useCambiarEstadoEntidad("Registro anulado correctamente.");
  const [mostrarInactivas, setMostrarInactivas] = useState(false);

  const filters = useMemo(() => {
    const base: Record<string, unknown> = { tipo_entidad: tipo };
    if (!mostrarInactivas && !TIPOS_SIN_FILTRO_ESTADO_POR_DEFECTO.has(tipo)) {
      base.cod_estado = 1;
    }
    return base;
  }, [tipo, mostrarInactivas]);

  const {
    data: entidades = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useFetchEntidades(filters, undefined, usarListaSimplificada ? "simplificada" : "completa");

  const columns = useMemo(
    () =>
      entidadesColumns({
        tipo,
        router,
        onAnular: permisos.puedeAnular ? setEntidadAAnular : undefined,
      }),
    [tipo, router, permisos.puedeAnular],
  );

  const confirmarAnulacion = async () => {
    if (!entidadAAnular) return;
    await anular.mutateAsync({
      entidadId: entidadAAnular.entidad_id,
      tipo,
      codEstado: COD_ESTADO_ANULADO,
    });
    setEntidadAAnular(null);
  };
  const label = TIPO_ENTIDAD_LABEL[tipo];

  if (isLoading) return <Loader />;
  if (isError) return <div>Error al cargar las entidades de {label}</div>;

  return (
    <div className="w-full">
      <DataTable
        data={entidades}
        columns={columns}
        searchKeys={["entidad_nombre", "codigo_cropa"]}
        searchPlaceholder={`Buscando ${label}...`}
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        extraActions={
          <div className="flex items-center gap-2">
            {!usarListaSimplificada && (
              <Button
                variant={mostrarInactivas ? "secondary" : "outline"}
                size="sm"
                onClick={() => setMostrarInactivas((prev) => !prev)}
              >
                {mostrarInactivas ? "Ver activas" : "Ver todas"}
              </Button>
            )}
            {puedeCrear ? (
              <Button size="sm" onClick={() => router.push(rutaDetalleEntidad(tipo, "new"))}>
                <Plus className="h-4 w-4" />
                Nuevo
              </Button>
            ) : null}
          </div>
        }
      />

      <AlertDialog
        open={entidadAAnular !== null}
        onOpenChange={(open) => !open && !anular.isPending && setEntidadAAnular(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Anular el registro?</AlertDialogTitle>
            <AlertDialogDescription>{entidadAAnular?.entidad_nombre}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={anular.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={anular.isPending}
              onClick={(e) => {
                e.preventDefault();
                void confirmarAnulacion();
              }}
            >
              Anular
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
