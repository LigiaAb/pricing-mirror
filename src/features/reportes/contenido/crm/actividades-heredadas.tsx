"use client";

import { useQuery } from "@tanstack/react-query";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import React from "react";
import { TablaDouble } from "@/features/pricing/shared";
import { CACHE_DYNAMIC } from "@/shared/api/cache";
import { Button } from "@/shared/components/ui/button";
import { useExcelJS } from "@/shared/hooks/use-dynamic-libraries";
import { MensajeVacio } from "../../components/panel";
import {
  type ActividadHeredada,
  buscarRelacionadas,
  resumenHeredado,
} from "../../lib/crm/historico-agrupado";
import type { SeccionReporteProps } from "../../lib/definir-reporte";
import { descargarExcelAgrupado, tablaResumen } from "../../lib/exportar";

/**
 * ACTIVIDADES HEREDADAS (sección del Reporte de visitas — histórico, #379)
 *
 * Mismo formato que el Resumen agrupado (`TablaDouble`, niveles de "Personaliza tu reporte"),
 * pero con información en vez de cantidades: debajo de cada grupo, cada actividad con sus
 * resultados y las actividades que generaron (en cascada). Las relacionadas que no entraron por
 * los filtros se piden por código (un nivel) y van sin expandir. Excel propio con el mismo
 * generador del Excel agrupado.
 */

const NOMBRE = "Actividades heredadas";

export function ActividadesHeredadas<TFila extends ActividadHeredada>({
  filas,
  columnas,
  niveles,
  params,
  encabezado,
  titulo,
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
  const resumen = React.useMemo(
    () => resumenHeredado(filas, extras ?? [], niveles, columnas),
    [filas, extras, niveles, columnas],
  );

  const { loadExcelJS } = useExcelJS();
  const [generando, setGenerando] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const exportar = async () => {
    setGenerando(true);
    setError(null);
    try {
      await descargarExcelAgrupado({
        titulo,
        nombre: NOMBRE,
        encabezado,
        resumen: tablaResumen(resumen, [...niveles, { campo: "actividad", etiqueta: "Actividad" }]),
        cargarExcel: loadExcelJS,
        fechaInicio: params.fecha_inicio,
        fechaFin: params.fecha_fin,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar el Excel.");
    } finally {
      setGenerando(false);
    }
  };

  if (!filas.length) return <MensajeVacio>No hay datos para agrupar.</MensajeVacio>;
  if (relacionadas.isLoading)
    return <MensajeVacio>Buscando actividades relacionadas…</MensajeVacio>;

  return (
    <div className="space-y-2">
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
          variant="outline"
          className="gap-1.5 border-green-600 text-green-700 hover:bg-green-50"
          disabled={generando}
          onClick={exportar}
          title={`Excel de ${NOMBRE}`}
        >
          {generando ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <FileSpreadsheet className="size-4" />
          )}
          {generando ? "Generando Excel..." : "Excel"}
        </Button>
      </div>
      <TablaDouble
        // Se vuelve a montar al cambiar datos o agrupación para expandir el total general.
        key={`${version}-${niveles.map((n) => n.campo).join(",")}-${extras ? "con" : "sin"}`}
        data={resumen.data}
        columns={resumen.columnas}
        rowKey="id"
        showTotals={false}
        mostrarColumnaTotal={false}
        mostrarTotalesPie={false}
        firstColumnWidth={280}
        nivelExpandidoInicial={1}
      />
    </div>
  );
}
