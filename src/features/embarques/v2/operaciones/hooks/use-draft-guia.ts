"use client";

import {
  useCoordinacion,
  useCoordinacionCargas,
  useCoordinacionLegs,
} from "@/features/coordinaciones";
import { usePdfEmbarque } from "@/features/embarques/hooks/use-pdf-embarque";
import { useGuiasEmbarque } from "./use-guias-embarque";

type JsonRecord = Record<string, unknown>;

/** Lista de la API leída como registros sueltos (los hooks de coordinaciones no traen tipos). */
const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor).trim();

const numero = (valor: unknown): number => {
  const n = Number(valor ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** Primer valor no vacío, como texto. */
function primero(...valores: unknown[]): string {
  return valores.map(texto).find((valor) => valor !== "") ?? "";
}

/** Datos que el operador revisa antes de generar el draft (control de OPS 1.3). */
export type DatosDraftGuia = {
  shipper: string;
  consignatario: string;
  bultos: number;
  peso: number;
  /** Unidad de peso de las cargas (vacía si son distintas). */
  unidadPeso: string;
  destino: string;
  hawb: string;
  mawb: string;
};

/**
 * Draft de la guía aérea (OPS 1.3) con el mismo generador que el detalle del
 * módulo actual (`usePdfEmbarque` → `pdf-generator-embarques`): coordinación,
 * cargas, tramos, guías, gastos y entidades reales; siempre con la marca de
 * agua «DRAFT» (`isDraft`). Los datos de control salen de las mismas consultas
 * (React Query las comparte con el generador).
 */
export function useDraftGuia(embarqueId: number | null) {
  const { data: coordinacion, isLoading: cargandoCoordinacion } = useCoordinacion(
    embarqueId ?? undefined,
  );
  const datos: JsonRecord = (coordinacion as JsonRecord | null | undefined) ?? {};
  const { data: cargasData, isLoading: cargandoCargas } = useCoordinacionCargas(
    embarqueId == null ? undefined : String(embarqueId),
  );
  // Mismos parámetros que `usePdfEmbarque` (comparten la consulta).
  const idLegs = numero(datos.embarqueId);
  const { data: legsData } = useCoordinacionLegs(
    idLegs > 0 ? idLegs : undefined,
    numero(datos.centroId) || 16,
    numero(datos.empresaId) || 1,
  );
  const guias = useGuiasEmbarque(embarqueId);
  const { handleDownloadPdf, isGeneratingPdf } = usePdfEmbarque({
    embarque_id: embarqueId,
    isDraft: true,
  });

  const cargas = registros(cargasData);
  const unidades = new Set(
    cargas.map((carga) => primero(carga.tipoDescripcion, carga.tipoUnidadMedidaId) || "Kg"),
  );
  const ultimoTramo = [...registros(legsData)]
    .sort((a, b) => numero(a.orden) - numero(b.orden))
    .at(-1);

  const draft: DatosDraftGuia = {
    shipper: texto(datos.entidadShipperNombre),
    consignatario: texto(datos.entidadConsignatarioNombre),
    bultos: cargas.reduce((total, carga) => total + numero(carga.bultos), 0),
    peso: cargas.reduce((total, carga) => total + numero(carga.peso), 0),
    unidadPeso: unidades.size === 1 ? ([...unidades][0] ?? "") : "",
    // Como el PDF: destino del último tramo; sin tramos, el de la coordinación.
    destino: primero(ultimoTramo?.puntoenlaceNombreDestino, datos.puntoEnlaceDestino),
    hawb: guias.hawb,
    mawb: guias.mawb,
  };

  return {
    datos: draft,
    cargando: embarqueId != null && (cargandoCoordinacion || cargandoCargas || guias.cargando),
    generando: isGeneratingPdf,
    /** Abre el draft en una pestaña nueva (vista previa del PDF). */
    generar: () => handleDownloadPdf(),
  };
}
