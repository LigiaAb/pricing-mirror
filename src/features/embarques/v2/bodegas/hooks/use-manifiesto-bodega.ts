"use client";

import { useMutation } from "@tanstack/react-query";
import {
  useCoordinacion,
  useCoordinacionCargas,
  useCoordinacionLegs,
} from "@/features/coordinaciones";
import { useAuthStore } from "@/shared/stores/auth-store";
import type { useArchivosEmbarque } from "../../shared/hooks/use-archivos-embarque";
import { generarQRConLogoBase64 } from "../../shared/lib/generador-qr";
import { TIPO_DOCUMENTO } from "../../shared/lib/tipos-documento";
import {
  CAMPOS_DESPACHO,
  type DatosDespacho,
  MANIFIESTO,
  pesoActual,
  piezasEnBodega,
} from "../lib/despacho";
import {
  type DatosManifiesto,
  generarPdfManifiesto,
  textoQrManifiesto,
} from "../lib/pdf-manifiesto";

type JsonRecord = Record<string, unknown>;
type Archivos = ReturnType<typeof useArchivosEmbarque>;

/** Campo con que se guarda el PDF como archivo de la actividad (tab Archivos). */
export const CAMPO_MANIFIESTO = "Manifiesto";

/** Logo de los PDF del proyecto (el mismo de la información del embarque). */
const LOGO = "/logo_png.png";

const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor).trim();

const numero = (valor: unknown): number => {
  const n = Number(valor ?? 0);
  return Number.isFinite(n) ? n : 0;
};

function primero(...valores: unknown[]): string {
  return valores.map(texto).find((valor) => valor !== "") ?? "";
}

/** Logo como data URL; sin él el manifiesto sale igual. */
async function cargarLogo(): Promise<string> {
  try {
    const respuesta = await fetch(LOGO);
    if (!respuesta.ok) return "";
    const blob = await respuesta.blob();
    return await new Promise<string>((resolve) => {
      const lector = new FileReader();
      lector.onload = () => resolve(typeof lector.result === "string" ? lector.result : "");
      lector.onerror = () => resolve("");
      lector.readAsDataURL(blob);
    });
  } catch {
    return "";
  }
}

/** `20261216-1030` para el nombre del archivo. */
function marcaDeTiempo(fecha: Date): string {
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}${dos(fecha.getMonth() + 1)}${dos(fecha.getDate())}-${dos(fecha.getHours())}${dos(fecha.getMinutes())}`;
}

/**
 * Bodega 6.4 · manifiesto de salida (ver `lib/despacho.ts`):
 * - `generar`: arma el PDF en el navegador (`pdf-manifiesto.ts`, del legacy) con
 *   la unidad de 6.2, las guías, la carga (piezas y peso de bodega) y el QR de
 *   las guías; lo abre para imprimir y lo sube como archivo de la actividad
 *   (OTRAS). El toast de éxito es el de la subida; el error lo pone el QueryClient.
 * Usa las consultas de la coordinación, cargas y tramos (React Query las comparte).
 */
export function useManifiestoBodega(
  embarqueId: number | null,
  codFile: string,
  datos: DatosDespacho,
  archivos: Archivos,
) {
  const { data: coordinacion, isLoading: cargandoCoordinacion } = useCoordinacion(
    embarqueId ?? undefined,
  );
  const c: JsonRecord = (coordinacion as JsonRecord | null | undefined) ?? {};
  const { data: cargasData } = useCoordinacionCargas(
    embarqueId == null ? undefined : String(embarqueId),
  );
  const idLegs = numero(c.embarqueId);
  const { data: legsData } = useCoordinacionLegs(
    idLegs > 0 ? idLegs : undefined,
    numero(c.centroId) || 16,
    numero(c.empresaId) || 1,
  );
  const usuario = useAuthStore((state) => state.user?.email) ?? "";

  const tramos = [...registros(legsData)].sort((a, b) => numero(a.orden) - numero(b.orden));
  const descripcion = [
    ...new Set(
      registros(cargasData)
        .map((carga) => primero(carga.descripcionCarga, carga.descripcion))
        .filter((valor) => valor !== ""),
    ),
  ].join(", ");

  const armar = (observaciones: string): Omit<DatosManifiesto, "qr" | "logo"> => {
    const unidad = datos.despacho["Bodega 6.2"]?.valores ?? {};
    return {
      codFile,
      transportista: unidad[CAMPOS_DESPACHO.proveedor] ?? "",
      placa: unidad[CAMPOS_DESPACHO.placa] ?? "",
      piloto: unidad[CAMPOS_DESPACHO.piloto] ?? "",
      fechaSalida: unidad[CAMPOS_DESPACHO.fechaUnidad] ?? "",
      origen: primero(tramos[0]?.puntoenlaceNombreOrigen, c.puntoEnlaceOrigen),
      // Como el draft: destino del último tramo; sin tramos, el de la coordinación.
      destino: primero(tramos.at(-1)?.puntoenlaceNombreDestino, c.puntoEnlaceDestino),
      observaciones,
      preparadoPor: usuario,
      registros: [
        {
          hawb: datos.hawb,
          mawb: datos.mawb,
          bultos: numero(piezasEnBodega(datos)),
          descripcion,
          peso: numero(pesoActual(datos)),
          shipper: texto(c.entidadShipperNombre),
          consignatario: texto(c.entidadConsignatarioNombre),
        },
      ],
    };
  };

  const mutacion = useMutation({
    mutationFn: async (observaciones: string) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      const base = armar(observaciones);
      const [qr, logo] = await Promise.all([
        generarQRConLogoBase64(textoQrManifiesto(codFile, base.registros), 300),
        cargarLogo(),
      ]);
      const blob = await generarPdfManifiesto({ ...base, qr, logo });
      window.open(URL.createObjectURL(blob), "_blank");
      const nombre = `manifiesto_${datos.hawb || codFile}_${marcaDeTiempo(new Date())}.pdf`;
      archivos.subir(
        { actividad: MANIFIESTO, campo: CAMPO_MANIFIESTO, tipo: TIPO_DOCUMENTO.otras },
        [new File([blob], nombre, { type: "application/pdf" })],
      );
    },
  });

  return {
    cargando: embarqueId != null && cargandoCoordinacion,
    generar: (observaciones: string) => mutacion.mutate(observaciones),
    generando: mutacion.isPending || archivos.subiendo?.actividad === MANIFIESTO,
  };
}
