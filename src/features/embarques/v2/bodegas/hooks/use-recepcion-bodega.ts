"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { monedas } from "@/features/catalogos";
import {
  useCoordinacionCargas,
  useCreateCoordinacionFechaMov,
  useFetchCoordinacionFechaMov,
  useUpdateCoordinacionFechaMov,
} from "@/features/coordinaciones";
import { useDatosCartaPrivada } from "@/features/embarques/components/cts-detalle/use-datos-carta-privada";
import { TIPO_FECHA_RECOLECCION } from "@/features/embarques/lib/constantes";
import {
  insertarHistorico,
  useHistoricoCoordinacion,
} from "../../operaciones/hooks/use-reserva-embarque";
import { registroHistorico, registrosDeOrigen } from "../../operaciones/lib/reserva";
import { cartaDesdeFuente } from "../../shared/lib/instrucciones/carta-real";
import {
  ACTIVIDADES_RECEPCION,
  type ActividadRecepcion,
  CAMPOS_RECEPCION,
  type CargaDeclarada,
  ORIGEN_RECEPCION,
  type RegistrosRecepcion,
} from "../lib/recepcion";

type JsonRecord = Record<string, unknown>;

/** Lista de la API leída como registros sueltos (los hooks de coordinaciones no traen tipos). */
const registros = (valor: unknown): readonly JsonRecord[] => (Array.isArray(valor) ? valor : []);

const texto = (valor: unknown): string =>
  valor === undefined || valor === null ? "" : String(valor).trim();

const numero = (valor: unknown): number => {
  const n = Number(valor ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** Fecha de recolección (tipo 266) entre las fechas de movimiento del embarque. */
function fechaRecoleccionMov(filas: readonly JsonRecord[]): JsonRecord | undefined {
  return filas.find(
    (f) => Number(f.id_tipo_fecha ?? f.id_fecha_tipo ?? f.ID_FECHA_TIPO) === TIPO_FECHA_RECOLECCION,
  );
}

/**
 * Recepción en bodega (OPS 5.1 a Bodega 5.18, ver `lib/recepcion.ts`):
 * - `registro` / `registrosTab`: último registro de la actividad y de cada una
 *   de la tab en el histórico (`origen: "recepcion-bodega"`).
 * - `registrar`: guarda lo capturado en el histórico; en OPS 5.1, también la
 *   Fecha de Recolección como fecha de movimiento (266). Un solo toast.
 * - `declarada`: piezas, peso y medidas de las cargas de la coordinación.
 * - `fechaRecoleccion`: la registrada (fecha de movimiento 266), para OPS 5.1 y 5.3.
 * Las consultas se comparten entre las actividades (React Query).
 */
export function useRecepcionBodega(embarqueId: number | null, actividad: ActividadRecepcion) {
  const historico = useHistoricoCoordinacion(embarqueId);
  const { data: cargasData, isLoading: cargandoCargas } = useCoordinacionCargas(
    embarqueId == null ? undefined : String(embarqueId),
  );
  const {
    data: fechasMovData = [],
    isLoading: cargandoFechas,
    refetch: recargarFechas,
  } = useFetchCoordinacionFechaMov({ embarque_id: embarqueId }, { enabled: embarqueId != null });
  const { data: listaMonedas = [], isLoading: cargandoMonedas } = monedas.useLista({
    es_operativa: true,
  });
  // Una acción = un toast: la fecha se guarda en silencio.
  const { mutateAsync: crearFecha } = useCreateCoordinacionFechaMov({ meta: { silent: true } });
  const { mutateAsync: actualizarFecha } = useUpdateCoordinacionFechaMov({
    meta: { silent: true },
  });
  const { recargar } = historico;

  const todos = useMemo(
    () => registrosDeOrigen(historico.filas, ORIGEN_RECEPCION, ACTIVIDADES_RECEPCION),
    [historico.filas],
  );
  const registro = todos.find((r) => r.actividad === actividad) ?? null;

  const registrosTab = useMemo<RegistrosRecepcion>(() => {
    const porActividad: RegistrosRecepcion = {};
    // Más reciente primero: el primero de cada actividad manda.
    for (const r of todos) {
      if (porActividad[r.actividad] == null) {
        porActividad[r.actividad] = { fecha: r.fecha, valores: r.valores };
      }
    }
    return porActividad;
  }, [todos]);

  const declarada = useMemo<CargaDeclarada>(() => {
    const cargas = registros(cargasData);
    const una = cargas.length === 1 ? cargas[0] : undefined;
    const medida = (valor: unknown) => (numero(valor) > 0 ? texto(valor) : "");
    return {
      piezas: cargas.reduce((total, carga) => total + numero(carga.bultos), 0),
      peso: cargas.reduce((total, carga) => total + numero(carga.peso), 0),
      largo: medida(una?.largo),
      ancho: medida(una?.ancho),
      alto: medida(una?.alto),
    };
  }, [cargasData]);

  const fechaMov = fechaRecoleccionMov(registros(fechasMovData));

  const opcionesMoneda = useMemo(
    () =>
      [
        ...new Set(
          listaMonedas
            .map((m) => (m.moneda_abreviatura || m.simbolo_moneda || m.nom_moneda).trim())
            .filter((valor) => valor !== ""),
        ),
      ].sort(),
    [listaMonedas],
  );

  const mutacion = useMutation({
    mutationFn: async (valores: Record<string, string>) => {
      if (embarqueId == null) throw new Error("No hay embarque seleccionado.");
      const fecha = valores[CAMPOS_RECEPCION.fechaRecoleccion] ?? "";
      if (actividad === "OPS 5.1" && fecha !== "") {
        const payload = {
          estado_cod: 1,
          fecha,
          id_tipo_fecha: TIPO_FECHA_RECOLECCION,
          observacion: "Orden de trabajo a Bodega (OPS 5.1)",
        };
        const idFecha = texto(
          fechaMov?.id_fecha_reg_embarque ??
            fechaMov?.ID_FECHA_REG_EMBARQUE ??
            fechaMov?.idFechaRegEmbarque,
        );
        if (idFecha === "") {
          await crearFecha({ embarqueId, ...payload });
        } else {
          await actualizarFecha({
            id_fecha_reg_embarque: idFecha,
            embarque_id: embarqueId,
            ...payload,
          });
        }
        await recargarFechas();
      }
      await insertarHistorico(
        registroHistorico(embarqueId, ORIGEN_RECEPCION, { actividad, valores }),
      );
      await recargar();
    },
    meta: { successMessage: "Recepción en bodega registrada" },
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
    declarada,
    fechaRecoleccion: texto(fechaMov?.fecha),
    opcionesMoneda,
    cargando: historico.cargando || cargandoCargas || cargandoFechas || cargandoMonedas,
    registrar,
    registrando: mutacion.isPending,
  };
}

/**
 * Datos de la carta para la orden de trabajo (OPS 5.1): la dirección de
 * recolección del shipper y la fecha de recolección de la carta (si aún no hay
 * fecha de movimiento). Misma fuente que Información.
 */
export function useCartaRecoleccion(embarqueId: number) {
  const fuente = useDatosCartaPrivada({ embarqueId });
  const carta = useMemo(
    () => (fuente.seccionesLoading ? null : cartaDesdeFuente(fuente, undefined)),
    [fuente],
  );
  return {
    direccion: texto(carta?.guardados.shipper?.direccion_recoleccion),
    fechaRecoleccion: texto(carta?.guardados.fechas?.fecha_recoleccion),
    cargando: carta == null,
  };
}
