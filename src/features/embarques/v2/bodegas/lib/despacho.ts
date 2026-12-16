/* ==========================================================================
 * LIBERACIÓN Y DESPACHO · OPS 6.1 Y BODEGA 6.2 A 6.7
 *
 * El back no tiene salida en sistema, pase de salida ni inventario de
 * bodega. Conexión (como la recepción en bodega):
 *   - Lo capturado se registra en el histórico de la coordinación
 *     (`insertar-historico-coordinacion`, `origen: "despacho-bodega"`); con su
 *     último registro la actividad queda «Hecha».
 *   - Los campos son los de la gestión de cada actividad (los propios y los
 *     base de su tipo): no se agregan campos. Lo calculado (guías, piezas,
 *     transporte) se registra con lo capturado.
 *   - OPS 6.1 requiere la DUCA de OPS 4.4 (prellena el número) y la DUCA
 *     escaneada: el PDF de DUA Simplificada o Definitiva de la coordinación.
 *   - El proveedor de la unidad (6.2) se busca en las entidades.
 *   - Las piezas despachadas (6.7) se comparan con las recibidas (5.5).
 *   - Si la carga va directo a COMBEX (OPS 5.1: el cliente entrega en el
 *     aeropuerto), 6.2, 6.6 y 6.7 no aplican: se avisa y no se exigen.
 *   - Bodega 6.3 genera el PDF de etiquetas en el back (`generar-etiquetas`:
 *     guías, origen, destino y consignatario de la coordinación, un rango de
 *     bultos; lo guarda como documento de la coordinación) y se abre para
 *     imprimir. Sin un PDF generado no se registra.
 *   - Bodega 6.5 registra el pase de salida (No. de pase requerido) con las
 *     guías, la DUCA, la carga y el transporte; una vez registrado se imprime
 *     el PDF armado en el navegador con lo registrado (`pdf-pase-salida.ts`).
 *   - Bodega 6.6 exige la firma o evidencia de recepción del transportista: se
 *     sube en la tarjeta como PRUEBA ENTREGA (`ArchivosActividad`) y sin ella no
 *     se confirma el despacho.
 *   - Bodega 6.4 genera en el navegador el PDF del manifiesto de salida (el del
 *     legacy, `pdf-manifiesto.ts`) con la unidad de 6.2, las guías y un QR con
 *     todas ellas; se abre para imprimir y se sube como archivo de la actividad
 *     (OTRAS). Sin un PDF generado no se registra.
 *
 * Sin conectar: nada (el back sigue sin salida en sistema ni inventario).
 * ========================================================================== */

import { type FilaComparacion, fila, type RegistrosRecepcion } from "./recepcion";

/** Marca de los registros de la liberación y despacho en el histórico de la coordinación. */
export const ORIGEN_DESPACHO = "despacho-bodega";

export const ACTIVIDADES_DESPACHO = [
  "OPS 6.1",
  "Bodega 6.2",
  "Bodega 6.3",
  "Bodega 6.4",
  "Bodega 6.5",
  "Bodega 6.6",
  "Bodega 6.7",
] as const;

export type ActividadDespacho = (typeof ACTIVIDADES_DESPACHO)[number];

export function esActividadDespacho(id: string): id is ActividadDespacho {
  return ACTIVIDADES_DESPACHO.some((actividad) => actividad === id);
}

/** Etiquetas de los campos que se usan fuera de su actividad (o se calculan). */
export const CAMPOS_DESPACHO = {
  noDuca: "No. DUCA autorizada",
  ducaEscaneada: "DUCA escaneada",
  proveedor: "Proveedor",
  placa: "Placa",
  piloto: "Piloto",
  fechaUnidad: "Fecha y hora",
  etiquetas: "Cantidad de etiquetas",
  transportista: "Transportista",
  piezas: "Piezas",
  peso: "Peso (kg)",
  despachadas: "Piezas despachadas",
  inventario: "Piezas en inventario",
} as const;

/** Documentos de la coordinación que cuentan como DUCA escaneada (los de OPS 4.4). */
export const DOCUMENTOS_DUCA = ["dua_simplificada", "dua_definitiva"] as const;

/** Entrega de OPS 5.1 con la que la carga va directo a COMBEX. */
const ENTREGA_DIRECTA = "Cliente entrega en aeropuerto";

/** No aplican si la carga va directo a COMBEX. */
const NO_APLICA_DIRECTO: readonly ActividadDespacho[] = ["Bodega 6.2", "Bodega 6.6", "Bodega 6.7"];

/** Actividad de la tab que debe estar registrada antes. */
const REQUIERE: Partial<Record<ActividadDespacho, { actividad: ActividadDespacho; dato: string }>> =
  {
    "Bodega 6.4": { actividad: "Bodega 6.2", dato: "unidad asignada (Bodega 6.2)" },
    "Bodega 6.5": { actividad: "OPS 6.1", dato: "carga liberada en sistema (OPS 6.1)" },
    "Bodega 6.6": { actividad: "Bodega 6.5", dato: "pase de salida (Bodega 6.5)" },
    "Bodega 6.7": { actividad: "Bodega 6.6", dato: "despacho confirmado (Bodega 6.6)" },
  };

/** Avisos de lo que aún no hace el back, por actividad. */
export const PENDIENTES_DESPACHO: Partial<Record<ActividadDespacho, string>> = {
  "OPS 6.1":
    "Se registra en el histórico del embarque. La DUCA escaneada es el PDF de DUA Simplificada o Definitiva del embarque (el mismo de OPS 4.4).",
  "Bodega 6.3":
    "Generar el PDF de etiquetas (rango de bultos) e imprimirlo; luego registrar. El back limita el rango a los bultos declarados de la carga.",
  "Bodega 6.4":
    "Generar el PDF del manifiesto (unidad, piloto y QR con las guías) e imprimirlo; luego registrar.",
  "Bodega 6.5":
    "Registrar el pase de salida y luego imprimirlo con «Imprimir pase de salida» (el PDF se arma con lo registrado; el back no tiene pase de salida).",
  "Bodega 6.6":
    "Subir la firma o evidencia de recepción del transportista (PRUEBA ENTREGA) antes de confirmar el despacho.",
  "Bodega 6.7":
    "El back no tiene inventario de bodega: se registra en el histórico del embarque y se compara con las piezas recibidas (5.5).",
};

/** Bodega 6.3: genera el PDF de etiquetas en el back. */
export const ETIQUETAS = "Bodega 6.3";

/** PDF de etiquetas generado por el back (`/cropa/etiquetas/<unix>_<hawb>_etiquetas.pdf`). */
export function esPdfEtiquetas(urlArchivo: string): boolean {
  return /[\\/]etiquetas[\\/][^\\/]*_etiquetas\.pdf$/i.test(urlArchivo.split("?")[0] ?? "");
}

/** Rango de bultos a imprimir (1 a `total`); null si no es válido. */
export function rangoEtiquetas(
  desde: string,
  hasta: string,
  total: number,
): { inicio: number; final: number } | null {
  const inicio = Number(desde);
  const final = Number(hasta);
  if (!Number.isInteger(inicio) || !Number.isInteger(final)) return null;
  if (inicio < 1 || final < inicio || (total > 0 && final > total)) return null;
  return { inicio, final };
}

/** Requisitos para generar las etiquetas (el back las arma con las guías). */
export function requisitosEtiquetas(datos: DatosDespacho): string[] {
  return [
    ...(datos.hawb === "" ? ["HAWB asignada"] : []),
    ...(datos.piezasDeclaradas <= 0 ? ["bultos de la carga"] : []),
  ];
}

/** Bodega 6.4: genera el PDF del manifiesto en el navegador. */
export const MANIFIESTO = "Bodega 6.4";

/** Requisitos para generar el manifiesto (las guías del QR y la unidad de 6.2). */
export function requisitosManifiesto(datos: DatosDespacho): string[] {
  return [
    ...(datos.hawb === "" ? ["HAWB asignada"] : []),
    ...(datos.despacho["Bodega 6.2"] == null ? ["unidad asignada (Bodega 6.2)"] : []),
  ];
}

/** Bodega 6.6: exige la firma o evidencia de recepción (archivo) para confirmar. */
export const FIRMA_ENTREGA = "Bodega 6.6";

/** Bodega 6.5: pase de salida (se imprime con lo registrado). */
export const PASE_SALIDA = "Bodega 6.5";

/** Datos del pase de salida que se registran con lo capturado y se imprimen, en orden. */
const DATOS_PASE = [
  "HAWB",
  "MAWB",
  CAMPOS_DESPACHO.noDuca,
  CAMPOS_DESPACHO.piezas,
  CAMPOS_DESPACHO.peso,
  CAMPOS_DESPACHO.proveedor,
  CAMPOS_DESPACHO.placa,
  CAMPOS_DESPACHO.piloto,
] as const;

/** Datos del pase de salida registrado (etiqueta → valor), en el orden del PDF. */
export function datosPaseSalida(valores: Record<string, string>): [string, string][] {
  return DATOS_PASE.map((etiqueta) => [etiqueta, valores[etiqueta] ?? ""]);
}

/** Registros de la tab (el último de cada actividad). */
export type RegistrosDespacho = Partial<
  Record<ActividadDespacho, { fecha: string; valores: Record<string, string> }>
>;

/** Datos del embarque que usa la tab (guías, carga y recepción). */
export type DatosDespacho = {
  hawb: string;
  mawb: string;
  /** Número de la DUCA registrado en OPS 4.4. */
  noDuca: string;
  /** Documentos de DUCA subidos (nombres). */
  ducasEscaneadas: string[];
  piezasDeclaradas: number;
  pesoDeclarado: number;
  recepcion: RegistrosRecepcion;
  despacho: RegistrosDespacho;
};

const numeroTexto = (valor: number): string => (valor > 0 ? String(valor) : "");

/** La carga va directo a COMBEX (OPS 5.1). */
export function vaDirectoCombex(recepcion: RegistrosRecepcion): boolean {
  return recepcion["OPS 5.1"]?.valores["Entrega de la carga"] === ENTREGA_DIRECTA;
}

export function noAplica(actividad: ActividadDespacho, datos: DatosDespacho): boolean {
  return NO_APLICA_DIRECTO.includes(actividad) && vaDirectoCombex(datos.recepcion);
}

/** Piezas en bodega: las recibidas (5.5) o, sin recepción, las declaradas. */
export function piezasEnBodega(datos: DatosDespacho): string {
  const recibidas = datos.recepcion["Bodega 5.5"]?.valores["Piezas recibidas"] ?? "";
  return recibidas || numeroTexto(datos.piezasDeclaradas);
}

/** Peso: el repeso después del empaque (5.14), el repeso (5.6) o el declarado. */
export function pesoActual(datos: DatosDespacho): string {
  const repeso = (actividad: "Bodega 5.14" | "Bodega 5.6") =>
    datos.recepcion[actividad]?.valores[CAMPOS_DESPACHO.peso] ?? "";
  return repeso("Bodega 5.14") || repeso("Bodega 5.6") || numeroTexto(datos.pesoDeclarado);
}

/** Valores con que se prellena un registro nuevo. */
export function inicialesDespacho(
  actividad: ActividadDespacho,
  datos: DatosDespacho,
): Record<string, string> {
  if (actividad === "OPS 6.1") return { [CAMPOS_DESPACHO.noDuca]: datos.noDuca };
  if (actividad === "Bodega 6.3") return { [CAMPOS_DESPACHO.etiquetas]: piezasEnBodega(datos) };
  if (actividad === "Bodega 6.6") {
    const unidad = datos.despacho["Bodega 6.2"]?.valores ?? {};
    return { [CAMPOS_DESPACHO.transportista]: unidad[CAMPOS_DESPACHO.proveedor] ?? "" };
  }
  return {};
}

/** Datos calculados que se muestran y se registran con lo capturado. */
export function calculadosDespacho(
  actividad: ActividadDespacho,
  datos: DatosDespacho,
): Record<string, string> {
  const guias = { HAWB: datos.hawb, MAWB: datos.mawb };
  if (actividad === "OPS 6.1") {
    return { ...guias, [CAMPOS_DESPACHO.ducaEscaneada]: datos.ducasEscaneadas.join(", ") };
  }
  if (actividad === "Bodega 6.3") {
    return { ...guias, [CAMPOS_DESPACHO.piezas]: piezasEnBodega(datos) };
  }
  if (actividad === "Bodega 6.4") {
    const unidad = datos.despacho["Bodega 6.2"]?.valores ?? {};
    return {
      ...guias,
      [CAMPOS_DESPACHO.piezas]: piezasEnBodega(datos),
      [CAMPOS_DESPACHO.peso]: pesoActual(datos),
      [CAMPOS_DESPACHO.proveedor]: unidad[CAMPOS_DESPACHO.proveedor] ?? "",
      [CAMPOS_DESPACHO.placa]: unidad[CAMPOS_DESPACHO.placa] ?? "",
      [CAMPOS_DESPACHO.piloto]: unidad[CAMPOS_DESPACHO.piloto] ?? "",
    };
  }
  if (actividad === PASE_SALIDA) {
    const unidad = datos.despacho["Bodega 6.2"]?.valores ?? {};
    const liberacion = datos.despacho["OPS 6.1"]?.valores ?? {};
    return {
      ...guias,
      [CAMPOS_DESPACHO.noDuca]: liberacion[CAMPOS_DESPACHO.noDuca] || datos.noDuca,
      [CAMPOS_DESPACHO.piezas]: piezasEnBodega(datos),
      [CAMPOS_DESPACHO.peso]: pesoActual(datos),
      [CAMPOS_DESPACHO.proveedor]: unidad[CAMPOS_DESPACHO.proveedor] ?? "",
      [CAMPOS_DESPACHO.placa]: unidad[CAMPOS_DESPACHO.placa] ?? "",
      [CAMPOS_DESPACHO.piloto]: unidad[CAMPOS_DESPACHO.piloto] ?? "",
    };
  }
  if (actividad === "Bodega 6.7") {
    return { [CAMPOS_DESPACHO.inventario]: piezasEnBodega(datos) };
  }
  return {};
}

/** Requisitos de la actividad que aún no están registrados. */
export function requisitosDespacho(actividad: ActividadDespacho, datos: DatosDespacho): string[] {
  if (actividad === "OPS 6.1") {
    return [
      ...(datos.noDuca === "" ? ["DUCA registrada (OPS 4.4)"] : []),
      ...(datos.ducasEscaneadas.length === 0
        ? ["DUCA escaneada (DUA Simplificada o Definitiva)"]
        : []),
    ];
  }
  const requisito = REQUIERE[actividad];
  if (requisito == null || datos.despacho[requisito.actividad] != null) return [];
  // Lo que no aplica (directo a COMBEX) no se exige.
  return noAplica(requisito.actividad, datos) ? [] : [requisito.dato];
}

/** Piezas despachadas (6.7) contra las que hay en inventario (recibidas en 5.5). */
export function comparacionDespacho(
  actividad: ActividadDespacho,
  valores: Record<string, string>,
  datos: DatosDespacho,
): FilaComparacion[] {
  if (actividad !== "Bodega 6.7") return [];
  return [fila("Piezas", piezasEnBodega(datos), valores[CAMPOS_DESPACHO.despachadas] ?? "")];
}
