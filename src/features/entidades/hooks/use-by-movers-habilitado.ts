import {
  esEntidadSoportadaByMovers,
  NOMBRE_OPCION_BYMOVERS,
} from "@/features/entidades/lib/by-movers-payload";
import { TIPO_ENTIDAD, type TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { useObtenerNombresOpcionesCategoriaActual } from "@/features/shell";

/**
 * Indica si la entidad actual puede sincronizarse con byMovers. Solo se
 * soportan clientes y shippers; el shipper se actualiza aunque su categoría no
 * tenga configurada la opción.
 */
export function useByMoversHabilitado(tipo?: TipoEntidad): boolean {
  const nombresOpciones = useObtenerNombresOpcionesCategoriaActual();
  const habilitado = nombresOpciones?.has(NOMBRE_OPCION_BYMOVERS) ?? false;

  if (!esEntidadSoportadaByMovers(tipo)) return false;
  return habilitado || tipo === TIPO_ENTIDAD.SHIPPER;
}
