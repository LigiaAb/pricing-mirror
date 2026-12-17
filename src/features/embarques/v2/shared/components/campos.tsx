"use client";

import { addHours, format, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon, Unplug, UploadCloud, X } from "lucide-react";
import { type ChangeEvent, createContext, type ReactNode, use, useRef, useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Calendar } from "@/shared/components/ui/calendar";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Combobox } from "@/shared/components/ui/combobox";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/components/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Textarea } from "@/shared/components/ui/textarea";
import { quitarZonaHoraria } from "@/shared/lib/date";
import { cn } from "@/shared/lib/utils";
import type { CampoGestion } from "../lib/interacciones";

/* ==========================================================================
 * CAMPOS DE CAPTURA DE EMBARQUES V2 (MAQUETA)
 *
 * Mismos componentes que ya usa el proyecto, uno por tipo de dato:
 *
 *   texto / número → Field + InputGroupInput         (estándar de pricing)
 *   selección fija → Select                          (embarques: ruta-dialog, formulario-alternativo)
 *   catálogo       → Combobox con búsqueda           (embarques: ruta-dialog, nueva-entidad-captura)
 *   fecha          → Popover + Calendar              (embarques: paso-confirmar-destino)
 *   fecha y hora   → Popover + Calendar + hora
 *   casillas       → Checkbox                        (embarques: formulario-alternativo, detalles)
 *   texto largo    → Textarea                        (embarques: formulario-alternativo, fechas)
 *   archivos       → zona de arrastre                (embarques: public/file-dropzone)
 *
 * Sin lógica de guardado: cada campo guarda su valor solo en estado local.
 * `soloLectura` deshabilita el control (ej. Información fuera de edición).
 * Con valor y editable, cada campo muestra una "x" al final para limpiarlo
 * (`BotonLimpiar`, mismo estilo que `ComboboxOpcion` de pricing; el `Combobox` usa `clearable`).
 * ========================================================================== */

type BaseCampo = {
  id: string;
  label: string;
  requerido?: boolean | undefined;
  soloLectura?: boolean | undefined;
  className?: string | undefined;
};

export type OpcionCampo = { value: string; label: string };

/**
 * Campos que aún no se guardan en el back: los de la tarjeta genérica de la
 * maqueta (`TarjetaActividad`). Las actividades conectadas pintan sus campos
 * fuera de este contexto (sin bandera).
 */
export const CamposSinConectarContext = createContext(false);

/** Bandera de campo sin conectar con el back (junto a la etiqueta). */
export function BanderaSinConectar({ className }: { className?: string | undefined }) {
  return (
    <span
      role="img"
      aria-label="Sin conectar con el back"
      title="Sin conectar: este campo aún no se guarda en el back"
      className={cn(
        "inline-flex items-center rounded-full border border-dashed border-amber-500/60 bg-amber-500/10 px-1 py-px text-amber-700 dark:text-amber-300",
        className,
      )}
    >
      <Unplug className="size-3" aria-hidden="true" />
    </span>
  );
}

/** Etiqueta con asterisco de requerido (mismo estilo que formulario-alternativo). */
function Etiqueta({ id, label, requerido }: Pick<BaseCampo, "id" | "label" | "requerido">) {
  const sinConectar = use(CamposSinConectarContext);
  return (
    <FieldLabel htmlFor={id}>
      {label}
      {requerido ? <span className="ml-0.5 text-destructive">*</span> : null}
      {sinConectar ? <BanderaSinConectar className="ml-1" /> : null}
    </FieldLabel>
  );
}

/**
 * "x" para limpiar el valor del campo. Mismo estilo que la de `ComboboxOpcion` (pricing).
 * Fuera del tab (`tabIndex={-1}`): el teclado sigue de un campo al siguiente.
 */
export function BotonLimpiar({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string | undefined;
}) {
  return (
    <button
      type="button"
      aria-label="Limpiar selección"
      title="Limpiar"
      tabIndex={-1}
      onClick={onClick}
      className={cn("rounded-sm text-muted-foreground hover:text-destructive", className)}
    >
      <X className="size-4" aria-hidden="true" />
    </button>
  );
}

/** Texto corto o número. */
export function CampoTexto({
  id,
  label,
  requerido,
  soloLectura,
  className,
  valor = "",
  tipo = "text",
  onCambio,
}: BaseCampo & {
  valor?: string | undefined;
  tipo?: "text" | "number" | undefined;
  onCambio?: ((valor: string) => void) | undefined;
}) {
  const [texto, setTextoLocal] = useState(valor);
  const setTexto = (nuevo: string) => {
    setTextoLocal(nuevo);
    onCambio?.(nuevo);
  };
  return (
    <Field className={cn(className)}>
      <Etiqueta id={id} label={label} requerido={requerido} />
      <InputGroup>
        <InputGroupInput
          id={id}
          type={tipo}
          value={texto}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setTexto(e.target.value)}
          placeholder={label}
          readOnly={soloLectura}
        />
        {texto && !soloLectura ? (
          <InputGroupAddon align="inline-end">
            <BotonLimpiar onClick={() => setTexto("")} />
          </InputGroupAddon>
        ) : null}
      </InputGroup>
    </Field>
  );
}

/** Texto largo (observaciones, detalle). */
export function CampoArea({
  id,
  label,
  requerido,
  soloLectura,
  className,
  valor = "",
  onCambio,
}: BaseCampo & {
  valor?: string | undefined;
  onCambio?: ((valor: string) => void) | undefined;
}) {
  const [texto, setTextoLocal] = useState(valor);
  const setTexto = (nuevo: string) => {
    setTextoLocal(nuevo);
    onCambio?.(nuevo);
  };
  const puedeLimpiar = texto !== "" && !soloLectura;
  return (
    <Field className={cn(className)}>
      <Etiqueta id={id} label={label} requerido={requerido} />
      <div className="relative">
        <Textarea
          id={id}
          rows={2}
          value={texto}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setTexto(e.target.value)}
          placeholder={label}
          readOnly={soloLectura}
          className={cn("resize-none", puedeLimpiar && "pr-8")}
        />
        {puedeLimpiar ? (
          <BotonLimpiar onClick={() => setTexto("")} className="absolute right-2 top-2" />
        ) : null}
      </div>
    </Field>
  );
}

/** Lista corta y fija de opciones. */
export function CampoSeleccion({
  id,
  label,
  requerido,
  soloLectura,
  className,
  opciones,
  valor: valorInicial = "",
  onCambio,
}: BaseCampo & {
  opciones: readonly string[];
  valor?: string | undefined;
  onCambio?: ((valor: string) => void) | undefined;
}) {
  const [valor, setValorLocal] = useState(valorInicial);
  const setValor = (nuevo: string) => {
    setValorLocal(nuevo);
    onCambio?.(nuevo);
  };
  const puedeLimpiar = valor !== "" && !soloLectura;
  return (
    <Field className={cn(className)}>
      <Etiqueta id={id} label={label} requerido={requerido} />
      <div className="relative">
        <Select value={valor} onValueChange={setValor} disabled={soloLectura}>
          <SelectTrigger id={id} className={cn("w-full", puedeLimpiar && "pr-14")}>
            <SelectValue placeholder="Seleccionar..." />
          </SelectTrigger>
          <SelectContent>
            {opciones.map((opcion) => (
              <SelectItem key={opcion} value={opcion}>
                {opcion}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {puedeLimpiar ? (
          <BotonLimpiar
            onClick={() => setValor("")}
            className="absolute right-8 top-1/2 z-10 -translate-y-1/2"
          />
        ) : null}
      </div>
    </Field>
  );
}

/**
 * Catálogo con búsqueda (proveedores, líneas aéreas, agentes, monedas...).
 * Sin catálogo conectado: solo muestra el valor actual, si lo hay.
 */
export function CampoCatalogo({
  id,
  label,
  requerido,
  soloLectura,
  className,
  valor = "",
  opciones,
  onCambio,
}: BaseCampo & {
  valor?: string | undefined;
  opciones?: readonly OpcionCampo[] | undefined;
  /** Avisa el valor elegido (ej. el selector de la entidad habilita sus campos). */
  onCambio?: ((valor: string) => void) | undefined;
}) {
  const [seleccion, setSeleccion] = useState(valor);
  // Valor guardado que aún no está en las opciones (catálogo cargando): se ve tal cual.
  const lista =
    valor && !opciones?.some((opcion) => opcion.value === valor)
      ? [{ value: valor, label: valor }, ...(opciones ?? [])]
      : (opciones ?? []);
  return (
    <Field className={cn(className)}>
      <Etiqueta id={id} label={label} requerido={requerido} />
      <Combobox
        clearable
        id={id}
        value={seleccion}
        onChange={(v: string) => {
          setSeleccion(v);
          onCambio?.(v);
        }}
        options={lista}
        placeholder="Seleccionar..."
        searchPlaceholder={`Buscar ${label.toLowerCase()}...`}
        emptyMessage={
          opciones == null
            ? "Catálogo pendiente de conectar"
            : lista.length === 0
              ? "No hay opciones disponibles"
              : "Sin resultados"
        }
        disabled={soloLectura}
      />
    </Field>
  );
}

/** Varias opciones marcables (ej. documentos CROPA). */
export function CampoCasillas({
  id,
  label,
  requerido,
  soloLectura,
  className,
  opciones,
  valor = [],
  onCambio,
}: BaseCampo & {
  /** Texto (valor = etiqueta) u opción de catálogo (se marca el `value`). */
  opciones: readonly (string | OpcionCampo)[];
  valor?: readonly string[] | undefined;
  onCambio?: ((valor: readonly string[]) => void) | undefined;
}) {
  const [marcadas, setMarcadasLocal] = useState<readonly string[]>(valor);
  const setMarcadas = (cambiar: (previas: readonly string[]) => readonly string[]) => {
    const nuevas = cambiar(marcadas);
    setMarcadasLocal(nuevas);
    onCambio?.(nuevas);
  };
  return (
    <Field className={cn(className)}>
      <Etiqueta id={id} label={label} requerido={requerido} />
      <div id={id} className="flex flex-wrap gap-3 pt-1">
        {opciones.map((o) => {
          const opcion = typeof o === "string" ? { value: o, label: o } : o;
          return (
            // biome-ignore lint/a11y/noLabelWithoutControl: Checkbox envuelve un input nativo.
            <label key={opcion.value} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={marcadas.includes(opcion.value)}
                disabled={soloLectura}
                onCheckedChange={(c: boolean | "indeterminate") =>
                  setMarcadas((previas) =>
                    c === true
                      ? [...previas, opcion.value]
                      : previas.filter((p) => p !== opcion.value),
                  )
                }
              />
              {opcion.label}
            </label>
          );
        })}
      </div>
    </Field>
  );
}

/**
 * Formato en que se guardan fecha y fecha-hora: hora local sin zona, como CRM
 * (`actividad-form.tsx`). Con zona («Z») el back y el navegador la corren 6 h.
 */
const FORMATO_FECHA_API = "yyyy-MM-dd'T'HH:mm:ss";

/**
 * Fecha guardada → `Date`. Como CRM (`quitarZonaHoraria`), la zona que agregue
 * el back no se aplica: se lee la hora tal cual. «AAAA-MM-DD» es ese día.
 */
function fechaDeValor(guardado: string | undefined): Date | undefined {
  if (!guardado) return undefined;
  const valor = quitarZonaHoraria(guardado);
  const soloDia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  const fecha = soloDia
    ? new Date(Number(soloDia[1]), Number(soloDia[2]) - 1, Number(soloDia[3]))
    : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? undefined : fecha;
}

/** Hora «HH:mm» de lo guardado; vacía si solo trae el día. */
function horaDeValor(valor: string | undefined): string {
  const fecha = fechaDeValor(valor);
  return fecha == null || /^\d{4}-\d{2}-\d{2}$/.test(valor ?? "") ? "" : format(fecha, "HH:mm");
}

/** Fecha con la hora «HH:mm» (local). */
function conHoraLocal(fecha: Date, hora: string): Date {
  const [h = 0, m = 0] = hora.split(":").map(Number);
  const resultado = new Date(fecha);
  resultado.setHours(h, m, 0, 0);
  return resultado;
}

/**
 * Fecha (y hora, con `conHora`) con el calendario del proyecto. Con `conHora`,
 * una fecha sin hora no se acepta (avisa `undefined` y lo indica). Con
 * `minimoHoras`, lo anterior a ahora + esas horas tampoco (el calendario no deja
 * elegir días anteriores); no hay máximo.
 */
export function CampoFecha({
  id,
  label,
  requerido,
  soloLectura,
  className,
  valor,
  horaInicial = "",
  conHora = false,
  minimoHoras,
  onCambio,
}: BaseCampo & {
  valor?: Date | undefined;
  /** Hora de `valor` («HH:mm»); vacía si lo guardado no la trae. */
  horaInicial?: string | undefined;
  conHora?: boolean | undefined;
  minimoHoras?: number | undefined;
  onCambio?: ((valor: Date | undefined) => void) | undefined;
}) {
  const [fecha, setFechaLocal] = useState<Date | undefined>(valor);
  const [hora, setHoraLocal] = useState(conHora ? horaInicial : "");
  const [tocado, setTocado] = useState(false);
  const minimo = minimoHoras == null ? undefined : addHours(new Date(), minimoHoras);
  /** Lo elegido, o `undefined` si falta la hora o es antes del mínimo. */
  const valido = (f: Date | undefined, h: string): Date | undefined => {
    if (f == null || (conHora && h === "")) return undefined;
    const completa = conHora ? conHoraLocal(f, h) : f;
    return minimo != null && completa < (conHora ? minimo : startOfDay(minimo))
      ? undefined
      : completa;
  };
  const avisar = (f: Date | undefined, h: string) => {
    setTocado(true);
    onCambio?.(valido(f, h));
  };
  const setFecha = (nueva: Date | undefined) => {
    setFechaLocal(nueva);
    avisar(nueva, hora);
  };
  const setHora = (nueva: string) => {
    setHoraLocal(nueva);
    avisar(fecha, nueva);
  };
  const error =
    !tocado || soloLectura || fecha == null
      ? null
      : conHora && hora === ""
        ? "Indique la hora."
        : valido(fecha, hora) == null && minimo != null
          ? conHora
            ? `Debe ser a partir del ${format(minimo, "PPP p", { locale: es })} (mínimo ${minimoHoras} h desde ahora).`
            : `Debe ser a partir del ${format(startOfDay(minimo), "PPP", { locale: es })}.`
          : null;
  const [abierto, setAbierto] = useState(false);
  const puedeLimpiar = fecha !== undefined && !soloLectura;
  return (
    <Field className={cn(className)}>
      <Etiqueta id={id} label={label} requerido={requerido} />
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Popover open={abierto} onOpenChange={setAbierto}>
            <PopoverTrigger asChild>
              <Button
                id={id}
                type="button"
                variant="outline"
                disabled={soloLectura}
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !fecha && "text-muted-foreground",
                  puedeLimpiar && "pr-8",
                )}
              >
                <CalendarIcon className="mr-2 size-4" aria-hidden="true" />
                <span className="truncate">
                  {fecha ? format(fecha, "PPP", { locale: es }) : "Seleccionar fecha"}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={fecha}
                {...(minimo == null ? {} : { disabled: (dia: Date) => dia < startOfDay(minimo) })}
                onSelect={(nueva: Date | undefined) => {
                  setFecha(nueva);
                  setAbierto(false);
                }}
              />
            </PopoverContent>
          </Popover>
          {puedeLimpiar ? (
            <BotonLimpiar
              onClick={() => setFecha(undefined)}
              className="absolute right-2 top-1/2 z-10 -translate-y-1/2"
            />
          ) : null}
        </div>
        {conHora ? (
          <InputGroup className="w-32 shrink-0">
            <InputGroupInput
              type="time"
              aria-label={`${label} (hora)`}
              value={hora}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setHora(e.target.value)}
              readOnly={soloLectura}
            />
            {hora && !soloLectura ? (
              <InputGroupAddon align="inline-end">
                <BotonLimpiar onClick={() => setHora("")} />
              </InputGroupAddon>
            ) : null}
          </InputGroup>
        ) : null}
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </Field>
  );
}

/**
 * Archivos: arrastrar o seleccionar (mismo patrón que `public/file-dropzone`).
 * Con archivos y editable: "x" en la esquina para quitarlos todos y una por archivo.
 * Con `onArchivos` (actividad conectada) entrega los archivos elegidos y no los
 * lista: los subidos los muestra quien lo usa (`ArchivosActividad`).
 */
export function CampoArchivos({
  id,
  label,
  requerido,
  soloLectura,
  className,
  acepta,
  onArchivos,
  children,
}: BaseCampo & {
  /** Tipos aceptados (`accept` del input), ej. `"image/*"`. Sin valor: cualquiera. */
  acepta?: string | undefined;
  onArchivos?: ((archivos: File[]) => void) | undefined;
  /** Debajo de la zona (ej. los archivos ya subidos). */
  children?: ReactNode | undefined;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [archivos, setArchivos] = useState<string[]>([]);

  const agregar = (lista: FileList | null | undefined) => {
    if (!lista?.length) return;
    if (onArchivos) {
      onArchivos(Array.from(lista));
      return;
    }
    setArchivos((previos) => [...previos, ...Array.from(lista, (archivo) => archivo.name)]);
  };
  const quitar = (indice: number) =>
    setArchivos((previos) => previos.filter((_, i) => i !== indice));
  const puedeLimpiar = archivos.length > 0 && !soloLectura;

  return (
    <Field className={cn(className)}>
      <Etiqueta id={id} label={label} requerido={requerido} />
      <div className="relative">
        <button
          id={id}
          type="button"
          disabled={soloLectura}
          className={cn(
            "flex w-full flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-2 text-center transition-colors",
            arrastrando ? "border-primary bg-primary/5" : "border-input bg-muted/30",
            soloLectura ? "cursor-default opacity-60" : "cursor-pointer hover:border-primary",
          )}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            if (!soloLectura) setArrastrando(true);
          }}
          onDragLeave={() => setArrastrando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastrando(false);
            if (!soloLectura) agregar(e.dataTransfer.files);
          }}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            {...(acepta ? { accept: acepta } : {})}
            className="hidden"
            onChange={(e) => {
              agregar(e.target.files);
              e.target.value = "";
            }}
          />
          <UploadCloud className="size-5 text-muted-foreground opacity-80" aria-hidden="true" />
          <span className="text-xs font-medium">
            {arrastrando
              ? "Suelta los archivos aquí..."
              : "Arrastra los archivos aquí o haz clic para seleccionar"}
          </span>
        </button>
        {puedeLimpiar ? (
          <BotonLimpiar onClick={() => setArchivos([])} className="absolute right-2 top-2" />
        ) : null}
      </div>
      {archivos.length > 0 ? (
        <ul className="flex flex-wrap gap-1">
          {archivos.map((nombre, indice) => (
            <li
              key={`${nombre}`}
              className="flex items-center gap-1 rounded-md border bg-muted/30 px-2 py-0.5 text-xs text-muted-foreground"
            >
              <span className="max-w-48 truncate" title={nombre}>
                {nombre}
              </span>
              {soloLectura ? null : <BotonLimpiar onClick={() => quitar(indice)} />}
            </li>
          ))}
        </ul>
      ) : null}
      {children}
    </Field>
  );
}

/** Separador de las casillas marcadas cuando el valor va como texto (`CampoPorTipo`). */
export const SEPARADOR_CASILLAS = "|";

/**
 * Un campo con el componente de su tipo. Lo usan la tarjeta de actividad y la
 * tab Información: así un mismo tipo de dato se ve igual en toda la pantalla.
 */
export function CampoPorTipo({
  id,
  campo,
  soloLectura,
  valor,
  onCambio,
  opcionesCatalogo,
}: {
  id: string;
  campo: CampoGestion;
  soloLectura?: boolean | undefined;
  /** Valor actual (texto, número y catálogo). */
  valor?: string | undefined;
  /** Opciones de catálogo (`value` ≠ etiqueta) para `catalogo` y `casillas`. */
  opcionesCatalogo?: readonly OpcionCampo[] | undefined;
  /**
   * Avisa el valor como texto: casillas separadas por `SEPARADOR_CASILLAS` y
   * fechas en ISO. `valor` usa el mismo formato.
   */
  onCambio?: ((valor: string) => void) | undefined;
}) {
  const base = { id, label: campo.label, requerido: campo.requerido ?? false, soloLectura };
  const texto = { valor, onCambio };
  const opciones = campo.opciones ?? [];

  switch (campo.tipo ?? "texto") {
    case "archivo":
      return <CampoArchivos {...base} acepta={campo.acepta} className="sm:col-span-2" />;
    case "area":
      return <CampoArea {...base} {...texto} className="sm:col-span-2" />;
    case "casillas":
      return (
        <CampoCasillas
          {...base}
          opciones={opcionesCatalogo ?? opciones}
          valor={valor ? valor.split(SEPARADOR_CASILLAS) : []}
          onCambio={onCambio && ((v) => onCambio(v.join(SEPARADOR_CASILLAS)))}
          className="sm:col-span-2"
        />
      );
    case "fecha":
      return (
        <CampoFecha
          {...base}
          valor={fechaDeValor(valor)}
          minimoHoras={campo.minimoHoras}
          onCambio={onCambio && ((v) => onCambio(v ? format(v, FORMATO_FECHA_API) : ""))}
        />
      );
    case "fecha-hora":
      return (
        <CampoFecha
          {...base}
          conHora
          valor={fechaDeValor(valor)}
          horaInicial={horaDeValor(valor)}
          minimoHoras={campo.minimoHoras}
          onCambio={onCambio && ((v) => onCambio(v ? format(v, FORMATO_FECHA_API) : ""))}
          className="sm:col-span-2"
        />
      );
    case "seleccion":
      return opciones.length > 0 ? (
        <CampoSeleccion {...base} {...texto} opciones={opciones} />
      ) : (
        <CampoCatalogo {...base} valor={valor} onCambio={onCambio} />
      );
    case "catalogo":
      return (
        <CampoCatalogo {...base} valor={valor} onCambio={onCambio} opciones={opcionesCatalogo} />
      );
    case "numero":
      return <CampoTexto {...base} {...texto} tipo="number" />;
    case "texto":
      return <CampoTexto {...base} {...texto} />;
  }
}
