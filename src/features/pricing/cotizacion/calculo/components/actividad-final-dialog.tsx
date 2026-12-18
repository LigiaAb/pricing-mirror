"use client";

import * as React from "react";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Label } from "@/shared/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/shared/components/ui/radio-group";
import type { ActividadFinalCotizacion } from "../api/cotizacion-cabecera";
import type { Id } from "../lib/tipos";

/** Fecha `yyyy-MM-ddTHH:mm…` del back como `dd/MM/yyyy HH:mm` (sin zona: es hora de Guatemala). */
function formatearFecha(fecha: string | null | undefined) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(fecha ?? "");
  if (!partes) return "";
  const [, anio, mes, dia, hora, minuto] = partes;
  return `${dia}/${mes}/${anio} ${hora}:${minuto}`;
}

export type AccionActividadFinal = "confirmar" | "rechazar";

const TEXTOS: Record<AccionActividadFinal, { titulo: string; resultado: string; boton: string }> = {
  confirmar: {
    titulo: "Confirmar",
    resultado: "Cotización confirmada",
    boton: "Confirmar cotización",
  },
  rechazar: { titulo: "Rechazar", resultado: "Cotización rechazada", boton: "Rechazar cotización" },
};

/**
 * Al confirmar o rechazar una cotización cuyo árbol tiene varias actividades disponibles (activas, no vencidas y
 * sin resultado): se elige en cuál queda el resultado (por defecto la más reciente, la primera).
 */
export function ActividadFinalDialog({
  accion,
  codCotizacionCabecera,
  actividades,
  onConfirmar,
  onCancelar,
}: Readonly<{
  accion: AccionActividadFinal;
  codCotizacionCabecera: Id | null;
  actividades: ActividadFinalCotizacion[];
  onConfirmar: (codActividadFinal: Id) => void;
  onCancelar: () => void;
}>) {
  const [seleccion, setSeleccion] = React.useState("");
  const primera = actividades[0];
  const valor = seleccion || (primera ? String(primera.cod_actividad) : "");
  const elegida = actividades.find((actividad) => String(actividad.cod_actividad) === valor);
  const textos = TEXTOS[accion];

  return (
    <Dialog
      open={codCotizacionCabecera != null}
      onOpenChange={(abierto) => {
        if (!abierto) {
          setSeleccion("");
          onCancelar();
        }
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {textos.titulo} cotización #{codCotizacionCabecera}
          </DialogTitle>
          <DialogDescription>
            La cotización tiene varias actividades activas sin resultado. Elige en cuál queda el
            resultado «{textos.resultado}».
          </DialogDescription>
        </DialogHeader>
        <RadioGroup value={valor} onValueChange={setSeleccion} className="gap-3">
          {actividades.map((actividad) => {
            const id = `actividad-final-${actividad.cod_actividad}`;
            return (
              <div
                key={String(actividad.cod_actividad)}
                className="flex items-start gap-3 rounded-md border p-3"
              >
                <RadioGroupItem id={id} value={String(actividad.cod_actividad)} className="mt-1" />
                <Label htmlFor={id} className="grid cursor-pointer gap-1 font-normal">
                  <span className="font-medium">
                    #{actividad.cod_actividad} · {actividad.nom_tipo || "Actividad"}
                  </span>
                  {actividad.asunto ? (
                    <span className="text-sm text-muted-foreground">{actividad.asunto}</span>
                  ) : null}
                  <span className="text-xs text-muted-foreground">
                    {[formatearFecha(actividad.fecha_programada), actividad.estado_desc]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </Label>
              </div>
            );
          })}
        </RadioGroup>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSeleccion("");
              onCancelar();
            }}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!elegida}
            onClick={() => {
              if (!elegida) return;
              setSeleccion("");
              onConfirmar(elegida.cod_actividad);
            }}
          >
            {textos.boton}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
