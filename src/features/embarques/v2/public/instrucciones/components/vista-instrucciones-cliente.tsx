"use client";

import { CheckCircle } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  CatalogosCarta,
  type FuenteCatalogos,
  ProveedorCatalogos,
} from "../../../shared/components/instrucciones/catalogos-carta";
import { VistaInstrucciones } from "../../../shared/components/instrucciones/vista-instrucciones";
import type { CartaReal, GuardadoArea } from "../../../shared/lib/instrucciones/carta-real";
import { DialogoCompletar } from "./dialogo-completar";

/**
 * Vista del cliente (la que abre con el link). Con `carta` (#385) lee y guarda
 * la carta real con los catálogos públicos y «Completar» la cierra; sin ella,
 * maqueta (datos de ejemplo, botones deshabilitados).
 */
export function VistaInstruccionesCliente({
  carta,
}: {
  carta?:
    | {
        datos: CartaReal;
        fuenteCatalogos: FuenteCatalogos;
        guardar: (guardado: GuardadoArea) => Promise<void>;
        guardando: boolean;
        completar: () => Promise<boolean>;
        completando: boolean;
      }
    | undefined;
}) {
  if (carta == null) {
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
  return (
    <ProveedorCatalogos value={carta.fuenteCatalogos}>
      <VistaInstrucciones
        actor="cliente"
        datos={carta.datos}
        onGuardar={carta.guardar}
        guardando={carta.guardando}
        ConCatalogos={CatalogosCarta}
        acciones={({ pendientes }) => (
          <DialogoCompletar
            pendientes={pendientes}
            completar={carta.completar}
            completando={carta.completando}
          />
        )}
      />
    </ProveedorCatalogos>
  );
}
