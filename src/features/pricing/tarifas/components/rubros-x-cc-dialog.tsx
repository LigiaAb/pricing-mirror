"use client";

import { format, isValid, parseISO } from "date-fns";
import { Building2, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import {
  type CentroCostoCatalog,
  ComboboxOpcion,
  type EmpresaCatalog,
  type RubroCatalog,
  useCatalogosPricing,
} from "@/features/pricing/shared";
import { useContextoOperativoStore } from "@/features/shell";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { useEliminarRubroXCc, useInsertarRubroXCc, useRubrosXCc } from "../api/rubros-x-cc";
import { usePermisosTarifas } from "../hooks/use-permisos-tarifas";

/* ==========================================================================
 * RUBROS POR CENTRO DE COSTO (mantenimiento de RUBRO_X_CC)
 *
 * Un rubro sin relaciones aparece en todos los centros de costo; al darle la
 * primera relación, solo aparece en los centros de costo relacionados (ver
 * `lib/rubros-x-cc.ts`). Se elige empresa y centro de costo (por defecto, los
 * del contexto), se ven sus rubros relacionados y se agregan o quitan.
 * ========================================================================== */

const mismoId = (a: unknown, b: unknown) => a != null && b != null && String(a) === String(b);

const formatearFecha = (fecha: string | null | undefined) => {
  if (!fecha) return "";
  const fechaDate = parseISO(fecha);
  return isValid(fechaDate) ? format(fechaDate, "dd/MM/yyyy HH:mm") : fecha;
};

export function RubrosXCcDialog({ disabled = false }: { disabled?: boolean | undefined }) {
  const [abierto, setAbierto] = React.useState(false);

  return (
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={() => setAbierto(true)}
      >
        <Building2 className="h-4 w-4" aria-hidden="true" />
        Rubros por CC
      </Button>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Rubros por centro de costo</DialogTitle>
          <DialogDescription>
            Un rubro sin relaciones aparece en todos los centros de costo. Con al menos una
            relación, solo aparece en los centros de costo relacionados.
          </DialogDescription>
        </DialogHeader>
        {abierto ? <ContenidoRubrosXCc /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ContenidoRubrosXCc() {
  const { catalogos } = useCatalogosPricing();
  const { puedeAgregar, puedeEliminar } = usePermisosTarifas();
  const relacionesQuery = useRubrosXCc();
  const insertar = useInsertarRubroXCc();
  const eliminar = useEliminarRubroXCc();

  const codEmpresaContexto = useContextoOperativoStore(
    (state) => state.currentEmpresa?.cod_empresa,
  );
  const codCcContexto = useContextoOperativoStore((state) => state.currentCentroCosto?.cod_cc);

  const empresas = catalogos.empresas;
  const centrosCosto = catalogos.centrosCosto;
  const rubros = catalogos.rubros;

  const [empresa, setEmpresa] = React.useState<EmpresaCatalog | null>(null);
  const [centroCosto, setCentroCosto] = React.useState<CentroCostoCatalog | null>(null);
  const [rubro, setRubro] = React.useState<RubroCatalog | null>(null);

  // Empresa y centro de costo del contexto en cuanto cargan los catálogos.
  const [inicializado, setInicializado] = React.useState(false);
  if (!inicializado && empresas.length > 0 && centrosCosto.length > 0) {
    setInicializado(true);
    const empresaContexto = empresas.find((e) => mismoId(e.value, codEmpresaContexto)) ?? null;
    setEmpresa(empresaContexto);
    setCentroCosto(
      empresaContexto
        ? (centrosCosto.find(
            (cc) =>
              mismoId(cc.value, codCcContexto) && mismoId(cc.codEmpresaCc, empresaContexto.value),
          ) ?? null)
        : null,
    );
  }

  const centrosCostoEmpresa = React.useMemo(
    () => centrosCosto.filter((cc) => mismoId(cc.codEmpresaCc, empresa?.value)),
    [centrosCosto, empresa?.value],
  );

  const relacionesCc = React.useMemo(
    () =>
      (relacionesQuery.data ?? []).filter(
        (rel) =>
          mismoId(rel.cod_empresa, empresa?.value) && mismoId(rel.cod_cc, centroCosto?.value),
      ),
    [relacionesQuery.data, empresa?.value, centroCosto?.value],
  );

  // Solo se ofrecen los rubros que aún no están relacionados con este centro de costo.
  const rubrosDisponibles = React.useMemo(
    () => rubros.filter((r) => !relacionesCc.some((rel) => mismoId(rel.cod_rubro, r.value))),
    [rubros, relacionesCc],
  );

  const nombreRubro = (codRubro: unknown) =>
    rubros.find((r) => mismoId(r.value, codRubro))?.label ?? `Rubro ${String(codRubro)}`;

  const handleAgregar = () => {
    if (empresa?.value == null || centroCosto?.value == null || rubro?.value == null) return;

    insertar.mutate(
      { cod_empresa: empresa.value, cod_cc: centroCosto.value, cod_rubro: rubro.value },
      { onSuccess: () => setRubro(null) },
    );
  };

  const puedeGuardar =
    puedeAgregar && empresa != null && centroCosto != null && rubro != null && !insertar.isPending;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="rubros-x-cc-empresa">Empresa</FieldLabel>
          <ComboboxOpcion
            id="rubros-x-cc-empresa"
            label="Empresa"
            value={empresa}
            options={empresas}
            portalled={false}
            onChange={(opcion) => {
              setEmpresa(opcion);
              setCentroCosto(null);
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="rubros-x-cc-centro-costo">Centro de costo</FieldLabel>
          <ComboboxOpcion
            id="rubros-x-cc-centro-costo"
            label="Centro de costo"
            value={centroCosto}
            options={centrosCostoEmpresa}
            portalled={false}
            disabled={empresa == null}
            onChange={setCentroCosto}
          />
        </Field>
      </div>

      {puedeAgregar ? (
        <div className="flex flex-col gap-2 md:flex-row md:items-end">
          <Field className="flex-1">
            <FieldLabel htmlFor="rubros-x-cc-rubro">Rubro</FieldLabel>
            <ComboboxOpcion
              id="rubros-x-cc-rubro"
              label="Rubro"
              value={rubro}
              options={rubrosDisponibles}
              portalled={false}
              disabled={centroCosto == null}
              onChange={setRubro}
            />
          </Field>
          <Button type="button" size="sm" disabled={!puedeGuardar} onClick={handleAgregar}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Agregar
          </Button>
        </div>
      ) : null}

      <div className="rounded-md border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rubro</TableHead>
              <TableHead>Fecha de registro</TableHead>
              {puedeEliminar ? <TableHead className="w-16 text-right">Quitar</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {relacionesCc.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={puedeEliminar ? 3 : 2}
                  className="text-center text-muted-foreground"
                >
                  {centroCosto == null
                    ? "Elige empresa y centro de costo."
                    : relacionesQuery.isLoading
                      ? "Cargando…"
                      : "Este centro de costo no tiene rubros relacionados."}
                </TableCell>
              </TableRow>
            ) : (
              relacionesCc.map((rel) => (
                <TableRow key={String(rel.cod_rubro_x_cc)}>
                  <TableCell>{nombreRubro(rel.cod_rubro)}</TableCell>
                  <TableCell>{formatearFecha(rel.fecha_registro)}</TableCell>
                  {puedeEliminar ? (
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Quitar ${nombreRubro(rel.cod_rubro)}`}
                        disabled={eliminar.isPending}
                        onClick={() => eliminar.mutate(rel.cod_rubro_x_cc)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
