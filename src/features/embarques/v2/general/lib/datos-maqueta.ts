/* ==========================================================================
 * DATOS DE EJEMPLO (SOLO MAQUETA)
 *
 * Exportación aérea (el tracking actual es el de Expo Aéreo).
 * Se eliminan cuando exista la API de embarques (`v2/embarques/api`).
 * ========================================================================== */

import type {
  ArchivoEmbarque,
  EmbarqueMaqueta,
  PasoTracking,
  RegistroBitacora,
} from "../../shared/lib/tipos";

export const EMBARQUES_MAQUETA: EmbarqueMaqueta[] = [
  {
    codFile: "000101",
    coordinacion: 5101,
    cod_file: "000101",
    estadoId: 1,
    seg_coord_id: 9101,
    estado_id_tracking: 0,
    id: 1001,
    cliente: "CROPA DSV",
    tipoTransporte: "AÉREO",
    servicio: "CONSOLIDADO",
    origen: "Guatemala, GT",
    destino: "Miami, US",
    carrier: "AVIANCA CARGO",
    etd: "02-11-2026",
    eta: "03-11-2026",
    hawb: "CRP-000101",
    mawb: "202-12345675",
    documentosExportacion: true,
    estado: "EN PROCESO",
    pasoActual: 3,
  },
  {
    codFile: "000102",
    coordinacion: 5102,
    cod_file: "000102",
    estadoId: 1,
    seg_coord_id: 9102,
    estado_id_tracking: 0,
    id: 1002,
    cliente: "DISTRIBUIDORA ABC",
    tipoTransporte: "AÉREO",
    servicio: "DIRECTO",
    origen: "Guatemala, GT",
    destino: "Madrid, ES",
    carrier: "IBERIA CARGO",
    etd: "14-11-2026",
    eta: "15-11-2026",
    hawb: "CRP-000102",
    mawb: "045-98765432",
    estado: "EN PROCESO",
    pasoActual: 5,
  },
  {
    codFile: "000103",
    coordinacion: 5103,
    cod_file: "000103",
    estadoId: 1,
    seg_coord_id: 9103,
    estado_id_tracking: 0,
    id: 1003,
    cliente: "IMPORTADORA XYZ",
    tipoTransporte: "AÉREO",
    servicio: "CONSOLIDADO",
    origen: "Guatemala, GT",
    destino: "Ciudad de México, MX",
    carrier: "AEROMÉXICO CARGO",
    etd: "16-11-2026",
    eta: "17-11-2026",
    hawb: "CRP-000103",
    estado: "NUEVO",
    pasoActual: 1,
  },
  {
    codFile: "000104",
    coordinacion: 5104,
    cod_file: "000104",
    estadoId: 1,
    seg_coord_id: 9104,
    estado_id_tracking: 0,
    id: 1004,
    cliente: "COMERCIAL DEL SUR",
    tipoTransporte: "AÉREO",
    servicio: "COURIER",
    origen: "Guatemala, GT",
    destino: "Los Ángeles, US",
    carrier: "COPA CARGO",
    etd: "20-10-2026",
    eta: "21-10-2026",
    hawb: "CRP-000104",
    estado: "CERRADO",
    pasoActual: 6,
  },
];

/**
 * Archivos de cada embarque (por `id`), para la tab Archivos.
 * Subidos en la actividad que los pide o en el tracking interactivo.
 */
export const ARCHIVOS_MAQUETA: Record<number, ArchivoEmbarque[]> = {
  1001: [
    {
      id: 1,
      nombre: "reserva-avianca-000101.pdf",
      tipo: "Confirmación de reserva",
      origen: "tracking",
      paso: 1,
      usuario: "jlopez",
      fecha: "28-10-2026 10:15",
    },
    {
      id: 2,
      nombre: "comprobante-aduana-000101.pdf",
      tipo: "Comprobante",
      origen: "actividad",
      actividad: "OPS 4.1",
      paso: 2,
      usuario: "jlopez",
      fecha: "30-10-2026 16:40",
    },
    {
      id: 3,
      nombre: "carga-recibida-01.jpg",
      tipo: "Fotografía",
      origen: "actividad",
      actividad: "Bodega 5.7",
      paso: 3,
      usuario: "mperez",
      fecha: "01-11-2026 09:05",
    },
  ],
  1002: [
    {
      id: 4,
      nombre: "pesaje-terminal-000102.pdf",
      tipo: "Comprobante",
      origen: "actividad",
      actividad: "CBX 7.3",
      paso: 4,
      usuario: "rgarcia",
      fecha: "12-11-2026 11:20",
    },
    {
      id: 5,
      nombre: "hojas-seguridad-000102.pdf",
      tipo: "Hojas de seguridad",
      origen: "actividad",
      actividad: "CBX 9.6",
      paso: 4,
      usuario: "rgarcia",
      fecha: "12-11-2026 15:02",
    },
    {
      id: 6,
      nombre: "guia-master-000102.pdf",
      tipo: "Guía aérea",
      origen: "tracking",
      paso: 5,
      usuario: "jlopez",
      fecha: "14-11-2026 08:30",
    },
  ],
};

/** "dd-MM-yyyy HH:mm" → "yyyy-MM-dd HH:mm" (para ordenar). */
function fechaOrdenable(fecha: string): string {
  return fecha.replace(/^(\d{2})-(\d{2})-(\d{4})/, "$3-$2-$1");
}

/**
 * Bitácora de ejemplo (tab Bitácora) mientras se busca la API: creación,
 * archivos de `ARCHIVOS_MAQUETA` y pasos completados según `pasoActual`.
 * Del más reciente al más antiguo.
 */
export function bitacoraMaqueta(
  embarque: EmbarqueMaqueta,
  pasos: readonly PasoTracking[],
): RegistroBitacora[] {
  const registros: Omit<RegistroBitacora, "id">[] = [
    {
      fecha: "20-10-2026 08:30",
      usuario: "jlopez",
      accion: "Creación",
      detalle: `Embarque ${embarque.codFile} creado desde la coordinación.`,
    },
    {
      fecha: "20-10-2026 09:05",
      usuario: "jlopez",
      accion: "Información",
      detalle: "Datos del shipper, consignatario y carga actualizados.",
    },
  ];
  for (const archivo of ARCHIVOS_MAQUETA[embarque.id] ?? []) {
    registros.push({
      fecha: archivo.fecha,
      usuario: archivo.usuario,
      accion: "Archivo",
      detalle: `${archivo.tipo}: ${archivo.nombre}`,
      paso: archivo.paso,
    });
  }
  for (const paso of pasos.filter((item) => item.id < embarque.pasoActual)) {
    registros.push({
      fecha: `${20 + paso.id}-10-2026 17:00`,
      usuario: "jlopez",
      accion: "Paso completado",
      detalle: paso.titulo,
      paso: paso.id,
    });
  }
  return registros
    .sort((a, b) => fechaOrdenable(b.fecha).localeCompare(fechaOrdenable(a.fecha)))
    .map((registro, indice) => ({ ...registro, id: indice + 1 }));
}
