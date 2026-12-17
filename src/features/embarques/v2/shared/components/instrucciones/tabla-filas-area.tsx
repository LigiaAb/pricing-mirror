"use client";

import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { CalculadoraMedidas } from "@/features/pricing/shared";
import { BannerInformativo } from "@/shared/components/banner-informativo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";
import { editaCampo } from "../../lib/instrucciones/areas";
import { faltantes, type ValoresArea } from "../../lib/instrucciones/estado";
import {
  dimensionesDeFilas,
  filasDesdeDimensiones,
  totalesDeFilas,
} from "../../lib/instrucciones/producto";
import type {
  ActorInstrucciones,
  AreaInstruccion,
  CatalogosArea,
} from "../../lib/instrucciones/tipos";
import { SoloConsulta } from "../utils";
import { FormularioArea } from "./formulario-area";

/* ==========================================================================
 * ÁREA DE FILAS: TABLA Y DIÁLOGO DE UNA FILA (MAQUETA)
 *
 * Producto, como `cargas-publicas` y `carga-form-dialog` del módulo actual:
 *   - «Agregar producto» y, por fila, Editar y Eliminar (o «Ver» si el actor
 *     no edita); Eliminar pide confirmación (`cargas-publicas-eliminar-dialog`);
 *   - marca por fila: ✓ verde completa o ⚠ ámbar con el tooltip de lo que falta;
 *   - columnas `area.filas.columnas` más el CW calculado, y su total (en
 *     pantalla, «Peso de cobro / Chargeable weight», `ETIQUETA_CW`);
 *   - bultos, peso y medidas con la calculadora de embarques (`CalculadoraMedidas`,
 *     la de Cotización): botón «Calculadora», una fila por producto
 *     (`producto.ts`); el grupo `disposicion: "calculadora"` no va en el diálogo;
 *   - diálogo «Editar / Ver producto» con los demás campos (Mercancía;
 *     `FormularioArea`, sin su «Guardar») y los totales de la fila;
 *   - lista temporal: agregar, editar o eliminar solo cambia la tabla en pantalla
 *     (filas «Sin guardar»); la carta se guarda con el «Guardar» de la tabla
 *     (`onGuardar`) y «Descartar cambios» vuelve a lo guardado (`filasGuardadas`).
 * ========================================================================== */

const numero = new Intl.NumberFormat("es-GT", { maximumFractionDigits: 2 });

/** Etiqueta del CW en pantalla. */
const ETIQUETA_CW = "Peso de cobro / Chargeable weight";

export function TablaFilasArea({
  area,
  actor,
  filas,
  onFilas,
  filasGuardadas = [],
  onGuardar,
  guardando = false,
  cartaCompletada = false,
  catalogos,
}: {
  area: AreaInstruccion;
  actor: ActorInstrucciones;
  filas: readonly ValoresArea[];
  onFilas: (filas: readonly ValoresArea[]) => void;
  /** Filas guardadas en la carta: las demás son temporales («Sin guardar»). */
  filasGuardadas?: readonly ValoresArea[] | undefined;
  /** Guarda la lista temporal en la carta. Sin él, «Guardar» deshabilitado (maqueta). */
  onGuardar?: (() => void) | undefined;
  guardando?: boolean | undefined;
  /** Carta Completada: lo que solo se edita hasta completar queda en solo consulta. */
  cartaCompletada?: boolean | undefined;
  /** Opciones de los campos de la fila y CW con su unidad de medida (#385). Sin ellos, CW en cm. */
  catalogos?: CatalogosArea | undefined;
}) {
  const cwDe = catalogos?.cw ?? (() => 0);
  /** Grupo que se llena con la calculadora (Producto: bultos, peso y medidas). */
  const grupoCalculadora = area.grupos.find((grupo) => grupo.disposicion === "calculadora");
  const datosCalculadora = catalogos?.calculadora;
  /** Diálogo de una fila: sin el grupo de la calculadora. */
  const areaDialogo =
    grupoCalculadora == null
      ? area
      : { ...area, grupos: area.grupos.filter((grupo) => grupo !== grupoCalculadora) };
  /** Fila abierta en el diálogo: índice, o `"nueva"`. */
  const [abierta, setAbierta] = useState<number | "nueva" | null>(null);
  const [borrador, setBorrador] = useState<ValoresArea>({});
  /** Fila por eliminar, a la espera de confirmación. */
  const [porEliminar, setPorEliminar] = useState<number | null>(null);

  const campos = area.grupos.flatMap((grupo) => grupo.campos);
  const columnas = (area.filas?.columnas ?? []).flatMap((clave) => {
    const campo = campos.find((c) => c.key === clave);
    return campo ? [campo] : [];
  });
  const singular = area.filas?.singular ?? "fila";
  const edita = campos.some((campo) => editaCampo(campo, actor, cartaCompletada));
  const editaMedidas = (grupoCalculadora?.campos ?? []).some((campo) =>
    editaCampo(campo, actor, cartaCompletada),
  );
  // El total como el de la calculadora (suma y luego redondea), no la suma de cada fila.
  const cwTotal =
    datosCalculadora == null
      ? filas.reduce((suma, fila) => suma + cwDe(fila), 0)
      : totalesDeFilas(filas, datosCalculadora).valorCw;
  const guardadas = new Set(filasGuardadas.map((fila) => JSON.stringify(fila)));
  const esTemporal = (fila: ValoresArea) => !guardadas.has(JSON.stringify(fila));
  const sinGuardar = JSON.stringify(filas) !== JSON.stringify(filasGuardadas);
  const eliminadas = filasGuardadas.filter(
    (guardada) => !filas.some((fila) => JSON.stringify(fila) === JSON.stringify(guardada)),
  ).length;

  const abrir = (fila: number | "nueva") => {
    setBorrador(fila === "nueva" ? {} : (filas[fila] ?? {}));
    setAbierta(fila);
  };
  const guardar = () => {
    onFilas(
      abierta === "nueva"
        ? [...filas, borrador]
        : filas.map((fila, indice) => (indice === abierta ? borrador : fila)),
    );
    setAbierta(null);
  };
  const titulo =
    abierta === "nueva" ? `Agregar ${singular}` : edita ? `Editar ${singular}` : `Ver ${singular}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {grupoCalculadora ? (
          <div className="flex flex-wrap items-center gap-2">
            <CalculadoraMedidas
              trigger={
                <Button type="button" size="sm">
                  <Calculator />
                  Calculadora
                </Button>
              }
              dimensiones={
                datosCalculadora == null ? [] : dimensionesDeFilas(filas, datosCalculadora)
              }
              {...(datosCalculadora == null
                ? {}
                : {
                    unidades: datosCalculadora,
                    nombreTransporte: datosCalculadora.transporte,
                  })}
              sinTotalesDirectos
              lectura={!editaMedidas}
              onAplicar={({ dimensiones }) => onFilas(filasDesdeDimensiones(filas, dimensiones))}
            />
            {editaMedidas ? null : <SoloConsulta />}
          </div>
        ) : edita ? (
          <Button type="button" size="sm" onClick={() => abrir("nueva")}>
            <Plus />
            Agregar {singular}
          </Button>
        ) : (
          <SoloConsulta />
        )}
        <span className="text-sm text-muted-foreground">
          {ETIQUETA_CW} total:{" "}
          <strong className="text-foreground">{numero.format(cwTotal)} kg</strong>
        </span>
      </div>

      <BannerInformativo
        ocultar={!edita || !sinGuardar}
        severidad="info"
        titulo="Pendiente de guardar"
        mensaje={`La lista tiene cambios${
          eliminadas > 0
            ? ` (${eliminadas} ${singular}${eliminadas === 1 ? "" : "s"} por eliminar)`
            : ""
        } que aún no se guardan en la carta: dé clic en «Guardar».`}
      />

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20" />
              <TableHead className="w-8" />
              {columnas.map((campo) => (
                <TableHead
                  key={campo.key}
                  className={campo.tipo === "numero" ? "text-right" : undefined}
                >
                  {campo.label}
                </TableHead>
              ))}
              <TableHead className="text-right">{ETIQUETA_CW} (kg)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columnas.length + 3}
                  className="h-20 text-center text-muted-foreground"
                >
                  No hay {singular}s.{" "}
                  {grupoCalculadora && editaMedidas
                    ? "Agréguelos con la «Calculadora»: una fila por producto."
                    : edita && !grupoCalculadora
                      ? `Use «Agregar ${singular}».`
                      : ""}
                </TableCell>
              </TableRow>
            ) : (
              filas.map((fila, indice) => {
                const falta = faltantes(campos, fila).map((campo) => campo.label);
                return (
                  // Las filas no tienen id en la maqueta; la posición es su identidad.
                  // biome-ignore lint/suspicious/noArrayIndexKey: filas sin id propio.
                  <TableRow key={indice}>
                    <TableCell>
                      {edita ? (
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={`Editar ${singular}`}
                            title={`Editar ${singular}`}
                            onClick={() => abrir(indice)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive"
                            aria-label={`Eliminar ${singular}`}
                            title={`Eliminar ${singular}`}
                            onClick={() => setPorEliminar(indice)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Ver ${singular}`}
                          title={`Ver ${singular}`}
                          onClick={() => abrir(indice)}
                        >
                          <Eye className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                    <TableCell>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          {falta.length === 0 ? (
                            <CheckCircle2
                              className="size-4 text-emerald-500"
                              aria-label="Completo"
                            />
                          ) : (
                            <AlertTriangle
                              className="size-4 text-amber-500"
                              aria-label="Faltan datos"
                            />
                          )}
                        </TooltipTrigger>
                        <TooltipContent className="max-w-64 px-2.5 py-1.5 text-xs">
                          {falta.length === 0 ? "Completo" : `Faltan: ${falta.join(", ")}`}
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    {columnas.map((campo, columna) => (
                      <TableCell
                        key={campo.key}
                        className={campo.tipo === "numero" ? "text-right tabular-nums" : undefined}
                      >
                        {fila[campo.key] || "—"}
                        {columna === 0 && esTemporal(fila) ? (
                          <Badge
                            variant="outline"
                            className="ml-2 border-amber-500 text-amber-600"
                            title="Se guarda en la carta al dar clic en «Guardar»"
                          >
                            Sin guardar
                          </Badge>
                        ) : null}
                      </TableCell>
                    ))}
                    <TableCell className="text-right tabular-nums">
                      {numero.format(cwDe(fila))}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {edita ? (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {sinGuardar ? (
            <Button
              type="button"
              variant="outline"
              disabled={guardando}
              onClick={() => onFilas(filasGuardadas)}
            >
              <Undo2 />
              Descartar cambios
            </Button>
          ) : null}
          <Button
            type="button"
            disabled={onGuardar == null || !sinGuardar || guardando}
            onClick={onGuardar}
          >
            {guardando ? <Loader2 className="animate-spin" /> : <Save />}
            Guardar
          </Button>
        </div>
      ) : null}

      <AlertDialog
        open={porEliminar != null}
        onOpenChange={(abrirDialogo) => !abrirDialogo && setPorEliminar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar {singular}?</AlertDialogTitle>
            <AlertDialogDescription>
              El {singular} se quitará de la lista; se elimina de la carta al dar clic en «Guardar».
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => onFilas(filas.filter((_, indice) => indice !== porEliminar))}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={abierta != null}
        onOpenChange={(abrirDialogo) => !abrirDialogo && setAbierta(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
          </DialogHeader>
          <FormularioArea
            area={areaDialogo}
            actor={actor}
            valores={borrador}
            guardados={borrador}
            nuevos={[]}
            onValores={setBorrador}
            onNuevos={() => undefined}
            conGuardar={false}
            cartaCompletada={cartaCompletada}
            opciones={catalogos?.opciones}
            alCambiar={catalogos?.alCambiar}
          />
          <TotalesFila fila={borrador} cw={cwDe(borrador)} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAbierta(null)}>
              {edita ? "Cancelar" : "Cerrar"}
            </Button>
            {edita ? (
              <Button type="button" onClick={guardar}>
                <Plus />
                {abierta === "nueva" ? "Agregar a la lista" : "Aplicar en la lista"}
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Número positivo de un campo de la fila (0 si no lo es). */
const positivo = (texto: string | undefined) => {
  const valor = Number(texto);
  return Number.isFinite(valor) && valor > 0 ? valor : 0;
};

/**
 * Totales de la fila abierta, como los de la calculadora de Cotización
 * (`CalculadoraMedidas`): cantidad, peso y peso de cobro, con lo que lo define
 * (el peso o el peso volumétrico, `cwDeFila`).
 */
function TotalesFila({ fila, cw }: { fila: ValoresArea; cw: number }) {
  const peso = Math.ceil(positivo(fila.pesoTotal));
  const tipo =
    cw === 0 ? "Sin cálculo" : cw > peso ? "Por peso volumétrico" : "Por peso (kilogramos)";
  return (
    <div className="grid grid-cols-2 gap-3 rounded-lg border p-3 sm:grid-cols-3">
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">Cantidad total</p>
        <p className="text-lg font-semibold tabular-nums">
          {numero.format(positivo(fila.cantidad))}
        </p>
      </div>
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">Peso (kg)</p>
        <p className="text-lg font-semibold tabular-nums">{numero.format(peso)}</p>
      </div>
      <div className="col-span-2 space-y-1 sm:col-span-1">
        <p className="text-xs text-muted-foreground">{ETIQUETA_CW} (kg)</p>
        <p className="text-xl font-semibold tabular-nums">{numero.format(cw)}</p>
        <p className="text-xs text-muted-foreground">{tipo}</p>
      </div>
    </div>
  );
}
