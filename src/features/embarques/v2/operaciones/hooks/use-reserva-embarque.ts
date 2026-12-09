"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import {
  useActualizarCoordinacionLegs,
  useCoordinacion,
  useCoordinacionCargas,
  useCoordinacionLegs,
} from "@/features/coordinaciones";
import { http } from "@/shared/api/client";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import { CLAVE_TRAMOS_EMBARQUES } from "../../general/hooks/use-tramos-embarques";
import { filasRutas, payloadRuta } from "../../instrucciones/lib/rutas";
import {
  type ActividadReserva,
  CAMPOS_VALIDACION,
  type DatosReserva,
  registroHistoricoReserva,
  registrosReserva,
  ultimoRegistro,
} from "../lib/reserva";
import { useGuiasEmbarque } from "./use-guias-embarque";

type JsonRecord = Record<string, unknown>;

const ENDPOINTS = {
  lista: "/api/appweb/lista-historico-coordinacion",
  insertar: "/api/appweb/insertar-historico-coordinacion",
} as const;

/** Lista de la API leída como registros sueltos (los hooks de coordinaciones no traen tipos). */
const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor).trim();

const numero = (valor: unknown): number => {
  const n = Number(valor ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** Primer valor no vacío, como texto. */
function primero(...valores: unknown[]): string {
  return valores.map(texto).find((valor) => valor !== "") ?? "";
}

/** Filas de la respuesta (`{ data: { data: [...] } }` o `{ data: [...] }`). */
function filasDe(respuesta: unknown): unknown[] {
  const externo = (respuesta as { data?: unknown } | null)?.data;
  const interno = (externo as { data?: unknown } | null)?.data;
  if (Array.isArray(interno)) return interno;
  return Array.isArray(externo) ? externo : [];
}

/**
 * Histórico de la coordinación: misma consulta (y clave) que la bitácora de
 * Instrucciones (`use-bitacora-operador.ts`). Cada actividad conectada lee
 * solo sus registros (por `origen`).
 */
export function useHistoricoCoordinacion(embarqueId: number | null) {
  const consulta = useQuery({
    queryKey: ["historico-coordinacion", embarqueId],
    queryFn: () => http.get<unknown>(ENDPOINTS.lista, { params: { embarque_id: embarqueId } }),
    enabled: embarqueId != null,
  });
  const filas = useMemo(() => filasDe(consulta.data), [consulta.data]);
  return {
    filas,
    cargando: embarqueId != null && consulta.isLoading,
    recargar: consulta.refetch,
  };
}

/** Registra en el histórico (`insertar-historico-coordinacion`); falla si el back no confirma. */
export async function insertarHistorico(cuerpo: Record<string, unknown>): Promise<void> {
  const respuesta = await http.post<unknown>(ENDPOINTS.insertar, cuerpo);
  exigirExitoDeMutacion(respuesta, "Registrar en el histórico");
}

/** Registros de la reserva en el histórico. Lo usan OPS 2.1, OPS 2.3 e Información (reserva confirmada). */
export function useRegistrosReserva(embarqueId: number | null) {
  const historico = useHistoricoCoordinacion(embarqueId);
  const lista = useMemo(() => registrosReserva(historico.filas), [historico.filas]);
  return {
    solicitud: ultimoRegistro(lista, "OPS 2.1"),
    validacion: ultimoRegistro(lista, "OPS 2.3"),
    cargando: historico.cargando,
    recargar: historico.recargar,
  };
}

/** Medidas de las cargas: una línea por carga con medidas («bultos = L x A x H»). */
function medidasDe(cargas: readonly JsonRecord[]): string {
  return cargas
    .filter((carga) => numero(carga.largo) + numero(carga.ancho) + numero(carga.alto) > 0)
    .map(
      (carga) =>
        `${numero(carga.bultos)} = ${numero(carga.largo)} x ${numero(carga.ancho)} x ${numero(carga.alto)}`,
    )
    .join("\n");
}

/** Valores únicos no vacíos, separados por coma. */
const unicos = (valores: readonly string[]): string =>
  [...new Set(valores.filter((valor) => valor !== ""))].join(", ");

/**
 * Reserva aérea del embarque (OPS 2.1 y OPS 2.3, ver `lib/reserva.ts`):
 * - `datos`: coordinación, cargas, tramos y guías reales (mismas consultas que
 *   el draft de la guía, React Query las comparte) para prellenar la solicitud.
 * - `registrarSolicitud`: registra la solicitud en el histórico.
 * - `validar`: vuelo y fecha de salida al tramo 1 y booking / condiciones al
 *   histórico. Un solo toast por acción.
 */
export function useReservaEmbarque(embarqueId: number | null, servicio: string) {
  const { data: coordinacion, isLoading: cargandoCoordinacion } = useCoordinacion(
    embarqueId ?? undefined,
  );
  const c = useMemo(() => (coordinacion ?? {}) as JsonRecord, [coordinacion]);
  const { data: cargasData, isLoading: cargandoCargas } = useCoordinacionCargas(
    embarqueId == null ? undefined : String(embarqueId),
  );
  const idLegs = numero(c.embarqueId);
  const {
    data: legsData,
    isLoading: cargandoLegs,
    refetch: recargarLegs,
  } = useCoordinacionLegs(
    idLegs > 0 ? idLegs : undefined,
    numero(c.centroId) || 16,
    numero(c.empresaId) || 1,
  );
  const guias = useGuiasEmbarque(embarqueId);
  const historico = useRegistrosReserva(embarqueId);
  const { recargar: recargarHistorico } = historico;

  const legs = registros(legsData);
  const tramos = [...legs].sort((a, b) => numero(a.orden) - numero(b.orden));
  const primerTramo = tramos[0];
  const ultimoTramo = tramos.at(-1);
  const cargas = registros(cargasData);
  const unaCarga = cargas.length === 1 ? cargas[0] : undefined;

  const datos: DatosReserva = {
    servicio,
    hawb: guias.hawb,
    mawb: guias.mawb,
    shipper: texto(c.entidadShipperNombre),
    consignatario: texto(c.entidadConsignatarioNombre),
    aerolinea: texto(primerTramo?.entidadNombreProv),
    origen: primero(primerTramo?.puntoenlaceNombreOrigen, c.puntoEnlaceOrigen),
    // Como el draft: destino del último tramo; sin tramos, el de la coordinación.
    destino: primero(ultimoTramo?.puntoenlaceNombreDestino, c.puntoEnlaceDestino),
    fechaSalida: primero(primerTramo?.fechaSalida, primerTramo?.fecha_salida),
    piezas: cargas.reduce((total, carga) => total + numero(carga.bultos), 0),
    peso: cargas.reduce((total, carga) => total + numero(carga.peso), 0),
    descripcion: unicos(cargas.map((carga) => primero(carga.descripcionCarga, carga.descripcion))),
    partida: unicos(cargas.map((carga) => texto(carga.partidaArancelaria))),
    medidas: medidasDe(cargas),
    largo: numero(unaCarga?.largo) > 0 ? texto(unaCarga?.largo) : "",
    ancho: numero(unaCarga?.ancho) > 0 ? texto(unaCarga?.ancho) : "",
    alto: numero(unaCarga?.alto) > 0 ? texto(unaCarga?.alto) : "",
  };

  const registrar = useCallback(
    async (registro: {
      actividad: ActividadReserva;
      formato?: string;
      valores: Record<string, string>;
    }) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      await insertarHistorico(registroHistoricoReserva(embarqueId, registro));
      await recargarHistorico();
    },
    [embarqueId, recargarHistorico],
  );

  const solicitud = useMutation({
    mutationFn: (registro: { formato: string; valores: Record<string, string> }) =>
      registrar({ actividad: "OPS 2.1", ...registro }),
    meta: { successMessage: "Solicitud de reserva registrada" },
  });

  // Una acción = un toast: el tramo se actualiza en silencio.
  const { mutateAsync: actualizarTramo } = useActualizarCoordinacionLegs({
    meta: { silent: true },
  });
  const queryClient = useQueryClient();
  const validacion = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      const fila = filasRutas(legs)[0];
      if (primerTramo == null || fila?.id == null) {
        throw new Error(
          "El embarque no tiene tramos: agregue la ruta en la carta de instrucciones.",
        );
      }
      const payload = {
        ...payloadRuta(
          { ...fila.valores, flightNumber: valores[CAMPOS_VALIDACION.vuelo] ?? "" },
          { id: fila.id, guardado: primerTramo, orden: numero(primerTramo.orden) || 1 },
          c,
        ),
        fecha_salida: valores[CAMPOS_VALIDACION.fecha] || null,
      };
      const respuesta: unknown = await actualizarTramo(payload);
      exigirExitoDeMutacion(respuesta, "Actualizar el tramo");
      await recargarLegs();
      // ETD y vuelo de la tabla y el resumen de la vista general.
      void queryClient.invalidateQueries({ queryKey: CLAVE_TRAMOS_EMBARQUES });
      await registrar({ actividad: "OPS 2.3", valores });
    },
    meta: { successMessage: "Reserva validada" },
  });

  const { mutateAsync: registrarSolicitudAsync } = solicitud;
  const { mutateAsync: validarAsync } = validacion;

  /** `true` si quedó registrada (el toast de error lo pone el QueryClient). */
  const registrarSolicitud = useCallback(
    async (formato: string, valores: Record<string, string>): Promise<boolean> => {
      try {
        await registrarSolicitudAsync({ formato, valores });
        return true;
      } catch {
        return false;
      }
    },
    [registrarSolicitudAsync],
  );

  /** `true` si quedó validada (el toast de error lo pone el QueryClient). */
  const validar = useCallback(
    async (valores: Record<string, string>): Promise<boolean> => {
      try {
        await validarAsync(valores);
        return true;
      } catch {
        return false;
      }
    },
    [validarAsync],
  );

  return {
    datos,
    /** Vuelo del tramo 1 (lo que ya trae la ruta de la carta). */
    vuelo: primero(primerTramo?.flightNumber, primerTramo?.flight_number),
    conTramos: primerTramo != null,
    solicitud: historico.solicitud,
    validacion: historico.validacion,
    cargando:
      embarqueId != null &&
      (cargandoCoordinacion ||
        cargandoCargas ||
        (idLegs > 0 && cargandoLegs) ||
        guias.cargando ||
        historico.cargando),
    registrarSolicitud,
    registrando: solicitud.isPending,
    validar,
    validando: validacion.isPending,
  };
}
