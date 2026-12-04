"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useEntidad } from "@/features/entidades/api/use-fetch-entidades";
import { ENTIDAD_SECCIONES } from "@/features/entidades/components/detalle/entidad-secciones";
import { TIPO_ENTIDAD_LABEL, type TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { useObtenerNombresOpcionesCategoriaActual } from "@/features/shell";
import { Button } from "@/shared/components/ui/button";
import { Loader } from "@/shared/components/ui/loader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";

interface EntidadDetalleProps {
  tipo: TipoEntidad;
  entidadId: number | null;
}

export function EntidadDetalle({ tipo, entidadId }: Readonly<EntidadDetalleProps>) {
  const esNuevo = entidadId == null;
  const nombresOpciones = useObtenerNombresOpcionesCategoriaActual();
  const { data: entidad } = useEntidad(entidadId ?? 0, tipo, { enabled: entidadId != null });
  const titulo =
    entidadId != null
      ? `${entidad?.entidad_nombre ?? TIPO_ENTIDAD_LABEL[tipo]} #${entidadId}`
      : `Nuevo ${TIPO_ENTIDAD_LABEL[tipo]}`;

  // Paridad con el legacy: al crear solo se muestra "Información"; en el resto,
  // solo las pestañas cuyo nom_opcion está habilitado para la categoría actual
  // (p. ej. Pre-Proveedor no trae "Relacion" ni "Tarifas").
  const secciones = useMemo(() => {
    if (!nombresOpciones) return [];
    if (esNuevo) return ENTIDAD_SECCIONES.filter((s) => s.key === "informacion");
    return ENTIDAD_SECCIONES.filter((s) => nombresOpciones.has(s.nomOpcion));
  }, [nombresOpciones, esNuevo]);

  const [tab, setTab] = useState("informacion");
  useEffect(() => {
    const primera = secciones[0];
    if (primera && !secciones.some((s) => s.key === tab)) {
      setTab(primera.key);
    }
  }, [secciones, tab]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => window.history.back()}
          className="text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Regresar
        </Button>
        <h2 className="text-lg font-semibold text-foreground">{titulo}</h2>
      </div>
      {secciones.length === 0 ? (
        <Loader />
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            {secciones.map((seccion) => (
              <TabsTrigger key={seccion.key} value={seccion.key}>
                {seccion.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {secciones.map((seccion) => (
            <TabsContent key={seccion.key} value={seccion.key}>
              <seccion.Component tipo={tipo} entidadId={entidadId} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}
