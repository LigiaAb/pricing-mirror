"use client";

import { History } from "lucide-react";
import type * as React from "react";
import { useState } from "react";
import { BannerInformativo } from "@/shared/components/banner-informativo";
import { Button } from "@/shared/components/ui/button";
import { Tabs, TabsContent } from "@/shared/components/ui/tabs";
import { TooltipProvider } from "@/shared/components/ui/tooltip";
import { areasDe } from "../../lib/instrucciones/areas";
import { bitacoraDe, VE_BITACORA } from "../../lib/instrucciones/bitacora";
import {
  CARTA_MAQUETA,
  DOCUMENTOS_MAQUETA,
  FILAS_MAQUETA,
  REGISTROS_MAQUETA,
  type RegistroHistorial,
  VALORES_MAQUETA,
} from "../../lib/instrucciones/datos-maqueta";
import { estadoDocumentos } from "../../lib/instrucciones/documentos";
import { estadoArea, type ResultadoEstado, type ValoresArea } from "../../lib/instrucciones/estado";
import type {
  ActorInstrucciones,
  AreaInstruccion,
  IdAreaInstruccion,
} from "../../lib/instrucciones/tipos";
import { SEPARADOR_CASILLAS } from "../campos";
import { EncabezadoPaso } from "../utils";
import { AreaRegistro } from "./area-registro";
import { BitacoraSheet, type FiltroBitacora } from "./bitacora-sheet";
import { DocumentosArea } from "./documentos-area";
import { EncabezadoInstrucciones } from "./encabezado-instrucciones";
import { FormularioArea } from "./formulario-area";
import { LeyendaEstados, StepperMovil, TabsAreas } from "./stepper-instrucciones";
import { TablaFilasArea } from "./tabla-filas-area";

/* ==========================================================================
 * VISTA DE LA CARTA DE INSTRUCCIONES (MAQUETA)
 *
 * La misma para el cliente y el operador: cada uno ve sus áreas
 * (`areasDe(actor)`) y pasa sus botones de acción. Mismo diseño que las tabs
 * del tracking (`TabsEmbarque`): tabs laterales en web y el área activa con
 * `EncabezadoPaso`. El estado de la carta solo lo ve el operador. Los campos de
 * cada área y su «Guardar» los dibuja `FormularioArea`; para cambiar de área
 * están las tabs (web) y las flechas del paso (celular).
 *
 * Aquí viven los valores de todas las áreas, su modo «Nuevo» y las filas de
 * las áreas de filas (Producto, `TablaFilasArea`): sobreviven al cambio de tab
 * y dan el estado de cada tab (`estadoArea`: completa, sin guardar, faltan
 * campos o aún es Pre-Cliente), como el stepper del módulo actual. Lo guardado
 * = datos de ejemplo (`VALORES_MAQUETA`, `FILAS_MAQUETA`). Documentos lo dibuja
 * `DocumentosArea` (los de CROPA, según lo marcado en Detalles); Seguimiento,
 * `AreaRegistro` (formulario e historial, `REGISTROS_MAQUETA`). La bitácora
 * (`BitacoraSheet`, solo el operador) se abre desde el encabezado (toda la carta)
 * o desde cada área.
 * ========================================================================== */

type PorArea<T> = Partial<Record<IdAreaInstruccion, T>>;

export function VistaInstrucciones({
  actor,
  acciones,
  contenido = {},
}: {
  actor: ActorInstrucciones;
  acciones: React.ReactNode;
  /**
   * Contenido propio de un área en lugar de sus campos (ej. tablas de Gastos y
   * Rutas del operador). Lo pasa cada vista: `shared` no importa de ellas.
   */
  contenido?: Partial<Record<IdAreaInstruccion, React.ReactNode>>;
}) {
  const areas = areasDe(actor);
  const [activa, setActiva] = useState(0);
  const conBitacora = VE_BITACORA.includes(actor);
  const [bitacoraAbierta, setBitacoraAbierta] = useState(false);
  const [filtroBitacora, setFiltroBitacora] = useState<FiltroBitacora>({ area: null, de: null });
  /** Abre la bitácora de un área, o de toda la carta (`null`). */
  const abrirBitacora = (area: IdAreaInstruccion | null) => {
    setFiltroBitacora({ area, de: null });
    setBitacoraAbierta(true);
  };
  const [valores, setValores] = useState<PorArea<ValoresArea>>(() => ({ ...VALORES_MAQUETA }));
  const [nuevos, setNuevos] = useState<PorArea<readonly string[]>>({});
  const [filas, setFilas] = useState<PorArea<readonly ValoresArea[]>>(() => ({ ...FILAS_MAQUETA }));
  const [registros, setRegistros] = useState<PorArea<readonly RegistroHistorial[]>>(() => ({
    ...REGISTROS_MAQUETA,
  }));

  // Como el módulo actual: solo Facturación (`avisoPreCliente`), en la vista del operador.
  const esPreCliente = (area: AreaInstruccion) =>
    actor === "operador" && area.avisoPreCliente === true && CARTA_MAQUETA.preCliente;

  // Documentos: tarjetas propias (`DocumentosArea`) y su marca (`estadoDocumentos`).
  const contenidoDe = (area: AreaInstruccion): React.ReactNode =>
    area.documentos ? (
      <DocumentosArea
        actor={actor}
        condiciones={CARTA_MAQUETA.condiciones}
        subidos={DOCUMENTOS_MAQUETA}
        cropaElegidos={(valores.detalles?.documentosCropa ?? "")
          .split(SEPARADOR_CASILLAS)
          .filter(Boolean)}
      />
    ) : area.registro ? (
      <AreaRegistro
        area={area}
        actor={actor}
        valores={valores[area.id] ?? {}}
        onValores={(v) => setValores((previos) => ({ ...previos, [area.id]: v }))}
        registros={registros[area.id] ?? []}
        onRegistros={(r) => setRegistros((previos) => ({ ...previos, [area.id]: r }))}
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
            guardados: VALORES_MAQUETA[area.id] ?? {},
            nuevos: nuevos[area.id] ?? [],
            filas: filas[area.id],
            filasGuardadas: FILAS_MAQUETA[area.id],
            preCliente: esPreCliente(area),
            condiciones: CARTA_MAQUETA.condiciones,
            registros: registros[area.id]?.length,
          })
        : null,
    ]),
  );
  for (const area of areas) {
    if (area.documentos) {
      estados[area.id] = estadoDocumentos(actor, CARTA_MAQUETA.condiciones, DOCUMENTOS_MAQUETA);
    }
  }

  return (
    <TooltipProvider>
      <div className="flex w-full flex-col gap-4">
        <EncabezadoInstrucciones
          carta={CARTA_MAQUETA}
          mostrarEstado={actor === "operador"}
          acciones={
            <>
              {conBitacora ? (
                <Button type="button" variant="outline" onClick={() => abrirBitacora(null)}>
                  <History />
                  Bitácora
                </Button>
              ) : null}
              {acciones}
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
                        Bitácora ({bitacoraDe({ actor, area: area.id }).length})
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
                  (area.filas ? (
                    <TablaFilasArea
                      area={area}
                      actor={actor}
                      filas={filas[area.id] ?? []}
                      onFilas={(f) => setFilas((previas) => ({ ...previas, [area.id]: f }))}
                      cartaCompletada={CARTA_MAQUETA.estado === "completada"}
                    />
                  ) : (
                    <FormularioArea
                      area={area}
                      actor={actor}
                      valores={valores[area.id] ?? {}}
                      guardados={VALORES_MAQUETA[area.id] ?? {}}
                      nuevos={nuevos[area.id] ?? []}
                      origenCopia={area.copiar ? valores[area.copiar.de] : undefined}
                      onValores={(v) => setValores((previos) => ({ ...previos, [area.id]: v }))}
                      onNuevos={(n) => setNuevos((previos) => ({ ...previos, [area.id]: n }))}
                      condiciones={CARTA_MAQUETA.condiciones}
                      cartaCompletada={CARTA_MAQUETA.estado === "completada"}
                    />
                  ))}
              </TabsContent>
            ))}
          </Tabs>
        </section>
      </div>
      {conBitacora ? (
        <BitacoraSheet
          actor={actor}
          subtitulo={`File ${CARTA_MAQUETA.codFile} · ${CARTA_MAQUETA.cliente}`}
          abierta={bitacoraAbierta}
          onAbierta={setBitacoraAbierta}
          filtro={filtroBitacora}
          onFiltro={setFiltroBitacora}
        />
      ) : null}
    </TooltipProvider>
  );
}
