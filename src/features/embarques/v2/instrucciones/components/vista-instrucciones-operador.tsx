"use client";

import { Link, PlusCircle } from "lucide-react";
import { BannerInformativo } from "@/shared/components/banner-informativo";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { VistaInstrucciones } from "../../shared/components/instrucciones/vista-instrucciones";
import { useCartaInstrucciones } from "../hooks/use-carta-instrucciones";
import { TablaGastos } from "./tabla-gastos";
import { TablaRutas } from "./tabla-rutas";

/**
 * Vista del operador: las áreas del cliente (edita lo mismo que el cliente mientras
 * la carta no está Completada, #416; Facturación en solo consulta) más Gastos,
 * Rutas y Seguimiento.
 *
 * Con `embarqueId` lee y guarda la carta real (#385: Shipper, Consignatario,
 * Notificación, Producto, Facturación, Detalles y Fechas); lo demás sigue con
 * datos de ejemplo. Sin `embarqueId`, maqueta. «Link cliente» y «Crear
 * coordinación» siguen deshabilitados.
 */
export function VistaInstruccionesOperador({
  embarqueId = null,
}: {
  embarqueId?: number | null | undefined;
}) {
  const { datos, sinCarta, cargando, guardar, guardando } = useCartaInstrucciones(embarqueId);

  if (embarqueId != null && sinCarta) {
    return (
      <BannerInformativo
        severidad="warning"
        titulo="Sin carta de instrucciones"
        mensaje="El embarque no tiene cotización: no hay carta de instrucciones que mostrar."
      />
    );
  }
  if (embarqueId != null && (cargando || datos == null)) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <VistaInstrucciones
      actor="operador"
      {...(embarqueId == null || datos == null ? {} : { datos, onGuardar: guardar, guardando })}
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
