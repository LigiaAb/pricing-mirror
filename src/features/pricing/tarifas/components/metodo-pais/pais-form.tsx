"use client";

import { Plus, Save, X } from "lucide-react";
import React from "react";
import {
  buscarPuntosEnlace,
  ComboboxOpcion,
  MIN_BUSQUEDA_PUNTO_ENLACE,
  useCiudadesPais,
} from "@/features/pricing/shared";
import { AsyncComboboxInput } from "@/shared/components/form/fields/async-combobox-input";
import { Button } from "@/shared/components/ui/button";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { InputGroup } from "@/shared/components/ui/input-group";
import type { FilaMetodoPais, RutaOption } from "./pais-columns";

type Props = {
  value?: FilaMetodoPais | null;

  esTerrestre: boolean;

  tiposRuta: RutaOption[];
  continentes: RutaOption[];
  paises: RutaOption[];
  tiposPuntoEnlace: RutaOption[];

  onGuardar: (row: FilaMetodoPais) => void;
  onCancelar?: () => void;

  isPending?: boolean;
};

export function PaisForm({
  value,
  esTerrestre,
  tiposRuta,
  continentes,
  paises,
  tiposPuntoEnlace,
  onGuardar,
  onCancelar,
  isPending = false,
}: Props) {
  const [row, setRow] = React.useState<FilaMetodoPais>(value ?? ({} as FilaMetodoPais));

  React.useEffect(() => {
    setRow(value ?? ({} as FilaMetodoPais));
  }, [value]);

  const paisesFiltrados = React.useMemo(() => {
    if (!row.continente) return [];

    return paises.filter((pais) => String(pais.cod_continente) === String(row.continente?.value));
  }, [paises, row.continente]);

  // Solo las ciudades del país elegido (la lista completa pesa varios MB).
  const { opciones: ciudadesPais, cargando: cargandoCiudades } = useCiudadesPais(row.pais?.value);
  const ciudadesFiltradas = ciudadesPais as RutaOption[];

  // Puntos del país y tipo elegidos, buscados en el servidor al escribir (no hay catálogo completo).
  const codPais = row.pais?.value;
  const codTipo = row.tipo_puntoenlace?.value;
  const buscarPuntos = React.useCallback(
    async (texto: string) =>
      (await buscarPuntosEnlace(texto, { codPais, codTipo })) as RutaOption[],
    [codPais, codTipo],
  );

  const guardar = () => {
    if (!row.tipo) return;
    if (!row.continente) return;

    onGuardar(row);
  };

  const esEdicion = Boolean(row.cod_tarifa_ruta);

  return (
    <div className="grid items-end gap-2 md:grid-cols-2 xl:grid-cols-6">
      <Field>
        <FieldLabel>Tipo de Ruta</FieldLabel>

        <InputGroup>
          <ComboboxOpcion<RutaOption>
            label="Tipo de Ruta"
            value={row.tipo ?? null}
            onChange={(tipo) =>
              setRow((prev) => ({
                ...prev,
                tipo,
              }))
            }
            options={tiposRuta}
            placeholder="Seleccione..."
            searchPlaceholder="Buscar tipo de ruta..."
          />
        </InputGroup>
      </Field>

      <Field>
        <FieldLabel>Continente</FieldLabel>

        <InputGroup>
          <ComboboxOpcion<RutaOption>
            label="Continente"
            value={row.continente ?? null}
            onChange={(continente) =>
              setRow((prev) => ({
                ...prev,
                continente,
                pais: null,
                ciudad: null,
                tipo_puntoenlace: null,
                punto_enlace: null,
              }))
            }
            options={continentes}
            placeholder="Seleccione..."
            searchPlaceholder="Buscar continente..."
          />
        </InputGroup>
      </Field>

      <Field>
        <FieldLabel>País</FieldLabel>

        <InputGroup>
          <ComboboxOpcion<RutaOption>
            label="País"
            value={row.pais ?? null}
            onChange={(pais) =>
              setRow((prev) => ({
                ...prev,
                pais,
                ciudad: null,
                punto_enlace: null,
              }))
            }
            options={paisesFiltrados}
            placeholder="Seleccione..."
            searchPlaceholder="Buscar país..."
            disabled={!row.continente}
          />
        </InputGroup>
      </Field>

      {esTerrestre ? (
        <Field>
          <FieldLabel>Ciudad</FieldLabel>

          <InputGroup>
            <ComboboxOpcion<RutaOption>
              label="Ciudad"
              value={row.ciudad ?? null}
              onChange={(ciudad) =>
                setRow((prev) => ({
                  ...prev,
                  ciudad,
                  tipo_puntoenlace: null,
                  punto_enlace: null,
                }))
              }
              options={ciudadesFiltradas}
              placeholder={cargandoCiudades ? "Cargando ciudades..." : "Seleccione..."}
              searchPlaceholder="Buscar ciudad..."
              disabled={!row.pais}
            />
          </InputGroup>
        </Field>
      ) : (
        <>
          <Field>
            <FieldLabel>Tipo</FieldLabel>

            <InputGroup>
              <ComboboxOpcion<RutaOption>
                label="Tipo"
                value={row.tipo_puntoenlace ?? null}
                onChange={(tipo_puntoenlace) =>
                  setRow((prev) => ({
                    ...prev,
                    tipo_puntoenlace,
                    punto_enlace: null,
                    ciudad: null,
                  }))
                }
                options={tiposPuntoEnlace}
                placeholder="Seleccione..."
                searchPlaceholder="Buscar tipo..."
                disabled={!row.pais}
              />
            </InputGroup>
          </Field>

          <Field>
            <FieldLabel>Aduana/Puerto/Aeropuerto</FieldLabel>

            <AsyncComboboxInput<RutaOption>
              label="Aduana/Puerto/Aeropuerto"
              value={row.punto_enlace ?? null}
              onChange={(punto_enlace) =>
                setRow((prev) => ({
                  ...prev,
                  punto_enlace,
                  ciudad: null,
                }))
              }
              fetchOptions={buscarPuntos}
              queryKey={`tarifas-ruta-punto-${codPais ?? ""}-${codTipo ?? ""}`}
              minSearchLength={MIN_BUSQUEDA_PUNTO_ENLACE}
              fetchOnEmpty={false}
              getOptionValue={(punto) => String(punto.value)}
              getOptionLabel={(punto) => punto.label}
              placeholder="Seleccione..."
              searchPlaceholder="Buscar por código o nombre..."
              contentClassName="z-[9999]"
              clearable
              disabled={!row.pais || !row.tipo_puntoenlace}
            />
          </Field>
        </>
      )}

      <div className="flex gap-2">
        <Button type="button" onClick={guardar} disabled={isPending}>
          {esEdicion ? <Save className="size-4" /> : <Plus className="size-4" />}

          {esEdicion ? "Guardar" : "Agregar"}
        </Button>

        {esEdicion && (
          <Button type="button" variant="outline" onClick={onCancelar} disabled={isPending}>
            <X className="size-4" />
            Cancelar
          </Button>
        )}
      </div>
    </div>
  );
}
