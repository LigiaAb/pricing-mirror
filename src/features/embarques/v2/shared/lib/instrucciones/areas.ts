/* ==========================================================================
 * ÁREAS DE LA CARTA DE INSTRUCCIONES (MAQUETA) — FUENTE DE VERDAD
 *
 * Orden y nombres de los pasos: `STEPS_CTS` (components/cts-detalle/
 * secciones-wizard-privado.tsx). Texto de ayuda: `INSTRUCCIONES_POR_PASO`
 * (components/public/instrucciones-paso.tsx). Cuándo aplica Documentos y
 * Fechas: `usePasosWizard` (components/public/use-pasos-wizard.ts).
 *
 * Los campos de cada área (`grupos`) se agregan uno por uno en el paso 5 del
 * issue #336, cada uno validado con la usuaria.
 * ========================================================================== */

import {
  Activity,
  Bell,
  Building2,
  CalendarDays,
  ClipboardList,
  FileText,
  MapPin,
  Package,
  Receipt,
  Route,
  Wallet,
} from "lucide-react";
import type { ActorInstrucciones, AreaInstruccion, CampoInstruccion } from "./tipos";

/** Ayuda de las áreas que no tienen texto propio en el módulo actual. */
const AYUDA_GENERAL = "Complete el formulario y guarde los cambios en cada sección.";

export const AREAS_INSTRUCCIONES: readonly AreaInstruccion[] = [
  {
    id: "shipper",
    titulo: "Shipper",
    detalle: "Quién envía la carga",
    icono: Building2,
    ayuda:
      "Selecciona el shipper a utilizar. No olvides guardar tus cambios al final del formulario.",
    soloOperador: false,
    grupos: [],
  },
  {
    id: "consignatario",
    titulo: "Consignatario",
    detalle: "Quién recibe la carga",
    icono: MapPin,
    ayuda:
      "Selecciona un consignatario de tu lista o crea uno nuevo. No olvides guardar tus cambios.",
    soloOperador: false,
    grupos: [],
  },
  {
    id: "notificacion",
    titulo: "Notificación",
    detalle: "Contacto para avisos",
    icono: Bell,
    ayuda: "Ingresa los datos de contacto. No olvides guardar tus cambios.",
    soloOperador: false,
    grupos: [],
  },
  {
    id: "producto",
    titulo: "Producto",
    detalle: "Cargas, pesos y medidas",
    icono: Package,
    ayuda: 'En la tabla, da clic en "Ver" y completa la información del producto.',
    soloOperador: false,
    grupos: [],
  },
  {
    id: "facturacion",
    titulo: "Facturación",
    detalle: "Datos para facturar",
    icono: Receipt,
    ayuda:
      "Tus datos de facturación ya están ingresados. Verifica que la información sea correcta.",
    soloOperador: false,
    grupos: [],
  },
  {
    id: "detalles",
    titulo: "Detalles",
    detalle: "Pago, carga e incoterm",
    icono: ClipboardList,
    ayuda: "Completa los detalles de pago, tipo de carga e incoterm de tu embarque.",
    soloOperador: false,
    grupos: [],
  },
  {
    id: "gastos",
    titulo: "Gastos",
    detalle: "Gastos del embarque",
    icono: Wallet,
    ayuda: AYUDA_GENERAL,
    soloOperador: true,
    grupos: [],
  },
  {
    id: "documentos",
    titulo: "Documentos",
    detalle: "Documentos requeridos",
    icono: FileText,
    ayuda: "Adjunta los documentos requeridos para continuar con el proceso.",
    soloOperador: false,
    aplica: "Solo si es carga peligrosa o lleva cobertura de seguro",
    grupos: [],
  },
  {
    id: "fechas",
    titulo: "Fechas",
    detalle: "Fecha de recolección",
    icono: CalendarDays,
    ayuda: "Indica la fecha y hora en que se realizará la recolección de tu carga.",
    soloOperador: false,
    aplica: "Solo si algún gasto es de recolección (rubro 12)",
    grupos: [],
  },
  {
    id: "rutas",
    titulo: "Rutas",
    detalle: "Tramos y vuelos",
    icono: Route,
    ayuda: AYUDA_GENERAL,
    soloOperador: true,
    grupos: [],
  },
  {
    id: "seguimiento",
    titulo: "Seguimiento",
    detalle: "Seguimiento del embarque",
    icono: Activity,
    ayuda: AYUDA_GENERAL,
    soloOperador: true,
    grupos: [],
  },
];

/** Áreas que ve cada actor (el cliente no ve las de solo operador). */
export function areasDe(actor: ActorInstrucciones): readonly AreaInstruccion[] {
  return actor === "operador"
    ? AREAS_INSTRUCCIONES
    : AREAS_INSTRUCCIONES.filter((area) => !area.soloOperador);
}

/** Si el actor puede editar el campo; si no, se muestra como «Solo consulta». */
export function editaCampo(campo: CampoInstruccion, actor: ActorInstrucciones): boolean {
  return actor === "cliente" ? campo.editaCliente : campo.editaOperador;
}
