"use client";

import type * as React from "react";
import { Badge } from "@/shared/components/ui/badge";
import { type CartaInstrucciones, ESTADOS_CARTA } from "../../lib/instrucciones/datos-maqueta";
import { Dato } from "../utils";

/* ==========================================================================
 * ENCABEZADO DE LA CARTA DE INSTRUCCIONES
 *
 * Título, estado de la carta (solo el operador: al cliente no le sirve),
 * datos del embarque y botones de acción (cada vista pasa los suyos,
 * deshabilitados en la maqueta). «Operación» solo sale si la carta la trae.
 * ========================================================================== */

export function EncabezadoInstrucciones({
  carta,
  mostrarEstado,
  acciones,
}: {
  carta: CartaInstrucciones;
  mostrarEstado: boolean;
  acciones: React.ReactNode;
}) {
  const estado = ESTADOS_CARTA[carta.estado];
  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold">Instrucciones del embarque</h2>
            {mostrarEstado ? (
              <Badge variant={carta.estado === "completada" ? "success" : "warning"}>
                {estado.nombre}
              </Badge>
            ) : null}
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
        {carta.operacion === "" ? null : <Dato label="Operación" valor={carta.operacion} />}
      </div>
    </div>
  );
}
