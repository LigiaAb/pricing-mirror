"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type * as React from "react";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Tabs, TabsContent } from "@/shared/components/ui/tabs";
import { areasDe } from "../../lib/instrucciones/areas";
import { CARTA_MAQUETA } from "../../lib/instrucciones/datos-maqueta";
import type { ActorInstrucciones } from "../../lib/instrucciones/tipos";
import { EncabezadoPaso } from "../utils";
import { EncabezadoInstrucciones } from "./encabezado-instrucciones";
import { FormularioArea } from "./formulario-area";
import { StepperMovil, TabsAreas } from "./stepper-instrucciones";

/* ==========================================================================
 * VISTA DE LA CARTA DE INSTRUCCIONES (MAQUETA)
 *
 * La misma para el cliente y el operador: cada uno ve sus áreas
 * (`areasDe(actor)`) y pasa sus botones de acción. Mismo diseño que las tabs
 * del tracking (`TabsEmbarque`): tabs laterales en web y el área activa con
 * `EncabezadoPaso`. El estado de la carta solo lo ve el operador. Los campos de
 * cada área los dibuja `FormularioArea`.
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

  return (
    <div className="flex w-full flex-col gap-4">
      <EncabezadoInstrucciones
        carta={CARTA_MAQUETA}
        mostrarEstado={actor === "operador"}
        acciones={acciones}
      />
      <section className="rounded-lg border bg-card p-2 shadow-sm">
        <Tabs
          className="flex flex-col gap-2 md:flex-row"
          value={areas[activa]?.id ?? ""}
          onValueChange={(id) =>
            setActiva(
              Math.max(
                0,
                areas.findIndex((a) => a.id === id),
              ),
            )
          }
        >
          <StepperMovil areas={areas} activa={activa} onCambiar={setActiva} />
          <TabsAreas areas={areas} />
          {areas.map((area) => (
            <TabsContent
              key={area.id}
              value={area.id}
              className="mt-0 flex min-w-0 grow flex-col gap-3 p-2 md:p-4"
            >
              <EncabezadoPaso titulo={area.titulo} descripcion={area.ayuda} />
              {area.aplica ? (
                <p className="text-xs text-muted-foreground">Aplica: {area.aplica}</p>
              ) : null}
              <FormularioArea area={area} actor={actor} />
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
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </div>
  );
}
