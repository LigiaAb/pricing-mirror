const { jsPDF } = require("jspdf");
const jspdfBarcode = require("jspdf-barcode").default // use .default
const fs = require("fs");
const moment = require("moment");

function getBase64(filePath) {
    const bitmap = fs.readFileSync(filePath);
    return Buffer.from(bitmap).toString("base64");
}
const image = getBase64("assets/logo-cropa-dsv-1024x205.png");

const calcularTamanoImagen = (anchoDeseado, altoDeseado) => {
  const image = {
    width: 20,
    height: 3.7,
  };

  if (anchoDeseado) {
    const alto = (image.height / image.width) * anchoDeseado;
    return alto;
  }
  if (altoDeseado) {
    const ancho = (image.width / image.height) * altoDeseado;
    return ancho;
  }
};

// Función para ajustar el tamaño de fuente según el ancho disponible
const ajustarTamañoFuente = (doc, texto, anchoMaximo, tamañoInicial = 28, tamañoMinimo = 10) => {
  if (!texto || texto.trim() === '') return tamañoInicial;
  
  let tamañoActual = tamañoInicial;
  doc.setFontSize(tamañoActual);
  let anchoTexto = doc.getTextWidth(texto);
  
  // Reducir el tamaño de fuente hasta que quepa en el ancho disponible
  while (anchoTexto > anchoMaximo && tamañoActual > tamañoMinimo) {
    tamañoActual -= 0.5;
    doc.setFontSize(tamañoActual);
    anchoTexto = doc.getTextWidth(texto);
  }
  
  return tamañoActual;
};

module.exports.GenerarPdfEtiqueta = async (props) => {

    const { pdfData, guardarSFTP = false, copiaLocal = false } = props;

    // Tamaño de etiqueta 4x6 pulgadas = 288 x 432 puntos (72 pt por pulgada)
    const pageWidth = 288;  // 4 pulgadas
    const pageHeight = 432; // 6 pulgadas
    const qrWidth = 120;    // Tamaño del QR ajustado para 4x6

    // Crear PDF con tamaño personalizado 4x6 pulgadas
    const doc = new jsPDF({
        orientation: pdfData.horizontal ? "l" : "p",
        unit: "pt",
        format: [pageWidth, pageHeight]
    });

    const transportes = [
        { id: 1, transporte: "AEREA" },
        { id: 2, transporte: "MARITIMA" },
        { id: 3, transporte: "TERRESTRE" },
    ];

    const tipoTransporteSeleccionado = transportes.find((t) => t.id === pdfData.tipoTransporte) || transportes[0];

    // Posiciones y tamaños ajustados para etiqueta 4x6 pulgadas (288x432 pt)
    const centerX = pageWidth / 2; // 144
    const margin = 10;
    const contentWidth = pageWidth - (margin * 2); // 268

    let header = (item) => {
        doc.setFontSize(10);
        doc.setDrawColor("#00205b");
        doc.setFillColor("#00205b");
        doc.setTextColor("#00205b");

        // Logo centrado
        const logoWidth = 140;
        const logoHeight = calcularTamanoImagen(logoWidth);
        const logoX = centerX - logoWidth / 2;
        doc.addImage(image, "PNG", logoX, 12, logoWidth, logoHeight);

        // Código de barras (centrado)
        const barcodeWidth = 220;
        const barcodeX = centerX - barcodeWidth / 2;
        jspdfBarcode(doc, `${pdfData.codGuia}_${item}`, {
            fontSize: 45,
            lineColor: "#0000",
            height: 40,
            x: barcodeX,
            y: 90,
            width: barcodeWidth,
        });

        // Borde principal
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);

        // Línea después del logo
        doc.rect(margin, 42, contentWidth, 0.5, "F");

        // // Líneas separadoras
        doc.rect(margin, 100, contentWidth, 0.5, "F");
        doc.rect(margin, 160, contentWidth, 0.5, "F");

        // // Código de guía: Master y House en una sola línea
        doc.setFontSize(8); // Aumenta tamaño de letra para mejor visibilidad
        doc.text(`No. AWB MASTER`, 25, 110, { align: "left" });
        doc.setFontSize(22); // Aumenta tamaño de letra para mejor visibilidad
        doc.text(`${pdfData.codGuiaMaster || ""}`, centerX, 140, { align: "center" });
        // doc.text(`House: ${pdfData.codGuia || ""}`, centerX, 140, { align: "center" });

        doc.line(140, 160, 140, 225)
        doc.rect(margin, 225, contentWidth, 0.5, "F");

        // // Labels de países
        doc.setFontSize(8);
        doc.text(`ORIGEN`, margin + 5, 170);
        doc.text(`DESTINO`, 150, 170);

        // // Líneas separadoras
        doc.rect(margin, 285, contentWidth, 0.5, "F");

        // // Calcular ancho disponible para el texto (centrado)
        const anchoDisponible = 134 - 20;

        // // Texto de origen - con soporte para múltiples líneas si es muy largo
        // const nombreOrigen = pdfData.origen || pdfData.codOrigen || "";
        // const textoOrigen = pdfData.refPaisOrigen ? `${pdfData.refPaisOrigen} - ${nombreOrigen}` : nombreOrigen;
        const textoOrigen = pdfData.codOrigen;
        doc.setFontSize(20);
        const lineasOrigen = doc.splitTextToSize(textoOrigen, anchoDisponible);
        const alturaLineaOrigen = lineasOrigen.length > 1 ? 190 : 200;
        doc.text(lineasOrigen, 70, alturaLineaOrigen, { align: "center" });

        // // Texto de destino - con soporte para múltiples líneas si es muy largo
        // const nombreDestino = pdfData.destino || pdfData.codDestino || "";
        // const textoDestino = pdfData.refPaisDestino ? `${pdfData.refPaisDestino} - ${nombreDestino}` : nombreDestino;
        const textoDestino = pdfData.codDestino;
        doc.setFontSize(20);
        const lineasDestino = doc.splitTextToSize(textoDestino, anchoDisponible);
        const alturaLineaDestino = lineasDestino.length > 1 ? 190 : 200;
        doc.text(lineasDestino, 200, alturaLineaDestino, { align: "center" });

        doc.setFontSize(8); // Aumenta tamaño de letra para mejor visibilidad
        doc.text(`No. AWB HOUSE`, 15, 235, { align: "left" });
        doc.setFontSize(22); // Aumenta tamaño de letra para mejor visibilidad
        doc.text(`${pdfData.codGuia || ""}`, centerX, 270, { align: "center" });
        // doc.text(`House: ${pdfData.codGuia || ""}`, centerX, 140, { align: "center" });

        doc.line(140, 285, 140, 345) //RECTA
        doc.setFontSize(8); // Aumenta tamaño de letra para mejor visibilidad

        doc.text(`Total de Piezas`, 15, 295, { align: "left" });
        doc.text(`Total de Piezas en HAWB`, 150, 295, { align: "left" });

        doc.rect(margin, 345, contentWidth, 0.5, "F");

        doc.setFontSize(8); // Aumenta tamaño de letra para mejor visibilidad
        doc.text(`REMARKS`, 25, 355, { align: "left" });
        
        let fontSize = 22;
        const minFontSize = 8; 
        const maxWidth = 260;
        const consignatarioText = `${pdfData.consignatario || ""}`;

        let textConsignatario;
        doc.setFontSize(fontSize);
        textConsignatario = doc.splitTextToSize(consignatarioText, maxWidth);

        while (textConsignatario.length > 2 && fontSize > minFontSize) {
            fontSize -= 1;
            doc.setFontSize(fontSize);
            textConsignatario = doc.splitTextToSize(consignatarioText, maxWidth);
        }

        doc.text(textConsignatario, centerX, 382, { align: "center" });
    };

    const embarques = () => {
        const addItemsToDoc = () => {
            for(let i = pdfData.inicio; i <= pdfData.final; i++){
                header(i);
                doc.setFontSize(20);
                doc.setTextColor("#00205b");
                doc.text(`${i || ""} de ${pdfData.total_piezas || ""}`, 60, 325, { align: "center" });
                doc.text(`${pdfData.total_piezas || ""}`, 190, 325)
                if (i < pdfData.final) doc.addPage();
            }
        };
        addItemsToDoc();
    };

    embarques();

    // const ruta = `/cropa/coordinaciones/entidad_${pdfData.entidad_id}/${pdfData.embarque_id}_${pdfData.embarque_id_file}/`;
    const ruta = `/cropa/etiquetas/`;

    let nombre_a_registrar = `${moment().unix()}_${pdfData.codGuia}_etiquetas.pdf`;
    let ruta_destino = `${ruta}`.replace(" ", "_"); 
    
    if (copiaLocal) {
        doc.save(`pdfs/${nombre_a_registrar}`);
    } 
    
    if(!guardarSFTP){
        return null
    }

    //Procesar Archivo
    await sftpAzure_.writeFile(
        {
            dir: `${ruta_destino}`,
            file:  Buffer.from(doc.output("arraybuffer")),
            nombre: `${ruta_destino}${nombre_a_registrar}`,
        },
        false
    );

    return `${ruta_destino}${nombre_a_registrar}`;
};