"use client";

import * as React from "react";
import { Comparacion, CorreoCliente } from "../../bodegas/components/recepcion-bodega";
import { camposRecepcion, capturados } from "../../bodegas/lib/recepcion";
import {
  AvisoReserva,
  CamposReserva,
  gestionSinCampos,
  ResumenRegistro,
} from "../../operaciones/components/campos-reserva";
import { PdfGuiaFinal } from "../../operaciones/components/guia-final";
import { faltantes, type RegistroHistorico } from "../../operaciones/lib/reserva";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { useDespachoSalida } from "../hooks/use-despacho-salida";
import {
  type ActividadSalida,
  AVISO_SALIDA,
  asuntoSalida,
  CAMBIO_VUELO,
  CAMPOS_SALIDA,
  calculadosSalida,
  comparacionSalida,
  esActividadSalida,
  inicialesSalida,
  PENDIENTES_SALIDA,
  REFERENCIA_SALIDA,
  requisitosSalida,
  textoAvisoSalida,
  textoCambioVuelo,
} from "../lib/despacho-salida";

/* ==========================================================================
 * DESPACHO Y SALIDA · CBX 10.1 A CBX 10.7
 *
 * Un formulario para las actividades de la tab (ver `lib/despacho-salida.ts`)
 * con los campos de su gestión: lo capturado y lo calculado van al histórico
 * de la coordinación (queda «Hecha»). 10.1 compara con la reserva; 10.2 arma
 * el aviso de salida con el PDF de la guía; 10.3 guarda el vuelo en los tramos
 * y arma el aviso al cliente.
 * ========================================================================== */

type Salida = ReturnType<typeof useDespachoSalida>;

export function DespachoSalida({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const id = props.actividad.id;

  // Sin embarque (fuera de la vista general) o actividad no conectada: maqueta.
  if (embarque == null || !esActividadSalida(id)) {
    return <TarjetaActividad {...props} gestion={gestion} />;
  }
  return (
    <ConEmbarque
      {...props}
      gestion={gestion}
      actividadSalida={id}
      embarqueId={embarque.id}
      codFile={embarque.codFile || embarque.cod_file}
    />
  );
}

function ConEmbarque({
  actividadSalida,
  embarqueId,
  codFile,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadSalida: ActividadSalida;
  embarqueId: number;
  codFile: string;
}) {
  const salida = useDespachoSalida(embarqueId, props.servicio, actividadSalida);

  if (salida.cargando) {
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
    <FormularioSalida
      // Se reinicia al cambiar de embarque o al registrar uno nuevo.
      key={`${embarqueId}-${salida.registro?.id ?? "nuevo"}`}
      {...props}
      actividadSalida={actividadSalida}
      embarqueId={embarqueId}
      codFile={codFile}
      registrado={salida.registro}
      salida={salida}
    />
  );
}

/** Datos calculados (guías, vuelo real, CCA): solo consulta. */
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

function FormularioSalida({
  gestion,
  actividadSalida,
  embarqueId,
  codFile,
  registrado,
  salida,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadSalida: ActividadSalida;
  embarqueId: number;
  codFile: string;
  registrado: RegistroHistorico | null;
  salida: Salida;
}) {
  const { datos, registrosTab } = salida;
  const definicion = camposRecepcion(gestion, []);
  const { campos } = definicion;
  const accion = gestion.accion ?? "Registrar";
  const [editando, setEditando] = React.useState(registrado == null);
  const [valores, setValores] = React.useState<Record<string, string>>(() =>
    registrado == null
      ? inicialesSalida(actividadSalida, datos, registrosTab, codFile)
      : capturados(definicion, registrado.valores),
  );
  const calculados = calculadosSalida(actividadSalida, datos, registrosTab);
  const titulo = props.actividad.resultado;
  const referencia = REFERENCIA_SALIDA[actividadSalida] ?? "";
  // Aviso de salida: con los documentos; consolidado, sin la master.
  const pdf =
    actividadSalida === AVISO_SALIDA ? (
      <PdfGuiaFinal
        embarqueId={embarqueId}
        hawb={datos.hawb}
        mawb={datos.consolidado ? "" : datos.mawb}
      />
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
            <ResumenRegistro registro={registrado} campos={campos} titulo={titulo} />
            {actividadSalida === CAMBIO_VUELO ? null : (
              <Comparacion
                filas={comparacionSalida(actividadSalida, registrado.valores, datos)}
                referencia={referencia}
              />
            )}
            {pdf}
          </div>
        }
      />
    );
  }

  const completos = { ...calculados, ...valores };
  const pendientes = [
    ...faltantes(campos, valores),
    ...requisitosSalida(actividadSalida, datos, registrosTab, salida.conTramos),
  ];
  const cambiar = (etiqueta: string, valor: string) =>
    setValores((previos) => ({ ...previos, [etiqueta]: valor }));
  const prefijo = `${props.actividad.id}-salida`;
  const correo =
    actividadSalida === AVISO_SALIDA ? (
      <CorreoCliente
        actividad={props.actividad.id}
        destinatarios={valores[CAMPOS_SALIDA.destinatarios]}
        asunto={valores[CAMPOS_SALIDA.asunto] || asuntoSalida("Aviso de salida", codFile)}
        texto={textoAvisoSalida(datos, registrosTab)}
      />
    ) : actividadSalida === CAMBIO_VUELO ? (
      <CorreoCliente
        actividad={props.actividad.id}
        asunto={asuntoSalida("Cambio de vuelo", codFile)}
        texto={textoCambioVuelo(datos, valores)}
      />
    ) : null;

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, accion, PENDIENTES_SALIDA[actividadSalida])}
      onAccion={() => void salida.registrar(completos)}
      accionDeshabilitada={pendientes.length > 0}
      procesando={salida.registrando}
      antesDeCampos={
        <div className="space-y-3">
          <Calculados valores={calculados} />
          <CamposReserva prefijo={prefijo} campos={campos} valores={valores} onCambio={cambiar} />
          <Comparacion
            filas={comparacionSalida(actividadSalida, valores, datos)}
            referencia={referencia}
          />
          {correo}
          {pdf}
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
