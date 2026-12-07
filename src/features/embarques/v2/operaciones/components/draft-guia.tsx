"use client";

import { Info } from "lucide-react";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { type DatosDraftGuia, useDraftGuia } from "../hooks/use-draft-guia";

/* ==========================================================================
 * DRAFT DE LA GUÍA · OPS 1.3
 *
 * Conectado con el generador de la guía aérea del módulo actual
 * (`hooks/use-draft-guia.ts` → `usePdfEmbarque`): «Generar draft» abre el PDF
 * con los datos reales del embarque y la marca de agua «DRAFT».
 * Antes del botón, los datos que pide el control (remitente, consignatario,
 * piezas, peso y destino) y las guías, para revisarlos.
 * El back no registra que el draft se generó: el estado sigue el del paso.
 * ========================================================================== */

const SIN_DATO = "—";

function valor(textoValor: string, cargando: boolean): string {
  if (textoValor) return textoValor;
  return cargando ? "Consultando…" : SIN_DATO;
}

function DatosControl({ datos, cargando }: { datos: DatosDraftGuia; cargando: boolean }) {
  const peso = datos.peso > 0 ? `${datos.peso} ${datos.unidadPeso}`.trim() : "";
  const bultos = datos.bultos > 0 ? String(datos.bultos) : "";

  return (
    <section className="space-y-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Dato label="Shipper" valor={valor(datos.shipper, cargando)} />
        <Dato label="Consignatario" valor={valor(datos.consignatario, cargando)} />
        <Dato label="Cantidad (bultos)" valor={valor(bultos, cargando)} />
        <Dato label="Peso bruto" valor={valor(peso, cargando)} />
        <Dato label="Aeropuerto Destino" valor={valor(datos.destino, cargando)} />
        <Dato label="No. HAWB" valor={valor(datos.hawb, cargando)} />
        <Dato label="No. MAWB" valor={valor(datos.mawb, cargando)} />
      </div>
      {!cargando && !datos.hawb ? (
        <p className="flex items-start gap-2 rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Sin HAWB (OPS 1.1) el draft sale sin número de guía.
        </p>
      ) : null}
    </section>
  );
}

export function DraftGuia({ gestion, ...props }: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const draft = useDraftGuia(embarque?.id ?? null);

  return (
    <TarjetaActividad
      {...props}
      gestion={gestion}
      {...(embarque ? { onAccion: () => void draft.generar() } : {})}
      accionDeshabilitada={draft.cargando}
      procesando={draft.generando}
      antesDeCampos={<DatosControl datos={draft.datos} cargando={draft.cargando} />}
    />
  );
}
