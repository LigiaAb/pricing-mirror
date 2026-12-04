import { useRecuperarArchivo } from "@/features/archivos";
import { logger } from "@/shared/lib/logger";

/**
 * Abre en una pestaña nueva un archivo guardado por ruta. La ventana se abre
 * antes de la descarga para que el bloqueador de pop-ups la asocie al clic.
 */
export function useAbrirArchivo() {
  const recuperarArchivo = useRecuperarArchivo();

  const abrir = async (ruta: string) => {
    const ventana = window.open("about:blank", "_blank");
    try {
      const archivo = await recuperarArchivo.mutateAsync({ ruta_archivo: ruta });
      const url = URL.createObjectURL(archivo);
      if (ventana) {
        ventana.opener = null;
        ventana.location.href = url;
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      ventana?.close();
      logger.error("No fue posible abrir el archivo.", error);
    }
  };

  return { abrir, isPending: recuperarArchivo.isPending };
}
