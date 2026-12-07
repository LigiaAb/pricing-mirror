"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { actividades } from "@/features/actividades";
import { SEGUIMIENTO_COD_TIPO_CTS, TIPO_ENTIDAD } from "@/features/embarques/lib/constantes";
import { type EntidadContacto, useFetchEntidadContacto } from "@/features/entidades";
import { deInputDateTimeLocal } from "@/shared/lib/date";
import { encodeId } from "@/shared/lib/sqids";
import { asText } from "@/shared/lib/text";
import { useAuthStore } from "@/shared/stores/auth-store";
import type { RegistroReal } from "../../shared/components/instrucciones/area-registro";
import {
  asuntoSeguimiento,
  campoEmbarque,
  esDelEmbarque,
  fechaSeguimiento,
} from "../lib/seguimiento";

/**
 * Seguimiento del embarque para la vista del operador, como `SeguimientoSection`
 * del módulo actual: «Guardar» crea una actividad tipo 35 (`insertar-actividad`)
 * con el asunto «Coordinación: [embarque]»; el historial son las actividades del
 * usuario de ese tipo cuyo asunto trae el embarque (`lista-actividades`), y los
 * contactos, los del cliente (cliente 3 o Pre-Cliente 5).
 */
export function useSeguimientoOperador({
  embarqueId,
  embarqueData,
  entidadIdCliente,
  esPreCliente,
}: {
  embarqueId: number | null;
  embarqueData: unknown;
  entidadIdCliente: number | null;
  esPreCliente: boolean;
}): SeguimientoOperador {
  const router = useRouter();
  const codUsuario = useAuthStore((state) => state.user?.cod_usuario) ?? null;
  const codTipoCliente = esPreCliente ? TIPO_ENTIDAD.preCliente : TIPO_ENTIDAD.cliente;

  const consulta = actividades.useLista(
    { cod_asesor: codUsuario, cod_tipo: SEGUIMIENTO_COD_TIPO_CTS },
    { enabled: embarqueId != null && codUsuario != null },
  );
  const { mutateAsync, isPending } = actividades.useInsertar({
    meta: { successMessage: "Seguimiento registrado correctamente" },
  });
  const contactos = useFetchEntidadContacto(
    { cod_tipo: codTipoCliente, entidad_id: entidadIdCliente ?? 0 },
    { enabled: entidadIdCliente != null },
  );

  const historial = useMemo(
    () =>
      embarqueId == null
        ? []
        : (consulta.data ?? [])
            .filter((actividad) => esDelEmbarque(actividad, embarqueId))
            .map((actividad) => ({
              id: String(actividad.cod_actividad),
              estado: actividad.estado_desc,
              fecha: actividad.fecha_programada,
            })),
    [consulta.data, embarqueId],
  );

  const opciones = useMemo(
    () => ({
      contacto: (contactos.data?.data ?? []).map((contacto) => ({
        value: String(contacto.entidadcontacto_id),
        label: asText(contacto.entidadcontacto_nombre || contacto.entidad_nombre),
      })),
    }),
    [contactos.data],
  );

  const registrar = useCallback(
    async (valores: Readonly<Record<string, string>>) => {
      const fechaProgramada = deInputDateTimeLocal(fechaSeguimiento(valores.fecha));
      if (fechaProgramada == null || embarqueId == null) return false;
      const contacto = valores.contacto ?? "";
      try {
        await mutateAsync({
          asunto: asuntoSeguimiento(embarqueId),
          descripcion: valores.descripcion ?? "",
          cod_tipo: SEGUIMIENTO_COD_TIPO_CTS,
          fecha_programada: fechaProgramada,
          cod_cliente: entidadIdCliente,
          cod_emp: campoEmbarque(embarqueData, "empresa"),
          cod_cc: campoEmbarque(embarqueData, "centroCosto"),
          cod_asesor: codUsuario,
          contactos: contacto === "" ? [] : [Number(contacto) || contacto],
          cod_documento: String(embarqueId),
        });
      } catch {
        // El toast de error lo pone el QueryClient; lo escrito queda en pantalla.
        return false;
      }
      return true;
    },
    [mutateAsync, embarqueId, embarqueData, entidadIdCliente, codUsuario],
  );

  const { refetch: refetchActividades } = consulta;
  const { refetch: refetchContactos } = contactos;
  return {
    historial,
    cargando: consulta.isLoading,
    opciones,
    registrar,
    registrando: isPending,
    recargar: () => {
      void refetchActividades();
      void refetchContactos();
    },
    ver: (id) => router.push(`/crm/calendario/actividad/${encodeId(Number(id))}`),
    entidadIdCliente,
    codTipoCliente,
    contactoDe: (id) =>
      contactos.data?.data.find((contacto) => String(contacto.entidadcontacto_id) === id),
  };
}

export type SeguimientoOperador = RegistroReal & {
  entidadIdCliente: number | null;
  /** Tipo del cliente para sus contactos: 3 cliente o 5 Pre-Cliente. */
  codTipoCliente: number;
  /** Contacto del cliente por id (para «Editar»). */
  contactoDe: (id: string) => EntidadContacto | undefined;
};
