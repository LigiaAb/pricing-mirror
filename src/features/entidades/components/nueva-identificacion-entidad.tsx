"use client";

import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useGuardarArchivo } from "@/features/archivos";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FormFieldConfig } from "@/shared/components/form/types";
import { logger } from "@/shared/lib/logger";
import { asText } from "@/shared/lib/text";
import {
  useActualizarEntidadIdentificacion,
  useInsertarEntidadIdentificacion,
} from "../api/use-entidad-identificacion-mutations";

type StringNumberOrNull = string | number | null;

interface NuevaIdentificacionEntidadProps {
  /** Nombre fijo usado por formularios que ya conocen el tipo de identificación. */
  readonly identificacion?: string;
  readonly valorInicial?: string;
  readonly fechaInicioInicial?: string | null;
  readonly fechaFinInicial?: string | null;
  readonly rutaArchivoInicial?: string | null;
  readonly requiereDocumentacion?: boolean;
  readonly opcionesValor?: FormFieldConfig["options"];
  readonly entidadidentificacionId?: StringNumberOrNull;
  readonly codIdentificacion?: number | null;
  /** Nombre del catálogo (`NIT`, `COD_CROPA`, …) para sincronizaciones externas. */
  readonly nomIdentificacion?: string | null;
  readonly entidadId?: StringNumberOrNull;
  readonly codTipo?: StringNumberOrNull;
  readonly onSubmit?: (data: Record<string, unknown>) => void;
  /** Datos de la identificación guardada, para sincronizaciones externas. */
  readonly onSaved?: (identificacion: Record<string, unknown>) => void;
  readonly readOnly?: boolean;
}

const schema = z.object({
  valor: z.string().min(1, "El valor es requerido"),
  entidadidentificacion_fecha_inicio: z.string().optional(),
  entidadidentificacion_fecha_fin: z.string().optional(),
  archivo: z.unknown().optional(),
});

function extraerRutaArchivo(resultado: unknown): string {
  if (typeof resultado === "string") return resultado;
  if (resultado && typeof resultado === "object") {
    const ruta = (resultado as Record<string, unknown>).ruta_archivo;
    if (typeof ruta === "string") return ruta;
  }
  throw new Error("El servidor no devolvió la ruta del archivo cargado.");
}

export function NuevaIdentificacionEntidad({
  identificacion = "",
  valorInicial = "",
  fechaInicioInicial = null,
  fechaFinInicial = null,
  rutaArchivoInicial = null,
  requiereDocumentacion = false,
  opcionesValor = [],
  entidadidentificacionId = null,
  codIdentificacion = null,
  nomIdentificacion = null,
  entidadId = null,
  codTipo = null,
  onSubmit = () => {},
  onSaved,
  readOnly: _readOnly,
}: NuevaIdentificacionEntidadProps) {
  const queryClient = useQueryClient();
  const crearIdentificacion = useInsertarEntidadIdentificacion();
  const actualizarIdentificacion = useActualizarEntidadIdentificacion();
  const guardarArchivo = useGuardarArchivo();

  const isEditing = Boolean(entidadidentificacionId);

  const mostrarIdentificacionFija = Boolean(identificacion);
  const defaultValues = {
    valor: valorInicial,
    entidadidentificacion_fecha_inicio: fechaInicioInicial?.slice(0, 10) ?? "",
    entidadidentificacion_fecha_fin: fechaFinInicial?.slice(0, 10) ?? "",
  };

  const fields: FormFieldConfig[] = [
    ...(mostrarIdentificacionFija
      ? [
          {
            name: "identificacion",
            label: "Identificación",
            type: "text" as const,
            readOnly: true,
          },
        ]
      : []),
    {
      name: "valor",
      label: "Valor",
      type: opcionesValor.length > 0 ? "select" : "text",
      placeholder: opcionesValor.length > 0 ? "Seleccione un valor" : undefined,
      required: true,
      options: opcionesValor,
    },
    {
      name: "entidadidentificacion_fecha_inicio",
      label: "Fecha de inicio",
      type: "date",
    },
    {
      name: "entidadidentificacion_fecha_fin",
      label: "Fecha final",
      type: "date",
    },
    ...(requiereDocumentacion
      ? [
          {
            name: "archivo",
            label: "Archivo PDF",
            type: "file" as const,
            accept: "application/pdf,.pdf",
            hint: "Opcional",
          },
        ]
      : []),
  ];

  return (
    <FormBuilder
      schema={schema}
      defaultValues={defaultValues}
      fields={fields}
      onSubmit={async (values) => {
        if (!entidadId || !codIdentificacion) return;

        try {
          const archivo = values.archivo instanceof File ? values.archivo : null;
          const rutaArchivo = archivo
            ? extraerRutaArchivo(
                await guardarArchivo.mutateAsync({
                  archivo,
                  tipo_documento: "entidad",
                  cod_tipo: Number(codTipo),
                  entidad_id: Number(entidadId),
                }),
              )
            : rutaArchivoInicial;
          const payload = {
            entidad_id: Number(entidadId),
            cod_identificacion: codIdentificacion,
            entidadidentificacio_numero: asText(values.valor),
            cod_estado: 1,
            entidadidentificacion_fecha_inicio:
              asText(values.entidadidentificacion_fecha_inicio) || null,
            entidadidentificacion_fecha_fin: asText(values.entidadidentificacion_fecha_fin) || null,
            entidadidentificacion_ruta: rutaArchivo,
          };
          let result: unknown;
          if (isEditing) {
            result = await actualizarIdentificacion.mutateAsync({
              ...payload,
              entidadidentificacion_id: Number(entidadidentificacionId),
            });
          } else {
            result = await crearIdentificacion.mutateAsync(payload);
          }

          if (codTipo && entidadId) {
            queryClient.invalidateQueries({
              queryKey: ["entidad-identificacion", { cod_tipo: codTipo, entidad_id: entidadId }],
            });
          }

          onSaved?.({
            nom_identificacion: nomIdentificacion ?? identificacion,
            entidadidentificacion_numero: asText(values.valor),
          });

          if (onSubmit) {
            onSubmit({
              identificacion,
              valor: values.valor,
              rutaArchivo,
              id: (result as Record<string, unknown>)?.entidadidentificacion_id,
              cod_identificacion: codIdentificacion,
            });
          }
        } catch (err) {
          logger.error("Error al crear/actualizar identificación:", err);
        }
      }}
      labels={{ submit: "Aceptar" }}
    />
  );
}
