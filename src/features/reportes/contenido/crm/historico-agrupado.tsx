"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight } from "lucide-react";
import React from "react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Switch } from "@/shared/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { formatearFechaHora } from "@/shared/lib/date";
import { cn } from "@/shared/lib/utils";
import { TablaReporte } from "../../components/contenido-reporte";
import type { Fila } from "../../definiciones/crm/reporte-visitas-historico";
import {
  armarArbol,
  clavesExpandibles,
  codigoRelacionado,
  codigosFaltantes,
  MAX_NIVELES,
  type NodoActividad,
  type NodoResultado,
} from "../../lib/crm/historico-agrupado";
import type { ContenidoReporteProps } from "../../lib/definir-reporte";

/**
 * Vista del Reporte de visitas — histórico (#360): la tabla de siempre o, con "Agrupar por
 * resultados", un árbol que se expande: actividad → sus resultados; cada línea de resultado
 * trae en la misma línea su actividad relacionada (seguimiento) y debajo los resultados de esa
 * actividad, y así sucesivamente. La actividad relacionada no tiene línea propia.
 */

/** Pide las actividades por código (las relacionadas que no entraron por los filtros). */
type ConsultarPorCodigos = (codigos: readonly string[]) => Promise<Fila[]>;

/** Códigos por consulta (van en la URL). */
const CODIGOS_POR_CONSULTA = 200;
const RAICES_POR_PAGINA = 50;

const COLUMNAS = [
  "Código",
  "Tipo",
  "Asesor",
  "Cliente",
  "Estado",
  "Fecha de programación",
  "Fecha de ejecución",
  "Objetivo",
  "Tipo de Resultado",
  "Comentarios",
  "Fecha de reprogramación",
] as const;

const fecha = (valor: string | undefined | null) => (valor ? formatearFechaHora(valor) : "");

/** Actividades relacionadas que faltan, nivel por nivel (máximo `MAX_NIVELES`). */
async function buscarRelacionadas(
  filas: readonly Fila[],
  consultarPorCodigos: ConsultarPorCodigos,
): Promise<Fila[]> {
  const conocidas = new Set(filas.map((f) => String(f.cod_actividad)));
  const extras: Fila[] = [];
  let pendientes = codigosFaltantes(filas, conocidas);
  for (let nivel = 0; pendientes.length && nivel < MAX_NIVELES; nivel++) {
    const lotes: string[][] = [];
    for (let i = 0; i < pendientes.length; i += CODIGOS_POR_CONSULTA) {
      lotes.push(pendientes.slice(i, i + CODIGOS_POR_CONSULTA));
    }
    const nuevas = (await Promise.all(lotes.map(consultarPorCodigos))).flat();
    for (const codigo of pendientes) conocidas.add(codigo);
    const agregadas = nuevas.filter(
      (f) => !extras.some((e) => e.cod_actividad === f.cod_actividad),
    );
    extras.push(...agregadas);
    pendientes = codigosFaltantes(agregadas, conocidas);
  }
  return extras;
}

function Expandir({
  abierto,
  visible,
  nivel,
  onClick,
}: Readonly<{ abierto: boolean; visible: boolean; nivel: number; onClick: () => void }>) {
  return (
    <span className="inline-flex items-center" style={{ paddingLeft: `${nivel * 1.25}rem` }}>
      {visible ? (
        <button
          type="button"
          className="mr-1 rounded p-0.5 text-muted-foreground hover:bg-muted"
          aria-label={abierto ? "Contraer" : "Expandir"}
          onClick={onClick}
        >
          {abierto ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        </button>
      ) : (
        <span className="mr-1 inline-block size-5" />
      )}
    </span>
  );
}

function FilasResultado({
  nodos,
  abiertos,
  alternar,
}: Readonly<{
  nodos: readonly NodoResultado<Fila>[];
  abiertos: ReadonlySet<string>;
  alternar: (clave: string) => void;
}>) {
  return nodos.map((nodo) => {
    const { resultado, actividad } = nodo;
    const abierto = abiertos.has(nodo.clave);
    const codigo = codigoRelacionado(resultado);
    return (
      <React.Fragment key={nodo.clave}>
        <TableRow className="bg-muted/30">
          <TableCell className="whitespace-nowrap">
            <Expandir
              abierto={abierto}
              visible={nodo.hijos.length > 0}
              nivel={nodo.nivel}
              onClick={() => alternar(nodo.clave)}
            />
            {codigo ?? "Resultado final"}
          </TableCell>
          <TableCell>{actividad?.nom_tipo ?? ""}</TableCell>
          <TableCell>{actividad?.asesor ?? ""}</TableCell>
          <TableCell>{actividad?.nombre_cliente ?? ""}</TableCell>
          <TableCell>{actividad?.estado_desc ?? ""}</TableCell>
          <TableCell className="whitespace-nowrap">{fecha(actividad?.fecha_creada)}</TableCell>
          <TableCell className="whitespace-nowrap">{fecha(actividad?.fecha_programada)}</TableCell>
          <TableCell>{actividad?.objetivo_actividad_desc ?? ""}</TableCell>
          <TableCell>{resultado.NOM_TIPO ?? ""}</TableCell>
          <TableCell>{resultado.DESCRIPCION ?? ""}</TableCell>
          <TableCell className="whitespace-nowrap">{fecha(resultado.FECHA_PROGRAMADA)}</TableCell>
        </TableRow>
        {abierto && <FilasResultado nodos={nodo.hijos} abiertos={abiertos} alternar={alternar} />}
      </React.Fragment>
    );
  });
}

function FilaActividad({
  nodo,
  abiertos,
  alternar,
}: Readonly<{
  nodo: NodoActividad<Fila>;
  abiertos: ReadonlySet<string>;
  alternar: (clave: string) => void;
}>) {
  const { fila } = nodo;
  const abierto = abiertos.has(nodo.clave);
  return (
    <>
      <TableRow>
        <TableCell className="whitespace-nowrap font-medium">
          <Expandir
            abierto={abierto}
            visible={nodo.hijos.length > 0}
            nivel={0}
            onClick={() => alternar(nodo.clave)}
          />
          {fila.cod_actividad}
        </TableCell>
        <TableCell>{fila.nom_tipo}</TableCell>
        <TableCell>{fila.asesor}</TableCell>
        <TableCell>{fila.nombre_cliente}</TableCell>
        <TableCell>{fila.estado_desc}</TableCell>
        <TableCell className="whitespace-nowrap">{fecha(fila.fecha_creada)}</TableCell>
        <TableCell className="whitespace-nowrap">{fecha(fila.fecha_programada)}</TableCell>
        <TableCell>{fila.objetivo_actividad_desc}</TableCell>
        <TableCell colSpan={3} className="text-muted-foreground">
          {nodo.hijos.length
            ? `${nodo.hijos.length} resultado${nodo.hijos.length === 1 ? "" : "s"}`
            : "Sin resultados"}
        </TableCell>
      </TableRow>
      {abierto && <FilasResultado nodos={nodo.hijos} abiertos={abiertos} alternar={alternar} />}
    </>
  );
}

function TablaAgrupada({
  filas,
  consultarPorCodigos,
}: Readonly<{ filas: readonly Fila[]; consultarPorCodigos: ConsultarPorCodigos }>) {
  const codigos = React.useMemo(() => filas.map((f) => String(f.cod_actividad)), [filas]);
  const relacionadas = useQuery({
    queryKey: ["reportes", "historico-relacionadas", codigos],
    queryFn: () => buscarRelacionadas(filas, consultarPorCodigos),
  });
  const [busqueda, setBusqueda] = React.useState("");
  const [abiertos, setAbiertos] = React.useState<ReadonlySet<string>>(new Set());
  const [visibles, setVisibles] = React.useState(RAICES_POR_PAGINA);

  const arbol = React.useMemo(
    () => armarArbol(filas, relacionadas.data ?? []),
    [filas, relacionadas.data],
  );
  const filtrado = React.useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return arbol;
    return arbol.filter((nodo) => nodo.fila.nombre_cliente.toLowerCase().includes(texto));
  }, [arbol, busqueda]);

  const alternar = React.useCallback((clave: string) => {
    setAbiertos((actuales) => {
      const siguientes = new Set(actuales);
      if (siguientes.has(clave)) siguientes.delete(clave);
      else siguientes.add(clave);
      return siguientes;
    });
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          className="max-w-xs"
          placeholder="Buscar cliente…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setAbiertos(new Set(clavesExpandibles(filtrado)))}
        >
          Expandir todo
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setAbiertos(new Set())}>
          Contraer todo
        </Button>
        {relacionadas.isFetching && (
          <span className="text-sm text-muted-foreground">Buscando actividades relacionadas…</span>
        )}
        {relacionadas.isError && (
          <span className="text-sm text-destructive">
            No se pudieron traer las actividades relacionadas que no entraron por los filtros.
          </span>
        )}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            {COLUMNAS.map((columna) => (
              <TableHead key={columna} className="whitespace-nowrap">
                {columna}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtrado.length ? (
            filtrado
              .slice(0, visibles)
              .map((nodo) => (
                <FilaActividad
                  key={nodo.clave}
                  nodo={nodo}
                  abiertos={abiertos}
                  alternar={alternar}
                />
              ))
          ) : (
            <TableRow>
              <TableCell colSpan={COLUMNAS.length} className="text-center text-muted-foreground">
                No hay registros con los filtros elegidos.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {Math.min(visibles, filtrado.length)} de {filtrado.length} actividades
        </span>
        {visibles < filtrado.length && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setVisibles((v) => v + RAICES_POR_PAGINA)}
          >
            Mostrar más
          </Button>
        )}
      </div>
    </div>
  );
}

/** `Contenido` del histórico: interruptor "Agrupar por resultados" + tabla normal o agrupada. */
export function crearContenidoHistorico(consultarPorCodigos: ConsultarPorCodigos) {
  return function ContenidoHistorico(props: ContenidoReporteProps<Fila>) {
    const [agrupar, setAgrupar] = React.useState(false);
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Switch id="historico-agrupar" checked={agrupar} onCheckedChange={setAgrupar} />
          <Label htmlFor="historico-agrupar" className={cn(agrupar && "font-semibold")}>
            Agrupar por resultados
          </Label>
        </div>
        {agrupar ? (
          <TablaAgrupada filas={props.filas} consultarPorCodigos={consultarPorCodigos} />
        ) : (
          <TablaReporte {...props} />
        )}
      </div>
    );
  };
}
