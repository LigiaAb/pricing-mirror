"use client";

import { formatearFechaHora, quitarZonaHoraria } from "@/shared/lib/date";
import { CorreoActividad } from "../../shared/components/correo-actividad";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { useCorreosReserva } from "../hooks/use-correos-reserva";
import { useReservaEmbarque } from "../hooks/use-reserva-embarque";
import {
  type ActividadCorreoReserva,
  asuntoCorreoReserva,
  esActividadCorreoReserva,
  PENDIENTE_CORREO_RESERVA,
  REQUISITO_CORREO_RESERVA,
  textoConfirmacionReserva,
  textoSolicitudReserva,
} from "../lib/correos-reserva";
import { AvisoReserva, gestionSinCampos } from "./campos-reserva";

/* ==========================================================================
 * CORREOS DE LA RESERVA · OPS 2.2 Y OPS 2.4 (ver `lib/correos-reserva.ts`)
 *
 * OPS 2.2 manda la solicitud (OPS 2.1) a la línea aérea o proveedor y OPS 2.4
 * la confirmación (OPS 2.3) al cliente con el panel común de correo. El botón
 * de la tarjeta registra el envío hecho desde el correo del usuario.
 * ========================================================================== */

const fechaLegible = (valor: string): string =>
  valor === "" ? "" : formatearFechaHora(quitarZonaHoraria(valor)) || valor;

export function CorreoReserva({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const id = props.actividad.id;
  // Sin embarque (fuera de la vista general): maqueta.
  if (embarque == null || !esActividadCorreoReserva(id)) {
    return <TarjetaActividad {...props} gestion={gestion} />;
  }
  return (
    <TarjetaCorreoReserva
      {...props}
      gestion={gestion}
      actividadCorreo={id}
      embarqueId={embarque.id}
      codFile={embarque.codFile}
    />
  );
}

function TarjetaCorreoReserva({
  gestion,
  actividadCorreo,
  embarqueId,
  codFile,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadCorreo: ActividadCorreoReserva;
  embarqueId: number;
  codFile: string;
}) {
  const reserva = useReservaEmbarque(embarqueId, props.servicio);
  const correos = useCorreosReserva(embarqueId, actividadCorreo);
  const base = actividadCorreo === "OPS 2.2" ? reserva.solicitud : reserva.validacion;
  const hecha = correos.enviado != null || correos.registrado != null;
  const accion = hecha ? "Registrar envío de nuevo" : "Registrar envío";

  if (reserva.cargando || correos.cargando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, accion)}
        accionDeshabilitada
        antesDeCampos={<AvisoReserva texto="Consultando la reserva…" />}
      />
    );
  }

  if (base == null) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, accion)}
        accionDeshabilitada
        antesDeCampos={
          <AvisoReserva texto={`Falta registrar ${REQUISITO_CORREO_RESERVA[actividadCorreo]}.`} />
        }
      />
    );
  }

  const asunto = asuntoCorreoReserva(actividadCorreo, reserva.datos, codFile);
  const texto =
    actividadCorreo === "OPS 2.2"
      ? textoSolicitudReserva(base)
      : textoConfirmacionReserva(base, reserva.datos);
  const constancia =
    correos.enviado != null
      ? `Correo enviado el ${fechaLegible(correos.enviado.fecha) || "—"}${
          correos.enviado.usuario ? ` por ${correos.enviado.usuario}` : ""
        }.`
      : correos.registrado != null
        ? `Envío registrado (desde el correo del usuario) el ${
            fechaLegible(correos.registrado.fecha) || "—"
          }${correos.registrado.usuario ? ` por ${correos.registrado.usuario}` : ""}.`
        : null;

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, accion, PENDIENTE_CORREO_RESERVA)}
      {...(hecha ? { estado: "hecha" as const } : {})}
      onAccion={() =>
        correos.registrarEnvio({ "Enviado desde": "Correo del usuario", Asunto: asunto })
      }
      procesando={correos.registrando}
      antesDeCampos={
        <div className="space-y-3">
          {constancia == null ? null : <AvisoReserva texto={constancia} />}
          <CorreoActividad actividad={actividadCorreo} asunto={asunto} texto={texto} />
        </div>
      }
    />
  );
}
