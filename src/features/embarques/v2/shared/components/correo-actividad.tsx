"use client";

import { Copy, Info, Mail, RotateCcw, Send } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { formatearFechaHora, quitarZonaHoraria } from "@/shared/lib/date";
import { useHistoricoCoordinacion } from "../../operaciones/hooks/use-reserva-embarque";
import { useArchivosEmbarque } from "../hooks/use-archivos-embarque";
import { useContactosCoordinacion } from "../hooks/use-contactos-coordinacion";
import { useEnviarCorreo } from "../hooks/use-enviar-correo";
import {
  correosDeActividad,
  enlaceMailto,
  esCorreo,
  LIMITES_CORREO,
  listaCorreos,
  type RegistroCorreo,
  type SolicitudCorreo,
  validarCorreo,
} from "../lib/correo";
import { useEmbarqueSeleccionado } from "./embarque-context";

/* ==========================================================================
 * CORREO DE UNA ACTIVIDAD (tarea 2.2)
 *
 * Panel común de las actividades que avisan por correo (OPS 2.2, 2.4, 3.1,
 * 5.3 · CBX 7.8 · OPS 9.3 · CBX 10.2, 10.3, 11.2, 12.2). Parte del asunto y el
 * texto que arma la actividad; se pueden editar, elegir destinatarios (o
 * tomarlos de los contactos de la coordinación) y adjuntar documentos de la
 * coordinación. «Enviar correo» usa `enviar-correo-coordinacion`
 * (`useEnviarCorreo`), que lo registra en el histórico (`origen: "correo"`).
 * Mientras las notificaciones no estén habilitadas el back solo lo prepara
 * (`enviado: false`): el panel lo avisa y se sigue enviando desde el correo
 * del usuario («Copiar texto» / «Abrir en el correo»).
 * Sin embarque seleccionado (fuera de la vista general): solo copiar o abrir.
 * ========================================================================== */

export type PropsCorreoActividad = {
  /** Código de la actividad que envía (ej. «OPS 5.3»). */
  actividad: string;
  asunto: string;
  texto: string;
  /** Destinatarios sugeridos (separados por coma; lo que no sea correo se ignora). */
  destinatarios?: string | undefined;
  /** Acciones extra junto a copiar / abrir (ej. ver el draft). */
  acciones?: React.ReactNode | undefined;
};

const AVISO_SIN_NOTIFICACIONES =
  "Las notificaciones aún no están habilitadas: el correo se preparó y quedó registrado, pero no salió. Envíelo desde su correo con «Abrir en el correo» (los adjuntos, a mano).";

const fechaLegible = (valor: string): string =>
  valor === "" ? "" : formatearFechaHora(quitarZonaHoraria(valor)) || valor;

function Aviso({ texto }: { texto: string }) {
  return (
    <p className="flex items-start gap-2 rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {texto}
    </p>
  );
}

/** Copiar el texto y abrir el correo del usuario (lo que había antes del endpoint). */
function AccionesManuales({
  para,
  asunto,
  texto,
  acciones,
}: {
  para: readonly string[];
  asunto: string;
  texto: string;
  acciones?: React.ReactNode | undefined;
}) {
  const copiar = () => {
    void navigator.clipboard.writeText(texto).then(
      () => toast.success("Texto del correo copiado"),
      () => toast.error("No se pudo copiar el texto."),
    );
  };
  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={copiar}>
        <Copy className="size-4" aria-hidden="true" />
        Copiar texto
      </Button>
      <Button size="sm" variant="outline" asChild>
        <a href={enlaceMailto(para, asunto, texto)}>
          <Mail className="size-4" aria-hidden="true" />
          Abrir en el correo
        </a>
      </Button>
      {acciones}
    </>
  );
}

function UltimoCorreo({ registro, total }: { registro: RegistroCorreo; total: number }) {
  return (
    <div className="rounded-md border p-3 text-xs">
      <p className="font-medium">
        {registro.enviado ? "Correo enviado" : "Correo preparado (sin envío)"} ·{" "}
        {fechaLegible(registro.fecha) || "—"}
        {registro.usuario ? ` · ${registro.usuario}` : ""}
        {total > 1 ? ` (${total} registros)` : ""}
      </p>
      <p className="text-muted-foreground">Para: {registro.destinatarios || "—"}</p>
      <p className="text-muted-foreground">Asunto: {registro.asunto || "—"}</p>
      {registro.adjuntos ? (
        <p className="text-muted-foreground">Adjuntos: {registro.adjuntos}</p>
      ) : null}
    </div>
  );
}

export function CorreoActividad(props: PropsCorreoActividad) {
  const embarque = useEmbarqueSeleccionado();
  if (embarque == null) {
    return (
      <section className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">{props.asunto}</p>
        <pre className="whitespace-pre-wrap rounded-md border bg-muted/30 p-3 font-sans text-xs">
          {props.texto}
        </pre>
        <div className="flex flex-wrap gap-2">
          <AccionesManuales
            para={listaCorreos(props.destinatarios ?? "")}
            asunto={props.asunto}
            texto={props.texto}
            acciones={props.acciones}
          />
        </div>
      </section>
    );
  }
  return <FormularioCorreo {...props} embarqueId={embarque.id} codFile={embarque.codFile} />;
}

function FormularioCorreo({
  actividad,
  asunto: asuntoBase,
  texto: textoBase,
  destinatarios: destinatariosBase,
  acciones,
  embarqueId,
  codFile,
}: PropsCorreoActividad & { embarqueId: number; codFile: string }) {
  const idBase = React.useId();
  // `null` = sin editar: se usa lo que arma la actividad (se actualiza con sus datos).
  const [para, setPara] = React.useState<string | null>(null);
  const [asunto, setAsunto] = React.useState<string | null>(null);
  const [cuerpo, setCuerpo] = React.useState<string | null>(null);
  const [adjuntos, setAdjuntos] = React.useState<ReadonlySet<number>>(() => new Set());

  const { archivos } = useArchivosEmbarque(embarqueId, codFile);
  const { contactos } = useContactosCoordinacion(embarqueId);
  const historico = useHistoricoCoordinacion(embarqueId);
  const registros = React.useMemo(
    () => correosDeActividad(historico.filas, actividad),
    [historico.filas, actividad],
  );
  const envio = useEnviarCorreo();

  // Lo sugerido por la actividad solo si son correos (algunos campos traen nombres).
  const sugeridos = listaCorreos(destinatariosBase ?? "")
    .filter(esCorreo)
    .join(", ");
  const paraTexto = para ?? sugeridos;
  const asuntoTexto = asunto ?? asuntoBase;
  const cuerpoTexto = cuerpo ?? textoBase;
  const destinatarios = listaCorreos(paraTexto);
  const disponibles = archivos.filter((archivo) => archivo.urlArchivo !== "");
  const documentos = disponibles
    .filter((archivo) => adjuntos.has(archivo.id))
    .map((archivo) => archivo.id);
  const solicitud: SolicitudCorreo = {
    embarqueId,
    actividad,
    destinatarios,
    asunto: asuntoTexto,
    cuerpo: cuerpoTexto,
    documentos,
  };
  const problema = validarCorreo(solicitud);
  const ultimo = registros[0];
  const sinNotificaciones =
    envio.data?.enviado === false || (envio.data == null && ultimo?.enviado === false);
  const editado = para != null || asunto != null || cuerpo != null;

  const agregarContacto = (correo: string) => {
    if (destinatarios.includes(correo)) return;
    setPara([...destinatarios, correo].join(", "));
  };
  const cambiarAdjunto = (id: number, marcado: boolean) =>
    setAdjuntos((previos) => {
      const siguiente = new Set(previos);
      if (marcado) siguiente.add(id);
      else siguiente.delete(id);
      return siguiente;
    });
  const restablecer = () => {
    setPara(null);
    setAsunto(null);
    setCuerpo(null);
  };

  return (
    <section className="space-y-3 rounded-md border p-3">
      <p className="text-sm font-medium">Correo</p>
      {ultimo == null ? null : <UltimoCorreo registro={ultimo} total={registros.length} />}
      <Field>
        <FieldLabel htmlFor={`${idBase}-para`}>
          Para <span className="text-destructive">*</span>
        </FieldLabel>
        <Input
          id={`${idBase}-para`}
          value={paraTexto}
          placeholder="correo@cliente.com, otro@cliente.com"
          onChange={(evento) => setPara(evento.target.value)}
        />
        {contactos.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {contactos.map((contacto) => (
              <Button
                key={contacto.id}
                type="button"
                size="sm"
                variant="secondary"
                className="h-7 text-xs"
                disabled={destinatarios.includes(contacto.correo)}
                onClick={() => agregarContacto(contacto.correo)}
              >
                + {contacto.nombre ? `${contacto.nombre} <${contacto.correo}>` : contacto.correo}
              </Button>
            ))}
          </div>
        ) : null}
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idBase}-asunto`}>
          Asunto <span className="text-destructive">*</span>
        </FieldLabel>
        <Input
          id={`${idBase}-asunto`}
          value={asuntoTexto}
          maxLength={LIMITES_CORREO.asunto}
          onChange={(evento) => setAsunto(evento.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idBase}-cuerpo`}>
          Texto <span className="text-destructive">*</span>
        </FieldLabel>
        <Textarea
          id={`${idBase}-cuerpo`}
          value={cuerpoTexto}
          rows={8}
          maxLength={LIMITES_CORREO.cuerpo}
          className="text-xs"
          onChange={(evento) => setCuerpo(evento.target.value)}
        />
      </Field>
      <fieldset className="space-y-1">
        <legend className="text-xs font-medium">Adjuntos (documentos de la coordinación)</legend>
        {disponibles.length === 0 ? (
          <p className="text-xs text-muted-foreground">El embarque no tiene documentos.</p>
        ) : (
          <ul className="max-h-40 space-y-1 overflow-y-auto">
            {disponibles.map((archivo) => {
              const idCampo = `${idBase}-adjunto-${archivo.id}`;
              return (
                <li key={archivo.id} className="flex items-center gap-2 text-xs">
                  <Checkbox
                    id={idCampo}
                    checked={adjuntos.has(archivo.id)}
                    onCheckedChange={(marcado) => cambiarAdjunto(archivo.id, marcado === true)}
                  />
                  <label htmlFor={idCampo} className="cursor-pointer">
                    <span className="font-medium">{archivo.tipo}</span>: {archivo.nombre}
                    {archivo.actividad ? (
                      <span className="text-muted-foreground"> ({archivo.actividad})</span>
                    ) : null}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>
      {problema == null ? null : <p className="text-xs text-destructive">{problema}</p>}
      {sinNotificaciones ? <Aviso texto={AVISO_SIN_NOTIFICACIONES} /> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={problema != null || envio.isPending}
          onClick={() => envio.mutate(solicitud)}
        >
          <Send className="size-4" aria-hidden="true" />
          {envio.isPending ? "Enviando…" : "Enviar correo"}
        </Button>
        <AccionesManuales
          para={destinatarios}
          asunto={asuntoTexto}
          texto={cuerpoTexto}
          acciones={acciones}
        />
        {editado ? (
          <Button type="button" size="sm" variant="ghost" onClick={restablecer}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Restablecer
          </Button>
        ) : null}
      </div>
    </section>
  );
}
