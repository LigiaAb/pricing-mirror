"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { useGuardarArchivoPublico } from "@/features/archivos";
import {
  extraerJsonCartaInstrucciones,
  useActualizarJsonCartaInstruccionesPublico,
  useCartaInstruccionesData,
} from "@/features/carta-instrucciones";
import { actualizarJsonCartaInstruccionesPublico } from "@/features/carta-instrucciones/api/mutations";
import type { CartaJsonPayload } from "@/features/carta-instrucciones/lib/carta-model";
import { useCreateCoordinacionDocumentoPublico } from "@/features/coordinaciones";
import { useDatosCartaPublica } from "@/features/embarques/components/public/use-datos-carta-publica";
import { useInformacionPdfPublico } from "@/features/embarques/hooks/use-informacion-pdf-publico";
import type { CliInfo } from "@/features/embarques/lib/cli-info";
import { assertOk } from "@/features/embarques/lib/commit-engine/helpers";
import { exigirExitoDeMutacion } from "@/shared/api/respuesta-mutacion";
import { asText } from "@/shared/lib/text";
import type { FuenteCatalogos } from "../../../shared/components/instrucciones/catalogos-carta";
import { useTiposDocumento } from "../../../shared/hooks/use-tipos-documento";
import { areasDe } from "../../../shared/lib/instrucciones/areas";
import {
  type CartaReal,
  cartaDesdeFuente,
  conContactoId,
  contactoRegistradoDe,
  type FuenteCarta,
  type GuardadoArea,
  payloadCompletar,
  payloadDeArea,
} from "../../../shared/lib/instrucciones/carta-real";
import { ESTADOS_CARTA } from "../../../shared/lib/instrucciones/datos-maqueta";
import type { ValoresArea } from "../../../shared/lib/instrucciones/estado";
import { TIPO_DOCUMENTO } from "../../../shared/lib/tipos-documento";
import { useDocumentosCliente } from "./use-documentos-cliente";
import { useGastosCliente } from "./use-gastos-cliente";

type JsonRecord = Record<string, unknown>;

const AREA_PRODUCTO = areasDe("cliente").find((area) => area.id === "producto");

/** Respuesta del guardado: `cod_mensaje` 1002 = la gestión ya culminó (carta Completada). */
function mensajeCulminada(respuesta: unknown): string | null {
  const datos = ((respuesta ?? {}) as { data?: JsonRecord }).data ?? {};
  const mensaje = String(datos.mensaje ?? "");
  if (Number(datos.cod_mensaje) === 1002 || /culmin/i.test(mensaje)) {
    return mensaje || "La gestión ya culminó de manera satisfactoria";
  }
  return null;
}

/**
 * Carta de instrucciones de la vista del cliente (#385), con el token del link.
 *
 * Lee con `useDatosCartaPublica` (el mismo camino que la vista pública del
 * módulo actual) y la traduce a las áreas de v2 (`cartaDesdeFuente`, igual que
 * el operador). `guardar` escribe un área con el endpoint público
 * (`actualizar-json-link`) y el payload de `payloadDeArea` (más la entidad
 * relacionada, como v1); `completar` sube el instructivo firmado y guarda la
 * carta tal cual con estado Completada (83); `descargarPdf` da el formulario
 * para firmar (el de v1, `useInformacionPdfPublico`); `documentos`, los de la
 * coordinación (área Documentos). Como v1: el back responde 1002 si la carta ya se completó
 * (pantalla «Formulario registrado») y, tras guardar, se escribe la carta
 * nueva en la caché (el back puede tardar en reflejarla al releer).
 */
export function useCartaCliente({
  embarqueId,
  cliInfo,
  tokenReady,
}: {
  embarqueId: number;
  cliInfo: CliInfo;
  tokenReady: boolean;
}) {
  const queryClient = useQueryClient();
  const publica = useDatosCartaPublica({ embarqueId, cliInfo, tokenReady });
  const gastos = useGastosCliente({ cliInfo, tokenReady });
  // Misma consulta que usa `useDatosCartaPublica` (caché): da la fila (estado de la carta).
  const { filaCarta } = useCartaInstruccionesData({
    apiMode: "public",
    embarqueId,
    enabled: tokenReady,
  });

  const fuente = useMemo<FuenteCarta>(
    () => ({
      jsonCartaCliente: publica.jsonCartaCliente,
      filaCartaCliente: filaCarta,
      cotizacionCabeceraId: null,
      cartaListaCoordinacionGuardada: publica.cartaListaCoordinacionGuardada,
      listaCoordinacion: publica.listaCoordinacion,
      // El aviso de Pre-Cliente solo lo ve el operador.
      esClientePreCliente: false,
      entidadIdShipperCoord: publica.entidadIdShipperCoord,
      entidadIdConsignatarioCoord: publica.entidadIdConsignatarioCoord,
      entidadesPublicas: publica.entidadesPublicas,
      facturacionPublica: publica.facturacionPublica,
      notificacionesPublica: publica.notificacionesPublica,
      detallesData: publica.detallesData,
      cargasCarta: publica.cargas,
      showCropaDocs: publica.showCropaDocs,
      showFechas: publica.showFechas,
      codFile: String(publica.listaCoordinacion.codFile ?? publica.codFile ?? ""),
      // Transporte del encabezado (`transporteDe`).
      catalogos: publica.catalogos,
    }),
    [publica, filaCarta],
  );

  const datos = useMemo<CartaReal | null>(
    () => (publica.seccionesLoading ? null : cartaDesdeFuente(fuente, AREA_PRODUCTO)),
    [publica.seccionesLoading, fuente],
  );

  const fuenteCatalogos = useMemo<FuenteCatalogos>(
    () => ({
      apiMode: "public",
      tokenReady,
      entidadIdCliente: cliInfo.entidad_id,
      entidadIdFacturacion: publica.entidadIdClienteCoord,
      contactoIdFacturacion: publica.contactoIdClienteCoord,
      catalogos: publica.catalogos,
      transporte: datos?.carta.transporte,
      modificadosEntidad: {
        shipper: publica.entidadesPublicas.exportador._modificados,
        consignatario: publica.entidadesPublicas.consignatario._modificados,
      },
    }),
    [
      datos?.carta.transporte,
      tokenReady,
      cliInfo.entidad_id,
      publica.entidadIdClienteCoord,
      publica.contactoIdClienteCoord,
      publica.catalogos,
      publica.entidadesPublicas,
    ],
  );

  /** El back responde HTTP 200 con `success: false` si no guardó; 1002 no es error. */
  const mutationFn = async (payload: Record<string, unknown>) => {
    const respuesta = await actualizarJsonCartaInstruccionesPublico(payload);
    if (mensajeCulminada(respuesta) == null) {
      exigirExitoDeMutacion(respuesta, "Guardar instrucciones");
    }
    return respuesta;
  };
  const guardado = useActualizarJsonCartaInstruccionesPublico({
    mutationFn,
    meta: {
      successMessage: (respuesta) =>
        mensajeCulminada(respuesta) == null ? "Instrucciones guardadas" : "",
    },
  });
  // Completar: el resultado lo da la pantalla «Formulario registrado» (sin toast de éxito).
  const completado = useActualizarJsonCartaInstruccionesPublico({ mutationFn });

  /** Mensaje de la pantalla «Formulario registrado» tras completar (o si ya estaba completada). */
  const [culmino, setCulmino] = useState<string | null>(null);

  const { refetchCarta, refetchFilaCarta, refetchEntidadesRelacionadas } = publica;
  const enviar = useCallback(
    async (
      mutar: (payload: Record<string, unknown>) => Promise<unknown>,
      payload: CartaJsonPayload,
      codEstado?: number,
    ): Promise<"ok" | "culmino" | "error"> => {
      let respuesta: unknown;
      try {
        respuesta = await mutar({
          ...payload,
          token_interaccion: cliInfo.token_interaccion,
          version_app: String(cliInfo.version_app ?? cliInfo.app_version ?? "0.0.2"),
          ...(codEstado === undefined ? {} : { cod_estado: codEstado }),
        });
      } catch {
        // El toast de error lo pone el QueryClient; lo escrito queda en pantalla.
        return "error";
      }
      const mensaje = mensajeCulminada(respuesta);
      if (mensaje != null) {
        setCulmino(mensaje);
        return "culmino";
      }
      await Promise.all([refetchCarta(), refetchFilaCarta(), refetchEntidadesRelacionadas()]);
      const jsonCarta = extraerJsonCartaInstrucciones({ data: payload });
      if (jsonCarta) {
        queryClient.setQueryData(
          ["carta-instrucciones-data", "public", embarqueId],
          (previo: { filaCarta?: unknown } | undefined) => ({
            jsonCarta,
            filaCarta: previo?.filaCarta ?? null,
          }),
        );
      }
      return "ok";
    },
    [
      cliInfo,
      embarqueId,
      queryClient,
      refetchCarta,
      refetchFilaCarta,
      refetchEntidadesRelacionadas,
    ],
  );

  const { mutateAsync: guardarJson } = guardado;
  const guardar = useCallback(
    async (area: GuardadoArea): Promise<ValoresArea | undefined> => {
      const payload = payloadDeArea(fuente, area, {
        entidadesRelacionadas: publica.allEntidades,
      });
      if (payload == null) return undefined;
      let respuesta: unknown;
      const resultado = await enviar(async (datos) => {
        respuesta = await guardarJson(datos);
        return respuesta;
      }, payload);
      // Contacto nuevo: el back lo registra en el maestro y devuelve su id (#471).
      const id = resultado === "ok" ? contactoRegistradoDe(respuesta, area) : null;
      return id == null ? undefined : conContactoId(area, id).valores;
    },
    [fuente, publica.allEntidades, enviar, guardarJson],
  );

  // Instructivo firmado: como `SubirInstructivoModal` de v1 (archivo → documento del embarque,
  // tipo «Formulario Instructivo Firmado por el cliente» por nombre).
  const { mutateAsync: subirArchivo, isPending: subiendoArchivo } = useGuardarArchivoPublico();
  const { mutateAsync: crearDocumento, isPending: registrandoDocumento } =
    useCreateCoordinacionDocumentoPublico();
  const codFile = fuente.codFile;
  const { idDe: idTipoDocumento } = useTiposDocumento(true);

  const { mutateAsync: completarJson } = completado;
  /**
   * Sube el instructivo firmado y guarda la carta con estado Completada
   * (en ese orden, como v1); `true` si quedó completada.
   */
  const completar = useCallback(
    async (instructivo: File): Promise<boolean> => {
      let respuestaDocumento: unknown;
      let codTipoDocumento: number;
      try {
        codTipoDocumento = await idTipoDocumento(TIPO_DOCUMENTO.instructivoFirmado);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se encontró el tipo del instructivo firmado",
        );
        return false;
      }
      try {
        const rutaArchivo = asText(
          await subirArchivo({
            archivo: instructivo,
            tipo_documento: "coordinaciones",
            embarque_id: embarqueId,
            cod_file: codFile,
          }),
        );
        if (rutaArchivo === "") {
          toast.error("No se pudo subir el instructivo firmado. Intente nuevamente.");
          return false;
        }
        respuestaDocumento = await crearDocumento({
          embarque_id: embarqueId,
          cod_tipo_documento: codTipoDocumento,
          ubicacion: "coordinaciones",
          tipo_documento: "coordinaciones",
          url_archivo: rutaArchivo,
          descripcion: "",
          estado_cod: 1,
        });
      } catch {
        // El toast de error lo pone el QueryClient; la carta sigue abierta.
        return false;
      }
      // El back responde HTTP 200 con `success: false` si no insertó el documento:
      // entonces la carta no se completa (antes se cerraba sin el instructivo).
      try {
        assertOk(respuestaDocumento, "registrar el instructivo firmado");
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se registró el instructivo firmado",
        );
        return false;
      }
      const resultado = await enviar(
        completarJson,
        payloadCompletar(fuente),
        ESTADOS_CARTA.completada.codigo,
      );
      if (resultado === "ok") setCulmino("");
      return resultado !== "error";
    },
    [
      subirArchivo,
      crearDocumento,
      idTipoDocumento,
      embarqueId,
      codFile,
      enviar,
      completarJson,
      fuente,
    ],
  );

  const documentos = useDocumentosCliente(embarqueId, codFile, tokenReady);

  // Formulario para firmar: solo lo guardado (cada «Guardar» ya vuelve a leer la carta).
  const pdf = useInformacionPdfPublico({
    cartaPublicaData: publica.cartaPublicaData,
    cargas: publica.cargasParaPdf,
    isDraft: false,
  });
  const { handleDownloadPdf } = pdf;
  /** Descarga el formulario; `borrador` = aún faltan áreas (marca de agua). */
  const descargarPdf = useCallback(
    (borrador: boolean) => handleDownloadPdf({ forceDownload: true, overrideIsDraft: borrador }),
    [handleDownloadPdf],
  );

  return {
    datos,
    /** Para `ProveedorCatalogos` (selects de la carta, endpoints públicos). */
    fuenteCatalogos,
    cargando: !tokenReady || publica.seccionesLoading,
    /** Carta Completada: al abrir el link (1002 o estado 83) o tras «Completar». */
    completada:
      culmino != null ||
      publica.yaCulmino ||
      Number(filaCarta?.cod_estado ?? filaCarta?.COD_ESTADO) === ESTADOS_CARTA.completada.codigo,
    mensajeCompletada: culmino || publica.mensajeCulmino,
    tokenExpirado: publica.tokenExpirado,
    guardar,
    guardando: guardado.isPending,
    completar,
    completando: subiendoArchivo || registrandoDocumento || completado.isPending,
    descargarPdf,
    generandoPdf: pdf.isGeneratingPdf,
    documentos,
    /** Gastos del embarque (solo venta) para el total agrupado. */
    gastos,
  };
}
