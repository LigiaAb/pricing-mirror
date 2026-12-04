import type { ApiMutationResponse } from "@/shared/api/api-response";
import { http as api, httpPublic as api_no_auth } from "@/shared/api/client";
import {
  validarPayloadActualizarJsonCartaInstrucciones,
  validarPayloadFilaCartaInstrucciones,
  validarPayloadFilaCartaInstruccionesPublico,
  validarPayloadGenerarLinkCartaInstrucciones,
} from "./validadores";

const ENDPOINTS = {
  detalleEstados: "/api/appweb/detalle-estados-carta-instrucciones",
  filaPrivado: "/api/appweb/fila-carta-instrucciones",
  filaPublico: "/clientes/api/v2/fila-carta-instrucciones",
  actualizarJsonPrivado: "/api/appweb/actualizar-json-link",
  actualizarJsonPublico: "/clientes/api/v2/actualizar-json-link",
  generarLinkPrivado: "/api/appweb/genera-link-carta-instrucciones-v2",
} as const;

// ============================================================================
// FUNCIONES ASYNC
// ============================================================================

export async function recuperarFilaCartaInstruccionesPrivado(
  payload: Record<string, unknown>,
): Promise<ApiMutationResponse> {
  const body = validarPayloadFilaCartaInstrucciones(payload);
  const response = await api.post<ApiMutationResponse>(ENDPOINTS.filaPrivado, body);
  return response;
}

export async function recuperarFilaCartaInstruccionesPublico(
  payload: Record<string, unknown>,
): Promise<ApiMutationResponse> {
  const { token_interaccion, version_app, ...rest } = payload || {};
  const body = validarPayloadFilaCartaInstruccionesPublico(rest);
  const headers: Record<string, string> = {};
  if (token_interaccion) headers.Authorization = token_interaccion as string;
  if (version_app) headers.version_app = version_app as string;

  const response = await api_no_auth.post<ApiMutationResponse>(ENDPOINTS.filaPublico, body, {
    headers,
  });
  return response;
}

export async function actualizarJsonCartaInstruccionesPrivado(
  payload: Record<string, unknown>,
): Promise<ApiMutationResponse> {
  const body = validarPayloadActualizarJsonCartaInstrucciones(payload);
  const response = await api.post<ApiMutationResponse>(ENDPOINTS.actualizarJsonPrivado, body);
  return response;
}

export async function actualizarJsonCartaInstruccionesPublico(
  payload: Record<string, unknown>,
): Promise<ApiMutationResponse> {
  const { token_interaccion, version_app, ...rest } = payload || {};
  const body = validarPayloadActualizarJsonCartaInstrucciones(rest);
  const headers: Record<string, string> = {};
  if (token_interaccion) headers.Authorization = token_interaccion as string;
  if (version_app) headers.version_app = version_app as string;

  const response = await api_no_auth.post<ApiMutationResponse>(
    ENDPOINTS.actualizarJsonPublico,
    body,
    { headers },
  );
  return response;
}

export async function generarLinkCartaInstruccionesPrivado(
  payload: Record<string, unknown>,
): Promise<ApiMutationResponse> {
  const body = validarPayloadGenerarLinkCartaInstrucciones(payload);
  const response = await api.post<ApiMutationResponse>(ENDPOINTS.generarLinkPrivado, body);
  return response;
}
