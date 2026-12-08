"use client";

import { Info } from "lucide-react";
import { formatearFecha, formatearFechaHora, quitarZonaHoraria } from "@/shared/lib/date";
import { cn } from "@/shared/lib/utils";
import { CampoPorTipo } from "../../shared/components/campos";
import { Dato } from "../../shared/components/utils";
import { camposArchivo } from "../../shared/lib/archivos-actividad";
import { camposDe, type GestionActividad } from "../../shared/lib/gestion-actividades";
import type { CampoGestion } from "../../shared/lib/interacciones";
import type { RegistroHistorico } from "../lib/reserva";

/* ==========================================================================
 * PIEZAS COMUNES DE LA RESERVA (OPS 2.1 Y OPS 2.3)
 *
 * La tarjeta común no guarda lo que se escribe en sus campos: aquí van
 * controlados (etiqueta → valor) para registrarlos con la acción conectada.
 * ========================================================================== */

export function AvisoReserva({ texto }: { texto: string }) {
  return (
    <p className="flex items-start gap-2 rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {texto}
    </p>
  );
}

/**
 * Gestión para la tarjeta sin sus campos (los pinta la actividad, controlados),
 * con el botón y el aviso de pendiente indicados. Conserva los `archivo` (salvo
 * `comoDocumento`): la tarjeta los sube conectados.
 */
export function gestionSinCampos(
  gestion: GestionActividad,
  accion: string,
  pendiente?: string,
): GestionActividad {
  // Los archivos siguen en la tarjeta: se suben conectados (`ArchivosActividad`).
  const archivos = camposArchivo(camposDe(gestion));
  return {
    interaccion: gestion.interaccion,
    accion,
    sinBase: true,
    ...(archivos.length === 0 ? {} : { campos: archivos }),
    ...(gestion.requiere == null ? {} : { requiere: gestion.requiere }),
    ...(pendiente == null ? {} : { pendiente }),
  };
}

function slug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Campos editables (controlados por etiqueta). */
export function CamposReserva({
  prefijo,
  campos,
  valores,
  onCambio,
}: {
  /** Distingue los ids (actividad y formato). */
  prefijo: string;
  campos: readonly CampoGestion[];
  valores: Record<string, string>;
  onCambio: (etiqueta: string, valor: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {campos.map((campo) => (
        <CampoPorTipo
          key={`${prefijo}-${campo.label}`}
          id={`${slug(prefijo)}-${slug(campo.label)}`}
          campo={campo}
          valor={valores[campo.label] ?? ""}
          onCambio={(valor) => onCambio(campo.label, valor)}
        />
      ))}
    </div>
  );
}

/** Valor para mostrar: las fechas con formato local; vacío = «—». */
export function valorLegible(campo: CampoGestion | undefined, valor: string): string {
  if (valor === "") return "—";
  if (campo?.tipo === "fecha") return formatearFecha(quitarZonaHoraria(valor)) || valor;
  if (campo?.tipo === "fecha-hora") return formatearFechaHora(quitarZonaHoraria(valor)) || valor;
  return valor;
}

/** Lo registrado en el histórico (solo consulta), con fecha y usuario. */
export function ResumenRegistro({
  registro,
  campos,
  titulo,
}: {
  registro: RegistroHistorico;
  campos: readonly CampoGestion[];
  titulo: string;
}) {
  const etiquetas = [
    ...campos.map((campo) => campo.label),
    ...Object.keys(registro.valores).filter((clave) => !campos.some((c) => c.label === clave)),
  ];
  const registrado = [registro.usuario, formatearFechaHora(registro.fecha)]
    .filter(Boolean)
    .join(" · ");

  return (
    <section className="space-y-2">
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{titulo}</span>
        {registrado ? ` · ${registrado}` : null}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {etiquetas.map((etiqueta) => {
          const campo = campos.find((c) => c.label === etiqueta);
          const ancho = campo?.tipo === "area";
          return (
            <div key={etiqueta} className={cn("whitespace-pre-line", ancho && "sm:col-span-2")}>
              <Dato
                label={etiqueta}
                valor={valorLegible(campo, registro.valores[etiqueta] ?? "")}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
