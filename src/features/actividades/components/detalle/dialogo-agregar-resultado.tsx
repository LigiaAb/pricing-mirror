"use client";

import { format } from "date-fns";
import { useMemo, useState } from "react";
import {
  centrosCosto,
  configuracionActividades,
  type EmpleadoUsuario,
  empleadosUsuarios,
  empresas,
  tipos as tiposFetch,
} from "@/features/catalogos";
import { Alert } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Textarea } from "@/shared/components/ui/textarea";
import type { Actividad } from "../../api/actividades";
import { useTipoSinResultado } from "../../api/configuracion-sin-resultado";
import type { ResultadoActividad } from "../../api/resultados";

const defaultDateTime = format(new Date(), "yyyy-MM-dd'T'00:00");
/** Largos de ACTIVIDAD_RESULTADO (varchar(500) y varchar(100)): si se exceden, el insert falla. */
const MAX_DESCRIPCION = 500;
const MAX_REFERENCIA = 100;

/**
 * Resultados especiales de SEGUIMIENTO COTIZACION (tipo 65). En las cotizaciones de Azure
 * (`cod_documento` = cotización) se agregan a los de la configuración; en las de Oracle son los únicos.
 */
/** Resultados del seguimiento que confirman / rechazan la cotización (`/cerrar-seguimiento`). */
export const RESULTADOS_CIERRE_COTIZACION: ReadonlySet<number> = new Set([67, 68, 289]);

/** Tipo de actividad del seguimiento de embarque (CTS): su `cod_documento` es el embarque. */
const TIPO_SEGUIMIENTO_EMBARQUE = 35;

/**
 * Id de la cotización de Azure a la que pertenece la actividad (`cod_documento`, salvo en los
 * seguimientos de embarque), o `null`. Los seguimientos que nacen de sus resultados lo heredan.
 */
export function cotizacionAzureDeActividad(
  actividad: Pick<Actividad, "cod_tipo" | "cod_documento">,
): number | null {
  if (Number(actividad.cod_tipo) === TIPO_SEGUIMIENTO_EMBARQUE) return null;
  const codDocumento = Number(actividad.cod_documento);
  return Number.isSafeInteger(codDocumento) && codDocumento > 0 ? codDocumento : null;
}

const RESULTADOS_SEGUIMIENTO_COTIZACION = [
  {
    value: 65,
    cod_tipo_actividad: 65,
    label: "SEGUIMIENTO COTIZACION",
    nom_tipo_actividad: "SEGUIMIENTO COTIZACION",
    dias_creacion: 999,
    solo_resultado: false,
  },
  {
    value: 67,
    cod_tipo_actividad: 67,
    label: "COTIZACION CONFIRMADA",
    nom_tipo_actividad: "COTIZACION CONFIRMADA",
    dias_creacion: 999,
    solo_resultado: true,
  },
  {
    value: 68,
    cod_tipo_actividad: 68,
    label: "COTIZACION RECHAZADA",
    nom_tipo_actividad: "COTIZACION RECHAZADA",
    dias_creacion: 999,
    solo_resultado: true,
  },
  {
    value: 289,
    cod_tipo_actividad: 289,
    label: "CERRADO POR OTRA FIGURA",
    nom_tipo_actividad: "CERRADO POR OTRA FIGURA",
    dias_creacion: 999,
    solo_resultado: true,
  },
];

export function DialogoAgregarResultado({
  actividad,
  abierto,
  onAbiertoChange,
  onGuardado,
  sinResultado = false,
  onGuardarSinResultado,
}: Readonly<{
  actividad: Actividad;
  abierto: boolean;
  onAbiertoChange: (abierto: boolean) => void;
  onGuardado: (resultado: ResultadoActividad) => void;
  /** Cierre sin resultados: tipo (de la configuración), fecha (ahora) y asesor bloqueados. */
  sinResultado?: boolean | undefined;
  /** Con `sinResultado`: guarda en la BD y cierra la actividad (si falla, el modal sigue abierto). */
  onGuardarSinResultado?: ((resultado: ResultadoActividad) => Promise<void>) | undefined;
}>) {
  const [tipoId, setTipoId] = useState("");
  const [fechaProgramada, setFechaProgramada] = useState(() =>
    sinResultado ? format(new Date(), "yyyy-MM-dd'T'HH:mm") : defaultDateTime,
  );
  const [guardando, setGuardando] = useState(false);
  const [descripcion, setDescripcion] = useState("");
  const [referencia, setReferencia] = useState("");
  const [empresaId, setEmpresaId] = useState(String(actividad.cod_emp));
  const [centroCostoId, setCentroCostoId] = useState(String(actividad.cod_cc));
  const [asesorId, setAsesorId] = useState(String(actividad.cod_asesor ?? ""));
  const [reasonCode, setReasonCode] = useState(String(actividad.reason_code ?? ""));
  const { data: empresasData = [] } = empresas.useLista();
  const { data: centrosCostoData = [] } = centrosCosto.useLista();
  const { data: asesoresData = [] } = empleadosUsuarios.useLista({
    ...(empresaId ? { cod_emp: Number(empresaId) } : {}),
    ...(centroCostoId ? { cod_cc: Number(centroCostoId) } : {}),
  });
  const asesores = asesoresData.reduce<EmpleadoUsuario[]>((acc, asesor) => {
    if (acc.some((a) => a.codUsuario === asesor.codUsuario)) return acc;
    acc.push(asesor);
    return acc;
  }, []);
  const centrosCostoFiltrados = centrosCostoData.filter(
    (centroCosto) => String(centroCosto.codEmpresaCc) === empresaId,
  );
  const { data: configuraciones = [] } = configuracionActividades.useLista({
    cod_cc: Number(centroCostoId),
    cod_estado: 1,
  });
  const reasonCodes = tiposFetch.useLista({ tipo_tabla: "REASON_CODE" });
  const tipos = useMemo(() => {
    const configurados = [
      ...new Map(configuraciones.map((tipo) => [tipo.cod_tipo_actividad, tipo])).values(),
    ].filter((tipo) => tipo.cod_tipo_actividad !== Number(actividad.cod_tipo));
    const esDeCotizacionAzure = cotizacionAzureDeActividad(actividad) != null;
    if (Number(actividad.cod_tipo) !== 65 && !esDeCotizacionAzure) return configurados;
    if (!esDeCotizacionAzure) return RESULTADOS_SEGUIMIENTO_COTIZACION;
    const especiales = new Set(
      RESULTADOS_SEGUIMIENTO_COTIZACION.map((tipo) => tipo.cod_tipo_actividad),
    );
    return [
      ...configurados.filter((tipo) => !especiales.has(tipo.cod_tipo_actividad)),
      ...RESULTADOS_SEGUIMIENTO_COTIZACION,
    ];
  }, [actividad, configuraciones]);
  const sinResultadoConsulta = useTipoSinResultado(Number(centroCostoId), sinResultado);
  const tipoSinResultado = sinResultadoConsulta.data
    ? { ...sinResultadoConsulta.data, solo_resultado: true }
    : undefined;
  const opcionesTipo = sinResultado ? (tipoSinResultado ? [tipoSinResultado] : []) : tipos;
  const tipo = sinResultado
    ? tipoSinResultado
    : tipos.find((item) => String(item.cod_tipo_actividad) === tipoId);
  // CERRADO POR OTRA FIGURA: la referencia es la cotización que se confirma en lugar de esta.
  const faltaCotizacionReferencia =
    tipo?.cod_tipo_actividad === 289 &&
    !(/^\d+$/.test(referencia.trim()) && Number(referencia) > 0);

  const guardar = async () => {
    // Hora local de Guatemala sin zona (igual que crear actividad): ACTIVIDAD_FECHA_PROGRAMACION es
    // datetime y SQL Server ignora la "Z" de un ISO en UTC, así que se guardaba con 6 h de más.
    const fecha = fechaProgramada ? `${fechaProgramada}:00` : null;
    if (!tipo || !fecha || !descripcion.trim() || faltaCotizacionReferencia) return;

    const item: ResultadoActividad = {
      cod_resultado: null,
      cod_actividad: actividad.cod_actividad,
      cod_tipo_resultado: tipo.cod_tipo_actividad,
      nom_tipo_resultado: tipo.nom_tipo_actividad,
      nom_tipo: tipo.nom_tipo_actividad,
      fecha_creada: new Date().toISOString(),
      fecha_programada: fecha,
      referencia,
      actividad_padre: actividad.cod_actividad,
      asunto: [tipo.nom_tipo_actividad, fechaProgramada.slice(0, 10), actividad.nombre_cliente]
        .filter(Boolean)
        .join(" - "),
      descripcion: descripcion.trim(),
      cod_tipo: tipo.cod_tipo_actividad,
      cod_cliente: actividad.cod_cliente,
      cod_emp: Number(empresaId),
      cod_cc: Number(centroCostoId),
      cod_asesor: Number(asesorId),
      contactos: [],
      cod_estado: sinResultado || tipo.solo_resultado ? 24 : 23,
      cod_campana: actividad.cod_campana,
      // El nuevo seguimiento hereda la cotización: el de tipo 65 (como legacy, también Oracle) y
      // cualquier otro si la actividad es de una cotización de Azure (queda en el árbol).
      ...((tipo.cod_tipo_actividad === 65 || cotizacionAzureDeActividad(actividad) != null) &&
      actividad.cod_documento
        ? { cod_documento: actividad.cod_documento }
        : {}),
      crear_seguimiento: !sinResultado && !tipo.solo_resultado,
      reason_code: Number(reasonCode) || null,
    };

    if (sinResultado) {
      setGuardando(true);
      try {
        await onGuardarSinResultado?.(item);
      } catch {
        // El toast de error lo muestra la mutación; el modal sigue abierto.
        return;
      } finally {
        setGuardando(false);
      }
    } else {
      onGuardado(item);
    }

    // await insertar.mutateAsync({
    //   cod_actividad: actividad.cod_actividad,
    //   actividad_padre: actividad.cod_actividad,
    //   fecha_programada: fecha,
    //   asunto: [tipo.nom_tipo_actividad, fechaProgramada.slice(0, 10), actividad.nombre_cliente].filter(Boolean).join(" - "),
    //   descripcion: descripcion.trim(),
    //   cod_tipo: tipo.cod_tipo_actividad,
    //   cod_cliente: actividad.cod_cliente,
    //   cod_emp: Number(empresaId),
    //   cod_cc: Number(centroCostoId),
    //   cod_asesor: Number(asesorId),
    //   contactos: [],
    //   cod_estado: tipo.solo_resultado ? 24 : 23,
    //   cod_campana: actividad.cod_campana,
    //   crear_seguimiento: !tipo.solo_resultado,
    //   referencia: referencia || null,
    //   reason_code: Number(reasonCode) || null,
    // });

    setTipoId("");
    setFechaProgramada("");
    setDescripcion("");
    setReferencia("");
    onAbiertoChange(false);
  };

  return (
    <Dialog open={abierto} onOpenChange={onAbiertoChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{sinResultado ? "Cerrar sin resultados" : "Agregar resultado"}</DialogTitle>
          <DialogDescription>
            {sinResultado
              ? "Se guarda el resultado y la actividad queda finalizada."
              : "Registra el resultado y su fecha de seguimiento."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          {sinResultado && sinResultadoConsulta.isLoading && (
            <p className="text-sm text-muted-foreground">Buscando configuración…</p>
          )}
          {sinResultado && !sinResultadoConsulta.isLoading && !tipoSinResultado && (
            <Alert variant="warning">
              Configure en Configuración de actividades un tipo con resultado "SIN RESULTADO" para
              este centro de costo.
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="resultado-empresa">Empresa</Label>
            <Select
              value={empresaId}
              onValueChange={(valor) => {
                setEmpresaId(valor);
                setCentroCostoId("");
                setAsesorId("");
                setTipoId("");
              }}
              disabled={sinResultado}
            >
              <SelectTrigger id="resultado-empresa">
                <SelectValue placeholder="Seleccione una empresa" />
              </SelectTrigger>
              <SelectContent className="z-[9999]">
                {empresasData.map((empresa) => (
                  <SelectItem key={empresa.cod_empresa} value={String(empresa.cod_empresa)}>
                    {empresa.nombre_emp}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="resultado-centro-costo">Centro de costo</Label>
            <Select
              value={centroCostoId}
              onValueChange={(valor) => {
                setCentroCostoId(valor);
                setAsesorId("");
                setTipoId("");
              }}
              disabled={sinResultado || !empresaId}
            >
              <SelectTrigger id="resultado-centro-costo">
                <SelectValue placeholder="Seleccione un centro de costo" />
              </SelectTrigger>
              <SelectContent className="z-[9999]">
                {centrosCostoFiltrados.map((centroCosto) => (
                  <SelectItem key={centroCosto.codCc} value={String(centroCosto.codCc)}>
                    {centroCosto.nombreCc}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="resultado-asesor">Asesor responsable</Label>
            <Select
              value={asesorId}
              onValueChange={setAsesorId}
              disabled={sinResultado || !centroCostoId}
            >
              <SelectTrigger id="resultado-asesor">
                <SelectValue placeholder="Seleccione un asesor" />
              </SelectTrigger>
              <SelectContent className="z-[9999]">
                {asesores.map((asesor) => (
                  <SelectItem key={asesor.codUsuario} value={String(asesor.codUsuario)}>
                    {asesor.nombreCompleto}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="resultado-tipo">Tipo de resultado *</Label>
            <Select
              value={sinResultado ? String(tipoSinResultado?.cod_tipo_actividad ?? "") : tipoId}
              onValueChange={setTipoId}
              disabled={sinResultado}
            >
              <SelectTrigger id="resultado-tipo">
                <SelectValue placeholder="Seleccione un tipo" />
              </SelectTrigger>
              <SelectContent className="z-[9999]">
                {opcionesTipo.map((item) => (
                  <SelectItem key={item.cod_tipo_actividad} value={String(item.cod_tipo_actividad)}>
                    {item.nom_tipo_actividad}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {Number(tipoId) === 68 && (
            <div className="space-y-2">
              <Label htmlFor="reason_code">Reason Code *</Label>
              <Select value={reasonCode} onValueChange={setReasonCode}>
                <SelectTrigger id="reason_code">
                  <SelectValue placeholder="Seleccione un reason code" />
                </SelectTrigger>
                <SelectContent className="z-[9999]">
                  {reasonCodes.data?.map((item) => (
                    <SelectItem key={item.value} value={String(item.value)}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {Number(tipoId) !== 68 && (
            <div className="space-y-2">
              <Label htmlFor="referencia">Referencia *</Label>
              <Input
                id="referencia"
                type="text"
                value={referencia}
                maxLength={MAX_REFERENCIA}
                onChange={(event) => setReferencia(event.target.value)}
              />
              {tipo?.cod_tipo_actividad === 289 && (
                <p className="text-xs text-muted-foreground">
                  No. de la cotización que se confirma (esta queda rechazada).
                </p>
              )}
              <p className="text-end text-xs text-muted-foreground">
                {referencia.length}/{MAX_REFERENCIA}
              </p>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="resultado-fecha">Fecha de seguimiento *</Label>
            <Input
              id="resultado-fecha"
              type="datetime-local"
              value={fechaProgramada}
              onChange={(event) => setFechaProgramada(event.target.value)}
              disabled={sinResultado}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="resultado-descripcion">Descripción del resultado *</Label>
            <Textarea
              id="resultado-descripcion"
              value={descripcion}
              maxLength={MAX_DESCRIPCION}
              onChange={(event) => setDescripcion(event.target.value)}
            />
            <p className="text-end text-xs text-muted-foreground">
              {descripcion.length}/{MAX_DESCRIPCION}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={
              guardando ||
              !empresaId ||
              !centroCostoId ||
              !asesorId ||
              !tipo ||
              !fechaProgramada ||
              !descripcion.trim() ||
              faltaCotizacionReferencia
            }
            onClick={guardar}
          >
            {sinResultado
              ? guardando
                ? "Guardando…"
                : "Guardar y cerrar actividad"
              : "Agregar resultado"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
