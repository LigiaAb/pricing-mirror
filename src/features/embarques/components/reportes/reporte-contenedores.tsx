"use client";

import { endOfMonth, format, startOfMonth } from "date-fns";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { empresas, opcionesDeTipo } from "@/features/catalogos";
import { useContextoOperativoStore } from "@/features/shell";
import { DataTable } from "@/shared/components/data-table/data-table";
import { FormBuilder } from "@/shared/components/form/base-form";
import { catalogoOpciones } from "@/shared/components/form/fields/catalogo-field";
import type { FormSection } from "@/shared/components/form/types";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import type { ColumnDef } from "@/shared/lib/tanstack-table";
import {
  type FilaContenedor,
  type FiltrosReporteContenedores,
  useExportarReporteContenedores,
  useReporteContenedores,
} from "../../api/use-reporte-contenedores";
import { CampoRangoFechas, FORMATO_API } from "./campo-rango-fechas";

const filtrosSchema = z.object({
  cod_emp: z.string().min(1, "Seleccione una empresa"),
  tipo: z.string().min(1, "Seleccione un tipo de servicio"),
  // Rango libre: un mes, varios o unos cuantos días.
  rango: z
    .object({ fecha_inicio: z.string(), fecha_fin: z.string() })
    .refine((r) => !!r.fecha_inicio && !!r.fecha_fin, "Seleccione el rango de fechas"),
});

type FiltrosContenedores = z.infer<typeof filtrosSchema>;

const aParametros = (v: FiltrosContenedores): FiltrosReporteContenedores => ({
  cod_emp: v.cod_emp,
  tipo: v.tipo,
  fecha_inicio: v.rango.fecha_inicio,
  fecha_fin: v.rango.fecha_fin,
});

const opcionesEmpresa = catalogoOpciones(
  () => empresas.useLista(),
  (e) => ({ value: String(e.cod_empresa), label: e.nombre_emp }),
);

const opcionesTipoServicio = opcionesDeTipo("SERVICIO");

const secciones: FormSection<FiltrosContenedores>[] = [
  {
    defaultColSpan: 4,
    fields: [
      {
        name: "cod_emp",
        label: "Empresa",
        type: "catalogo",
        catalogo: opcionesEmpresa,
        placeholder: "Seleccione una empresa",
        required: true,
      },
      {
        name: "tipo",
        label: "Tipo de servicio",
        type: "catalogo",
        catalogo: opcionesTipoServicio,
        placeholder: "Seleccione un tipo",
        required: true,
      },
      {
        name: "rango",
        label: "Rango de fechas",
        component: CampoRangoFechas,
        required: true,
      },
    ],
  },
];

const columnas: ColumnDef<FilaContenedor>[] = [
  { accessorKey: "ciamarit", header: "Ciamarit" },
  { accessorKey: "ciamarit2", header: "Ciamarit 2" },
  { accessorKey: "almacenado", header: "Almacenado" },
  { accessorKey: "puerto", header: "Puerto" },
  { accessorKey: "descripcion", header: "Descripción" },
  { accessorKey: "pais", header: "País" },
  { accessorKey: "proveedor", header: "Proveedor" },
];

/** Reporte de contenedores FCL/LCL de importación por empresa, tipo y rango de fechas. */
export function ReporteContenedores() {
  const hidratado = useContextoOperativoStore((state) => state._hasHydrated);
  const empresa = useContextoOperativoStore((state) => state.currentEmpresa);
  const codEmp = empresa ? String(empresa.cod_empresa) : "";

  // La tabla solo consulta al presionar Buscar.
  const [filtrosBuscados, setFiltrosBuscados] = useState<FiltrosReporteContenedores | null>(null);
  const reporte = useReporteContenedores(filtrosBuscados);
  const exportar = useExportarReporteContenedores();
  const sinDatos = !reporte.data?.length;

  // Arranca con el mes actual completo.
  const hoy = new Date();
  const valoresIniciales: FiltrosContenedores = {
    cod_emp: codEmp,
    tipo: "",
    rango: {
      fecha_inicio: format(startOfMonth(hoy), FORMATO_API),
      fecha_fin: format(endOfMonth(hoy), FORMATO_API),
    },
  };

  if (!hidratado) return null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <FormBuilder
            // Si cambia la empresa del contexto, el formulario se reinicia con ella.
            key={codEmp}
            schema={filtrosSchema}
            sections={secciones}
            defaultValues={valoresIniciales}
            labels={{ submit: "Buscar", loading: "Buscando..." }}
            isLoading={reporte.isFetching}
            onSubmit={(valores) => setFiltrosBuscados(aParametros(valores))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <DataTable
            data={reporte.data ?? []}
            columns={columnas}
            searchKeys={["ciamarit", "puerto", "pais", "proveedor"]}
            searchPlaceholder="Buscar ciamarit, puerto, país o proveedor..."
            isLoading={reporte.isLoading}
            hasError={reporte.isError}
            onRetry={() => reporte.refetch()}
            {...(filtrosBuscados && { onRefresh: () => reporte.refetch() })}
            isRefreshing={reporte.isRefetching}
            extraActions={
              // Exporta con los filtros de la última búsqueda (lo que se ve en la tabla).
              <Button
                size="sm"
                variant="outline"
                disabled={!filtrosBuscados || sinDatos || exportar.isPending}
                onClick={() => filtrosBuscados && exportar.mutate(filtrosBuscados)}
              >
                {exportar.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="size-4" />
                )}
                {exportar.isPending ? "Exportando..." : "Exportar a Excel"}
              </Button>
            }
            emptyTitle="Sin contenedores"
            emptyMessage={
              filtrosBuscados
                ? "No hay contenedores para los filtros seleccionados."
                : "Seleccione los filtros y presione Buscar."
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
