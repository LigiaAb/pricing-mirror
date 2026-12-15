"use client";

import { History } from "lucide-react";
import type * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BannerInformativo } from "@/shared/components/banner-informativo";
import { Button } from "@/shared/components/ui/button";
import { Tabs, TabsContent } from "@/shared/components/ui/tabs";
import { TooltipProvider } from "@/shared/components/ui/tooltip";
import { areasVisibles } from "../../lib/instrucciones/areas";
import { bitacoraDe, type EntradaBitacora, VE_BITACORA } from "../../lib/instrucciones/bitacora";
import {
  AREAS_CARTA_REAL,
  AREAS_NO_BLOQUEAN_COORDINACION,
  type CartaReal,
  clavesModificadas,
  type GuardadoArea,
} from "../../lib/instrucciones/carta-real";
import {
  CARTA_MAQUETA,
  DOCUMENTOS_MAQUETA,
  FILAS_MAQUETA,
  REGISTROS_MAQUETA,
  type RegistroHistorial,
  VALORES_MAQUETA,
} from "../../lib/instrucciones/datos-maqueta";
import { type DocumentosSubidos, estadoDocumentos } from "../../lib/instrucciones/documentos";
import { estadoArea, type ResultadoEstado, type ValoresArea } from "../../lib/instrucciones/estado";
import type {
  ActorInstrucciones,
  AreaInstruccion,
  CatalogosArea,
  IdAreaInstruccion,
} from "../../lib/instrucciones/tipos";
import { SEPARADOR_CASILLAS } from "../campos";
import { EncabezadoPaso } from "../utils";
import { AreaRegistro, type RegistroReal } from "./area-registro";
import { BitacoraSheet, type FiltroBitacora } from "./bitacora-sheet";
import { type AccionesDocumentos, DocumentosArea } from "./documentos-area";
import { EncabezadoInstrucciones } from "./encabezado-instrucciones";
import { FormularioArea } from "./formulario-area";
import { LeyendaEstados, StepperMovil, TabsAreas } from "./stepper-instrucciones";
import { TablaFilasArea } from "./tabla-filas-area";

/* ==========================================================================
 * VISTA DE LA CARTA DE INSTRUCCIONES (MAQUETA)
 *
 * La misma para el cliente y el operador: cada uno ve sus áreas
 * (`areasVisibles`: Fechas solo con gasto de recolección) y pasa sus botones de acción. Mismo diseño que las tabs
 * del tracking (`TabsEmbarque`): tabs laterales en web y el área activa con
 * `EncabezadoPaso`. El estado de la carta solo lo ve el operador. Los campos de
 * cada área y su «Guardar» los dibuja `FormularioArea`; para cambiar de área
 * están las tabs (web) y las flechas del paso (celular).
 *
 * Aquí viven los valores de todas las áreas, su modo «Nuevo» y las filas de
 * las áreas de filas (Producto, `TablaFilasArea`): sobreviven al cambio de tab
 * y dan el estado de cada tab (`estadoArea`: completa, sin guardar, faltan
 * campos o aún es Pre-Cliente), como el stepper del módulo actual. Lo guardado
 * = la carta real (`datos`, #385: `carta-real.ts`) en las áreas que ya se
 * guardan, y datos de ejemplo (`VALORES_MAQUETA`, `FILAS_MAQUETA`) en las demás
 * o sin `datos` (vista del cliente). Con `onGuardar`, el «Guardar» de cada área
 * guarda en la carta; en Producto, las filas que se agregan, editan o eliminan
 * quedan en una lista temporal hasta el «Guardar» de su tabla. Documentos lo dibuja
 * `DocumentosArea` (los de CROPA, según lo marcado en Detalles; con `documentos`,
 * los del servidor, y entonces cuentan para «Completar»); Seguimiento,
 * `AreaRegistro` (formulario e historial: con `registro`, los del servidor; sin él,
 * `REGISTROS_MAQUETA`). La bitácora
 * (`BitacoraSheet`, solo el operador) se abre desde el encabezado (toda la carta)
 * o desde cada área.
 * ========================================================================== */

type PorArea<T> = Partial<Record<IdAreaInstruccion, T>>;

/** Props del componente que da los catálogos de un área (`ConCatalogos`). */
export type PropsConCatalogos = {
  area: AreaInstruccion;
  /** Valores en pantalla del área (Producto: los de la carta; el diálogo usa los mismos catálogos). */
  valores: ValoresArea;
  children: (catalogos: CatalogosArea | undefined) => React.ReactNode;
  /**
   * Llena campos vacíos del área al cargar (Shipper con su entidad, como el módulo
   * actual); lo llenado cuenta como guardado. Referencia estable.
   */
  rellenar?: ((area: IdAreaInstruccion, parche: ValoresArea) => void) | undefined;
  /** Valores en pantalla de todas las áreas (Facturación lee el shipper elegido). */
  valoresCarta?: PorArea<ValoresArea> | undefined;
};

export function VistaInstrucciones({
  actor,
  acciones,
  contenido = {},
  datos,
  onGuardar,
  guardando = false,
  ConCatalogos,
  documentos,
  registro,
  bitacora,
}: {
  actor: ActorInstrucciones;
  /**
   * Botones del encabezado. Como función recibe las áreas reales que aún no
   * están completas (`pendientes`, títulos): «Completar» del cliente.
   */
  acciones: React.ReactNode | ((carta: { pendientes: readonly string[] }) => React.ReactNode);
  /**
   * Contenido propio de un área en lugar de sus campos (ej. tablas de Gastos y
   * Rutas del operador). Lo pasa cada vista: `shared` no importa de ellas.
   */
  contenido?: Partial<Record<IdAreaInstruccion, React.ReactNode>>;
  /** Carta guardada (#385). Sin ella, datos de ejemplo. Se lee al montar: montar con la carta ya cargada. */
  datos?: CartaReal | undefined;
  /**
   * Guarda un área en la carta. Sin él, «Guardar» deshabilitado (maqueta). Puede
   * devolver los valores con lo que asignó el servidor (ej. el id del contacto
   * nuevo registrado en el maestro, #471): reemplazan los de pantalla.
   */
  onGuardar?: ((guardado: GuardadoArea) => Promise<ValoresArea | undefined>) | undefined;
  guardando?: boolean | undefined;
  /**
   * Da los catálogos del área activa (opciones, llenado automático y CW) a sus
   * campos (#385). Es un componente para que pueda consultar según los valores
   * en pantalla (ej. departamentos del país elegido). Sin él, maqueta.
   */
  ConCatalogos?: React.ComponentType<PropsConCatalogos> | undefined;
  /** Documentos en servidor y sus acciones (#385). Sin ellos, datos de ejemplo. */
  documentos?: { subidos: DocumentosSubidos; acciones: AccionesDocumentos } | undefined;
  /** Seguimiento real (área de registro, #385). Sin él, historial de ejemplo. */
  registro?: RegistroReal | undefined;
  /** Bitácora real (histórico de la coordinación, #385). Sin ella, de ejemplo. */
  bitacora?: readonly EntradaBitacora[] | undefined;
}) {
  const carta = datos?.carta ?? CARTA_MAQUETA;
  const subidos = documentos?.subidos ?? DOCUMENTOS_MAQUETA;
  /** Dibuja el área con sus catálogos, si la vista los da. */
  const conCatalogos = (
    area: AreaInstruccion,
    dibujar: (catalogos: CatalogosArea | undefined) => React.ReactNode,
  ) =>
    ConCatalogos ? (
      <ConCatalogos
        area={area}
        valores={valores[area.id] ?? {}}
        rellenar={rellenar}
        valoresCarta={valores}
      >
        {dibujar}
      </ConCatalogos>
    ) : (
      dibujar(undefined)
    );
  const guardadosDe = (id: IdAreaInstruccion): ValoresArea => ({
    ...(datos?.guardados[id] ?? VALORES_MAQUETA[id]),
    ...rellenos[id],
  });
  const filasGuardadas: PorArea<readonly ValoresArea[]> = { ...FILAS_MAQUETA, ...datos?.filas };
  /** Guarda en la carta las áreas que ya son reales (`AREAS_CARTA_REAL`). */
  const guardarDe = (area: AreaInstruccion) =>
    onGuardar != null && datos != null && AREAS_CARTA_REAL.includes(area.id)
      ? async (guardado: GuardadoArea) => {
          const asignados = await onGuardar(guardado);
          if (asignados != null) {
            setValores((previos) => ({ ...previos, [area.id]: asignados }));
            setLlenados((previos) => ({ ...previos, [area.id]: (previos[area.id] ?? 0) + 1 }));
          }
          // Lo que el usuario cambió deja de contar como llenado al cargar: su base
          // pasa a ser la carta ya releída. Sin esto, tras guardar otro contacto la
          // base seguía siendo el llenado (el contacto anterior) y el área quedaba
          // «sin guardar» aunque la carta sí lo tenía.
          const cambiados = clavesModificadas(asignados ?? guardado.valores, guardado.guardados);
          if (cambiados.length === 0) return;
          setRellenos((previos) => ({
            ...previos,
            [area.id]: Object.fromEntries(
              Object.entries(previos[area.id] ?? {}).filter(
                ([clave]) => !cambiados.includes(clave),
              ),
            ),
          }));
        }
      : undefined;
  const areas = areasVisibles(actor, carta.condiciones);
  /**
   * Área activa por id: Fechas aparece al cargar los gastos (gasto de recolección)
   * y correría los índices de las que van después.
   */
  const [idActiva, setIdActiva] = useState<IdAreaInstruccion | null>(null);
  const activa = Math.max(
    0,
    areas.findIndex((area) => area.id === idActiva),
  );
  const setActiva = (indice: number) => setIdActiva(areas[indice]?.id ?? null);
  const conBitacora = VE_BITACORA.includes(actor);
  const [bitacoraAbierta, setBitacoraAbierta] = useState(false);
  const [filtroBitacora, setFiltroBitacora] = useState<FiltroBitacora>({ area: null, de: null });
  /** Abre la bitácora de un área, o de toda la carta (`null`). */
  const abrirBitacora = (area: IdAreaInstruccion | null) => {
    setFiltroBitacora({ area, de: null });
    setBitacoraAbierta(true);
  };
  const [valores, setValores] = useState<PorArea<ValoresArea>>(() => ({
    ...VALORES_MAQUETA,
    ...datos?.guardados,
  }));
  /** Lo llenado al cargar (`rellenar`): cuenta como guardado (no es un cambio del usuario). */
  const [rellenos, setRellenos] = useState<PorArea<ValoresArea>>({});
  /**
   * Sube con cada llenado de un área: su formulario se vuelve a montar con los
   * valores nuevos (solo el de esa área, para no cortar lo que se escribe en otra).
   */
  const [llenados, setLlenados] = useState<PorArea<number>>({});
  const rellenar = useCallback((id: IdAreaInstruccion, parche: ValoresArea) => {
    setValores((previos) => ({ ...previos, [id]: { ...previos[id], ...parche } }));
    setRellenos((previos) => ({ ...previos, [id]: { ...previos[id], ...parche } }));
    setLlenados((previos) => ({ ...previos, [id]: (previos[id] ?? 0) + 1 }));
  }, []);
  const [nuevos, setNuevos] = useState<PorArea<readonly string[]>>({});
  const [filas, setFilas] = useState<PorArea<readonly ValoresArea[]>>(() => ({
    ...FILAS_MAQUETA,
    ...datos?.filas,
  }));
  /**
   * Áreas de filas recién guardadas: al llegar la carta releída, sus filas pasan
   * a ser las guardadas (con la posición de su carga), así dejan de ser «Sin
   * guardar». Un cambio en la tabla antes de releer cancela la sincronización.
   */
  const porSincronizar = useRef(new Set<IdAreaInstruccion>());
  // Por contenido: `datos` puede llegar como objeto nuevo sin que la carta cambie.
  const filasReleidas = useRef(datos?.filas);
  filasReleidas.current = datos?.filas;
  const firmaReleidas = JSON.stringify(datos?.filas ?? {});
  // biome-ignore lint/correctness/useExhaustiveDependencies: se sincroniza solo cuando cambia la carta releída.
  useEffect(() => {
    const releidas = filasReleidas.current;
    if (releidas == null || porSincronizar.current.size === 0) return;
    const ids = [...porSincronizar.current];
    porSincronizar.current.clear();
    setFilas((previas) => ({
      ...previas,
      ...Object.fromEntries(ids.map((id) => [id, releidas[id] ?? []])),
    }));
  }, [firmaReleidas]);
  const [registros, setRegistros] = useState<PorArea<readonly RegistroHistorial[]>>(() => ({
    ...REGISTROS_MAQUETA,
  }));

  // Como el módulo actual: solo Facturación (`avisoPreCliente`), en la vista del operador.
  const esPreCliente = (area: AreaInstruccion) =>
    actor === "operador" && area.avisoPreCliente === true && carta.preCliente;

  // Documentos: tarjetas propias (`DocumentosArea`) y su marca (`estadoDocumentos`).
  const contenidoDe = (area: AreaInstruccion): React.ReactNode =>
    area.documentos ? (
      <DocumentosArea
        actor={actor}
        condiciones={carta.condiciones}
        subidos={subidos}
        cropaElegidos={(valores.detalles?.documentosCropa ?? "")
          .split(SEPARADOR_CASILLAS)
          .filter(Boolean)}
        acciones={documentos?.acciones}
      />
    ) : area.registro ? (
      <AreaRegistro
        area={area}
        actor={actor}
        valores={valores[area.id] ?? {}}
        onValores={(v) => setValores((previos) => ({ ...previos, [area.id]: v }))}
        registros={registros[area.id] ?? []}
        onRegistros={(r) => setRegistros((previos) => ({ ...previos, [area.id]: r }))}
        real={registro}
      />
    ) : (
      contenido[area.id]
    );

  const estados: PorArea<ResultadoEstado | null> = Object.fromEntries(
    areas.map((area) => [
      area.id,
      contenido[area.id] == null
        ? estadoArea({
            area,
            valores: valores[area.id] ?? {},
            guardados: guardadosDe(area.id),
            nuevos: nuevos[area.id] ?? [],
            filas: filas[area.id],
            filasGuardadas: filasGuardadas[area.id],
            preCliente: esPreCliente(area),
            condiciones: carta.condiciones,
            registros:
              area.registro && registro ? registro.historial.length : registros[area.id]?.length,
          })
        : null,
    ]),
  );
  for (const area of areas) {
    if (area.documentos) {
      estados[area.id] = estadoDocumentos(actor, carta.condiciones, subidos);
    }
  }
  /**
   * Áreas reales (`AREAS_CARTA_REAL`, Documentos con `documentos` y Seguimiento con
   * `registro`) que aún no están completas: «Completar» del cliente y «Crear coordinación».
   * Para el operador no cuentan Rutas, Fechas ni Seguimiento (`AREAS_NO_BLOQUEAN_COORDINACION`).
   * Facturación con Pre-Cliente bloquea y lo dice, como `tooltipCrearCoordinacion` del módulo actual.
   */
  const pendientes = areas
    .filter((area) => {
      if (actor === "operador" && AREAS_NO_BLOQUEAN_COORDINACION.includes(area.id)) return false;
      const estado = estados[area.id];
      const real =
        AREAS_CARTA_REAL.includes(area.id) ||
        (area.documentos && documentos != null) ||
        (area.registro != null && registro != null);
      return real && estado != null && estado.estado !== "completa";
    })
    .map((area) =>
      estados[area.id]?.estado === "pre-cliente"
        ? `${area.titulo} (el pre-cliente debe convertirse en cliente)`
        : area.titulo,
    );

  return (
    <TooltipProvider>
      <div className="flex w-full flex-col gap-4">
        <EncabezadoInstrucciones
          carta={carta}
          mostrarEstado={actor === "operador"}
          acciones={
            <>
              {conBitacora ? (
                <Button type="button" variant="outline" onClick={() => abrirBitacora(null)}>
                  <History />
                  Bitácora
                </Button>
              ) : null}
              {typeof acciones === "function" ? acciones({ pendientes }) : acciones}
            </>
          }
        />
        <section className="rounded-lg border bg-card p-2 shadow-sm">
          <Tabs
            className="flex flex-col gap-2 md:flex-row"
            value={areas[activa]?.id ?? ""}
            onValueChange={(id) =>
              setActiva(
                Math.max(
                  0,
                  areas.findIndex((a) => a.id === id),
                ),
              )
            }
          >
            <StepperMovil areas={areas} activa={activa} onCambiar={setActiva} estados={estados} />
            <LeyendaEstados className="px-2 md:hidden" />
            <TabsAreas areas={areas} estados={estados} />
            {areas.map((area) => (
              <TabsContent
                key={area.id}
                value={area.id}
                className="mt-0 flex min-w-0 grow flex-col gap-3 p-2 md:p-4"
              >
                <EncabezadoPaso
                  titulo={area.titulo}
                  descripcion={area.ayuda}
                  acciones={
                    conBitacora ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => abrirBitacora(area.id)}
                      >
                        <History />
                        Bitácora (
                        {
                          bitacoraDe({
                            actor,
                            area: area.id,
                            ...(bitacora == null ? {} : { entradas: bitacora }),
                          }).length
                        }
                        )
                      </Button>
                    ) : null
                  }
                />
                {area.aplica ? (
                  <p className="text-xs text-muted-foreground">Aplica: {area.aplica}</p>
                ) : null}
                <BannerInformativo
                  ocultar={!esPreCliente(area)}
                  severidad="error"
                  titulo="Pre-cliente pendiente"
                  mensaje="El pre-cliente debe convertirse en cliente."
                />
                {contenidoDe(area) ??
                  conCatalogos(area, (catalogos) =>
                    area.filas ? (
                      <TablaFilasArea
                        area={area}
                        actor={actor}
                        filas={filas[area.id] ?? []}
                        // Lista temporal: solo cambia la pantalla; la carta se guarda con «Guardar».
                        onFilas={(f) => {
                          porSincronizar.current.delete(area.id);
                          setFilas((previas) => ({ ...previas, [area.id]: f }));
                        }}
                        filasGuardadas={filasGuardadas[area.id]}
                        onGuardar={
                          guardarDe(area) &&
                          (() => {
                            porSincronizar.current.add(area.id);
                            void guardarDe(area)?.({
                              area,
                              valores: {},
                              guardados: {},
                              filas: filas[area.id] ?? [],
                            });
                          })
                        }
                        guardando={guardando}
                        cartaCompletada={carta.estado === "completada"}
                        catalogos={catalogos}
                      />
                    ) : (
                      <FormularioArea
                        key={llenados[area.id] ?? 0}
                        area={area}
                        actor={actor}
                        valores={valores[area.id] ?? {}}
                        guardados={guardadosDe(area.id)}
                        nuevos={nuevos[area.id] ?? []}
                        origenCopia={area.copiar ? valores[area.copiar.de] : undefined}
                        onValores={(v) => setValores((previos) => ({ ...previos, [area.id]: v }))}
                        onNuevos={(n) => setNuevos((previos) => ({ ...previos, [area.id]: n }))}
                        condiciones={carta.condiciones}
                        cartaCompletada={carta.estado === "completada"}
                        onGuardar={
                          guardarDe(area) &&
                          (() =>
                            guardarDe(area)?.({
                              area,
                              valores: valores[area.id] ?? {},
                              guardados: guardadosDe(area.id),
                              opciones: catalogos?.opciones,
                            }))
                        }
                        guardando={guardando}
                        opciones={catalogos?.opciones}
                        alCambiar={catalogos?.alCambiar}
                        recargar={catalogos?.recargar}
                        agregar={catalogos?.agregar}
                        sinOpciones={catalogos?.sinOpciones}
                      />
                    ),
                  )}
              </TabsContent>
            ))}
          </Tabs>
          {/*
           * Las tabs inactivas no se montan: sin esto, lo que llenan los catálogos
           * (Facturación desde el maestro, Detalles con las opciones del select,
           * shipper preseleccionado) solo llegaba al abrir el área, y su marca
           * cambiaba de ámbar a verde al entrar. Se precargan sin dibujar nada.
           */}
          {ConCatalogos
            ? areas
                .filter(
                  (area, indice) =>
                    indice !== activa &&
                    contenido[area.id] == null &&
                    !area.documentos &&
                    !area.registro &&
                    !area.filas,
                )
                .map((area) => (
                  <ConCatalogos
                    key={area.id}
                    area={area}
                    valores={valores[area.id] ?? {}}
                    rellenar={rellenar}
                    valoresCarta={valores}
                  >
                    {() => null}
                  </ConCatalogos>
                ))
            : null}
        </section>
      </div>
      {conBitacora ? (
        <BitacoraSheet
          actor={actor}
          subtitulo={`File ${carta.codFile} · ${carta.cliente}`}
          abierta={bitacoraAbierta}
          onAbierta={setBitacoraAbierta}
          filtro={filtroBitacora}
          onFiltro={setFiltroBitacora}
          entradas={bitacora}
        />
      ) : null}
    </TooltipProvider>
  );
}
