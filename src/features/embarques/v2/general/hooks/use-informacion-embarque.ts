"use client";

import { useMemo } from "react";
import { useCoordinacionLegs, useFetchCoordinacionFechaMov } from "@/features/coordinaciones";
import { useDatosCartaPrivada } from "@/features/embarques/components/cts-detalle/use-datos-carta-privada";
import {
  TIPO_FECHA_ENTREGA_COMBEX,
  TIPO_FECHA_RECOLECCION,
} from "@/features/embarques/lib/constantes";
import { formatearFecha, formatearFechaHora, quitarZonaHoraria } from "@/shared/lib/date";
import { filasRutas } from "../../instrucciones/lib/rutas";
import type { FuenteCatalogos } from "../../shared/components/instrucciones/catalogos-carta";
import { TIPO_FECHA_ATA, TIPO_FECHA_ATD } from "../../shared/hooks/use-fechas-movimiento";
import { areasDe } from "../../shared/lib/instrucciones/areas";
import { type CartaReal, cartaDesdeFuente } from "../../shared/lib/instrucciones/carta-real";
import type { ValoresEmbarque } from "../../shared/lib/tipos";

type JsonRecord = Record<string, unknown>;

const AREA_PRODUCTO = areasDe("operador").find((area) => area.id === "producto");

/** Lista de la API leída como registros sueltos (los hooks de coordinaciones no traen tipos). */
const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor);

/** Primer valor no vacío, como texto. */
function primero(...valores: unknown[]): string {
  return valores.map(texto).find((valor) => valor !== "") ?? "";
}

/** Fecha guardada en hora local (sin la zona que agregue el back), como la muestra el módulo actual. */
const fechaHora = (valor: string): string =>
  valor === "" ? "" : formatearFechaHora(quitarZonaHoraria(valor));
const fecha = (valor: string): string =>
  valor === "" ? "" : formatearFecha(quitarZonaHoraria(valor));

/** Fecha de movimiento de la coordinación (`lista-coordinacion-fecha-mov`) por tipo. */
function fechaMov(fechasMov: readonly JsonRecord[], tipo: number): string {
  const registro = fechasMov.find((f) => Number(f.id_tipo_fecha ?? f.id_fecha_tipo) === tipo);
  return primero(registro?.fecha);
}

/** Tramos ordenados (`orden`), como `filasRutas`. */
const ordenados = (legs: readonly JsonRecord[]): JsonRecord[] =>
  [...legs].sort((a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0));

/**
 * Información real del embarque seleccionado (tab Información de la vista
 * general). Mismas fuentes que la carta de instrucciones del operador y el
 * detalle CTS del módulo actual:
 *
 * - `carta`: Shipper, Consignatario, Notificación, Facturación, Detalles y
 *   Producto de la carta guardada (`useDatosCartaPrivada` → `cartaDesdeFuente`),
 *   con ids de catálogo: los nombres los resuelve `CatalogosCarta` en la tab.
 * - `rutas`: tramos de la coordinación (`useCoordinacionLegs`, como
 *   `RutasSection`) con los nombres que trae cada registro.
 * - `fechas`: Fecha Inicio (lista de coordinaciones), recolección y entrega
 *   COMBEX (fechas de movimiento 266 y 324; la recolección, si aún no se
 *   registró, la de la carta), ETD (salida del primer tramo), ETA (llegada del
 *   último), ATD y ATA (fechas de movimiento 158 y 160, CBX 10.1 y CBX 12.1).
 *   Las que solo registra el Excel de procesos quedan vacías.
 */
export function useInformacionEmbarque(embarqueId: number | null, fechaInicio: string) {
  const fuente = useDatosCartaPrivada({ embarqueId });

  const carta = useMemo<CartaReal | null>(
    () => (fuente.seccionesLoading ? null : cartaDesdeFuente(fuente, AREA_PRODUCTO)),
    [fuente],
  );

  const coordinacion = (fuente.embarqueData ?? {}) as JsonRecord;
  const idEmbarque = (coordinacion.embarqueId ?? null) as number | null;
  const { data: legs = [], isLoading: cargandoRutas } = useCoordinacionLegs(
    idEmbarque ?? undefined,
    (coordinacion.centroId ?? 16) as number,
    (coordinacion.empresaId ?? 1) as number,
  );
  const { data: fechasMovData = [] } = useFetchCoordinacionFechaMov(
    { embarque_id: embarqueId },
    { enabled: Boolean(embarqueId) },
  );

  const rutas = useMemo<readonly ValoresEmbarque[]>(
    () =>
      filasRutas(registros(legs)).map(({ valores, nombres }) =>
        Object.fromEntries(
          Object.entries(valores).map(([clave, valor]) => [clave, nombres[clave] || valor]),
        ),
      ),
    [legs],
  );

  const fechas = useMemo<ValoresEmbarque>(() => {
    const tramos = ordenados(registros(legs));
    const fechasMov = registros(fechasMovData);
    return {
      fechaInicio: fechaHora(fechaInicio),
      fecha_recoleccion: fechaHora(
        fechaMov(fechasMov, TIPO_FECHA_RECOLECCION) ||
          texto(carta?.guardados.fechas?.fecha_recoleccion),
      ),
      fecha_entrega_combex: fecha(fechaMov(fechasMov, TIPO_FECHA_ENTREGA_COMBEX)),
      fecha_salida: fecha(primero(tramos[0]?.fechaSalida, tramos[0]?.fecha_salida)),
      fecha_salida_real: fechaHora(fechaMov(fechasMov, TIPO_FECHA_ATD)),
      fecha_llegada: fecha(primero(tramos.at(-1)?.fechaLlegada, tramos.at(-1)?.fecha_llegada)),
      fecha_llegada_real: fechaHora(fechaMov(fechasMov, TIPO_FECHA_ATA)),
    };
  }, [legs, fechasMovData, fechaInicio, carta]);

  const {
    entidadIdCliente,
    entidadIdClienteFacturacion,
    contactoIdCliente,
    catalogos,
    entidadesPublicas,
  } = fuente;
  const fuenteCatalogos = useMemo<FuenteCatalogos>(
    () => ({
      apiMode: "private",
      tokenReady: true,
      entidadIdCliente,
      entidadIdFacturacion: entidadIdClienteFacturacion,
      contactoIdFacturacion: contactoIdCliente,
      catalogos,
      transporte: carta?.carta.transporte,
      modificadosEntidad: {
        shipper: entidadesPublicas.exportador._modificados,
        consignatario: entidadesPublicas.consignatario._modificados,
      },
    }),
    [
      carta?.carta.transporte,
      entidadIdCliente,
      entidadIdClienteFacturacion,
      contactoIdCliente,
      catalogos,
      entidadesPublicas,
    ],
  );

  return {
    carta,
    rutas,
    fechas,
    /** Para `ProveedorCatalogos` (nombres de los ids de la carta). */
    fuenteCatalogos,
    cargando: carta == null || (idEmbarque != null && cargandoRutas),
  };
}

export type InformacionReal = ReturnType<typeof useInformacionEmbarque>;
