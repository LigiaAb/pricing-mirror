"use client";

import { useMemo, useState } from "react";
import { empleadosUsuarios } from "@/features/catalogos";
import type { EntidadBitacora } from "@/features/entidades/api/use-fetch-entidad-bitacora";
import { useFetchEntidadBitacora } from "@/features/entidades/api/use-fetch-entidad-bitacora";
import { DataTable } from "@/shared/components/data-table/data-table";
import { Loader } from "@/shared/components/ui/loader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { formatearFechaHora } from "@/shared/lib/date";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

interface SeccionBitacoraProps {
  tipo?: string;
  entidadId: number | null;
}

const TODOS_LOS_TIPOS = "TODOS";

const TIPOS_BITACORA = [
  { value: "ENTIDAD", label: "ENTIDAD" },
  { value: "ENTIDAD_NOMBRE", label: "NOMBRE" },
  { value: "ENTIDAD_CONTACTO", label: "CONTACTO" },
  { value: "ENTIDAD_DIRECCION", label: "DIRECCION" },
  { value: "ENTIDAD_IDENTIFICACION", label: "IDENTIFICACION" },
  { value: "ENTIDAD_PAIS", label: "PAIS" },
  { value: "ENTIDAD_USUARIO", label: "Usuario" },
];

function formatearCambio(dataUltimoEstado: string): string {
  try {
    return JSON.stringify(JSON.parse(dataUltimoEstado), null, 2);
  } catch {
    return dataUltimoEstado;
  }
}

export function SeccionBitacora({ entidadId }: Readonly<SeccionBitacoraProps>) {
  const [tipoFiltro, setTipoFiltro] = useState(TODOS_LOS_TIPOS);

  const {
    data: bitacora = [],
    isLoading,
    isFetching,
    refetch,
  } = useFetchEntidadBitacora(entidadId != null ? { entidad_id: entidadId } : {}, {
    enabled: entidadId != null,
  });
  const { data: usuarios = [] } = empleadosUsuarios.useLista();

  const nombresPorUsuario = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const usuario of usuarios) {
      if (usuario.nombreCompleto) mapa.set(String(usuario.codUsuario), usuario.nombreCompleto);
    }
    return mapa;
  }, [usuarios]);

  const columns: ColumnDef<EntidadBitacora>[] = useMemo(
    () => [
      {
        accessorKey: "entidadbitacora_fecha",
        header: "Fecha",
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap">{formatearFechaHora(getValue() as string)}</span>
        ),
      },
      {
        accessorKey: "entidadbitacora_accion",
        header: "Acción",
        cell: ({ getValue }) => (getValue() === "C" ? "Creación" : "Actualización"),
      },
      {
        id: "usuario_nombre",
        header: "Usuario",
        accessorFn: (row) =>
          nombresPorUsuario.get(String(row.usuario_id)) || row.usuario_nombre || row.usuario_id,
      },
      {
        accessorKey: "data_ultimo_estado",
        header: "Cambio",
        cell: ({ getValue }) => (
          <pre className="max-w-xs whitespace-pre-wrap text-xs">
            {formatearCambio(getValue() as string)}
          </pre>
        ),
      },
    ],
    [nombresPorUsuario],
  );

  const bitacoraFiltrada = useMemo(() => {
    if (tipoFiltro === TODOS_LOS_TIPOS) return bitacora;
    return bitacora.filter((registro) => registro.entidadbitacora_tabla === tipoFiltro);
  }, [bitacora, tipoFiltro]);

  if (entidadId == null) {
    return (
      <p className="text-sm text-muted-foreground">
        Guarda primero la información básica de la entidad para ver su bitácora.
      </p>
    );
  }

  if (isLoading) return <Loader />;

  return (
    <DataTable
      data={bitacoraFiltrada}
      columns={columns}
      searchKeys={["usuario_nombre"]}
      searchPlaceholder="Buscando usuario..."
      onRefresh={() => void refetch()}
      isRefreshing={isFetching}
      extraActions={
        <Select value={tipoFiltro} onValueChange={setTipoFiltro}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS_LOS_TIPOS}>Todos los tipos</SelectItem>
            {TIPOS_BITACORA.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    />
  );
}
