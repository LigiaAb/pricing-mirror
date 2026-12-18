import React from "react";
import { ciudades } from "@/features/catalogos";
import type { CiudadesCatalog } from "./use-catalogos-pricing";

/**
 * Ciudades de un país (`lista-ciudad?cod_pais=…`). La lista completa pesa varios MB
 * (40 000+ ciudades), así que solo se consulta la del país elegido; sin país no consulta.
 */
export function useCiudadesPais(codPais: string | number | null | undefined): {
  opciones: CiudadesCatalog[];
  cargando: boolean;
} {
  const conPais = codPais != null && codPais !== "";
  const { data, isLoading } = ciudades.useLista(conPais ? { cod_pais: codPais } : {}, {
    enabled: conPais,
  });

  const opciones = React.useMemo<CiudadesCatalog[]>(
    () =>
      conPais
        ? (data ?? []).map((i) => ({
            ...i,
            label: `${i.siglas_ciudad} - ${i.nombre_ciudad}`,
            value: i.cod_ciudad,
          }))
        : [],
    [conPais, data],
  );

  return { opciones, cargando: conPais && isLoading };
}
