"use client";

import { Check, Copy, Link, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

/**
 * «Link cliente» del operador (#385): genera el link de la vista del cliente de
 * v2, con la opción de enviarlo por correo (como v1), y lo deja para copiar.
 * Deshabilitado con la carta Completada (el back ya no genera links).
 */
export function DialogoLinkCliente({
  link,
  generar,
  generando,
  limpiar,
  cartaCompletada,
}: {
  link: string;
  generar: (enviarNotificacion: boolean) => Promise<void>;
  generando: boolean;
  limpiar: () => void;
  cartaCompletada: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [enviarCorreo, setEnviarCorreo] = useState(true);
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={cartaCompletada}
        title={cartaCompletada ? "La carta ya está completada" : undefined}
        onClick={() => {
          limpiar();
          setCopiado(false);
          setAbierto(true);
        }}
      >
        <Link />
        Link cliente
      </Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Link del cliente</DialogTitle>
            <DialogDescription>
              El cliente llena sus instrucciones con este link. Si se vence, genere uno nuevo y
              compártalo otra vez.
            </DialogDescription>
          </DialogHeader>
          {/* biome-ignore lint/a11y/noLabelWithoutControl: Checkbox envuelve un input nativo. */}
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={enviarCorreo}
              onCheckedChange={(marcado: boolean | "indeterminate") =>
                setEnviarCorreo(marcado === true)
              }
            />
            Enviar el link por correo al cliente
          </label>
          {link ? (
            <div className="flex flex-col gap-1">
              <Label htmlFor="link-cliente">Link generado</Label>
              <div className="flex gap-2">
                <Input id="link-cliente" readOnly value={link} className="min-w-0 flex-1" />
                <Button type="button" variant="outline" onClick={() => void copiar()}>
                  {copiado ? <Check /> : <Copy />}
                  {copiado ? "Copiado" : "Copiar"}
                </Button>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAbierto(false)}>
              Cerrar
            </Button>
            <Button
              type="button"
              disabled={generando}
              onClick={() => {
                setCopiado(false);
                void generar(enviarCorreo);
              }}
            >
              {generando ? <Loader2 className="animate-spin" /> : <Link />}
              {link ? "Generar otro" : "Generar link"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
