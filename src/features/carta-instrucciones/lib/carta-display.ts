/**
 * Constructores de lectura de la carta de instrucciones: derivan lo que se
 * muestra en pantalla aplicando los overrides del cliente guardados bajo
 * `lista-coordinacion.carta_*`. Precedencia general: override del cliente →
 * original de la coordinación → datos adicionales de la cotización.
 *
 * Ver carta-model.ts para la nota sobre grafías mixtas del JSON persistido.
 */

import { asRecord, extraerCodigoIncoterm, type JsonRecord, obtenerTexto } from "./carta-model";

interface EntidadPublicaDisplay extends JsonRecord {
  _modificados: string[];
  _contacto_tipo_list: unknown[];
  // Solo el exportador las trae (carta_fechas); declaradas para que consumers
  // con tipos débiles (p.ej. FechasPublicasData) vean propiedades en común.
  fechaRecoleccion?: string;
  horaRecoleccion?: string;
  /** Solo el shipper captura este dato de la carta, no del maestro. */
  telefonoEmergencia?: string;
}

export interface NotificacionesPublicaDisplay extends JsonRecord {
  _modificados: string[];
  nombre: string;
  email: string;
  telefono: string;
  contacto: string;
  telefonoEmergencia: string;
}

export interface EntidadesPublicas {
  exportador: EntidadPublicaDisplay;
  consignatario: EntidadPublicaDisplay;
}

export function construirEntidadesPublicas(
  jsonCarta: JsonRecord = {},
  listaCoordinacion: JsonRecord = {},
): EntidadesPublicas {
  const lc = asRecord(jsonCarta["lista-coordinacion"]);
  const datosAdicionales = asRecord(jsonCarta.datosAdicionales ?? lc.datosAdicionales);
  const shipper = asRecord(lc.carta_shipper);
  const consignatario = asRecord(lc.carta_consignatario);
  const cartaFechas = asRecord(lc.carta_fechas);

  return {
    exportador: {
      _modificados: Array.isArray(shipper._modificados) ? (shipper._modificados as string[]) : [],
      _contacto_tipo_list: Array.isArray(shipper._contacto_tipo_list)
        ? (shipper._contacto_tipo_list as unknown[])
        : [],
      entidad_id: shipper.entidad_id ?? undefined,
      entidaddireccion_id: shipper.entidaddireccion_id ?? null,
      entidadidentificacion_id: shipper.entidadidentificacion_id ?? null,
      entidadcontacto_id: shipper.entidadcontacto_id ?? null,
      nombre: obtenerTexto(
        shipper.entidad,
        shipper.entidad_nombre,
        shipper.nombre,
        listaCoordinacion.entidadShipperNombre,
        listaCoordinacion.nombreExp,
        lc.entidad_nombre,
        lc.cliente,
        datosAdicionales.nombreEntidad,
      ),
      codigoExportador: obtenerTexto(shipper.codigoExportador, datosAdicionales.codigoExportador),
      contacto: obtenerTexto(
        shipper.entidad_contacto_nombre,
        shipper.contacto_nombre,
        datosAdicionales.contactoExportador,
      ),
      telefono: obtenerTexto(
        shipper.entidad_contacto_telefono,
        shipper.contacto_telefono,
        datosAdicionales.telefonoExportador,
      ),
      email: obtenerTexto(
        shipper.entidad_contacto_email,
        shipper.contacto_email,
        datosAdicionales.emailExportador,
      ),
      // carta_fechas es la fuente autoritativa de la fecha de recolección (la
      // sección "Fechas" la actualiza directamente); carta_shipper solo guarda
      // una copia heredada del envío inicial que no se vuelve a tocar cuando el
      // asesor edita la fecha desde CTS.
      fechaRecoleccion: obtenerTexto(
        cartaFechas.fecha_recoleccion,
        cartaFechas.fechaRecoleccion,
        shipper.fechaRecoleccion,
        shipper.fecha_recoleccion,
        datosAdicionales.fechaRecoleccion,
        datosAdicionales.fecha_recoleccion,
      ),
      horaRecoleccion: obtenerTexto(
        shipper.horaRecoleccion,
        shipper.hora_recoleccion,
        datosAdicionales.horaRecoleccion,
        datosAdicionales.hora_recoleccion,
      ),
      sitioRecoleccion: obtenerTexto(shipper.sitioRecoleccion, datosAdicionales.sitioRecoleccion),
      direccionRecoleccion: obtenerTexto(
        shipper.direccion_recoleccion,
        listaCoordinacion.direccionExp,
      ),
      paisDestino: obtenerTexto(shipper.entidad_pais, shipper.direccion_recoleccion_pais),
      ciudadDestino: obtenerTexto(shipper.direccion_recoleccion_ciudad),
      departamentoDestino: obtenerTexto(shipper.direccion_recoleccion_depto),
      municipioDestino: obtenerTexto(shipper.direccion_recoleccion_muni),
      industria: obtenerTexto(shipper.entidad_industria),
      // Teléfono de emergencia del shipper: solo vive en la carta (el maestro
      // de la entidad no lo tiene), por eso no hay fallback a la coordinación.
      telefonoEmergencia: obtenerTexto(shipper.telefonoEmergencia, shipper.telefono_emergencia),
      nit: obtenerTexto(
        shipper.entidad_nit,
        shipper.identificacion_numero,
        listaCoordinacion.nitExp,
        datosAdicionales.nitCliente,
        datosAdicionales.nit,
      ),
    },
    consignatario: {
      _modificados: Array.isArray(consignatario._modificados)
        ? (consignatario._modificados as string[])
        : [],
      _contacto_tipo_list: Array.isArray(consignatario._contacto_tipo_list)
        ? (consignatario._contacto_tipo_list as unknown[])
        : [],
      entidad_id: consignatario.entidad_id ?? undefined,
      entidaddireccion_id: consignatario.entidaddireccion_id ?? null,
      entidadidentificacion_id: consignatario.entidadidentificacion_id ?? null,
      entidadcontacto_id:
        consignatario.entidadcontacto_id ??
        listaCoordinacion.contactoIdConsignatario ??
        listaCoordinacion.contacto_id_consignatario ??
        null,
      nombre: obtenerTexto(
        consignatario.entidad_nombre,
        consignatario.nombre,
        listaCoordinacion.entidadConsignatarioNombre,
        datosAdicionales.nombreConsignatario,
      ),
      direccion: obtenerTexto(
        consignatario.direccion_recoleccion,
        consignatario.direccion,
        listaCoordinacion.direccionConsignatario,
        listaCoordinacion.direccion_cons,
        datosAdicionales.direccionConsignatario,
      ),
      paisDestino: obtenerTexto(
        consignatario.entidad_pais,
        consignatario.direccion_recoleccion_pais,
        consignatario.paisDestino,
        datosAdicionales.paisDestino,
      ),
      ciudadDestino: obtenerTexto(
        consignatario.direccion_recoleccion_ciudad,
        consignatario.ciudadDestino,
      ),
      departamentoDestino: obtenerTexto(consignatario.direccion_recoleccion_depto),
      municipioDestino: obtenerTexto(consignatario.direccion_recoleccion_muni),
      industria: obtenerTexto(consignatario.entidad_industria),
      contacto: obtenerTexto(consignatario.entidad_contacto_nombre, consignatario.contacto_nombre),
      telefonos: obtenerTexto(
        consignatario.entidad_contacto_telefono,
        consignatario.contacto_telefono,
      ),
      email: obtenerTexto(consignatario.entidad_contacto_email, consignatario.contacto_email),
      nit: obtenerTexto(
        consignatario.entidad_nit,
        consignatario.nit,
        listaCoordinacion.nitConsignatario,
        listaCoordinacion.nit_cons,
        datosAdicionales.nitCliente,
        datosAdicionales.nit,
      ),
    },
  };
}

/**
 * Sección "Notificaciones" (a quién avisar del estado del embarque): vive
 * completa en el override `lista-coordinacion.carta_notificaciones` — no hay
 * original en la coordinación al que caer.
 */
export function construirNotificacionesPublica(
  jsonCarta: JsonRecord = {},
): NotificacionesPublicaDisplay {
  const lc = asRecord(jsonCarta["lista-coordinacion"]);
  const notif = asRecord(lc.carta_notificaciones);
  const shipper = asRecord(lc.carta_shipper);

  return {
    _modificados: Array.isArray(notif._modificados) ? (notif._modificados as string[]) : [],
    nombre: obtenerTexto(notif.nombre),
    email: obtenerTexto(notif.email),
    telefono: obtenerTexto(notif.telefono),
    contacto: obtenerTexto(notif.contacto),
    // Compatibilidad con los teléfonos ya guardados en el formulario Shipper
    // antes de mover el campo a Notificaciones.
    telefonoEmergencia: obtenerTexto(
      notif.telefonoEmergencia,
      notif.telefono_emergencia,
      shipper.telefonoEmergencia,
      shipper.telefono_emergencia,
    ),
  };
}

export function construirFacturacionPublica(jsonCarta: JsonRecord = {}): JsonRecord {
  const lc = asRecord(jsonCarta["lista-coordinacion"]);
  const datosAdicionales = asRecord(jsonCarta.datosAdicionales ?? lc.datosAdicionales);
  const datosCotizacion = asRecord(
    datosAdicionales.datosCompletosCotizacion ?? lc.datosCompletosCotizacion,
  );
  const cartaFacturacion = asRecord(lc.carta_facturacion);
  const facturaCliente = asRecord(cartaFacturacion.cliente);
  const facturaDetalles = asRecord(cartaFacturacion.detalles);
  const cropaMap = asRecord(asRecord(lc.carta_documentos).cropa);

  const documentosCropa = Array.isArray(facturaDetalles.documentosCropa)
    ? (facturaDetalles.documentosCropa as unknown[])
    : Object.entries(cropaMap)
        .filter(([, value]) => Boolean(value))
        .map(([key]) => key);

  return {
    entidad_id: facturaCliente.entidad_id ?? null,
    _modificadosCliente: Array.isArray(facturaCliente._modificados)
      ? facturaCliente._modificados
      : [],
    _modificadosDetalles: Array.isArray(facturaDetalles._modificados)
      ? facturaDetalles._modificados
      : [],
    documentosCropa,
    cliente: obtenerTexto(
      datosAdicionales.nombreFacturacion,
      asRecord(datosCotizacion.empresa).nombre_empresa,
      lc.entidad_nombre,
      lc.ENTIDAD_NOMBRE,
      lc.cliente,
      lc.CLIENTE,
      facturaCliente.cliente,
    ),
    numero: obtenerTexto(datosAdicionales.nit, datosAdicionales.nitCliente, facturaCliente.numero),
    entidadPais: obtenerTexto(facturaCliente.entidadPais),
    entidadCiudad: obtenerTexto(facturaCliente.entidadCiudad),
    entidadIndustria: obtenerTexto(facturaCliente.entidadIndustria),
    direccionFiscal: obtenerTexto(datosAdicionales.direccionFiscal, facturaCliente.direccionFiscal),
    direccionFiscalPais: obtenerTexto(facturaCliente.direccionFiscalPais),
    direccionFiscalDepto: obtenerTexto(facturaCliente.direccionFiscalDepto),
    direccionFiscalMuni: obtenerTexto(facturaCliente.direccionFiscalMuni),
    clienteContacto: obtenerTexto(
      datosAdicionales.contactoExportador,
      facturaCliente.clienteContacto,
    ),
    clienteContactoEmail: obtenerTexto(
      datosAdicionales.emailExportador,
      facturaCliente.clienteContactoEmail,
    ),
    clienteContactoTelefono: obtenerTexto(
      datosAdicionales.telefonoExportador,
      facturaCliente.clienteContactoTelefono,
    ),
    _contacto_tipo_list: Array.isArray(facturaCliente._contacto_tipo_list)
      ? facturaCliente._contacto_tipo_list
      : [],
    tipoPago: obtenerTexto(facturaDetalles.tipoPago),
    tipoCarga: obtenerTexto(facturaDetalles.tipoCarga),
    // Se preserva el incoterm guardado tal cual (puede ser un ID numérico de
    // catálogo); la extracción de código solo aplica al caer a la descripción.
    incoterm:
      facturaDetalles.incoterm != null && facturaDetalles.incoterm !== ""
        ? facturaDetalles.incoterm
        : extraerCodigoIncoterm(obtenerTexto(datosAdicionales.incoterm, lc.incoterm)),
    servicio: obtenerTexto(facturaDetalles.servicio),
    peligrosidad: facturaDetalles.peligrosidad ?? lc.peligrosidad,
    cargaValiosa: facturaDetalles.cargaValiosa ?? lc.cargaValiosa,
    coberturaSeguro: facturaDetalles.coberturaSeguro ?? lc.coberturaSeguro,
    // La clasificación viaja como ID crudo (número); la resuelve el selector.
    clasificacionCarga: facturaDetalles.clasificacionCarga ?? "",
    instruccionesManejo: obtenerTexto(facturaDetalles.instruccionesManejo),
  };
}
