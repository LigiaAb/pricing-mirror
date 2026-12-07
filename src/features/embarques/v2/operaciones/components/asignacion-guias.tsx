"use client";

import { Info, Loader2, Plus, Search } from "lucide-react";
import type { ChangeEvent } from "react";
import * as React from "react";
import { Button } from "@/shared/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/components/ui/input-group";
import { cn } from "@/shared/lib/utils";
import { BotonLimpiar } from "../../shared/components/campos";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { useAsignacionHawb, useAsignacionMaster } from "../hooks/use-guias-embarque";
import {
  agruparMasters,
  filtrarMasters,
  type MasterDisponibleRow,
  type ServicioGuias,
  servicioGuias,
} from "../lib/guias";

/* ==========================================================================
 * ASIGNACIÓN DE GUÍAS · OPS 1.1 (HAWB) Y OPS 1.2 (MAWB)
 *
 * Conectado con los endpoints del módulo actual (`hooks/use-guias-embarque.ts`).
 * Reglas en `lib/guias.ts` (mismas del módulo actual):
 *   OPS 1.1 → la HAWB la asigna el sistema (correlativo) al presionar
 *             «Asignar HAWB» (consolidado y directo; en consolidado suele venir
 *             ya de «Crear coordinación»). Con HAWB: solo consulta (Hecha).
 *   OPS 1.2 → requiere la HAWB (el backend no asigna master sin ella). Según
 *             el servicio: consolidado elige de la lista de masters abiertas
 *             para consolidar (o crea una nueva); directo la asigna el sistema
 *             al presionar el botón; courier no lleva master.
 *             Con la master ya asignada solo se consulta (Hecha).
 * Servicio sin regla: formulario general de `lib/gestion-actividades.ts`.
 * ========================================================================== */

function Aviso({ texto }: { texto: string }) {
  return (
    <p className="flex items-start gap-2 rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {texto}
    </p>
  );
}

/** Lista de masters disponibles agrupadas, con búsqueda y selección (consolidado). */
function MastersDisponibles({
  masters,
  cargando,
  seleccionada,
  onSeleccionar,
  onNueva,
  procesando,
}: {
  masters: readonly MasterDisponibleRow[];
  cargando: boolean;
  seleccionada: string;
  onSeleccionar: (master: string) => void;
  onNueva: () => void;
  procesando: boolean;
}) {
  const [busqueda, setBusqueda] = React.useState("");
  const grupos = agruparMasters(filtrarMasters(masters, busqueda));

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          Masters abiertas para consolidar{" "}
          <span className="text-xs text-muted-foreground">({grupos.length})</span>
        </p>
        <InputGroup className="w-full sm:w-72">
          <InputGroupAddon>
            <Search className="size-4" aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            value={busqueda}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setBusqueda(e.target.value)}
            placeholder="Buscar master, house, cliente…"
            aria-label="Buscar master"
          />
          {busqueda ? (
            <InputGroupAddon align="inline-end">
              <BotonLimpiar onClick={() => setBusqueda("")} />
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>

      {cargando ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Consultando masters…
        </p>
      ) : grupos.length === 0 ? (
        <Aviso
          texto={
            busqueda
              ? "Ninguna master coincide con la búsqueda."
              : "No hay masters disponibles: cree una nueva."
          }
        />
      ) : (
        <ul
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          aria-label="Masters abiertas para consolidar"
        >
          {grupos.map((grupo) => {
            const activa = grupo.masterGuia === seleccionada;
            return (
              <li key={grupo.masterGuia}>
                <button
                  type="button"
                  aria-pressed={activa}
                  disabled={procesando}
                  onClick={() => onSeleccionar(activa ? "" : grupo.masterGuia)}
                  className={cn(
                    "w-full rounded-lg border p-3 text-left text-xs transition-colors hover:bg-muted",
                    activa && "border-primary bg-primary/5 ring-1 ring-primary",
                  )}
                >
                  <span className="block font-mono text-sm font-semibold">{grupo.masterGuia}</span>
                  <span className="block text-muted-foreground">
                    {[grupo.lineaAerea, grupo.paisDestino, grupo.cliente]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <span className="mt-1 block text-muted-foreground">
                    {grupo.houses.length
                      ? `Houses: ${grupo.houses.join(", ")}`
                      : "Sin houses asignadas"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Crea una master nueva en el backend (`useAsignarMasterCoordinacion` sin número). */}
      <Button type="button" size="sm" variant="outline" disabled={procesando} onClick={onNueva}>
        <Plus className="size-4" aria-hidden="true" />
        Nueva master
      </Button>
    </section>
  );
}

/** Guía asignada (o «Sin asignar» / «Consultando…»). */
function valorGuia(guia: string, cargando: boolean): string {
  if (guia) return guia;
  return cargando ? "Consultando…" : "Sin asignar";
}

export function AsignacionGuias(props: PropsActividad & { gestion: GestionActividad }) {
  return props.actividad.id === "OPS 1.1" ? (
    <AsignacionHawb {...props} />
  ) : (
    <AsignacionMawb {...props} />
  );
}

/** OPS 1.1: HAWB por correlativo del sistema. */
function AsignacionHawb({ gestion, ...props }: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const servicio = servicioGuias(props.servicio);
  const guias = useAsignacionHawb(embarque ? { id: embarque.id, codFile: embarque.codFile } : null);
  const conAccion = servicio === "consolidado" || servicio === "directo";
  const tarjeta = { ...props, gestion: { ...gestion, campos: [], accion: "Asignar HAWB" } };
  const dato = <Dato label="No. HAWB" valor={valorGuia(guias.hawb, guias.cargando)} />;

  if (guias.hawb) return <TarjetaActividad {...tarjeta} estado="hecha" antesDeCampos={dato} />;

  return (
    <TarjetaActividad
      {...tarjeta}
      {...(conAccion ? { onAccion: () => void guias.asignar() } : {})}
      accionDeshabilitada={guias.cargando}
      procesando={guias.asignando}
      antesDeCampos={
        <div className="space-y-2">
          <Aviso
            texto={
              conAccion
                ? "La HAWB la asigna el sistema (correlativo, sin duplicados ni saltos) al presionar «Asignar HAWB»."
                : servicio === "courier"
                  ? "Courier: la guía no se asigna por correlativo."
                  : "El servicio del embarque no tiene asignación de HAWB por sistema."
            }
          />
          {dato}
        </div>
      }
    />
  );
}

/** OPS 1.2: MAWB según el servicio (requiere la HAWB). */
function AsignacionMawb({ gestion, ...props }: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const servicio: ServicioGuias | null = servicioGuias(props.servicio);
  const guias = useAsignacionMaster(
    embarque ? { id: embarque.id, codFile: embarque.codFile } : null,
    servicio === "consolidado",
  );
  const [seleccionada, setSeleccionada] = React.useState("");

  if (!servicio) return <TarjetaActividad {...props} gestion={gestion} />;

  const accion = servicio === "courier" ? "Confirmar" : "Asignar master";
  const tarjeta = { ...props, gestion: { ...gestion, campos: [], accion } };

  // Master ya asignada: solo consulta.
  if (guias.mawb) {
    return (
      <TarjetaActividad
        {...tarjeta}
        estado="hecha"
        antesDeCampos={<Dato label="No. MAWB" valor={guias.mawb} />}
      />
    );
  }

  // Sin HAWB el backend no asigna master («No existe una guía asignada»).
  if (servicio !== "courier" && !guias.hawb) {
    return (
      <TarjetaActividad
        {...tarjeta}
        antesDeCampos={
          <Aviso
            texto={
              guias.cargando
                ? "Consultando guías…"
                : "Primero asigne la HAWB (OPS 1.1): la master se relaciona con ella."
            }
          />
        }
      />
    );
  }

  switch (servicio) {
    case "consolidado":
      return (
        <TarjetaActividad
          {...tarjeta}
          onAccion={() => void guias.asignar(seleccionada)}
          accionDeshabilitada={!seleccionada}
          procesando={guias.asignando}
          antesDeCampos={
            <MastersDisponibles
              masters={guias.masters}
              cargando={guias.cargandoMasters}
              seleccionada={seleccionada}
              onSeleccionar={setSeleccionada}
              onNueva={() => void guias.asignar()}
              procesando={guias.asignando}
            />
          }
        />
      );
    case "directo":
      return (
        <TarjetaActividad
          {...tarjeta}
          onAccion={() => void guias.asignar()}
          procesando={guias.asignando}
          antesDeCampos={
            <Aviso texto="Servicio directo: el sistema asigna la master al presionar «Asignar master»." />
          }
        />
      );
    default:
      return (
        <TarjetaActividad
          {...tarjeta}
          antesDeCampos={<Aviso texto="Courier: no lleva master (retiro en bodega)." />}
        />
      );
  }
}
