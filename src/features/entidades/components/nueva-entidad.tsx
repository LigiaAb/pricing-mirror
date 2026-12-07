"use client";

import { useMemo, useState } from "react";
import { z } from "zod";
import {
  ciudades as ciudadesCatalogo,
  empresas as empresasCatalogo,
  industrias as industriasCatalogo,
  paises as paisesCatalogo,
} from "@/features/catalogos";
import {
  useActualizarEntidad,
  useInsertarEntidad,
} from "@/features/entidades/api/use-entidad-mutations";
import { TIPO_ENTIDAD_LABEL, type TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FormFieldConfig } from "@/shared/components/form/types";
import { logger } from "@/shared/lib/logger";
import { asNumber, asText, safeString } from "@/shared/lib/text";

interface NuevaEntidadProps {
  readonly tipo?: number;
  readonly tipoEntidad?: TipoEntidad;
  readonly onCreate?: (data: Record<string, unknown>) => void;
  readonly mode?: "create" | "edit";
  readonly initialData?: Record<string, unknown> | null;
}

/** Letra de industria del legacy: primer carácter del tipo sin el prefijo "PRE-". */
function letraIndustria(tipoEntidad: TipoEntidad): string {
  return tipoEntidad.replace("PRE-", "").charAt(0);
}

export function NuevaEntidad({
  tipo,
  tipoEntidad,
  onCreate,
  mode = "create",
  initialData = null,
}: NuevaEntidadProps) {
  const [paisSeleccionado, setPaisSeleccionado] = useState(() =>
    mode === "edit" && initialData?.cod_pais ? safeString(initialData.cod_pais) : "",
  );

  const insertarEntidad = useInsertarEntidad();
  const actualizarEntidad = useActualizarEntidad();

  const { data: paises = [] } = paisesCatalogo.useLista();
  const { data: empresas = [] } = empresasCatalogo.useLista();
  const { data: ciudades = [] } = ciudadesCatalogo.useLista();
  const { data: industrias = [] } = industriasCatalogo.useLista();

  const paisesOptions = paises.map((i) => ({
    label: i.nombre_pais,
    value: String(i.cod_pais),
  }));

  const ciudadesOptions = useMemo(
    () =>
      ciudades
        .filter((c) => String(c.cod_pais) === paisSeleccionado)
        .map((c) => ({
          label: c.nombre_ciudad,
          value: String(c.cod_ciudad),
        })),
    [ciudades, paisSeleccionado],
  );

  const industriasFiltradas = useMemo(() => {
    if (!tipoEntidad) return industrias;
    const letra = letraIndustria(tipoEntidad);
    const filtradas = industrias.filter((i) => i.tipo_entidad === letra);
    return filtradas.length > 0 ? filtradas : industrias;
  }, [industrias, tipoEntidad]);

  const industriasOptions = industriasFiltradas.map((i) => ({
    label: i.nom_industria_es,
    value: String(i.cod_industria),
  }));

  const paisesAsociadosOptions = (() => {
    return empresas
      .filter((obj, index, self) => index === self.findIndex((t) => t.paisEmp === obj.paisEmp))
      .map((i) => {
        const pais = paises.find((p) => String(p.cod_pais) === String(i.paisEmp));
        return { value: String(i.paisEmp), label: pais ? pais.nombre_pais : "" };
      })
      .filter((i) => i.label);
  })();

  const defaultValues = (() => {
    if (mode === "edit" && initialData) {
      return {
        entidad_nombre: asText(initialData.entidad_nombre),
        cod_pais: initialData.cod_pais ? safeString(initialData.cod_pais) : "",
        cod_ciudad: initialData.cod_ciudad ? safeString(initialData.cod_ciudad) : "",
        cod_industria: initialData.cod_industria ? safeString(initialData.cod_industria) : "",
      };
    }
    return {
      entidad_nombre: "",
      cod_pais: "",
      cod_ciudad: "",
      cod_industria: "",
      paises_asociados: [] as string[],
    };
  })();

  const schema = (() => {
    if (mode === "edit") {
      return z.object({
        entidad_nombre: z.string().min(1, "El nombre es requerido"),
        cod_pais: z.string().min(1, "El país es requerido"),
        cod_ciudad: z.string().min(1, "La ciudad es requerida"),
        cod_industria: z.string().min(1, "La industria es requerida"),
      });
    }
    return z.object({
      entidad_nombre: z.string().min(1, "El nombre es requerido"),
      cod_pais: z.string().min(1, "El país es requerido"),
      cod_ciudad: z.string().min(1, "La ciudad es requerida"),
      cod_industria: z.string().min(1, "La industria es requerida"),
      paises_asociados: z.array(z.string()).min(1, "Seleccione al menos un país asociado"),
    });
  })();

  const fields = (() => {
    const baseFields: FormFieldConfig[] = [
      { name: "entidad_nombre", label: "Nombre", type: "text", required: true },
      {
        name: "cod_pais",
        label: "País",
        type: "select",
        required: true,
        options: paisesOptions,
        onChange: setPaisSeleccionado,
      },
      {
        name: "cod_ciudad",
        label: "Ciudad",
        type: "combobox",
        required: true,
        options: ciudadesOptions,
        placeholder: "Buscar ciudad...",
      },
      {
        name: "cod_industria",
        label: "Industria",
        type: "select",
        required: true,
        options: industriasOptions,
      },
    ];

    if (mode !== "edit") {
      const label = tipoEntidad ? TIPO_ENTIDAD_LABEL[tipoEntidad].toLowerCase() : "cliente";
      baseFields.push({
        name: "paises_asociados",
        label: `El ${label} se relacionará con:`,
        type: "multi-checkbox",
        required: true,
        options: paisesAsociadosOptions,
      });
    }

    return baseFields;
  })();

  return (
    <FormBuilder
      schema={schema}
      defaultValues={defaultValues}
      fields={fields}
      title={mode === "edit" ? "Editar Entidad" : "Crear Entidad"}
      onSubmit={async (values) => {
        try {
          if (mode === "edit" && initialData?.entidad_id) {
            await actualizarEntidad.mutateAsync({
              entidad_id: Number(initialData.entidad_id),
              entidad_nombre: values.entidad_nombre,
              cod_ciudad: Number(values.cod_ciudad),
              cod_pais: Number(values.cod_pais),
              cod_industria: Number(values.cod_industria),
              cod_estado: asNumber(initialData.cod_estado, 1),
            });
            onCreate?.({
              ...initialData,
              entidad_nombre: values.entidad_nombre,
            });
            return;
          }

          const dataAEnviar = {
            entidad_nombre: asText(values.entidad_nombre),
            cod_ciudad: Number(values.cod_ciudad),
            cod_pais: Number(values.cod_pais),
            cod_industria: Number(values.cod_industria),
            limite_credito: 0,
            cod_moneda: null,
            credito_utilizado: 0,
            cod_estado: 1,
            ...(tipo !== undefined ? { cod_tipo: tipo } : {}),
            // El schema es una unión según `mode`; solo el de alta exige `paises_asociados`.
            paises_asociados: (values as { paises_asociados?: string[] }).paises_asociados ?? [],
          };

          const resultado = await insertarEntidad.mutateAsync(dataAEnviar);
          onCreate?.({ ...dataAEnviar, entidad_id: resultado.entidad_id });
        } catch (error) {
          // El toast de error ya lo muestra el mutationCache global (query-client.ts);
          // se registra igual para no perder la traza del error.
          logger.debug("Error al crear entidad:", error);
        }
      }}
    />
  );
}
