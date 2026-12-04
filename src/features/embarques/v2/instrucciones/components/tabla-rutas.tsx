"use client";

import { Pencil, Save } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { CampoPorTipo } from "../../shared/components/campos";
import { CAMPOS_RUTA } from "../../shared/lib/campos-embarque";
import type { RutasOperador } from "../hooks/use-rutas-operador";
import { RUTAS_MAQUETA } from "../lib/datos-maqueta";
import type { FilaRuta } from "../lib/rutas";

/* ==========================================================================
 * RUTAS DEL EMBARQUE (SOLO OPERADOR)
 *
 * Como `RutasSection` en la carta del módulo actual (`secciones-wizard-privado.tsx`):
 * sin «Agregar» (`mostrarBotonAgregar={false}`) ni aviso «Faltan rutas»
 * (`required={false}`). Formato de `TablaDue`, como Gastos: barra vertical
 * «RUTAS», un tramo por fila con la aerolínea y las columnas País Origen,
 * Aeropuerto Origen, País Destino, Aeropuerto Destino y Vuelo. El lápiz abre
 * «Editar Ruta» (`ruta-dialog.tsx`) con los campos de `CAMPOS_RUTA`.
 *
 * Con `rutas` (`useRutasOperador`): los tramos del embarque, que son los del
 * Scalling de la cotización (o su origen → destino si no tiene), y «Guardar»
 * inserta o actualiza el tramo. Sin `rutas` (maqueta): datos de ejemplo y
 * «Guardar» solo actualiza la tabla en pantalla.
 * ========================================================================== */

type Ruta = Readonly<Record<string, string>>;

/** Datos de ejemplo como filas (los valores ya son los nombres). */
const FILAS_MAQUETA: readonly FilaRuta[] = RUTAS_MAQUETA.map((valores) => ({
  id: null,
  valores: { ...valores },
  nombres: { ...valores },
  deCotizacion: false,
}));

/** Columnas de detalle (todas menos la aerolínea, que va en la primera columna). */
const COLUMNAS = CAMPOS_RUTA.filter((campo) => campo.key !== "codEntidadProv");

export function TablaRutas({ rutas: reales }: { rutas?: RutasOperador | undefined }) {
  const [maqueta, setMaqueta] = useState<readonly FilaRuta[]>(FILAS_MAQUETA);
  const rutas = reales?.filas ?? maqueta;
  /** Tramo abierto en «Editar Ruta». */
  const [editando, setEditando] = useState<number | null>(null);
  const [borrador, setBorrador] = useState<Ruta>({});

  const opciones = reales?.opciones;
  /** Opciones de cada campo del diálogo; los aeropuertos, los del país elegido. */
  const opcionesDe = (clave: string) => {
    if (opciones == null) return undefined;
    switch (clave) {
      case "codEntidadProv":
        return opciones.aerolineas;
      case "codPaisOrigen":
      case "codPaisDestino":
        return opciones.paises;
      case "puertoIdOrigen":
      case "puertoIdDestino": {
        const pais = borrador[clave === "puertoIdOrigen" ? "codPaisOrigen" : "codPaisDestino"];
        return opciones.puertos.filter((p) => p.codPais === pais);
      }
      default:
        return undefined;
    }
  };
  /** Nombre que se muestra en la tabla: el del catálogo o el que trae el tramo. */
  const nombre = (fila: FilaRuta, clave: string): string => {
    const valor = fila.valores[clave] ?? "";
    return opcionesDe(clave)?.find((o) => o.value === valor)?.label ?? fila.nombres[clave] ?? valor;
  };
  /** Cambiar el país limpia su aeropuerto. */
  const cambiar = (clave: string, valor: string) => {
    const aeropuerto =
      clave === "codPaisOrigen"
        ? "puertoIdOrigen"
        : clave === "codPaisDestino"
          ? "puertoIdDestino"
          : null;
    setBorrador({ ...borrador, [clave]: valor, ...(aeropuerto ? { [aeropuerto]: "" } : {}) });
  };

  const faltan = CAMPOS_RUTA.some((campo) => campo.requerido && !borrador[campo.key]);
  const guardar = async () => {
    if (editando == null) return;
    const fila = rutas[editando];
    if (reales == null || fila == null) {
      setMaqueta(
        maqueta.map((f, indice) =>
          indice === editando ? { ...f, valores: borrador, nombres: borrador } : f,
        ),
      );
      setEditando(null);
      return;
    }
    if (await reales.guardar(fila, editando, borrador)) setEditando(null);
  };

  return (
    <section className="flex flex-row overflow-hidden rounded-lg border">
      <div className="flex w-12 shrink-0 items-center justify-center bg-primary text-primary-foreground">
        <span className="-rotate-90 whitespace-nowrap text-sm font-semibold tracking-[0.2em]">
          RUTAS
        </span>
      </div>
      <div className="min-w-0 flex-1 p-4">
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-px">
                  <span className="sr-only">Acciones</span>
                </TableHead>
                <TableHead>
                  <span className="sr-only">Aerolínea</span>
                </TableHead>
                {COLUMNAS.map((campo) => (
                  <TableHead key={campo.key} className="text-right">
                    {campo.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {reales?.cargando ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMNAS.length + 2}
                    className="text-center text-muted-foreground"
                  >
                    Cargando rutas…
                  </TableCell>
                </TableRow>
              ) : rutas.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMNAS.length + 2}
                    className="text-center text-muted-foreground"
                  >
                    Sin datos
                  </TableCell>
                </TableRow>
              ) : (
                rutas.map((ruta, indice) => (
                  // Los tramos no tienen id en la maqueta; la posición es su identidad.
                  // biome-ignore lint/suspicious/noArrayIndexKey: tramos sin id propio.
                  <TableRow key={indice}>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label="Editar ruta"
                        title="Editar"
                        onClick={() => {
                          setBorrador(ruta.valores);
                          setEditando(indice);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                    </TableCell>
                    <TableCell className="text-sm font-medium text-primary">
                      <div className="flex flex-col items-start gap-1">
                        {nombre(ruta, "codEntidadProv") || `Leg ${indice + 1}`}
                        {ruta.deCotizacion ? (
                          <Badge variant="outline" title="Origen y destino de la cotización">
                            De la cotización
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    {COLUMNAS.map((campo) => (
                      <TableCell key={campo.key} className="text-right text-xs font-medium">
                        {nombre(ruta, campo.key) || "—"}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog
        open={editando != null}
        onOpenChange={(abrir) => {
          if (!abrir) setEditando(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Ruta</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CAMPOS_RUTA.map((campo) => (
              <CampoPorTipo
                key={`${editando}-${campo.key}`}
                id={`ruta-${campo.key}`}
                campo={{
                  label: campo.label,
                  requerido: campo.requerido === true,
                  ...(campo.tipo == null ? {} : { tipo: campo.tipo }),
                }}
                valor={borrador[campo.key]}
                opcionesCatalogo={opcionesDe(campo.key)}
                onCambio={(valor) => cambiar(campo.key, valor)}
              />
            ))}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => void guardar()}
              disabled={faltan || reales?.guardando === true}
            >
              <Save />
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
