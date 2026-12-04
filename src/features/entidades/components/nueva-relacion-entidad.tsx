"use client";

import { useCallback, useMemo } from "react";
import { z } from "zod";
import { tipos } from "@/features/catalogos";
import { useInsertarEntidadRelacion } from "@/features/entidades/api/use-entidad-relaciones-mutations";
import { type Entidad, useFetchEntidades } from "@/features/entidades/api/use-fetch-entidades";
import {
  TIPO_ENTIDAD,
  TIPO_ENTIDAD_LABEL,
  type TipoEntidad,
} from "@/features/entidades/lib/entidad-tipos";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FieldOption, FormFieldConfig } from "@/shared/components/form/types";
import { logger } from "@/shared/lib/logger";

interface NuevaRelacionEntidadProps {
  readonly entidadId: number;
  readonly onSubmit?: (result: unknown) => void;
}

const COD_ESTADO_ACTIVO = 1;
const MIN_CARACTERES_BUSQUEDA = 3;
const TEXTO_TIPOS = "cliente, shipper, consignatario o DSV";

const FUENTE_POR_TIPO: Partial<Record<TipoEntidad, "completa" | "simplificada">> = {
  CLIENTE: "simplificada",
};

const schema = z.object({
  entidad_id_2: z.string().min(1, "Seleccione una entidad"),
  cod_tipo: z.string().min(1, "Seleccione el tipo de relación"),
  fecha_inicial: z.string().min(1, "La fecha es requerida"),
});

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function etiquetaEntidad(entidad: Entidad): string {
  const codigos = entidad.codigo_cropa
    ? `${entidad.codigo_entidad} (${entidad.codigo_cropa})`
    : String(entidad.codigo_entidad);
  return `${codigos} - ${entidad.entidad_nombre}`;
}

export function opcionesEntidades(
  porTipo: ReadonlyArray<readonly [TipoEntidad, Entidad[]]>,
  excluirEntidadId: number,
): FieldOption[] {
  const porId = new Map<string, { label: string; tipos: string[] }>();
  for (const [tipo, entidades] of porTipo) {
    for (const entidad of entidades) {
      if (Number(entidad.entidad_id) === excluirEntidadId) continue;
      const id = String(entidad.entidad_id);
      const opcion = porId.get(id) ?? { label: etiquetaEntidad(entidad), tipos: [] };
      const nombreTipo = TIPO_ENTIDAD_LABEL[tipo];
      if (!opcion.tipos.includes(nombreTipo)) opcion.tipos.push(nombreTipo);
      porId.set(id, opcion);
    }
  }
  return [...porId].map(([value, { label, tipos: nombres }]) => ({
    value,
    label,
    description: nombres.join(" · "),
  }));
}

export function filtrarOpciones(opciones: FieldOption[], termino: string): FieldOption[] {
  const busqueda = normalizar(termino.trim());
  if (busqueda.length < MIN_CARACTERES_BUSQUEDA) return [];
  return opciones.filter((opcion) =>
    normalizar(`${opcion.label} ${opcion.description ?? ""}`).includes(busqueda),
  );
}

function useEntidadesDeTipo(tipo: TipoEntidad) {
  const { data = [], isLoading } = useFetchEntidades(
    { tipo_entidad: tipo },
    undefined,
    FUENTE_POR_TIPO[tipo] ?? "completa",
  );
  return { data, isLoading };
}

export function NuevaRelacionEntidad({
  entidadId,
  onSubmit = () => {},
}: NuevaRelacionEntidadProps) {
  const insertar = useInsertarEntidadRelacion();

  const { data: tiposData = [] } = tipos.useLista();
  const tiposRelacionOptions = tiposData
    .filter((t) => t.tipoTabla === "ENTIDAD_RELACION")
    .map((t) => ({ value: String(t.codTipo), label: t.nomTipo }));

  const clientes = useEntidadesDeTipo(TIPO_ENTIDAD.CLIENTE);
  const shippers = useEntidadesDeTipo(TIPO_ENTIDAD.SHIPPER);
  const consignatarios = useEntidadesDeTipo(TIPO_ENTIDAD.CONSIGNATARIO);
  const dsvs = useEntidadesDeTipo(TIPO_ENTIDAD.DSV);
  const cargando =
    clientes.isLoading || shippers.isLoading || consignatarios.isLoading || dsvs.isLoading;

  const entidadOptions = useMemo(
    () =>
      opcionesEntidades(
        [
          [TIPO_ENTIDAD.CLIENTE, clientes.data],
          [TIPO_ENTIDAD.SHIPPER, shippers.data],
          [TIPO_ENTIDAD.CONSIGNATARIO, consignatarios.data],
          [TIPO_ENTIDAD.DSV, dsvs.data],
        ],
        Number(entidadId),
      ),
    [clientes.data, shippers.data, consignatarios.data, dsvs.data, entidadId],
  );

  const buscarEntidades = useCallback(
    async (termino: string) => filtrarOpciones(entidadOptions, termino),
    [entidadOptions],
  );

  const fields: FormFieldConfig[] = [
    {
      name: "entidad_id_2",
      label: "Entidad relacionada",
      type: "async",
      required: true,
      buscar: buscarEntidades,

      buscarQueryKey: `relacion-entidad-${entidadId}-${entidadOptions.length}`,
      minSearchLength: MIN_CARACTERES_BUSQUEDA,
      disabled: cargando,
      placeholder: cargando ? "Cargando entidades..." : `Buscar ${TEXTO_TIPOS}...`,
      searchPlaceholder: `Código, código CROPA o nombre (mín. ${MIN_CARACTERES_BUSQUEDA} caracteres)`,
    },
    {
      name: "cod_tipo",
      label: "Tipo de relación",
      type: "select",
      required: true,
      options: tiposRelacionOptions,
    },
    {
      name: "fecha_inicial",
      label: "Fecha inicial",
      type: "date",
      required: true,
    },
  ];

  return (
    <FormBuilder
      schema={schema}
      defaultValues={{ entidad_id_2: "", cod_tipo: "", fecha_inicial: "" }}
      fields={fields}
      title="Nueva Relación"
      onSubmit={async (values) => {
        try {
          const result = await insertar.mutateAsync({
            entidad_id_1: entidadId,
            entidad_id_2: Number(values.entidad_id_2),
            cod_tipo: Number(values.cod_tipo),
            fecha_inicial: values.fecha_inicial,
            cod_estado: COD_ESTADO_ACTIVO,
          });
          onSubmit(result);
        } catch (error) {
          // El toast de error ya lo muestra el mutationCache global (query-client.ts);
          // se registra igual para no perder la traza del error.
          logger.debug("Error al crear relación de entidad:", error);
        }
      }}
    />
  );
}
