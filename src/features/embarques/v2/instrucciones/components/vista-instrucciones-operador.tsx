"use client";

import { Link, PlusCircle } from "lucide-react";
import { useState } from "react";
import { BannerInformativo } from "@/shared/components/banner-informativo";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import {
  CatalogosCarta,
  ProveedorCatalogos,
} from "../../shared/components/instrucciones/catalogos-carta";
import { VistaInstrucciones } from "../../shared/components/instrucciones/vista-instrucciones";
import { useCartaInstrucciones } from "../hooks/use-carta-instrucciones";
import { useGastosOperador } from "../hooks/use-gastos-operador";
import { type RutasOperador, useRutasOperador } from "../hooks/use-rutas-operador";
import { cambiosRuta } from "../lib/rutas";
import {
  type ContactoSeguimiento,
  DialogoContactoSeguimiento,
} from "./dialogo-contacto-seguimiento";
import { DialogoCrearCoordinacion } from "./dialogo-crear-coordinacion";
import { DialogoLinkCliente } from "./dialogo-link-cliente";
import { TablaGastos } from "./tabla-gastos";
import { TablaRutas } from "./tabla-rutas";

/**
 * Vista del operador: las áreas del cliente (edita lo mismo que el cliente mientras
 * la carta no está Completada, #416; Facturación en solo consulta) más Gastos,
 * Rutas y Seguimiento.
 *
 * Con `embarqueId` lee y guarda la carta real (#385: Shipper, Consignatario,
 * Notificación, Producto, Facturación, Detalles y Fechas) y las Rutas del
 * embarque (`useRutasOperador`: las del Scalling de la cotización) y sus
 * Gastos (`useGastosOperador`: copiados de la cotización) y el Seguimiento
 * (actividades del embarque, con «Nuevo» / «Editar» contacto). Los selects usan los catálogos del módulo actual
 * (`CatalogosCarta`, con llenado automático). «Link cliente» genera el link de
 * la vista del cliente de v2 (`DialogoLinkCliente`); «Crear coordinación»
 * (`DialogoCrearCoordinacion`) se habilita con todas las áreas completas y
 * guardadas. Sin `embarqueId`, maqueta.
 */
export function VistaInstruccionesOperador({
  embarqueId = null,
}: {
  embarqueId?: number | null | undefined;
}) {
  const {
    datos,
    fuenteCatalogos,
    link,
    sinCarta,
    cargando,
    guardar,
    guardando,
    documentos,
    seguimiento,
    crear,
    bitacora,
  } = useCartaInstrucciones(embarqueId);
  const [contacto, setContacto] = useState<ContactoSeguimiento | null>(null);
  const rutasServidor = useRutasOperador(embarqueId);
  const gastos = useGastosOperador(embarqueId);

  // Bitácora: cada tramo guardado (campos que cambiaron) y cada documento subido.
  const rutas: RutasOperador = {
    ...rutasServidor,
    guardar: async (fila, indice, valores) => {
      const ok = await rutasServidor.guardar(fila, indice, valores);
      if (ok) {
        void bitacora.registrar({
          area: "rutas",
          accion: fila.id == null ? "agrego" : "edito",
          cambios: cambiosRuta(fila, valores, rutasServidor.opciones, indice),
        });
      }
      return ok;
    },
  };
  const documentosConBitacora: typeof documentos = {
    ...documentos,
    acciones: {
      ...documentos.acciones,
      guardar: async (doc, archivo, descripcion) => {
        const previo = documentos.subidos[doc.key]?.urlArchivo ?? "";
        // Si falla, lanza (la tarjeta muestra el error) y no se registra.
        await documentos.acciones.guardar(doc, archivo, descripcion);
        void bitacora.registrar({
          area: "documentos",
          accion: "subio",
          cambios: [
            {
              campo: doc.nombre,
              antes: previo.split(/[\\/]/).pop() ?? "",
              despues: archivo.name,
            },
          ],
        });
      },
    },
  };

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
    <ProveedorCatalogos value={fuenteCatalogos}>
      <VistaInstrucciones
        actor="operador"
        {...(embarqueId == null || datos == null
          ? {}
          : {
              datos,
              onGuardar: guardar,
              guardando,
              ConCatalogos: CatalogosCarta,
              documentos: documentosConBitacora,
              bitacora: bitacora.entradas ?? [],
              registro: {
                ...seguimiento,
                registrar: async (valores) => {
                  const ok = await seguimiento.registrar(valores);
                  if (ok) {
                    void bitacora.registrar({
                      area: "seguimiento",
                      accion: "agrego",
                      cambios: [
                        { campo: "Seguimiento", antes: "", despues: valores.descripcion ?? "" },
                      ],
                    });
                  }
                  return ok;
                },
                alBoton: (_campo, boton, valor) =>
                  setContacto({ id: boton === "editar" ? valor : "" }),
              },
            })}
        contenido={{
          gastos: <TablaGastos gastos={embarqueId == null ? undefined : gastos} />,
          rutas: <TablaRutas rutas={embarqueId == null ? undefined : rutas} />,
        }}
        acciones={({ pendientes }) => (
          <>
            {embarqueId == null || datos == null ? (
              <Button type="button" variant="outline" disabled>
                <Link />
                Link cliente
              </Button>
            ) : (
              <DialogoLinkCliente {...link} cartaCompletada={datos.carta.estado === "completada"} />
            )}
            {embarqueId == null || datos == null ? (
              <Button type="button" variant="success" disabled>
                <PlusCircle />
                Crear coordinación
              </Button>
            ) : (
              <DialogoCrearCoordinacion
                embarqueId={embarqueId}
                crear={crear}
                pendientes={pendientes}
              />
            )}
          </>
        )}
      />
      <DialogoContactoSeguimiento
        contacto={contacto}
        seguimiento={seguimiento}
        onCerrar={() => setContacto(null)}
      />
    </ProveedorCatalogos>
  );
}
