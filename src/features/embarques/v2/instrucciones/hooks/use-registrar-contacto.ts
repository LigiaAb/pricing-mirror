"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";
import { http } from "@/shared/api/client";
import type { ContactoNuevo } from "../../shared/lib/instrucciones/carta-real";

type JsonRecord = Record<string, unknown>;

const asRecord = (valor: unknown): JsonRecord =>
  valor && typeof valor === "object" && !Array.isArray(valor) ? (valor as JsonRecord) : {};

const aNumero = (valor: unknown): number | null => {
  const numero = Number(valor);
  return valor == null || valor === "" || !Number.isFinite(numero) ? null : numero;
};

/** Id del contacto creado: `data.entidadcontacto_id` (o un nivel más adentro, como el appweb). */
function idCreado(respuesta: unknown): string {
  const cuerpo = asRecord(asRecord(respuesta).data);
  const interno = asRecord(cuerpo.data);
  const id =
    cuerpo.entidadcontacto_id ??
    cuerpo.ENTIDADCONTACTO_ID ??
    interno.entidadcontacto_id ??
    interno.ENTIDADCONTACTO_ID;
  return id == null ? "" : String(id);
}

/**
 * Registra en el maestro el contacto nuevo de Shipper / Consignatario al guardar
 * (vista del operador, #471), con el mismo endpoint y payload que el motor de
 * commit de «Crear coordinación» (`upsertContacto`). Devuelve su id, o `null` si
 * no se pudo (aviso de error; la carta se guarda igual, sin id).
 */
export function useRegistrarContacto(embarqueData: unknown) {
  const queryClient = useQueryClient();
  return useCallback(
    async (contacto: ContactoNuevo): Promise<string | null> => {
      const embarque = asRecord(embarqueData);
      try {
        const respuesta = await http.post<JsonRecord>("/api/appweb/insertar-entidad-contacto", {
          ...contacto,
          lista_cod_tipo: contacto.lista_cod_tipo.map(Number),
          cod_estado: 1,
          cod_emp: aNumero(embarque.empresa_id ?? embarque.empresaId ?? embarque.cod_empresa),
          cod_cc: aNumero(embarque.cencos_id ?? embarque.centroId ?? embarque.cod_cc),
        });
        const cuerpo = asRecord(asRecord(respuesta).data);
        const id = idCreado(respuesta);
        if (cuerpo.success === false || id === "") {
          const mensaje = typeof cuerpo.mensaje === "string" ? cuerpo.mensaje : "";
          toast.error(mensaje || "No se pudo registrar el contacto en la entidad.");
          return null;
        }
        void queryClient.invalidateQueries({ queryKey: ["entidad-contacto"] });
        return id;
      } catch {
        toast.error("No se pudo registrar el contacto en la entidad.");
        return null;
      }
    },
    [embarqueData, queryClient],
  );
}
