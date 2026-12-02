"use client";

import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { CornerDownRight, FileSpreadsheet, Loader2 } from "lucide-react";
import React from "react";
import { CACHE_DYNAMIC } from "@/shared/api/cache";
import { Button } from "@/shared/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { formatearFechaHora } from "@/shared/lib/date";
import { type CeldaExcel, exportarExcel } from "@/shared/lib/excel";
import { cn } from "@/shared/lib/utils";
import { MensajeVacio } from "../../components/panel";
import {
  type ActividadEtiqueta,
  buscarRelacionadas,
  codigoRelacionado,
  type FilaHeredada,
  filasHeredadas,
} from "../../lib/crm/historico-agrupado";
import type { SeccionReporteProps } from "../../lib/definir-reporte";

/**
 * ACTIVIDADES HEREDADAS (sección del Reporte de visitas — histórico, #379)
 *
 * El histórico con sus resultados en cascada: cada actividad del reporte y, debajo, cada
 * resultado con la actividad relacionada que generó (y sus resultados…). Las relacionadas que
 * no entraron por los filtros se piden por código (un nivel) y se muestran sin sus resultados.
 * Tiene su propio Excel.
 */

/** Lo que la tabla muestra de cada actividad. */
export interface ActividadHeredada extends ActividadEtiqueta {
  asesor: string;
  fecha_creada: string;
  objetivo_actividad_desc: string;
}

type Fila<TFila extends ActividadHeredada> = FilaHeredada<TFila>;

const fecha = (valor: string | undefined | null) => (valor ? formatearFechaHora(valor) : "");

/** Columnas de la tabla y del Excel (mismo orden). */
function columnas<TFila extends ActividadHeredada>(): {
  label: string;
  valor: (f: Fila<TFila>) => string;
}[] {
  return [
    {
      label: "Código",
      valor: ({ actividad, resultado }) => {
        if (actividad) return `#${actividad.cod_actividad}`;
        const codigo = resultado ? codigoRelacionado(resultado) : null;
        return codigo ? `#${codigo}` : "Resultado final";
      },
    },
    { label: "Tipo", valor: (f) => f.actividad?.nom_tipo ?? "" },
    { label: "Asesor", valor: (f) => f.actividad?.asesor ?? "" },
    { label: "Cliente", valor: (f) => f.actividad?.nombre_cliente ?? "" },
    { label: "Estado", valor: (f) => f.actividad?.estado_desc ?? "" },
    { label: "Fecha de programación", valor: (f) => fecha(f.actividad?.fecha_creada) },
    { label: "Fecha de ejecución", valor: (f) => fecha(f.actividad?.fecha_programada) },
    { label: "Objetivo", valor: (f) => f.actividad?.objetivo_actividad_desc ?? "" },
    { label: "Tipo de resultado", valor: (f) => f.resultado?.NOM_TIPO ?? "" },
    { label: "Comentarios", valor: (f) => f.resultado?.DESCRIPCION ?? "" },
    { label: "Fecha de reprogramación", valor: (f) => fecha(f.resultado?.FECHA_PROGRAMADA) },
  ];
}

/** Sangría de la primera columna por nivel (clases fijas para Tailwind). */
const SANGRIA = ["ps-2", "ps-6", "ps-10", "ps-14", "ps-18", "ps-22", "ps-26", "ps-30"] as const;
const sangria = (nivel: number) => SANGRIA[Math.min(nivel, SANGRIA.length - 1)];

async function descargarExcel<TFila extends ActividadHeredada>(
  filas: readonly Fila<TFila>[],
  encabezado: Record<string, string>,
) {
  const definiciones = columnas<TFila>();
  await exportarExcel({
    nombreArchivo: `Actividades heredadas - ERPWEB - ${format(new Date(), "yyyy_MM_dd_HH_mm_ss")}.xlsx`,
    titulo: "Actividades heredadas",
    encabezado: { "Generado el": new Date().toLocaleString(), ...encabezado },
    hojas: [
      {
        nombre: "Actividades heredadas",
        mostrarCuadricula: true,
        columnaInicio: 2,
        filaInicio: 1,
        columnas: definiciones.map((c) => c.label.toUpperCase()),
        filas: filas.map((f) =>
          definiciones.map(({ valor }, indice): CeldaExcel => {
            const dato = valor(f) || null;
            if (indice > 0) return dato;
            // Código: sangría por nivel y la actividad raíz en negrita.
            return {
              dato,
              alignFormat: { indent: f.nivel },
              ...(f.nivel === 0 ? { textFormat: { bold: true } } : {}),
            };
          }),
        ),
      },
    ],
  });
}

export function ActividadesHeredadas<TFila extends ActividadHeredada>({
  filas,
  encabezado,
  version,
  consultarPorCodigos,
}: Readonly<
  SeccionReporteProps<TFila> & {
    /** Consulta del reporte por códigos (las relacionadas que no entraron por los filtros). */
    consultarPorCodigos: (codigos: readonly string[]) => Promise<TFila[]>;
  }
>) {
  // Un nivel: las relacionadas de fuera de los filtros no se expanden.
  const relacionadas = useQuery({
    ...CACHE_DYNAMIC,
    queryKey: ["reportes", "actividades-heredadas", version] as const,
    queryFn: () => buscarRelacionadas(filas, consultarPorCodigos, 1),
    enabled: filas.length > 0,
  });
  const extras = relacionadas.data;
  const tabla = React.useMemo(() => filasHeredadas(filas, extras), [filas, extras]);
  const definiciones = React.useMemo(() => columnas<TFila>(), []);
  const [generando, setGenerando] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const exportar = async () => {
    setGenerando(true);
    setError(null);
    try {
      await descargarExcel(tabla, encabezado);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar el Excel.");
    } finally {
      setGenerando(false);
    }
  };

  if (!filas.length) return <MensajeVacio>No hay registros con los filtros elegidos.</MensajeVacio>;
  if (relacionadas.isLoading)
    return <MensajeVacio>Buscando actividades relacionadas…</MensajeVacio>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {relacionadas.isError ? (
          <p role="alert" className="me-auto text-sm text-destructive">
            No se pudieron traer las actividades relacionadas: {relacionadas.error.message}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button
          type="button"
          size="sm"
          className="gap-1.5 bg-green-600 text-white hover:bg-green-700"
          disabled={generando}
          onClick={exportar}
        >
          {generando ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <FileSpreadsheet className="size-4" />
          )}
          {generando ? "Generando Excel..." : "Excel"}
        </Button>
      </div>
      <div className="max-h-150 overflow-auto rounded-md border border-border">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-muted">
            <TableRow>
              {definiciones.map((c) => (
                <TableHead key={c.label} className="whitespace-nowrap">
                  {c.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {tabla.map((fila) => (
              <TableRow
                key={fila.clave}
                className={cn(fila.nivel === 0 && "bg-muted/50 font-medium")}
              >
                {definiciones.map(({ label, valor }, indice) => (
                  <TableCell
                    key={label}
                    className={cn(indice === 0 && ["whitespace-nowrap", sangria(fila.nivel)])}
                  >
                    {indice === 0 && fila.nivel > 0 ? (
                      <CornerDownRight
                        aria-hidden="true"
                        className="me-1 inline size-3.5 text-muted-foreground"
                      />
                    ) : null}
                    {valor(fila)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
