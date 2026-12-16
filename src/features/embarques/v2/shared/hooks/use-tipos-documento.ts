"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { tipos as catalogoTipos, tiposPublico } from "@/features/catalogos";
import {
  idDeTipo,
  mapaTipos,
  TIPO_TABLA_DOCUMENTOS,
  type TiposDocumento,
} from "../lib/tipos-documento";

const FILTROS = { tipo_tabla: TIPO_TABLA_DOCUMENTOS };

/**
 * Tipos de documento de la coordinación (ver `lib/tipos-documento.ts`):
 * - `tipos`: catálogo para reconocer documentos por nombre al leer;
 * - `idDe`: id del tipo por su nombre al subir (consulta el catálogo si aún no
 *   está en caché; error si el nombre no existe).
 * `publico`: vista del cliente (link con token) → catálogo público.
 */
export function useTiposDocumento(publico: boolean): {
  tipos: TiposDocumento;
  idDe: (nombre: string) => Promise<number>;
} {
  const queryClient = useQueryClient();
  const { data: privados } = catalogoTipos.useLista(FILTROS, { enabled: !publico });
  const { data: publicos } = tiposPublico.useLista(FILTROS, { enabled: publico });
  const lista = publico ? publicos : privados;
  const tipos = useMemo(() => mapaTipos(lista ?? []), [lista]);

  const idDe = useCallback(
    async (nombre: string) => {
      const catalogo = publico
        ? await queryClient.fetchQuery(tiposPublico.listaOptions(FILTROS))
        : await queryClient.fetchQuery(catalogoTipos.listaOptions(FILTROS));
      return idDeTipo(mapaTipos(catalogo), nombre);
    },
    [publico, queryClient],
  );

  return { tipos, idDe };
}
