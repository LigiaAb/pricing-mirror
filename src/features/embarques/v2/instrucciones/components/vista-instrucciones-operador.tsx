"use client";

import { Link, PlusCircle } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { VistaInstrucciones } from "../../shared/components/instrucciones/vista-instrucciones";

/** Vista del operador. Maqueta: sin API, botones deshabilitados. */
export function VistaInstruccionesOperador() {
  return (
    <VistaInstrucciones
      actor="operador"
      acciones={
        <>
          <Button type="button" variant="outline" disabled>
            <Link />
            Link cliente
          </Button>
          <Button type="button" variant="success" disabled>
            <PlusCircle />
            Crear coordinación
          </Button>
        </>
      }
    />
  );
}
