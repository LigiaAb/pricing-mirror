"use client";

import { Plus, Save, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { editaCampo } from "../../lib/instrucciones/areas";
import { VALORES_MAQUETA } from "../../lib/instrucciones/datos-maqueta";
import type {
  ActorInstrucciones,
  AreaInstruccion,
  CampoInstruccion,
} from "../../lib/instrucciones/tipos";
import type { CampoGestion, TipoCampo } from "../../lib/interacciones";
import { CampoPorTipo } from "../campos";
import { Pendiente, SoloConsulta } from "../utils";

/* ==========================================================================
 * FORMULARIO DE UN ÁREA DE LA CARTA (MAQUETA)
 *
 * Dibuja los grupos de campos del área con `CampoPorTipo` (los mismos campos
 * que el resto de v2). Un campo que el actor no edita (`editaCampo`) sale
 * deshabilitado con «Solo consulta». Cada área tiene su «Guardar», como cada
 * sección del módulo actual (deshabilitado en la maqueta: cada campo guarda su
 * valor solo en pantalla). Si el actor no edita ningún campo, no hay «Guardar».
 *
 * Selectores con «Nuevo» (`campo.nuevo`) y campos que dependen de ellos
 * (`campo.requiere`), como la entidad y el contacto del módulo actual: un campo
 * se habilita solo con un valor elegido en su selector o en modo «Nuevo»;
 * «Nuevo» (alterna con «Cancelar») bloquea el selector y vacía lo que depende
 * de él.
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
  };
}

export function FormularioArea({
  area,
  actor,
}: {
  area: AreaInstruccion;
  actor: ActorInstrucciones;
}) {
  const valores = VALORES_MAQUETA[area.id] ?? {};
  /** Valor elegido en cada selector (habilita los campos que dependen de él). */
  const [seleccion, setSeleccion] = useState<Record<string, string>>(() => ({ ...valores }));
  /** Selectores en modo «Nuevo». */
  const [nuevos, setNuevos] = useState<ReadonlySet<string>>(() => new Set());

  if (area.grupos.length === 0) {
    return <Pendiente texto="Los campos de esta área se agregan en el paso 5." />;
  }

  const porClave = new Map(area.grupos.flatMap((g) => g.campos).map((c) => [c.key, c]));
  const requiereDe = (clave: string | undefined) =>
    clave == null ? undefined : porClave.get(clave)?.requiere;
  /**
   * El selector tiene valor (o está en «Nuevo») y lo de arriba también. Su
   * valor no cuenta si un selector de arriba está en «Nuevo» (quedó vacío).
   */
  const activo = (clave: string): boolean =>
    (nuevos.has(clave) || (Boolean(seleccion[clave]) && !enNuevo(requiereDe(clave)))) &&
    (requiereDe(clave) == null || activo(requiereDe(clave) ?? ""));
  /** La clave o algún selector del que depende está en «Nuevo». */
  const enNuevo = (clave: string | undefined): boolean =>
    clave != null && (nuevos.has(clave) || enNuevo(requiereDe(clave)));
  const desciendeDe = (clave: string, ancestro: string): boolean => {
    const padre = requiereDe(clave);
    return padre != null && (padre === ancestro || desciendeDe(padre, ancestro));
  };
  const alternarNuevo = (clave: string) => {
    if (nuevos.has(clave)) {
      // «Cancelar»: vuelve al valor que tenía y sale de «Nuevo» lo que depende de él.
      setNuevos(new Set([...nuevos].filter((k) => k !== clave && !desciendeDe(k, clave))));
      setSeleccion({ ...seleccion, [clave]: valores[clave] ?? "" });
    } else {
      setNuevos(new Set([...nuevos, clave]));
    }
  };

  const editaAlguno = area.grupos.some((grupo) =>
    grupo.campos.some((campo) => editaCampo(campo, actor)),
  );

  return (
    <div className="flex flex-col gap-5">
      {area.grupos.map((grupo) => (
        // Solo el primer grupo puede ir sin título.
        <fieldset key={grupo.titulo ?? "general"} className="flex flex-col gap-3">
          {grupo.titulo ? (
            <legend className="mb-1 text-sm font-semibold text-muted-foreground">
              {grupo.titulo}
            </legend>
          ) : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {grupo.campos.map((campo) => {
              const permiso = editaCampo(campo, actor);
              const habilitado = campo.requiere == null || activo(campo.requiere);
              const vacio = nuevos.has(campo.key) || enNuevo(campo.requiere);
              const editable = permiso && habilitado && !nuevos.has(campo.key);
              const conNuevo = campo.nuevo === true && permiso && habilitado;
              return (
                <div
                  key={campo.key}
                  className={cn(
                    "flex flex-col gap-1",
                    ANCHO_DOBLE.includes(campo.tipo ?? "texto") && "sm:col-span-2 lg:col-span-3",
                    // Sin selector elegido: se ve que aún no se puede llenar.
                    permiso && !habilitado && "opacity-50",
                  )}
                >
                  <div className="flex items-end gap-2">
                    <div className="min-w-0 flex-1">
                      <CampoPorTipo
                        // Al entrar o salir de «Nuevo» se vuelve a montar con su valor.
                        key={vacio ? "nuevo" : "elegido"}
                        id={`${area.id}-${campo.key}`}
                        campo={aCampoGestion(campo)}
                        soloLectura={!editable}
                        valor={vacio ? undefined : valores[campo.key]}
                        onCambio={
                          campo.nuevo
                            ? (valor) => setSeleccion({ ...seleccion, [campo.key]: valor })
                            : undefined
                        }
                      />
                    </div>
                    {conNuevo ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => alternarNuevo(campo.key)}
                      >
                        {nuevos.has(campo.key) ? <X /> : <Plus />}
                        {nuevos.has(campo.key) ? "Cancelar" : "Nuevo"}
                      </Button>
                    ) : null}
                  </div>
                  {permiso && campo.aplica == null ? null : (
                    <div className="flex flex-wrap items-center gap-2">
                      {permiso ? null : <SoloConsulta />}
                      {campo.aplica ? (
                        <span className="text-xs text-muted-foreground">{campo.aplica}</span>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}
      {editaAlguno ? (
        <div className="flex justify-end">
          <Button type="button" disabled>
            <Save />
            Guardar
          </Button>
        </div>
      ) : null}
    </div>
  );
}
