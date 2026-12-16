"use client";

import { useMutation } from "@tanstack/react-query";
import { Loader2, Printer } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { formatearFecha, formatearFechaHora } from "@/shared/lib/date";
import type { RegistroHistorico } from "../../operaciones/lib/reserva";
import { datosPaseSalida } from "../lib/despacho";
import { generarPdfPaseSalida } from "../lib/pdf-pase-salida";

/* ==========================================================================
 * BODEGA 6.5 · IMPRIMIR PASE DE SALIDA
 *
 * Con el pase registrado, arma el PDF con lo registrado (`pdf-pase-salida.ts`)
 * y lo abre en otra pestaña para imprimir. Se puede reimprimir.
 * ========================================================================== */

export function ImprimirPaseSalida({
  registro,
  codFile,
}: {
  registro: RegistroHistorico;
  codFile: string;
}) {
  const impresion = useMutation({
    mutationFn: async () => {
      const valores = registro.valores;
      const blob = await generarPdfPaseSalida({
        numero: valores["No. de pase"] ?? "",
        fecha: formatearFecha(valores.Fecha || registro.fecha),
        emitido: [registro.usuario, formatearFechaHora(registro.fecha)].filter(Boolean).join(" · "),
        codFile,
        datos: datosPaseSalida(valores),
      });
      window.open(URL.createObjectURL(blob), "_blank");
    },
  });

  return (
    <Button
      type="button"
      variant="outline"
      disabled={impresion.isPending}
      onClick={() => impresion.mutate()}
    >
      {impresion.isPending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Printer className="size-4" aria-hidden="true" />
      )}
      Imprimir pase de salida
    </Button>
  );
}
