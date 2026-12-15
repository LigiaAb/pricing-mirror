"use client";

import { Lock, MousePointerClick, TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import * as React from "react";
import { decodeId, encodeId } from "@/shared/lib/sqids";
import { EmbarqueContext } from "../../shared/components/embarque-context";
import { OperacionContext } from "../../shared/components/operacion-context";
import { AbrirTrackingContext } from "../../shared/components/tarjeta-actividad";
import type { EmbarqueMaqueta, PerfilEmbarque } from "../../shared/lib/tipos";
import { useAccesoEmbarque } from "../hooks/use-acceso-embarque";
import { useEmbarquesTracking } from "../hooks/use-embarques-tracking";
import { nombreOperacionDeEmbarque, operacionDeEmbarque } from "../lib/registro-operaciones";
import { DetalleActividadesSheet } from "./detalle-actividades-sheet";
import { EmbarquesTable } from "./embarques-table";
import { ResumenEmbarque } from "./resumen-embarque";
import { TabsEmbarque } from "./tabs-embarque";
import { type ActualizarEstadoTracking, TrackingSheet } from "./tracking-sheet";

/* ==========================================================================
 * VISTA GENERAL DE EMBARQUES (MAQUETA; TABLA Y TRACKING CONECTADOS)
 *
 * 1. Tabla de embarques.
 * 2. Resumen del seleccionado + tracking general (solo visual).
 * 3. Tabs con los pasos de gestión (según los permisos del usuario).
 * 4. Sheet lateral con el tracking interactivo existente (`TrackingDetalle`).
 * 5. Sheet lateral con el detalle de actividades del Excel (aparte).
 *
 * Pasos, tabs y actividades salen de la operación del embarque seleccionado
 * (`lib/registro-operaciones.ts`), que se entrega con `OperacionContext`.
 * Los perfiles (Operaciones, Bodegas, Combex; varios = unión) y Ver/Editar
 * salen de los permisos del menú (`useAccesoEmbarque`).
 * Tabla y tracking interactivo con coordinaciones reales (`useEmbarquesTracking`);
 * lo demás (resumen, tabs, Información) sigue con datos de `lib/datos-maqueta.ts`.
 * El seleccionado va en la URL (`?embarque=<sqid de la coordinación>`) para compartirlo
 * o recargar sin perderlo; se cambia con `history.replaceState` (sin historial ni
 * petición al servidor).
 * ========================================================================== */

/** Query param con el embarque seleccionado (id de la coordinación codificado con sqids). */
const PARAM_EMBARQUE = "embarque";

type VistaGeneralProps = {
  /**
   * @deprecated Se ignora: el perfil sale de los permisos del usuario
   * (`useAccesoEmbarque`). Se puede quitar de la página.
   */
  perfil?: PerfilEmbarque | undefined;
  /** Tipo de tracking para `TrackingDetalle`. Sin valor: el del transporte del embarque. */
  codTipoTracking?: number | undefined;
  /**
   * Al mover el tracking. Sin valor: lo guarda `useEmbarquesTracking` (mismos
   * endpoints que el módulo actual) y reconsulta.
   */
  onActualizarEstadoTracking?: ActualizarEstadoTracking | undefined;
};

/** `useSearchParams` necesita `Suspense` para no romper el prerender de la página. */
export const VistaGeneral = (props: VistaGeneralProps) => (
  <React.Suspense fallback={null}>
    <VistaGeneralContenido {...props} />
  </React.Suspense>
);

const VistaGeneralContenido = ({
  codTipoTracking,
  onActualizarEstadoTracking,
}: VistaGeneralProps) => {
  const accesoEmbarque = useAccesoEmbarque();
  const acceso = accesoEmbarque.estado === "listo" ? accesoEmbarque.acceso : null;
  const tracking = useEmbarquesTracking();
  const { embarques } = tracking;
  // Por id (desde la URL): tras reconsultar, el seleccionado se toma de la lista nueva.
  const searchParams = useSearchParams();
  const seleccionadoId = decodeId(searchParams.get(PARAM_EMBARQUE) ?? "");
  const seleccionado = React.useMemo(
    () => embarques.find((embarque) => embarque.id === seleccionadoId) ?? null,
    [embarques, seleccionadoId],
  );
  const [tab, setTab] = React.useState("informacion");
  const [trackingOpen, setTrackingOpen] = React.useState(false);
  const [actividadesOpen, setActividadesOpen] = React.useState(false);

  const abrirTracking = React.useCallback(() => setTrackingOpen(true), []);
  const operacion = seleccionado ? operacionDeEmbarque(seleccionado) : null;

  const seccionRef = React.useRef<HTMLDivElement | null>(null);

  const seleccionar = React.useCallback((embarque: EmbarqueMaqueta) => {
    const params = new URLSearchParams(window.location.search);
    params.set(PARAM_EMBARQUE, encodeId(embarque.id));
    window.history.replaceState(null, "", `?${params.toString()}`);
    setTab("informacion");
  }, []);

  // Con el embarque ya en la lista (al entrar con `?embarque=` la sección aparece al cargar).
  const idEnLista = seleccionado?.id;
  React.useEffect(() => {
    if (idEnLista == null) return;
    seccionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [idEnLista]);

  if (accesoEmbarque.estado === "sin-permiso") {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted bg-card p-6 text-center text-sm text-muted-foreground">
        <Lock className="size-5" aria-hidden="true" />
        No tiene permisos para Embarques (Operaciones, Bodega o Combex). Solicítelos a su
        administrador.
      </div>
    );
  }

  return (
    <OperacionContext value={operacion}>
      <div className="space-y-4 w-full">
        {/* ================================================================
          LISTADO
      ================================================================= */}
        <section className="rounded-lg border bg-card p-4 shadow-sm">
          <EmbarquesTable
            data={embarques}
            seleccionado={seleccionado}
            onSeleccionar={seleccionar}
            cargando={tracking.cargando}
            recargando={tracking.recargando}
            onRecargar={() => void tracking.recargar()}
          />
        </section>

        {/* ================================================================
          EMBARQUE SELECCIONADO
      ================================================================= */}
        {seleccionado && operacion && acceso ? (
          <div ref={seccionRef} className="space-y-4">
            <ResumenEmbarque
              embarque={seleccionado}
              onVerTracking={() => setTrackingOpen(true)}
              onVerActividades={() => setActividadesOpen(true)}
            />

            <section className="rounded-lg border bg-card p-2 shadow-sm">
              <EmbarqueContext value={seleccionado}>
                <AbrirTrackingContext value={abrirTracking}>
                  {/* Por embarque: lo capturado en las tarjetas no pasa a otro embarque. */}
                  <TabsEmbarque
                    key={seleccionado.id}
                    embarque={seleccionado}
                    acceso={acceso}
                    value={tab}
                    onValueChange={setTab}
                  />
                </AbrirTrackingContext>
              </EmbarqueContext>
            </section>
          </div>
        ) : seleccionado && acceso == null ? null : seleccionado ? (
          <div
            ref={seccionRef}
            className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted bg-card p-6 text-center text-sm text-muted-foreground"
          >
            <TriangleAlert className="size-5" aria-hidden="true" />
            Operación sin configurar: la de este embarque ({nombreOperacionDeEmbarque(seleccionado)}
            ) aún no tiene pasos ni actividades definidos.
          </div>
        ) : (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted bg-card p-6 text-sm text-muted-foreground">
            <MousePointerClick className="size-5" aria-hidden="true" />
            Seleccione un embarque de la tabla para ver su información.
          </div>
        )}

        <TrackingSheet
          open={trackingOpen}
          onOpenChange={setTrackingOpen}
          embarque={seleccionado}
          codTipo={codTipoTracking ?? tracking.codTipoDe(seleccionado)}
          onActualizarEstado={onActualizarEstadoTracking ?? tracking.actualizar}
        />

        {acceso ? (
          <DetalleActividadesSheet
            open={actividadesOpen}
            onOpenChange={setActividadesOpen}
            embarque={seleccionado}
            acceso={acceso}
          />
        ) : null}
      </div>
    </OperacionContext>
  );
};
