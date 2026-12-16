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
import { formatearFechaHora, quitarZonaHoraria } from "@/shared/lib/date";
import {
  AvisoReserva,
  CamposReserva,
  gestionSinCampos,
  ResumenRegistro,
} from "../../operaciones/components/campos-reserva";
import { faltantes, type RegistroHistorico } from "../../operaciones/lib/reserva";
import {
  CorreoActividad,
  type PropsCorreoActividad,
} from "../../shared/components/correo-actividad";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import { useArchivosEmbarque } from "../../shared/hooks/use-archivos-embarque";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { useCartaRecoleccion, useRecepcionBodega } from "../hooks/use-recepcion-bodega";
import {
  type ActividadRecepcion,
  AVISO_CLIENTE,
  AVISO_SISTEMA,
  asuntoConfirmacion,
  avisosSistema,
  CAMPOS_RECEPCION,
  camposRecepcion,
  capturados,
  comparacion,
  DOCUMENTOS_RECEPCION,
  documentosCierre,
  documentosFaltantes,
  esActividadRecepcion,
  type FilaComparacion,
  idDeProveedor,
  PENDIENTES_RECEPCION,
  referenciaComparacion,
  textoConfirmacion,
  transporteVigente,
} from "../lib/recepcion";

/* ==========================================================================
 * RECEPCIÓN EN BODEGA · OPS 5.1 A BODEGA 5.18
 *
 * Un formulario para las actividades conectadas de la tab (ver
 * `lib/recepcion.ts`) con los campos de su gestión: lo capturado va al
 * histórico de la coordinación (queda «Hecha»). OPS 5.1 se prellena con la
 * carta y guarda la fecha de recolección; los proveedores se buscan en las
 * entidades; recepción y repeso se comparan con lo declarado; OPS 5.3 arma el
 * correo al cliente y Sistema 5.9 muestra sus avisos automáticos. Bodega 5.8
 * solo sube archivos (queda «Hecha» con el NRM y las boletas de peso) y 5.10
 * los exige para cerrar.
 * ========================================================================== */

/** Transporte, empaque y OC: proveedores (o pre-proveedores). */
const TIPOS_PROVEEDOR = [TIPO_ENTIDAD.PROVEEDOR, TIPO_ENTIDAD.PRE_PROVEEDOR] as const;

const buscarProveedores = (termino: string) => buscarEntidadesPorNombre(termino, TIPOS_PROVEEDOR);

type Recepcion = ReturnType<typeof useRecepcionBodega>;

const fechaLegible = (valor: string): string =>
  valor === "" ? "" : formatearFechaHora(quitarZonaHoraria(valor)) || valor;

export function RecepcionBodega({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();
  const id = props.actividad.id;

  if (embarque != null && id === DOCUMENTOS_RECEPCION) {
    return (
      <DocumentosRecepcion
        {...props}
        gestion={gestion}
        embarqueId={embarque.id}
        codFile={embarque.codFile || embarque.cod_file}
      />
    );
  }
  // Sin embarque (fuera de la vista general) o actividad no conectada: maqueta.
  if (embarque == null || !esActividadRecepcion(id)) {
    return <TarjetaActividad {...props} gestion={gestion} />;
  }
  return (
    <ConEmbarque
      {...props}
      gestion={gestion}
      actividadRecepcion={id}
      embarqueId={embarque.id}
      codFile={embarque.codFile || embarque.cod_file}
    />
  );
}

type PropsConEmbarque = PropsActividad & {
  gestion: GestionActividad;
  actividadRecepcion: ActividadRecepcion;
  embarqueId: number;
  codFile: string;
};

function Cargando(props: PropsActividad & { gestion: GestionActividad }) {
  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(props.gestion, props.gestion.accion ?? "Registrar")}
      accionDeshabilitada
      antesDeCampos={<AvisoReserva texto="Consultando datos del embarque…" />}
    />
  );
}

function ConEmbarque({ actividadRecepcion, embarqueId, codFile, ...props }: PropsConEmbarque) {
  const recepcion = useRecepcionBodega(embarqueId, actividadRecepcion);

  if (recepcion.cargando) return <Cargando {...props} />;
  if (actividadRecepcion === AVISO_SISTEMA) {
    return <AvisoOperador {...props} recepcion={recepcion} />;
  }
  if (actividadRecepcion === "OPS 5.1") {
    return <OrdenTrabajo {...props} embarqueId={embarqueId} recepcion={recepcion} />;
  }
  if (actividadRecepcion === "Bodega 5.10") {
    return (
      <CierreRecepcion {...props} embarqueId={embarqueId} codFile={codFile} recepcion={recepcion} />
    );
  }
  return (
    <FormularioRecepcion
      // Se reinicia al cambiar de embarque o al registrar uno nuevo.
      key={`${embarqueId}-${recepcion.registro?.id ?? "nuevo"}`}
      {...props}
      actividadRecepcion={actividadRecepcion}
      codFile={codFile}
      registrado={recepcion.registro}
      recepcion={recepcion}
      iniciales={{}}
    />
  );
}

/**
 * Bodega 5.8: el NRM y las boletas de peso se guardan al elegirlos (`ArchivosActividad`
 * en la tarjeta); queda «Hecha» cuando todos los requeridos tienen archivos.
 */
function DocumentosRecepcion({
  embarqueId,
  codFile,
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad; embarqueId: number; codFile: string }) {
  const archivos = useArchivosEmbarque(embarqueId, codFile);
  const faltan = documentosFaltantes(gestion, props.actividad.id, archivos.archivos);
  const consultando = archivos.cargando && archivos.archivos.length === 0;
  return (
    <TarjetaActividad
      {...props}
      gestion={gestion}
      {...(!consultando && faltan.length === 0 ? { estado: "hecha" as const } : {})}
      antesDeCampos={
        consultando || faltan.length === 0 ? null : (
          <AvisoReserva texto={`Falta: ${faltan.join(", ")}.`} />
        )
      }
    />
  );
}

/** Bodega 5.10: además del repeso (5.6), exige el NRM y las boletas de peso (5.8). */
function CierreRecepcion({
  embarqueId,
  codFile,
  recepcion,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  embarqueId: number;
  codFile: string;
  recepcion: Recepcion;
}) {
  const archivos = useArchivosEmbarque(embarqueId, codFile);
  const requisitos =
    archivos.cargando && archivos.archivos.length === 0
      ? [`documentos de ${DOCUMENTOS_RECEPCION} (consultando…)`]
      : documentosCierre(archivos.archivos);
  return (
    <FormularioRecepcion
      key={`${embarqueId}-${recepcion.registro?.id ?? "nuevo"}`}
      {...props}
      actividadRecepcion="Bodega 5.10"
      codFile={codFile}
      registrado={recepcion.registro}
      recepcion={recepcion}
      iniciales={{}}
      requisitos={requisitos}
    />
  );
}

/** OPS 5.1: dirección y fecha de recolección de la carta (o la fecha ya registrada). */
function OrdenTrabajo({
  embarqueId,
  recepcion,
  ...props
}: PropsActividad & { gestion: GestionActividad; embarqueId: number; recepcion: Recepcion }) {
  const carta = useCartaRecoleccion(embarqueId);
  if (carta.cargando) return <Cargando {...props} />;
  const iniciales: Record<string, string> = {
    [CAMPOS_RECEPCION.direccion]: carta.direccion,
    [CAMPOS_RECEPCION.fechaRecoleccion]: quitarZonaHoraria(
      recepcion.fechaRecoleccion || carta.fechaRecoleccion,
    ),
  };
  return (
    <FormularioRecepcion
      key={`${embarqueId}-${recepcion.registro?.id ?? "nuevo"}`}
      {...props}
      actividadRecepcion="OPS 5.1"
      codFile=""
      registrado={recepcion.registro}
      recepcion={recepcion}
      iniciales={iniciales}
    />
  );
}

/** Sistema 5.9: avisos automáticos al operador según lo registrado (sin captura). */
function AvisoOperador({
  gestion,
  recepcion,
  ...props
}: PropsActividad & { gestion: GestionActividad; recepcion: Recepcion }) {
  const avisos = avisosSistema(recepcion.registrosTab);
  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, "Ver mensaje")}
      {...(avisos.length > 0 ? { estado: "hecha" as const } : {})}
      antesDeCampos={
        avisos.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {avisos.map((aviso) => (
              <Dato key={aviso.titulo} label={aviso.titulo} valor={fechaLegible(aviso.fecha)} />
            ))}
          </div>
        ) : (
          <AvisoReserva texto="Se avisa al registrar la recepción (5.5) o el empaque (5.13)." />
        )
      }
    />
  );
}

/** Carga declarada (o repeso anterior) contra lo capturado. */
export function Comparacion({
  filas,
  referencia,
}: {
  filas: FilaComparacion[];
  referencia: string;
}) {
  if (filas.length === 0) return null;
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-xs">
        <thead className="bg-muted/40 text-muted-foreground">
          <tr>
            <th className="px-3 py-1.5 text-left font-medium">Dato</th>
            <th className="px-3 py-1.5 text-left font-medium">{referencia}</th>
            <th className="px-3 py-1.5 text-left font-medium">Actual</th>
            <th className="px-3 py-1.5 text-left font-medium">Diferencia</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={fila.dato} className="border-t">
              <td className="px-3 py-1.5">{fila.dato}</td>
              <td className="px-3 py-1.5">{fila.referencia}</td>
              <td className="px-3 py-1.5">{fila.actual}</td>
              <td className="px-3 py-1.5">{fila.diferencia}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Correo al cliente de una actividad (OPS 5.3, CBX 7.8, OPS 9.3, CBX 10.2, 10.3,
 * 11.2, 12.2…): panel común con «Enviar correo» (`CorreoActividad`).
 */
export function CorreoCliente(props: PropsCorreoActividad) {
  return <CorreoActividad {...props} />;
}

/** Lo enviado al cliente en OPS 5.3 (se registra para consultarlo después). */
function enviadoCliente(recepcion: Recepcion): Record<string, string> {
  const transporte = transporteVigente(recepcion.registrosTab);
  return {
    [CAMPOS_RECEPCION.fechaRecoleccion]: fechaLegible(recepcion.fechaRecoleccion),
    Piloto: transporte.piloto,
    Licencia: transporte.licencia,
    Placa: transporte.unidad,
  };
}

/** Requisitos de la actividad que aún no están registrados. */
function requisitosPendientes(actividad: ActividadRecepcion, recepcion: Recepcion): string[] {
  const registrados = recepcion.registrosTab;
  if (actividad === AVISO_CLIENTE) {
    const transporte = transporteVigente(registrados);
    return transporte.piloto === "" && transporte.unidad === ""
      ? ["piloto y unidad (Bodega 5.2)"]
      : [];
  }
  if (actividad === "Bodega 5.10" && registrados["Bodega 5.6"] == null) {
    return ["repeso y medidas (Bodega 5.6)"];
  }
  return [];
}

function FormularioRecepcion({
  gestion,
  actividadRecepcion,
  codFile,
  registrado,
  recepcion,
  iniciales,
  requisitos = [],
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  actividadRecepcion: ActividadRecepcion;
  codFile: string;
  registrado: RegistroHistorico | null;
  recepcion: Recepcion;
  /** Valores con que se prellena un registro nuevo (OPS 5.1). */
  iniciales: Record<string, string>;
  /** Requisitos que vienen de fuera del histórico (documentos de 5.8 para 5.10). */
  requisitos?: readonly string[] | undefined;
}) {
  const definicion = camposRecepcion(gestion, recepcion.opcionesMoneda);
  const { campos, proveedor } = definicion;
  const accion = gestion.accion ?? "Registrar";
  const [editando, setEditando] = React.useState(registrado == null);
  const [valores, setValores] = React.useState<Record<string, string>>(() =>
    registrado == null
      ? Object.fromEntries(Object.entries(iniciales).filter(([, valor]) => valor !== ""))
      : capturados(definicion, registrado.valores),
  );
  const filas = comparacion(
    actividadRecepcion,
    valores,
    recepcion.declarada,
    recepcion.registrosTab["Bodega 5.6"]?.valores ?? null,
  );
  const referencia = referenciaComparacion(actividadRecepcion);
  const titulo = props.actividad.resultado;
  const camposResumen = proveedor == null ? campos : [proveedor, ...campos];

  // Registrado: solo consulta («Editar» vuelve al formulario con lo registrado).
  if (registrado != null && !editando) {
    const registradas = comparacion(
      actividadRecepcion,
      registrado.valores,
      recepcion.declarada,
      recepcion.registrosTab["Bodega 5.6"]?.valores ?? null,
    );
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, "Editar")}
        estado="hecha"
        onAccion={() => setEditando(true)}
        antesDeCampos={
          <div className="space-y-3">
            <ResumenRegistro registro={registrado} campos={camposResumen} titulo={titulo} />
            <Comparacion filas={registradas} referencia={referencia} />
          </div>
        }
      />
    );
  }

  const correo =
    actividadRecepcion === AVISO_CLIENTE
      ? {
          asunto: asuntoConfirmacion(codFile, transporteVigente(recepcion.registrosTab).cambio),
          texto: textoConfirmacion(
            recepcion.registrosTab,
            fechaLegible(recepcion.fechaRecoleccion),
          ),
        }
      : null;
  const completos = correo == null ? valores : { ...valores, ...enviadoCliente(recepcion) };
  const pendientes = [
    ...(proveedor?.requerido && !valores[idDeProveedor(proveedor.label)] ? [proveedor.label] : []),
    ...faltantes(campos, valores),
    ...requisitosPendientes(actividadRecepcion, recepcion),
    ...requisitos,
  ];
  const cambiar = (etiqueta: string, valor: string) =>
    setValores((previos) => ({ ...previos, [etiqueta]: valor }));
  const prefijo = `${props.actividad.id}-recepcion`;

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
            queryKey="recepcion-proveedor"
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
      gestion={gestionSinCampos(gestion, accion, PENDIENTES_RECEPCION[actividadRecepcion])}
      onAccion={() => void recepcion.registrar(completos)}
      accionDeshabilitada={pendientes.length > 0}
      procesando={recepcion.registrando}
      antesDeCampos={
        <div className="space-y-3">
          {correo == null ? null : (
            <CorreoCliente
              actividad={props.actividad.id}
              asunto={correo.asunto}
              texto={correo.texto}
            />
          )}
          {selectorProveedor}
          <CamposReserva prefijo={prefijo} campos={campos} valores={valores} onCambio={cambiar} />
          <Comparacion filas={filas} referencia={referencia} />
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
