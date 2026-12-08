"use client";

import { Eye, FileCheck2, Loader2 } from "lucide-react";
import * as React from "react";
import {
  buscarEntidadesPorNombre,
  type EntidadEncontrada,
  MIN_CARACTERES_BUSQUEDA_ENTIDAD,
  TIPO_ENTIDAD,
} from "@/features/entidades";
import { AsyncComboboxInput } from "@/shared/components/form/fields/async-combobox-input";
import { Button } from "@/shared/components/ui/button";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { ZonaPdf } from "../../shared/components/instrucciones/documentos-area";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import {
  DOCUMENTOS_CARTA,
  type DocumentosSubidos,
} from "../../shared/lib/instrucciones/documentos";
import type { CampoGestion } from "../../shared/lib/interacciones";
import { useGestionAduanera } from "../hooks/use-gestion-aduanera";
import {
  type ActividadAduana,
  CAMPOS_ADUANA,
  camposConMonedas,
  capturadosAduana,
  DEFINICIONES_ADUANA,
  documentosDe,
  esActividadAduana,
  referenciaDeprex,
} from "../lib/aduana";
import { faltantes, type RegistroHistorico } from "../lib/reserva";
import { AvisoReserva, CamposReserva, gestionSinCampos, ResumenRegistro } from "./campos-reserva";

/* ==========================================================================
 * GESTIÓN ADUANERA · OPS 4.1–4.4 Y CBX 4.5
 *
 * Un formulario para las 5 actividades de la tab (ver `lib/aduana.ts`): lo
 * capturado va al histórico de la coordinación (queda «Hecha») y los PDF, a
 * los documentos de la coordinación. OPS 4.2 busca la agencia de aduana en los
 * proveedores; OPS 4.4 muestra las guías reales para compararlas con la DUCA.
 * ========================================================================== */

/** Las agencias de aduana se registran como proveedor. */
const TIPOS_AGENCIA = [TIPO_ENTIDAD.PROVEEDOR, TIPO_ENTIDAD.PRE_PROVEEDOR] as const;

const buscarAgencias = (termino: string) => buscarEntidadesPorNombre(termino, TIPOS_AGENCIA);

type Guias = { codFile: string; hawb: string; mawb: string };

/** Lo calculado que se registra con lo capturado (OPS 4.1: la referencia; OPS 4.4: las guías). */
function valoresCompletos(
  actividad: ActividadAduana,
  valores: Record<string, string>,
  guias: Guias,
): Record<string, string> {
  if (actividad === "OPS 4.1") {
    const referencia = referenciaDeprex(valores[CAMPOS_ADUANA.asociado] ?? "", guias);
    return { ...valores, [CAMPOS_ADUANA.referencia]: referencia };
  }
  if (actividad === "OPS 4.4") return { HAWB: guias.hawb, MAWB: guias.mawb, ...valores };
  return valores;
}

/** Campos requeridos sin valor y la referencia del DEPREX sin guía asignada. */
function sinLlenar(
  actividad: ActividadAduana,
  campos: readonly CampoGestion[],
  completos: Record<string, string>,
): string[] {
  const lista = faltantes(campos, completos);
  if (actividad === "OPS 4.2" && !completos[CAMPOS_ADUANA.agenciaId]) {
    lista.unshift(CAMPOS_ADUANA.agencia);
  }
  const asociado = completos[CAMPOS_ADUANA.asociado] ?? "";
  if (actividad === "OPS 4.1" && asociado !== "" && !completos[CAMPOS_ADUANA.referencia]) {
    lista.push(`${asociado} (aún sin asignar)`);
  }
  return lista;
}

/** Documentos de la actividad: subido (Ver PDF y reemplazar) o zona para subirlo. */
function DocumentosAduana({
  keys,
  subidos,
  editable,
  subiendo,
  onSubir,
  onVer,
}: {
  keys: readonly string[];
  subidos: DocumentosSubidos;
  editable: boolean;
  subiendo: string | null;
  onSubir: (key: string, archivo: File) => void;
  onVer: (urlArchivo: string) => void;
}) {
  const docs = DOCUMENTOS_CARTA.filter((doc) => keys.includes(doc.key));
  if (docs.length === 0) return null;
  return (
    <section className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Documentos del embarque</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {docs.map((doc) => {
          const url = subidos[doc.key]?.urlArchivo ?? "";
          const cargando = subiendo === doc.key;
          return (
            <div key={doc.key} className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-medium">
                  {url ? (
                    <FileCheck2 className="size-4 text-emerald-600" aria-hidden="true" />
                  ) : null}
                  {doc.nombre}
                </span>
                {url ? (
                  <Button type="button" size="sm" variant="ghost" onClick={() => onVer(url)}>
                    <Eye className="size-4" aria-hidden="true" />
                    Ver PDF
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">Pendiente</span>
                )}
              </div>
              {cargando ? (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Guardando…
                </p>
              ) : editable && subiendo == null ? (
                <ZonaPdf
                  compacta
                  etiqueta={url ? "Reemplazar el PDF" : "Arrastra el PDF o haz clic"}
                  onArchivo={(archivo) => onSubir(doc.key, archivo)}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function GestionAduanera({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const id = props.actividad.id;

  // Sin embarque (fuera de la vista general) o actividad ajena: maqueta.
  if (embarque == null || !esActividadAduana(id)) {
    return <TarjetaActividad {...props} gestion={gestion} />;
  }
  return (
    <ConEmbarque
      {...props}
      gestion={gestion}
      actividadAduana={id}
      embarqueId={embarque.id}
      codFile={embarque.codFile || embarque.cod_file}
    />
  );
}

function ConEmbarque({
  gestion,
  actividadAduana,
  embarqueId,
  codFile,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadAduana: ActividadAduana;
  embarqueId: number;
  codFile: string;
}) {
  const aduana = useGestionAduanera(embarqueId, codFile, actividadAduana);
  const definicion = DEFINICIONES_ADUANA[actividadAduana];

  if (aduana.cargando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, definicion.accion)}
        accionDeshabilitada
        antesDeCampos={<AvisoReserva texto="Consultando datos del embarque…" />}
      />
    );
  }

  return (
    <FormularioAduana
      // Se reinicia al cambiar de embarque o al registrar uno nuevo.
      key={`${embarqueId}-${aduana.registro?.id ?? "nuevo"}`}
      {...props}
      gestion={gestion}
      actividadAduana={actividadAduana}
      registrado={aduana.registro}
      aduana={aduana}
    />
  );
}

function FormularioAduana({
  gestion,
  actividadAduana,
  registrado,
  aduana,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadAduana: ActividadAduana;
  registrado: RegistroHistorico | null;
  aduana: ReturnType<typeof useGestionAduanera>;
}) {
  const definicion = DEFINICIONES_ADUANA[actividadAduana];
  const campos = camposConMonedas(definicion.campos, aduana.opcionesMoneda);
  const [editando, setEditando] = React.useState(registrado == null);
  const [valores, setValores] = React.useState<Record<string, string>>(() =>
    capturadosAduana(actividadAduana, registrado?.valores ?? {}),
  );
  const completos = valoresCompletos(actividadAduana, valores, aduana.guias);
  const pendientes = sinLlenar(actividadAduana, campos, completos);
  const prefijo = `${props.actividad.id}-aduana`;
  const documentos = (
    <DocumentosAduana
      keys={documentosDe(
        actividadAduana,
        registrado != null && !editando ? registrado.valores : valores,
      )}
      subidos={aduana.documentos}
      editable={props.editable}
      subiendo={aduana.subiendoDocumento}
      onSubir={aduana.subirDocumento}
      onVer={aduana.verDocumento}
    />
  );
  const guias =
    actividadAduana === "OPS 4.4" ? (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Dato label="HAWB" valor={aduana.guias.hawb || "—"} />
        <Dato label="MAWB" valor={aduana.guias.mawb || "—"} />
      </div>
    ) : null;

  // Registrado: solo consulta («Editar» vuelve al formulario con lo registrado).
  if (registrado != null && !editando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, "Editar")}
        estado="hecha"
        onAccion={() => setEditando(true)}
        antesDeCampos={
          <div className="space-y-3">
            <ResumenRegistro registro={registrado} campos={campos} titulo={definicion.registrado} />
            {documentos}
          </div>
        }
      />
    );
  }

  const cambiar = (etiqueta: string, valor: string) =>
    setValores((previos) => ({ ...previos, [etiqueta]: valor }));
  const agenciaId = Number(valores[CAMPOS_ADUANA.agenciaId] ?? "");
  const agencia: EntidadEncontrada | null =
    agenciaId > 0
      ? { entidadId: agenciaId, codigoEntidad: "", nombre: valores[CAMPOS_ADUANA.agencia] ?? "" }
      : null;
  const idAgencia = `${props.actividad.id.replace(/\s+/g, "-").toLowerCase()}-agencia`;
  const referencia = completos[CAMPOS_ADUANA.referencia];

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, definicion.accion, definicion.pendiente)}
      onAccion={() => void aduana.registrar(completos)}
      accionDeshabilitada={pendientes.length > 0}
      procesando={aduana.registrando}
      antesDeCampos={
        <div className="space-y-3">
          {guias}
          {actividadAduana === "OPS 4.2" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor={idAgencia}>
                  {CAMPOS_ADUANA.agencia} <span className="text-destructive">*</span>
                </FieldLabel>
                <AsyncComboboxInput<EntidadEncontrada>
                  id={idAgencia}
                  value={agencia}
                  onChange={(elegida) =>
                    setValores((previos) => ({
                      ...previos,
                      [CAMPOS_ADUANA.agencia]: elegida?.nombre ?? "",
                      [CAMPOS_ADUANA.agenciaId]: elegida == null ? "" : String(elegida.entidadId),
                    }))
                  }
                  fetchOptions={buscarAgencias}
                  queryKey="aduana-agencia"
                  getOptionValue={(opcion) => opcion.entidadId}
                  getOptionLabel={(opcion) => opcion.nombre}
                  getOptionDescription={(opcion) => opcion.codigoEntidad || undefined}
                  minSearchLength={MIN_CARACTERES_BUSQUEDA_ENTIDAD}
                  placeholder="Buscar agencia (proveedor)..."
                  searchPlaceholder="Escriba al menos 3 letras..."
                  emptyMessage="Sin agencias con ese nombre"
                  clearable
                />
              </Field>
            </div>
          ) : null}
          <CamposReserva prefijo={prefijo} campos={campos} valores={valores} onCambio={cambiar} />
          {referencia ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Dato label={CAMPOS_ADUANA.referencia} valor={referencia} />
            </div>
          ) : null}
          {documentos}
          {pendientes.length > 0 ? (
            <AvisoReserva texto={`Falta: ${pendientes.join(", ")}.`} />
          ) : null}
          {registrado == null ? null : (
            <button
              type="button"
              className="text-xs text-muted-foreground underline underline-offset-2"
              onClick={() => setEditando(false)}
            >
              Cancelar edición
            </button>
          )}
        </div>
      }
    />
  );
}
