"use client";

import * as React from "react";
import { Comparacion, CorreoCliente } from "../../bodegas/components/recepcion-bodega";
import { DOCUMENTOS_DUCA } from "../../bodegas/lib/despacho";
import { camposRecepcion, capturados } from "../../bodegas/lib/recepcion";
import {
  AvisoReserva,
  CamposReserva,
  gestionSinCampos,
  ResumenRegistro,
} from "../../operaciones/components/campos-reserva";
import { DocumentosAduana } from "../../operaciones/components/gestion-aduanera";
import { faltantes, type RegistroHistorico } from "../../operaciones/lib/reserva";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { useRecepcionCombex } from "../hooks/use-recepcion-combex";
import {
  type ActividadCombex,
  AVISO_CLIENTE_COMBEX,
  asuntoAvisoCombex,
  CAMPOS_COMBEX,
  calculadosCombex,
  comparacionCombex,
  esActividadCombex,
  noAplicaCombex,
  PENDIENTES_COMBEX,
  requisitosCombex,
  textoAvisoCombex,
} from "../lib/recepcion-combex";

/* ==========================================================================
 * RECEPCIÓN EN COMBEX · CBX 7.1 A 7.8
 *
 * Un formulario para las actividades conectadas de la tab (ver
 * `lib/recepcion-combex.ts`) con los campos de su gestión: lo capturado y lo
 * calculado van al histórico de la coordinación (queda «Hecha»). 7.2 y 7.6
 * comparan con bodega, 7.6 exige la DUCA escaneada y 7.8 arma el correo al
 * cliente con lo registrado.
 * ========================================================================== */

type Recepcion = ReturnType<typeof useRecepcionCombex>;

export function RecepcionCombex({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const id = props.actividad.id;

  // Sin embarque (fuera de la vista general) o actividad no conectada: maqueta.
  if (embarque == null || !esActividadCombex(id)) {
    return <TarjetaActividad {...props} gestion={gestion} />;
  }
  return (
    <ConEmbarque
      {...props}
      gestion={gestion}
      actividadCombex={id}
      embarqueId={embarque.id}
      codFile={embarque.codFile || embarque.cod_file}
    />
  );
}

function ConEmbarque({
  actividadCombex,
  embarqueId,
  codFile,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadCombex: ActividadCombex;
  embarqueId: number;
  codFile: string;
}) {
  const recepcion = useRecepcionCombex(embarqueId, codFile, actividadCombex);

  if (recepcion.cargando) {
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
    <FormularioCombex
      // Se reinicia al cambiar de embarque o al registrar uno nuevo.
      key={`${embarqueId}-${recepcion.registro?.id ?? "nuevo"}`}
      {...props}
      actividadCombex={actividadCombex}
      codFile={codFile}
      registrado={recepcion.registro}
      recepcion={recepcion}
    />
  );
}

/** Datos calculados (guías, piezas, peso de bodega, DUCA): solo consulta. */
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

function FormularioCombex({
  gestion,
  actividadCombex,
  codFile,
  registrado,
  recepcion,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadCombex: ActividadCombex;
  codFile: string;
  registrado: RegistroHistorico | null;
  recepcion: Recepcion;
}) {
  const { datos, aduana, registrosTab } = recepcion;
  const definicion = camposRecepcion(gestion, []);
  const { campos } = definicion;
  const accion = gestion.accion ?? "Registrar";
  const esAviso = actividadCombex === AVISO_CLIENTE_COMBEX;
  const [editando, setEditando] = React.useState(registrado == null);
  const [valores, setValores] = React.useState<Record<string, string>>(() =>
    registrado == null
      ? esAviso
        ? { [CAMPOS_COMBEX.asunto]: asuntoAvisoCombex(codFile) }
        : {}
      : capturados(definicion, registrado.valores),
  );
  const calculados = calculadosCombex(actividadCombex, datos, registrosTab);
  const titulo = props.actividad.resultado;
  const avisoNoAplica = noAplicaCombex(actividadCombex, datos) ? (
    <AvisoReserva texto="No aplica: la carga pasó por bodega (OPS 5.1); solo se registra si va directo a COMBEX." />
  ) : null;
  const documentos =
    actividadCombex === "CBX 7.6" ? (
      <DocumentosAduana
        keys={DOCUMENTOS_DUCA}
        subidos={aduana.documentos}
        editable={props.editable}
        subiendo={aduana.subiendoDocumento}
        onSubir={aduana.subirDocumento}
        onVer={aduana.verDocumento}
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
            <Comparacion
              filas={comparacionCombex(actividadCombex, registrado.valores, datos)}
              referencia="Bodega"
            />
            {documentos}
          </div>
        }
      />
    );
  }

  const completos = { ...calculados, ...valores };
  const pendientes = [
    ...faltantes(campos, valores),
    ...requisitosCombex(actividadCombex, datos, registrosTab),
  ];
  const cambiar = (etiqueta: string, valor: string) =>
    setValores((previos) => ({ ...previos, [etiqueta]: valor }));
  const prefijo = `${props.actividad.id}-combex`;
  const asunto = valores[CAMPOS_COMBEX.asunto] || asuntoAvisoCombex(codFile);

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, accion, PENDIENTES_COMBEX[actividadCombex])}
      onAccion={() => void recepcion.registrar(completos)}
      accionDeshabilitada={pendientes.length > 0}
      procesando={recepcion.registrando}
      antesDeCampos={
        <div className="space-y-3">
          {avisoNoAplica}
          {esAviso ? (
            <CorreoCliente
              actividad={props.actividad.id}
              asunto={asunto}
              texto={textoAvisoCombex(datos, registrosTab)}
            />
          ) : (
            <Calculados valores={calculados} />
          )}
          <CamposReserva prefijo={prefijo} campos={campos} valores={valores} onCambio={cambiar} />
          <Comparacion
            filas={comparacionCombex(actividadCombex, valores, datos)}
            referencia="Bodega"
          />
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
