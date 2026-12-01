"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import type { AreaInstruccion } from "../../lib/instrucciones/tipos";

/* ==========================================================================
 * NAVEGACIÓN ENTRE ÁREAS (MAQUETA)
 *
 * Web (`md` en adelante): tabs laterales con número de paso, icono, título y detalle, mismo
 * diseño que las tabs del tracking (`TabsEmbarque` de v2/general). Van dentro
 * del `Tabs` de `VistaInstrucciones`.
 * Celular: "Paso N de M" con el área y flechas, para que no se corte ni haya
 * que hacer scroll de lado.
 * ========================================================================== */

/** Tabs laterales (solo web). */
export function TabsAreas({ areas }: { areas: readonly AreaInstruccion[] }) {
  return (
    <TabsList className="hidden h-auto w-60 shrink-0 flex-col justify-start md:flex">
      {areas.map((area, indice) => {
        const Icono = area.icono;
        return (
          <TabsTrigger key={area.id} value={area.id} className="w-full gap-2">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-current text-[10px] font-semibold">
              {indice + 1}
            </span>
            <Icono className="size-5 shrink-0" aria-hidden="true" />
            <div className="flex w-full flex-wrap">
              <span className="text-left">{area.titulo}</span>
              <span className="w-full text-left text-[9px]">{area.detalle}</span>
            </div>
          </TabsTrigger>
        );
      })}
    </TabsList>
  );
}

/** Paso compacto con flechas (solo celular). */
export function StepperMovil({
  areas,
  activa,
  onCambiar,
}: {
  areas: readonly AreaInstruccion[];
  activa: number;
  onCambiar: (indice: number) => void;
}) {
  const area = areas[activa];
  const Icono = area?.icono;
  return (
    <nav
      aria-label="Pasos de la carta de instrucciones"
      className="flex items-center justify-between gap-2 rounded-lg bg-surface-2 p-2 md:hidden"
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Paso anterior"
        disabled={activa === 0}
        onClick={() => onCambiar(activa - 1)}
      >
        <ChevronLeft />
      </Button>
      <div className="flex min-w-0 items-center gap-2">
        {Icono ? <Icono className="size-5 shrink-0 text-primary" aria-hidden="true" /> : null}
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{area?.titulo}</span>
          <span className="text-xs text-muted-foreground">
            Paso {activa + 1} de {areas.length}
          </span>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Paso siguiente"
        disabled={activa >= areas.length - 1}
        onClick={() => onCambiar(activa + 1)}
      >
        <ChevronRight />
      </Button>
    </nav>
  );
}
