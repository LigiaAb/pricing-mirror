"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import type { AreaInstruccion } from "../../lib/instrucciones/tipos";

/* ==========================================================================
 * STEPPER DE LAS ÁREAS (MAQUETA)
 *
 * En pantallas anchas: todos los pasos en una fila (pasan a otra línea si no
 * caben). En el celular: "Paso N de M" con el nombre del área y flechas
 * para moverse, para que no se corte ni haya que hacer scroll de lado.
 * ========================================================================== */

export function StepperInstrucciones({
  areas,
  activa,
  onCambiar,
}: {
  areas: readonly AreaInstruccion[];
  activa: number;
  onCambiar: (indice: number) => void;
}) {
  const area = areas[activa];
  return (
    <nav aria-label="Pasos de la carta de instrucciones">
      {/* Celular */}
      <div className="flex items-center justify-between gap-2 rounded-lg border bg-card p-2 sm:hidden">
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
        <div className="flex min-w-0 flex-col items-center text-center">
          <span className="text-xs text-muted-foreground">
            Paso {activa + 1} de {areas.length}
          </span>
          <span className="truncate text-sm font-semibold">{area?.titulo}</span>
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
      </div>

      {/* Pantallas anchas */}
      <ol className="hidden flex-wrap gap-1 rounded-lg border bg-card p-2 sm:flex">
        {areas.map((item, indice) => (
          <li key={item.id} className="shrink-0">
            <button
              type="button"
              aria-current={indice === activa ? "step" : undefined}
              onClick={() => onCambiar(indice)}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
                indice === activa
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border text-xs",
                  indice === activa ? "border-primary-foreground" : "border-current",
                )}
              >
                {indice + 1}
              </span>
              {item.titulo}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
