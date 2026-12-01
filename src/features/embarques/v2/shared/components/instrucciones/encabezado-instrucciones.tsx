"use client";

import { Info } from "lucide-react";
import type * as React from "react";
import { Badge } from "@/shared/components/ui/badge";
import { type CartaInstrucciones, ESTADOS_CARTA } from "../../lib/instrucciones/datos-maqueta";
import { Dato } from "../utils";

/* ==========================================================================
 * ENCABEZADO DE LA CARTA DE INSTRUCCIONES (MAQUETA)
 *
 * Título, estado de la carta, datos del embarque y botones de acción (cada
 * vista pasa los suyos, deshabilitados en la maqueta).
 * ========================================================================== */

export function EncabezadoInstrucciones({
  carta,
  acciones,
}: {
  carta: CartaInstrucciones;
  acciones: React.ReactNode;
}) {
  const estado = ESTADOS_CARTA[carta.estado];
  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold">Instrucciones del embarque</h2>
            <Badge variant={carta.estado === "completada" ? "success" : "warning"}>
              {estado.nombre}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{carta.cliente}</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">
          {acciones}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Dato label="Cod File" valor={carta.codFile} />
        <Dato label="Transporte" valor={carta.transporte} />
        <Dato label="Operación" valor={carta.operacion} />
      </div>
    </div>
  );
}

/** Texto de ayuda del paso activo. */
export function AyudaPaso({ texto }: { texto: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-info/30 bg-info/10 px-3 py-2 text-sm">
      <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}
