import type jsPDF from "jspdf";

/* ==========================================================================
 * BODEGA 6.5 · PDF DEL PASE DE SALIDA
 *
 * El back no tiene pase de salida: el PDF se arma en el navegador (jsPDF, carga
 * dinámica) con lo registrado en el histórico (No. de pase, fecha, guías,
 * DUCA, carga y transporte) y se abre para imprimir. Así lo impreso es siempre
 * lo registrado y se puede reimprimir.
 * ========================================================================== */

export type PaseSalida = {
  numero: string;
  /** Fecha del pase (ya formateada). */
  fecha: string;
  /** Usuario y fecha del registro (ya formateados). */
  emitido: string;
  codFile: string;
  /** Datos de la carga y del transporte, en orden (etiqueta → valor). */
  datos: readonly (readonly [string, string])[];
};

const AZUL: [number, number, number] = [0, 75, 144];
const GRIS: [number, number, number] = [100, 100, 100];
const MARGEN = 15;

/** Firmas al pie del pase. */
const FIRMAS = ["Entrega (Bodega)", "Recibe (Piloto)", "Garita / Seguridad"] as const;

function dibujarDato(
  doc: jsPDF,
  etiqueta: string,
  valor: string,
  x: number,
  y: number,
  ancho: number,
) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...GRIS);
  doc.text(etiqueta, x, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  const lineas: string[] = doc.splitTextToSize(valor || "—", ancho);
  doc.text(lineas, x, y + 5);
  return y + 5 + lineas.length * 5;
}

/** Genera el PDF del pase de salida (carta, vertical). */
export async function generarPdfPaseSalida(pase: PaseSalida): Promise<Blob> {
  const { default: JsPDF } = await import("jspdf");
  const doc = new JsPDF("portrait", "mm", "letter");
  const titulo = `Pase de salida ${pase.numero || pase.codFile}`;
  // El visor del navegador usa el título de los metadatos para la pestaña.
  doc.setProperties({ title: titulo });
  const ancho = doc.internal.pageSize.getWidth();
  const contenido = ancho - MARGEN * 2;

  doc.setFillColor(...AZUL);
  doc.rect(0, 0, ancho, 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("PASE DE SALIDA", MARGEN, 15);
  doc.setFontSize(12);
  doc.text(`No. ${pase.numero || "—"}`, ancho - MARGEN, 15, { align: "right" });

  let y = 36;
  const mitad = (contenido - 10) / 2;
  const fin1 = dibujarDato(doc, "File", pase.codFile, MARGEN, y, mitad);
  const fin2 = dibujarDato(doc, "Fecha", pase.fecha, MARGEN + mitad + 10, y, mitad);
  y = Math.max(fin1, fin2) + 4;

  doc.setDrawColor(...AZUL);
  doc.setLineWidth(0.4);
  doc.line(MARGEN, y, ancho - MARGEN, y);
  y += 8;

  // Datos en dos columnas.
  for (let i = 0; i < pase.datos.length; i += 2) {
    const izquierda = pase.datos[i];
    const derecha = pase.datos[i + 1];
    const a =
      izquierda == null ? y : dibujarDato(doc, izquierda[0], izquierda[1], MARGEN, y, mitad);
    const b =
      derecha == null ? y : dibujarDato(doc, derecha[0], derecha[1], MARGEN + mitad + 10, y, mitad);
    y = Math.max(a, b) + 4;
  }

  // Firmas.
  y += 25;
  const anchoFirma = (contenido - 20) / FIRMAS.length;
  doc.setLineWidth(0.2);
  doc.setDrawColor(0, 0, 0);
  FIRMAS.forEach((firma, indice) => {
    const x = MARGEN + indice * (anchoFirma + 10);
    doc.line(x, y, x + anchoFirma, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    doc.text(firma, x + anchoFirma / 2, y + 5, { align: "center" });
  });

  doc.setFontSize(8);
  doc.setTextColor(...GRIS);
  doc.text(`Emitido por ${pase.emitido}`, MARGEN, doc.internal.pageSize.getHeight() - 10);

  return doc.output("blob");
}
