"use client";

import { useEffect, useState } from "react";
import { type FormMedida, IngresoMedidas } from "@/features/pricing/shared";
import type { ValoresArea } from "../../lib/instrucciones/estado";
import { camposDeForm, type DatosCalculadora, formDeFila } from "../../lib/instrucciones/producto";

/**
 * Bultos, peso y medidas del producto (`disposicion: "calculadora"`): los mismos
 * inputs de la calculadora de embarques (`IngresoMedidas`), dentro del
 * formulario. Lo escrito se guarda en los campos del producto (`camposDeForm`).
 */
export function MedidasProducto({
  valores,
  onValores,
  datos,
  lectura,
}: {
  valores: ValoresArea;
  onValores: (valores: ValoresArea) => void;
  datos: DatosCalculadora;
  lectura: boolean;
}) {
  // Lo escrito se conserva (unidad de peso elegida); el producto guarda el peso en kg.
  const [form, setForm] = useState<FormMedida>(() => formDeFila(valores, datos));
  const sinUnidades = form.unidadMedida == null || form.unidadPeso == null;

  // Las unidades llegan después: se asignan solo si aún no hay una elegida.
  useEffect(() => {
    if (!sinUnidades) return;
    const inicial = formDeFila(valores, datos);
    setForm((previo) => ({
      ...previo,
      unidadMedida: previo.unidadMedida ?? inicial.unidadMedida,
      unidadPeso: previo.unidadPeso ?? inicial.unidadPeso,
    }));
  }, [sinUnidades, valores, datos]);

  return (
    <IngresoMedidas
      value={form}
      onChange={(siguiente) => {
        setForm(siguiente);
        onValores({ ...valores, ...camposDeForm(siguiente, datos.transporte) });
      }}
      unidadesMedida={datos.unidadesMedida}
      unidadesPeso={datos.unidadesPeso}
      lectura={lectura}
    />
  );
}
