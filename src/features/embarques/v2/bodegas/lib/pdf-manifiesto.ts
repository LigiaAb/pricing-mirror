import type jsPDF from "jspdf";
import type { CellHookData, RowInput, UserOptions } from "jspdf-autotable";

/* ==========================================================================
 * PDF DEL MANIFIESTO DE SALIDA · BODEGA 6.4
 *
 * Basado en el manifiesto de consolidado del legacy
 * (`pages/Combex/lib/generarManifiesto.js`): mismo formato carta con logo,
 * tabla de encabezado, columnas bilingües, filas que llenan la hoja, totales,
 * observaciones y pie con la dirección de Cropa. Cambia para la salida de
 * bodega:
 *   - Encabezado: transportista, placa y piloto de la unidad (Bodega 6.2),
 *     fecha de salida, file del embarque, origen y destino.
 *   - Filas: una por guía (HAWB, con su MAWB en la columna del tipo de pago).
 *   - La celda «Prepared by» lleva el QR con todas las guías relacionadas
 *     (`textoQrManifiesto`); quien lo prepara va en las observaciones.
 * ========================================================================== */

export type RegistroManifiesto = {
  hawb: string;
  mawb: string;
  bultos: number;
  descripcion: string;
  peso: number;
  shipper: string;
  consignatario: string;
};

export type DatosManifiesto = {
  /** File del embarque (número de manifiesto). */
  codFile: string;
  transportista: string;
  placa: string;
  piloto: string;
  /** Fecha y hora de la unidad (Bodega 6.2), tal como se registró. */
  fechaSalida: string;
  origen: string;
  destino: string;
  observaciones: string;
  preparadoPor: string;
  registros: readonly RegistroManifiesto[];
  /** Imagen PNG (data URL) del QR de las guías; vacía = sin QR. */
  qr: string;
  /** Imagen PNG (data URL) del logo; vacía = sin logo. */
  logo: string;
};

/** Texto del QR: el file y todas las guías relacionadas (MAWB y HAWB). */
export function textoQrManifiesto(codFile: string, registros: readonly RegistroManifiesto[]) {
  const unicos = (valores: readonly string[]) => [...new Set(valores.filter((v) => v !== ""))];
  return [
    `FILE: ${codFile}`,
    ...unicos(registros.map((r) => r.mawb)).map((mawb) => `MAWB: ${mawb}`),
    ...unicos(registros.map((r) => r.hawb)).map((hawb) => `HAWB: ${hawb}`),
  ].join("\n");
}

const FONTS = { title: 12, subtitle: 10, body: 8, small: 7, footer: 9 } as const;
const COLORS = {
  primary: [100, 100, 100] as [number, number, number],
  text: [40, 40, 40] as [number, number, number],
  border: [60, 60, 60] as [number, number, number],
};
const MARGEN = 40;
const TAMANO_QR = 80;
const PIE = [
  "3ra. Calle 6-70 Zona 13 Pamplona, Guatemala, C.A.",
  "(502) 2259-0600",
  "informacion@cropa.com.gt",
];

const entero = (valor: number) => valor.toLocaleString("en-US", { maximumFractionDigits: 0 });
const decimal = (valor: number) =>
  valor.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** `2026-12-16T10:30` → `16/12/2026 10:30`; si no es fecha, el texto tal cual. */
function fechaLegible(valor: string): string {
  if (valor === "") return "";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return valor;
  const conHora = /\d{1,2}:\d{2}/.test(valor);
  return fecha.toLocaleString("es-GT", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(conHora ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function filaRegistro(r: RegistroManifiesto): RowInput {
  const shipper = r.shipper === "" ? "" : `Shipper:\n${r.shipper}`;
  const consignee = r.consignatario === "" ? "" : `Consignee:\n${r.consignatario}`;
  return [
    r.hawb,
    r.bultos > 0 ? entero(r.bultos) : "",
    r.descripcion,
    r.peso > 0 ? decimal(r.peso) : "",
    r.mawb,
    [shipper, consignee].filter(Boolean).join("\n\n"),
  ];
}

/** Genera el PDF del manifiesto de salida (Blob). Carga jsPDF al usarse. */
export async function generarPdfManifiesto(datos: DatosManifiesto): Promise<Blob> {
  const JsPdf = (await import("jspdf")).default;
  const autoTable = (await import("jspdf-autotable")).default as (
    doc: jsPDF,
    options: UserOptions,
  ) => void;

  const doc = new JsPdf("p", "pt", "letter");
  doc.setProperties({ title: `Manifiesto ${datos.codFile}` });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const totalWidth = pageWidth - MARGEN * 2;

  // Fin de la última tabla dibujada (el cursor al terminar la página).
  let finalY = 0;
  const tabla = (opciones: UserOptions) => {
    autoTable(doc, {
      ...opciones,
      margin: { left: MARGEN, right: MARGEN },
      didDrawPage: (data) => {
        finalY = data.cursor?.y ?? finalY;
      },
    });
  };

  // === Encabezado: 2 líneas horizontales, logo y texto GUATEMALA ===
  const lineY1 = 40;
  const logoHeight = 18.75;
  const logoY = lineY1 + 8;
  const lineY2 = logoY + logoHeight + 8;
  doc.setDrawColor(...COLORS.primary);
  doc.setLineWidth(1.5);
  doc.line(MARGEN, lineY1, pageWidth - MARGEN, lineY1);
  if (datos.logo !== "") doc.addImage(datos.logo, "PNG", MARGEN, logoY, 75, logoHeight);
  doc.setFontSize(FONTS.title);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.text);
  doc.text("GUATEMALA", pageWidth - MARGEN, lineY1 + (lineY2 - lineY1) / 2 + 3, {
    align: "right",
  });

  const estiloBase = {
    font: "helvetica",
    fontSize: FONTS.body,
    lineColor: COLORS.border,
    lineWidth: 1.2,
    textColor: COLORS.text,
  } as const;
  const fechaEmision = new Date().toLocaleDateString("es-GT", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const celda = (content: string, extra: object = {}) => ({
    content,
    colSpan: 2,
    styles: { fontStyle: "bold" as const, ...extra },
  });

  // Tabla 1: encabezado principal
  tabla({
    startY: lineY2 + 8,
    theme: "grid",
    styles: {
      ...estiloBase,
      halign: "left",
      valign: "top",
      cellPadding: 8,
      fontStyle: "bold",
    },
    columnStyles: Object.fromEntries(
      [0.18, 0.1, 0.26, 0.14, 0.1, 0.22].map((ancho, i) => [i, { cellWidth: totalWidth * ancho }]),
    ),
    body: [
      [
        celda("ON 6 CONTINENTS\nREPRESENTANTES PARA GUATEMALA", { halign: "center" }),
        celda("MANIFIESTO\nDE SALIDA\n\nEXIT\nMANIFEST", { halign: "center", valign: "middle" }),
        celda(`FECHA DE EMISIÓN / DATE OF ISSUE:\n\n${fechaEmision}`, { halign: "center" }),
      ],
      [
        celda(`TRANSPORTISTA / CARRIER:\n${datos.transportista}`),
        celda(`PLACA / PLATE: ${datos.placa}\nPILOTO / DRIVER: ${datos.piloto}`),
        celda(`FECHA DE SALIDA / DATE:\n${fechaLegible(datos.fechaSalida)}`),
      ],
      [
        celda(`MANIFIESTO No. / MANIFEST No.:\n${datos.codFile}`),
        celda(`DE / FROM:\n${datos.origen}`),
        celda(`A / TO:\n${datos.destino}`),
      ],
    ],
  });

  const eqColW = (totalWidth * 0.46) / 3;
  const anchos = [
    totalWidth * 0.14,
    totalWidth * 0.08,
    totalWidth * 0.32,
    eqColW,
    eqColW,
    totalWidth * 0.46 - eqColW * 2,
  ];
  const columnas = (extra: Record<number, object> = {}) =>
    Object.fromEntries(anchos.map((ancho, i) => [i, { cellWidth: ancho, ...extra[i] }]));

  // Tabla 2: encabezado de columnas
  tabla({
    startY: finalY + 8,
    theme: "grid",
    styles: {
      ...estiloBase,
      halign: "center",
      valign: "middle",
      cellPadding: { top: 7, right: 6, bottom: 7, left: 6 },
      fontStyle: "bold",
      fillColor: [245, 245, 245],
    },
    columnStyles: columnas(),
    body: [
      [
        "Guía house\n(HAWB)",
        "No. de bultos",
        "Descripción de la mercadería",
        "Peso bruto\nKg.",
        "Guía master\n(MAWB)",
        "Remitente / Consignatario",
      ],
      [
        "House air waybill",
        "Pieces",
        "Description of goods",
        "Gross\nWeight Kg.",
        "Master air\nwaybill",
        "Shipper / Consignee",
      ],
    ],
  });

  // Pie y observaciones se ubican desde abajo
  const pieLineHeight = 12;
  const pieStartY = pageHeight - (PIE.length * pieLineHeight + 18);
  const observaciones = [
    `Observaciones: ${datos.observaciones}`,
    ...(datos.preparadoPor === "" ? [] : [`Preparado por / Prepared by: ${datos.preparadoPor}`]),
  ].join("\n\n");
  doc.setFontSize(FONTS.subtitle);
  const dimensiones = doc.getTextDimensions(observaciones, { maxWidth: totalWidth * 0.83 - 20 });
  const observacionesAltura = Math.max(dimensiones.h + 40, TAMANO_QR + 16);
  const observacionesY = pieStartY - 12 - observacionesAltura;
  const totalesAltura = 27;

  // Tabla 3: guías (las filas llenan el espacio hasta los totales)
  const filas: RowInput[] =
    datos.registros.length > 0 ? datos.registros.map(filaRegistro) : [["", "", "", "", "", ""]];
  const libre = observacionesY - totalesAltura - finalY;
  const rowHeight = libre > 0 ? libre / filas.length : 40;
  const ultimaFila = filas.length - 1;
  tabla({
    startY: finalY,
    theme: "grid",
    styles: {
      ...estiloBase,
      halign: "left",
      valign: "top",
      cellPadding: 6,
      lineWidth: 0,
    },
    columnStyles: columnas({ 1: { halign: "center" }, 3: { halign: "center" } }),
    body: filas,
    didParseCell: (data) => {
      data.row.height = rowHeight;
    },
    didDrawCell: ({ cell, row, column }: CellHookData) => {
      if (cell.section !== "body") return;
      const { x, y, width, height } = cell;
      doc.setLineWidth(1.2);
      doc.setDrawColor(...COLORS.border);
      doc.line(x, y, x, y + height);
      doc.line(x + width, y, x + width, y + height);
      if (row.index === 0) doc.line(x, y, x + width, y);
      if (row.index === ultimaFila) {
        doc.line(x, y + height, x + width, y + height);
      } else if (column.index < 5) {
        // Línea punteada entre guías
        doc.setLineDashPattern([1, 2], 0);
        doc.line(x, y + height, x + width, y + height);
        doc.setLineDashPattern([], 0);
      }
    },
  });

  // Tabla 4: totales
  const bultos = datos.registros.reduce((total, r) => total + r.bultos, 0);
  const peso = datos.registros.reduce((total, r) => total + r.peso, 0);
  tabla({
    startY: observacionesY - totalesAltura,
    theme: "grid",
    styles: {
      ...estiloBase,
      fontSize: FONTS.subtitle,
      halign: "left",
      valign: "middle",
      cellPadding: 8,
      fontStyle: "bold",
      textColor: COLORS.primary,
      fillColor: [240, 240, 240],
    },
    columnStyles: columnas({ 1: { halign: "center" }, 3: { halign: "center" } }),
    body: [["TOTALES", entero(bultos), "", `${decimal(peso)} KG`, "", ""]],
    didParseCell: (data) => {
      data.row.height = totalesAltura;
    },
  });

  // Tabla 5: observaciones y QR de las guías
  tabla({
    startY: observacionesY,
    theme: "grid",
    styles: {
      ...estiloBase,
      fontSize: FONTS.subtitle,
      halign: "left",
      valign: "top",
      cellPadding: 10,
      fontStyle: "normal",
    },
    columnStyles: columnas(),
    body: [[{ content: observaciones, colSpan: 5 }, ""]],
    didParseCell: (data) => {
      data.row.height = observacionesAltura;
    },
    didDrawCell: ({ cell, row, column }: CellHookData) => {
      if (cell.section !== "body" || row.index !== 0 || column.index !== 5) return;
      const centerX = cell.x + cell.width / 2;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(FONTS.small);
      doc.setTextColor(...COLORS.primary);
      doc.text("GUÍAS / AWB", centerX, cell.y + 10, { align: "center" });
      if (datos.qr === "") return;
      const lado = Math.min(TAMANO_QR, cell.width - 8, cell.height - 18);
      doc.addImage(datos.qr, "PNG", centerX - lado / 2, cell.y + 14, lado, lado);
    },
  });

  // Pie de página
  doc.setFontSize(FONTS.footer);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLORS.text);
  PIE.forEach((linea, i) => {
    doc.text(linea, pageWidth / 2, pieStartY + i * pieLineHeight, { align: "center" });
  });

  return doc.output("blob");
}
