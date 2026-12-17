/* ==========================================================================
 * ÁREAS DE LA CARTA DE INSTRUCCIONES (MAQUETA) — FUENTE DE VERDAD
 *
 * Orden y nombres de los pasos: `STEPS_CTS` (components/cts-detalle/
 * secciones-wizard-privado.tsx). Texto de ayuda: `INSTRUCCIONES_POR_PASO`
 * (components/public/instrucciones-paso.tsx); Gastos y Seguimiento no
 * tienen texto en el módulo actual y llevan uno propio. Cuándo aplica Documentos y
 * Fechas: `usePasosWizard` (components/public/use-pasos-wizard.ts).
 *
 * Campos (`grupos`): los mismos de `campos-embarque.ts` (módulo actual). Quién
 * los edita y de dónde salen es el punto de partida del issue #336 (lo que hace
 * hoy el código actual, más las decisiones ya tomadas); cada área se valida con
 * la usuaria en el paso 5. Documentos se agrega en ese paso.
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
  Wallet,
} from "lucide-react";
import {
  CAMPOS_CONSIGNATARIO,
  CAMPOS_DETALLES,
  CAMPOS_FACTURACION,
  CAMPOS_FECHAS,
  CAMPOS_NOTIFICACION,
  CAMPOS_PRODUCTO,
  CAMPOS_SHIPPER,
  type CampoEmbarque,
} from "../campos-embarque";
import type {
  ActorInstrucciones,
  AreaInstruccion,
  CampoInstruccion,
  CondicionInstruccion,
  GrupoCamposInstruccion,
} from "./tipos";

type Quien = Pick<CampoInstruccion, "editaCliente" | "editaOperador" | "origen"> &
  Pick<Partial<CampoInstruccion>, "requiere" | "hastaCompletar">;

/**
 * Campos de `lista` con esas claves, en ese orden: quién los edita y de dónde
 * salen (`quien`), con `ajustes` por clave. `obligatorio` = `requerido`.
 */
function camposDe(
  lista: readonly CampoEmbarque[],
  claves: readonly string[],
  quien: Quien,
  ajustes: Partial<Record<string, Partial<CampoInstruccion>>> = {},
): CampoInstruccion[] {
  return claves.flatMap((clave) => {
    const base = lista.find((campo) => campo.key === clave);
    if (base == null) return [];
    const { requerido, soloLectura: _s, actividad: _a, mostrarSiempre: _m, ...resto } = base;
    return [{ ...resto, ...quien, obligatorio: requerido ?? false, ...ajustes[clave] }];
  });
}

/**
 * El cliente elige o crea la entidad (maestro de entidades); el operador también,
 * mientras la carta no está Completada (#416).
 */
const CLIENTE_EDITA_ENTIDAD: Quien = {
  editaCliente: true,
  editaOperador: true,
  origen: "maestro-entidades",
  hastaCompletar: ["operador"],
};

/** Solo consulta para los dos: el dato viene del maestro de entidades (Facturación). */
const DEL_MAESTRO: Quien = {
  editaCliente: false,
  editaOperador: false,
  origen: "maestro-entidades",
};

/** «Agregar» en el campo vacío: solo el operador, como el módulo actual. */
const AGREGA_OPERADOR: Partial<CampoInstruccion> = { agregar: ["operador"] };

/** Campos de la entidad: se habilitan al elegirla o con «Nuevo». */
const DE_LA_ENTIDAD: Quien = { ...CLIENTE_EDITA_ENTIDAD, requiere: "entidad_id" };

/** Campos del contacto: se habilitan al elegirlo o con «Nuevo». */
const DEL_CONTACTO: Quien = { ...CLIENTE_EDITA_ENTIDAD, requiere: "entidadcontacto_id" };

/**
 * Shipper y Consignatario: mismos campos (`camposEntidad` de `campos-embarque.ts`)
 * y las mismas secciones que el formulario del cliente en el módulo actual
 * (`buildEntidadPublicFields`: entidad, Dirección, Contacto e Identificación),
 * con «Nuevo» en la entidad y en el contacto (validado con la usuaria en #336).
 */
function gruposEntidad(
  lista: readonly CampoEmbarque[],
  /** Etiqueta de la dirección (Consignatario: «Dirección de entrega», validado en #336). */
  etiquetaDireccion?: string,
): readonly GrupoCamposInstruccion[] {
  return [
    {
      campos: camposDe(lista, ["entidad_id"], CLIENTE_EDITA_ENTIDAD, {
        entidad_id: { nuevo: true },
      }),
    },
    {
      titulo: "Datos de la entidad",
      campos: camposDe(
        lista,
        ["entidad_nombre", "entidad_pais", "direccion_recoleccion_ciudad", "entidad_industria"],
        DE_LA_ENTIDAD,
      ),
    },
    {
      titulo: "Dirección",
      campos: camposDe(
        lista,
        [
          "direccion_recoleccion",
          "direccion_recoleccion_pais",
          "direccion_recoleccion_depto",
          "direccion_recoleccion_muni",
        ],
        DE_LA_ENTIDAD,
        // En el módulo actual no se edita (viene del maestro).
        {
          direccion_recoleccion_pais: { editaCliente: false, editaOperador: false },
          ...(etiquetaDireccion == null
            ? {}
            : { direccion_recoleccion: { label: etiquetaDireccion } }),
        },
      ),
    },
    {
      titulo: "Contacto",
      campos: camposDe(
        lista,
        [
          "entidadcontacto_id",
          "_contacto_tipo_list",
          "entidad_contacto_nombre",
          "entidad_contacto_email",
          "entidad_contacto_telefono",
        ],
        DEL_CONTACTO,
        {
          entidadcontacto_id: { nuevo: true, requiere: "entidad_id" },
          // Casillas (validado en #336). Opciones de ejemplo: al conectar, catálogo
          // `tipos` con `tipo_tabla: "ENTIDAD_CONTACTOS"` (módulo actual).
          _contacto_tipo_list: { opciones: ["Operativo", "Administrativo", "Facturación"] },
        },
      ),
    },
    { titulo: "Identificación", campos: camposDe(lista, ["entidad_nit"], DE_LA_ENTIDAD) },
  ];
}

/** Lo llena el cliente; el operador también, mientras la carta no está Completada (#416). */
const CLIENTE_EDITA: Quien = {
  editaCliente: true,
  editaOperador: true,
  origen: "cliente",
  hastaCompletar: ["operador"],
};

/** Áreas que solo ve el operador: lo llena él. */
const SOLO_OPERADOR: Quien = { editaCliente: false, editaOperador: true, origen: "operador" };

export const AREAS_INSTRUCCIONES: readonly AreaInstruccion[] = [
  {
    id: "shipper",
    titulo: "Shipper",
    detalle: "Quién envía la carga",
    icono: Building2,
    ayuda:
      "Selecciona el shipper a utilizar. No olvides guardar tus cambios al final del formulario.",
    soloOperador: false,
    grupos: gruposEntidad(CAMPOS_SHIPPER),
  },
  {
    id: "consignatario",
    titulo: "Consignatario",
    detalle: "Quién recibe la carga",
    icono: MapPin,
    ayuda:
      "Selecciona un consignatario de tu lista o crea uno nuevo. No olvides guardar tus cambios.",
    soloOperador: false,
    grupos: gruposEntidad(CAMPOS_CONSIGNATARIO, "Dirección de entrega"),
  },
  {
    id: "notificacion",
    titulo: "Notificación",
    detalle: "Contacto para avisos",
    icono: Bell,
    ayuda: "Ingresa los datos de contacto. No olvides guardar tus cambios.",
    soloOperador: false,
    // `handleCopiarConsignatario` del módulo actual (validado en #336).
    copiar: {
      etiqueta: "Copiar de consignatario",
      de: "consignatario",
      claves: {
        nombre: "entidad_contacto_nombre",
        email: "entidad_contacto_email",
        telefono: "entidad_contacto_telefono",
      },
    },
    grupos: [
      {
        campos: camposDe(
          CAMPOS_NOTIFICACION,
          ["nombre", "email", "telefono", "telefonoEmergencia"],
          CLIENTE_EDITA,
        ),
      },
    ],
  },
  {
    id: "producto",
    titulo: "Producto",
    detalle: "Cargas, pesos y medidas",
    icono: Package,
    ayuda: 'En la tabla, da clic en "Ver" y completa la información del producto.',
    soloOperador: false,
    // Tabla de cargas y diálogo de una carga (`cargas-publicas` y
    // `carga-form-dialog` del módulo actual). El CW se calcula (`producto.ts`).
    filas: {
      singular: "producto",
      columnas: ["descripcion", "valor", "cantidad", "pesoTotal"],
    },
    grupos: [
      {
        titulo: "Bultos, peso y medidas",
        // Como el ingreso de la calculadora de Cotización (`CalculadoraMedidas`).
        disposicion: "calculadora",
        campos: camposDe(
          CAMPOS_PRODUCTO,
          ["cantidad", "pesoTotal", "unidadMedida", "largo", "alto", "ancho"],
          CLIENTE_EDITA,
          // Obligatorios para completar la carga (`CAMPOS_OBLIGATORIOS_CARGA`).
          {
            largo: { obligatorio: true },
            alto: { obligatorio: true },
            ancho: { obligatorio: true },
          },
        ),
      },
      {
        titulo: "Mercancía",
        campos: camposDe(
          CAMPOS_PRODUCTO,
          [
            "descripcion",
            "valor",
            "paisOrigenId",
            "tipoEmbalaje",
            "partidaArancelaria",
            "regimenAduanal",
          ],
          CLIENTE_EDITA,
        ),
      },
    ],
  },
  {
    id: "facturacion",
    titulo: "Facturación",
    detalle: "Datos para facturar",
    icono: Receipt,
    ayuda:
      "Tus datos de facturación ya están ingresados. Verifica que la información sea correcta.",
    soloOperador: false,
    // Validado en #336: como `facturacion-publica.tsx`, los datos son de solo lectura (reflejan
    // el maestro). El operador agrega lo que falte y recarga; aviso si es Pre-Cliente.
    // La empresa a facturar se elige entre el cliente y su relación GRUPO EMPRESA.
    recargar: ["operador"],
    avisoPreCliente: true,
    grupos: [
      {
        titulo: "Información",
        campos: [
          {
            key: "entidad_facturacion",
            label: "Empresa a facturar",
            tipo: "catalogo",
            obligatorio: false,
            ...CLIENTE_EDITA,
            origen: "maestro-entidades",
            aplica: "El cliente o una empresa de su grupo (relación GRUPO EMPRESA)",
          },
          ...camposDe(CAMPOS_FACTURACION, ["cliente"], DEL_MAESTRO),
        ],
      },
      {
        titulo: "Dirección Fiscal",
        campos: camposDe(CAMPOS_FACTURACION, ["direccionFiscal"], DEL_MAESTRO, {
          direccionFiscal: AGREGA_OPERADOR,
        }),
      },
      {
        titulo: "Contacto",
        campos: camposDe(
          CAMPOS_FACTURACION,
          ["clienteContacto", "clienteContactoEmail", "clienteContactoTelefono"],
          DEL_MAESTRO,
          { clienteContacto: AGREGA_OPERADOR },
        ),
      },
      {
        titulo: "Identificación",
        campos: camposDe(CAMPOS_FACTURACION, ["numero"], DEL_MAESTRO, {
          numero: AGREGA_OPERADOR,
        }),
      },
    ],
  },
  {
    id: "detalles",
    titulo: "Detalles",
    detalle: "Pago, carga e incoterm",
    icono: ClipboardList,
    ayuda: "Completa los detalles de pago, tipo de carga e incoterm de tu embarque.",
    soloOperador: false,
    // Validado en #336: como `detalles-publica.tsx`. El cliente edita todo (también pago y
    // servicio); el operador también hasta completar (#416); el cliente ve los avisos del original.
    avisoSinGuardar: ["cliente"],
    grupos: [
      {
        titulo: "Clasificación",
        campos: camposDe(
          CAMPOS_DETALLES,
          [
            "tipoPago",
            "servicio",
            "tipoCarga",
            "incoterm",
            "clasificacionCarga",
            "peligrosidad",
            "documentosCropa",
            "instruccionesManejo",
          ],
          CLIENTE_EDITA,
          {
            documentosCropa: {
              aplica: "Solo si algún gasto es de documentos CROPA (rubro 127)",
              condicion: "documentos-cropa",
              avisoVacio: {
                titulo: "Seleccione los documentos que elaborará CROPA",
                mensaje: "Debe seleccionar al menos 1 documento.",
              },
            },
          },
        ),
      },
    ],
  },
  {
    id: "gastos",
    titulo: "Gastos",
    detalle: "Gastos del embarque",
    icono: Wallet,
    // Solo venta: el operador ve Due Agent y Due Carrier; el cliente, el total agrupado.
    ayuda: "Valores de venta de la coordinación. Solo consulta.",
    soloOperador: false,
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
    documentos: true,
    grupos: [],
  },
  {
    id: "fechas",
    titulo: "Fechas",
    detalle: "Fecha de recolección",
    icono: CalendarDays,
    ayuda: "Indica la fecha en que se realizará la recolección de tu carga.",
    soloOperador: false,
    aplica: "Solo si algún gasto es de recolección (rubro 12)",
    condicion: "recoleccion",
    avisoSinGuardar: ["cliente"],
    grupos: [
      {
        // Como `fechas-publicas.tsx` (solo fecha); el operador la edita mientras la carta no está Completada.
        campos: camposDe(
          CAMPOS_FECHAS,
          ["fecha_recoleccion"],
          { ...CLIENTE_EDITA, editaOperador: true },
          {
            fecha_recoleccion: {
              label: "Fecha de recolección",
              tipo: "fecha",
              // Sin hora; a partir del día siguiente, sin máximo.
              minimoHoras: 24,
              hastaCompletar: ["operador"],
            },
          },
        ),
      },
    ],
  },
  {
    id: "seguimiento",
    titulo: "Seguimiento",
    detalle: "Seguimiento del embarque",
    icono: Activity,
    ayuda: "Registra el seguimiento del embarque: descripción, contacto y fecha.",
    soloOperador: true,
    registro: { titulo: "Registrar Seguimiento", singular: "seguimiento" },
    grupos: [
      {
        // `SeguimientoSection` del módulo actual (registra una actividad del embarque).
        campos: [
          {
            key: "descripcion",
            label: "Descripción",
            tipo: "area",
            ...SOLO_OPERADOR,
            obligatorio: true,
          },
          {
            key: "contacto",
            label: "Contacto",
            // Select de los contactos del cliente (de ejemplo; al conectar, los de su entidad).
            tipo: "seleccion",
            opciones: ["María López", "Carlos Méndez"],
            ...SOLO_OPERADOR,
            obligatorio: true,
            botones: [
              { etiqueta: "Editar", icono: "editar", conValor: true },
              { etiqueta: "Nuevo", icono: "nuevo" },
            ],
          },
          { key: "fecha", label: "Fecha", tipo: "fecha", ...SOLO_OPERADOR, obligatorio: true },
        ],
      },
    ],
  },
];

/** Áreas que ve cada actor (el cliente no ve las de solo operador). */
export function areasDe(actor: ActorInstrucciones): readonly AreaInstruccion[] {
  return actor === "operador"
    ? AREAS_INSTRUCCIONES
    : AREAS_INSTRUCCIONES.filter((area) => !area.soloOperador);
}

/**
 * Áreas que se muestran en la carta: las del actor cuya condición se cumple
 * (Fechas solo con gasto de recolección, como `showFechas` del módulo actual).
 */
export function areasVisibles(
  actor: ActorInstrucciones,
  condiciones: readonly CondicionInstruccion[],
): readonly AreaInstruccion[] {
  return areasDe(actor).filter(
    (area) => area.condicion == null || condiciones.includes(area.condicion),
  );
}

/**
 * Si el actor puede editar el campo; si no, se muestra como «Solo consulta».
 * Con la carta Completada, no edita lo que solo edita hasta completar (`hastaCompletar`).
 */
export function editaCampo(
  campo: CampoInstruccion,
  actor: ActorInstrucciones,
  cartaCompletada = false,
): boolean {
  if (cartaCompletada && campo.hastaCompletar?.includes(actor) === true) return false;
  return actor === "cliente" ? campo.editaCliente : campo.editaOperador;
}
