"use client";

import * as React from "react";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import type { CampoGestion } from "../../shared/lib/interacciones";
import { useReservaEmbarque } from "../hooks/use-reserva-embarque";
import { CAMPOS_VALIDACION, faltantes, type RegistroReserva } from "../lib/reserva";
import {
  AvisoReserva,
  CamposReserva,
  gestionSinCampos,
  ResumenRegistro,
  valorLegible,
} from "./campos-reserva";

/* ==========================================================================
 * VALIDACIÓN DE LA RESERVA · OPS 2.3
 *
 * Conectado en parte (ver `lib/reserva.ts`): «Validar reserva» guarda Nro. Vuelo
 * y Fecha de vuelo en el tramo 1 (`actualizar-coordinacion-legs`, el mismo que
 * edita Rutas en la carta) y registra booking y condiciones en el histórico de
 * la coordinación (el back no tiene dónde guardar el booking). Con el registro,
 * «Hecha»; se puede editar (registra uno nuevo). Compara la fecha de vuelo con
 * la de la solicitud (OPS 2.1).
 * ========================================================================== */

/** Campos de OPS 2.3 (`lib/gestion-actividades.ts`), con las etiquetas que se registran. */
const CAMPOS: readonly CampoGestion[] = [
  { label: CAMPOS_VALIDACION.vuelo, requerido: true },
  { label: CAMPOS_VALIDACION.fecha, tipo: "fecha", requerido: true },
  { label: CAMPOS_VALIDACION.booking },
  { label: CAMPOS_VALIDACION.condiciones, tipo: "area" },
];

const CAMPO_FECHA = CAMPOS[1];

/** Fecha de salida de la solicitud (la etiqueta cambia según el formato). */
function fechaSolicitada(solicitud: RegistroReserva | null): string {
  const clave = Object.keys(solicitud?.valores ?? {}).find((etiqueta) =>
    /fecha (de )?salida/i.test(etiqueta),
  );
  return clave == null ? "" : (solicitud?.valores[clave] ?? "");
}

/** Mismo día (las fechas llegan ISO, con o sin hora). */
const mismoDia = (a: string, b: string): boolean => a.slice(0, 10) === b.slice(0, 10);

export function ValidacionReserva({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const reserva = useReservaEmbarque(embarque?.id ?? null, props.servicio);

  if (embarque == null) return <TarjetaActividad {...props} gestion={gestion} />;

  if (reserva.cargando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, "Validar reserva")}
        accionDeshabilitada
        antesDeCampos={<AvisoReserva texto="Consultando la reserva…" />}
      />
    );
  }

  if (!reserva.conTramos) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, "Validar reserva")}
        antesDeCampos={
          <AvisoReserva texto="El embarque no tiene tramos: agregue la ruta en la carta de instrucciones (vuelo y fecha se guardan en el tramo 1)." />
        }
      />
    );
  }

  return (
    <FormularioValidacion
      key={`${embarque.id}-${reserva.validacion?.id ?? "nueva"}`}
      {...props}
      gestion={gestion}
      inicial={
        reserva.validacion?.valores ?? {
          [CAMPOS_VALIDACION.vuelo]: reserva.vuelo,
          [CAMPOS_VALIDACION.fecha]: reserva.datos.fechaSalida,
        }
      }
      solicitud={reserva.solicitud}
      validacion={reserva.validacion}
      validar={reserva.validar}
      validando={reserva.validando}
    />
  );
}

function FormularioValidacion({
  gestion,
  inicial,
  solicitud,
  validacion,
  validar,
  validando,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  inicial: Record<string, string>;
  solicitud: RegistroReserva | null;
  validacion: RegistroReserva | null;
  validar: (valores: Record<string, string>) => Promise<boolean>;
  validando: boolean;
}) {
  const [editando, setEditando] = React.useState(validacion == null);
  const [valores, setValores] = React.useState(inicial);
  const sinLlenar = faltantes(CAMPOS, valores);

  const solicitada = fechaSolicitada(solicitud);
  const confirmada = valores[CAMPOS_VALIDACION.fecha] ?? "";
  const comparacion = (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Dato
        label="Solicitud de reserva"
        valor={solicitud == null ? "Sin solicitud" : valorLegible(CAMPO_FECHA, solicitada)}
      />
      <Dato label="Fecha de vuelo" valor={valorLegible(CAMPO_FECHA, confirmada)} />
      <Dato
        label="Diferencia"
        valor={
          solicitada === "" || confirmada === ""
            ? "—"
            : mismoDia(solicitada, confirmada)
              ? "Coincide"
              : "Distinta fecha"
        }
      />
    </div>
  );

  if (validacion != null && !editando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, "Editar validación")}
        estado="hecha"
        onAccion={() => setEditando(true)}
        antesDeCampos={
          <div className="space-y-3">
            {comparacion}
            <ResumenRegistro registro={validacion} campos={CAMPOS} titulo="Reserva validada" />
          </div>
        }
      />
    );
  }

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, "Validar reserva")}
      onAccion={() => void validar(valores)}
      accionDeshabilitada={sinLlenar.length > 0}
      procesando={validando}
      antesDeCampos={
        <div className="space-y-3">
          {comparacion}
          <CamposReserva
            prefijo={props.actividad.id}
            campos={CAMPOS}
            valores={valores}
            onCambio={(etiqueta, valor) =>
              setValores((previos) => ({ ...previos, [etiqueta]: valor }))
            }
          />
          {sinLlenar.length > 0 ? <AvisoReserva texto={`Falta: ${sinLlenar.join(", ")}.`} /> : null}
          <AvisoReserva texto="Nro. Vuelo y Fecha de vuelo se guardan en el tramo 1 del embarque; booking y condiciones, en su histórico." />
          {validacion == null ? null : (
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
