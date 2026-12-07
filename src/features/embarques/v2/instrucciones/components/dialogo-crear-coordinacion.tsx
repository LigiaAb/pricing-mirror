"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Loader2, PlusCircle } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import type * as React from "react";
import { useState } from "react";
import { useUpdateCoordinacionEstado } from "@/features/coordinaciones";
import { useAssignCorrelativoGuiaXCriterio } from "@/features/correlativos";
import {
  type CommitContextInput,
  useCommitPendingChanges,
} from "@/features/embarques/hooks/use-commit-pending-changes";
import { assertOk } from "@/features/embarques/lib/commit-engine/helpers";
import {
  ESTADO_COORDINACION_CREADA,
  ID_SERVICIO_CONSOLIDADO,
} from "@/features/embarques/lib/constantes";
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";
import { campoTexto } from "../lib/coordinacion";

/** Lo que necesita «Crear coordinación» (lo da `useCartaInstrucciones`). */
export type CrearCoordinacion = {
  commitContext: CommitContextInput;
  embarqueData: unknown;
  idServicio: unknown;
};

type Paso = "confirmar" | "creando" | "creada" | "error";

/**
 * «Crear coordinación» de la vista del operador, con los mismos pasos que
 * `CrearCoordinacionModal` del módulo actual: aplica a la coordinación lo
 * guardado en la carta (`useCommitPendingChanges`) y, si el servicio es
 * Consolidado (10), asigna la guía House; si no, pasa el embarque a
 * «coordinación creada» (40). Un error «sin seguimiento» cuenta como creada
 * sin guía (regla del módulo actual). Al terminar vuelve a la lista de v2 (no a
 * la de v1). Deshabilitado mientras haya áreas sin completar (`pendientes`).
 */
export function DialogoCrearCoordinacion({
  embarqueId,
  crear,
  pendientes,
}: {
  embarqueId: number;
  crear: CrearCoordinacion;
  pendientes: readonly string[];
}) {
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState<Paso>("confirmar");
  const [mensaje, setMensaje] = useState("");
  const [guia, setGuia] = useState<string | null>(null);
  const codFile = campoTexto(crear.embarqueData, ["cod_file", "COD_FILE", "codFile"]);
  const esConsolidado = Number(crear.idServicio) === ID_SERVICIO_CONSOLIDADO;
  const { mutateAsync: asignarCorrelativo } = useAssignCorrelativoGuiaXCriterio({
    meta: { silent: true },
  });
  const { mutateAsync: actualizarEstado } = useUpdateCoordinacionEstado({
    meta: { silent: true },
  });
  const { commitPendingChanges } = useCommitPendingChanges(crear.commitContext);
  const queryClient = useQueryClient();
  const router = useRouter();
  const rutaLista = (usePathname() ?? "").replace(/\/[^/]+\/?$/, "") || "/";

  const terminar = (guiaAsignada: string | null) => {
    void queryClient.invalidateQueries({ queryKey: ["coordinaciones"] });
    void queryClient.invalidateQueries({ queryKey: ["coordinacion-fecha-mov"] });
    void queryClient.invalidateQueries({ queryKey: ["datos-entidad-relacionada-privado"] });
    void queryClient.invalidateQueries({ queryKey: ["entidades"] });
    setGuia(guiaAsignada);
    setPaso("creada");
  };

  const crearCoordinacion = async () => {
    setPaso("creando");
    try {
      await commitPendingChanges();
      if (esConsolidado) {
        if (codFile === "") {
          throw new Error("No se encontró el código de file (cod_file) en el embarque.");
        }
        const respuesta = (await asignarCorrelativo({
          embarque_id: embarqueId,
          cod_file: codFile,
        })) as Record<string, unknown>;
        assertOk(respuesta, "asignar la guía");
        const datos = (respuesta.data ?? {}) as Record<string, unknown>;
        const asignada =
          datos.guia_asignada ?? respuesta.guia_coordinacion ?? respuesta.guia_asignada;
        terminar(asignada == null ? "Asignada" : String(asignada));
      } else {
        const respuesta = await actualizarEstado({
          embarque_id: embarqueId,
          cod_file: codFile,
          cod_estado_actual: campoTexto(crear.embarqueData, ["estadoId", "estado_id", "ESTADO_ID"]),
          cod_estado_siguiente: ESTADO_COORDINACION_CREADA,
        });
        assertOk(respuesta, "actualizar el estado de la coordinación");
        terminar(null);
      }
    } catch (error) {
      const texto =
        error instanceof Error && error.message !== ""
          ? error.message
          : "Ocurrió un error al aplicar los cambios pendientes o al asignar el correlativo.";
      if (texto.toLowerCase().includes("sin seguimiento")) {
        terminar(null);
        return;
      }
      setMensaje(texto);
      setPaso("error");
    }
  };

  const abrir = () => {
    setPaso("confirmar");
    setMensaje("");
    setAbierto(true);
  };

  // El Action de radix cierra al hacer clic: debe seguir abierto mientras crea.
  const alConfirmar = (evento: React.MouseEvent) => {
    evento.preventDefault();
    if (paso === "confirmar") void crearCoordinacion();
    else if (paso === "creada") router.push(rutaLista);
    else if (paso === "error") setAbierto(false);
  };

  const boton = (
    <Button type="button" variant="success" disabled={pendientes.length > 0} onClick={abrir}>
      <PlusCircle />
      Crear coordinación
    </Button>
  );

  return (
    <>
      {pendientes.length > 0 ? (
        <Tooltip>
          <TooltipTrigger asChild>
            {/* Un botón deshabilitado no recibe el mouse: el tooltip va en el span. */}
            <span className="inline-flex">{boton}</span>
          </TooltipTrigger>
          <TooltipContent>Complete y guarde antes: {pendientes.join(", ")}.</TooltipContent>
        </Tooltip>
      ) : (
        boton
      )}
      <AlertDialog
        open={abierto}
        onOpenChange={(abrirDialogo) => {
          if (!abrirDialogo && paso !== "creando") setAbierto(false);
        }}
      >
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {paso === "error"
                ? "Error"
                : paso === "creada"
                  ? "Coordinación creada"
                  : "Crear coordinación"}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                {paso === "creando" ? (
                  <div className="flex flex-col items-center gap-3 py-4">
                    <Loader2 className="size-12 animate-spin text-primary" />
                    <p className="font-medium">Creando coordinación...</p>
                  </div>
                ) : paso === "creada" ? (
                  <p>
                    {guia == null
                      ? "La coordinación se creó correctamente."
                      : `La coordinación se creó con la guía House ${guia}.`}
                  </p>
                ) : paso === "error" ? (
                  <p>{mensaje}</p>
                ) : (
                  <p>
                    {esConsolidado
                      ? "Se aplicará lo guardado en la carta y se asignará la guía House."
                      : "Se aplicará lo guardado en la carta para crear la coordinación."}
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            {paso === "confirmar" ? <AlertDialogCancel>Cancelar</AlertDialogCancel> : null}
            <AlertDialogAction onClick={alConfirmar} disabled={paso === "creando"}>
              {paso === "confirmar"
                ? "Crear coordinación"
                : paso === "creada"
                  ? "Volver a la lista"
                  : paso === "error"
                    ? "Cerrar"
                    : "Creando..."}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
