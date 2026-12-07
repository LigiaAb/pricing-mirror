/* ==========================================================================
 * DOCUMENTO DE LA SOLICITUD DE RESERVA · OPS 2.1 (EXCEL)
 *
 * Arma el Excel con los valores de la solicitud, según el formato elegido:
 *   formulario → General, Iberia y Delta: título y dos columnas (dato · valor),
 *                en el orden del formato. En el General, UN / Clase / PI van en
 *                una sola línea («Si es carga DG incluir UN:___ Clase:___ PI:___»).
 *   fila       → LATAM: una fila por guía, una columna por campo.
 * Fechas como fecha de Excel (dd/mm/yyyy) y números como número; vacío = vacío.
 * ========================================================================== */

import type { CeldaExcel } from "@/shared/lib/excel";
import type { CampoGestion } from "../../shared/lib/interacciones";
import type { DisposicionReserva } from "./formatos-reserva";

/** Etiquetas DG del formato General que el documento junta en una línea. */
const LINEA_DG = {
  etiqueta: "Si es carga DG incluir",
  partes: [
    ["UN", "UN (carga DG)"],
    ["Clase", "Clase (carga DG)"],
    ["PI", "PI (carga DG)"],
  ],
} as const;

const ETIQUETAS_DG: readonly string[] = LINEA_DG.partes.map(([, etiqueta]) => etiqueta);

/** «YYYY-MM-DD…» como fecha local (sin correr el día por la zona horaria). */
function fechaLocal(valor: string): Date | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
  if (partes == null) return null;
  const fecha = new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** Valor de un campo como celda: fecha, número o texto. */
export function celdaReserva(campo: CampoGestion, valor: string): CeldaExcel {
  const limpio = valor.trim();
  if (limpio === "") return "";
  if (campo.tipo === "fecha" || campo.tipo === "fecha-hora") {
    const fecha = fechaLocal(limpio);
    return fecha == null
      ? limpio
      : { dato: fecha, formato: { tipo: "date", formato: "dd/mm/yyyy" } };
  }
  if (campo.tipo === "numero") {
    const numero = Number(limpio.replace(/,/g, ""));
    return Number.isFinite(numero) ? numero : limpio;
  }
  if (campo.tipo === "area") {
    return { dato: limpio, alignFormat: { wrapText: true, vertical: "top" } };
  }
  return limpio;
}

/** Filas dato · valor del formulario (con la línea DG del General si aplica). */
export function filasFormulario(
  campos: readonly CampoGestion[],
  valores: Record<string, string>,
): CeldaExcel[][] {
  const conDg = ETIQUETAS_DG.every((etiqueta) => campos.some((c) => c.label === etiqueta));
  const filas: CeldaExcel[][] = [];
  for (const campo of campos) {
    const indiceDg = ETIQUETAS_DG.indexOf(campo.label);
    if (conDg && indiceDg > 0) continue;
    if (conDg && indiceDg === 0) {
      const linea = LINEA_DG.partes
        .map(([corto, etiqueta]) => `${corto}: ${(valores[etiqueta] ?? "").trim() || "___"}`)
        .join("   ");
      filas.push([{ dato: LINEA_DG.etiqueta, textFormat: { bold: true } }, linea]);
      continue;
    }
    filas.push([
      { dato: campo.label, textFormat: { bold: true } },
      celdaReserva(campo, valores[campo.label] ?? ""),
    ]);
  }
  return filas;
}

/** Nombre de archivo seguro: «Solicitud de reserva <formato> <guía>.xlsx». */
export function nombreArchivoReserva(formato: string, guia: string): string {
  const base = ["Solicitud de reserva", formato, guia]
    .map((parte) => parte.trim())
    .filter(Boolean)
    .join(" ")
    .replace(/[\\/:*?"<>|]+/g, "-");
  return `${base}.xlsx`;
}

/** Genera y descarga el Excel de la solicitud (ExcelJS se carga al pedirlo). */
export async function descargarSolicitudReserva({
  formato,
  disposicion,
  campos,
  valores,
  guia,
}: {
  /** «General» o el nombre del formato de la aerolínea. */
  formato: string;
  disposicion: DisposicionReserva;
  campos: readonly CampoGestion[];
  valores: Record<string, string>;
  /** MAWB o HAWB del embarque (nombre del archivo y encabezado). */
  guia: string;
}): Promise<void> {
  const { exportarExcel } = await import("@/shared/lib/excel");
  const encabezado = guia === "" ? [] : { Guía: guia };
  const nombreArchivo = nombreArchivoReserva(formato, guia);

  if (disposicion === "fila") {
    await exportarExcel({
      nombreArchivo,
      titulo: `SOLICITUD DE RESERVA · ${formato.toUpperCase()}`,
      encabezado,
      hojas: [
        {
          nombre: "Reserva",
          columnas: campos.map((campo) => campo.label),
          filas: [campos.map((campo) => celdaReserva(campo, valores[campo.label] ?? ""))],
          mostrarCuadricula: true,
        },
      ],
    });
    return;
  }

  await exportarExcel({
    nombreArchivo,
    titulo:
      formato === "General"
        ? "SOLICITUD DE RESERVA"
        : `SOLICITUD DE RESERVA · ${formato.toUpperCase()}`,
    encabezado,
    hojas: [
      {
        nombre: "Reserva",
        columnas: ["Dato", "Valor"],
        filas: filasFormulario(campos, valores),
        mostrarCuadricula: true,
        anchos: [46, 60],
      },
    ],
  });
}
