"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BannerInformativo } from "@/shared/components/banner-informativo";
import { Button } from "@/shared/components/ui/button";
import { decodeId } from "@/shared/lib/sqids";
import { VistaInstruccionesOperador } from "./vista-instrucciones-operador";

/**
 * Página de la carta de un embarque para el operador: `<ruta de la lista>/[id]`,
 * con el id encriptado (`encodeId`) que pone «Ver» de `ListaInstrucciones`.
 * «Volver a la lista» quita el último segmento de la ruta.
 */
export function PaginaInstruccionesOperador({ id }: { id: string }) {
  const embarqueId = decodeId(id);
  const rutaLista = (usePathname() ?? "").replace(/\/[^/]+\/?$/, "") || "/";

  return (
    <div className="flex flex-col gap-3">
      <Button asChild variant="ghost" className="self-start">
        <Link href={rutaLista}>
          <ArrowLeft />
          Volver a la lista
        </Link>
      </Button>
      {embarqueId == null ? (
        <BannerInformativo
          severidad="error"
          titulo="Embarque no encontrado"
          mensaje="El enlace no corresponde a ningún embarque. Vuelva a la lista y ábralo desde ahí."
        />
      ) : (
        <VistaInstruccionesOperador key={embarqueId} embarqueId={embarqueId} />
      )}
    </div>
  );
}
