"use client";

import { RefreshCcw } from "lucide-react";
import * as React from "react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { useEmbarqueSeleccionado } from "../../shared/components/embarque-context";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import { Dato } from "../../shared/components/utils";
import { camposDe, type GestionActividad } from "../../shared/lib/gestion-actividades";
import { useTarifasCargos } from "../hooks/use-tarifas-cargos";
import { faltantes, type RegistroHistorico } from "../lib/reserva";
import {
  CAMPOS_TARIFAS,
  type ComparacionTarifas,
  calculadosTarifas,
  type EstadoRubro,
  esActividadTarifas,
  monto,
  PENDIENTE_TARIFAS,
  requisitosTarifas,
} from "../lib/tarifas-cargos";
import { AvisoReserva, CamposReserva, gestionSinCampos, ResumenRegistro } from "./campos-reserva";

/* ==========================================================================
 * TARIFAS Y CARGOS · OPS 8.1
 *
 * Gastos reales de la coordinación (última versión) contra los cotizados
 * (versión 1), por rubro y con totales y profit por moneda (ver
 * `lib/tarifas-cargos.ts`). Con diferencias exige «Autorizado por»; lo
 * confirmado y lo calculado van al histórico (queda «Hecha»).
 * ========================================================================== */

type Tarifas = ReturnType<typeof useTarifasCargos>;

export function TarifasCargos({
  gestion,
  ...props
}: PropsActividad & { gestion: GestionActividad }) {
  const embarque = useEmbarqueSeleccionado();

  // Sin embarque (fuera de la vista general) o actividad no conectada: maqueta.
  if (embarque == null || !esActividadTarifas(props.actividad.id)) {
    return <TarjetaActividad {...props} gestion={gestion} />;
  }
  return <ConEmbarque {...props} gestion={gestion} embarqueId={embarque.id} />;
}

function ConEmbarque({
  embarqueId,
  ...props
}: PropsActividad & { gestion: GestionActividad; embarqueId: number }) {
  const tarifas = useTarifasCargos(embarqueId);

  if (tarifas.cargando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(props.gestion, props.gestion.accion ?? "Confirmar")}
        accionDeshabilitada
        antesDeCampos={<AvisoReserva texto="Consultando los gastos del embarque…" />}
      />
    );
  }
  return (
    <FormularioTarifas
      // Se reinicia al cambiar de embarque o al registrar uno nuevo.
      key={`${embarqueId}-${tarifas.registro?.id ?? "nuevo"}`}
      {...props}
      registrado={tarifas.registro}
      tarifas={tarifas}
    />
  );
}

const ESTADOS: Record<EstadoRubro, { texto: string; variante: "outline" | "secondary" }> = {
  igual: { texto: "Igual", variante: "outline" },
  diferencia: { texto: "Diferencia", variante: "secondary" },
  nuevo: { texto: "No cotizado", variante: "secondary" },
  quitado: { texto: "Quitado", variante: "secondary" },
};

const valorO = (simbolo: string, valor: number | null) =>
  valor == null ? "—" : monto(simbolo, valor);

/** Rubros cotizados contra los reales, con los totales por moneda de venta. */
function TablaTarifas({
  comparacion,
  version,
  onRecargar,
}: {
  comparacion: ComparacionTarifas;
  version: number | null;
  onRecargar: () => void;
}) {
  const { filas, totales } = comparacion;
  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Cotización (versión 1) contra los gastos actuales
          {version == null ? "" : ` (versión ${version})`}.
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={onRecargar}>
          <RefreshCcw className="size-3.5" aria-hidden="true" />
          Recargar gastos
        </Button>
      </div>
      {filas.length === 0 ? (
        <AvisoReserva texto="La coordinación no tiene gastos." />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table className="text-xs">
            <TableHeader>
              <TableRow>
                <TableHead>Rubro</TableHead>
                <TableHead>Proveedor</TableHead>
                <TableHead className="text-right">Costo cotizado</TableHead>
                <TableHead className="text-right">Costo real</TableHead>
                <TableHead className="text-right">Venta cotizada</TableHead>
                <TableHead className="text-right">Venta real</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map((fila) => (
                <TableRow key={fila.key}>
                  <TableCell>{fila.servicio}</TableCell>
                  <TableCell>{fila.proveedor}</TableCell>
                  <TableCell className="text-right">
                    {valorO(fila.simbolo, fila.costoCotizado)}
                  </TableCell>
                  <TableCell className="text-right">
                    {valorO(fila.simbolo, fila.costoReal)}
                  </TableCell>
                  <TableCell className="text-right">
                    {valorO(fila.simbolo, fila.ventaCotizada)}
                  </TableCell>
                  <TableCell className="text-right">
                    {valorO(fila.simbolo, fila.ventaReal)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={ESTADOS[fila.estado].variante}>
                      {ESTADOS[fila.estado].texto}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              {totales.map((total) => (
                <TableRow key={total.codMoneda}>
                  <TableCell colSpan={2} className="font-medium">
                    TOTAL {total.simbolo}
                  </TableCell>
                  <TableCell className="text-right">
                    {monto(total.simbolo, total.costoCotizado)}
                  </TableCell>
                  <TableCell className="text-right">
                    {monto(total.simbolo, total.costoReal)}
                  </TableCell>
                  <TableCell className="text-right">
                    {monto(total.simbolo, total.ventaCotizada)}
                  </TableCell>
                  <TableCell className="text-right">
                    {monto(total.simbolo, total.ventaReal)}
                  </TableCell>
                  <TableCell />
                </TableRow>
              ))}
            </TableFooter>
          </Table>
        </div>
      )}
    </section>
  );
}

/** Totales, profit y versión: solo consulta. */
function Calculados({ valores }: { valores: Record<string, string> }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Object.entries(valores).map(([etiqueta, valor]) => (
        <Dato key={etiqueta} label={etiqueta} valor={valor || "—"} />
      ))}
    </div>
  );
}

function FormularioTarifas({
  gestion,
  registrado,
  tarifas,
  ...props
}: PropsActividad & {
  gestion: GestionActividad;
  registrado: RegistroHistorico | null;
  tarifas: Tarifas;
}) {
  const campos = camposDe(gestion);
  const accion = gestion.accion ?? "Confirmar";
  const [editando, setEditando] = React.useState(registrado == null);
  const [valores, setValores] = React.useState<Record<string, string>>(() =>
    registrado == null
      ? {}
      : Object.fromEntries(
          Object.entries(registrado.valores).filter(
            ([etiqueta, valor]) => valor && campos.some((campo) => campo.label === etiqueta),
          ),
        ),
  );
  const { comparacion, version } = tarifas;
  const calculados = calculadosTarifas(comparacion, version, tarifas.pesoOficial);
  const tabla = (
    <TablaTarifas
      comparacion={comparacion}
      version={version}
      onRecargar={() => void tarifas.recargarGastos()}
    />
  );

  // Registrado: solo consulta («Editar» vuelve al formulario con lo registrado).
  if (registrado != null && !editando) {
    return (
      <TarjetaActividad
        {...props}
        gestion={gestionSinCampos(gestion, "Editar")}
        estado="hecha"
        onAccion={() => setEditando(true)}
        antesDeCampos={
          <div className="space-y-3">
            <ResumenRegistro
              registro={registrado}
              campos={campos}
              titulo={props.actividad.resultado}
            />
            {tabla}
          </div>
        }
      />
    );
  }

  const pendientes = [
    ...faltantes(campos, valores),
    ...requisitosTarifas(tarifas.repesoRegistrado, tarifas.reales, comparacion, valores),
  ];
  const cambiar = (etiqueta: string, valor: string) =>
    setValores((previos) => ({ ...previos, [etiqueta]: valor }));

  return (
    <TarjetaActividad
      {...props}
      gestion={gestionSinCampos(gestion, accion, PENDIENTE_TARIFAS)}
      onAccion={() => void tarifas.registrar({ ...calculados, ...valores })}
      accionDeshabilitada={pendientes.length > 0}
      procesando={tarifas.registrando}
      antesDeCampos={
        <div className="space-y-3">
          <Calculados valores={calculados} />
          {tabla}
          {comparacion.conDiferencia > 0 ? (
            <AvisoReserva
              texto={`Hay ${comparacion.conDiferencia} rubro(s) con diferencia contra la cotización: indicar quién las autoriza (${CAMPOS_TARIFAS.autorizadoPor}).`}
            />
          ) : null}
          <CamposReserva
            prefijo={`${props.actividad.id}-tarifas`}
            campos={campos}
            valores={valores}
            onCambio={cambiar}
          />
          {pendientes.length > 0 ? (
            <AvisoReserva texto={`Falta: ${pendientes.join(", ")}.`} />
          ) : null}
          {registrado == null ? null : (
            <button
              type="button"
              className="text-xs text-muted-foreground underline underline-offset-2"
              onClick={() => setEditando(false)}
            >
              Cancelar edición
            </button>
          )}
        </div>
      }
    />
  );
}
