import type { ComponentType } from "react";
import type { TipoEntidad } from "@/features/entidades/lib/entidad-tipos";
import { SeccionBitacora } from "./seccion-bitacora";
import { SeccionConfiguracion } from "./seccion-configuracion";
import { SeccionContactos } from "./seccion-contactos";
import { SeccionCredito } from "./seccion-credito";
import { SeccionDirecciones } from "./seccion-direcciones";
import { SeccionIdentificaciones } from "./seccion-identificaciones";
import { SeccionImpuesto } from "./seccion-impuesto";
import { SeccionInformacion } from "./seccion-informacion";
import { SeccionNombres } from "./seccion-nombres";
import { SeccionPaises } from "./seccion-paises";
import { SeccionRelacion } from "./seccion-relacion";
import { SeccionUsuario } from "./seccion-usuario";

interface EntidadSeccionProps {
  tipo: TipoEntidad;
  entidadId: number | null;
}

export interface EntidadSeccionConfig {
  key: string;
  label: string;
  /** `nom_opcion` exacto del backend (getPermisosxRol) que habilita esta pestaña. */
  nomOpcion: string;
  Component: ComponentType<EntidadSeccionProps>;
}

/**
 * Registro tipado clave → componente (reemplaza el `if/else` por `nom_opcion`
 * del legacy). `EntidadDetalle` filtra por las `opciones` que el backend habilite
 * para la categoría actual (p. ej. Pre-Proveedor no trae "Relacion" ni "Tarifas").
 */
export const ENTIDAD_SECCIONES: EntidadSeccionConfig[] = [
  {
    key: "informacion",
    label: "Información",
    nomOpcion: "Información",
    Component: SeccionInformacion,
  },
  {
    key: "direcciones",
    label: "Direcciones",
    nomOpcion: "Direcciones",
    Component: SeccionDirecciones,
  },
  { key: "contactos", label: "Contactos", nomOpcion: "Contactos", Component: SeccionContactos },
  {
    key: "identificaciones",
    label: "Identificaciones",
    nomOpcion: "Identificaciones",
    Component: SeccionIdentificaciones,
  },
  { key: "nombres", label: "Nombres", nomOpcion: "Nombres", Component: SeccionNombres },
  { key: "paises", label: "Países", nomOpcion: "Paises", Component: SeccionPaises },
  { key: "credito", label: "Crédito", nomOpcion: "Crédito", Component: SeccionCredito },
  { key: "impuesto", label: "Impuesto", nomOpcion: "Impuesto", Component: SeccionImpuesto },
  {
    key: "configuracion",
    label: "Configuración",
    nomOpcion: "Configuracion",
    Component: SeccionConfiguracion,
  },
  { key: "relacion", label: "Relación", nomOpcion: "Relacion", Component: SeccionRelacion },
  { key: "bitacora", label: "Bitácora", nomOpcion: "Bitácora", Component: SeccionBitacora },
  { key: "usuario", label: "Usuarios", nomOpcion: "Usuario", Component: SeccionUsuario },
];
