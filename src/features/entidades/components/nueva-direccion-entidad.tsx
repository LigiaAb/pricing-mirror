"use client";

import { useState } from "react";
import { z } from "zod";
import {
  type Distrito,
  departamentos,
  distritos,
  municipios,
  paises,
  tipos,
} from "@/features/catalogos";
import { FormBuilder } from "@/shared/components/form/base-form";
import type { FormFieldConfig } from "@/shared/components/form/types";
import { logger } from "@/shared/lib/logger";
import { asText } from "@/shared/lib/text";
import {
  useActualizarEntidadDireccion,
  useInsertarEntidadDireccion,
} from "../api/use-entidad-direccion-mutations";
import { useFetchEntidadesDireccion } from "../api/use-fetch-entidades-direccion";

interface NuevaDireccionEntidadProps {
  readonly entidadId: string | number;
  readonly tipo?: string | number;
  readonly fixedTipoLabel?: string | null;
  readonly reConsultar?: (direccion: string) => void;
  readonly editMode?: boolean;
  readonly direccionId?: string | number | null;
  readonly initialValues?: Record<string, unknown> | null;
  /** Datos de la dirección guardada, para sincronizaciones externas. */
  readonly onSaved?: (direccion: Record<string, unknown>) => void;
  /** Exige la ubicación completa de El Salvador en todas las direcciones del cliente CRM. */
  readonly requiereDistritoSv?: boolean;
}

const PAIS_EL_SALVADOR = "el salvador";
const NOMENCLATURA_FACTURACION = "FAC";

// Tamaños de ENTIDAD_DIRECCION en Azure (la dirección también se replica a DIRCLIE_DIR de Oracle, de 200).
// No se usa maxLength en el input: el navegador cortaría en silencio una dirección pegada.
const MAX_DIRECCION = 200;
const MAX_ZONA_KM = 10;

const textoMaximo = (etiqueta: string, maximo: number) =>
  z
    .string()
    .trim()
    .max(maximo, {
      error: (issue) =>
        `${etiqueta} admite máximo ${maximo} caracteres (tiene ${String(issue.input).length}).`,
    });

/** La factura electrónica de El Salvador toma el municipio y el distrito de esta dirección. */
export function crearSchemaDireccion(
  codPaisSv?: string,
  codTipoFacturacion?: string,
  catalogoDistritos?: Distrito[],
  requiereDistritoSv = false,
) {
  return z
    .object({
      cod_tipo: z.string().min(1, "El tipo es requerido"),
      entidaddireccion_direccion: textoMaximo("La dirección", MAX_DIRECCION).min(
        1,
        "La dirección es requerida",
      ),
      entidaddireccion_zona: textoMaximo("La zona", MAX_ZONA_KM).optional(),
      entidaddireccion_km: textoMaximo("El KM", MAX_ZONA_KM).optional(),
      cod_pais: z.string().min(1, "El país es requerido"),
      cod_depto: z.string().min(1, "El departamento es requerido"),
      cod_muni: z.string().optional(),
      cod_distrito: z.string().optional(),
    })
    .superRefine((valores, ctx) => {
      if (
        valores.cod_pais !== codPaisSv ||
        (!requiereDistritoSv && valores.cod_tipo !== codTipoFacturacion)
      )
        return;
      if (
        valores.cod_pais === codPaisSv &&
        valores.cod_distrito &&
        catalogoDistritos &&
        !catalogoDistritos.some(
          (d) =>
            String(d.cod_distrito) === valores.cod_distrito &&
            String(d.cod_muni) === valores.cod_muni &&
            String(d.cod_depto) === valores.cod_depto,
        )
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["cod_distrito"],
          message:
            "Seleccione un distrito válido para el municipio y departamento. Revise el dato guardado.",
        });
      }
      if (!valores.cod_muni) {
        ctx.addIssue({ code: "custom", path: ["cod_muni"], message: "El municipio es requerido" });
      }
      if (!valores.cod_distrito) {
        ctx.addIssue({
          code: "custom",
          path: ["cod_distrito"],
          message: "El distrito es requerido",
        });
      }
    });
}

export function NuevaDireccionEntidad({
  entidadId,
  tipo,
  fixedTipoLabel = null,
  reConsultar,
  editMode = false,
  direccionId = null,
  initialValues: providedInitial = null,
  onSaved,
  requiereDistritoSv = false,
}: NuevaDireccionEntidadProps) {
  const [paisElegido, setPaisSeleccionado] = useState<string>();
  const [departamentoElegido, setDepartamentoSeleccionado] = useState<string>();
  const [municipioElegido, setMunicipioSeleccionado] = useState<string>();
  const [tipoElegido, setTipoSeleccionado] = useState<string>();
  const isFixedFiscal = (() => {
    if (!fixedTipoLabel) return false;
    return (
      String(fixedTipoLabel)
        .normalize("NFD")
        .replaceAll(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim() === "fiscal"
    );
  })();

  const { data: paisesData = [] } = paises.useLista();
  const { data: tiposData = [] } = tipos.useLista();

  const paisSv = paisesData.find((p) => p.nombre_pais.trim().toLowerCase() === PAIS_EL_SALVADOR);
  const codPaisSv = paisSv ? String(paisSv.cod_pais) : undefined;
  const tipoFacturacion = tiposData.find(
    (t) => t.tipoTabla === "ENTIDAD_DIRECCION" && t.nomenclatura === NOMENCLATURA_FACTURACION,
  );
  const codTipoFacturacion = tipoFacturacion ? String(tipoFacturacion.value) : undefined;

  const paisesOptions = paisesData.map((p) => ({
    value: String(p.cod_pais),
    label: p.nombre_pais,
  }));

  const tiposOptions = tiposData
    .filter((t) => t.tipoTabla === "ENTIDAD_DIRECCION")
    .map((t) => ({ value: String(t.value), label: t.label }));

  const fixedTipoOption = (() => {
    if (!fixedTipoLabel || tiposOptions.length === 0) return null;
    const wanted = String(fixedTipoLabel)
      .normalize("NFD")
      .replaceAll(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
    return tiposOptions.find((opt) => {
      const actual = String(opt?.label || "")
        .normalize("NFD")
        .replaceAll(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
      return actual === wanted;
    });
  })();

  const codTipoParaFetch = isFixedFiscal ? 1 : tipo;
  const { data: direccionesByTipo = [] } = useFetchEntidadesDireccion(
    { cod_tipo: codTipoParaFetch, cod_estado: 1, entidad_id: entidadId },
    { enabled: Boolean(codTipoParaFetch && entidadId) },
  );

  const existingDireccion = (() => {
    const dirs = direccionesByTipo ?? [];
    if (dirs.length === 0) return null;
    if (direccionId != null && direccionId !== "") {
      return dirs.find((d) => String(d.entidaddireccion_id) === String(direccionId)) ?? null;
    }
    return dirs[0] ?? null;
  })();

  // Los valores cargados después del primer render también delimitan los catálogos.
  const direccionInicial = providedInitial ?? existingDireccion;
  const paisSeleccionado = paisElegido ?? asText(direccionInicial?.cod_pais);
  const departamentoSeleccionado = departamentoElegido ?? asText(direccionInicial?.cod_depto);
  const municipioSeleccionado = municipioElegido ?? asText(direccionInicial?.cod_muni);
  const tipoSeleccionado =
    tipoElegido ?? asText(fixedTipoOption?.value ?? direccionInicial?.cod_tipo ?? tipo);
  const esUbicacionObligatoriaSv =
    paisSeleccionado === codPaisSv &&
    (requiereDistritoSv || tipoSeleccionado === codTipoFacturacion);

  const { data: departamentosData = [] } = departamentos.useLista(
    { cod_pais: paisSeleccionado },
    { enabled: Boolean(paisSeleccionado) },
  );

  const { data: municipiosData = [] } = municipios.useLista(
    { cod_depto: departamentoSeleccionado },
    { enabled: Boolean(departamentoSeleccionado) },
  );

  const { data: distritosData = [], isSuccess: distritosCargados } = distritos.useLista(
    { cod_depto: departamentoSeleccionado, cod_muni: municipioSeleccionado },
    {
      enabled: Boolean(
        departamentoSeleccionado && municipioSeleccionado && paisSeleccionado === codPaisSv,
      ),
    },
  );

  const departamentosOptions = departamentosData.map((d) => ({
    value: String(d.cod_depto),
    label: d.nombre_depto,
  }));

  const municipiosOptions = municipiosData.map((m) => ({
    value: String(m.cod_muni),
    label: m.nombre_muni,
  }));

  const distritosOptions = distritosData.map((d) => ({
    value: String(d.cod_distrito),
    label: d.nombre_distrito,
  }));

  const defaultValues = (() => {
    if (editMode && providedInitial) {
      return {
        cod_tipo: isFixedFiscal
          ? "1"
          : asText(providedInitial.cod_tipo || providedInitial.COD_TIPO || tipo || ""),
        entidaddireccion_direccion: asText(providedInitial.direccion),
        entidaddireccion_zona: asText(providedInitial.entidaddireccion_zona),
        entidaddireccion_km: asText(providedInitial.entidaddireccion_km),
        cod_pais: asText(providedInitial.cod_pais || ""),
        cod_depto: asText(providedInitial.cod_depto || ""),
        cod_muni: asText(providedInitial.cod_muni || ""),
        cod_distrito: asText(providedInitial.cod_distrito || ""),
      };
    }
    if (existingDireccion) {
      return {
        cod_tipo: asText(existingDireccion.cod_tipo ?? tipo),
        entidaddireccion_direccion: existingDireccion.direccion ?? "",
        entidaddireccion_zona: existingDireccion.entidaddireccion_zona ?? "",
        entidaddireccion_km: asText(existingDireccion.entidaddireccion_km),
        cod_pais: asText(existingDireccion.cod_pais),
        cod_depto: asText(existingDireccion.cod_depto),
        cod_muni: asText(existingDireccion.cod_muni),
        cod_distrito: asText(existingDireccion.cod_distrito),
      };
    }
    return {
      cod_tipo: isFixedFiscal ? "1" : String(tipo || ""),
      entidaddireccion_direccion: "",
      entidaddireccion_zona: "",
      entidaddireccion_km: "",
      cod_pais: "",
      cod_depto: "",
      cod_muni: "",
      cod_distrito: "",
    };
  })();

  const hasExisting =
    Boolean(existingDireccion) ||
    (editMode && providedInitial?.cod_tipo && asText(providedInitial.cod_tipo) === asText(tipo));

  const { mutateAsync: insertarDireccion, isPending: insertando } = useInsertarEntidadDireccion();
  const { mutateAsync: actualizarDireccion, isPending: actualizando } =
    useActualizarEntidadDireccion();

  const processing = insertando || actualizando;

  const tipoDisabled = editMode || Boolean(fixedTipoOption);

  const fields: FormFieldConfig[] = [
    {
      name: "cod_tipo",
      label: "Tipo",
      type: "select",
      required: true,
      disabled: tipoDisabled,
      options: tiposOptions,
      onChange: setTipoSeleccionado,
    },
    {
      name: "entidaddireccion_direccion",
      label: "Dirección",
      type: "textarea",
      rows: 2,
      required: true,
    },
    {
      name: "entidaddireccion_zona",
      label: "Zona",
      type: "text",
      colSpan: 6,
    },
    {
      name: "entidaddireccion_km",
      label: "KM",
      type: "text",
      colSpan: 6,
    },
    {
      name: "cod_pais",
      label: "País",
      type: "select",
      required: true,
      options: paisesOptions,
      onChange: (codPais) => {
        setPaisSeleccionado(codPais);
        setDepartamentoSeleccionado("");
        setMunicipioSeleccionado("");
      },
      resetOnChange: ["cod_depto", "cod_muni", "cod_distrito"],
      resetValue: "",
    },
    {
      name: "cod_depto",
      label: "Departamento",
      type: "select",
      required: true,
      options: departamentosOptions,
      onChange: (valor) => {
        setDepartamentoSeleccionado(valor);
        setMunicipioSeleccionado("");
      },
      resetOnChange: ["cod_muni", "cod_distrito"],
      resetValue: "",
    },
    {
      name: "cod_muni",
      label: "Municipio",
      type: "select",
      required: esUbicacionObligatoriaSv,
      options: municipiosOptions,
      onChange: setMunicipioSeleccionado,
      resetOnChange: ["cod_distrito"],
      resetValue: "",
    },
    {
      name: "cod_distrito",
      label: "Distrito",
      type: "select",
      required: esUbicacionObligatoriaSv,
      options: distritosOptions,
      disabled: !municipioSeleccionado,
      description:
        distritosCargados &&
        defaultValues.cod_distrito &&
        municipioSeleccionado === defaultValues.cod_muni &&
        !distritosData.some((d) => String(d.cod_distrito) === defaultValues.cod_distrito)
          ? `Distrito guardado: ${asText(providedInitial?.nombre_distrito) || defaultValues.cod_distrito}. No corresponde al municipio seleccionado; elija un distrito válido.`
          : undefined,
      visibleWhen: (valores) => asText(valores.cod_pais) === codPaisSv,
    },
  ];

  const isUpdating = hasExisting || editMode;
  const titleText = isUpdating ? "Editar Dirección" : "Nueva Dirección";

  return (
    <FormBuilder
      key={asText(direccionId ?? existingDireccion?.entidaddireccion_id) || "nueva"}
      schema={crearSchemaDireccion(
        codPaisSv,
        codTipoFacturacion,
        distritosData,
        requiereDistritoSv,
      )}
      defaultValues={defaultValues}
      sections={[
        {
          fields: fields.slice(0, 1),
          defaultColSpan: 12,
        },
        {
          fields: fields.slice(1, 4),
          defaultColSpan: 12,
        },
        {
          fields: fields.slice(4),
          defaultColSpan: 4,
        },
      ]}
      title={titleText}
      isLoading={processing}
      onSubmit={async (values) => {
        try {
          const basePayload = {
            entidad_id: Number(entidadId),
            cod_tipo: Number(values.cod_tipo),
            cod_pais: Number(values.cod_pais),
            cod_depto: Number(values.cod_depto),
            cod_muni:
              values.cod_muni !== "" && values.cod_muni != null ? Number(values.cod_muni) : null,
            cod_distrito:
              values.cod_pais === codPaisSv && values.cod_distrito
                ? Number(values.cod_distrito)
                : null,
            cod_estado: 1,
            entidaddireccion_direccion: asText(values.entidaddireccion_direccion),
            entidaddireccion_zona: asText(values.entidaddireccion_zona) || null,
            entidaddireccion_km: asText(values.entidaddireccion_km) || null,
          };

          let idToUpdate: number | null = null;
          if (existingDireccion?.entidaddireccion_id) {
            idToUpdate = Number(existingDireccion.entidaddireccion_id);
          } else if (editMode && direccionId) {
            idToUpdate = Number(direccionId);
          }

          const response = idToUpdate
            ? await actualizarDireccion({
                ...basePayload,
                entidaddireccion_id: idToUpdate,
              })
            : await insertarDireccion(basePayload);

          const tipoGuardado = tiposOptions.find(
            (opcion) => String(opcion.value) === String(values.cod_tipo),
          );
          const departamentoGuardado = departamentosOptions.find(
            (opcion) => String(opcion.value) === String(values.cod_depto),
          );
          const municipioGuardado = municipiosOptions.find(
            (opcion) => String(opcion.value) === String(values.cod_muni),
          );

          onSaved?.({
            cod_tipo: values.cod_tipo,
            tipo_descripcion: tipoGuardado?.label ?? "",
            entidaddireccion_direccion: asText(values.entidaddireccion_direccion),
            nombre_depto: departamentoGuardado?.label ?? "",
            nombre_muni: municipioGuardado?.label ?? "",
          });

          if (typeof reConsultar === "function") {
            reConsultar(
              asText(values.entidaddireccion_direccion) || asText(response?.data?.direccion),
            );
          }
        } catch (error) {
          logger.error("Error tras guardar dirección de entidad:", error);
        }
      }}
    />
  );
}
