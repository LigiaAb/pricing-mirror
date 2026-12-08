"use client";

import { Download, Upload } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  CatalogosCarta,
  type FuenteCatalogos,
  ProveedorCatalogos,
} from "../../../shared/components/instrucciones/catalogos-carta";
import type { AccionesDocumentos } from "../../../shared/components/instrucciones/documentos-area";
import { VistaInstrucciones } from "../../../shared/components/instrucciones/vista-instrucciones";
import type { CartaReal, GuardadoArea } from "../../../shared/lib/instrucciones/carta-real";
import type { DocumentosSubidos } from "../../../shared/lib/instrucciones/documentos";
import type { ValoresArea } from "../../../shared/lib/instrucciones/estado";
import type { GastoVenta } from "../lib/gastos-agrupados";
import { DialogoCompletar } from "./dialogo-completar";
import { TablaGastosAgrupados } from "./tabla-gastos-agrupados";

/**
 * Vista del cliente (la que abre con el link). Con `carta` (#385) lee y guarda
 * la carta real con los catálogos públicos y «Completar» (con el instructivo
 * firmado) la cierra, con los documentos del servidor; sin ella, maqueta (datos
 * de ejemplo, botones deshabilitados). Gastos: solo la venta, agrupada como en
 * Cotizaciones (`TablaGastosAgrupados`).
 */
export function VistaInstruccionesCliente({
  carta,
}: {
  carta?:
    | {
        datos: CartaReal;
        fuenteCatalogos: FuenteCatalogos;
        guardar: (guardado: GuardadoArea) => Promise<ValoresArea | undefined>;
        guardando: boolean;
        completar: (instructivo: File) => Promise<boolean>;
        completando: boolean;
        descargarPdf: (borrador: boolean) => Promise<void>;
        generandoPdf: boolean;
        documentos: { subidos: DocumentosSubidos; acciones: AccionesDocumentos };
        gastos: { lista: readonly GastoVenta[]; cargando: boolean };
      }
    | undefined;
}) {
  if (carta == null) {
    return (
      <VistaInstrucciones
        actor="cliente"
        contenido={{ gastos: <TablaGastosAgrupados /> }}
        acciones={
          <>
            <Button type="button" variant="outline" disabled>
              <Download />
              Descargar formulario
            </Button>
            <Button type="button" variant="success" disabled>
              <Upload />
              Subir instructivo firmado
            </Button>
          </>
        }
      />
    );
  }
  return (
    <ProveedorCatalogos value={carta.fuenteCatalogos}>
      <VistaInstrucciones
        actor="cliente"
        datos={carta.datos}
        contenido={{ gastos: <TablaGastosAgrupados gastos={carta.gastos} /> }}
        onGuardar={carta.guardar}
        guardando={carta.guardando}
        ConCatalogos={CatalogosCarta}
        documentos={carta.documentos}
        acciones={({ pendientes }) => (
          <DialogoCompletar
            pendientes={pendientes}
            completar={carta.completar}
            completando={carta.completando}
            descargarPdf={carta.descargarPdf}
            generandoPdf={carta.generandoPdf}
          />
        )}
      />
    </ProveedorCatalogos>
  );
}
