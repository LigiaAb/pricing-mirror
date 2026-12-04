"use client";

import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  ExternalLink,
} from "lucide-react";
import { useMemo, useState } from "react";
import { empleadosUsuarios, estados as estadosCatalogo } from "@/features/catalogos";
import {
  type IdentificacionRequeridaPais,
  useCambiarEstadoPais,
  useEstadosProcesoPais,
  useVerificacionIdentificacionPais,
} from "@/features/entidades/api/use-entidad-pais-proceso";
import {
  type EntidadBitacora,
  useFetchEntidadBitacora,
} from "@/features/entidades/api/use-fetch-entidad-bitacora";
import type { EntidadPais } from "@/features/entidades/api/use-fetch-entidad-paises";
import { useAbrirArchivo } from "@/features/entidades/hooks/use-abrir-archivo";
import type { TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import {
  puedeAvanzarA,
  type TipoConProcesoPais,
  tieneProcesoPais,
} from "@/features/entidades/lib/proceso-pais";
import { usePermisosCategoria } from "@/features/shell";
import { DataTable } from "@/shared/components/data-table/data-table";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Label } from "@/shared/components/ui/label";
import { Loader } from "@/shared/components/ui/loader";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { Textarea } from "@/shared/components/ui/textarea";
import { formatearFechaHora } from "@/shared/lib/date";
import type { ColumnDef } from "@/shared/lib/tanstack-table";
import { cn } from "@/shared/lib/utils";

interface EntidadPaisDetalleProps {
  tipo: TipoEntidad | undefined;
  entidadId: number;
  pais: EntidadPais;
  onRegresar: () => void;
}

/**
 * Vista del ojo "ver" de un país de la entidad (VistaEntidadPaises del legacy):
 * proceso de estados del país, identificaciones requeridas y bitácora de
 * identificaciones de la entidad. Reemplaza la tabla de países mientras está
 * abierta (mismo patrón de pantalla completa + "Regresar" que EntidadDetalle),
 * en vez de mostrarse apilada debajo de la tabla.
 */
export function EntidadPaisDetalle({
  tipo,
  entidadId,
  pais,
  onRegresar,
}: Readonly<EntidadPaisDetalleProps>) {
  return (
    <section className="space-y-6" aria-label={`Detalle de ${pais.nombre_pais}`}>
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onRegresar}
          className="text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Regresar a la lista
        </Button>
        <h3 className="text-lg font-semibold text-foreground">{pais.nombre_pais}</h3>
      </div>
      {tieneProcesoPais(tipo) && (
        <ProcesoPais
          tipo={tipo}
          entidadId={entidadId}
          codPais={pais.cod_pais}
          codEstado={pais.cod_estado}
        />
      )}
      <BitacoraIdentificaciones entidadId={entidadId} />
    </section>
  );
}

interface ProcesoPaisProps {
  tipo: TipoConProcesoPais;
  entidadId: number;
  codPais: number;
  codEstado: number;
}

function ProcesoPais({ tipo, entidadId, codPais, codEstado }: Readonly<ProcesoPaisProps>) {
  const [destino, setDestino] = useState<number | null>(null);
  const [observacion, setObservacion] = useState("");

  const { data: pasos = [], isLoading } = useEstadosProcesoPais(tipo, { entidadId, codPais });
  const { data: verificacion } = useVerificacionIdentificacionPais({ entidadId, codPais });
  const { data: estados = [] } = estadosCatalogo.useLista();
  const { puedeValidar } = usePermisosCategoria("Paises");
  const cambiarEstado = useCambiarEstadoPais(tipo);

  const nombreEstado = (cod: number) =>
    estados.find((e) => Number(e.cod_estado) === cod)?.estado_desc ?? `Estado ${cod}`;

  const indiceActual = pasos.findIndex((p) => p.codEstado === codEstado);
  const pasoActual = pasos[indiceActual];
  const anterior = indiceActual > 0 ? pasos[indiceActual - 1] : undefined;

  const cerrarDialogo = () => {
    setDestino(null);
    setObservacion("");
  };

  const confirmar = () => {
    if (destino == null) return;
    cambiarEstado.mutate(
      { entidadId, codPais, codEstadoSiguiente: destino, observacion },
      { onSuccess: cerrarDialogo },
    );
  };

  if (isLoading) return <Loader />;

  return (
    <div className="space-y-4">
      <ol className="flex flex-wrap gap-2" aria-label="Proceso del país">
        {pasos.map((paso, indice) => {
          const completado = indiceActual >= 0 && indice < indiceActual;
          const actual = indice === indiceActual;
          return (
            <li
              key={paso.codEstado}
              aria-current={actual ? "step" : undefined}
              className={cn(
                "flex min-w-32 flex-1 items-center justify-center gap-1 rounded-md px-3 py-2 text-center text-xs font-medium",
                completado && "bg-success/15 text-success",
                actual && "bg-primary text-primary-foreground",
                !completado && !actual && "bg-muted text-muted-foreground",
              )}
            >
              {completado && <Check className="size-3.5" aria-hidden="true" />}
              {nombreEstado(paso.codEstado)}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {anterior && (
            <Button
              variant="outline"
              size="sm"
              disabled={cambiarEstado.isPending}
              onClick={() => setDestino(anterior.codEstado)}
            >
              <ChevronLeft className="size-4" />
              Retroceder
            </Button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {pasoActual?.siguientes.map((siguiente) => (
            <Button
              key={siguiente}
              size="sm"
              disabled={
                cambiarEstado.isPending ||
                !puedeAvanzarA(siguiente, {
                  estadoActual: pasoActual.codEstado,
                  identificacionesPendientes: verificacion?.cantidadPendientes ?? null,
                  puedeValidar,
                })
              }
              onClick={() => setDestino(siguiente)}
            >
              {nombreEstado(siguiente)}
              <ChevronRight className="size-4" />
            </Button>
          ))}
        </div>
      </div>

      {verificacion && <IdentificacionesRequeridas verificacion={verificacion} />}

      <Dialog open={destino != null} onOpenChange={(open) => !open && cerrarDialogo()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {destino != null ? `Cambiar a ${nombreEstado(destino)}` : "Cambiar estado"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="observacion-cambio-estado-pais">Observación</Label>
            <Textarea
              id="observacion-cambio-estado-pais"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={cerrarDialogo}>
              Cancelar
            </Button>
            <Button disabled={cambiarEstado.isPending} onClick={confirmar}>
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function IdentificacionesRequeridas({
  verificacion,
}: Readonly<{
  verificacion: {
    mensaje: string;
    cantidadPendientes: number;
    identificaciones: IdentificacionRequeridaPais[];
  };
}>) {
  const archivo = useAbrirArchivo();

  // cantidad_pendientes < 0: el backend no pudo evaluar el país y solo manda el aviso.
  if (verificacion.cantidadPendientes < 0) {
    return (
      <Alert variant="warning">
        <AlertDescription>{verificacion.mensaje}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-2">
      {verificacion.cantidadPendientes > 0 && (
        <Alert variant="warning">
          <AlertDescription>{verificacion.mensaje}</AlertDescription>
        </Alert>
      )}
      <h4 className="text-sm font-semibold">Identificaciones requeridas</h4>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tipo</TableHead>
            <TableHead>Número</TableHead>
            <TableHead>Documento</TableHead>
            <TableHead className="text-center">Ingresada</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {verificacion.identificaciones.map((identificacion) => (
            <TableRow key={identificacion.codIdentificacion}>
              <TableCell>{identificacion.nombre}</TableCell>
              <TableCell>{identificacion.numero || "—"}</TableCell>
              <TableCell>
                {identificacion.ruta ? (
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto max-w-48 px-0"
                    aria-label={`Ver archivo ${identificacion.ruta.split("/").pop()}`}
                    onClick={() => void archivo.abrir(identificacion.ruta)}
                    disabled={archivo.isPending}
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    <span className="truncate">{identificacion.ruta.split("/").pop()}</span>
                  </Button>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell className="text-center">
                {identificacion.ingresada ? (
                  <CircleCheck className="inline size-4 text-success" aria-label="Ingresada" />
                ) : (
                  <CircleX className="inline size-4 text-destructive" aria-label="Pendiente" />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const ACCION_BITACORA: Record<string, string> = { C: "Creación", U: "Actualización" };

function BitacoraIdentificaciones({ entidadId }: Readonly<{ entidadId: number }>) {
  const { data: bitacora = [], isLoading } = useFetchEntidadBitacora({
    entidad_id: entidadId,
    entidadbitacora_tabla: "ENTIDAD_IDENTIFICACION",
  });
  const { data: usuarios = [] } = empleadosUsuarios.useLista();

  const nombresPorUsuario = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const usuario of usuarios) {
      if (usuario.nombreCompleto) mapa.set(String(usuario.codUsuario), usuario.nombreCompleto);
    }
    return mapa;
  }, [usuarios]);

  const recientesPrimero = useMemo(
    () =>
      [...bitacora].sort((a, b) => b.entidadbitacora_fecha.localeCompare(a.entidadbitacora_fecha)),
    [bitacora],
  );

  const columns: ColumnDef<EntidadBitacora>[] = useMemo(
    () => [
      {
        id: "usuario_nombre",
        header: "Usuario",
        accessorFn: (row) =>
          nombresPorUsuario.get(String(row.usuario_id)) || row.usuario_nombre || row.usuario_id,
      },
      {
        accessorKey: "entidadbitacora_accion",
        header: "Acción",
        cell: ({ getValue }) => ACCION_BITACORA[getValue() as string] ?? "Anulación",
      },
      {
        accessorKey: "entidadbitacora_fecha",
        header: "Fecha",
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap">{formatearFechaHora(getValue() as string)}</span>
        ),
      },
    ],
    [nombresPorUsuario],
  );

  if (isLoading) return <Loader />;

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold">Bitácora</h4>
      <DataTable
        data={recientesPrimero}
        columns={columns}
        searchKeys={["usuario_nombre"]}
        searchPlaceholder="Buscando usuario..."
      />
    </div>
  );
}
