"use client";

import { NuevoContactoEntidad } from "@/features/entidades";
import { DialogComponent } from "@/shared/components/dialog-component";
import type { SeguimientoOperador } from "../hooks/use-seguimiento-operador";

/** Contacto a crear (`id` vacío) o editar en Seguimiento. */
export type ContactoSeguimiento = { id: string };

/**
 * «Nuevo» / «Editar» contacto del cliente en Seguimiento, como el diálogo de
 * `SeguimientoSection` del módulo actual (`NuevoContactoEntidad`). Al guardar
 * se cierra y se vuelven a leer los contactos.
 */
export function DialogoContactoSeguimiento({
  contacto,
  seguimiento,
  onCerrar,
}: {
  contacto: ContactoSeguimiento | null;
  seguimiento: SeguimientoOperador;
  onCerrar: () => void;
}) {
  const { entidadIdCliente } = seguimiento;
  if (entidadIdCliente == null) return null;
  const editar =
    contacto == null || contacto.id === "" ? undefined : seguimiento.contactoDe(contacto.id);
  const cerrar = () => {
    seguimiento.recargar();
    onCerrar();
  };
  return (
    <DialogComponent
      open={contacto != null}
      titulo={editar == null ? "Nuevo Contacto" : "Editar Contacto"}
      onClose={onCerrar}
      width="50vw"
    >
      <NuevoContactoEntidad
        // Se vuelve a montar por contacto: el formulario toma sus valores al montar.
        key={editar?.entidadcontacto_id ?? "nuevo"}
        entidadId={entidadIdCliente}
        codTipo={seguimiento.codTipoCliente}
        {...(editar == null
          ? {}
          : {
              contactoId: editar.entidadcontacto_id,
              initialValues: { ...editar },
            })}
        onSubmit={cerrar}
      />
    </DialogComponent>
  );
}
