"use client";

import { Check } from "lucide-react";
import * as React from "react";
import { Combobox, type ComboboxOption } from "@/shared/components/ui/combobox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { cn } from "@/shared/lib/utils";
import { useOperacion } from "../../shared/components/operacion-context";
import type { DefinicionOperacion, PasoEmbarque } from "../../shared/lib/operacion";
import type { AccesoEmbarque, EmbarqueMaqueta } from "../../shared/lib/tipos";
import {
  actividadesDelAcceso,
  pasoDeTab,
  pasosDelAcceso,
  puedeEditarInformacion,
} from "../lib/pasos";
import { type EnfoqueActividad, PasoActividades } from "./pasos/paso-actividades";
import { PasoArchivos } from "./pasos/paso-archivos";
import { PasoBitacora } from "./pasos/paso-bitacora";
import { PasoInformacion } from "./pasos/paso-informacion";

/**
 * Contenido de la tab: Información y Archivos (lista del embarque, solo
 * consulta y descarga) tienen su propio componente; las demás usan la tab genérica de actividades,
 * que muestra el formulario de cada actor.
 */
function contenidoPaso(
  paso: PasoEmbarque,
  embarque: EmbarqueMaqueta,
  acceso: AccesoEmbarque,
  enfoque: EnfoqueActividad | null,
): React.ReactNode {
  switch (paso.value) {
    case "informacion":
      return <PasoInformacion embarque={embarque} editable={puedeEditarInformacion(acceso)} />;
    case "archivos":
      return <PasoArchivos paso={paso} embarque={embarque} />;
    case "bitacora":
      return <PasoBitacora paso={paso} embarque={embarque} />;
    default:
      return (
        <PasoActividades
          paso={paso}
          pasoActual={embarque.pasoActual}
          servicio={embarque.servicio}
          acceso={acceso}
          enfoque={enfoque}
        />
      );
  }
}

function TriggerPaso({ paso, pasoActual }: { paso: PasoEmbarque; pasoActual: number }) {
  const Icono = paso.icono;
  const operacion = useOperacion();
  const pasoTracking = pasoDeTab(operacion, paso);
  const completado = pasoTracking != null && pasoTracking < pasoActual;
  const actual = pasoTracking != null && pasoTracking === pasoActual;

  return (
    <TabsTrigger
      value={paso.value}
      className={cn("w-full gap-2", paso.destructiva && "text-destructive")}
    >
      <Icono className="size-5 shrink-0" aria-hidden="true" />

      <div className="flex w-full flex-wrap">
        <span className="text-left">{paso.label}</span>
        <span className="w-full text-left text-[9px]">{paso.detalle}</span>
      </div>

      {completado ? (
        <Check className="size-4 shrink-0 text-primary" aria-label="Completado" />
      ) : null}
      {actual ? (
        <span
          className="size-2 shrink-0 rounded-full bg-primary"
          role="img"
          aria-label="Paso actual"
        />
      ) : null}
    </TabsTrigger>
  );
}

/** Tabs del flujo agrupadas por paso del tracking (las sin paso van primero). */
function gruposPorPaso(operacion: DefinicionOperacion, pasos: readonly PasoEmbarque[]) {
  const sinPaso = pasos.filter((paso) => pasoDeTab(operacion, paso) == null);
  const grupos = operacion.pasos
    .map((tracking) => ({
      tracking,
      pasos: pasos.filter((paso) => pasoDeTab(operacion, paso) === tracking.id),
    }))
    .filter((grupo) => grupo.pasos.length > 0);
  return { sinPaso, grupos };
}

/** Prefijo del valor de las opciones que son una tab (las demás son actividades). */
const PREFIJO_TAB = "tab:";

/**
 * Opciones del buscador: las tabs y las actividades que ve el usuario. Se busca
 * por nombre o código (`3.1`, `OPS 3.1`) sin distinguir tildes ni mayúsculas.
 */
function opcionesBuscador(
  operacion: DefinicionOperacion,
  pasos: readonly PasoEmbarque[],
  acceso: AccesoEmbarque,
): { opciones: ComboboxOption[]; tabDeActividad: Map<string, string> } {
  const opciones: ComboboxOption[] = [];
  const tabDeActividad = new Map<string, string>();
  for (const paso of pasos) {
    opciones.push({
      value: `${PREFIJO_TAB}${paso.value}`,
      label: paso.label,
      description: paso.detalle,
      icon: paso.icono,
    });
    for (const actividad of actividadesDelAcceso(operacion, paso, acceso)) {
      if (tabDeActividad.has(actividad.id)) continue;
      tabDeActividad.set(actividad.id, paso.value);
      opciones.push({
        value: actividad.id,
        label: `${actividad.id} · ${actividad.actividad}`,
        description: `${paso.label} · ${actividad.proceso} · ${actividad.tipo}`,
      });
    }
  }
  return { opciones, tabDeActividad };
}

/**
 * Tabs verticales de gestión del embarque (mismo patrón que `TarifasTabs`).
 * Los pasos visibles dependen de los perfiles del usuario (Operaciones, Bodegas, Combex).
 */
export function TabsEmbarque({
  embarque,
  acceso,
  value,
  onValueChange,
}: {
  embarque: EmbarqueMaqueta;
  acceso: AccesoEmbarque;
  value: string;
  onValueChange: (value: string) => void;
}) {
  const operacion = useOperacion();
  const pasos = pasosDelAcceso(operacion, acceso);
  const { sinPaso, grupos } = gruposPorPaso(
    operacion,
    pasos.filter((paso) => paso.grupo === "flujo"),
  );
  const extra = pasos.filter((paso) => paso.grupo === "extra");
  const { opciones, tabDeActividad } = opcionesBuscador(operacion, pasos, acceso);
  // `vez` permite volver a ir a la misma actividad.
  const [enfoque, setEnfoque] = React.useState<EnfoqueActividad | null>(null);

  const irA = (valor: string) => {
    if (valor.startsWith(PREFIJO_TAB)) {
      onValueChange(valor.slice(PREFIJO_TAB.length));
      return;
    }
    const tab = tabDeActividad.get(valor);
    if (tab == null) return;
    onValueChange(tab);
    setEnfoque((previo) => ({ id: valor, vez: (previo?.vez ?? 0) + 1 }));
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-end px-2 pt-2">
        <Combobox
          value=""
          onChange={irA}
          options={opciones}
          ariaLabel="Buscar paso o actividad"
          placeholder="Buscar paso por nombre o código…"
          searchPlaceholder="Nombre o código (ej. 3.1, preaviso)…"
          emptyMessage="Ningún paso coincide"
          className="md:w-96"
        />
      </div>

      <Tabs className="flex flex-col gap-2 md:flex-row" value={value} onValueChange={onValueChange}>
        <TabsList className="h-auto w-full flex-col justify-start md:w-60 md:shrink-0">
          {sinPaso.map((paso) => (
            <TriggerPaso key={paso.value} paso={paso} pasoActual={embarque.pasoActual} />
          ))}

          {grupos.map(({ tracking, pasos: delPaso }) => (
            <div key={tracking.id} className="flex w-full flex-col">
              <span
                className={cn(
                  "mt-2 px-2 pb-1 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground",
                  tracking.id === embarque.pasoActual && "text-primary",
                )}
                title={tracking.titulo}
              >
                {tracking.id} · {tracking.corto}
              </span>
              {delPaso.map((paso) => (
                <TriggerPaso key={paso.value} paso={paso} pasoActual={embarque.pasoActual} />
              ))}
            </div>
          ))}

          {extra.length > 0 ? (
            <div className="my-1 h-px w-full bg-border" aria-hidden="true" />
          ) : null}

          {extra.map((paso) => (
            <TriggerPaso key={paso.value} paso={paso} pasoActual={embarque.pasoActual} />
          ))}
        </TabsList>

        {pasos.map((paso) => (
          <TabsContent key={paso.value} value={paso.value} className="min-w-0 grow p-4">
            {contenidoPaso(paso, embarque, acceso, enfoque)}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
