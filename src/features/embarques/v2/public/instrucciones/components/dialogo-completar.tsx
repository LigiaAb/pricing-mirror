"use client";

import { Download, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { MAX_FILE_SIZE_MB } from "@/features/embarques/lib/constantes";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { ZonaPdf } from "../../../shared/components/instrucciones/documentos-area";

/**
 * «Subir instructivo firmado» del cliente (antes «Completar», #385), como `SubirInstructivoModal` de v1: con todas
 * las áreas completas, el cliente descarga el formulario (PDF de lo guardado),
 * lo firma y lo sube; «Subir y enviar» guarda el instructivo firmado y la
 * carta con estado Completada. Después ya no puede modificarla.
 */
export function DialogoCompletar({
  pendientes,
  completar,
  completando,
  descargarPdf,
  generandoPdf,
}: {
  /** Áreas que aún no están completas (títulos). */
  pendientes: readonly string[];
  /** Sube el instructivo firmado y completa la carta; `true` si quedó completada. */
  completar: (instructivo: File) => Promise<boolean>;
  completando: boolean;
  /** Descarga el formulario para firmar. */
  descargarPdf: (borrador: boolean) => Promise<void>;
  generandoPdf: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [error, setError] = useState("");
  const faltan = pendientes.length > 0;
  const ocupado = completando || generandoPdf;

  const elegir = (nuevo: File) => {
    if (nuevo.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`El archivo supera el tamaño máximo permitido (${MAX_FILE_SIZE_MB} MB).`);
      return;
    }
    setError("");
    setArchivo(nuevo);
  };

  return (
    <>
      {/* Descarga aparte (además de la del diálogo): con áreas pendientes sale como borrador. */}
      <Button
        type="button"
        variant="outline"
        disabled={ocupado}
        title={faltan ? "Borrador: aún hay áreas sin completar" : undefined}
        onClick={() => {
          descargarPdf(faltan).catch(() =>
            toast.error("No se pudo generar el PDF. Intente nuevamente."),
          );
        }}
      >
        {generandoPdf ? <Loader2 className="animate-spin" /> : <Download />}
        {generandoPdf ? "Generando PDF..." : `Descargar formulario${faltan ? " (borrador)" : ""}`}
      </Button>
      <Button
        type="button"
        variant="success"
        disabled={faltan}
        title={faltan ? `Complete y guarde: ${pendientes.join(", ")}` : undefined}
        onClick={() => {
          setArchivo(null);
          setError("");
          setAbierto(true);
        }}
      >
        <Upload />
        Subir instructivo firmado
      </Button>
      <Dialog open={abierto} onOpenChange={(abrir) => !ocupado && setAbierto(abrir)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Subir instructivo de embarque firmado</DialogTitle>
            <DialogDescription>
              1. Descargue el formulario, 2. verifique los datos, 3. fírmelo y súbalo aquí. Al
              subirlo, sus instrucciones se envían a su ejecutivo y ya no podrá modificarlas.
            </DialogDescription>
          </DialogHeader>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={ocupado}
            onClick={() => {
              setError("");
              descargarPdf(faltan).catch(() =>
                setError("No se pudo generar el PDF. Intente nuevamente."),
              );
            }}
          >
            {generandoPdf ? <Loader2 className="animate-spin" /> : <Download />}
            {generandoPdf ? "Generando PDF..." : "Descargar formulario"}
          </Button>

          {archivo ? (
            <div className="flex items-center justify-between gap-2 rounded-md border p-3">
              <div className="flex min-w-0 items-center gap-2">
                {completando ? (
                  <Loader2 className="size-5 shrink-0 animate-spin text-primary" />
                ) : (
                  <FileText className="size-5 shrink-0 text-primary" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{archivo.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {completando ? "Procesando..." : "Listo para subir"}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={completando}
                aria-label="Quitar archivo"
                onClick={() => setArchivo(null)}
              >
                <Trash2 />
              </Button>
            </div>
          ) : (
            <ZonaPdf
              onArchivo={elegir}
              etiqueta="Arrastre el PDF firmado aquí o haga clic para seleccionarlo"
            />
          )}

          {error ? <p className="text-xs text-destructive">{error}</p> : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={ocupado}
              onClick={() => setAbierto(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="success"
              disabled={archivo == null || faltan || ocupado}
              onClick={async () => {
                if (archivo == null || !(await completar(archivo))) return;
                setAbierto(false);
              }}
            >
              {completando ? <Loader2 className="animate-spin" /> : <Upload />}
              {completando ? "Enviando..." : "Subir y enviar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
