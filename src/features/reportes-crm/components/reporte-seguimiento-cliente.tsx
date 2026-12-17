"use client";

import { useMemo, useState } from "react";
import type { HistorialActividad } from "@/features/actividades";
import { CampoBusqueda } from "@/features/reportes/components/campos";
import { buscarClientes, useClientesActivos } from "@/features/reportes/lib/filtros";
import { DataTable } from "@/shared/components/data-table/data-table";
import { Button } from "@/shared/components/ui/button";
import type { ComboboxOption } from "@/shared/components/ui/combobox";
import { formatearFechaHora } from "@/shared/lib/date";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

const columnasHistorial: ColumnDef<HistorialActividad>[] = [
  { accessorKey: "nombre_cenco", header: "Departamento" },
  { accessorKey: "nom_tipo", header: "Seguimiento" },
  { accessorKey: "nombre_usuario", header: "Responsable" },
  {
    accessorKey: "fecha_programada",
    header: "Fecha",
    cell: ({ getValue }) => formatearFechaHora(getValue<string>()),
  },
  { accessorKey: "descripcion", header: "Descripción" },
  { accessorKey: "resultado", header: "Resultado" },
];

interface ReporteSeguimientoClienteProps {
  clienteId: string;
  setClienteId: (value: string) => void;
  onGenerar: () => void;
  consultado: boolean;
  filas: HistorialActividad[];
  cargando: boolean;
  empresaId: string;
  /** Respaldo del legacy: filas sin `cod_empresa` se comparan por nombre de empresa. */
  empresaNombre: string;
  ccId: string;
}

export function ReporteSeguimientoCliente({
  clienteId,
  setClienteId,
  onGenerar,
  consultado,
  filas,
  cargando,
  empresaId,
  empresaNombre,
  ccId,
}: Readonly<ReporteSeguimientoClienteProps>) {
  const ordenadas = useMemo(
    () =>
      filas
        .filter(
          (fila) =>
            (!empresaId ||
              (fila.cod_empresa
                ? String(fila.cod_empresa) === empresaId
                : fila.nombre_empresa === empresaNombre)) &&
            (!ccId || String(fila.cod_cenco ?? "") === ccId),
        )
        .sort(
          (a, b) => new Date(b.fecha_programada).getTime() - new Date(a.fecha_programada).getTime(),
        ),
    [ccId, empresaId, empresaNombre, filas],
  );
  // Como en Reportes: clientes activos al abrir y búsqueda en servidor (todos) al escribir.
  const opcionesBase = useClientesActivos().opciones;
  const [opcionElegida, setOpcionElegida] = useState<ComboboxOption | null>(null);
  // Si el padre limpia el cliente (ej. al cambiar de reporte), el select también se limpia.
  const cliente = clienteId && opcionElegida?.value === clienteId ? opcionElegida : null;
  return (
    <div className="space-y-3">
      <div className="flex max-w-md items-end gap-2">
        <div className="min-w-0 flex-1">
          <CampoBusqueda
            id="reportes-crm-cliente"
            label="Cliente"
            value={cliente}
            onChange={(opcion) => {
              setOpcionElegida(opcion);
              setClienteId(opcion?.value ?? "");
            }}
            buscar={buscarClientes}
            opcionesBase={opcionesBase}
            placeholder="Selecciona un cliente"
          />
        </div>
        <Button type="button" onClick={onGenerar} disabled={!clienteId}>
          Generar reporte
        </Button>
      </div>
      {!consultado ? (
        <p className="text-muted-foreground">Selecciona un cliente y genera el reporte</p>
      ) : cargando ? (
        <p>Cargando…</p>
      ) : (
        <DataTable
          columns={columnasHistorial}
          data={ordenadas}
          searchKeys={["descripcion"]}
          searchPlaceholder="Buscar seguimiento…"
        />
      )}
    </div>
  );
}
