"use client";

import { Eye, RefreshCw, Save } from "lucide-react";
import { useState } from "react";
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
import type {
  ActorInstrucciones,
  AreaInstruccion,
  BotonCampo,
  OpcionesArea,
} from "../../lib/instrucciones/tipos";
import { FormularioArea } from "./formulario-area";

/* ==========================================================================
 * ÁREA DE REGISTRO
 *
 * Seguimiento, como `secciones/seguimiento.tsx` del módulo actual: a la
 * izquierda el formulario «Registrar Seguimiento» (`FormularioArea` con los
 * campos del área, sin su «Guardar») y a la derecha el «Historial»
 * (`TablaActividadesCTS`: Estado, Fecha programada y «Ver actividad»).
 * Mientras no hay registros, aviso ámbar «Faltan completar campos» o azul
 * «Pendiente de guardar». «Guardar» (con todos los obligatorios) agrega el
 * registro al historial en pantalla y vacía el formulario; «Ver actividad»
 * está deshabilitado en la maqueta.
 *
 * Con `real` (operador con embarque): el historial, los contactos, «Guardar»
 * (crea la actividad), «Recargar», «Ver actividad» y los botones de los campos
 * («Editar» / «Nuevo» contacto, `alBoton`) son los del servidor.
 * ========================================================================== */

/** Seguimiento real (#385): lo da la vista del operador (`useSeguimientoOperador`). */
export type RegistroReal = {
  historial: readonly RegistroHistorial[];
  cargando: boolean;
  /** Opciones de los selects del formulario (contactos del cliente). */
  opciones: OpcionesArea;
  /** Crea el registro; `true` si se guardó (entonces se vacía el formulario). */
  registrar: (valores: ValoresArea) => Promise<boolean>;
  registrando: boolean;
  recargar: () => void;
  /** Abre el registro (con `id`). */
  ver: (id: string) => void;
  /** Botones junto a un campo (`campo.botones`): con el valor del campo. */
  alBoton?: ((campo: string, boton: BotonCampo["icono"], valor: string) => void) | undefined;
};

const fecha = new Intl.DateTimeFormat("es-GT", { dateStyle: "short", timeStyle: "short" });
/** Fecha del historial; vacía o inválida → «—» (`format` lanza con una fecha inválida). */
const formatoFecha = (valor: string) => {
  const dia = new Date(valor);
  return Number.isNaN(dia.getTime()) ? "—" : fecha.format(dia);
};

export function AreaRegistro({
  area,
  actor,
  valores,
  onValores,
  registros,
  onRegistros,
  real,
}: {
  area: AreaInstruccion;
  actor: ActorInstrucciones;
  valores: ValoresArea;
  onValores: (valores: ValoresArea) => void;
  registros: readonly RegistroHistorial[];
  onRegistros: (registros: readonly RegistroHistorial[]) => void;
  real?: RegistroReal | undefined;
}) {
  /** Sube al registrar: el formulario se vuelve a montar vacío. */
  const [vaciados, setVaciados] = useState(0);
  const campos = area.grupos.flatMap((grupo) => grupo.campos);
  const completo = faltantes(campos, valores).length === 0;
  const singular = area.registro?.singular ?? "registro";

  const registrar = () => {
    onRegistros([
      ...registros,
      { estado: "Programada", fecha: valores.fecha || new Date().toISOString() },
    ]);
    onValores({});
    setVaciados((n) => n + 1);
  };
  const lista = real?.historial ?? registros;

  return (
    <div className="flex flex-col gap-4 md:flex-row">
      {real ? (
        // #532: el seguimiento de CTS lo crea el back al confirmar la cotización (no se registra a
        // mano); los siguientes se dan desde el calendario («Ver actividad»).
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <BannerInformativo
            severidad="info"
            titulo="Seguimiento automático"
            mensaje="El seguimiento de la CTS se crea al confirmar la cotización. Los siguientes seguimientos se registran desde el calendario de actividades."
          />
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <BannerInformativo
            ocultar={lista.length > 0}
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
            key={vaciados}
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
      )}

      <section
        aria-label="Historial de actividades"
        className="flex min-w-0 flex-1 flex-col gap-2 rounded-md border bg-card p-2"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium">Historial</h3>
          {real ? (
            <Button type="button" variant="outline" size="sm" onClick={real.recargar}>
              <RefreshCw />
              Recargar
            </Button>
          ) : null}
        </div>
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
              {lista.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    {real?.cargando === true
                      ? "Cargando historial..."
                      : "No hay actividades registradas para este embarque."}
                  </TableCell>
                </TableRow>
              ) : (
                lista.map((registro, indice) => (
                  <TableRow key={registro.id ?? indice}>
                    <TableCell>{registro.estado}</TableCell>
                    <TableCell className="tabular-nums">{formatoFecha(registro.fecha)}</TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Ver actividad"
                        title="Ver actividad"
                        disabled={real == null || registro.id == null}
                        onClick={() => {
                          if (registro.id != null) real?.ver(registro.id);
                        }}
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
