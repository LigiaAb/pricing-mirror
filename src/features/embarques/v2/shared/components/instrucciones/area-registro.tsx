"use client";

import { Eye, Save } from "lucide-react";
import { BannerInformativo } from "@/shared/components/banner-informativo";
import { Button } from "@/shared/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import type { RegistroHistorial } from "../../lib/instrucciones/datos-maqueta";
import { faltantes, type ValoresArea } from "../../lib/instrucciones/estado";
import type { ActorInstrucciones, AreaInstruccion } from "../../lib/instrucciones/tipos";
import { FormularioArea } from "./formulario-area";

/* ==========================================================================
 * ÁREA DE REGISTRO (MAQUETA)
 *
 * Seguimiento, como `secciones/seguimiento.tsx` del módulo actual: a la
 * izquierda el formulario «Registrar Seguimiento» (`FormularioArea` con los
 * campos del área, sin su «Guardar») y a la derecha el «Historial»
 * (`TablaActividadesCTS`: Estado, Fecha programada y «Ver actividad»).
 * Mientras no hay registros, aviso ámbar «Faltan completar campos» o azul
 * «Pendiente de guardar». «Guardar» (con todos los obligatorios) agrega el
 * registro al historial en pantalla y vacía el formulario; «Ver actividad»
 * está deshabilitado en la maqueta.
 * ========================================================================== */

const fecha = new Intl.DateTimeFormat("es-GT", { dateStyle: "short", timeStyle: "short" });

export function AreaRegistro({
  area,
  actor,
  valores,
  onValores,
  registros,
  onRegistros,
}: {
  area: AreaInstruccion;
  actor: ActorInstrucciones;
  valores: ValoresArea;
  onValores: (valores: ValoresArea) => void;
  registros: readonly RegistroHistorial[];
  onRegistros: (registros: readonly RegistroHistorial[]) => void;
}) {
  const campos = area.grupos.flatMap((grupo) => grupo.campos);
  const completo = faltantes(campos, valores).length === 0;
  const singular = area.registro?.singular ?? "registro";

  const registrar = () => {
    onRegistros([
      ...registros,
      { estado: "Programada", fecha: valores.fecha || new Date().toISOString() },
    ]);
    onValores({});
  };

  return (
    <div className="flex flex-col gap-4 md:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <BannerInformativo
          ocultar={registros.length > 0}
          severidad={completo ? "info" : "warning"}
          titulo={completo ? "Pendiente de guardar" : "Faltan completar campos"}
          mensaje={
            completo
              ? `El ${singular} está completo, pero aún no se ha guardado.`
              : `Complete todos los campos para registrar el ${singular}.`
          }
        />
        <h3 className="text-sm font-semibold">{area.registro?.titulo}</h3>
        <FormularioArea
          // Al registrar se vacía el formulario: los campos se vuelven a montar.
          key={registros.length}
          area={area}
          actor={actor}
          valores={valores}
          guardados={{}}
          nuevos={[]}
          onValores={onValores}
          onNuevos={() => undefined}
          conGuardar={false}
        />
        <div className="flex justify-end">
          <Button type="button" disabled={!completo} onClick={registrar}>
            <Save />
            Guardar
          </Button>
        </div>
      </div>

      <section
        aria-label="Historial de actividades"
        className="flex min-w-0 flex-1 flex-col gap-2 rounded-md border bg-card p-2"
      >
        <h3 className="text-sm font-medium">Historial</h3>
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha programada</TableHead>
                <TableHead className="w-px">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {registros.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    No hay actividades registradas para este embarque.
                  </TableCell>
                </TableRow>
              ) : (
                registros.map((registro, indice) => (
                  // Los registros no tienen id en la maqueta; la posición es su identidad.
                  // biome-ignore lint/suspicious/noArrayIndexKey: registros sin id propio.
                  <TableRow key={indice}>
                    <TableCell>{registro.estado}</TableCell>
                    <TableCell className="tabular-nums">
                      {fecha.format(new Date(registro.fecha))}
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Ver actividad"
                        title="Ver actividad"
                        disabled
                      >
                        <Eye className="size-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
