/* ==========================================================================
 * TIPOS DE LA DEFINICIÓN DE INSTRUCCIONES DEL CLIENTE (MAQUETA)
 *
 * Describen las áreas de la carta de instrucciones (Shipper, Consignatario,
 * Producto, …) y, por cada campo, quién lo edita, si es obligatorio y de dónde
 * sale el dato. La definición (`areas.ts`) es la fuente de verdad de las dos
 * vistas: la del cliente (`v2/public/instrucciones/`) y la del operador
 * (`v2/instrucciones/`). Cambiar quién edita un campo = cambiar 1 línea.
 * ========================================================================== */

import type { LucideIcon } from "lucide-react";
import type { CampoEmbarque } from "../campos-embarque";
import type { DatosCalculadora } from "./producto";

/** Quién ve la carta: el cliente (link) o el operador (pantalla interna). */
export type ActorInstrucciones = "cliente" | "operador";

/**
 * Condición de la carta de la que depende un campo (`CampoInstruccion.condicion`).
 * `documentos-cropa`: algún gasto es de documentos CROPA (rubro 127;
 * `showCropaDocs` del módulo actual). `carga-peligrosa` (clasificación de carga
 * peligrosa) y `cobertura-seguro`: piden la Hoja de Seguridad y la Factura
 * Cobertura Seguro (Documentos). `recoleccion`: algún gasto es de recolección
 * (rubro 12; `showFechas` del módulo actual): sin ella no se muestra Fechas.
 */
export type CondicionInstruccion =
  | "documentos-cropa"
  | "carga-peligrosa"
  | "cobertura-seguro"
  | "recoleccion";

/** De dónde sale el dato del campo. */
export type OrigenCampoInstruccion = "cliente" | "operador" | "cotizacion" | "maestro-entidades";

/**
 * Campo de un área. Reutiliza `CampoEmbarque` (clave, etiqueta, tipo y
 * opciones), pero quién lo edita y si es obligatorio se definen aquí, así que
 * no lleva `requerido` ni `soloLectura`.
 */
export type CampoInstruccion = Omit<
  CampoEmbarque,
  "requerido" | "soloLectura" | "actividad" | "mostrarSiempre"
> & {
  editaCliente: boolean;
  editaOperador: boolean;
  obligatorio: boolean;
  origen: OrigenCampoInstruccion;
  /** Cuándo aplica, si no es siempre (ej. "Solo si es carga peligrosa"). */
  aplica?: string;
  /**
   * Selector con botón «Nuevo» (alterna con «Cancelar»), como el de la entidad
   * y el del contacto del módulo actual: bloquea el selector y vacía los campos
   * que dependen de él para capturar uno nuevo.
   */
  nuevo?: boolean;
  /**
   * Clave del selector del que depende: el campo se habilita solo con un valor
   * elegido en ese selector o en modo «Nuevo» (ej. los datos del contacto).
   */
  requiere?: string;
  /**
   * Actores que ven el botón «Agregar» junto al campo cuando está vacío: alta
   * rápida en el maestro de entidades (NIT, dirección y contacto de
   * Facturación, como `quickCreate` de `facturacion-publica.tsx`).
   */
  agregar?: readonly ActorInstrucciones[];
  /** Actores que lo editan solo mientras la carta no está Completada (Fechas: el operador). */
  hastaCompletar?: readonly ActorInstrucciones[];
  /** Botones junto al campo, deshabilitados en la maqueta (Seguimiento: «Editar» y «Nuevo» contacto). */
  botones?: readonly BotonCampo[];
  /**
   * Condición de la carta: si la carta no la cumple, el campo no se muestra ni
   * se exige; si la cumple, se muestra y, si es obligatorio, se exige.
   */
  condicion?: CondicionInstruccion;
  /**
   * Aviso ámbar arriba del área mientras el campo está vacío, para quien lo
   * edita (ej. «Seleccione los documentos que elaborará CROPA»).
   */
  avisoVacio?: { titulo: string; mensaje: string };
};

/** Grupo de campos dentro de un área (ej. "Dirección de recolección", "Contacto"). */
export type GrupoCamposInstruccion = {
  /** Sin título = campos sueltos al inicio del área. */
  titulo?: string;
  /**
   * `calculadora`: los inputs de la calculadora de embarques de Cotización
   * (`IngresoMedidas`: Volumen, Peso y Cantidad; `MedidasProducto`). Sin ella, cuadrícula.
   */
  disposicion?: "calculadora";
  campos: readonly CampoInstruccion[];
};

/** Áreas de la carta, en el orden de los pasos (`STEPS_CTS` del módulo actual). */
export type IdAreaInstruccion =
  | "shipper"
  | "consignatario"
  | "notificacion"
  | "producto"
  | "facturacion"
  | "detalles"
  | "gastos"
  | "documentos"
  | "fechas"
  | "rutas"
  | "seguimiento";

/**
 * Botón que llena campos del área con los de otra (ej. «Copiar de
 * consignatario» en Notificación). Si el origen está vacío, deja lo que había.
 */
export type CopiarDeArea = {
  etiqueta: string;
  de: IdAreaInstruccion;
  /** Clave de este área → clave del área de origen. */
  claves: Readonly<Record<string, string>>;
};

/**
 * Área con varias filas (ej. Producto: una fila por carga). Los `grupos` del
 * área son los campos de una fila, que se llenan en un diálogo; la tabla
 * muestra `columnas`.
 */
export type FilasArea = {
  /** Nombre de una fila en singular (ej. "producto": «Agregar producto»). */
  singular: string;
  /** Claves de los campos que salen como columnas de la tabla. */
  columnas: readonly string[];
};

/** Botón junto a un campo; `conValor`: solo cuando el campo tiene valor. */
export type BotonCampo = { etiqueta: string; icono: "nuevo" | "editar"; conValor?: boolean };

/** Área de registro: título del formulario y nombre de un registro en singular. */
export type RegistroDeArea = { titulo: string; singular: string };

/** Un área = un paso del stepper y su card. */
export type AreaInstruccion = {
  id: IdAreaInstruccion;
  titulo: string;
  /** Texto corto debajo del título en la tab (como `detalle` de las tabs del tracking). */
  detalle: string;
  icono: LucideIcon;
  /** Texto de ayuda del paso. */
  ayuda: string;
  /** Solo la ve el operador (Gastos, Rutas y Seguimiento). */
  soloOperador: boolean;
  /** Cuándo aplica el área, si no es siempre (ej. Documentos). */
  aplica?: string;
  /** Solo se muestra con esta condición de la carta (ej. Fechas: gasto de recolección). */
  condicion?: CondicionInstruccion;
  copiar?: CopiarDeArea;
  filas?: FilasArea;
  /** Área de documentos (tarjetas para subir PDF, `DocumentosArea`) en lugar de campos. */
  documentos?: boolean;
  /**
   * Área de registro (Seguimiento): los campos son los de un registro nuevo;
   * «Guardar» lo agrega al historial y vacía el formulario (`AreaRegistro`).
   */
  registro?: RegistroDeArea;
  /** Actores que ven el botón «Recargar» del área (vuelve a leer el maestro). */
  recargar?: readonly ActorInstrucciones[];
  /**
   * Aviso rojo «Pre-cliente pendiente» arriba del área cuando el cliente aún es
   * Pre-Cliente (solo el operador, como `facturacion-publica.tsx`).
   */
  avisoPreCliente?: boolean;
  /**
   * Actores que ven el aviso azul «Aún no se ha guardado» mientras al área le
   * faltan campos o tiene cambios sin guardar (Detalles: el cliente).
   */
  avisoSinGuardar?: readonly ActorInstrucciones[];
  grupos: readonly GrupoCamposInstruccion[];
};

/* ------------------------- Catálogos de los campos ------------------------- */

/** Opción de un catálogo: `value` es lo que se guarda (`OpcionCampo` de `campos.tsx`). */
export type OpcionCatalogoCampo = { value: string; label: string };

/** Opciones de catálogo por clave de campo (#385). */
export type OpcionesArea = Readonly<Partial<Record<string, readonly OpcionCatalogoCampo[]>>>;

/**
 * Al cambiar un campo: los demás campos que cambian con él (llenar desde el
 * maestro o limpiar dependientes), o `null` si no cambia nada más.
 */
export type AlCambiarCampo = (
  clave: string,
  valor: string,
  valores: Readonly<Record<string, string>>,
) => Readonly<Record<string, string>> | null;

/** Catálogos de un área: opciones, llenado automático y CW de una fila (Producto). */
export type CatalogosArea = {
  opciones: OpcionesArea;
  alCambiar?: AlCambiarCampo | undefined;
  cw?: ((fila: Readonly<Record<string, string>>) => number) | undefined;
  /** Producto: unidades y transporte de la calculadora de embarques (`producto.ts`). */
  calculadora?: DatosCalculadora | undefined;
  /** «Recargar» del área (`area.recargar`): vuelve a leer el origen de sus datos. */
  recargar?: (() => void) | undefined;
  /** «Agregar» junto al campo vacío (`campo.agregar`), por clave del campo. */
  agregar?: Partial<Record<string, () => void>> | undefined;
  /**
   * Selectores con «Nuevo» sin opciones que ofrecer (ej. el cliente no tiene
   * entidades de ese rol): pasan solos a captura de uno nuevo, como el módulo actual.
   */
  sinOpciones?: readonly string[] | undefined;
};
