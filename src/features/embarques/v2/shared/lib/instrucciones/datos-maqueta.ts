/* ==========================================================================
 * DATOS DE EJEMPLO DE LA CARTA DE INSTRUCCIONES (MAQUETA)
 *
 * Solo para dibujar las vistas mientras no hay API. Estados de la carta:
 * `COD_ESTADO_CARTA_INCOMPLETA` (1) y `COD_ESTADO_CARTA_COMPLETADA` (83) de
 * lib/constantes.ts del módulo actual.
 * ========================================================================== */

import type { DocumentosSubidos } from "./documentos";
import type { CondicionInstruccion, IdAreaInstruccion } from "./tipos";

export type EstadoCarta = "incompleta" | "completada";

export const ESTADOS_CARTA: Record<EstadoCarta, { codigo: number; nombre: string }> = {
  incompleta: { codigo: 1, nombre: "Incompleta" },
  completada: { codigo: 83, nombre: "Completada" },
};

export type CartaInstrucciones = {
  codFile: string;
  cliente: string;
  transporte: string;
  operacion: string;
  estado: EstadoCarta;
  /**
   * La entidad del cliente sigue como Pre-Cliente en el maestro (cod_tipo 5):
   * el operador ve Facturación con la marca roja (`facturacion-publica.tsx`).
   */
  preCliente: boolean;
  /** Condiciones que cumple la carta (ej. un gasto de documentos CROPA). */
  condiciones: readonly CondicionInstruccion[];
};

export const CARTA_MAQUETA: CartaInstrucciones = {
  codFile: "EAGTM-000123",
  cliente: "Exportadora del Pacífico, S.A.",
  transporte: "Aéreo",
  operacion: "Exportación",
  estado: "incompleta",
  preCliente: true,
  // Hay un gasto de documentos CROPA: Detalles pide elegir al menos 1 documento.
  // Carga peligrosa y con cobertura de seguro: Documentos pide la Hoja de
  // Seguridad (ya subida) y la Factura Cobertura Seguro (pendiente). Hay un gasto de
  // recolección: se muestra Fechas.
  condiciones: ["documentos-cropa", "carga-peligrosa", "cobertura-seguro", "recoleccion"],
};

/** Documentos de ejemplo en servidor (`key` de `DOCUMENTOS_CARTA`). */
export const DOCUMENTOS_MAQUETA: DocumentosSubidos = {
  documento_peligrosidad: { descripcion: "MSDS del producto, versión 2026" },
  factura_electronica: { descripcion: "" },
};

/** Registro del historial de un área de registro (Seguimiento: estado y fecha programada de la actividad). */
/** Un registro del historial (`id`: el del servidor, p. ej. la actividad; la maqueta no lo trae). */
export type RegistroHistorial = { id?: string | undefined; estado: string; fecha: string };

/** Historial de ejemplo de las áreas de registro (Seguimiento: 2 actividades, como `TablaActividadesCTS`). */
export const REGISTROS_MAQUETA: Partial<Record<IdAreaInstruccion, readonly RegistroHistorial[]>> = {
  seguimiento: [
    { estado: "Realizada", fecha: "2026-11-28T15:00:00.000Z" },
    { estado: "Programada", fecha: "2026-12-03T15:00:00.000Z" },
  ],
};

/**
 * Filas de ejemplo de las áreas de filas (Producto: una por carga, claves de
 * `CAMPOS_PRODUCTO`). La segunda carga no tiene partida arancelaria (incompleta).
 */
export const FILAS_MAQUETA: Partial<Record<IdAreaInstruccion, readonly Record<string, string>[]>> =
  {
    producto: [
      {
        cantidad: "4",
        pesoTotal: "180",
        unidadMedida: "Centímetros",
        largo: "120",
        alto: "100",
        ancho: "80",
        descripcion: "Café verde en sacos",
        valor: "5200",
        paisOrigenId: "Guatemala",
        tipoEmbalaje: "Sacos",
        partidaArancelaria: "0901.11.00",
        regimenAduanal: "Exportación definitiva",
      },
      {
        cantidad: "2",
        pesoTotal: "60",
        unidadMedida: "Centímetros",
        largo: "60",
        alto: "50",
        ancho: "40",
        descripcion: "Muestras de café tostado",
        valor: "300",
        paisOrigenId: "Guatemala",
        tipoEmbalaje: "Cajas",
        partidaArancelaria: "",
        regimenAduanal: "Exportación definitiva",
      },
    ],
  };

/**
 * Valores de ejemplo por área y clave del campo (texto, número y catálogo;
 * `CampoPorTipo` solo recibe valor en esos tipos). Lo demás sale vacío.
 */
export const VALORES_MAQUETA: Partial<Record<IdAreaInstruccion, Record<string, string>>> = {
  shipper: {
    entidad_id: "Exportadora del Pacífico, S.A.",
    entidad_nombre: "Exportadora del Pacífico, S.A.",
    entidad_pais: "Guatemala",
    entidad_industria: "Agroindustria",
    entidad_nit: "1234567-8",
    direccion_recoleccion_pais: "Guatemala",
    direccion_recoleccion: "Km 52 carretera a Puerto Quetzal, Escuintla",
    direccion_recoleccion_depto: "Escuintla",
    entidadcontacto_id: "María López",
    entidad_contacto_nombre: "María López",
    entidad_contacto_email: "mlopez@ejemplo.com",
    entidad_contacto_telefono: "+502 5555 0101",
  },
  consignatario: {
    entidad_id: "Pacific Imports LLC",
    entidad_nombre: "Pacific Imports LLC",
    entidad_pais: "Estados Unidos",
    entidadcontacto_id: "John Smith",
    entidad_contacto_nombre: "John Smith",
    entidad_contacto_email: "jsmith@pacificimports.com",
    entidad_contacto_telefono: "+1 305 555 0199",
    direccion_recoleccion_pais: "Estados Unidos",
  },
  facturacion: {
    cliente: "Exportadora del Pacífico, S.A.",
    numero: "1234567-8",
  },
  detalles: {
    tipoPago: "Prepaid",
    servicio: "Puerta a aeropuerto",
    tipoCarga: "General",
    clasificacionCarga: "Peligrosa",
    peligrosidad: "Cobertura de Seguro",
  },
};
