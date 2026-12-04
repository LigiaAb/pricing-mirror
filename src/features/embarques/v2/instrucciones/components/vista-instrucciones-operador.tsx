"use client";

import { Link, PlusCircle } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { VistaInstrucciones } from "../../shared/components/instrucciones/vista-instrucciones";
import { TablaGastos } from "./tabla-gastos";
import { TablaRutas } from "./tabla-rutas";

/**
 * Vista del operador: las áreas del cliente (edita lo mismo que el cliente mientras
 * la carta no está Completada, #416; Facturación en solo consulta) más Gastos,
 * Rutas y Seguimiento. Maqueta: sin API, botones deshabilitados.
 */
export function VistaInstruccionesOperador() {
  return (
    <VistaInstrucciones
      actor="operador"
      contenido={{ gastos: <TablaGastos />, rutas: <TablaRutas /> }}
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
