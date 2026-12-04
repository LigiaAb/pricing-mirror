"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  PantallaGestionCompletada,
  PantallaLinkExpirado,
} from "@/features/embarques/components/public/pantallas-estado";
import { type CliInfo, parseCliInfo } from "@/features/embarques/lib/cli-info";
import { setPublicSession } from "@/shared/api/public-session";
import { BannerInformativo } from "@/shared/components/banner-informativo";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { PARAM_TOKEN_CLIENTE } from "../../../shared/lib/instrucciones/link";
import { useCartaCliente } from "../hooks/use-carta-cliente";
import { VistaInstruccionesCliente } from "./vista-instrucciones-cliente";

/**
 * Página pública de la carta (`/public/cts-instrucciones?cli_inf=<token>`, #385).
 * Sin lista: el cliente solo entra con su link. Lee el token (`parseCliInfo`,
 * como v1), consulta la carta con el endpoint público y muestra:
 *   - «Enlace inválido» si el token no trae un embarque;
 *   - «Formulario registrado» si la carta ya está Completada (1002 o estado 83);
 *   - «Link expirado» si el back rechaza el token (1003);
 *   - si no, la carta: lee, guarda cada área y «Completar» (`useCartaCliente`);
 *     al completar, «Formulario registrado».
 * Las pantallas de estado son las de v1 (`pantallas-estado.tsx`).
 */
export function PaginaInstruccionesCliente() {
  const searchParams = useSearchParams();
  const cliInfo = useMemo(
    () => parseCliInfo(searchParams?.get(PARAM_TOKEN_CLIENTE)),
    [searchParams],
  );
  const embarqueId = Number(cliInfo?.embarque_id);

  if (!cliInfo || !Number.isSafeInteger(embarqueId) || embarqueId <= 0) {
    return (
      <main className="grid min-h-[70vh] place-items-center p-4">
        <BannerInformativo
          severidad="error"
          titulo="Enlace inválido"
          mensaje="El enlace no contiene un embarque válido. Solicite un nuevo enlace a su ejecutivo."
        />
      </main>
    );
  }

  return (
    <CartaDelCliente key={cliInfo.token_interaccion} embarqueId={embarqueId} cliInfo={cliInfo} />
  );
}

function CartaDelCliente({ embarqueId, cliInfo }: { embarqueId: number; cliInfo: CliInfo }) {
  // Como v1: el token se fija antes de habilitar las consultas públicas.
  const [tokenListo, setTokenListo] = useState(false);
  useEffect(() => {
    setPublicSession(
      cliInfo.token_interaccion,
      String(cliInfo.version_app ?? cliInfo.app_version ?? "0.0.2"),
    );
    setTokenListo(true);
  }, [cliInfo]);

  const carta = useCartaCliente({ embarqueId, cliInfo, tokenReady: tokenListo });

  if (carta.completada) {
    return <PantallaGestionCompletada mensaje={carta.mensajeCompletada} />;
  }
  if (carta.tokenExpirado) {
    return <PantallaLinkExpirado />;
  }
  if (carta.cargando || carta.datos == null) {
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </main>
    );
  }
  return (
    <main className="mx-auto w-full max-w-6xl p-4">
      <VistaInstruccionesCliente carta={{ ...carta, datos: carta.datos }} />
    </main>
  );
}
