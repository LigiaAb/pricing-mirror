"use client";

import React from "react";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { formatNumero } from "../lib/utils";

/** Spot de un rubro distinto al flete (#656): reemplaza el valor de venta del rubro. */
export function DialogoSpotRubro({
  open,
  onOpenChange,
  nombre,
  simbolo,
  ventaOriginal,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  nombre: string;
  simbolo: string;
  ventaOriginal: number;
  onConfirm: (valor: number) => void;
}) {
  const [valor, setValor] = React.useState("");

  React.useEffect(() => {
    if (open) setValor("");
  }, [open]);

  const valorSpot = Number(valor || 0);
  const valido = Number.isFinite(valorSpot) && valorSpot > 0;
  const requiereAutorizacion = valido && !(valorSpot > ventaOriginal);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tarifa SPOT de rubro</DialogTitle>
          <p className="text-sm text-muted-foreground">{nombre}</p>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border p-3">
            <p className="text-xs text-muted-foreground">Valor actual</p>
            <p className="font-mono font-medium tabular-nums">
              {simbolo} {formatNumero(ventaOriginal)}
            </p>
          </div>

          <div className="space-y-1">
            <label htmlFor="valor-spot-rubro" className="text-sm font-medium">
              Valor SPOT
            </label>
            <Input
              id="valor-spot-rubro"
              value={valor}
              inputMode="decimal"
              placeholder="0.00"
              onChange={(event) => setValor(event.target.value.replace(/[^0-9.]/g, ""))}
            />
            {requiereAutorizacion ? (
              <p className="text-xs text-amber-600">
                No supera el valor actual: al guardar se pedirá el documento y la versión quedará
                pendiente de autorización.
              </p>
            ) : null}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={!valido}
              onClick={() => {
                onConfirm(valorSpot);
                onOpenChange(false);
              }}
            >
              Aplicar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
