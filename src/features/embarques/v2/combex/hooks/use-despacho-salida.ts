"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import {
  useActualizarCoordinacionLegs,
  useCoordinacion,
  useCoordinacionLegs,
} from "@/features/coordinaciones";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import { ultimos } from "../../bodegas/hooks/use-despacho-bodega";
import { filasRutas, payloadRuta } from "../../instrucciones/lib/rutas";
import {
  insertarHistorico,
  useHistoricoCoordinacion,
  useReservaEmbarque,
} from "../../operaciones/hooks/use-reserva-embarque";
import { CAMPOS_GUIA_FINAL, ORIGEN_GUIA_FINAL } from "../../operaciones/lib/guia-final";
import { registroHistorico, registrosDeOrigen } from "../../operaciones/lib/reserva";
import { TIPO_FECHA_ATD, useFechasMovimiento } from "../../shared/hooks/use-fechas-movimiento";
import {
  ACTIVIDADES_SALIDA,
  type ActividadSalida,
  CAMBIO_VUELO,
  CAMPOS_SALIDA,
  type DatosSalida,
  ORIGEN_SALIDA,
} from "../lib/despacho-salida";

type JsonRecord = Record<string, unknown>;

const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor).trim();

const numero = (valor: unknown): number => {
  const n = Number(valor ?? 0);
  return Number.isFinite(n) ? n : 0;
};

function primero(...valores: unknown[]): string {
  return valores.map(texto).find((valor) => valor !== "") ?? "";
}

const numeroTexto = (valor: number): string => (valor > 0 ? String(valor) : "");

/**
 * Despacho y salida (CBX 10.1 a CBX 10.7, ver `lib/despacho-salida.ts`):
 * - `registro` / `registrosTab`: último registro de la actividad y de cada una
 *   de la tab en el histórico (`origen: "despacho-salida"`).
 * - `datos`: guías, carga, tramos (vuelo, ETD y ETA), reserva confirmada
 *   (OPS 2.3), peso oficial (OPS 9.1) y CCA (OPS 9.5), con las consultas de la
 *   reserva (React Query las comparte).
 * - `registrar`: guarda lo capturado en el histórico; antes, en CBX 10.1 la
 *   ATD como fecha de movimiento (158) y en CBX 10.3 el vuelo y la ETD en el
 *   tramo 1 y la ETA en el último. Un solo toast.
 */
export function useDespachoSalida(
  embarqueId: number | null,
  servicio: string,
  actividad: ActividadSalida,
) {
  const reserva = useReservaEmbarque(embarqueId, servicio);
  const historico = useHistoricoCoordinacion(embarqueId);
  const { filas, recargar } = historico;
  const fechasMov = useFechasMovimiento(embarqueId);
  const { guardar: guardarFechaMov } = fechasMov;

  // Mismas consultas que la reserva: para guardar el cambio de vuelo en los tramos.
  const { data: coordinacion } = useCoordinacion(embarqueId ?? undefined);
  const c = useMemo(() => (coordinacion ?? {}) as JsonRecord, [coordinacion]);
  const idLegs = numero(c.embarqueId);
  const { data: legsData, refetch: recargarLegs } = useCoordinacionLegs(
    idLegs > 0 ? idLegs : undefined,
    numero(c.centroId) || 16,
    numero(c.empresaId) || 1,
  );
  const legs = registros(legsData);
  const tramos = [...legs].sort((a, b) => numero(a.orden) - numero(b.orden));
  const primerTramo = tramos[0];
  const ultimoTramo = tramos.at(-1);

  const todos = useMemo(() => registrosDeOrigen(filas, ORIGEN_SALIDA, ACTIVIDADES_SALIDA), [filas]);
  const registro = todos.find((r) => r.actividad === actividad) ?? null;
  const registrosTab = useMemo(() => ultimos(todos), [todos]);

  const guiaFinal = useMemo(
    () => ultimos(registrosDeOrigen(filas, ORIGEN_GUIA_FINAL, ["OPS 9.1", "OPS 9.5"] as const)),
    [filas],
  );
  const { datos: r } = reserva;
  const datos: DatosSalida = {
    consolidado: servicio.trim().toUpperCase() === "CONSOLIDADO",
    hawb: r.hawb,
    mawb: r.mawb,
    destino: r.destino,
    piezas: guiaFinal["OPS 9.1"]?.valores[CAMPOS_GUIA_FINAL.cantidad] || numeroTexto(r.piezas),
    peso: guiaFinal["OPS 9.1"]?.valores[CAMPOS_GUIA_FINAL.pesoOficial] || numeroTexto(r.peso),
    vuelo: reserva.vuelo,
    etd: r.fechaSalida,
    eta: primero(ultimoTramo?.fechaLlegada, ultimoTramo?.fecha_llegada),
    reserva: reserva.validacion?.valores ?? null,
    cca: guiaFinal["OPS 9.5"]?.valores ?? null,
  };

  // Una acción = un toast: los tramos se actualizan en silencio.
  const { mutateAsync: actualizarTramo } = useActualizarCoordinacionLegs({
    meta: { silent: true },
  });

  /** CBX 10.3: vuelo y ETD al tramo 1; ETA al último (el mismo si hay uno). */
  const guardarCambioVuelo = useCallback(
    async (valores: Record<string, string>) => {
      const filasTramos = filasRutas(legs);
      const primera = filasTramos[0];
      const ultima = filasTramos.at(-1);
      if (primerTramo == null || primera?.id == null || ultimoTramo == null || ultima?.id == null) {
        throw new Error(
          "El embarque no tiene tramos: agregue la ruta en la carta de instrucciones.",
        );
      }
      const eta = valores[CAMPOS_SALIDA.eta] || null;
      const unSoloTramo = primera.id === ultima.id;
      const payload = {
        ...payloadRuta(
          { ...primera.valores, flightNumber: valores[CAMPOS_SALIDA.vuelo] ?? "" },
          { id: primera.id, guardado: primerTramo, orden: numero(primerTramo.orden) || 1 },
          c,
        ),
        fecha_salida: valores[CAMPOS_SALIDA.etd] || null,
        ...(unSoloTramo ? { fecha_llegada: eta } : {}),
      };
      exigirExitoDeMutacion(await actualizarTramo(payload), "Actualizar el tramo");
      if (!unSoloTramo) {
        const payloadUltimo = {
          ...payloadRuta(
            ultima.valores,
            { id: ultima.id, guardado: ultimoTramo, orden: numero(ultimoTramo.orden) || 1 },
            c,
          ),
          fecha_llegada: eta,
        };
        exigirExitoDeMutacion(await actualizarTramo(payloadUltimo), "Actualizar el último tramo");
      }
      await recargarLegs();
    },
    [legs, primerTramo, ultimoTramo, c, actualizarTramo, recargarLegs],
  );

  const mutacion = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      if (actividad === "CBX 10.1") {
        await guardarFechaMov(
          TIPO_FECHA_ATD,
          valores[CAMPOS_SALIDA.salidaReal] ?? "",
          "Salida confirmada (CBX 10.1)",
        );
      }
      if (actividad === CAMBIO_VUELO) await guardarCambioVuelo(valores);
      await insertarHistorico(registroHistorico(embarqueId, ORIGEN_SALIDA, { actividad, valores }));
      await recargar();
    },
    meta: { successMessage: "Despacho y salida registrado" },
  });
  const { mutateAsync } = mutacion;

  /** `true` si quedó registrado (el toast de error lo pone el QueryClient). */
  const registrar = useCallback(
    async (valores: Record<string, string>): Promise<boolean> => {
      try {
        await mutateAsync(valores);
        return true;
      } catch {
        return false;
      }
    },
    [mutateAsync],
  );

  return {
    registro,
    registrosTab,
    datos,
    conTramos: primerTramo != null,
    cargando: reserva.cargando || historico.cargando || fechasMov.cargando,
    registrar,
    registrando: mutacion.isPending,
  };
}
