"use client";

import { FileText } from "lucide-react";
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
import { CorreoActividad } from "../../shared/components/correo-actividad";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { usePreavisoEmbarque } from "../hooks/use-preaviso-embarque";
import {
  asuntoPreaviso,
  CAMPOS_CAPTURA_PREAVISO,
  CAMPOS_PREAVISO,
  DATOS_ENVIADOS,
  type DatosPreaviso,
  datosEnviados,
  faltantesPreaviso,
  formatoDeServicio,
  textoPreaviso,
} from "../lib/preaviso";
import type { RegistroHistorico } from "../lib/reserva";
import { AvisoReserva, CamposReserva, gestionSinCampos, ResumenRegistro } from "./campos-reserva";

/* ==========================================================================
 * PREAVISO AL DESTINO · OPS 3.1
 *
 * Conectado en parte (ver `lib/preaviso.ts`): datos reales del embarque,
 * agente en destino buscado en las entidades (proveedores), formato según el
 * servicio y registro en el histórico de la coordinación (queda «Hecha»).
 * El correo va con el panel común (`CorreoActividad`, tarea 2.2); el draft de
 * la guía (OPS 1.3) se genera aparte para adjuntarlo a mano.
 * ========================================================================== */

const PENDIENTE =
  "Se registra en el histórico del embarque. El correo va con «Enviar correo» (mientras no se habiliten las notificaciones solo se prepara: enviarlo desde el correo del usuario, con el draft de la guía).";

/** Proveedores: los agentes en destino se registran como proveedor. */
const TIPOS_AGENTE = [TIPO_ENTIDAD.PROVEEDOR, TIPO_ENTIDAD.PRE_PROVEEDOR] as const;

const buscarAgentes = (termino: string) => buscarEntidadesPorNombre(termino, TIPOS_AGENTE);

/** Lo registrado con los datos actuales del embarque (lo capturado manda). */
function valoresCompletos(
  valores: Record<string, string>,
  datos: DatosPreaviso,
): Record<string, string> {
  return { ...datosEnviados(datos), ...valores };
}

/** Solo lo capturado (al editar, los datos del embarque se toman de nuevo). */
function capturados(valores: Record<string, string>): Record<string, string> {
  const etiquetas: readonly string[] = Object.values(CAMPOS_PREAVISO);
  return Object.fromEntries(
    Object.entries(valores).filter(([etiqueta, valor]) => etiquetas.includes(etiqueta) && valor),
  );
}

function DatosEnvio({ valores }: { valores: Record<string, string> }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Object.values(DATOS_ENVIADOS).map((etiqueta) => (
        <Dato key={etiqueta} label={etiqueta} valor={valores[etiqueta] || "—"} />
      ))}
    </div>
  );
}

/** Correo del preaviso (panel común) con el botón para ver el draft y adjuntarlo. */
function AccionesEnvio({
  actividad,
  valores,
  verDraft,
  generandoDraft,
}: {
  actividad: string;
  valores: Record<string, string>;
  verDraft: () => void;
  generandoDraft: boolean;
}) {
  return (
    <CorreoActividad
      actividad={actividad}
      destinatarios={valores[CAMPOS_PREAVISO.correo]}
      asunto={asuntoPreaviso(valores)}
      texto={textoPreaviso(valores)}
      acciones={
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={generandoDraft}
          onClick={verDraft}
        >
          <FileText className="size-4" aria-hidden="true" />
          Ver draft para adjuntar
        </Button>
      }
    />
  );
}

export function PreavisoDestino({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const preaviso = usePreavisoEmbarque(embarque?.id ?? null, props.servicio);

  // Sin embarque (fuera de la vista general): maqueta.
  if (embarque == null) return <TarjetaActividad {...props} gestion={gestion} />;

  if (preaviso.cargando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, "Registrar preaviso")}
        accionDeshabilitada
        antesDeCampos={<AvisoReserva texto="Consultando datos del embarque…" />}
      />
    );
  }

  return (
    <FormularioPreaviso
      // Se reinicia al cambiar de embarque o al registrar un preaviso nuevo.
      key={`${embarque.id}-${preaviso.preaviso?.id ?? "nuevo"}`}
      {...props}
      gestion={gestion}
      datos={preaviso.datos}
      registrado={preaviso.preaviso}
      registrar={preaviso.registrar}
      registrando={preaviso.registrando}
      verDraft={preaviso.verDraft}
      generandoDraft={preaviso.generandoDraft}
    />
  );
}

function FormularioPreaviso({
  gestion,
  datos,
  registrado,
  registrar,
  registrando,
  verDraft,
  generandoDraft,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  datos: DatosPreaviso;
  registrado: RegistroHistorico | null;
  registrar: (formato: string, valores: Record<string, string>) => Promise<boolean>;
  registrando: boolean;
  verDraft: () => void;
  generandoDraft: boolean;
}) {
  const [editando, setEditando] = React.useState(registrado == null);
  const [valores, setValores] = React.useState<Record<string, string>>(() => ({
    [CAMPOS_PREAVISO.formato]: formatoDeServicio(props.servicio),
    ...capturados(registrado?.valores ?? {}),
  }));
  const agenteId = Number(valores[CAMPOS_PREAVISO.agenteId] ?? "");
  const agente: EntidadEncontrada | null =
    agenteId > 0
      ? { entidadId: agenteId, codigoEntidad: "", nombre: valores[CAMPOS_PREAVISO.agente] ?? "" }
      : null;
  const completos = valoresCompletos(valores, datos);
  const sinLlenar = faltantesPreaviso(completos, datos.hawb);
  const idAgente = `${props.actividad.id.replace(/\s+/g, "-").toLowerCase()}-agente`;

  // Registrado: solo consulta («Editar» vuelve al formulario con lo registrado).
  if (registrado != null && !editando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, "Editar preaviso")}
        estado="hecha"
        onAccion={() => setEditando(true)}
        antesDeCampos={
          <div className="space-y-3">
            <ResumenRegistro
              registro={registrado}
              campos={CAMPOS_CAPTURA_PREAVISO}
              titulo={`Preaviso registrado (${registrado.formato || "sin formato"})`}
            />
            <AccionesEnvio
              actividad={props.actividad.id}
              valores={registrado.valores}
              verDraft={verDraft}
              generandoDraft={generandoDraft}
            />
          </div>
        }
      />
    );
  }

  const cambiar = (etiqueta: string, valor: string) =>
    setValores((previos) => ({ ...previos, [etiqueta]: valor }));

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, "Registrar preaviso", PENDIENTE)}
      onAccion={() => void registrar(completos[CAMPOS_PREAVISO.formato] ?? "", completos)}
      accionDeshabilitada={sinLlenar.length > 0}
      procesando={registrando}
      antesDeCampos={
        <div className="space-y-3">
          <DatosEnvio valores={completos} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor={idAgente}>
                {CAMPOS_PREAVISO.agente} <span className="text-destructive">*</span>
              </FieldLabel>
              <AsyncComboboxInput<EntidadEncontrada>
                id={idAgente}
                value={agente}
                onChange={(elegido) =>
                  setValores((previos) => ({
                    ...previos,
                    [CAMPOS_PREAVISO.agente]: elegido?.nombre ?? "",
                    [CAMPOS_PREAVISO.agenteId]: elegido == null ? "" : String(elegido.entidadId),
                  }))
                }
                fetchOptions={buscarAgentes}
                queryKey="preaviso-agente-destino"
                getOptionValue={(opcion) => opcion.entidadId}
                getOptionLabel={(opcion) => opcion.nombre}
                getOptionDescription={(opcion) => opcion.codigoEntidad || undefined}
                minSearchLength={MIN_CARACTERES_BUSQUEDA_ENTIDAD}
                placeholder="Buscar agente (proveedor)..."
                searchPlaceholder="Escriba al menos 3 letras..."
                emptyMessage="Sin agentes con ese nombre"
                clearable
              />
            </Field>
          </div>
          <CamposReserva
            prefijo={`${props.actividad.id}-preaviso`}
            campos={CAMPOS_CAPTURA_PREAVISO}
            valores={valores}
            onCambio={cambiar}
          />
          {sinLlenar.length > 0 ? <AvisoReserva texto={`Falta: ${sinLlenar.join(", ")}.`} /> : null}
          <AccionesEnvio
            actividad={props.actividad.id}
            valores={completos}
            verDraft={verDraft}
            generandoDraft={generandoDraft}
          />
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
