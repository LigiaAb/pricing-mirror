import { Ban, Eye } from "lucide-react";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import type { Entidad } from "@/features/entidades/api/use-fetch-entidades";
import { rutaDetalleEntidad, type TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { DataTableColumnHeader } from "@/shared/components/data-table/data-table";
import { Badge } from "@/shared/components/ui/badge";
import { encodeId } from "@/shared/lib/sqids";
import type { ColumnDef } from "@/shared/lib/tanstack-table";

export const COD_ESTADO_ANULADO = 5;

interface EntidadesColumnsArgs {
  tipo: TipoEntidad;
  router: AppRouterInstance;
  /** Ausente cuando el usuario no tiene el permiso (tabla-principal: Anular). */
  onAnular?: ((entidad: Entidad) => void) | undefined;
}

export function entidadesColumns({
  tipo,
  router,
  onAnular,
}: EntidadesColumnsArgs): ColumnDef<Entidad>[] {
  const irAlDetalle = (row: Entidad) => {
    const encoded = encodeId(Number(row.entidad_id));
    router.push(rutaDetalleEntidad(tipo, encoded));
  };

  return [
    {
      id: "acciones",
      header: "",
      cell: ({ row }) => {
        const estado = Number(row.original.cod_estado);
        return (
          <div className="flex gap-1">
            <button
              type="button"
              aria-label="Ver"
              title="Ver"
              className="inline-flex size-8 items-center justify-center rounded hover:bg-muted/50 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                irAlDetalle(row.original);
              }}
            >
              <Eye className="size-4" />
            </button>
            {onAnular && estado !== COD_ESTADO_ANULADO && (
              <button
                type="button"
                aria-label="Anular"
                title="Anular"
                className="inline-flex size-8 items-center justify-center rounded hover:bg-muted/50 cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onAnular(row.original);
                }}
              >
                <Ban className="size-4 text-destructive" />
              </button>
            )}
          </div>
        );
      },
      size: 80,
      enableSorting: false,
    },
    {
      accessorKey: "codigo_entidad",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Código" />,
    },
    {
      accessorKey: "codigo_cropa",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Codigo Cropa" />,
    },
    {
      accessorKey: "entidad_nombre",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre" />,
    },
    {
      accessorKey: "nombre_pais",
      header: ({ column }) => <DataTableColumnHeader column={column} title="País" />,
    },
    {
      accessorKey: "nombre_ciudad",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Ciudad" />,
    },
    {
      accessorKey: "estado_desc",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ getValue }) => <Badge variant="outline">{String(getValue() ?? "")}</Badge>,
    },
  ];
}
