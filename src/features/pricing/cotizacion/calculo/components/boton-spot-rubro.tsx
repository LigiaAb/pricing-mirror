"use client";

import { Calculator, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import type { AccionesSpotRubro } from "../lib/spot-rubros";
import { formatNumero } from "../lib/utils";

type Props = {
  /** `value` del rubro (`cod_rubro-cod_servicio`). */
  id: string;
  acciones?: AccionesSpotRubro | undefined;
};

/**
 * Spot por rubro (#656) en cada fila de las secciones de valores: quitar y agregar/cambiar. No aplica al flete (tiene su propio Spot) ni al IVA.
 */
export function BotonSpotRubro({ id, acciones }: Props) {
  if (!acciones?.puede(id)) return null;

  const tiene = acciones.tiene(id);
  const titulo = tiene ? "Cambiar tarifa SPOT" : "Agregar tarifa SPOT";

  return (
    <>
      {tiene ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 text-destructive hover:text-destructive"
          title="Quitar tarifa SPOT"
          onClick={() => acciones.quitar(id)}
        >
          <X className="size-4" />
          <span className="sr-only">Quitar tarifa SPOT</span>
        </Button>
      ) : null}

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7"
        title={titulo}
        onClick={() => acciones.abrir(id)}
      >
        <Calculator className="size-4" />
        <span className="sr-only">{titulo}</span>
      </Button>
    </>
  );
}

/** Venta de un rubro con Spot (#656): el valor Spot reemplaza la venta y abajo va el original. */
export function VentaSpotRubro({
  simbolo,
  venta,
  original,
}: {
  simbolo: string;
  venta: number;
  original?: number | string | null | undefined;
}) {
  return (
    <div className="grid justify-items-end gap-0.5">
      <span className="font-medium tabular-nums">
        {simbolo} {formatNumero(venta)}
      </span>
      {original == null ? null : (
        <span className="text-xs text-muted-foreground tabular-nums">
          Original: {simbolo} {formatNumero(original)}
        </span>
      )}
    </div>
  );
}
