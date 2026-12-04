import { type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { CACHE_DYNAMIC } from "@/shared/api/cache";
import { http as api } from "@/shared/api/client";
import { parseEnvelope } from "@/shared/api/envelope";

// No se incluye CONTRASENA/RESTABLECER_CONTRASENA: no hace falta mandarlas al
// front solo para listar usuarios.
const usuarioXClienteRolSchema = z.object({
  entidadusuclirol_id: z.number().nullable().catch(0),
  tipo_id: z.number().nullable().catch(0),
  entidad_id: z.number().nullable().catch(0),
  empresa_id: z.number().nullable().catch(0),
  cencos_id: z.number().nullable().catch(0),
  correo: z.string().nullable().catch(""),
  usuario_id: z.number().nullable().catch(0),
  rol_id: z.number().nullable().catch(0),
  rol_desc: z.string().nullable().catch(""),
  entidad_nombre: z.string().nullable().catch(""),
  contrasena: z.string().nullable().catch(""),
});

export type UsuarioXClienteRol = z.infer<typeof usuarioXClienteRolSchema>;

export function useFetchEntidadUsuario(
  filters: Record<string, unknown> = {},
  options?: Partial<UseQueryOptions<UsuarioXClienteRol[]>>,
) {
  return useQuery<UsuarioXClienteRol[]>({
    queryKey: ["entidad-usuario", filters],
    queryFn: async () => {
      const response = await api.get<unknown>("/api/appweb/lista-entidad-usuario", {
        params: filters,
      });
      return parseEnvelope(response, usuarioXClienteRolSchema, "useFetchEntidadUsuario");
    },
    ...CACHE_DYNAMIC,
    ...options,
  });
}
