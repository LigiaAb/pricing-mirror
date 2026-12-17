"use client";

import React from "react";
import { Input } from "@/shared/components/ui/input";
import { ComboboxOpcion } from "../../components/combobox-opcion";
import type { Unidad } from "../lib/calculos";

/* ==========================================================================
 * INGRESO DE MEDIDAS (corporativo)
 *
 * Los inputs de la calculadora de embarques: Volumen (unidad de medida, largo,
 * ancho y alto), Peso (unidad y peso unitario) y Cantidad, con sus avisos. Lo
 * usan `CalculadoraMedidas` (con «Agregar a cálculo» en `accion`) y Producto
 * del CTS (embarques v2, dentro del formulario del producto).
 * ========================================================================== */

export type FormMedida = {
  cantidad: string;

  largo: string;
  ancho: string;
  alto: string;

  pesoUnitario: string;

  unidadMedida: Unidad | null;

  unidadPeso: Unidad | null;
};

/** Validación de los inputs (la misma para cualquier pantalla). */
export function validarFormMedida(form: FormMedida) {
  const medidasLlenas = [form.largo, form.ancho, form.alto].filter(Boolean).length;
  const medidasCompletas = medidasLlenas === 3;
  const pesoCompleto = Boolean(form.pesoUnitario);
  return {
    medidasParciales: medidasLlenas > 0 && !medidasCompletas,
    pesoParcial: pesoCompleto && !form.unidadPeso,
    medidasValidas: medidasCompletas && Boolean(form.unidadMedida),
    pesoValido: pesoCompleto && Boolean(form.unidadPeso),
  };
}

/** Nombre visible de una unidad (el mismo que mostraba el select nativo). */
function textoUnidad(unidad: Unidad) {
  return String(unidad.tipo_desc ?? unidad.label ?? unidad.value);
}

/*
 * Select buscable de unidades (#165): `ComboboxOpcion`, el estándar para opciones
 * en memoria. Muestra el mismo texto que el select nativo y devuelve la unidad
 * original del catálogo, así que el formulario y las filas no cambian.
 */
function SelectUnidad({
  id,
  label,
  value,
  unidades,
  onChange,
  disabled = false,
}: {
  id: string;
  label: string;
  value: Unidad | null;
  unidades: Unidad[];
  onChange: (unidad: Unidad | null) => void;
  disabled?: boolean | undefined;
}) {
  const opciones = React.useMemo(
    () => unidades.map((unidad) => ({ value: unidad.value, label: textoUnidad(unidad) })),
    [unidades],
  );

  return (
    <ComboboxOpcion
      id={id}
      label={label}
      value={value == null ? null : { value: value.value, label: textoUnidad(value) }}
      onChange={(opcion) =>
        onChange(
          opcion == null
            ? null
            : (unidades.find((unidad) => String(unidad.value) === String(opcion.value)) ?? null),
        )
      }
      options={opciones}
      clearable={false}
      portalled={false}
      disabled={disabled}
    />
  );
}

export function IngresoMedidas({
  value,
  onChange,
  unidadesMedida,
  unidadesPeso,
  accion,
  lectura = false,
}: {
  value: FormMedida;
  onChange: (form: FormMedida) => void;
  unidadesMedida: Unidad[];
  unidadesPeso: Unidad[];
  /** Junto a Cantidad (ej. «Agregar a cálculo» de la calculadora). */
  accion?: React.ReactNode;
  /** Solo consulta: inputs deshabilitados. */
  lectura?: boolean | undefined;
}) {
  /* IDs únicos: permite varios ingresos en la misma pantalla. */
  const idBase = React.useId();
  const ids = {
    unidadMedida: `${idBase}-unidad-medida`,
    largo: `${idBase}-largo`,
    ancho: `${idBase}-ancho`,
    alto: `${idBase}-alto`,
    unidadPeso: `${idBase}-unidad-peso`,
    pesoUnitario: `${idBase}-peso-unitario`,
    cantidad: `${idBase}-cantidad`,
  };
  const { medidasParciales, pesoParcial } = validarFormMedida(value);
  const cambiar = (parche: Partial<FormMedida>) => onChange({ ...value, ...parche });

  return (
    <div className="rounded-lg border p-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        {/* VOLUMEN */}

        <div className="grid grid-cols-[minmax(10.5rem,1fr)_minmax(0,2fr)] gap-2 lg:col-span-2">
          <p className="col-span-2 text-sm font-medium">Volumen</p>

          <div className="space-y-1">
            <label htmlFor={ids.unidadMedida} className="text-xs text-muted-foreground">
              Unidad de medida
            </label>

            <SelectUnidad
              disabled={lectura}
              id={ids.unidadMedida}
              label="Unidad de medida"
              value={value.unidadMedida}
              unidades={unidadesMedida}
              onChange={(unidad) => cambiar({ unidadMedida: unidad })}
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label htmlFor={ids.largo} className="text-xs text-muted-foreground">
                Largo
              </label>

              <Input
                disabled={lectura}
                id={ids.largo}
                type="number"
                min={0}
                step="0.01"
                value={value.largo}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  cambiar({ largo: event.target.value })
                }
              />
            </div>

            <div className="space-y-1">
              <label htmlFor={ids.ancho} className="text-xs text-muted-foreground">
                Ancho
              </label>

              <Input
                disabled={lectura}
                id={ids.ancho}
                type="number"
                min={0}
                step="0.01"
                value={value.ancho}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  cambiar({ ancho: event.target.value })
                }
              />
            </div>

            <div className="space-y-1">
              <label htmlFor={ids.alto} className="text-xs text-muted-foreground">
                Alto
              </label>

              <Input
                disabled={lectura}
                id={ids.alto}
                type="number"
                min={0}
                step="0.01"
                value={value.alto}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  cambiar({ alto: event.target.value })
                }
              />
            </div>
          </div>

          {medidasParciales ? (
            <p className="col-span-2 text-xs text-destructive">
              Debe ingresar largo, ancho y alto.
            </p>
          ) : null}
        </div>

        {/* PESO */}

        <div className="grid grid-cols-[minmax(10.5rem,1fr)_minmax(0,1fr)] gap-2">
          <p className="col-span-2 text-sm font-medium">Peso</p>

          <div className="space-y-1">
            <label htmlFor={ids.unidadPeso} className="text-xs text-muted-foreground">
              Unidad de peso
            </label>

            <SelectUnidad
              disabled={lectura}
              id={ids.unidadPeso}
              label="Unidad de peso"
              value={value.unidadPeso}
              unidades={unidadesPeso}
              onChange={(unidad) => cambiar({ unidadPeso: unidad })}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor={ids.pesoUnitario} className="text-xs text-muted-foreground">
              Peso unitario
            </label>

            <Input
              disabled={lectura}
              id={ids.pesoUnitario}
              type="number"
              min={0}
              step="0.01"
              value={value.pesoUnitario}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                cambiar({ pesoUnitario: event.target.value })
              }
            />
          </div>

          {pesoParcial ? (
            <p className="col-span-2 text-xs text-destructive">
              Debe seleccionar una unidad de peso.
            </p>
          ) : null}
        </div>

        {/* CANTIDAD (y la acción de la pantalla) */}

        <div className="flex flex-wrap items-end gap-2 lg:pt-7">
          <div className="w-20 space-y-1">
            <label htmlFor={ids.cantidad} className="text-xs text-muted-foreground">
              Cantidad
            </label>

            <Input
              disabled={lectura}
              id={ids.cantidad}
              type="number"
              min={1}
              step={1}
              value={value.cantidad}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                cambiar({ cantidad: event.target.value })
              }
            />
          </div>

          {accion}
        </div>
      </div>
    </div>
  );
}
