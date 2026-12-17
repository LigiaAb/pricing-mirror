"use client";

import { Copy, Pencil, Plus, RefreshCw, Save, X } from "lucide-react";
import { type ReactNode, useState } from "react";
import { BannerInformativo } from "@/shared/components/banner-informativo";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { editaCampo } from "../../lib/instrucciones/areas";
import {
  campoVisible,
  estadoArea,
  nuevosEfectivos,
  type ValoresArea,
} from "../../lib/instrucciones/estado";
import type {
  ActorInstrucciones,
  AlCambiarCampo,
  AreaInstruccion,
  BotonCampo,
  CampoInstruccion,
  CondicionInstruccion,
  OpcionesArea,
} from "../../lib/instrucciones/tipos";
import type { CampoGestion, TipoCampo } from "../../lib/interacciones";
import { CampoPorTipo } from "../campos";
import { Pendiente, SoloConsulta } from "../utils";

/* ==========================================================================
 * FORMULARIO DE UN ÁREA DE LA CARTA (MAQUETA)
 *
 * Dibuja los grupos de campos del área con `CampoPorTipo` (los mismos campos
 * que el resto de v2). Un campo que el actor no edita (`editaCampo`) sale
 * deshabilitado con «Solo consulta» (una sola etiqueta arriba si el actor no
 * edita ningún campo del área; si no, en cada campo). Cada área tiene su «Guardar», como cada
 * sección del módulo actual (deshabilitado en la maqueta). Si el actor no edita
 * ningún campo, no hay «Guardar».
 *
 * Los valores y el modo «Nuevo» viven en `VistaInstrucciones` (sobreviven al
 * cambio de tab y dan el estado de cada tab); aquí solo se muestran y se avisan.
 *
 * Selectores con «Nuevo» (`campo.nuevo`) y campos que dependen de ellos
 * (`campo.requiere`), como la entidad y el contacto del módulo actual: un campo
 * se habilita solo con un valor elegido en su selector o en modo «Nuevo»;
 * «Nuevo» (alterna con «Cancelar») bloquea el selector y vacía lo que depende
 * de él; «Cancelar» vuelve a lo guardado. Como el módulo actual, un selector
 * también está en «Nuevo» sin pulsarlo (`nuevosEfectivos`): sin opciones
 * (`sinOpciones`: el cliente no tiene entidades de ese rol, queda bloqueado y
 * sin botón), vacío con datos guardados que dependen de él (entidad nueva ya
 * guardada) o porque su selector está en «Nuevo» (entidad nueva → contacto nuevo).
 *
 * `area.copiar` agrega un botón que llena campos con los de otra área (ej.
 * «Copiar de consignatario»); si el origen está vacío, deja lo que había.
 *
 * `area.recargar` y `campo.agregar` (Facturación del operador): «Recargar» del
 * área y «Agregar» junto a un campo vacío (alta rápida en el maestro), como
 * `facturacion-publica.tsx`. Funcionan con `recargar` / `agregar` (los da
 * `CatalogosCarta`); sin ellos, deshabilitados (maqueta).
 *
 * Avisos arriba del área, como `detalles-publica.tsx`: azul «Aún no se ha
 * guardado» (`area.avisoSinGuardar`) mientras faltan campos o hay cambios, y
 * ámbar (`campo.avisoVacio`) mientras ese campo está vacío, para quien lo edita.
 * `campo.botones`: botones junto al campo (Seguimiento: «Editar» y «Nuevo»
 * contacto); funcionan con `alBoton`, sin él, deshabilitados. Un campo con `condicion` que la carta no cumple no se muestra; uno con
 * `hastaCompletar` sale en «Solo consulta» si la carta está Completada.
 * ========================================================================== */

/** Tipos que ocupan todo el ancho (como el `sm:col-span-2` de `CampoPorTipo`). */
const ANCHO_DOBLE: readonly TipoCampo[] = ["area", "casillas", "fecha-hora", "archivo"];

/** `CampoInstruccion` → `CampoGestion`, que es lo que recibe `CampoPorTipo`. */
function aCampoGestion(campo: CampoInstruccion): CampoGestion {
  return {
    label: campo.label,
    requerido: campo.obligatorio,
    ...(campo.tipo == null ? {} : { tipo: campo.tipo }),
    ...(campo.opciones == null ? {} : { opciones: campo.opciones }),
    ...(campo.acepta == null ? {} : { acepta: campo.acepta }),
    ...(campo.minimoHoras == null ? {} : { minimoHoras: campo.minimoHoras }),
  };
}

export function FormularioArea({
  area,
  actor,
  valores,
  guardados,
  nuevos,
  origenCopia = {},
  onValores,
  onNuevos,
  conGuardar = true,
  condiciones = [],
  cartaCompletada = false,
  onGuardar,
  guardando = false,
  opciones = {},
  alCambiar,
  recargar,
  agregar = {},
  alBoton,
  sinOpciones,
}: {
  area: AreaInstruccion;
  actor: ActorInstrucciones;
  valores: ValoresArea;
  /** Valores al cargar: «Cancelar» vuelve a ellos. */
  guardados: ValoresArea;
  /** Selectores en modo «Nuevo». */
  nuevos: readonly string[];
  /** Valores del área de `area.copiar.de`. */
  origenCopia?: ValoresArea | undefined;
  onValores: (valores: ValoresArea) => void;
  onNuevos: (nuevos: readonly string[]) => void;
  /** Sin el «Guardar» del área (ej. dentro del diálogo de una fila de Producto). */
  conGuardar?: boolean | undefined;
  /** Condiciones que cumple la carta (`CampoInstruccion.condicion`). */
  condiciones?: readonly CondicionInstruccion[] | undefined;
  /** La carta está Completada: no se edita lo que tiene `hastaCompletar`. */
  cartaCompletada?: boolean | undefined;
  /**
   * Guarda el área en la carta (#385). Se habilita con los obligatorios completos
   * y cambios sin guardar. Sin él, «Guardar» deshabilitado (maqueta).
   */
  onGuardar?: (() => Promise<void> | undefined) | undefined;
  guardando?: boolean | undefined;
  /** Opciones de catálogo por clave (#385). Sin ellas, el campo muestra el valor guardado. */
  opciones?: OpcionesArea | undefined;
  /**
   * Al cambiar un campo: otros campos a llenar o limpiar (ej. elegir la entidad
   * llena sus datos del maestro; cambiar el país limpia el departamento).
   */
  alCambiar?: AlCambiarCampo | undefined;
  /** Acción de «Recargar» (`area.recargar`); sin ella, deshabilitado. */
  recargar?: (() => void) | undefined;
  /** Acción de «Agregar» por clave (`campo.agregar`); sin ella, deshabilitado. */
  agregar?: Partial<Record<string, () => void>> | undefined;
  /** Acción de los botones de un campo (`campo.botones`), con su valor; sin ella, deshabilitados. */
  alBoton?: ((campo: string, boton: BotonCampo["icono"], valor: string) => void) | undefined;
  /** Selectores con «Nuevo» sin opciones que ofrecer: pasan solos a «Nuevo» (`CatalogosArea`). */
  sinOpciones?: readonly string[] | undefined;
}) {
  /** Sube al reemplazar valores desde fuera (Nuevo, Cancelar, Copiar): los campos se vuelven a montar. */
  const [version, setVersion] = useState(0);

  if (area.grupos.length === 0) {
    return <Pendiente texto="Los campos de esta área se agregan en el paso 5." />;
  }

  const campos = area.grupos.flatMap((grupo) => grupo.campos);
  const porClave = new Map(campos.map((campo) => [campo.key, campo]));
  const requiereDe = (clave: string | undefined) =>
    clave == null ? undefined : porClave.get(clave)?.requiere;
  const enNuevo = nuevosEfectivos(campos, valores, nuevos, sinOpciones);
  /** El selector tiene valor (o está en «Nuevo») y lo de arriba también. */
  const activo = (clave: string): boolean =>
    (enNuevo.todos.includes(clave) || Boolean(valores[clave])) &&
    (requiereDe(clave) == null || activo(requiereDe(clave) ?? ""));
  const desciendeDe = (clave: string, ancestro: string): boolean => {
    const padre = requiereDe(clave);
    return padre != null && (padre === ancestro || desciendeDe(padre, ancestro));
  };
  const reemplazar = (cambios: ValoresArea) => {
    onValores({ ...valores, ...cambios });
    setVersion(version + 1);
  };
  const alternarNuevo = (clave: string) => {
    const afectados = campos
      .filter((campo) => campo.key === clave || desciendeDe(campo.key, clave))
      .map((campo) => campo.key);
    if (nuevos.includes(clave)) {
      // «Cancelar»: vuelve a lo guardado y sale de «Nuevo» lo que depende de él.
      onNuevos(nuevos.filter((k) => !afectados.includes(k)));
      reemplazar(Object.fromEntries(afectados.map((k) => [k, guardados[k] ?? ""])));
    } else {
      onNuevos([...nuevos, clave]);
      reemplazar(Object.fromEntries(afectados.map((k) => [k, ""])));
    }
  };
  const copiar = () => {
    if (area.copiar == null) return;
    reemplazar(
      Object.fromEntries(
        Object.entries(area.copiar.claves).map(([destino, origen]) => [
          destino,
          origenCopia[origen] || valores[destino] || "",
        ]),
      ),
    );
  };

  const editaAlguno = campos.some((campo) => editaCampo(campo, actor, cartaCompletada));
  const resultado = estadoArea({ area, valores, guardados, nuevos, condiciones });
  const sinGuardar =
    area.avisoSinGuardar?.includes(actor) === true &&
    (resultado?.estado === "incompleta" || resultado?.estado === "sin-guardar");
  const avisosVacio = campos.flatMap((campo) =>
    campo.avisoVacio &&
    campoVisible(campo, condiciones) &&
    editaCampo(campo, actor, cartaCompletada) &&
    !valores[campo.key]
      ? [{ key: campo.key, ...campo.avisoVacio }]
      : [],
  );

  /** Un campo con sus botones y avisos; `clase` reemplaza el ancho de la cuadrícula. */
  const dibujarCampo = (campo: CampoInstruccion, clase?: string) => {
    // Condición que la carta no cumple: el campo no va.
    if (!campoVisible(campo, condiciones)) return null;
    const permiso = editaCampo(campo, actor, cartaCompletada);
    const habilitado = campo.requiere == null || activo(campo.requiere);
    const editable =
      permiso && habilitado && !nuevos.includes(campo.key) && !enNuevo.fijos.includes(campo.key);
    const conNuevo =
      campo.nuevo === true && permiso && habilitado && !enNuevo.fijos.includes(campo.key);
    const conAgregar = campo.agregar?.includes(actor) === true && !valores[campo.key];
    return (
      <div
        key={campo.key}
        className={cn(
          "flex flex-col gap-1",
          clase ?? (ANCHO_DOBLE.includes(campo.tipo ?? "texto") && "sm:col-span-2 lg:col-span-3"),
          // Sin selector elegido: se ve que aún no se puede llenar.
          permiso && !habilitado && "opacity-50",
        )}
      >
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <CampoPorTipo
              key={version}
              id={`${area.id}-${campo.key}`}
              campo={aCampoGestion(campo)}
              soloLectura={!editable}
              valor={valores[campo.key]}
              opcionesCatalogo={opciones[campo.key]}
              onCambio={(valor) => {
                const parche = alCambiar?.(campo.key, valor, valores);
                if (parche == null) onValores({ ...valores, [campo.key]: valor });
                else reemplazar({ [campo.key]: valor, ...parche });
              }}
            />
          </div>
          {conNuevo ? (
            <Button type="button" variant="outline" onClick={() => alternarNuevo(campo.key)}>
              {nuevos.includes(campo.key) ? <X /> : <Plus />}
              {nuevos.includes(campo.key) ? "Cancelar" : "Nuevo"}
            </Button>
          ) : null}
          {conAgregar ? (
            <Button
              type="button"
              variant="outline"
              disabled={agregar[campo.key] == null}
              onClick={agregar[campo.key]}
            >
              <Plus />
              Agregar
            </Button>
          ) : null}
          {permiso
            ? campo.botones?.map((boton) =>
                boton.conValor && !valores[campo.key] ? null : (
                  <Button
                    key={boton.etiqueta}
                    type="button"
                    variant="outline"
                    disabled={alBoton == null}
                    onClick={() => alBoton?.(campo.key, boton.icono, valores[campo.key] ?? "")}
                  >
                    {boton.icono === "nuevo" ? <Plus /> : <Pencil />}
                    {boton.etiqueta}
                  </Button>
                ),
              )
            : null}
        </div>
        {(permiso || !editaAlguno) && campo.aplica == null ? null : (
          <div className="flex flex-wrap items-center gap-2">
            {permiso || !editaAlguno ? null : <SoloConsulta />}
            {campo.aplica ? (
              <span className="text-xs text-muted-foreground">{campo.aplica}</span>
            ) : null}
          </div>
        )}
      </div>
    );
  };
  const dibujarClave = (clave: string, clase?: string) => {
    const campo = porClave.get(clave);
    return campo == null ? null : dibujarCampo(campo, clase);
  };

  return (
    <div className="flex flex-col gap-5">
      <BannerInformativo
        ocultar={!sinGuardar}
        severidad="info"
        titulo="Aún no se ha guardado"
        mensaje="Complete los datos obligatorios para guardar."
      />
      {avisosVacio.map((aviso) => (
        <BannerInformativo
          key={aviso.key}
          severidad="warning"
          titulo={aviso.titulo}
          mensaje={aviso.mensaje}
        />
      ))}
      {editaAlguno && !area.recargar?.includes(actor) ? null : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {editaAlguno ? <span /> : <SoloConsulta />}
          {area.recargar?.includes(actor) ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Recargar"
              title="Recargar"
              disabled={recargar == null}
              onClick={recargar}
            >
              <RefreshCw className="size-4" />
            </Button>
          ) : null}
        </div>
      )}
      {area.copiar && editaAlguno ? (
        <Button type="button" variant="outline" className="self-start" onClick={copiar}>
          <Copy />
          {area.copiar.etiqueta}
        </Button>
      ) : null}
      {area.grupos.map((grupo) => (
        // Solo el primer grupo puede ir sin título.
        <fieldset key={grupo.titulo ?? "general"} className="flex flex-col gap-3">
          {grupo.titulo ? (
            <legend className="mb-1 text-sm font-semibold text-muted-foreground">
              {grupo.titulo}
            </legend>
          ) : null}
          {grupo.disposicion === "calculadora" ? (
            <CamposCalculadora dibujar={dibujarClave} />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {grupo.campos.map((campo) => dibujarCampo(campo))}
            </div>
          )}
        </fieldset>
      ))}
      {editaAlguno && conGuardar ? (
        <div className="flex justify-end">
          <Button
            type="button"
            disabled={onGuardar == null || guardando || resultado?.estado !== "sin-guardar"}
            onClick={() => void onGuardar?.()}
          >
            <Save />
            Guardar
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Producto (`disposicion: "calculadora"`): mismo diseño que el ingreso de la
 * calculadora de Cotización (`CalculadoraMedidas` de `pricing/shared`): bloque
 * Volumen (unidad de medida y largo, ancho y alto) en la primera fila y, abajo,
 * bloque Peso y Cantidad a todo el ancho.
 */
function CamposCalculadora({ dibujar }: { dibujar: (clave: string, clase?: string) => ReactNode }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="grid gap-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(10.5rem,1fr)_minmax(0,2fr)]">
          <p className="text-sm font-medium sm:col-span-2">Volumen</p>
          {dibujar("unidadMedida", "min-w-0")}
          <div className="grid grid-cols-3 gap-2">
            {dibujar("largo", "min-w-0")}
            {dibujar("ancho", "min-w-0")}
            {dibujar("alto", "min-w-0")}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <p className="col-span-2 text-sm font-medium">Peso y bultos</p>
          {dibujar("pesoTotal", "min-w-0")}
          {dibujar("cantidad", "min-w-0")}
        </div>
      </div>
    </div>
  );
}
