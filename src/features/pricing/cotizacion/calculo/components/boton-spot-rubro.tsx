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
 * Spot por rubro (#656) en cada fila de las secciones de valores: valor Spot aplicado,
 * quitar y agregar/cambiar. No aplica al flete (tiene su propio Spot) ni al IVA.
 */
export function BotonSpotRubro({ id, acciones }: Props) {
  if (!acciones?.puede(id)) return null;

  const tiene = acciones.tiene(id);
  const ventaSpot = acciones.ventaSpot(id);
  const titulo = tiene ? "Cambiar tarifa SPOT" : "Agregar tarifa SPOT";

  return (
    <>
      {ventaSpot == null ? null : (
        <span className="whitespace-nowrap text-xs font-medium text-primary">
          {formatNumero(ventaSpot)}
        </span>
      )}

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
