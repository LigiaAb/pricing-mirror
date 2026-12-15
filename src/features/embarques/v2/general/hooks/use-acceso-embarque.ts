"use client";

import {
  useObtenerAccionesPorNombreOpcionActual,
  useObtenerNombresOpcionesCategoriaActual,
  usePermisosCategoria,
} from "@/features/shell";
import type { AccesoEmbarque, PerfilEmbarque } from "../../shared/lib/tipos";
import { useNivelPuesto } from "./use-nivel-puesto";

/* ==========================================================================
 * ACCESO A LA VISTA GENERAL (PERMISOS REALES)
 *
 * Permisos = menú → categoría → opción → acción (como pricing y actividades).
 * - Perfil: acciones por nombre `permite-operaciones`, `permite-bodega` y
 *   `permite-combex`. Un usuario puede tener varias: ve la unión.
 * - Acciones normales (Ver, Editar, …) de la misma opción encima del perfil:
 *   sin Ver no se muestra nada; sin Editar todo queda en solo consulta.
 * - Nivel del puesto (`useNivelPuesto`): el gerente entra aunque no tenga
 *   ningún `permite-*` (ve todo); las reglas, en `lib/pasos.ts`.
 *
 * Solo es control de interfaz: el backend sigue validando cada request.
 * ========================================================================== */

/** Opción de la categoría de la pantalla que tiene las acciones de embarques. */
export const OPCION_PERMISOS_EMBARQUE = "Lista";

/** Acción del menú (`nom_accion`, sin mayúsculas) → perfil que da. */
const PERFIL_POR_ACCION: ReadonlyArray<readonly [string, PerfilEmbarque]> = [
  ["permite-operaciones", "operaciones"],
  ["permite-bodega", "bodegas"],
  ["permite-combex", "combex"],
];

/** Lo que se usa de una acción del menú (`@/features/permisos`). */
type AccionMenu = { nom_accion: string };

export type EstadoAccesoEmbarque =
  | { estado: "cargando" }
  | { estado: "sin-permiso" }
  | { estado: "listo"; acceso: AccesoEmbarque };

export function useAccesoEmbarque(): EstadoAccesoEmbarque {
  const opciones = useObtenerNombresOpcionesCategoriaActual();
  const acciones = useObtenerAccionesPorNombreOpcionActual(OPCION_PERMISOS_EMBARQUE);
  const permisos = usePermisosCategoria(OPCION_PERMISOS_EMBARQUE);
  const nivel = useNivelPuesto();

  if (opciones == null || nivel == null) return { estado: "cargando" };

  const nombres = new Set(
    acciones.map((accion: AccionMenu) => accion.nom_accion.trim().toLowerCase()),
  );
  const perfiles = PERFIL_POR_ACCION.filter(([accion]) => nombres.has(accion)).map(
    ([, perfil]) => perfil,
  );
  if (!permisos.puedeVer || (perfiles.length === 0 && nivel !== "gerente")) {
    return { estado: "sin-permiso" };
  }

  return { estado: "listo", acceso: { perfiles, puedeEditar: permisos.puedeEditar, nivel } };
}
