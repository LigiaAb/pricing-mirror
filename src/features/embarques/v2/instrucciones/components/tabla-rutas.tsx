"use client";

import { Pencil, Save } from "lucide-react";
import { useState } from "react";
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
import { RUTAS_MAQUETA } from "../lib/datos-maqueta";

/* ==========================================================================
 * RUTAS DEL EMBARQUE (MAQUETA, SOLO OPERADOR)
 *
 * Como `RutasSection` en la carta del módulo actual (`secciones-wizard-privado.tsx`):
 * sin «Agregar» (`mostrarBotonAgregar={false}`) ni aviso «Faltan rutas»
 * (`required={false}`). Formato de `TablaDue`, como Gastos: barra vertical
 * «RUTAS», un tramo por fila con la aerolínea y las columnas País Origen,
 * Aeropuerto Origen, País Destino, Aeropuerto Destino y Vuelo. El lápiz abre
 * «Editar Ruta» (`ruta-dialog.tsx`) con los campos de `CAMPOS_RUTA`; en la
 * maqueta, «Guardar» solo actualiza la tabla en pantalla.
 * ========================================================================== */

type Ruta = Readonly<Record<string, string>>;

/** Columnas de detalle (todas menos la aerolínea, que va en la primera columna). */
const COLUMNAS = CAMPOS_RUTA.filter((campo) => campo.key !== "codEntidadProv");

export function TablaRutas() {
  const [rutas, setRutas] = useState<readonly Ruta[]>(RUTAS_MAQUETA);
  /** Tramo abierto en «Editar Ruta». */
  const [editando, setEditando] = useState<number | null>(null);
  const [borrador, setBorrador] = useState<Ruta>({});

  const faltan = CAMPOS_RUTA.some((campo) => campo.requerido && !borrador[campo.key]);
  const guardar = () => {
    setRutas(rutas.map((ruta, indice) => (indice === editando ? borrador : ruta)));
    setEditando(null);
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
              {rutas.length === 0 ? (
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
                          setBorrador(ruta);
                          setEditando(indice);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                    </TableCell>
                    <TableCell className="text-sm font-medium text-primary">
                      {ruta.codEntidadProv || `Leg ${indice + 1}`}
                    </TableCell>
                    {COLUMNAS.map((campo) => (
                      <TableCell key={campo.key} className="text-right text-xs font-medium">
                        {ruta[campo.key] || "—"}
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
                onCambio={(valor) => setBorrador({ ...borrador, [campo.key]: valor })}
              />
            ))}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button type="button" onClick={guardar} disabled={faltan}>
              <Save />
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
