"use client";

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  FileUp,
  FileWarning,
  type LucideIcon,
  Pencil,
  RefreshCcw,
  Save,
  Server,
  Upload,
  UploadCloud,
  X,
} from "lucide-react";
import type * as React from "react";
import { useRef, useState } from "react";
import { BannerInformativo } from "@/shared/components/banner-informativo";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { cn } from "@/shared/lib/utils";
import {
  type DocumentoCarta,
  type DocumentoSubido,
  type DocumentosSubidos,
  documentosDe,
  documentosFaltantes,
} from "../../lib/instrucciones/documentos";
import type { ActorInstrucciones, CondicionInstruccion } from "../../lib/instrucciones/tipos";

/* ==========================================================================
 * ÁREA DE DOCUMENTOS DE LA CARTA (MAQUETA)
 *
 * Como el módulo actual, el cliente y el operador ven pantallas distintas
 * (qué documentos ve cada uno: `documentosDe`):
 *   - cliente (`documentos-publicas.tsx`, `documento-requerido-card.tsx`): un
 *     aviso «Documento obligatorio pendiente» por documento y una tarjeta por
 *     documento: pendiente (borde rojo, descripción opcional y zona para el
 *     PDF) o «En Servidor» (borde verde, Ver PDF y Editar con «Actualizar
 *     Documento»);
 *   - operador (`secciones/documentos.tsx`): aviso «Documentos obligatorios
 *     pendientes» y secciones colapsables con recarga: «Documentos Subidos»
 *     (`documento-subido-card.tsx`: Ver PDF y «Editar documento»), «Documentos
 *     Obligatorios» y «Documentos Pendientes» de CROPA
 *     (`documento-pendiente-card.tsx`: descripción, zona para el PDF y Guardar).
 * Con `acciones` (#385, carta real: `useAccionesDocumentos`) Guardar, Ver PDF,
 * Editar y Recargar usan el servidor; sin ellas (maqueta), elegir un PDF solo
 * lo muestra en la tarjeta y esos botones están deshabilitados.
 * ========================================================================== */

/** Lo que hace cada tarjeta con el servidor (#385). */
export type AccionesDocumentos = {
  /** Sube el PDF y lo registra como ese documento (o lo reemplaza); falla con excepción. */
  guardar: (doc: DocumentoCarta, archivo: File, descripcion: string) => Promise<void>;
  /** Abre el PDF guardado. */
  ver: (urlArchivo: string) => Promise<void>;
  recargar: () => Promise<unknown>;
  cargando: boolean;
};

/** Guardar de una tarjeta: estado y mensaje de error propios (como `documento-requerido-card.tsx`). */
function useGuardarDocumento(acciones: AccionesDocumentos | undefined, doc: DocumentoCarta) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const guardar = async (archivo: File, descripcion: string): Promise<boolean> => {
    if (acciones == null) return false;
    setGuardando(true);
    setError("");
    try {
      await acciones.guardar(doc, archivo, descripcion);
      return true;
    } catch {
      setError(`No se pudo guardar "${doc.nombreCliente ?? doc.nombre}". Intente nuevamente.`);
      return false;
    } finally {
      setGuardando(false);
    }
  };
  const ver = (urlArchivo: string) => {
    setError("");
    acciones?.ver(urlArchivo).catch(() => setError("No se pudo abrir el PDF."));
  };
  return { guardando, error, guardar, ver };
}

/** `MAX_FILE_SIZE_MB` del módulo actual. */
const MAXIMO_MB = 10;

/** Zona para arrastrar o elegir un PDF (como `FileDropzone` del módulo actual). */
export function ZonaPdf({
  onArchivo,
  compacta = false,
  etiqueta = "Arrastra el PDF aquí o haz clic para seleccionar",
}: {
  onArchivo: (archivo: File) => void;
  compacta?: boolean;
  etiqueta?: string;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [encima, setEncima] = useState(false);
  const recibir = (archivo: File | undefined) => {
    if (archivo?.type === "application/pdf" || archivo?.name.toLowerCase().endsWith(".pdf")) {
      onArchivo(archivo);
    }
  };

  return (
    <button
      type="button"
      className={cn(
        "flex w-full cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 text-center transition-colors hover:border-primary",
        compacta ? "py-2" : "py-6",
        encima ? "border-primary bg-primary/5" : "border-input bg-muted/30",
      )}
      onClick={() => entrada.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setEncima(true);
      }}
      onDragLeave={() => setEncima(false)}
      onDrop={(e) => {
        e.preventDefault();
        setEncima(false);
        recibir(e.dataTransfer.files[0]);
      }}
    >
      <input
        ref={entrada}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          recibir(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <UploadCloud
        className={cn("text-muted-foreground opacity-80", compacta ? "size-5" : "size-7")}
      />
      <span className={cn("font-medium", compacta ? "text-xs" : "text-sm")}>
        {encima ? "Suelta el archivo aquí..." : etiqueta}
      </span>
      <span className="text-xs text-muted-foreground">Solo PDF · Máximo {MAXIMO_MB} MB</span>
    </button>
  );
}

/** Diálogo para reemplazar el PDF de un documento subido. */
function DialogoEditar({
  doc,
  actor,
  descripcion,
  abierto,
  onAbierto,
  acciones,
}: {
  doc: DocumentoCarta;
  actor: ActorInstrucciones;
  descripcion: string;
  abierto: boolean;
  onAbierto: (abierto: boolean) => void;
  acciones?: AccionesDocumentos | undefined;
}) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [comentario, setComentario] = useState(descripcion);
  const cliente = actor === "cliente";
  const { guardando, error, guardar } = useGuardarDocumento(acciones, doc);
  const reemplazar = async () => {
    if (archivo == null || !(await guardar(archivo, comentario))) return;
    setArchivo(null);
    onAbierto(false);
  };

  return (
    <Dialog
      open={abierto}
      onOpenChange={(abrir) => {
        if (guardando) return;
        setArchivo(null);
        setComentario(descripcion);
        onAbierto(abrir);
      }}
    >
      <DialogContent className={cliente ? undefined : "sm:max-w-md"}>
        <DialogHeader>
          <DialogTitle>
            {cliente
              ? `Actualizar Documento — ${doc.nombreCliente ?? doc.nombre}`
              : `Editar documento: ${doc.nombre}`}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {archivo ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2">
              <span className="break-all text-xs">{archivo.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Quitar archivo"
                onClick={() => setArchivo(null)}
              >
                <X className="size-4" />
              </Button>
            </div>
          ) : (
            <ZonaPdf
              onArchivo={setArchivo}
              etiqueta={
                cliente
                  ? "Arrastra el nuevo PDF aquí o haz clic para seleccionar"
                  : "Arrastra aquí el PDF o haz clic para seleccionar"
              }
            />
          )}
          {cliente ? (
            <Input
              placeholder="Comentario (opcional)"
              value={comentario}
              maxLength={250}
              onChange={(e) => setComentario(e.target.value)}
            />
          ) : (
            <div className="space-y-2">
              <label
                htmlFor={`comentario-${doc.key}`}
                className="text-sm font-medium text-muted-foreground"
              >
                Comentario
              </label>
              <Textarea
                id={`comentario-${doc.key}`}
                placeholder="Agregar un comentario..."
                rows={3}
                value={comentario}
                maxLength={500}
                onChange={(e) => setComentario(e.target.value)}
              />
            </div>
          )}
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
        {cliente ? (
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={guardando}
              onClick={() => onAbierto(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={acciones == null || archivo == null || guardando}
              onClick={reemplazar}
            >
              {guardando ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        ) : archivo ? (
          <Button
            type="button"
            className="w-full gap-2"
            disabled={acciones == null || guardando}
            onClick={reemplazar}
          >
            <Save className="size-4" />
            {guardando ? "Guardando..." : "Reemplazar archivo"}
          </Button>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/** Tarjeta del cliente (`documento-requerido-card.tsx`): pendiente o «En Servidor». */
function TarjetaCliente({
  doc,
  subido,
  acciones,
}: {
  doc: DocumentoCarta;
  subido?: DocumentoSubido;
  acciones?: AccionesDocumentos | undefined;
}) {
  const [descripcion, setDescripcion] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [editar, setEditar] = useState(false);
  const { guardando, error, guardar, ver } = useGuardarDocumento(acciones, doc);

  return (
    <div
      className={cn(
        "flex-1 basis-[280px] rounded-xl border border-l-4 p-4",
        subido ? "border-l-green-600 bg-green-600/5" : "border-l-destructive bg-card",
      )}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {subido ? (
              <CheckCircle2 className="size-5 shrink-0 text-green-600" />
            ) : (
              <FileWarning className="size-5 shrink-0 text-destructive" />
            )}
            <span className="truncate text-sm font-semibold">
              {doc.nombreCliente ?? doc.nombre}
            </span>
          </div>
          {subido ? null : (
            <span className="shrink-0 rounded-full border border-destructive px-2 py-0.5 text-xs font-semibold text-destructive">
              Pendiente
            </span>
          )}
        </div>

        {subido ? (
          subido.descripcion ? (
            <p className="break-words text-xs text-muted-foreground">{subido.descripcion}</p>
          ) : null
        ) : (
          <Input
            placeholder="Descripción (opcional)"
            value={descripcion}
            maxLength={250}
            onChange={(e) => setDescripcion(e.target.value)}
          />
        )}

        {subido ? (
          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1 rounded-full border border-green-600 px-2 py-0.5 text-xs font-semibold text-green-600">
              <CheckCircle2 className="size-3.5" /> En Servidor
            </span>
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title="Ver PDF"
                disabled={acciones == null || !subido.urlArchivo}
                onClick={() => ver(subido.urlArchivo ?? "")}
              >
                <Eye className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title="Editar"
                onClick={() => setEditar(true)}
              >
                <Pencil className="size-4" />
              </Button>
            </div>
          </div>
        ) : archivo ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <FileText className="size-4 shrink-0 text-destructive" />
              <span className="break-all text-xs">{archivo.name}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                size="sm"
                disabled={acciones == null || guardando}
                onClick={async () => {
                  if (await guardar(archivo, descripcion)) setArchivo(null);
                }}
              >
                <Upload className="size-4" />
                {guardando ? "Guardando..." : "Guardar"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title="Quitar archivo"
                disabled={guardando}
                onClick={() => setArchivo(null)}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
        ) : (
          <ZonaPdf onArchivo={setArchivo} compacta />
        )}
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </div>
      {subido ? (
        <DialogoEditar
          doc={doc}
          actor="cliente"
          descripcion={subido.descripcion}
          abierto={editar}
          onAbierto={setEditar}
          acciones={acciones}
        />
      ) : null}
    </div>
  );
}

/** Sección colapsable del operador (`documentos-seccion-colapsable.tsx`). */
function SeccionDocumentos({
  titulo,
  subtitulo,
  icono: Icono,
  fondoIcono,
  badge,
  children,
  acciones,
}: {
  titulo: string;
  subtitulo: string;
  icono: LucideIcon;
  fondoIcono: string;
  badge: React.ReactNode;
  children: React.ReactNode;
  acciones?: AccionesDocumentos | undefined;
}) {
  const [abierta, setAbierta] = useState(true);

  return (
    <div>
      <div className="mb-3 flex w-full items-center justify-between gap-1 rounded-lg px-1 py-2 transition-colors hover:bg-muted/50">
        <button
          type="button"
          aria-expanded={abierta}
          className="flex flex-1 cursor-pointer items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setAbierta(!abierta)}
        >
          <div className={cn("flex size-8 items-center justify-center rounded-full", fondoIcono)}>
            <Icono className="size-4 text-white" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-semibold leading-tight">{titulo}</h3>
            <p className="text-xs text-muted-foreground">{subtitulo}</p>
          </div>
          {badge}
          {abierta ? (
            <ChevronDown className="size-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="size-4 text-muted-foreground" />
          )}
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Refrescar"
          disabled={acciones == null || acciones.cargando}
          onClick={() => acciones?.recargar()}
        >
          <RefreshCcw className={cn("size-4", acciones?.cargando && "animate-spin")} />
        </Button>
      </div>
      {abierta ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** Documento en servidor, vista del operador (`documento-subido-card.tsx`). */
function TarjetaSubido({
  doc,
  subido,
  acciones,
}: {
  doc: DocumentoCarta;
  subido: DocumentoSubido | undefined;
  acciones?: AccionesDocumentos | undefined;
}) {
  const [editar, setEditar] = useState(false);
  const descripcion = subido?.descripcion ?? "";
  const { error, ver } = useGuardarDocumento(acciones, doc);

  return (
    <div className="relative overflow-hidden rounded-xl border border-green-200 bg-card shadow-sm transition-all hover:shadow-md dark:border-green-900/50">
      <div className="absolute inset-y-0 left-0 w-1 bg-green-500" />
      <div className="flex items-start gap-3 p-4 pl-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-green-600 dark:bg-green-700">
          <FileText className="size-5 text-white" />
        </div>
        <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">{doc.nombre}</p>
            {descripcion ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{descripcion}</p>
            ) : null}
          </div>
          <Badge className="shrink-0 bg-green-600 text-white hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800">
            <Server className="mr-1 size-3" />
            En servidor
          </Badge>
        </div>
      </div>
      <div className="flex items-center gap-1 border-t bg-muted/30 px-4 py-2 pl-5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Ver PDF"
          title="Ver PDF"
          className="size-7"
          disabled={acciones == null || !subido?.urlArchivo}
          onClick={() => ver(subido?.urlArchivo ?? "")}
        >
          <Eye className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Editar documento"
          title="Editar documento"
          className="size-7"
          onClick={() => setEditar(true)}
        >
          <Pencil className="size-3.5" />
        </Button>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </div>
      <DialogoEditar
        doc={doc}
        actor="operador"
        descripcion={descripcion}
        abierto={editar}
        onAbierto={setEditar}
        acciones={acciones}
      />
    </div>
  );
}

/** Documento por subir, vista del operador (`documento-pendiente-card.tsx`). */
function TarjetaPendiente({
  doc,
  tipo,
  acciones,
}: {
  doc: DocumentoCarta;
  tipo: "obligatorio" | "cropa";
  acciones?: AccionesDocumentos | undefined;
}) {
  const [descripcion, setDescripcion] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const { guardando, error, guardar } = useGuardarDocumento(acciones, doc);
  const obligatorio = tipo === "obligatorio";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border bg-card shadow-sm transition-all hover:shadow-md",
        obligatorio ? "border-destructive/40" : "border-amber-200 dark:border-amber-900/50",
      )}
    >
      <div
        className={cn(
          "absolute inset-y-0 left-0 w-1",
          obligatorio ? "bg-destructive" : "bg-amber-500",
        )}
      />
      <div className="p-4 pl-5">
        <div className="mb-3 flex items-start gap-3">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg",
              obligatorio ? "bg-destructive" : "bg-amber-600 dark:bg-amber-700",
            )}
          >
            <FileUp className="size-5 text-white" />
          </div>
          <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
            <p className="text-sm font-semibold leading-tight">{doc.nombre}</p>
            <Badge variant={obligatorio ? "destructive" : "secondary"} className="shrink-0 text-xs">
              {obligatorio ? "Requerido" : "CROPA"}
            </Badge>
          </div>
        </div>
        <Input
          placeholder="Descripción (opcional)"
          className="mb-3 h-8 text-xs"
          value={descripcion}
          maxLength={250}
          onChange={(e) => setDescripcion(e.target.value)}
        />
        {archivo ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 dark:border-green-900/50 dark:bg-green-900/10">
              <FileText className="size-4 shrink-0 text-green-500" />
              <span className="flex-1 break-all text-sm font-medium text-green-700 dark:text-green-400">
                {archivo.name}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Cambiar archivo"
                title="Cambiar archivo"
                disabled={guardando}
                className="size-6 text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
                onClick={() => setArchivo(null)}
              >
                <FileUp className="size-3.5" />
              </Button>
            </div>
            <Button
              type="button"
              size="sm"
              className="w-full gap-1.5"
              disabled={acciones == null || guardando}
              onClick={async () => {
                if (await guardar(archivo, descripcion)) setArchivo(null);
              }}
            >
              <Save className="size-3.5" />
              {guardando ? "Guardando..." : "Guardar"}
            </Button>
          </div>
        ) : (
          <ZonaPdf
            onArchivo={setArchivo}
            etiqueta="Arrastra un PDF aquí o haz clic para seleccionar"
          />
        )}
        {error ? <p className="mt-2 text-xs text-destructive">{error}</p> : null}
      </div>
    </div>
  );
}

export function DocumentosArea({
  actor,
  condiciones,
  subidos,
  cropaElegidos,
  acciones,
}: {
  actor: ActorInstrucciones;
  condiciones: readonly CondicionInstruccion[];
  subidos: DocumentosSubidos;
  /** Opciones marcadas en «Documentos CROPA» (Detalles). */
  cropaElegidos: readonly string[];
  /** Carta real (#385). Sin ellas, maqueta. */
  acciones?: AccionesDocumentos | undefined;
}) {
  const secciones = documentosDe({ actor, condiciones, subidos, cropaElegidos });
  const faltan = documentosFaltantes(actor, condiciones, subidos);

  if (actor === "cliente") {
    return (
      <div className="space-y-3">
        {secciones.cliente.map((doc) => (
          <BannerInformativo
            key={`aviso-${doc.key}`}
            ocultar={subidos[doc.key] != null}
            severidad="warning"
            titulo="Documento obligatorio pendiente"
            mensaje={doc.mensaje ?? ""}
          />
        ))}
        <div className="flex flex-wrap items-start gap-4">
          {secciones.cliente.map((doc) => (
            <TarjetaCliente
              key={doc.key}
              doc={doc}
              {...(subidos[doc.key] == null ? {} : { subido: subidos[doc.key] })}
              acciones={acciones}
            />
          ))}
        </div>
      </div>
    );
  }

  const { subidos: enServidor, obligatorios, cropa } = secciones;
  return (
    <div className="flex flex-col gap-3">
      <BannerInformativo
        ocultar={faltan.length === 0}
        severidad="warning"
        titulo="Documentos obligatorios pendientes"
        mensaje={`Faltan ${faltan.length} documento(s) obligatorio(s) por cargar.`}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {enServidor.length > 0 ? (
          <div className="lg:col-span-2">
            <SeccionDocumentos
              titulo="Documentos Subidos"
              subtitulo={`${enServidor.length} documento${enServidor.length === 1 ? "" : "s"} en servidor`}
              icono={CheckCircle2}
              fondoIcono="bg-green-600 dark:bg-green-700"
              acciones={acciones}
              badge={
                <Badge className="ml-2 bg-green-600 text-white hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800">
                  {enServidor.length}
                </Badge>
              }
            >
              {enServidor.map((doc) => (
                <TarjetaSubido
                  key={doc.key}
                  doc={doc}
                  subido={subidos[doc.key]}
                  acciones={acciones}
                />
              ))}
            </SeccionDocumentos>
          </div>
        ) : null}
        {obligatorios.length > 0 ? (
          <SeccionDocumentos
            titulo="Documentos Obligatorios"
            subtitulo="Estos documentos son requeridos para continuar"
            icono={AlertCircle}
            fondoIcono="bg-destructive"
            acciones={acciones}
            badge={
              <Badge variant="destructive" className="ml-2">
                {obligatorios.length}
              </Badge>
            }
          >
            {obligatorios.map((doc) => (
              <TarjetaPendiente key={doc.key} doc={doc} tipo="obligatorio" acciones={acciones} />
            ))}
          </SeccionDocumentos>
        ) : null}
        {cropa.length > 0 ? (
          <SeccionDocumentos
            titulo="Documentos Pendientes"
            subtitulo="Documentos adicionales pendientes de subir"
            icono={Clock}
            fondoIcono="bg-amber-600 dark:bg-amber-700"
            acciones={acciones}
            badge={
              <Badge variant="secondary" className="ml-2">
                {cropa.length}
              </Badge>
            }
          >
            {cropa.map((doc) => (
              <TarjetaPendiente key={doc.key} doc={doc} tipo="cropa" acciones={acciones} />
            ))}
          </SeccionDocumentos>
        ) : null}
        {enServidor.length + obligatorios.length + cropa.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
            <FileText className="mb-3 size-10 text-muted-foreground/50" />
            <p className="text-sm font-medium text-muted-foreground">
              No hay documentos para mostrar
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
