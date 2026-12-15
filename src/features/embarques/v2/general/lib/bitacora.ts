/* ==========================================================================
 * BITÁCORA DEL EMBARQUE (tab Bitácora)
 *
 * Real: el histórico de la coordinación (`lista-historico-coordinacion`,
 * tabla `COORDINACION_HISTORICO`) más los documentos de la coordinación.
 * Cada fila del histórico se lee según su `origen` en `JSON_MODIFICACIONES`:
 *   - `carta-instrucciones` → cambios de la carta (área, acción y campos).
 *   - actividades conectadas (reserva, preaviso, aduana…) → la actividad
 *     (código y nombre) con lo capturado y su paso del tracking.
 *   - `correo` (`enviar-correo-coordinacion`) → «Correo enviado» (o «Correo
 *     preparado (sin envío)» con `enviado: false`, notificaciones apagadas) con la
 *     actividad que lo mandó (si la trae), destinatarios, asunto y adjuntos.
 *   - sin `origen` (creación y cambios de la coordinación) → el tipo del
 *     histórico (`TIPO_DESCRIPCION`) con un resumen del JSON.
 * Los documentos entran como «Subió archivo» (con su actividad si la tienen).
 * Sin React: lo arma `bitacoraEmbarque` y lo muestra `PasoBitacora`.
 * ========================================================================== */

import type { ArchivoCoordinacion } from "../../shared/lib/archivos-actividad";
import { ORIGEN_CORREO } from "../../shared/lib/correo";
import { areasDe } from "../../shared/lib/instrucciones/areas";
import { ACCIONES_BITACORA, entradasDesdeHistorico } from "../../shared/lib/instrucciones/bitacora";
import type { DefinicionOperacion } from "../../shared/lib/operacion";

export type EntradaBitacoraEmbarque = {
  /** Único entre histórico y archivos (`h-<id>` / `a-<id>`). */
  id: string;
  /** Fecha como la muestra la app (sin zona = hora de Guatemala). */
  fecha: string;
  /** Milisegundos para ordenar (0 si la fecha no es válida). */
  orden: number;
  usuario: string;
  accion: string;
  detalle: string;
  /** Paso del tracking si la entrada es de una actividad. */
  paso?: number | undefined;
};

/** Máximo de caracteres de cada valor en el detalle (los correos son largos). */
const MAXIMO_VALOR = 80;
/** Máximo de datos que se resumen de un JSON sin `origen`. */
const MAXIMO_DATOS = 6;

const texto = (valor: unknown): string => (valor == null ? "" : String(valor).trim());

/** Valor en una sola línea y recortado. */
function corto(valor: string): string {
  const linea = valor.replace(/\s+/g, " ").trim();
  return linea.length > MAXIMO_VALOR ? `${linea.slice(0, MAXIMO_VALOR - 1)}…` : linea;
}

/** JSON del histórico: llega como texto o ya como objeto. */
function json(valor: unknown): Record<string, unknown> | null {
  if (valor != null && typeof valor === "object") return valor as Record<string, unknown>;
  if (typeof valor !== "string" || valor === "") return null;
  try {
    const leido: unknown = JSON.parse(valor);
    return leido != null && typeof leido === "object" ? (leido as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function ordenDe(fecha: string): number {
  const ms = new Date(fecha).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

/** «Clave: valor; …» de los datos con valor (texto o número). */
function resumen(datos: Record<string, unknown>, maximo = Number.POSITIVE_INFINITY): string {
  const partes = Object.entries(datos)
    .filter(([, valor]) => typeof valor === "string" || typeof valor === "number")
    .map(([clave, valor]) => [clave, corto(texto(valor))] as const)
    .filter(([, valor]) => valor !== "");
  const visibles = partes.slice(0, maximo).map(([clave, valor]) => `${clave}: ${valor}`);
  const resto = partes.length - visibles.length;
  return [...visibles, ...(resto > 0 ? [`(+${resto} más)`] : [])].join("; ");
}

/** «Actualizacion» a partir de `ACTUALIZACION` (tipos del histórico en mayúsculas). */
function tipoTexto(tipo: string): string {
  const minusculas = tipo.toLowerCase().replace(/_/g, " ");
  return minusculas.charAt(0).toUpperCase() + minusculas.slice(1);
}

/** Entradas de la carta de instrucciones (mismo formato que su bitácora). */
function entradasCarta(filas: readonly unknown[]): EntradaBitacoraEmbarque[] {
  const titulos = new Map(areasDe("operador").map((area) => [area.id, area.titulo]));
  return entradasDesdeHistorico(filas).map((entrada) => ({
    id: `h-${entrada.id}`,
    fecha: entrada.fecha,
    orden: ordenDe(entrada.fecha),
    usuario: entrada.usuario,
    accion: `Instrucciones · ${ACCIONES_BITACORA[entrada.accion]} ${
      entrada.area == null ? "la carta" : (titulos.get(entrada.area) ?? entrada.area)
    }`,
    detalle: entrada.cambios
      .map((cambio) =>
        cambio.antes
          ? `${cambio.campo}: ${corto(cambio.antes)} → ${corto(cambio.despues) || "(vacío)"}`
          : `${cambio.campo}: ${corto(cambio.despues)}`,
      )
      .join("; "),
  }));
}

/** Entradas del histórico que no son de la carta (actividades y coordinación). */
function entradasHistorico(
  operacion: DefinicionOperacion,
  filas: readonly unknown[],
): EntradaBitacoraEmbarque[] {
  return filas.flatMap((fila): EntradaBitacoraEmbarque[] => {
    if (fila == null || typeof fila !== "object") return [];
    const datos = fila as Record<string, unknown>;
    const registro = json(datos.JSON_MODIFICACIONES ?? datos.json_modificaciones) ?? {};
    if (registro.origen === "carta-instrucciones") return [];
    const fecha = texto(datos.FECHA_EVENTO ?? datos.fecha_evento).replace(
      /(Z|[+-]\d{2}:\d{2})$/,
      "",
    );
    const base = {
      id: `h-${texto(datos.HISTORICO_EMB_ID ?? datos.historico_emb_id)}`,
      fecha,
      orden: ordenDe(fecha),
      usuario: texto(datos.USUARIO_EVENTO ?? datos.usuario_evento) || "—",
    };

    const codigo = texto(registro.actividad);
    const esCorreo = registro.origen === ORIGEN_CORREO;
    if (registro.origen != null && (codigo !== "" || esCorreo)) {
      const actividad = operacion.actividades.find((item) => item.id === codigo);
      const formato = texto(registro.formato);
      const valores = resumen(json(registro.valores) ?? {});
      const nombre = actividad ? `${actividad.id} · ${actividad.actividad}` : codigo;
      return [
        {
          ...base,
          accion: esCorreo
            ? [
                nombre,
                registro.enviado === false ? "Correo preparado (sin envío)" : "Correo enviado",
              ]
                .filter(Boolean)
                .join(" · ")
            : nombre,
          detalle: [formato && !esCorreo ? `Formato: ${formato}` : "", valores]
            .filter(Boolean)
            .join("; "),
          ...(actividad == null ? {} : { paso: actividad.paso }),
        },
      ];
    }

    const tipo = texto(datos.TIPO_DESCRIPCION ?? datos.tipo_descripcion);
    return [
      {
        ...base,
        accion: tipo ? tipoTexto(tipo) : "Coordinación",
        detalle: resumen(registro, MAXIMO_DATOS),
      },
    ];
  });
}

/** Documentos de la coordinación como «Subió archivo». */
function entradasArchivos(
  operacion: DefinicionOperacion,
  archivos: readonly ArchivoCoordinacion[],
): EntradaBitacoraEmbarque[] {
  return archivos.map((archivo) => {
    const actividad =
      archivo.actividad == null
        ? undefined
        : operacion.actividades.find((item) => item.id === archivo.actividad);
    const origen = actividad
      ? `${actividad.id}${archivo.campo ? ` · ${archivo.campo}` : ""}`
      : (archivo.actividad ?? "Documentos de la coordinación");
    return {
      id: `a-${archivo.id}`,
      fecha: archivo.fecha,
      orden: ordenDe(archivo.fecha),
      usuario: archivo.usuario || "—",
      accion: "Subió archivo",
      detalle: `${archivo.tipo}: ${archivo.nombre} (${origen})`,
      ...(actividad == null ? {} : { paso: actividad.paso }),
    };
  });
}

/**
 * Bitácora del embarque: histórico de la coordinación (carta, actividades y
 * coordinación) y documentos, del más reciente al más antiguo.
 */
export function bitacoraEmbarque(
  operacion: DefinicionOperacion,
  filas: readonly unknown[],
  archivos: readonly ArchivoCoordinacion[],
): EntradaBitacoraEmbarque[] {
  return [
    ...entradasCarta(filas),
    ...entradasHistorico(operacion, filas),
    ...entradasArchivos(operacion, archivos),
  ].sort((a, b) => b.orden - a.orden || b.id.localeCompare(a.id));
}
