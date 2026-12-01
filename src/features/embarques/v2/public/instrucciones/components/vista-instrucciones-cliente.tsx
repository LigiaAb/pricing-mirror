"use client";

import { CheckCircle } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { VistaInstrucciones } from "../../../shared/components/instrucciones/vista-instrucciones";

/** Vista del cliente (la que abre con el link). Maqueta: sin API, botones deshabilitados. */
export function VistaInstruccionesCliente() {
  return (
    <VistaInstrucciones
      actor="cliente"
      acciones={
        <Button type="button" variant="success" disabled>
          <CheckCircle />
          Completar
        </Button>
      }
    />
  );
}
