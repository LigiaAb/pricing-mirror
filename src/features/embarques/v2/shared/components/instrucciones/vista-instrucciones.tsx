"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type * as React from "react";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { areasDe } from "../../lib/instrucciones/areas";
import { CARTA_MAQUETA } from "../../lib/instrucciones/datos-maqueta";
import type { ActorInstrucciones } from "../../lib/instrucciones/tipos";
import { Pendiente, SeccionEmbarque } from "../utils";
import { AyudaPaso, EncabezadoInstrucciones } from "./encabezado-instrucciones";
import { StepperInstrucciones } from "./stepper-instrucciones";

/* ==========================================================================
 * VISTA DE LA CARTA DE INSTRUCCIONES (MAQUETA)
 *
 * La misma para el cliente y el operador: cada uno ve sus áreas
 * (`areasDe(actor)`) y pasa sus botones de acción. Los campos de cada área se
 * agregan en el paso 5 de #336.
 * ========================================================================== */

export function VistaInstrucciones({
  actor,
  acciones,
}: {
  actor: ActorInstrucciones;
  acciones: React.ReactNode;
}) {
  const areas = areasDe(actor);
  const [activa, setActiva] = useState(0);
  const area = areas[activa];

  return (
    <div className="flex w-full flex-col gap-4">
      <EncabezadoInstrucciones carta={CARTA_MAQUETA} acciones={acciones} />
      <StepperInstrucciones areas={areas} activa={activa} onCambiar={setActiva} />
      {area ? (
        <SeccionEmbarque titulo={area.titulo}>
          <div className="flex flex-col gap-3 p-4">
            <AyudaPaso texto={area.ayuda} />
            {area.aplica ? (
              <p className="text-xs text-muted-foreground">Aplica: {area.aplica}</p>
            ) : null}
            <Pendiente texto="Los campos de esta área se agregan en el paso 5." />
            <div className="flex justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={activa === 0}
                onClick={() => setActiva(activa - 1)}
              >
                <ChevronLeft />
                Anterior
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={activa >= areas.length - 1}
                onClick={() => setActiva(activa + 1)}
              >
                Siguiente
                <ChevronRight />
              </Button>
            </div>
          </div>
        </SeccionEmbarque>
      ) : null}
    </div>
  );
}
