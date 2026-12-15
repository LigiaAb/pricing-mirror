"use client";

import * as React from "react";
import { Comparacion, CorreoCliente } from "../../bodegas/components/recepcion-bodega";
import { camposRecepcion, capturados } from "../../bodegas/lib/recepcion";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { useArriboCierre } from "../hooks/use-arribo-cierre";
import {
  type ActividadCierre,
  ARRIBO,
  AVISO_LLEGADA,
  asuntoCierre,
  calculadosCierre,
  comparacionCierre,
  esActividadCierre,
  PENDIENTES_CIERRE,
  requisitosCierre,
  textoAvisoLlegada,
} from "../lib/arribo-cierre";
import { faltantes, type RegistroHistorico } from "../lib/reserva";
import { AvisoReserva, CamposReserva, gestionSinCampos, ResumenRegistro } from "./campos-reserva";

/* ==========================================================================
 * ARRIBO Y CIERRE · CBX 12.1 A OPS 12.7
 *
 * Un formulario para las actividades de la tab (ver `lib/arribo-cierre.ts`)
 * con los campos de su gestión: lo capturado y lo calculado van al histórico
 * de la coordinación (queda «Hecha»). 12.1 compara la llegada con la ETA;
 * 12.2 arma el aviso de llegada al cliente.
 * ========================================================================== */

type Cierre = ReturnType<typeof useArriboCierre>;

export function ArriboCierre({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const id = props.actividad.id;

  // Sin embarque (fuera de la vista general) o actividad no conectada: maqueta.
  if (embarque == null || !esActividadCierre(id)) {
    return <TarjetaActividad {...props} gestion={gestion} />;
  }
  return (
    <ConEmbarque
      {...props}
      gestion={gestion}
      actividadCierre={id}
      embarqueId={embarque.id}
      codFile={embarque.codFile || embarque.cod_file}
    />
  );
}

function ConEmbarque({
  actividadCierre,
  embarqueId,
  codFile,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadCierre: ActividadCierre;
  embarqueId: number;
  codFile: string;
}) {
  const cierre = useArriboCierre(embarqueId, props.servicio, actividadCierre);

  if (cierre.cargando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(props.gestion, props.gestion.accion ?? "Registrar")}
        accionDeshabilitada
        antesDeCampos={<AvisoReserva texto="Consultando datos del embarque…" />}
      />
    );
  }
  return (
    <FormularioCierre
      // Se reinicia al cambiar de embarque o al registrar uno nuevo.
      key={`${embarqueId}-${cierre.registro?.id ?? "nuevo"}`}
      {...props}
      actividadCierre={actividadCierre}
      codFile={codFile}
      registrado={cierre.registro}
      cierre={cierre}
    />
  );
}

/** Datos calculados (guías, ETA, tarifas, fechas reales, OC): solo consulta. */
function Calculados({ valores }: { valores: Record<string, string> }) {
  const entradas = Object.entries(valores);
  if (entradas.length === 0) return null;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {entradas.map(([etiqueta, valor]) => (
        <Dato key={etiqueta} label={etiqueta} valor={valor || "—"} />
      ))}
    </div>
  );
}

function FormularioCierre({
  gestion,
  actividadCierre,
  codFile,
  registrado,
  cierre,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadCierre: ActividadCierre;
  codFile: string;
  registrado: RegistroHistorico | null;
  cierre: Cierre;
}) {
  const { datos, registrosTab } = cierre;
  const definicion = camposRecepcion(gestion, []);
  const { campos } = definicion;
  const accion = gestion.accion ?? "Registrar";
  const [editando, setEditando] = React.useState(registrado == null);
  const [valores, setValores] = React.useState<Record<string, string>>(() =>
    registrado == null ? {} : capturados(definicion, registrado.valores),
  );
  const calculados = calculadosCierre(actividadCierre, datos, registrosTab);
  const titulo = props.actividad.resultado;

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
            <ResumenRegistro registro={registrado} campos={campos} titulo={titulo} />
            <Comparacion
              filas={comparacionCierre(actividadCierre, registrado.valores, datos)}
              referencia="ETA"
            />
          </div>
        }
      />
    );
  }

  const completos = { ...calculados, ...valores };
  const pendientes = [
    ...faltantes(campos, valores),
    ...requisitosCierre(actividadCierre, datos, registrosTab, valores),
  ];
  const cambiar = (etiqueta: string, valor: string) =>
    setValores((previos) => ({ ...previos, [etiqueta]: valor }));
  const prefijo = `${props.actividad.id}-cierre`;

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, accion, PENDIENTES_CIERRE[actividadCierre])}
      onAccion={() => void cierre.registrar(completos)}
      accionDeshabilitada={pendientes.length > 0}
      procesando={cierre.registrando}
      antesDeCampos={
        <div className="space-y-3">
          <Calculados valores={calculados} />
          <CamposReserva prefijo={prefijo} campos={campos} valores={valores} onCambio={cambiar} />
          {actividadCierre === ARRIBO ? (
            <Comparacion
              filas={comparacionCierre(actividadCierre, valores, datos)}
              referencia="ETA"
            />
          ) : null}
          {actividadCierre === AVISO_LLEGADA ? (
            <CorreoCliente
              actividad={props.actividad.id}
              asunto={asuntoCierre("Aviso de llegada", codFile)}
              texto={textoAvisoLlegada(datos, registrosTab)}
            />
          ) : null}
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
