"use client";

import React from "react";
import { useActualizarMetodo, useInsertarMetodo } from "@/features/pricing/shared";
import { useContextoOperativoStore } from "@/features/shell";
import { Loader } from "@/shared/components/ui/loader";
import { useActualizarServicio, useInsertarTarifa, useReplicarServicio } from "../api/servicios";
import type { FilaServicioMetodo } from "../api/types-api";
import { useCatalogosTarifas } from "../hooks/use-catalogos-tarifas";
import { PermisosTarifasProvider } from "../hooks/use-permisos-tarifas";
import type { TarifaSubmitPayload } from "./formulario-tarifa";
import { TarifasTabs } from "./tab-tarifas";
import { TarifasTable } from "./tarifas-table";

export function CreacionTarifa() {
  const [tarifaSeleccionada, setTarifaSeleccionada] = React.useState<FilaServicioMetodo | null>(
    null,
  );

  const [accion, setAccion] = React.useState<"ingreso" | "edicion" | "lectura" | "filtro">(
    "edicion",
  );

  const [filtros, setFiltros] = React.useState<Partial<FilaServicioMetodo>>({});

  const [copiando, setCopiando] = React.useState(false);

  const ref = React.useRef<HTMLDivElement>(null);

  const insertarTarifa = useInsertarTarifa();
  const actualizarServicio = useActualizarServicio();
  const anularServicio = useActualizarServicio({ meta: { successMessage: "Tarifa anulada" } });
  const replicarServicio = useReplicarServicio();

  // Editar tarifa = servicio + método: el mensaje lo pone el método (un solo toast).
  // insertarMetodo solo se usa para reparar servicios antiguos que quedaron sin método.
  const insertarMetodo = useInsertarMetodo({ meta: { successMessage: "Tarifa creada" } });
  const actualizarMetodo = useActualizarMetodo({ meta: { successMessage: "Tarifa actualizada" } });

  const { refetchServicios, refetchMetodos } = useCatalogosTarifas();

  const centroCostoActual = useContextoOperativoStore((state) => state.currentCentroCosto);
  const empresaActual = useContextoOperativoStore((state) => state.currentEmpresa);
  const paisActual = useContextoOperativoStore((state) => state.currentPais);

  const ctx = React.useMemo(
    () => ({ empresaId: empresaActual, centroCostoId: centroCostoActual, paisId: paisActual }),
    [empresaActual, centroCostoActual, paisActual],
  );

  const filtrosIniciales = React.useMemo(
    () => ({
      cod_empresa: ctx?.empresaId?.cod_empresa ?? null,
      cod_cc: ctx?.centroCostoId?.cod_cc ?? null,
    }),
    [ctx?.empresaId?.cod_empresa, ctx?.centroCostoId?.cod_cc],
  );

  // Si cambia la empresa o el centro de costo del contexto, el filtro vuelve a los del contexto.
  const claveContexto = `${filtrosIniciales.cod_empresa ?? ""}|${filtrosIniciales.cod_cc ?? ""}`;
  const [claveContextoAplicada, setClaveContextoAplicada] = React.useState(claveContexto);

  if (claveContextoAplicada !== claveContexto) {
    setClaveContextoAplicada(claveContexto);
    setFiltros({});
  }

  const handleGuardarTarifa = React.useCallback(
    async ({ values, servicio, metodo, anular }: TarifaSubmitPayload) => {
      /*
       * =====================================================
       * ANULAR
       * =====================================================
       *
       * Igual al código anterior:
       * servicio cambia a anulado.
       */
      if (anular) {
        await Promise.all([anularServicio.mutateAsync({ ...servicio, cod_estado: 4 })]);

        await Promise.all([refetchServicios()]);

        setTarifaSeleccionada(null);

        return;
      }

      /*
       * =====================================================
       * INGRESO
       * =====================================================
       *
       * 1. Insertar servicio y método juntos (una sola transacción en el back:
       *    si falla cualquiera no se guarda ninguno y se muestra el error).
       * 2. Reconsultar para mostrar la tarifa creada.
       * 3. Pasar el formulario a edición.
       */
      if (accion === "ingreso") {
        const { codServicio, codMetodo } = await insertarTarifa.mutateAsync({ servicio, metodo });

        const [serviciosResult, metodosResult] = await Promise.all([
          refetchServicios(),
          refetchMetodos(),
        ]);

        const servicioCreado = serviciosResult.data?.find(
          (item) => String(item.cod_servicio) === String(codServicio),
        );

        const metodoCreado = metodosResult.data?.find(
          (item) => String(item.cod_metodo) === String(codMetodo),
        );

        setTarifaSeleccionada({
          ...values,
          ...servicioCreado,
          ...metodoCreado,
          cod_servicio: codServicio,
          cod_metodo: codMetodo,
        } as FilaServicioMetodo);

        setAccion("edicion");

        return;
      }

      /*
       * =====================================================
       * EDICIÓN
       * =====================================================
       *
       * Igual al código anterior:
       * servicio y método se actualizan en paralelo.
       */
      if (accion === "edicion") {
        /*
         * Servicio sin método (p. ej. un alta anterior que creó el servicio pero no el
         * método): se crea el método en lugar de actualizarlo. Antes se mandaba
         * cod_metodo = null y el back fallaba con "Error converting data type nvarchar
         * to numeric" (WHERE METODO_ID = 'null').
         */
        const sinMetodo = metodo.cod_metodo == null || metodo.cod_metodo === "";
        const codServicio = metodo.cod_servicio ?? servicio.cod_servicio ?? values.cod_servicio;

        await Promise.all([
          actualizarServicio.mutateAsync(servicio),
          sinMetodo
            ? insertarMetodo.mutateAsync({ ...metodo, cod_servicio: codServicio })
            : actualizarMetodo.mutateAsync(metodo),
        ]);

        const [, metodosResult] = await Promise.all([refetchServicios(), refetchMetodos()]);

        const metodoCreado = sinMetodo
          ? metodosResult.data?.find((item) => String(item.cod_servicio) === String(codServicio))
          : undefined;

        setTarifaSeleccionada((prev) => {
          if (!prev) return prev;

          return {
            ...prev,
            ...values,
            ...servicio,
            ...metodo,
            ...metodoCreado,
          } as FilaServicioMetodo;
        });
      }
    },
    [
      accion,
      insertarTarifa,
      insertarMetodo,
      actualizarServicio,
      anularServicio,
      actualizarMetodo,
      refetchServicios,
      refetchMetodos,
    ],
  );

  const handleCopiarTarifa = React.useCallback(
    async (values: Partial<FilaServicioMetodo>, fechaInicio: Date, fechaFinal: Date | null) => {
      if (values.cod_servicio == null || values.cod_metodo == null) return;

      setCopiando(true);
      setTarifaSeleccionada(null);
      const resultado = await replicarServicio.mutateAsync({
        cod_servicio: values.cod_servicio,
        cod_metodo: values.cod_metodo,
        fecha_inicial: fechaInicio,
        fecha_final: fechaFinal,
      });

      const [serviciosResult, metodosResult] = await Promise.all([
        refetchServicios(),
        refetchMetodos(),
      ]);

      const servicioCopiado = serviciosResult.data?.find(
        (item) => String(item.cod_servicio) === String(resultado.codServicio),
      );

      const metodoCopiado = metodosResult.data?.find(
        (item) => String(item.cod_metodo) === String(resultado.codMetodo),
      );

      setTarifaSeleccionada({
        ...servicioCopiado,
        ...metodoCopiado,
      } as FilaServicioMetodo);

      setAccion("edicion");
      setCopiando(false);
    },
    [replicarServicio, refetchServicios, refetchMetodos],
  );

  const guardando = React.useMemo(
    () =>
      insertarTarifa.isPending ||
      insertarMetodo.isPending ||
      actualizarServicio.isPending ||
      anularServicio.isPending ||
      actualizarMetodo.isPending ||
      replicarServicio.isPending,
    [
      insertarTarifa.isPending,
      insertarMetodo.isPending,
      actualizarServicio.isPending,
      anularServicio.isPending,
      actualizarMetodo.isPending,
      replicarServicio.isPending,
    ],
  );

  React.useEffect(() => {
    if (!tarifaSeleccionada) return;

    setTimeout(
      () =>
        ref.current?.scrollIntoView({
          behavior: "smooth",
          inline: "nearest",
        }),
      777,
    );
  }, [tarifaSeleccionada]);

  return (
    <PermisosTarifasProvider>
      <div className="space-y-4">
        <div className="rounded-lg border bg-card p-4 shadow-sm">
          <TarifasTable
            setAccion={setAccion}
            setTarifaSeleccionada={setTarifaSeleccionada}
            setFiltros={setFiltros}
            filtros={filtros}
            filtrosIniciales={filtrosIniciales}
            editarRegistro={handleGuardarTarifa}
          />
        </div>

        {tarifaSeleccionada && (
          <div className="grid grid-cols-2 gap-2 border border-accent p-2 rounded-md mt-5 shadow-xl bg-card">
            <p>
              <span className="font-bold text-xl">
                [{" "}
                <span className="font-normal text-base">
                  {tarifaSeleccionada.cod_servicio ?? "0"}
                </span>{" "}
                ]
              </span>
              &nbsp;&nbsp;
              <span className="font-arial">SERVICIO</span>{" "}
              {accion === "ingreso" ? "Nuevo" : (tarifaSeleccionada.nombre ?? "")}
            </p>

            <div className="gap-2 justify-end items-center">
              <p className="text-right text-sm text-primary">Modo {accion}</p>
              <p className="text-right text-sm">
                <span className="text-primary">Última modificación por: </span>
                {tarifaSeleccionada.ultimoUsuario ?? ""}
              </p>
            </div>
          </div>
        )}
        {/* <pre>{JSON.stringify(tarifaSeleccionada, null, 2)}</pre> */}

        {tarifaSeleccionada && (
          <div
            className="rounded-lg border bg-card p-4 shadow-sm"
            key={`${tarifaSeleccionada.cod_servicio ?? 0}-${tarifaSeleccionada.cod_metodo ?? 0}-${accion}`}
            ref={ref}
          >
            <TarifasTabs
              defaultValues={tarifaSeleccionada}
              tipoFormulario={accion}
              onGuardarTarifa={handleGuardarTarifa}
              onCopiarTarifa={handleCopiarTarifa}
              guardando={guardando}
            />
          </div>
        )}
        {copiando && <Loader texto="Copiando la Tarifa" />}
      </div>
    </PermisosTarifasProvider>
  );
}
