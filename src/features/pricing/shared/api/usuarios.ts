import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { CACHE_SEMI_STATIC } from "@/shared/api/cache";
import { http } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";
import { zId } from "@/shared/lib/zod-scalars";
import type { UsuariosCatalog } from "../hooks/use-catalogos-pricing";

/*
 * Usuarios para Tarifas y Cotizaciones (último usuario, solicitante / autorizador de spot y
 * filtro por usuario). `listausuario` trae la configuración JSON de cada usuario (~1 MB);
 * este endpoint solo devuelve código, correo y estado.
 */

const ENDPOINT = "/api/appweb/lista-usuario-nombre-tarifa";

const usuarioSchema = z.object({
  cod_usuario: zId,
  usuario: z.string().catch(""),
  cod_estado: zId.nullable().catch(null),
});

/** Arreglo vacío estable (evita recalcular memos en cada render). */
const SIN_USUARIOS: UsuariosCatalog[] = [];

async function consultarUsuarios(): Promise<UsuariosCatalog[]> {
  const registros = parseEnvelope(
    await http.get<unknown>(ENDPOINT),
    usuarioSchema,
    "useUsuariosPricing",
  );

  return registros.map((usuario) => ({
    codUsuario: usuario.cod_usuario,
    usuario: usuario.usuario,
    ...(usuario.cod_estado == null ? {} : { codEstado: usuario.cod_estado }),
    value: usuario.cod_usuario,
    label: usuario.usuario,
  }));
}

export function useUsuariosPricing(): { usuarios: UsuariosCatalog[]; isLoading: boolean } {
  const { data, isLoading } = useQuery({
    queryKey: ["pricing", "usuarios"],
    queryFn: consultarUsuarios,
    ...CACHE_SEMI_STATIC,
  });

  return { usuarios: data ?? SIN_USUARIOS, isLoading };
}
