"use client";

import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { useRecuperarArchivo } from "@/features/archivos";
import { assertOk } from "@/features/embarques/lib/commit-engine/helpers";
import { http } from "@/shared/api/client";

const MAX_INTENTOS = 4;
const ESPERA_BASE_MS = 2000;

const respuestaSchema = z.object({
  success: z.boolean().catch(false),
  mensaje: z.string().optional().catch(undefined),
  url_documento: z.string().optional().catch(undefined),
});

const esperar = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/**
 * Bodega 6.3 · etiquetas de la carga (ver `lib/despacho.ts`):
 * - `generar`: el back (`generar-etiquetas`) arma el PDF del rango de bultos con
 *   las guías, origen, destino y consignatario de la coordinación y lo guarda
 *   como documento de la coordinación; se relee la lista (`recargar`) y se abre
 *   el PDF para imprimir (con reintentos: puede tardar en quedar en el SFTP).
 * Un solo toast de éxito; el error lo pone el QueryClient.
 */
export function useEtiquetasBodega(embarqueId: number | null, recargar: () => Promise<void>) {
  const { mutateAsync: recuperarArchivo } = useRecuperarArchivo({ meta: { silent: true } });

  const recuperarPdf = async (ruta: string): Promise<Blob> => {
    for (let intento = 1; intento <= MAX_INTENTOS; intento++) {
      try {
        const blob: unknown = await recuperarArchivo({ ruta_archivo: ruta });
        if (blob instanceof Blob && blob.type.includes("pdf")) return blob;
      } catch {
        // Aún no está en el SFTP: se reintenta.
      }
      if (intento < MAX_INTENTOS) await esperar(ESPERA_BASE_MS * intento);
    }
    throw new Error("Las etiquetas se generaron, pero no se pudo abrir el PDF: usar «Ver».");
  };

  const mutacion = useMutation({
    mutationFn: async ({ inicio, final }: { inicio: number; final: number }) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      const res = await http.post<{ data: unknown }>("api/appweb/generar-etiquetas", {
        embarque_id: embarqueId,
        inicio,
        final,
      });
      const respuesta = respuestaSchema.parse(assertOk(res.data, "generar las etiquetas"));
      const ruta = respuesta.url_documento ?? "";
      if (!respuesta.success || ruta === "") {
        throw new Error(respuesta.mensaje || "No se pudo generar el PDF de etiquetas.");
      }
      await recargar();
      const blob = await recuperarPdf(ruta);
      window.open(URL.createObjectURL(blob), "_blank");
    },
    meta: { successMessage: "Etiquetas generadas" },
  });

  return {
    generar: (rango: { inicio: number; final: number }) => mutacion.mutate(rango),
    generando: mutacion.isPending,
  };
}
