"use client";

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import type { DateRange } from "react-day-picker";
import type { FieldRendererProps } from "@/shared/components/form/types";
import { Button } from "@/shared/components/ui/button";
import { Calendar } from "@/shared/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { cn } from "@/shared/lib/utils";

export const FORMATO_API = "yyyy-MM-dd";

/** Valor del campo: fechas `YYYY-MM-DD`; vacías mientras no se eligen. */
export interface RangoFechas {
  fecha_inicio: string;
  fecha_fin: string;
}

/** `YYYY-MM-DD` → fecha local (sin desfase de zona horaria). */
const aFecha = (valor: string | undefined) => (valor ? parseISO(valor) : undefined);

/**
 * Selector de rango de fechas (el mismo del dashboard de finanzas) como campo
 * de `FormBuilder`: un mes, varios o unos cuantos días.
 */
export function CampoRangoFechas({
  value,
  onChange,
  disabled,
  id,
  errorCls,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: Readonly<FieldRendererProps>) {
  const actual = (value ?? { fecha_inicio: "", fecha_fin: "" }) as RangoFechas;
  const rango: DateRange = { from: aFecha(actual.fecha_inicio), to: aFecha(actual.fecha_fin) };
  const completo = !!rango.from && !!rango.to;

  const cambiar = (nuevo: DateRange | undefined) =>
    onChange({
      fecha_inicio: nuevo?.from ? format(nuevo.from, FORMATO_API) : "",
      fecha_fin: nuevo?.to ? format(nuevo.to, FORMATO_API) : "",
    } satisfies RangoFechas);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={!!disabled}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          data-empty={!rango.from}
          className={cn(
            "w-full justify-start gap-2 text-left font-normal data-[empty=true]:text-muted-foreground",
            errorCls,
          )}
        >
          <CalendarDays className="size-4" />
          {rango.from ? (
            <>
              {format(rango.from, "dd/MM/yyyy")}
              {" — "}
              {rango.to ? format(rango.to, "dd/MM/yyyy") : "Selecciona fecha fin"}
            </>
          ) : (
            "Selecciona un rango"
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          selected={rango}
          // Con un rango ya completo, el clic empieza uno nuevo en vez de ajustar el actual.
          onSelect={(nuevo, dia) => cambiar(completo ? { from: dia, to: undefined } : nuevo)}
          defaultMonth={rango.from ?? new Date()}
          numberOfMonths={2}
          locale={es}
        />
      </PopoverContent>
    </Popover>
  );
}
