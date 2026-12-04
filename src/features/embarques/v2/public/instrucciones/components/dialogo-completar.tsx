"use client";

import { CheckCircle, Loader2 } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Button } from "@/shared/components/ui/button";

/**
 * «Completar» del cliente (#385): con todas las áreas completas, confirma y
 * guarda la carta con estado Completada. Después el cliente ya no puede
 * modificarla (el back responde «gestión culminada»).
 */
export function DialogoCompletar({
  pendientes,
  completar,
  completando,
}: {
  /** Áreas que aún no están completas (títulos). */
  pendientes: readonly string[];
  completar: () => Promise<boolean>;
  completando: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const faltan = pendientes.length > 0;

  return (
    <>
      <Button
        type="button"
        variant="success"
        disabled={faltan}
        title={faltan ? `Complete y guarde: ${pendientes.join(", ")}` : undefined}
        onClick={() => setAbierto(true)}
      >
        <CheckCircle />
        Completar
      </Button>
      <AlertDialog open={abierto} onOpenChange={(abrir) => !completando && setAbierto(abrir)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Completar las instrucciones?</AlertDialogTitle>
            <AlertDialogDescription>
              Se enviarán a su ejecutivo tal como están guardadas. Después ya no podrá modificarlas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={completando}>Cancelar</AlertDialogCancel>
            <Button
              type="button"
              variant="success"
              disabled={completando}
              onClick={async () => {
                if (!(await completar())) return;
                setAbierto(false);
              }}
            >
              {completando ? <Loader2 className="animate-spin" /> : <CheckCircle />}
              Completar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
