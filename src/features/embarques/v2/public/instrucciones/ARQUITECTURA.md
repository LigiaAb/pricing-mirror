# Embarques v2 · Instrucciones del cliente: vista del cliente (maqueta)

**Estado: solo maquetado** (issue #336). Es la vista que abre el cliente con el link. Sin API ni guardado:
datos de ejemplo y botones de acción deshabilitados.

- Muestra las áreas de `areasDe("cliente")` (`v2/shared/lib/instrucciones/areas.ts`): sin Gastos, Rutas ni
  Seguimiento.
- Solo muestra los campos que llena el cliente; no indica quién llena qué. Un campo que el cliente no edita sale
  deshabilitado con «Solo consulta».
- Botón de acción: **Completar** (deshabilitado).
- La firma del instructivo se queda como hoy: descargar, firmar y subir el PDF.

Lo que comparte con la vista del operador (definición de áreas, datos de ejemplo, formulario de un área, tabla
de Producto y encabezado) va en `v2/shared/`. Esta carpeta no importa de `v2/instrucciones/`.

Referencia del módulo actual (solo lectura): `components/public/`.

## Archivos

| Qué                                                                           | Dónde                                        |
| ----------------------------------------------------------------------------- | -------------------------------------------- |
| `VistaInstruccionesCliente`: `VistaInstrucciones` de `shared` con «Completar» | `components/vista-instrucciones-cliente.tsx` |
| `PaginaInstruccionesCliente` (#385): página de `/public/cts-instrucciones?cli_inf=<token>` (sin lista); lee el token y muestra «Enlace inválido», «Formulario registrado» (carta Completada), «Link expirado» o la carta | `components/pagina-instrucciones-cliente.tsx` |

Import de la página: `@/features/embarques/v2/public/instrucciones/components/pagina-instrucciones-cliente`. Los campos de cada
área los dibuja `FormularioArea` (`v2/shared/components/instrucciones/formulario-area.tsx`).
