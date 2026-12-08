"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import * as React from "react";
import { Button } from "@/shared/components/ui/button";
import { type PropsActividad, TarjetaActividad } from "../../shared/components/tarjeta-actividad";
import type { GestionActividad } from "../../shared/lib/gestion-actividades";
import { DATOS_SEGURO, LINK_PROVEEDOR_SEGURO } from "../lib/seguro";

/* ==========================================================================
 * SEGURO · OPS 9.4 (#412)
 *
 * Con embarque, la conecta `guia-final.tsx` (#499): `DatosParaProveedor` recibe
 * los datos reales y el documento se sube a la coordinación.
 * Antes de los campos (subir el documento del proveedor, `lib/gestion-actividades.ts`):
 * los datos del embarque con botón para copiar cada uno (o todos) y el botón
 * «Redirección» a la plataforma del proveedor (`LINK_PROVEEDOR_SEGURO`).
 * Sin datos todavía: cada valor se ve "—" y no se copia.
 * ========================================================================== */

const SIN_VALOR = "—";

/** Copia al portapapeles y marca el botón como copiado unos segundos. */
function useCopiar() {
  const [copiado, setCopiado] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (copiado === null) return;
    const temporizador = setTimeout(() => setCopiado(null), 1500);
    return () => clearTimeout(temporizador);
  }, [copiado]);

  const copiar = React.useCallback((clave: string, texto: string) => {
    void navigator.clipboard.writeText(texto).then(() => setCopiado(clave));
  }, []);

  return { copiado, copiar };
}

/** Datos para copiar; `valores` (por etiqueta) son los del embarque (OPS 9.4 conectada). */
export function DatosParaProveedor({
  valores = {},
}: {
  valores?: Readonly<Record<string, string>> | undefined;
}) {
  const { copiado, copiar } = useCopiar();
  // Sin datos del embarque (maqueta): cada valor se ve "—".
  const datos = DATOS_SEGURO.map((dato) => ({
    ...dato,
    valor: valores[dato.label]?.trim() || SIN_VALOR,
  }));
  const conValor = datos.filter((dato) => dato.valor !== SIN_VALOR);
  const todos = conValor.map((dato) => `${dato.label}: ${dato.valor}`).join("\n");

  return (
    <section aria-labelledby="seguro-datos" className="space-y-2 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 id="seguro-datos" className="text-sm font-semibold">
            Datos para el proveedor de seguros
          </h4>
          <p className="text-xs text-muted-foreground">
            Copiar y pegar en la plataforma del proveedor. Después, subir el documento emitido.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={conValor.length === 0}
            onClick={() => copiar("todos", todos)}
          >
            {copiado === "todos" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copiado === "todos" ? "Copiado" : "Copiar todo"}
          </Button>
          {LINK_PROVEEDOR_SEGURO ? (
            <Button asChild size="sm">
              <a href={LINK_PROVEEDOR_SEGURO} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden="true" />
                Redirección
              </a>
            </Button>
          ) : (
            <Button type="button" size="sm" disabled title="Link del proveedor pendiente">
              <ExternalLink aria-hidden="true" />
              Redirección
            </Button>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {datos.map((dato) => {
          const vacio = dato.valor === SIN_VALOR;
          const estaCopiado = copiado === dato.label;
          return (
            <div
              key={dato.label}
              className="flex min-w-0 items-center gap-2 rounded-md border bg-background/40 px-3 py-1.5"
            >
              <div className="min-w-0 flex-1">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {dato.label}
                </dt>
                <dd className="truncate text-sm font-semibold">{dato.valor}</dd>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 shrink-0"
                disabled={vacio}
                aria-label={`Copiar ${dato.label}`}
                title={estaCopiado ? "Copiado" : "Copiar"}
                onClick={() => copiar(dato.label, dato.valor)}
              >
                {estaCopiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              </Button>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export function GestionSeguro(props: PropsActividad & { gestion: GestionActividad }) {
  return <TarjetaActividad {...props} antesDeCampos={<DatosParaProveedor />} />;
}
