"use client";

import { z } from "zod";
import { tipos } from "@/features/catalogos";
import { useContextoOperativoStore } from "@/features/shell";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FormFieldConfig } from "@/shared/components/form/types";
import { logger } from "@/shared/lib/logger";
import { asText, normalizarBusqueda } from "@/shared/lib/text";
import {
  useActualizarEntidadContacto,
  useInsertarEntidadContacto,
} from "../api/use-entidad-contacto-mutations";

type StringNumberOrNull = string | number | null;

interface NuevoContactoEntidadProps {
  readonly entidadId: string | number;
  readonly contactoId?: StringNumberOrNull;
  readonly initialValues?: Record<string, unknown>;
  readonly codTipo?: StringNumberOrNull;
  readonly onSubmit?: (result: unknown) => void;
  /** Datos del contacto guardado, para sincronizaciones externas. */
  readonly onSaved?: (contacto: Record<string, unknown>) => void;
  readonly readOnly?: boolean;
  /**
   * Descripciones del catálogo `ENTIDAD_CONTACTOS` que se ofrecen en el campo
   * "Tipo(s)". Sin valor se muestran todas.
   */
  readonly tiposPermitidos?: readonly string[];
}

const schema = z.object({
  lista_cod_tipo: z.array(z.string()).min(1, "Seleccione al menos un tipo"),
  entidadcontacto_nombre: z.string().min(1, "El nombre es requerido"),
  entidadcontacto_email: z.string().min(1, "El email es requerido"),
  entidadcontacto_telefono: z.string().min(1, "El teléfono es requerido"),
});

/** Compara descripciones sin importar mayúsculas, acentos ni espacios repetidos. */
function normalizarDescripcionTipo(descripcion: string) {
  return normalizarBusqueda(descripcion).replaceAll(/\s+/g, " ").trim();
}

export function NuevoContactoEntidad({
  entidadId,
  contactoId = null,
  initialValues = {},
  onSubmit = () => {},
  onSaved,
  readOnly = false,
  tiposPermitidos,
}: NuevoContactoEntidadProps) {
  const insertarContacto = useInsertarEntidadContacto();
  const actualizarContacto = useActualizarEntidadContacto();

  const { currentEmpresa, currentCentroCosto } = useContextoOperativoStore();
  const empresaActiva = currentEmpresa?.cod_empresa ?? null;
  const centroCostoActivo = currentCentroCosto?.cod_cc ?? null;

  const isEditing = Boolean(contactoId);

  const normalizedInitialValues = (() => {
    const vals = initialValues || {};
    return {
      lista_cod_tipo: (() => {
        if (Array.isArray(vals.lista_cod_tipo)) {
          return (vals.lista_cod_tipo as unknown[]).map(String);
        }
        if (Array.isArray(vals.data_entidad_contacto_tipo)) {
          return (vals.data_entidad_contacto_tipo as Record<string, unknown>[]).map((t) =>
            String(t.cod_tipo || t.COD_TIPO),
          );
        }
        return [];
      })(),
      entidadcontacto_nombre: asText(vals.entidadcontacto_nombre),
      entidadcontacto_email: asText(vals.entidadcontacto_email),
      entidadcontacto_telefono: asText(vals.entidadcontacto_telefono),
    };
  })();

  const { data: tiposData = [] } = tipos.useLista();
  const tiposPermitidosNormalizados = tiposPermitidos?.map(normalizarDescripcionTipo);
  const tiposOptions = tiposData
    .filter((t) => t.tipoTabla === "ENTIDAD_CONTACTOS")
    .filter(
      (t) =>
        !tiposPermitidosNormalizados ||
        tiposPermitidosNormalizados.includes(normalizarDescripcionTipo(t.nomTipo)),
    )
    .map((t) => ({
      value: String(t.codTipo),
      label: t.nomTipo,
    }));

  const fields: FormFieldConfig[] = [
    {
      name: "lista_cod_tipo",
      label: "Tipo(s)",
      type: "multi-checkbox",
      required: true,
      options: tiposOptions,
    },
    {
      name: "entidadcontacto_nombre",
      label: "Nombre",
      type: "text",
      required: true,
      readOnly,
    },
    {
      name: "entidadcontacto_email",
      label: "Email",
      type: "text",
      required: true,
      readOnly,
    },
    {
      name: "entidadcontacto_telefono",
      label: "Teléfono",
      type: "text",
      required: true,
      readOnly,
    },
  ];

  return (
    <FormBuilder
      schema={schema}
      defaultValues={normalizedInitialValues}
      fields={fields}
      hideFooter={readOnly}
      onSubmit={async (values) => {
        if (!entidadId) {
          logger.error("Missing entidadId when saving contacto");
          return;
        }

        const payload = {
          entidad_id: Number(entidadId),
          cod_estado: 1,
          entidadcontacto_nombre: asText(values.entidadcontacto_nombre),
          entidadcontacto_email: asText(values.entidadcontacto_email),
          entidadcontacto_telefono: asText(values.entidadcontacto_telefono),
          lista_cod_tipo: values.lista_cod_tipo as string[],
          cod_emp: empresaActiva,
          cod_cc: centroCostoActivo,
        };

        try {
          let result: unknown;
          if (isEditing) {
            result = await actualizarContacto.mutateAsync({
              ...payload,
              entidadcontacto_id: Number(contactoId),
            });
          } else {
            result = await insertarContacto.mutateAsync(payload);
          }

          onSaved?.({
            entidadcontacto_email: payload.entidadcontacto_email,
            entidadcontacto_telefono: payload.entidadcontacto_telefono,
            data_entidad_contacto_tipo: payload.lista_cod_tipo.map((codigo) => ({
              tipo_descripcion:
                tiposOptions.find((opcion) => String(opcion.value) === String(codigo))?.label ?? "",
            })),
          });

          if (onSubmit) {
            onSubmit(result);
          }
        } catch (error) {
          logger.error("Error guardando contacto de entidad:", error);
        }
      }}
    />
  );
}
