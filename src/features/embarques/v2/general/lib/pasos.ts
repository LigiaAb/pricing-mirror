/* ==========================================================================
 * PASOS Y PERMISOS DE UNA OPERACIÓN
 *
 * Los pasos del tracking y las tabs viven en la definición de cada operación
 * (`lib/operaciones/<operacion>.ts`, registradas en `registro-operaciones.ts`).
 * Aquí, solo las reglas que valen para todas: estado de un paso, qué tabs y
 * actividades ve cada perfil y qué puede editar.
 * ========================================================================== */

import type { ActividadTracking } from "../../shared/lib/actividades-tracking";
import {
  actividadesPorId,
  type DefinicionOperacion,
  type PasoEmbarque,
  perfilDeResponsable,
  responsablesDe,
} from "../../shared/lib/operacion";
import type {
  AccesoEmbarque,
  EstadoPaso,
  PerfilEmbarque,
  ResponsableTracking,
} from "../../shared/lib/tipos";

export function estadoPaso(idPaso: number, pasoActual: number): EstadoPaso {
  if (idPaso < pasoActual) return "completado";
  if (idPaso === pasoActual) return "actual";
  return "pendiente";
}

/* --------------------------------------------------------------------------
 * PERMISOS POR PERFIL
 *
 * Los perfiles salen de las acciones `permite-*` del menú (`useAccesoEmbarque`);
 * un usuario con varios ve la unión de lo que le toca a cada uno.
 * - Operaciones orquesta el embarque: ve todas las tabs y todas las
 *   actividades, pero solo edita las de OPS; las de Bodega y Combex las ve
 *   en solo consulta (salvo que también tenga ese perfil).
 * - Bodegas y Combex ven solo su parte: las tabs con actividades de su área
 *   y, dentro de ellas, solo sus actividades.
 * - Información la ven todos; solo Operaciones la edita.
 * - Archivos la ven todos (solo consulta y descarga).
 * - Cancelación: solo Operaciones.
 * - Sin la acción Editar, todo queda en solo consulta.
 * - Nivel del puesto: las actividades del responsable Jefe solo las edita un
 *   jefe o gerente (el operador las ve en solo consulta). El gerente ve todas
 *   las tabs y actividades aunque no tenga los `permite-*`; edita como jefe.
 * ------------------------------------------------------------------------ */

/** Perfiles que ven la tab. */
export function perfilesDeTab(
  operacion: DefinicionOperacion,
  paso: PasoEmbarque,
): PerfilEmbarque[] {
  const perfiles = new Set<PerfilEmbarque>(["operaciones"]);
  const actividades = actividadesPorId(operacion, paso.actividades);
  const responsables =
    actividades.length > 0
      ? actividades.map((actividad) => actividad.responsable)
      : paso.paraTodos
        ? responsablesDe(operacion)
        : [];
  for (const responsable of responsables) {
    const perfil = perfilDeResponsable(operacion, responsable);
    if (perfil) perfiles.add(perfil);
  }
  return [...perfiles];
}

/** Tabs que ve el usuario (las de cualquiera de sus perfiles). */
export function pasosDelAcceso(
  operacion: DefinicionOperacion,
  acceso: AccesoEmbarque,
): PasoEmbarque[] {
  if (acceso.nivel === "gerente") return [...operacion.tabs];
  return operacion.tabs.filter((paso) =>
    perfilesDeTab(operacion, paso).some((perfil) => acceso.perfiles.includes(perfil)),
  );
}

/** El usuario ve el área: Operaciones y el gerente ven todas; los demás, las de sus perfiles. */
export function veResponsable(
  operacion: DefinicionOperacion,
  responsable: ResponsableTracking,
  acceso: AccesoEmbarque,
): boolean {
  if (acceso.nivel === "gerente" || acceso.perfiles.includes("operaciones")) return true;
  const perfil = perfilDeResponsable(operacion, responsable);
  return perfil != null && acceso.perfiles.includes(perfil);
}

/** Actividades de la tab que ve el usuario. */
export function actividadesDelAcceso(
  operacion: DefinicionOperacion,
  paso: PasoEmbarque,
  acceso: AccesoEmbarque,
): ActividadTracking[] {
  return actividadesPorId(operacion, paso.actividades).filter((actividad) =>
    veResponsable(operacion, actividad.responsable, acceso),
  );
}

/**
 * Edita solo las actividades de sus áreas, y solo con la acción Editar. Las del
 * responsable Jefe, además, solo un jefe o gerente.
 */
export function puedeEditar(
  operacion: DefinicionOperacion,
  actividad: ActividadTracking,
  acceso: AccesoEmbarque,
): boolean {
  if (actividad.responsable === "Jefe" && acceso.nivel === "operador") return false;
  const perfil = perfilDeResponsable(operacion, actividad.responsable);
  return acceso.puedeEditar && perfil != null && acceso.perfiles.includes(perfil);
}

/** Información: la edita solo Operaciones (con la acción Editar). */
export function puedeEditarInformacion(acceso: AccesoEmbarque): boolean {
  return acceso.puedeEditar && acceso.perfiles.includes("operaciones");
}

/**
 * La reserva ya está confirmada (maqueta: la actividad que la confirma es de un
 * paso anterior al actual). Antes, Ruta, Fechas, ETD y ETA se muestran vacías.
 */
export function reservaConfirmada(operacion: DefinicionOperacion, pasoActual: number): boolean {
  const actividad = operacion.actividades.find(
    (item) => item.id === operacion.informacion.confirmaReserva,
  );
  return actividad != null && actividad.paso < pasoActual;
}

/**
 * Paso del tracking de una tab: el último paso de sus actividades
 * (null = la tab no depende de un paso, p. ej. Información o Archivos).
 * Cancelación (OPS 13.1) es una excepción y no se marca como completada.
 */
export function pasoDeTab(operacion: DefinicionOperacion, paso: PasoEmbarque): number | null {
  if (paso.grupo !== "flujo") return null;
  const pasos = actividadesPorId(operacion, paso.actividades).map((actividad) => actividad.paso);
  return pasos.length > 0 ? Math.max(...pasos) : null;
}
