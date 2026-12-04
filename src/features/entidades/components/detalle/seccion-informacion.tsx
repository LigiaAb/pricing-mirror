"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { actualizarEntidadByMovers } from "@/features/entidades/api/actualizar-entidad-by-movers";
import { useActualizarClienteOracle } from "@/features/entidades/api/use-entidad-mutations";
import { useToggleWarningCliente } from "@/features/entidades/api/use-entidad-warning-mutations";
import { useFetchCodTipo } from "@/features/entidades/api/use-fetch-cod-tipo";
import { useEntidad } from "@/features/entidades/api/use-fetch-entidades";
import { SeccionByMovers } from "@/features/entidades/components/detalle/seccion-by-movers";
import { NuevaEntidad } from "@/features/entidades/components/nueva-entidad";
import {
  esEntidadSoportadaByMovers,
  NOMBRE_OPCION_BYMOVERS,
} from "@/features/entidades/lib/by-movers-payload";
import {
  rutaDetalleEntidad,
  TIPO_ENTIDAD,
  type TipoEntidad,
} from "@/features/entidades/lib/entidad-tipos";
import {
  useObtenerAccionesPorNombreOpcionActual,
  useObtenerNombresOpcionesCategoriaActual,
} from "@/features/shell";
import { Button } from "@/shared/components/ui/button";
import { Loader } from "@/shared/components/ui/loader";
import { encodeId } from "@/shared/lib/sqids";

interface SeccionInformacionProps {
  tipo: TipoEntidad;
  entidadId: number | null;
}

const NOMBRE_OPCION_INFORMACION = "Información";
const NOMBRE_ACCION_AGREGAR_WARNING = "agregar-warning";

export function SeccionInformacion({ tipo, entidadId }: Readonly<SeccionInformacionProps>) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutate: toggleWarningCliente, isPending: isTogglingWarning } = useToggleWarningCliente();
  const { mutate: actualizarClienteOracle, isPending: isUpdatingOracle } =
    useActualizarClienteOracle();
  const accionesInformacion = useObtenerAccionesPorNombreOpcionActual(NOMBRE_OPCION_INFORMACION);
  const nombresOpciones = useObtenerNombresOpcionesCategoriaActual();
  const { data: tipoMeta } = useFetchCodTipo(tipo);
  const {
    data: entidad,
    isLoading,
    isError,
  } = useEntidad(entidadId ?? 0, tipo, { enabled: entidadId != null });

  if (entidadId != null && isLoading) {
    return <Loader />;
  }

  if (entidadId != null && (isError || !entidad)) {
    return <p className="text-sm text-muted-foreground">No se encontró la entidad.</p>;
  }

  if (entidadId == null) {
    return (
      <NuevaEntidad
        {...(tipoMeta?.codTipo != null ? { tipo: tipoMeta.codTipo } : {})}
        tipoEntidad={tipo}
        mode="create"
        onCreate={(data) => {
          const nuevoId = Number(data.entidad_id);
          router.replace(rutaDetalleEntidad(tipo, encodeId(nuevoId)));
          // La nueva ruta muestra consultas de entidad, nombres y países. Se
          // refresca el árbol de la ruta para que no conserve el payload de
          // `/new` mientras esas inserciones terminan de invalidar cachés.
          router.refresh();
        }}
      />
    );
  }

  const tieneWarning = entidad?.warning_cli === "S";
  const puedeAgregarWarning = accionesInformacion.some(
    (accion) => accion.nom_accion.trim().toLowerCase() === NOMBRE_ACCION_AGREGAR_WARNING,
  );
  // El shipper también se replica como proveedor, aunque su categoría no tenga
  // configurada la opción de byMovers. Solo se soportan clientes y shippers.
  const puedeReplicarByMovers =
    esEntidadSoportadaByMovers(tipo) &&
    ((nombresOpciones?.has(NOMBRE_OPCION_BYMOVERS) ?? false) || tipo === TIPO_ENTIDAD.SHIPPER);

  return (
    <div className="space-y-4">
      <NuevaEntidad
        mode="edit"
        tipoEntidad={tipo}
        initialData={entidad as unknown as Record<string, unknown>}
        onCreate={(data) => {
          queryClient.invalidateQueries({ queryKey: ["entidad", entidadId, tipo] });
          queryClient.invalidateQueries({ queryKey: ["entidades"] });

          const entidadNombre = String(data.entidad_nombre ?? "").trim();
          if (puedeReplicarByMovers && entidadNombre) {
            void actualizarEntidadByMovers({
              tipo,
              entidadId,
              cambios: { cliente_nombre: entidadNombre },
            });
          }
        }}
      />
      {tipo === "CLIENTE" || puedeAgregarWarning || puedeReplicarByMovers ? (
        <div className="flex justify-end">
          <div className="flex gap-2">
            {puedeReplicarByMovers ? <SeccionByMovers tipo={tipo} entidadId={entidadId} /> : null}

            {tipo === "CLIENTE" ? (
              <Button
                variant="outline"
                size="sm"
                disabled={isUpdatingOracle}
                onClick={() => actualizarClienteOracle(entidadId)}
              >
                {isUpdatingOracle ? "Actualizando en Oracle..." : "Actualizar en Oracle"}
              </Button>
            ) : null}
            {puedeAgregarWarning ? (
              <Button
                variant={tieneWarning ? "success" : "destructive"}
                size="sm"
                disabled={isTogglingWarning}
                onClick={() => toggleWarningCliente(entidadId)}
              >
                <AlertTriangle className="h-4 w-4" />
                {tieneWarning ? "Eliminar warning" : "Agregar warning"}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
