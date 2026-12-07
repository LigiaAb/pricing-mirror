"use client";

import { ArrowRight, Headset, History, User } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { cn } from "@/shared/lib/utils";
import { areasDe } from "../../lib/instrucciones/areas";
import {
  ACCIONES_BITACORA,
  bitacoraDe,
  type EntradaBitacora,
} from "../../lib/instrucciones/bitacora";
import type { ActorInstrucciones, IdAreaInstruccion } from "../../lib/instrucciones/tipos";

/* ==========================================================================
 * BITÁCORA DE CAMBIOS
 *
 * Sheet lateral, como el de actividades de v2/general (`detalle-actividades-sheet.tsx`):
 * de la más reciente a la más antigua, cada cambio con quién (cliente u
 * operador y su nombre), qué (acción, área y campos: antes → después) y
 * cuándo. Filtro por área (todas o una; al abrirla desde un área viene
 * filtrada) y por quién hizo el cambio. Solo la ve el operador (`VE_BITACORA`).
 * ========================================================================== */

const fechaHora = new Intl.DateTimeFormat("es-GT", { dateStyle: "medium", timeStyle: "short" });

/** «Todas las áreas» en el Select (Radix no acepta `value=""`). */
const TODAS = "todas";

export type FiltroBitacora = {
  area: IdAreaInstruccion | null;
  de: ActorInstrucciones | null;
};

export function BitacoraSheet({
  actor,
  subtitulo,
  abierta,
  onAbierta,
  filtro,
  onFiltro,
  entradas: reales,
}: {
  actor: ActorInstrucciones;
  /** Bajo el título (ej. el Cod File y el cliente). */
  subtitulo: string;
  abierta: boolean;
  onAbierta: (abierta: boolean) => void;
  filtro: FiltroBitacora;
  onFiltro: (filtro: FiltroBitacora) => void;
  /** Entradas reales (histórico de la coordinación); sin ellas, de ejemplo. */
  entradas?: readonly EntradaBitacora[] | undefined;
}) {
  const areas = areasDe(actor);
  const titulos = new Map(areas.map((area) => [area.id, area.titulo]));
  const entradas = bitacoraDe({
    actor,
    area: filtro.area ?? undefined,
    de: filtro.de ?? undefined,
    ...(reales == null ? {} : { entradas: reales }),
  });

  return (
    <Sheet open={abierta} onOpenChange={onAbierta}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto border-l bg-card p-0 sm:max-w-xl"
      >
        <SheetHeader className="border-b bg-muted/40 px-4 py-5 pr-12 sm:px-6 sm:pr-14">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <History className="size-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <SheetTitle>Bitácora de cambios</SheetTitle>
              <SheetDescription>{subtitulo}</SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex flex-col gap-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={filtro.area ?? TODAS}
              onValueChange={(valor) =>
                onFiltro({
                  ...filtro,
                  area: valor === TODAS ? null : (valor as IdAreaInstruccion),
                })
              }
            >
              <SelectTrigger className="w-48" aria-label="Área">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODAS}>Todas las áreas</SelectItem>
                {areas.map((area) => (
                  <SelectItem key={area.id} value={area.id}>
                    {area.titulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {actor === "operador" ? (
              <Tabs
                value={filtro.de ?? TODAS}
                onValueChange={(valor) =>
                  onFiltro({
                    ...filtro,
                    de: valor === TODAS ? null : (valor as ActorInstrucciones),
                  })
                }
              >
                <TabsList>
                  <TabsTrigger value={TODAS}>Todos</TabsTrigger>
                  <TabsTrigger value="cliente">Cliente</TabsTrigger>
                  <TabsTrigger value="operador">Operador</TabsTrigger>
                </TabsList>
              </Tabs>
            ) : null}
          </div>

          {entradas.length === 0 ? (
            <p className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
              Sin cambios registrados.
            </p>
          ) : (
            <ol className="flex flex-col gap-3">
              {entradas.map((entrada) => {
                const Icono = entrada.actor === "cliente" ? User : Headset;
                return (
                  <li key={entrada.id} className="flex gap-3">
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-full",
                        entrada.actor === "cliente"
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      <Icono className="size-4" aria-hidden="true" />
                    </span>
                    <article className="min-w-0 flex-1 rounded-lg border p-3">
                      <header className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{entrada.usuario}</span>
                          <Badge variant={entrada.actor === "cliente" ? "default" : "secondary"}>
                            {entrada.actor === "cliente" ? "Cliente" : "Operador"}
                          </Badge>
                        </div>
                        <time
                          dateTime={entrada.fecha}
                          className="text-xs text-muted-foreground tabular-nums"
                        >
                          {fechaHora.format(new Date(entrada.fecha))}
                        </time>
                      </header>
                      <p className="mt-1 text-sm">
                        {ACCIONES_BITACORA[entrada.accion]}{" "}
                        <strong>{entrada.area ? titulos.get(entrada.area) : "la carta"}</strong>
                      </p>
                      {entrada.cambios.length > 0 ? (
                        <dl className="mt-2 flex flex-col gap-1 border-t pt-2 text-xs">
                          {entrada.cambios.map((cambio) => (
                            <div key={cambio.campo} className="flex flex-wrap items-center gap-1">
                              <dt className="font-medium text-muted-foreground">{cambio.campo}:</dt>
                              <dd className="flex flex-wrap items-center gap-1">
                                {cambio.antes ? (
                                  <>
                                    <span className="text-muted-foreground line-through">
                                      {cambio.antes}
                                    </span>
                                    <ArrowRight
                                      className="size-3 text-muted-foreground"
                                      aria-label="cambió a"
                                    />
                                  </>
                                ) : null}
                                <span className="font-medium">{cambio.despues}</span>
                              </dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
