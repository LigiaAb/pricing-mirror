"use client";

import { ArrowLeft, Eye, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { DataTable, DataTableColumnHeader } from "@/shared/components/data-table/data-table";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Loader } from "@/shared/components/ui/loader";
import { Tabs, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { formatearFechaHora } from "@/shared/lib/date";
import type { ColumnDef } from "@/shared/lib/tanstack-table";
import {
  type EstadoCartaLista,
  type FilaInstrucciones,
  useListaInstrucciones,
} from "../hooks/use-lista-instrucciones";
import { VistaInstruccionesOperador } from "./vista-instrucciones-operador";

type TabLista = "incompletas" | "completas";

const ESTADO_CARTA: Record<
  EstadoCartaLista,
  { texto: string; variante: "success" | "warning" | "outline" }
> = {
  completada: { texto: "Completada", variante: "success" },
  incompleta: { texto: "Incompleta", variante: "warning" },
  "sin-carta": { texto: "Sin carta", variante: "outline" },
};

/** Incompletas: todo lo que no está Completada (incluye «Sin carta»). */
const enTab = (tab: TabLista, fila: FilaInstrucciones): boolean =>
  (fila.estadoCarta === "completada") === (tab === "completas");

function crearColumnas(onVer: (fila: FilaInstrucciones) => void): ColumnDef<FilaInstrucciones>[] {
  return [
    {
      accessorKey: "codFile",
      header: ({ column }) => <DataTableColumnHeader column={column} title="File" />,
      enableHiding: false,
      cell: ({ getValue }) => (
        <span className="font-mono text-sm font-medium">{String(getValue() ?? "")}</span>
      ),
    },
    {
      accessorKey: "cotizacionCabeceraId",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Cotización" />,
    },
    {
      accessorKey: "cliente",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Cliente" />,
    },
    {
      accessorKey: "origen",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Origen" />,
    },
    {
      accessorKey: "destino",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Destino" />,
    },
    {
      accessorKey: "tipoEmbarque",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Transporte" />,
    },
    {
      accessorKey: "fechaInicio",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha inicio" />,
      cell: ({ getValue }) => (
        <span className="whitespace-nowrap">{formatearFechaHora(String(getValue() ?? ""))}</span>
      ),
    },
    {
      accessorKey: "responsable",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Responsable" />,
    },
    {
      accessorKey: "estadoCarta",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Carta" />,
      cell: ({ row }) => {
        const estado = row.original.estadoCarta;
        return estado == null ? (
          <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Consultando" />
        ) : (
          <Badge variant={ESTADO_CARTA[estado].variante}>{ESTADO_CARTA[estado].texto}</Badge>
        );
      },
    },
    {
      id: "acciones",
      header: "Acciones",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={`Ver instrucciones de ${row.original.codFile}`}
            title="Ver instrucciones"
            disabled={row.original.estadoCarta === "sin-carta"}
            onClick={() => onVer(row.original)}
          >
            <Eye className="size-4" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];
}

/**
 * LISTA DE CARTAS DE INSTRUCCIONES (v2, #419)
 *
 * Embarques en CTS con su carta, en tabs Incompletas / Completas (Incompletas
 * incluye «Sin carta»; mientras se consulta una carta, la fila sale en las dos
 * tabs con el estado cargando). «Ver» abre la carta del embarque
 * (`VistaInstruccionesOperador`) en la misma pantalla, con «Volver a la lista».
 * Es lo único que hay que montar en la página.
 */
export function ListaInstrucciones() {
  const { filas, cargando, clasificando, recargando, recargar } = useListaInstrucciones();
  const [tab, setTab] = useState<TabLista>("incompletas");
  const [abierta, setAbierta] = useState<FilaInstrucciones | null>(null);

  const columnas = useMemo(() => crearColumnas(setAbierta), []);
  const datos = useMemo(
    () => filas.filter((fila) => fila.estadoCarta == null || enTab(tab, fila)),
    [filas, tab],
  );

  if (abierta) {
    return (
      <div className="flex flex-col gap-3">
        <Button
          type="button"
          variant="ghost"
          className="self-start"
          onClick={() => {
            setAbierta(null);
            void recargar();
          }}
        >
          <ArrowLeft />
          Volver a la lista
        </Button>
        <VistaInstruccionesOperador key={abierta.embarqueId} embarqueId={abierta.embarqueId} />
      </div>
    );
  }

  if (cargando) {
    return <Loader texto="CARGANDO CARTAS DE INSTRUCCIONES" />;
  }

  return (
    <DataTable
      title="Instrucciones del cliente"
      columns={columnas}
      data={datos}
      searchKeys={["codFile", "cliente", "origen", "destino", "responsable"]}
      searchPlaceholder="Buscar por file, cliente, origen…"
      emptyTitle={tab === "completas" ? "No hay cartas completas" : "No hay cartas incompletas"}
      emptyMessage="No se encontraron embarques en CTS."
      showPagination
      pageSize={10}
      onRefresh={() => void recargar()}
      isRefreshing={recargando}
      extraActions={
        <div className="flex flex-wrap items-center gap-2">
          <Tabs value={tab} onValueChange={(valor) => setTab(valor as TabLista)}>
            <TabsList>
              <TabsTrigger value="incompletas">Incompletas</TabsTrigger>
              <TabsTrigger value="completas">Completas</TabsTrigger>
            </TabsList>
          </Tabs>
          {clasificando ? (
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Consultando cartas…
            </span>
          ) : null}
        </div>
      }
    />
  );
}
