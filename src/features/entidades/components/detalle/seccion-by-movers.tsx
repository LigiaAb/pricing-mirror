"use client";

import { Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useFetchDatosEntidadPrivado } from "@/features/entidades/api/use-datos-entidad";
import { useFetchCodTipo } from "@/features/entidades/api/use-fetch-cod-tipo";
import { useFetchEntidadIdentificacion } from "@/features/entidades/api/use-fetch-entidad-identificacion";
import { useEntidad } from "@/features/entidades/api/use-fetch-entidades";
import { useReplicarEntidadAByMovers } from "@/features/entidades/api/use-replicar-by-movers";
import {
  construirPayloadByMovers,
  esProveedorByMovers,
  identificacionesFaltantesByMovers,
  mensajeIdentificacionesRequeridas,
} from "@/features/entidades/lib/by-movers-payload";
import type { TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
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

interface SeccionByMoversProps {
  tipo: TipoEntidad;
  entidadId: number | null;
}

export function SeccionByMovers({ tipo, entidadId }: Readonly<SeccionByMoversProps>) {
  const [confirmacionAbierta, setConfirmacionAbierta] = useState(false);
  const { data: tipoMeta, isLoading: tipoMetaLoading } = useFetchCodTipo(tipo);
  const codTipo = tipoMeta?.codTipo ?? null;
  const { data: entidad } = useEntidad(entidadId ?? 0, tipo, { enabled: entidadId != null });
  const {
    data: datosMaestro,
    isLoading: maestroLoading,
    isError: maestroError,
  } = useFetchDatosEntidadPrivado(
    entidadId != null
      ? { entidad_id: entidadId, ...(codTipo != null && { cod_tipo: codTipo }) }
      : {},
    { enabled: entidadId != null && codTipo != null },
  );
  // La pestaña Identificaciones trae `nom_identificacion`; el maestro puede
  // devolver solo el código, suficiente para el NIT por código pero no para
  // distinguir COD_CROPA de CODIGO_CLIENTE.
  const { data: identificacionesResp, isLoading: identificacionesLoading } =
    useFetchEntidadIdentificacion(
      {
        cod_tipo: codTipo ?? 0,
        ...(entidadId != null && { entidad_id: entidadId }),
      },
      { enabled: entidadId != null && codTipo != null },
    );
  const { mutate: replicar, isPending: isReplicando } = useReplicarEntidadAByMovers(tipo);
  const sustantivo = esProveedorByMovers(tipo) ? "proveedor" : "cliente";

  const payload = useMemo(() => {
    if (entidadId == null) return null;
    const identificaciones =
      identificacionesResp?.data && identificacionesResp.data.length > 0
        ? identificacionesResp.data
        : (datosMaestro?.data_identificaciones ?? []);
    return construirPayloadByMovers({
      entidadId: Number(entidadId),
      tipo,
      entidad,
      dataEntidad: datosMaestro?.data_entidad,
      identificaciones: identificaciones as unknown as Record<string, unknown>[],
      contactos: datosMaestro?.data_contactos,
      direcciones: datosMaestro?.data_direcciones,
    });
  }, [entidadId, tipo, entidad, datosMaestro, identificacionesResp]);

  const datosCargando =
    tipoMetaLoading || (codTipo != null && (maestroLoading || identificacionesLoading));
  // byMovers exige NIT y la identificación de cropa (COD_CROPA o CODIGO_SHIPPER).
  const identificacionesFaltantes = datosCargando
    ? []
    : identificacionesFaltantesByMovers(payload, tipo);
  const replicacionBloqueada = identificacionesFaltantes.length > 0;

  if (entidadId == null) {
    return (
      <p className="text-sm text-muted-foreground">
        Guarda primero la información básica de la entidad para replicarla en ByMovers.
      </p>
    );
  }

  const confirmarReplicacion = () => {
    if (!payload || replicacionBloqueada) return;
    replicar(payload, { onSuccess: () => setConfirmacionAbierta(false) });
  };

  const abrirConfirmacion = () => {
    if (replicacionBloqueada) {
      toast.error(mensajeIdentificacionesRequeridas(identificacionesFaltantes));
      return;
    }
    setConfirmacionAbierta(true);
  };

  return (
    <>
      {maestroError ? (
        <p className="text-sm text-destructive">
          No se pudieron cargar los datos completos de la entidad. La replicación se hará con la
          información básica disponible.
        </p>
      ) : null}
      <Button
        size="sm"
        className="cursor-pointer bg-[#304255] hover:bg-black"
        variant="success"
        disabled={datosCargando}
        onClick={abrirConfirmacion}
      >
        <Copy className="h-4 w-4" />
        {datosCargando ? "Cargando datos..." : "Replicar en ByMovers"}
      </Button>

      <AlertDialog
        open={confirmacionAbierta}
        onOpenChange={(open) => !open && !isReplicando && setConfirmacionAbierta(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmas replicar este {sustantivo} en ByMovers?</AlertDialogTitle>
            <AlertDialogDescription>{entidad?.entidad_nombre}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer" disabled={isReplicando}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="cursor-pointer"
              disabled={isReplicando}
              onClick={(e) => {
                e.preventDefault();
                confirmarReplicacion();
              }}
            >
              {isReplicando ? "Replicando..." : "Replicar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
