"use client";

import * as React from "react";
import {
  buscarEntidadesPorNombre,
  type EntidadEncontrada,
  MIN_CARACTERES_BUSQUEDA_ENTIDAD,
  TIPO_ENTIDAD,
} from "@/features/entidades";
import { AsyncComboboxInput } from "@/shared/components/form/fields/async-combobox-input";
import { Field, FieldLabel } from "@/shared/components/ui/field";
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
import { useArchivosEmbarque } from "../../shared/hooks/use-archivos-embarque";
import { archivosDeCampo } from "../../shared/lib/archivos-actividad";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { useDespachoBodega } from "../hooks/use-despacho-bodega";
import { CAMPO_MANIFIESTO } from "../hooks/use-manifiesto-bodega";
import {
  type ActividadDespacho,
  calculadosDespacho,
  comparacionDespacho,
  DOCUMENTOS_DUCA,
  ETIQUETAS,
  esActividadDespacho,
  esPdfEtiquetas,
  FIRMA_ENTREGA,
  inicialesDespacho,
  MANIFIESTO,
  noAplica,
  PASE_SALIDA,
  PENDIENTES_DESPACHO,
  requisitosDespacho,
} from "../lib/despacho";
import { camposRecepcion, capturados, documentosFaltantes, idDeProveedor } from "../lib/recepcion";
import { EtiquetasCarga } from "./etiquetas-carga";
import { ManifiestoSalida } from "./manifiesto-salida";
import { ImprimirPaseSalida } from "./pase-salida";
import { Comparacion } from "./recepcion-bodega";

/* ==========================================================================
 * LIBERACIÓN Y DESPACHO · OPS 6.1 Y BODEGA 6.2 A 6.7
 *
 * Un formulario para las actividades de la tab (ver `lib/despacho.ts`) con los
 * campos de su gestión: lo capturado y lo calculado (guías, piezas, transporte)
 * van al histórico de la coordinación (queda «Hecha»). OPS 6.1 exige la DUCA
 * de OPS 4.4 y su PDF; el proveedor de la unidad se busca en las entidades,
 * 6.3 genera e imprime el PDF de etiquetas y 6.4 el del manifiesto con QR (sin
 * ellos no se registran), 6.5 imprime el pase de salida con lo registrado, 6.6 exige la firma o evidencia de recepción del transportista (archivo de la
 * tarjeta) y 6.7 compara las piezas despachadas con las recibidas.
 * ========================================================================== */

/** El transporte se registra como proveedor (o pre-proveedor). */
const TIPOS_PROVEEDOR = [TIPO_ENTIDAD.PROVEEDOR, TIPO_ENTIDAD.PRE_PROVEEDOR] as const;

const buscarProveedores = (termino: string) => buscarEntidadesPorNombre(termino, TIPOS_PROVEEDOR);

type Despacho = ReturnType<typeof useDespachoBodega>;

export function DespachoBodega({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const id = props.actividad.id;

  // Sin embarque (fuera de la vista general) o actividad ajena: maqueta.
  if (embarque == null || !esActividadDespacho(id)) {
    return <TarjetaActividad {...props} gestion={gestion} />;
  }
  return (
    <ConEmbarque
      {...props}
      gestion={gestion}
      actividadDespacho={id}
      embarqueId={embarque.id}
      codFile={embarque.codFile || embarque.cod_file}
    />
  );
}

function ConEmbarque({
  actividadDespacho,
  embarqueId,
  codFile,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadDespacho: ActividadDespacho;
  embarqueId: number;
  codFile: string;
}) {
  const despacho = useDespachoBodega(embarqueId, codFile, actividadDespacho);

  if (despacho.cargando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(props.gestion, props.gestion.accion ?? "Registrar")}
        accionDeshabilitada
        antesDeCampos={<AvisoReserva texto="Consultando datos del embarque…" />}
      />
    );
  }
  if (actividadDespacho === ETIQUETAS) {
    return (
      <ImpresionEtiquetas
        {...props}
        embarqueId={embarqueId}
        codFile={codFile}
        despacho={despacho}
      />
    );
  }
  if (actividadDespacho === MANIFIESTO) {
    return (
      <ImpresionManifiesto
        {...props}
        embarqueId={embarqueId}
        codFile={codFile}
        despacho={despacho}
      />
    );
  }
  if (actividadDespacho === PASE_SALIDA) {
    return (
      <FormularioDespacho
        key={`${embarqueId}-${despacho.registro?.id ?? "nuevo"}`}
        {...props}
        actividadDespacho={PASE_SALIDA}
        registrado={despacho.registro}
        despacho={despacho}
        extra={
          despacho.registro == null ? null : (
            <ImprimirPaseSalida registro={despacho.registro} codFile={codFile} />
          )
        }
      />
    );
  }
  if (actividadDespacho === FIRMA_ENTREGA) {
    return (
      <FirmaEntrega {...props} embarqueId={embarqueId} codFile={codFile} despacho={despacho} />
    );
  }
  return (
    <FormularioDespacho
      // Se reinicia al cambiar de embarque o al registrar uno nuevo.
      key={`${embarqueId}-${despacho.registro?.id ?? "nuevo"}`}
      {...props}
      actividadDespacho={actividadDespacho}
      registrado={despacho.registro}
      despacho={despacho}
    />
  );
}

/**
 * Bodega 6.6: la firma o evidencia de recepción del transportista se sube en la
 * tarjeta (`ArchivosActividad`, PRUEBA ENTREGA); sin ella no se confirma el
 * despacho. Si la carga va directo a COMBEX no aplica y no se exige.
 */
function FirmaEntrega({
  embarqueId,
  codFile,
  despacho,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  embarqueId: number;
  codFile: string;
  despacho: Despacho;
}) {
  const archivos = useArchivosEmbarque(embarqueId, codFile);
  let requisitos: string[] = [];
  if (!noAplica(FIRMA_ENTREGA, despacho.datos)) {
    requisitos =
      archivos.cargando && archivos.archivos.length === 0
        ? ["firma o evidencia de recepción (consultando…)"]
        : documentosFaltantes(props.gestion, FIRMA_ENTREGA, archivos.archivos);
  }
  return (
    <FormularioDespacho
      key={`${embarqueId}-${despacho.registro?.id ?? "nuevo"}`}
      {...props}
      actividadDespacho={FIRMA_ENTREGA}
      registrado={despacho.registro}
      despacho={despacho}
      requisitos={requisitos}
    />
  );
}

/**
 * Bodega 6.3: el PDF de etiquetas se genera en el back y se abre para imprimir
 * (`EtiquetasCarga`); sin un PDF generado no se registra la actividad.
 */
function ImpresionEtiquetas({
  embarqueId,
  codFile,
  despacho,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  embarqueId: number;
  codFile: string;
  despacho: Despacho;
}) {
  const archivos = useArchivosEmbarque(embarqueId, codFile);
  const pdfs = archivos.archivos.filter((archivo) => esPdfEtiquetas(archivo.urlArchivo));
  let requisitos: string[] = [];
  if (pdfs.length === 0) {
    requisitos = archivos.cargando
      ? ["PDF de etiquetas (consultando…)"]
      : ["PDF de etiquetas generado"];
  }
  return (
    <FormularioDespacho
      key={`${embarqueId}-${despacho.registro?.id ?? "nuevo"}`}
      {...props}
      actividadDespacho={ETIQUETAS}
      registrado={despacho.registro}
      despacho={despacho}
      requisitos={requisitos}
      extra={
        <EtiquetasCarga
          embarqueId={embarqueId}
          datos={despacho.datos}
          archivos={archivos}
          pdfs={pdfs}
          editable={props.editable}
        />
      }
    />
  );
}

/**
 * Bodega 6.4: el PDF del manifiesto (unidad, guías y QR) se genera en el
 * navegador y se abre para imprimir (`ManifiestoSalida`); sin un PDF generado
 * no se registra la actividad.
 */
function ImpresionManifiesto({
  embarqueId,
  codFile,
  despacho,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  embarqueId: number;
  codFile: string;
  despacho: Despacho;
}) {
  const archivos = useArchivosEmbarque(embarqueId, codFile);
  const pdfs = archivosDeCampo(archivos.archivos, MANIFIESTO, CAMPO_MANIFIESTO);
  let requisitos: string[] = [];
  if (pdfs.length === 0) {
    requisitos = archivos.cargando
      ? ["PDF del manifiesto (consultando…)"]
      : ["PDF del manifiesto generado"];
  }
  return (
    <FormularioDespacho
      key={`${embarqueId}-${despacho.registro?.id ?? "nuevo"}`}
      {...props}
      actividadDespacho={MANIFIESTO}
      registrado={despacho.registro}
      despacho={despacho}
      requisitos={requisitos}
      extra={
        <ManifiestoSalida
          embarqueId={embarqueId}
          codFile={codFile}
          datos={despacho.datos}
          archivos={archivos}
          pdfs={pdfs}
          editable={props.editable}
        />
      }
    />
  );
}

/** Datos calculados (guías, piezas, transporte): solo consulta. */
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

function FormularioDespacho({
  gestion,
  actividadDespacho,
  registrado,
  despacho,
  requisitos = [],
  extra = null,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadDespacho: ActividadDespacho;
  registrado: RegistroHistorico | null;
  despacho: Despacho;
  /** Requisitos que vienen de fuera del histórico (archivo de firma de 6.6). */
  requisitos?: readonly string[] | undefined;
  /** Bloque propio de la actividad (etiquetas de 6.3, pase de 6.5), en registro y en consulta. */
  extra?: React.ReactNode | undefined;
}) {
  const { datos, aduana } = despacho;
  const definicion = camposRecepcion(gestion, []);
  const { campos, proveedor } = definicion;
  const accion = gestion.accion ?? "Registrar";
  const [editando, setEditando] = React.useState(registrado == null);
  const [valores, setValores] = React.useState<Record<string, string>>(() =>
    registrado == null
      ? Object.fromEntries(
          Object.entries(inicialesDespacho(actividadDespacho, datos)).filter(([, v]) => v !== ""),
        )
      : capturados(definicion, registrado.valores),
  );
  const calculados = calculadosDespacho(actividadDespacho, datos);
  const titulo = props.actividad.resultado;
  const camposResumen = proveedor == null ? campos : [proveedor, ...campos];
  const avisoNoAplica = noAplica(actividadDespacho, datos) ? (
    <AvisoReserva texto="No aplica: la carga va directo a COMBEX (el cliente entrega en el aeropuerto, OPS 5.1)." />
  ) : null;
  const documentos =
    actividadDespacho === "OPS 6.1" ? (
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
            <ResumenRegistro registro={registrado} campos={camposResumen} titulo={titulo} />
            <Comparacion
              filas={comparacionDespacho(actividadDespacho, registrado.valores, datos)}
              referencia="En inventario"
            />
            {documentos}
            {extra}
          </div>
        }
      />
    );
  }

  const completos = { ...calculados, ...valores };
  const pendientes = [
    ...(proveedor?.requerido && !valores[idDeProveedor(proveedor.label)] ? [proveedor.label] : []),
    ...faltantes(campos, valores),
    ...requisitosDespacho(actividadDespacho, datos),
    ...requisitos,
  ];
  const cambiar = (etiqueta: string, valor: string) =>
    setValores((previos) => ({ ...previos, [etiqueta]: valor }));
  const prefijo = `${props.actividad.id}-despacho`;

  let selectorProveedor: React.ReactNode = null;
  if (proveedor != null) {
    const etiquetaId = idDeProveedor(proveedor.label);
    const proveedorId = Number(valores[etiquetaId] ?? "");
    const elegido: EntidadEncontrada | null =
      proveedorId > 0
        ? { entidadId: proveedorId, codigoEntidad: "", nombre: valores[proveedor.label] ?? "" }
        : null;
    const idCampo = `${props.actividad.id.replace(/\s+/g, "-").toLowerCase()}-proveedor`;
    selectorProveedor = (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor={idCampo}>
            {proveedor.label}
            {proveedor.requerido ? <span className="text-destructive"> *</span> : null}
          </FieldLabel>
          <AsyncComboboxInput<EntidadEncontrada>
            id={idCampo}
            value={elegido}
            onChange={(entidad) =>
              setValores((previos) => ({
                ...previos,
                [proveedor.label]: entidad?.nombre ?? "",
                [etiquetaId]: entidad == null ? "" : String(entidad.entidadId),
              }))
            }
            fetchOptions={buscarProveedores}
            queryKey="despacho-proveedor"
            getOptionValue={(opcion) => opcion.entidadId}
            getOptionLabel={(opcion) => opcion.nombre}
            getOptionDescription={(opcion) => opcion.codigoEntidad || undefined}
            minSearchLength={MIN_CARACTERES_BUSQUEDA_ENTIDAD}
            placeholder="Buscar proveedor..."
            searchPlaceholder="Escriba al menos 3 letras..."
            emptyMessage="Sin proveedores con ese nombre"
            clearable
          />
        </Field>
      </div>
    );
  }

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, accion, PENDIENTES_DESPACHO[actividadDespacho])}
      onAccion={() => void despacho.registrar(completos)}
      accionDeshabilitada={pendientes.length > 0}
      procesando={despacho.registrando}
      antesDeCampos={
        <div className="space-y-3">
          {avisoNoAplica}
          <Calculados valores={calculados} />
          {selectorProveedor}
          <CamposReserva prefijo={prefijo} campos={campos} valores={valores} onCambio={cambiar} />
          <Comparacion
            filas={comparacionDespacho(actividadDespacho, valores, datos)}
            referencia="En inventario"
          />
          {documentos}
          {extra}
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
