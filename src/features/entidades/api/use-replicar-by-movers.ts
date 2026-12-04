import { useMutation } from "@tanstack/react-query";
import {
  esProveedorByMovers,
  type ReplicarByMoversPayload,
} from "@/features/entidades/lib/by-movers-payload";
import { TIPO_ENTIDAD, type TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { http as api } from "@/shared/api/client";
import { parsearRespuestaByMovers } from "./by-movers-response";

export type ReplicarParams = ReplicarByMoversPayload;

const ENDPOINT_CLIENTE = "/api/appweb/replicar-a-bymovers";
const ENDPOINT_PROVEEDOR = "/api/appweb/replicar-proveedor-a-bymovers";

const MENSAJES_CLIENTE = {
  exito: "Cliente replicado correctamente.",
  error: "No fue posible replicar el cliente en byMovers.",
};

const MENSAJES_PROVEEDOR = {
  exito: "Proveedor replicado correctamente.",
  error: "No fue posible replicar el proveedor en byMovers.",
};

export function useReplicarEntidadAByMovers(tipo: TipoEntidad = TIPO_ENTIDAD.CLIENTE) {
  const esProveedor = esProveedorByMovers(tipo);
  const endpoint = esProveedor ? ENDPOINT_PROVEEDOR : ENDPOINT_CLIENTE;
  const mensajes = esProveedor ? MENSAJES_PROVEEDOR : MENSAJES_CLIENTE;

  // const queryClient = useQueryClient();

  return useMutation<string, Error, ReplicarParams>({
    mutationFn: async (entrada) => {
      const respuesta = await api.post<unknown>(endpoint, entrada);
      return parsearRespuestaByMovers(respuesta, mensajes);
    },
    meta: {
      successMessage: (mensaje) =>
        typeof mensaje === "string" && mensaje.trim() ? mensaje : mensajes.exito,
    },
    // onSuccess: async () => {
    //   queryClient.invalidateQueries({ queryKey: ["entidades"] });
    // },
  });
}
