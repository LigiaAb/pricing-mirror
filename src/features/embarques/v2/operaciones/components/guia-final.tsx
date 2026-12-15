"use client";

import { FileText } from "lucide-react";
import * as React from "react";
import { usePdfEmbarque } from "@/features/embarques/hooks/use-pdf-embarque";
import { Button } from "@/shared/components/ui/button";
import { Comparacion, CorreoCliente } from "../../bodegas/components/recepcion-bodega";
import { camposRecepcion, capturados } from "../../bodegas/lib/recepcion";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { useGuiaFinal } from "../hooks/use-guia-final";
import { useReservaEmbarque } from "../hooks/use-reserva-embarque";
import {
  type ActividadGuiaFinal,
  AVISO_CLIENTE_GUIA,
  asuntoAvisoGuia,
  CAMPOS_GUIA_FINAL,
  CON_PDF_GUIA,
  calculadosGuiaFinal,
  comparacionGuiaFinal,
  type DatosGuiaFinal,
  DOCUMENTOS_GUIA_FINAL,
  datosSeguro,
  esActividadGuiaFinal,
  inicialesGuiaFinal,
  PENDIENTES_GUIA_FINAL,
  type RegistrosGuiaFinal,
  requisitosGuiaFinal,
  textoAvisoGuia,
} from "../lib/guia-final";
import { faltantes, type RegistroHistorico } from "../lib/reserva";
import { AvisoReserva, CamposReserva, gestionSinCampos, ResumenRegistro } from "./campos-reserva";
import { DocumentosAduana } from "./gestion-aduanera";
import { DatosParaProveedor, GestionSeguro } from "./gestion-seguro";

/* ==========================================================================
 * GUÍA FINAL Y DOCUMENTACIÓN · OPS 9.1 A CBX 9.10
 *
 * Un formulario para las actividades de la tab (ver `lib/guia-final.ts`) con
 * los campos de su gestión: lo capturado y lo calculado van al histórico de la
 * coordinación (queda «Hecha»). 9.1 compara con el draft; 9.2 y CBX 9.7 abren
 * el PDF de la guía final; 9.3 arma el correo al cliente; 9.4 y CBX 9.6 suben
 * su documento a la coordinación.
 * ========================================================================== */

type GuiaFinalDatos = ReturnType<typeof useGuiaFinal>;

export function GuiaFinal({ gestion, ...props }: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const id = props.actividad.id;

  // Sin embarque (fuera de la vista general) o actividad no conectada: maqueta.
  if (embarque == null || !esActividadGuiaFinal(id)) {
    return id === "OPS 9.4" ? (
      <GestionSeguro {...props} gestion={gestion} />
    ) : (
      <TarjetaActividad {...props} gestion={gestion} />
    );
  }
  return (
    <ConEmbarque
      {...props}
      gestion={gestion}
      actividadGuia={id}
      embarqueId={embarque.id}
      codFile={embarque.codFile || embarque.cod_file}
      cliente={embarque.cliente}
    />
  );
}

function ConEmbarque({
  actividadGuia,
  embarqueId,
  codFile,
  cliente,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadGuia: ActividadGuiaFinal;
  embarqueId: number;
  codFile: string;
  cliente: string;
}) {
  const guia = useGuiaFinal(embarqueId, codFile, actividadGuia);

  if (guia.cargando) {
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
    <FormularioGuiaFinal
      // Se reinicia al cambiar de embarque o al registrar uno nuevo.
      key={`${embarqueId}-${guia.registro?.id ?? "nuevo"}`}
      {...props}
      actividadGuia={actividadGuia}
      embarqueId={embarqueId}
      codFile={codFile}
      cliente={cliente}
      registrado={guia.registro}
      guia={guia}
    />
  );
}

/** Datos calculados (guías, peso, cargos): solo consulta. */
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

/** PDF de la guía final (generador del módulo actual, sin la marca «DRAFT»). */
export function PdfGuiaFinal({
  embarqueId,
  hawb,
  mawb,
}: {
  embarqueId: number;
  hawb: string;
  mawb: string;
}) {
  const pdf = usePdfEmbarque({ embarque_id: embarqueId, isDraft: false });
  if (!hawb && !mawb) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {mawb ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pdf.isGeneratingPdf}
          onClick={() => void pdf.handleDownloadPdf()}
        >
          <FileText aria-hidden="true" />
          Guía master (MAWB)
        </Button>
      ) : null}
      {hawb ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pdf.isGeneratingPdf}
          onClick={() => void pdf.handleDownloadHousePdf()}
        >
          <FileText aria-hidden="true" />
          Guía house (HAWB)
        </Button>
      ) : null}
    </div>
  );
}

/** OPS 9.4: datos del embarque para la plataforma del proveedor de seguros. */
function DatosSeguro({
  embarqueId,
  servicio,
  cliente,
  datos,
  registros,
  valorAsegurado,
}: {
  embarqueId: number;
  servicio: string;
  cliente: string;
  datos: DatosGuiaFinal;
  registros: RegistrosGuiaFinal;
  valorAsegurado: string;
}) {
  const reserva = useReservaEmbarque(embarqueId, servicio);
  const valores = datosSeguro({ cliente, ...reserva.datos }, datos, registros, valorAsegurado);
  return <DatosParaProveedor valores={valores} />;
}

function FormularioGuiaFinal({
  gestion,
  actividadGuia,
  embarqueId,
  codFile,
  cliente,
  registrado,
  guia,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadGuia: ActividadGuiaFinal;
  embarqueId: number;
  codFile: string;
  cliente: string;
  registrado: RegistroHistorico | null;
  guia: GuiaFinalDatos;
}) {
  const { datos, aduana, registrosTab } = guia;
  const definicion = camposRecepcion(gestion, []);
  const { campos } = definicion;
  const accion = gestion.accion ?? "Registrar";
  const esAviso = actividadGuia === AVISO_CLIENTE_GUIA;
  const [editando, setEditando] = React.useState(registrado == null);
  const [valores, setValores] = React.useState<Record<string, string>>(() =>
    registrado == null
      ? inicialesGuiaFinal(actividadGuia, datos, codFile)
      : capturados(definicion, registrado.valores),
  );
  const calculados = calculadosGuiaFinal(actividadGuia, datos, registrosTab);
  const titulo = props.actividad.resultado;
  const { hawb, mawb } = datos.despacho;
  const pdf = CON_PDF_GUIA.includes(actividadGuia) ? (
    <PdfGuiaFinal embarqueId={embarqueId} hawb={hawb} mawb={mawb} />
  ) : null;
  const keysDocumentos = DOCUMENTOS_GUIA_FINAL[actividadGuia] ?? [];
  const documentos =
    keysDocumentos.length > 0 ? (
      <DocumentosAduana
        keys={keysDocumentos}
        subidos={aduana.documentos}
        editable={props.editable}
        subiendo={aduana.subiendoDocumento}
        onSubir={aduana.subirDocumento}
        onVer={aduana.verDocumento}
      />
    ) : null;
  const seguro = (valorAsegurado: string) =>
    actividadGuia === "OPS 9.4" ? (
      <DatosSeguro
        embarqueId={embarqueId}
        servicio={props.servicio}
        cliente={cliente}
        datos={datos}
        registros={registrosTab}
        valorAsegurado={valorAsegurado}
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
              filas={comparacionGuiaFinal(actividadGuia, registrado.valores, datos)}
              referencia="Draft"
            />
            {pdf}
            {seguro(registrado.valores[CAMPOS_GUIA_FINAL.valorAsegurado] ?? "")}
            {documentos}
          </div>
        }
      />
    );
  }

  const completos = { ...calculados, ...valores };
  const pendientes = [
    ...faltantes(campos, valores),
    ...requisitosGuiaFinal(actividadGuia, datos, registrosTab),
  ];
  const cambiar = (etiqueta: string, valor: string) =>
    setValores((previos) => ({ ...previos, [etiqueta]: valor }));
  const prefijo = `${props.actividad.id}-guia-final`;
  const asunto = valores[CAMPOS_GUIA_FINAL.asunto] || asuntoAvisoGuia(codFile);

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, accion, PENDIENTES_GUIA_FINAL[actividadGuia])}
      onAccion={() => void guia.registrar(completos)}
      accionDeshabilitada={pendientes.length > 0}
      procesando={guia.registrando}
      antesDeCampos={
        <div className="space-y-3">
          {esAviso ? (
            <CorreoCliente
              actividad={props.actividad.id}
              destinatarios={valores[CAMPOS_GUIA_FINAL.destinatario]}
              asunto={asunto}
              texto={textoAvisoGuia(datos, registrosTab)}
            />
          ) : (
            <Calculados valores={calculados} />
          )}
          {seguro(valores[CAMPOS_GUIA_FINAL.valorAsegurado] ?? "")}
          <CamposReserva prefijo={prefijo} campos={campos} valores={valores} onCambio={cambiar} />
          <Comparacion
            filas={comparacionGuiaFinal(actividadGuia, valores, datos)}
            referencia="Draft"
          />
          {pdf}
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
