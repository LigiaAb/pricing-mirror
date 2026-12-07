"use client";

import * as React from "react";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import type { CampoGestion } from "../../shared/lib/interacciones";
import { useReservaEmbarque } from "../hooks/use-reserva-embarque";
import { FORMATOS_RESERVA } from "../lib/formatos-reserva";
import {
  CAMPOS_RESERVA_GENERAL,
  campoSolicitud,
  type DatosReserva,
  faltantes,
  formatoDeAerolinea,
  type RegistroReserva,
  valorInicial,
} from "../lib/reserva";
import { AvisoReserva, CamposReserva, gestionSinCampos, ResumenRegistro } from "./campos-reserva";

/* ==========================================================================
 * SOLICITUD DE RESERVA · OPS 2.1
 *
 * Conectado en parte (ver `lib/reserva.ts`): se elige el formato (General o el
 * de la aerolínea, `lib/formatos-reserva.ts`; por defecto el de la aerolínea
 * del tramo 1), sus campos se prellenan con los datos reales del embarque y
 * «Preparar solicitud» la registra en el histórico de la coordinación (queda
 * «Hecha»). Con solicitud registrada se consulta y se puede editar (registra
 * una nueva). Pendiente: el documento (Excel, PDF…) y el envío (OPS 2.2).
 * ========================================================================== */

/** Valor del Select para el formulario general (sin formato de aerolínea). */
const GENERAL = "General";

const PENDIENTE =
  "Se registra en el histórico del embarque. Pendiente: generar el documento (Excel, PDF…) y enviarlo (OPS 2.2, sin endpoint de correo en el back).";

function camposDeFormato(formato: string): readonly CampoGestion[] {
  const elegido = FORMATOS_RESERVA.find((item) => item.nombre === formato);
  return (elegido?.campos ?? CAMPOS_RESERVA_GENERAL).map(campoSolicitud);
}

/** Valores de los campos: los ya escritos (o registrados) y, si faltan, los del embarque. */
function valoresPara(
  campos: readonly CampoGestion[],
  previos: Record<string, string>,
  datos: DatosReserva,
): Record<string, string> {
  return Object.fromEntries(
    campos.map((campo) => [campo.label, previos[campo.label] || valorInicial(campo, datos)]),
  );
}

export function SolicitudReserva({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const reserva = useReservaEmbarque(embarque?.id ?? null, props.servicio);

  // Sin embarque (fuera de la vista general): maqueta.
  if (embarque == null) return <TarjetaActividad {...props} gestion={gestion} />;

  if (reserva.cargando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, "Preparar solicitud")}
        accionDeshabilitada
        antesDeCampos={<AvisoReserva texto="Consultando datos del embarque…" />}
      />
    );
  }

  return (
    <FormularioSolicitud
      // Se reinicia al cambiar de embarque o al registrar una solicitud nueva.
      key={`${embarque.id}-${reserva.solicitud?.id ?? "nueva"}`}
      {...props}
      gestion={gestion}
      datos={reserva.datos}
      solicitud={reserva.solicitud}
      registrar={reserva.registrarSolicitud}
      registrando={reserva.registrando}
    />
  );
}

function FormularioSolicitud({
  gestion,
  datos,
  solicitud,
  registrar,
  registrando,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  datos: DatosReserva;
  solicitud: RegistroReserva | null;
  registrar: (formato: string, valores: Record<string, string>) => Promise<boolean>;
  registrando: boolean;
}) {
  const formatoInicial =
    solicitud?.formato || formatoDeAerolinea(datos.aerolinea)?.nombre || GENERAL;
  const [editando, setEditando] = React.useState(solicitud == null);
  const [formato, setFormato] = React.useState(formatoInicial);
  const [valores, setValores] = React.useState(() =>
    valoresPara(camposDeFormato(formatoInicial), solicitud?.valores ?? {}, datos),
  );
  const campos = camposDeFormato(formato);
  const sinLlenar = faltantes(campos, valores);
  const id = `${props.actividad.id.replace(/\s+/g, "-").toLowerCase()}-formato`;

  // Registrada: solo consulta («Editar» vuelve al formulario con lo registrado).
  if (solicitud != null && !editando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, "Editar solicitud")}
        estado="hecha"
        onAccion={() => setEditando(true)}
        antesDeCampos={
          <ResumenRegistro
            registro={solicitud}
            campos={camposDeFormato(solicitud.formato || GENERAL)}
            titulo={`Solicitud registrada (formato ${solicitud.formato || GENERAL})`}
          />
        }
      />
    );
  }

  const cambiarFormato = (nuevo: string) => {
    setFormato(nuevo);
    setValores((previos) => valoresPara(camposDeFormato(nuevo), previos, datos));
  };

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, "Preparar solicitud", PENDIENTE)}
      onAccion={() => void registrar(formato, valoresPara(campos, valores, datos))}
      accionDeshabilitada={sinLlenar.length > 0}
      procesando={registrando}
      antesDeCampos={
        <div className="space-y-3">
          <Field className="max-w-sm">
            <FieldLabel htmlFor={id}>Formato de reserva (aerolínea)</FieldLabel>
            <Select value={formato} onValueChange={cambiarFormato}>
              <SelectTrigger id={id} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={GENERAL}>General</SelectItem>
                {FORMATOS_RESERVA.map((item) => (
                  <SelectItem key={item.nombre} value={item.nombre}>
                    {item.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <CamposReserva
            prefijo={`${props.actividad.id}-${formato}`}
            campos={campos}
            valores={valores}
            onCambio={(etiqueta, valor) =>
              setValores((previos) => ({ ...previos, [etiqueta]: valor }))
            }
          />
          {sinLlenar.length > 0 ? <AvisoReserva texto={`Falta: ${sinLlenar.join(", ")}.`} /> : null}
          {solicitud == null ? null : (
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
