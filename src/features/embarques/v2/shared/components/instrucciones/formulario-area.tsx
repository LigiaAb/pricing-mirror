"use client";

import { Save } from "lucide-react";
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
  if (area.grupos.length === 0) {
    return <Pendiente texto="Los campos de esta área se agregan en el paso 5." />;
  }
  const valores = VALORES_MAQUETA[area.id] ?? {};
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
              const editable = editaCampo(campo, actor);
              return (
                <div
                  key={campo.key}
                  className={cn(
                    "flex flex-col gap-1",
                    ANCHO_DOBLE.includes(campo.tipo ?? "texto") && "sm:col-span-2 lg:col-span-3",
                  )}
                >
                  <CampoPorTipo
                    id={`${area.id}-${campo.key}`}
                    campo={aCampoGestion(campo)}
                    soloLectura={!editable}
                    valor={valores[campo.key]}
                  />
                  {editable && campo.aplica == null ? null : (
                    <div className="flex flex-wrap items-center gap-2">
                      {editable ? null : <SoloConsulta />}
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
