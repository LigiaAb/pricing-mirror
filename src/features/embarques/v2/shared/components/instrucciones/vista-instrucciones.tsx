"use client";

import type * as React from "react";
import { useState } from "react";
import { Tabs, TabsContent } from "@/shared/components/ui/tabs";
import { areasDe } from "../../lib/instrucciones/areas";
import { CARTA_MAQUETA, VALORES_MAQUETA } from "../../lib/instrucciones/datos-maqueta";
import { type EstadoArea, estadoArea, type ValoresArea } from "../../lib/instrucciones/estado";
import type { ActorInstrucciones, IdAreaInstruccion } from "../../lib/instrucciones/tipos";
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
 * cada área y su «Guardar» los dibuja `FormularioArea`; para cambiar de área
 * están las tabs (web) y las flechas del paso (celular).
 *
 * Aquí viven los valores de todas las áreas y su modo «Nuevo»: sobreviven al
 * cambio de tab y dan el estado de cada tab (`estadoArea`: completa, sin
 * guardar, incompleta o falta información del cliente), como el stepper del
 * módulo actual. Lo guardado = datos de ejemplo (`VALORES_MAQUETA`).
 * ========================================================================== */

type PorArea<T> = Partial<Record<IdAreaInstruccion, T>>;

export function VistaInstrucciones({
  actor,
  acciones,
  contenido = {},
}: {
  actor: ActorInstrucciones;
  acciones: React.ReactNode;
  /**
   * Contenido propio de un área en lugar de sus campos (ej. tablas de Gastos y
   * Rutas del operador). Lo pasa cada vista: `shared` no importa de ellas.
   */
  contenido?: Partial<Record<IdAreaInstruccion, React.ReactNode>>;
}) {
  const areas = areasDe(actor);
  const [activa, setActiva] = useState(0);
  const [valores, setValores] = useState<PorArea<ValoresArea>>(() => ({ ...VALORES_MAQUETA }));
  const [nuevos, setNuevos] = useState<PorArea<readonly string[]>>({});

  const estados: PorArea<EstadoArea | null> = Object.fromEntries(
    areas.map((area) => [
      area.id,
      contenido[area.id] == null
        ? estadoArea({
            area,
            actor,
            valores: valores[area.id] ?? {},
            guardados: VALORES_MAQUETA[area.id] ?? {},
            nuevos: nuevos[area.id] ?? [],
          })
        : null,
    ]),
  );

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
          <StepperMovil areas={areas} activa={activa} onCambiar={setActiva} estados={estados} />
          <TabsAreas areas={areas} estados={estados} />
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
              {contenido[area.id] ?? (
                <FormularioArea
                  area={area}
                  actor={actor}
                  valores={valores[area.id] ?? {}}
                  guardados={VALORES_MAQUETA[area.id] ?? {}}
                  nuevos={nuevos[area.id] ?? []}
                  origenCopia={area.copiar ? valores[area.copiar.de] : undefined}
                  onValores={(v) => setValores((previos) => ({ ...previos, [area.id]: v }))}
                  onNuevos={(n) => setNuevos((previos) => ({ ...previos, [area.id]: n }))}
                />
              )}
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </div>
  );
}
