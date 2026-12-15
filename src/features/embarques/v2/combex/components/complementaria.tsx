"use client";

import * as React from "react";
import { CorreoCliente } from "../../bodegas/components/recepcion-bodega";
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
import { useComplementaria } from "../hooks/use-complementaria";
import {
  type ActividadComplementaria,
  ASUNTOS,
  asuntoComplementaria,
  CON_DOCUMENTO,
  calculadosComplementaria,
  DOCUMENTO_COMPLEMENTARIA,
  esActividadComplementaria,
  PENDIENTES_COMPLEMENTARIA,
  requisitosComplementaria,
  textoComplementaria,
} from "../lib/complementaria";

/* ==========================================================================
 * COMPLEMENTARIA · CBX 11.1 A CBX 11.5
 *
 * Un formulario para las actividades de la tab (ver `lib/complementaria.ts`)
 * con los campos de su gestión: lo capturado y lo calculado van al histórico
 * de la coordinación (queda «Hecha»). 11.2, 11.3 y 11.5 arman su correo; 11.2
 * y 11.5 suben la DUCA complementaria a la coordinación.
 * ========================================================================== */

type ComplementariaDatos = ReturnType<typeof useComplementaria>;

export function Complementaria({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const id = props.actividad.id;

  // Sin embarque (fuera de la vista general) o actividad no conectada: maqueta.
  if (embarque == null || !esActividadComplementaria(id)) {
    return <TarjetaActividad {...props} gestion={gestion} />;
  }
  return (
    <ConEmbarque
      {...props}
      gestion={gestion}
      actividadComplementaria={id}
      embarqueId={embarque.id}
      codFile={embarque.codFile || embarque.cod_file}
    />
  );
}

function ConEmbarque({
  actividadComplementaria,
  embarqueId,
  codFile,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadComplementaria: ActividadComplementaria;
  embarqueId: number;
  codFile: string;
}) {
  const complementaria = useComplementaria(embarqueId, codFile, actividadComplementaria);

  if (complementaria.cargando) {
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
    <FormularioComplementaria
      // Se reinicia al cambiar de embarque o al registrar uno nuevo.
      key={`${embarqueId}-${complementaria.registro?.id ?? "nuevo"}`}
      {...props}
      actividadComplementaria={actividadComplementaria}
      codFile={codFile}
      registrado={complementaria.registro}
      complementaria={complementaria}
    />
  );
}

/** Datos calculados (guías, DEPREX, agencia, días): solo consulta. */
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

function FormularioComplementaria({
  gestion,
  actividadComplementaria,
  codFile,
  registrado,
  complementaria,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadComplementaria: ActividadComplementaria;
  codFile: string;
  registrado: RegistroHistorico | null;
  complementaria: ComplementariaDatos;
}) {
  const { datos, aduana, registrosTab } = complementaria;
  const definicion = camposRecepcion(gestion, []);
  const { campos } = definicion;
  const accion = gestion.accion ?? "Registrar";
  const [editando, setEditando] = React.useState(registrado == null);
  const [valores, setValores] = React.useState<Record<string, string>>(() =>
    registrado == null ? {} : capturados(definicion, registrado.valores),
  );
  const calculados = calculadosComplementaria(actividadComplementaria, datos, registrosTab);
  const titulo = props.actividad.resultado;
  const documentos = CON_DOCUMENTO.includes(actividadComplementaria) ? (
    <DocumentosAduana
      keys={[DOCUMENTO_COMPLEMENTARIA]}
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
            {documentos}
          </div>
        }
      />
    );
  }

  const completos = { ...calculados, ...valores };
  const pendientes = [
    ...faltantes(campos, valores),
    ...requisitosComplementaria(actividadComplementaria, datos, registrosTab),
  ];
  const cambiar = (etiqueta: string, valor: string) =>
    setValores((previos) => ({ ...previos, [etiqueta]: valor }));
  const prefijo = `${props.actividad.id}-complementaria`;
  const tituloCorreo = ASUNTOS[actividadComplementaria];
  const correo =
    tituloCorreo == null ? null : (
      <CorreoCliente
        actividad={props.actividad.id}
        asunto={asuntoComplementaria(tituloCorreo, codFile)}
        texto={textoComplementaria(actividadComplementaria, datos, registrosTab, valores)}
      />
    );

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(
        gestion,
        accion,
        PENDIENTES_COMPLEMENTARIA[actividadComplementaria],
      )}
      onAccion={() => void complementaria.registrar(completos)}
      accionDeshabilitada={pendientes.length > 0}
      procesando={complementaria.registrando}
      antesDeCampos={
        <div className="space-y-3">
          <Calculados valores={calculados} />
          <CamposReserva prefijo={prefijo} campos={campos} valores={valores} onCambio={cambiar} />
          {documentos}
          {correo}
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
