"use client";

import { AlertTriangle, CheckCircle, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import type { ReactElement } from "react";
import { Button } from "@/shared/components/ui/button";
import { TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";
import { cn } from "@/shared/lib/utils";
import {
  ESTADOS_AREA,
  type EstadoArea,
  mensajeEstado,
  type ResultadoEstado,
} from "../../lib/instrucciones/estado";
import type { AreaInstruccion, IdAreaInstruccion } from "../../lib/instrucciones/tipos";

/* ==========================================================================
 * NAVEGACIÓN ENTRE ÁREAS (MAQUETA)
 *
 * Web (`md` en adelante): tabs laterales con número de paso, icono, título y
 * detalle, mismo diseño que las tabs del tracking (`TabsEmbarque` de
 * v2/general). Van dentro del `Tabs` de `VistaInstrucciones`.
 * Celular: "Paso N de M" con el área y flechas, para que no se corte ni haya
 * que hacer scroll de lado.
 *
 * Las dos muestran el estado de cada área (`MarcaEstado`), con los mismos
 * iconos, colores y mensajes que el stepper del módulo actual: tooltip al pasar
 * el mouse por todo el paso (`TooltipEstado`, como `StepItem` del stepper
 * actual, no solo por la marca) y leyenda de colores (`LeyendaEstados`). En el
 * celular, donde no hay mouse, el texto del estado va bajo el nombre del área.
 * ========================================================================== */

type Estados = Partial<Record<IdAreaInstruccion, ResultadoEstado | null>>;

const ICONO_ESTADO: Record<EstadoArea, { Icono: typeof CheckCircle; color: string }> = {
  completa: { Icono: CheckCircle, color: "text-emerald-500" },
  "sin-guardar": { Icono: Clock, color: "text-amber-500" },
  incompleta: { Icono: AlertTriangle, color: "text-amber-500" },
  "pre-cliente": { Icono: AlertTriangle, color: "text-destructive" },
};

/** Marca del estado de un área (sin marca si el área no tiene campos). */
export function MarcaEstado({ resultado }: { resultado: ResultadoEstado | null | undefined }) {
  if (resultado == null) return null;
  const { Icono, color } = ICONO_ESTADO[resultado.estado];
  return (
    <span className={cn("inline-flex shrink-0", color)}>
      <Icono className="size-4" aria-label={mensajeEstado(resultado)} />
    </span>
  );
}

/**
 * Tooltip del estado sobre todo el paso (`children`: la tab o el paso del
 * celular), como el stepper actual. Sin estado, el paso va sin tooltip. El
 * disparador es un `div` que envuelve al paso: así el `data-state` del tooltip
 * no pisa el `data-state="active"` de la tab (su color de activa).
 */
function TooltipEstado({
  resultado,
  side,
  children,
}: {
  resultado: ResultadoEstado | null | undefined;
  side: "right" | "bottom";
  children: ReactElement;
}) {
  if (resultado == null) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex w-full min-w-0">{children}</div>
      </TooltipTrigger>
      <TooltipContent side={side} className="max-w-64 px-2.5 py-1.5 text-xs">
        {mensajeEstado(resultado)}
      </TooltipContent>
    </Tooltip>
  );
}

/** Nomenclatura de colores de las marcas. */
export function LeyendaEstados({ className }: { className?: string | undefined }) {
  return (
    <ul
      aria-label="Nomenclatura de colores"
      className={cn("flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground", className)}
    >
      {(Object.keys(ICONO_ESTADO) as EstadoArea[]).map((estado) => {
        const { Icono, color } = ICONO_ESTADO[estado];
        return (
          <li key={estado} className="flex items-center gap-1">
            <Icono className={cn("size-3.5 shrink-0", color)} aria-hidden="true" />
            {ESTADOS_AREA[estado]}
          </li>
        );
      })}
    </ul>
  );
}

/** Tabs laterales (solo web). */
export function TabsAreas({
  areas,
  estados,
}: {
  areas: readonly AreaInstruccion[];
  estados: Estados;
}) {
  return (
    <div className="hidden w-60 shrink-0 flex-col gap-2 md:flex">
      <TabsList className="h-auto w-full flex-col justify-start">
        {areas.map((area, indice) => {
          const Icono = area.icono;
          return (
            <TooltipEstado key={area.id} resultado={estados[area.id]} side="right">
              <TabsTrigger value={area.id} className="w-full gap-2">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-current text-[10px] font-semibold">
                  {indice + 1}
                </span>
                <Icono className="size-5 shrink-0" aria-hidden="true" />
                <div className="flex w-full flex-wrap">
                  <span className="text-left">{area.titulo}</span>
                  <span className="w-full text-left text-[9px]">{area.detalle}</span>
                </div>
                <MarcaEstado resultado={estados[area.id]} />
              </TabsTrigger>
            </TooltipEstado>
          );
        })}
      </TabsList>
      <LeyendaEstados className="flex-col px-2" />
    </div>
  );
}

/** Paso compacto con flechas (solo celular). */
export function StepperMovil({
  areas,
  activa,
  onCambiar,
  estados,
}: {
  areas: readonly AreaInstruccion[];
  activa: number;
  onCambiar: (indice: number) => void;
  estados: Estados;
}) {
  const area = areas[activa];
  const Icono = area?.icono;
  const resultado = area ? estados[area.id] : null;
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
      <TooltipEstado resultado={resultado} side="bottom">
        <div className="flex min-w-0 items-center gap-2">
          {Icono ? <Icono className="size-5 shrink-0 text-primary" aria-hidden="true" /> : null}
          <div className="flex min-w-0 flex-col">
            <span className="flex items-center gap-1 truncate text-sm font-semibold">
              {area?.titulo}
              <MarcaEstado resultado={resultado} />
            </span>
            <span className="text-xs text-muted-foreground">
              Paso {activa + 1} de {areas.length}
              {resultado ? ` · ${ESTADOS_AREA[resultado.estado]}` : null}
            </span>
          </div>
        </div>
      </TooltipEstado>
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
