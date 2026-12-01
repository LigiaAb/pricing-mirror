"use client";

import NivelesBuilder, { type CampoConfig } from "@/shared/components/tabla-double/niveles-builder";
import { Label } from "@/shared/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Switch } from "@/shared/components/ui/switch";
import type { ConfiguracionResumen } from "../lib/resumen-agrupado";

/** El Select de Radix no acepta "" como valor: "sin columnas" se guarda como "". */
const SIN_COLUMNA = "__ninguna__";

/**
 * "Personaliza tu reporte": mismos controles que `ConfiguracionTablaKpi` de Reportes de
 * pricing: campo de columnas y niveles de filas (y su orden) con `NivelesBuilder`. Los campos
 * salen de las columnas `agrupable` del reporte.
 */
export function PersonalizaReporte({
  campos,
  config,
  onChange,
  etiquetaRecursivo,
}: Readonly<{
  campos: CampoConfig[];
  config: ConfiguracionResumen;
  onChange: (config: ConfiguracionResumen) => void;
  /** Con la agrupación recursiva del reporte (`recursivo`): texto de su interruptor. */
  etiquetaRecursivo?: string | undefined;
}>) {
  return (
    <div className="space-y-4 p-4">
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Columnas (qué se desglosa en columnas)
        </p>
        <Select
          value={config.columna || SIN_COLUMNA}
          onValueChange={(valor) =>
            onChange({ ...config, columna: valor === SIN_COLUMNA ? "" : valor })
          }
        >
          <SelectTrigger className="h-9 text-sm">
            <SelectValue placeholder="Seleccione el campo de columnas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SIN_COLUMNA}>Ninguna (solo total)</SelectItem>
            {campos.map((c) => (
              <SelectItem key={c.campo} value={c.campo}>
                {c.etiqueta}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <NivelesBuilder
        camposDisponibles={campos}
        nivelesActivos={config.niveles}
        onChange={(niveles) => onChange({ ...config, niveles })}
      />
      {etiquetaRecursivo ? (
        <div className="flex items-center gap-2">
          <Switch
            id="resumen-recursivo"
            checked={Boolean(config.recursivo)}
            onCheckedChange={(recursivo) => onChange({ ...config, recursivo })}
          />
          <Label htmlFor="resumen-recursivo">{etiquetaRecursivo}</Label>
        </div>
      ) : null}
    </div>
  );
}
